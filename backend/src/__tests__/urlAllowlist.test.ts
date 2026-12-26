import {
  assertAllowedHttpUrl,
  assertAllowedHttpUrlWithDns,
  isUnsafeResolvedAddress,
  resolveAllowedOrigin,
  UrlNotAllowedError,
} from '../utils/urlAllowlist';

jest.mock('dns/promises', () => ({
  lookup: jest.fn(),
}));

const dns = require('dns/promises') as { lookup: jest.Mock };

describe('assertAllowedHttpUrl', () => {
  const prev = process.env.OLLAMA_URL_ALLOWLIST;

  afterEach(() => {
    if (prev === undefined) delete process.env.OLLAMA_URL_ALLOWLIST;
    else process.env.OLLAMA_URL_ALLOWLIST = prev;
    dns.lookup.mockReset();
  });

  it('allows 127.0.0.1 with path', () => {
    const u = assertAllowedHttpUrl(
      'http://127.0.0.1:11434/v1/chat/completions'
    );
    expect(u.hostname).toBe('127.0.0.1');
    expect(u.port).toBe('11434');
  });

  it('allows localhost', () => {
    expect(assertAllowedHttpUrl('http://localhost:11434').hostname).toBe(
      'localhost'
    );
  });

  it('allows host.docker.internal', () => {
    expect(
      assertAllowedHttpUrl(
        'http://host.docker.internal:11434/v1/chat/completions'
      ).hostname
    ).toBe('host.docker.internal');
  });

  it('rejects link-local metadata IP', () => {
    expect(() =>
      assertAllowedHttpUrl('http://169.254.169.254/latest/meta-data')
    ).toThrow(/not allowed/i);
  });

  it('rejects non-http(s) schemes', () => {
    expect(() => assertAllowedHttpUrl('file:///etc/passwd')).toThrow();
  });

  it('rejects arbitrary public host by default', () => {
    expect(() =>
      assertAllowedHttpUrl('http://evil.example.com/v1/chat')
    ).toThrow(/not allowed/i);
  });

  it('allows extra hostname from OLLAMA_URL_ALLOWLIST', () => {
    process.env.OLLAMA_URL_ALLOWLIST = 'ollama.lan,my-pc.local';
    expect(
      assertAllowedHttpUrl('http://ollama.lan:11434/api/tags').hostname
    ).toBe('ollama.lan');
  });

  it('rejects URLs containing embedded credentials', () => {
    expect(() =>
      assertAllowedHttpUrl('http://user:pass@localhost:11434/api/tags')
    ).toThrow(UrlNotAllowedError);
    expect(() =>
      assertAllowedHttpUrl('http://user@127.0.0.1:11434/api/tags')
    ).toThrow(UrlNotAllowedError);
  });

  it('rejects IPv4-mapped IPv6 metadata and unspecified literal URLs', () => {
    expect(() =>
      assertAllowedHttpUrl('http://[::ffff:169.254.169.254]/latest/meta-data')
    ).toThrow(UrlNotAllowedError);
    expect(() =>
      assertAllowedHttpUrl('http://[::ffff:0.0.0.0]:11434/')
    ).toThrow(UrlNotAllowedError);
  });
});

describe('assertAllowedHttpUrlWithDns', () => {
  const prev = process.env.OLLAMA_URL_ALLOWLIST;

  afterEach(() => {
    if (prev === undefined) delete process.env.OLLAMA_URL_ALLOWLIST;
    else process.env.OLLAMA_URL_ALLOWLIST = prev;
    dns.lookup.mockReset();
  });

  it('rejects allowlisted host that resolves to link-local', async () => {
    process.env.OLLAMA_URL_ALLOWLIST = 'evil.lan';
    dns.lookup.mockResolvedValue([{ address: '169.254.169.254', family: 4 }]);
    await expect(
      assertAllowedHttpUrlWithDns('http://evil.lan:11434')
    ).rejects.toThrow(/blocked address/i);
  });

  it('allows allowlisted host that resolves to RFC1918', async () => {
    process.env.OLLAMA_URL_ALLOWLIST = 'ollama.lan';
    dns.lookup.mockResolvedValue([{ address: '192.168.1.10', family: 4 }]);
    const u = await assertAllowedHttpUrlWithDns('http://ollama.lan:11434');
    expect(u.hostname).toBe('ollama.lan');
  });

  it('skips DNS for literal loopback IP', async () => {
    const u = await assertAllowedHttpUrlWithDns('http://127.0.0.1:11434');
    expect(u.hostname).toBe('127.0.0.1');
    expect(dns.lookup).not.toHaveBeenCalled();
  });
});

