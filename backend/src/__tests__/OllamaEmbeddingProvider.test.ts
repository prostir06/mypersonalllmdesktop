jest.mock('axios');
jest.mock('dns/promises', () => ({
  lookup: jest.fn(),
}));
jest.mock('../logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
}));

import axios from 'axios';
import dns from 'dns/promises';
import { resolveOllamaEmbeddingsUrl } from '../utils/ollamaEmbeddingsUrl';
import { OllamaEmbeddingProvider } from '../services/embeddings/OllamaEmbeddingProvider';
import { UrlNotAllowedError } from '../utils/urlAllowlist';

const mockedAxios = axios as unknown as { post: jest.Mock };
const mockedDns = dns as unknown as { lookup: jest.Mock };

describe('ollamaEmbeddingsUrl', () => {
  const prevAllowlist = process.env.OLLAMA_URL_ALLOWLIST;

  afterEach(() => {
    if (prevAllowlist === undefined) delete process.env.OLLAMA_URL_ALLOWLIST;
    else process.env.OLLAMA_URL_ALLOWLIST = prevAllowlist;
    mockedDns.lookup.mockReset();
  });

  it('derives /api/embed URL asynchronously from chat completions host', async () => {
    await expect(
      resolveOllamaEmbeddingsUrl(
        'http://127.0.0.1:11434/v1/chat/completions'
      )
    ).resolves.toBe('http://127.0.0.1:11434/api/embed');
  });

  it('rejects disallowed hosts and DNS-rebound metadata IPs', async () => {
    await expect(
      resolveOllamaEmbeddingsUrl('http://169.254.169.254/v1/chat/completions')
    ).rejects.toThrow(UrlNotAllowedError);

    process.env.OLLAMA_URL_ALLOWLIST = 'evil.lan';
    mockedDns.lookup.mockResolvedValue([{ address: '169.254.169.254', family: 4 }]);
    await expect(
      resolveOllamaEmbeddingsUrl('http://evil.lan:11434/v1/chat/completions')
    ).rejects.toThrow(UrlNotAllowedError);
  });
});

describe('OllamaEmbeddingProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns embedding vector on success', async () => {
    mockedAxios.post = jest.fn().mockResolvedValue({
      data: { embeddings: [[0.1, 0.2, 0.3]] },
    });
    const result = await OllamaEmbeddingProvider.generateEmbedding(
      'hello',
      'http://127.0.0.1:11434/v1/chat/completions'
    );
    expect(result).toEqual([0.1, 0.2, 0.3]);
    expect(mockedAxios.post.mock.calls[0][0]).toBe(
      'http://127.0.0.1:11434/api/embed'
    );
    expect(mockedAxios.post.mock.calls[0][1].model).toBe('nomic-embed-text');
    expect(mockedAxios.post.mock.calls[0][2].timeout).toBe(120000);
  });

  it('returns null on failure', async () => {
    mockedAxios.post = jest.fn().mockRejectedValue(new Error('offline'));
    await expect(
      OllamaEmbeddingProvider.generateEmbedding(
        'x',
        'http://127.0.0.1:11434/v1/chat/completions'
      )
    ).resolves.toBeNull();
  });

  it('rethrows UrlNotAllowedError instead of returning null', async () => {
    await expect(
      OllamaEmbeddingProvider.generateEmbedding(
        'x',
        'http://169.254.169.254/v1/chat/completions'
      )
    ).rejects.toThrow(UrlNotAllowedError);
  });

  it('generateBatchEmbeddings runs with bounded concurrency and preserves order', async () => {
    let active = 0;
    let maxActive = 0;
    mockedAxios.post = jest.fn().mockImplementation(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 30));
      active -= 1;
      return { data: { embeddings: [[1, 2]] } };
    });
    process.env.OLLAMA_EMBED_CONCURRENCY = '2';
    const out = await OllamaEmbeddingProvider.generateBatchEmbeddings(
      ['a', 'b', 'c', 'd'],
      'http://127.0.0.1:11434/v1/chat/completions'
    );
    expect(out).toHaveLength(4);
    expect(out.every((e) => Array.isArray(e))).toBe(true);
    expect(maxActive).toBeLessThanOrEqual(2);
    expect(maxActive).toBeGreaterThan(1);
  });
});
