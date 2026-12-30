jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    mcpServer: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  },
}));

jest.mock('../middleware/auth', () => ({
  __esModule: true,
  default: (req: { userId?: number }, _res: unknown, next: () => void) => {
    req.userId = 7;
    next();
  },
}));

jest.mock('../services/mcp/mcpClient', () => ({
  listMcpTools: jest.fn(),
  callMcpTool: jest.fn(),
}));

const request = require('supertest');
import app from '../app';
import prisma from '../config/prisma';
import { encryptSecret } from '../utils/secretCrypto';
import { listMcpTools } from '../services/mcp/mcpClient';

const mockedMcp = prisma.mcpServer as unknown as {
  findMany: jest.Mock;
  findFirst: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  deleteMany: jest.Mock;
};
const mockedListMcpTools = listMcpTools as jest.Mock;

describe('/api/mcp-servers routes', () => {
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

  it('lists servers without leaking encrypted header values', async () => {
    mockedMcp.findMany.mockResolvedValueOnce([
      {
        id: 1,
        userId: 7,
        name: 'Local MCP',
        url: 'http://127.0.0.1:3100/mcp',
        headersEnc: encryptSecret(JSON.stringify({ Authorization: 'Bearer top-secret' }), 7),
        enabled: true,
        requireApproval: true,
        cachedTools: [{ name: 'ping' }],
        lastCheckedAt: null,
        lastError: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const res = await request(app).get('/api/mcp-servers');
    expect(res.status).toBe(200);
    expect(res.body.servers).toHaveLength(1);
    expect(res.body.servers[0].hasHeaders).toBe(true);
    expect(res.body.servers[0].headerKeys).toEqual(['Authorization']);
    expect(JSON.stringify(res.body)).not.toContain('top-secret');
    expect(res.body.servers[0].headersEnc).toBeUndefined();
  });

  it('rejects non-allowlisted HTTP URLs on create and allows loopback HTTP', async () => {
    const badRes = await request(app).post('/api/mcp-servers').send({
      name: 'Unsafe',
      url: 'http://example.com/mcp',
    });
    expect(badRes.status).toBe(400);

    mockedMcp.create.mockResolvedValueOnce({
      id: 2,
      userId: 7,
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
      cachedTools: null,
      lastCheckedAt: null,
      lastError: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const okRes = await request(app).post('/api/mcp-servers').send({
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.server.name).toBe('Local');
  });

  it('tests and syncs tools via POST /api/mcp-servers/:id/test', async () => {
    mockedMcp.findFirst.mockResolvedValueOnce({
      id: 2,
      userId: 7,
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
    });
    mockedListMcpTools.mockResolvedValueOnce([
      { name: 'echo', description: 'Echo text' },
    ]);
    mockedMcp.update.mockResolvedValueOnce({
      id: 2,
      userId: 7,
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
      cachedTools: [{ name: 'echo', description: 'Echo text' }],
      lastCheckedAt: new Date(),
      lastError: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await request(app).post('/api/mcp-servers/2/test');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.tools).toHaveLength(1);
    expect(res.body.server.toolsCount).toBe(1);
  });

  it('rejects forbidden or CRLF headers and handles 404/502/409 paths', async () => {
    const hostRes = await request(app).post('/api/mcp-servers').send({
      name: 'BadHeader',
      url: 'http://127.0.0.1:3100/mcp',
      headers: { Host: 'evil.internal' },
    });
    expect(hostRes.status).toBe(400);

    const crlfRes = await request(app).post('/api/mcp-servers').send({
      name: 'BadCrlf',
      url: 'http://127.0.0.1:3100/mcp',
      headers: { Authorization: "Bearer ok\r\nX-Injected: 1" },
    });
    expect(crlfRes.status).toBe(400);

    mockedMcp.findFirst.mockResolvedValueOnce(null);
    const notFoundUpdate = await request(app).put('/api/mcp-servers/999').send({ name: 'X' });
    expect(notFoundUpdate.status).toBe(404);

    mockedMcp.deleteMany.mockResolvedValueOnce({ count: 0 });
    const notFoundDelete = await request(app).delete('/api/mcp-servers/999');
    expect(notFoundDelete.status).toBe(404);

    mockedMcp.findFirst.mockResolvedValueOnce({
      id: 2,
      userId: 7,
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
    });
    mockedListMcpTools.mockRejectedValueOnce(new Error('Connection refused'));
    mockedMcp.update.mockResolvedValueOnce({
      id: 2,
      userId: 7,
      name: 'Local',
      url: 'http://127.0.0.1:3100/mcp',
      headersEnc: null,
      enabled: true,
      requireApproval: true,
      cachedTools: null,
      lastCheckedAt: new Date(),
      lastError: 'Connection refused',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const failTestRes = await request(app).post('/api/mcp-servers/2/test');
    expect(failTestRes.status).toBe(502);
    expect(failTestRes.body.ok).toBe(false);
    expect(failTestRes.body.error).toBe('Connection refused');
  });
});