describe('isUnsafeResolvedAddress', () => {
  it('flags link-local and unspecified while keeping loopback allowed', () => {
    expect(isUnsafeResolvedAddress('169.254.1.1')).toBe(true);
    expect(isUnsafeResolvedAddress('0.0.0.0')).toBe(true);
    expect(isUnsafeResolvedAddress('fe80::1')).toBe(true);
    expect(isUnsafeResolvedAddress('192.168.0.1')).toBe(false);
    expect(isUnsafeResolvedAddress('127.0.0.1')).toBe(false);
    expect(isUnsafeResolvedAddress('::1')).toBe(false);
  });

  it('blocks dotted and hex IPv4-mapped IPv6 cloud metadata and unspecified addresses', () => {
    expect(isUnsafeResolvedAddress('::ffff:169.254.169.254')).toBe(true);
    expect(isUnsafeResolvedAddress('::ffff:a9fe:a9fe')).toBe(true);
    expect(isUnsafeResolvedAddress('::ffff:0.0.0.0')).toBe(true);
    expect(isUnsafeResolvedAddress('::ffff:0:0')).toBe(true);
  });
});

describe('resolveAllowedOrigin', () => {
  const prev = process.env.OLLAMA_URL_ALLOWLIST;

  afterEach(() => {
    if (prev === undefined) delete process.env.OLLAMA_URL_ALLOWLIST;
    else process.env.OLLAMA_URL_ALLOWLIST = prev;
    dns.lookup.mockReset();
  });

  it('reconstructs loopback IPv4, IPv6, and custom port origins', async () => {
    await expect(
      resolveAllowedOrigin('http://127.0.0.1:11434/v1/chat/completions')
    ).resolves.toBe('http://127.0.0.1:11434');
    await expect(
      resolveAllowedOrigin('http://[::1]:11434/api/tags')
    ).resolves.toBe('http://[::1]:11434');
    dns.lookup.mockResolvedValueOnce([{ address: '127.0.0.1', family: 4 }]);
    await expect(
      resolveAllowedOrigin('https://localhost/api/tags')
    ).resolves.toBe('https://localhost');
    dns.lookup.mockResolvedValueOnce([{ address: '127.0.0.1', family: 4 }]);
    await expect(
      resolveAllowedOrigin('http://LOCALHOST:11434/api/tags')
    ).resolves.toBe('http://localhost:11434');
    await expect(
      resolveAllowedOrigin('http://[::ffff:127.0.0.1]:11434/api/tags')
    ).resolves.toBe('http://127.0.0.1:11434');
  });

  it('reconstructs allowlisted host origin from OLLAMA_URL_ALLOWLIST', async () => {
    process.env.OLLAMA_URL_ALLOWLIST = 'ollama.lan';
    dns.lookup.mockResolvedValue([{ address: '192.168.1.10', family: 4 }]);
    await expect(
      resolveAllowedOrigin('http://ollama.lan:11434/v1/chat/completions')
    ).resolves.toBe('http://ollama.lan:11434');
  });

  it('rejects non-allowlisted hosts and invalid ports', async () => {
    await expect(
      resolveAllowedOrigin('http://169.254.169.254/latest/meta-data')
    ).rejects.toThrow(/not allowed/i);
    await expect(
      resolveAllowedOrigin('http://127.0.0.1:99999/api/tags')
    ).rejects.toThrow(/Invalid URL/i);
  });
});
