jest.mock('../config/prisma', () => ({
  __esModule: true,
  default: {
    project: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    document: {
      findMany: jest.fn(),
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

const request = require('supertest');
import app from '../app';
import prisma from '../config/prisma';

const mockedProject = prisma.project as unknown as {
  findMany: jest.Mock;
  findFirst: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  deleteMany: jest.Mock;
};
const mockedDocument = prisma.document as unknown as {
  findMany: jest.Mock;
};

describe('/api/projects routes', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('lists projects with documentIds and conversationCount', async () => {
    mockedProject.findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Legal',
        description: 'Contracts',
        systemPrompt: 'Act as legal counsel',
        defaultProvider: null,
        defaultModel: null,
        color: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        documents: [{ documentId: 10 }, { documentId: 11 }],
        _count: { conversations: 3 },
      },
    ]);

    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(200);
    expect(res.body.projects).toHaveLength(1);
    expect(res.body.projects[0]).toMatchObject({
      id: 1,
      name: 'Legal',
      documentIds: [10, 11],
      documentsCount: 2,
      conversationCount: 3,
    });
  });

  it('rejects creating a project with unowned documentIds', async () => {
    mockedDocument.findMany.mockResolvedValueOnce([{ id: 10 }]);

    const res = await request(app).post('/api/projects').send({
      name: 'Foreign Docs',
      documentIds: [10, 999],
    });
    expect(res.status).toBe(400);
    expect(mockedProject.create).not.toHaveBeenCalled();
  });

  it('creates and deletes a project for the authenticated user', async () => {
    mockedDocument.findMany.mockResolvedValueOnce([{ id: 10 }]);
    mockedProject.create.mockResolvedValueOnce({
      id: 2,
      name: 'Contracts',
      description: null,
      systemPrompt: 'Be concise',
      defaultProvider: null,
      defaultModel: null,
      color: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      documents: [{ documentId: 10 }],
      _count: { conversations: 0 },
    });

    const createRes = await request(app).post('/api/projects').send({
      name: 'Contracts',
      systemPrompt: 'Be concise',
      documentIds: [10],
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.project.documentIds).toEqual([10]);

    mockedProject.deleteMany.mockResolvedValueOnce({ count: 1 });
    const delRes = await request(app).delete('/api/projects/2');
    expect(delRes.status).toBe(200);
    expect(delRes.body).toEqual({ deleted: true, id: 2 });
  });

  it('handles PUT /api/projects/:id updates, 404 IDOR, and 409 duplicate name', async () => {
    mockedProject.findFirst.mockResolvedValueOnce(null);
    const notFoundRes = await request(app).put('/api/projects/999').send({ name: 'Missing' });
    expect(notFoundRes.status).toBe(404);

    mockedProject.findFirst.mockResolvedValueOnce({ id: 2, userId: 7 });
    mockedDocument.findMany.mockResolvedValueOnce([{ id: 10 }]);
    mockedProject.update.mockRejectedValueOnce(Object.assign(new Error('Unique'), { code: 'P2002' }));
    const dupRes = await request(app).put('/api/projects/2').send({ name: 'Legal', documentIds: [10] });
    expect(dupRes.status).toBe(409);

    mockedProject.findFirst.mockResolvedValueOnce({ id: 2, userId: 7 });
    mockedDocument.findMany.mockResolvedValueOnce([{ id: 10 }]);
    mockedProject.update.mockResolvedValueOnce({
      id: 2,
      name: 'Updated',
      description: null,
      systemPrompt: 'Updated prompt',
      defaultProvider: null,
      defaultModel: null,
      color: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      documents: [{ documentId: 10 }],
      _count: { conversations: 1 },
    });
    const okRes = await request(app)
      .put('/api/projects/2')
      .send({ name: 'Updated', systemPrompt: 'Updated prompt', documentIds: [10] });
    expect(okRes.status).toBe(200);
    expect(okRes.body.project.name).toBe('Updated');
  });
});
