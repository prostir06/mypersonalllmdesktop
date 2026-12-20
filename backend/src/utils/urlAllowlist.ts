/**
 * Restrict outbound HTTP(S) URLs used for Ollama / remote model discovery.
 * Default allowlist: loopback, host.docker.internal, plus OLLAMA_URL_ALLOWLIST.
 * After hostname allowlist, optionally resolve DNS and reject link-local / metadata.
 */

import dns from 'dns/promises';
import net from 'net';

export class UrlNotAllowedError extends Error {
  statusCode = 400;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'UrlNotAllowedError';
  }
}

const DEFAULT_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
]);

function extraAllowedHosts(): Set<string> {
  const raw = process.env.OLLAMA_URL_ALLOWLIST || '';
  const hosts = new Set<string>();
  for (const part of raw.split(',')) {
    const h = part.trim().toLowerCase();
    if (h) hosts.add(h);
  }
  return hosts;
}

function extractMappedIpv4(h: string): string | null {
  const dotted = h.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dotted) return dotted[1];
  const hex = h.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const hi = parseInt(hex[1], 16);
    const lo = parseInt(hex[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return null;
}

function isLoopbackIp(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === '127.0.0.1' || h === '::1' || h === 'localhost') return true;
  const v4 = extractMappedIpv4(h) ?? h;
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v4)) return true;
  return false;
}

function isBlockedIp(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const v4 = extractMappedIpv4(h) ?? h;
  if (v4 === '0.0.0.0' || v4.startsWith('0.') || h === '::') return true;
  // Link-local / cloud metadata ranges commonly abused for SSRF
  if (v4 === '169.254.169.254' || v4.startsWith('169.254.')) return true;
  if (h.startsWith('fe80:')) return true;
  if (h === 'metadata.google.internal') return true;
  return false;
}

/** Post-DNS: reject link-local / metadata even if hostname was allowlisted. */
export function isUnsafeResolvedAddress(ip: string): boolean {
  const h = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (!h) return true;
  const v4 = extractMappedIpv4(h) ?? h;
  if (v4 === '0.0.0.0' || v4.startsWith('0.') || h === '::') return true;
  if (v4 === '169.254.169.254' || v4.startsWith('169.254.')) return true;
  if (h.startsWith('fe80:')) return true;
  return false;
}

/**
 * Parse and validate an HTTP(S) URL for outbound provider calls.
 * Returns the parsed URL on success; throws UrlNotAllowedError otherwise.
 */
export function assertAllowedHttpUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch (err: unknown) {
    throw new UrlNotAllowedError('Invalid URL', { cause: err });
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UrlNotAllowedError('URL scheme is not allowed');
  }

  if (url.username || url.password) {
    throw new UrlNotAllowedError('URL credentials are not allowed');
  }

  const hostname = url.hostname.toLowerCase();

  if (isBlockedIp(hostname)) {
    throw new UrlNotAllowedError('URL host is not allowed');
  }

  if (isLoopbackIp(hostname) || DEFAULT_HOSTS.has(hostname)) {
    return url;
  }

  if (extraAllowedHosts().has(hostname)) {
    return url;
  }

  throw new UrlNotAllowedError('URL host is not allowed');
}

/**
 * Hostname allowlist + DNS resolution check (blocks link-local / metadata IPs).
 */
export async function assertAllowedHttpUrlWithDns(raw: string): Promise<URL> {
  const url = assertAllowedHttpUrl(raw);
  const host = url.hostname.replace(/^\[|\]$/g, '');

  if (net.isIP(host)) {
    if (isUnsafeResolvedAddress(host)) {
      throw new UrlNotAllowedError('URL host resolved to a blocked address');
    }
    return url;
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(host, { all: true, verbatim: true });
  } catch (err: unknown) {
    throw new UrlNotAllowedError('URL host could not be resolved', { cause: err });
  }

  if (!addresses.length) {
    throw new UrlNotAllowedError('URL host could not be resolved');
  }

  for (const { address } of addresses) {
    if (isUnsafeResolvedAddress(address)) {
      throw new UrlNotAllowedError('URL host resolved to a blocked address');
    }
  }

  return url;
}

function matchAllowlistedHost(hostname: string): string | null {
  for (const allowed of DEFAULT_HOSTS) {
    if (allowed === hostname) return allowed;
  }
  for (const allowed of extraAllowedHosts()) {
    if (allowed === hostname) return allowed;
  }
  const bare = hostname.replace(/^\[|\]$/g, '');
  const v4 = extractMappedIpv4(bare) ?? bare;
  const parts = v4.split('.');
  if (parts.length === 4) {
    const nums = parts.map((p) => Number.parseInt(p, 10));
    const valid = nums.every(
      (n, idx) => Number.isInteger(n) && n >= 0 && n <= 255 && String(n) === parts[idx]
    );
    if (valid && nums[0] === 127) {
      return `${nums[0]}.${nums[1]}.${nums[2]}.${nums[3]}`;
    }
  }
  return null;
}

/**
 * Validate an Ollama/remote host URL and reconstruct its origin from
 * allowlisted/validated components so downstream HTTP calls have no tainted URL.
 */
export async function resolveAllowedOrigin(raw: string): Promise<string> {
  const parsed = await assertAllowedHttpUrlWithDns(raw);
  const protocol = parsed.protocol === 'https:' ? 'https:' : 'http:';
  const host = matchAllowlistedHost(parsed.hostname.toLowerCase());
  if (!host) {
    throw new UrlNotAllowedError('URL host is not allowed');
  }
  if (parsed.port) {
    const portNum = Number.parseInt(parsed.port, 10);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      throw new UrlNotAllowedError('Invalid URL port');
    }
    return `${protocol}//${host}:${portNum}`;
  }
  return `${protocol}//${host}`;
}
