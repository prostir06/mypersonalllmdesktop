/**
 * SSRF protection for outbound MCP Streamable HTTP server URLs.
 * - HTTP is allowed only for loopback, host.docker.internal, or explicit allowlist hosts.
 * - HTTPS is allowed for allowlisted hosts or public hosts whose DNS records do not
 *   resolve to loopback, private RFC1918/ULA, link-local, or cloud metadata IPs.
 */
import dns from 'dns/promises';
import net from 'net';
import { isUnsafeResolvedAddress, UrlNotAllowedError } from '../../utils/urlAllowlist';

const LOOPBACK_AND_DOCKER_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
]);

function getExtraAllowedHosts(): Set<string> {
  const hosts = new Set<string>();
  for (const rawEnv of [process.env.MCP_URL_ALLOWLIST, process.env.OLLAMA_URL_ALLOWLIST]) {
    if (!rawEnv) continue;
    for (const part of rawEnv.split(',')) {
      const h = part.trim().toLowerCase();
      if (h) hosts.add(h);
    }
  }
  return hosts;
}

function normalizeIp(ip: string): string {
  const cleaned = ip.replace(/^\[|\]$/g, '').toLowerCase();
  const dotted = cleaned.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dotted) return dotted[1];
  const hex = cleaned.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (hex) {
    const hi = parseInt(hex[1], 16);
    const lo = parseInt(hex[2], 16);
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  }
  return cleaned;
}

export function isPrivateOrInternalIp(ip: string): boolean {
  if (isUnsafeResolvedAddress(ip)) return true;
  const normalized = normalizeIp(ip);
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(normalized)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(normalized)) return true;
  // Carrier-grade NAT (RFC 6598: 100.64.0.0/10)
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(normalized)) return true;
  if (normalized === '::1') return true;
  // IPv6 Unique Local Addresses (fc00::/7 -> fc.. or fd..)
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;
  return false;
}

export async function assertAllowedMcpUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch (err: unknown) {
    throw new UrlNotAllowedError('Invalid MCP URL', { cause: err });
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UrlNotAllowedError('MCP URL scheme must be http or https');
  }

  if (url.username || url.password) {
    throw new UrlNotAllowedError('MCP URL credentials are not allowed');
  }

  const hostname = url.hostname.toLowerCase();
  const bareHost = hostname.replace(/^\[|\]$/g, '');
  if (!bareHost || bareHost === 'metadata.google.internal') {
    throw new UrlNotAllowedError('MCP URL host is not allowed');
  }

  const allowlisted =
    LOOPBACK_AND_DOCKER_HOSTS.has(hostname) ||
    LOOPBACK_AND_DOCKER_HOSTS.has(bareHost) ||
    getExtraAllowedHosts().has(hostname) ||
    getExtraAllowedHosts().has(bareHost);

  if (url.protocol === 'http:' && !allowlisted) {
    throw new UrlNotAllowedError(
      'HTTP MCP URLs are only allowed for localhost, host.docker.internal, or MCP_URL_ALLOWLIST hosts'
    );
  }

  if (net.isIP(bareHost)) {
    if (!allowlisted && isPrivateOrInternalIp(bareHost)) {
      throw new UrlNotAllowedError('MCP URL private/internal IP is not allowed');
    }
    if (isUnsafeResolvedAddress(bareHost)) {
      throw new UrlNotAllowedError('MCP URL host is not allowed');
    }
    return url;
  }

  if (allowlisted) {
    return url;
  }

  const records = await dns.lookup(bareHost, { all: true });
  if (!records || records.length === 0) {
    throw new UrlNotAllowedError('Could not resolve MCP URL hostname');
  }
  for (const record of records) {
    if (isPrivateOrInternalIp(record.address)) {
      throw new UrlNotAllowedError('MCP URL resolves to a private or internal IP address');
    }
  }

  return url;
}
