jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    mcpServer: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}));

import prisma from '../config/prisma';
import { encryptSecret } from '../utils/secretCrypto';
import {
  buildMcpToolName,
  decryptMcpHeaders,
  getUserMcpTools,
  resolveMcpToolByName,
} from '../services/mcp/mcpToolAdapter';
import { assertAllowedMcpUrl, isPrivateOrInternalIp } from '../services/mcp/mcpUrlSecurity';

const mockedFindMany = prisma.mcpServer.findMany as jest.Mock;
const mockedFindFirst = prisma.mcpServer.findFirst as jest.Mock;

describe('mcpUrlSecurity & mcpToolAdapter', () => {
  const prevEncKey = process.env.ENCRYPTION_KEY;

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
  });

  afterAll(() => {
    if (prevEncKey === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = prevEncKey;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('blocks private/metadata IPs and non-allowlisted HTTP URLs while allowing loopback HTTP', async () => {
    expect(isPrivateOrInternalIp('10.0.0.5')).toBe(true);
    expect(isPrivateOrInternalIp('172.16.0.1')).toBe(true);
    expect(isPrivateOrInternalIp('192.168.1.10')).toBe(true);
    expect(isPrivateOrInternalIp('169.254.169.254')).toBe(true);
    expect(isPrivateOrInternalIp('8.8.8.8')).toBe(false);

    await expect(assertAllowedMcpUrl('http://127.0.0.1:3100/mcp')).resolves.toBeInstanceOf(URL);
    await expect(assertAllowedMcpUrl('http://example.com/mcp')).rejects.toThrow(
      /HTTP MCP URLs are only allowed/i
    );
    await expect(assertAllowedMcpUrl('https://169.254.169.254/latest')).rejects.toThrow();
    await expect(assertAllowedMcpUrl('https://[::ffff:10.0.0.1]/mcp')).rejects.toThrow(
      /private\/internal IP/i
    );
    await expect(assertAllowedMcpUrl('https://100.64.0.1/mcp')).rejects.toThrow(
      /private\/internal IP/i
    );
    expect(buildMcpToolName(1, 'a.b')).not.toBe(buildMcpToolName(1, 'a/b'));
  });

  it('enforces HITL write category by default and allows read only when requireApproval=false and readOnlyHint=true', async () => {
    const encHeaders = encryptSecret(JSON.stringify({ Authorization: 'Bearer secret-123' }), 9);

    mockedFindMany.mockResolvedValueOnce([
      {
        id: 4,
        userId: 9,
        name: 'GitHub',
        url: 'http://127.0.0.1:3100/mcp',
        headersEnc: encHeaders,
        enabled: true,
        requireApproval: true,
        cachedTools: [
          { name: 'list_prs', description: 'List PRs', annotations: { readOnlyHint: true } },
        ],
      },
      {
        id: 5,
        userId: 9,
        name: 'Docs',
        url: 'http://127.0.0.1:3101/mcp',
        headersEnc: null,
        enabled: true,
        requireApproval: false,
        cachedTools: [
          { name: 'search_docs', description: 'Search docs', annotations: { readOnlyHint: true } },
          { name: 'write_doc', description: 'Write doc', annotations: { readOnlyHint: false } },
        ],
      },
    ]);

    const tools = await getUserMcpTools(9);
    expect(tools).toHaveLength(3);
    expect(tools[0].name).toBe(buildMcpToolName(4, 'list_prs'));
    expect(tools[0].category).toBe('write');
    expect(tools[1].name).toBe(buildMcpToolName(5, 'search_docs'));
    expect(tools[1].category).toBe('read');
    expect(tools[2].category).toBe('write');

    expect(decryptMcpHeaders(encHeaders, 9)).toEqual({ Authorization: 'Bearer secret-123' });
    expect(decryptMcpHeaders(encHeaders, 999)).toEqual({});
  });

  it('resolves an MCP tool by namespaced name for HITL approval', async () => {
    mockedFindFirst.mockResolvedValueOnce({
      id: 4,
      userId: 9,
      name: 'GitHub',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
      cachedTools: [{ name: 'create_issue', description: 'Create issue' }],
    });

    const tool = await resolveMcpToolByName(9, 'mcp__4__create_issue');
    expect(tool).toBeDefined();
    expect(tool?.category).toBe('write');
    const proposal = await tool?.describeProposal?.({ title: 'Bug' });
    expect(proposal?.title).toContain('GitHub / create_issue');
  });
});
