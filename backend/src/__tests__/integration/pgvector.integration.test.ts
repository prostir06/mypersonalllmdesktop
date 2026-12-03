/**
 * Real pgvector database. Not part of `npm test` (Windows dev may have no Docker).
 * CI and `npm run test:integration` start a throwaway container and migrate from zero.
 */
import path from 'path';
import { spawnSync } from 'child_process';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

const backendRoot = path.join(__dirname, '../../..');

function migrate(databaseUrl: string): void {
  const result = spawnSync(
    'npx',
    ['prisma', 'migrate', 'deploy', '--config', 'prisma/prisma.config.ts'],
    {
      cwd: backendRoot,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      encoding: 'utf8',
      shell: process.platform === 'win32',
    }
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'prisma migrate deploy failed');
  }
}

describe('pgvector integration', () => {
  let container: StartedPostgreSqlContainer;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('pgvector/pgvector:0.8.7-pg15')
      .withDatabase('llm_assistant')
      .withUsername('postgres')
      .withPassword('password')
      .start();
    process.env.DATABASE_URL = container.getConnectionUri();
    migrate(process.env.DATABASE_URL);
  }, 180_000);

  afterAll(async () => {
    if (process.env.DATABASE_URL) {
      const { disconnectPrisma } = await import('../../config/prisma');
      await disconnectPrisma();
    }
    await container?.stop();
  });

  it('applies migrations from zero, including vector', async () => {
    const { prisma } = await import('../../config/prisma');
    expect(await prisma.user.count()).toBe(0);
    const extensions = await prisma.$queryRawUnsafe<Array<{ extname: string }>>(
      "SELECT extname FROM pg_extension WHERE extname = 'vector'"
    );
    expect(extensions).toHaveLength(1);
  });

  it('finds a message through the FTS query', async () => {
    const { prisma } = await import('../../config/prisma');
    const { buildMessageFtsQuery } = await import('../../utils/messageFts');
    const user = await prisma.user.create({
      data: { name: 'fts', email: `fts-${Date.now()}@test.local`, password: 'x' },
    });
    const conversation = await prisma.conversation.create({
      data: { userId: user.id, title: 'fts' },
    });
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'user',
        content: 'унікальний маркер інтеграції',
      },
    });
    const rows = await prisma.$queryRaw<Array<{ content: string }>>(
      buildMessageFtsQuery(user.id, 'маркер', null)
    );
    expect(rows.some((row) => row.content.includes('маркер'))).toBe(true);
  });

  it('records shared-key spend and blocks the next turn over the limit', async () => {
    const { prisma } = await import('../../config/prisma');
    const { assertSharedKeyQuota, recordUsage } = await import('../../services/usage/quota');
    const user = await prisma.user.create({
      data: {
        name: 'quota',
        email: `quota-${Date.now()}@test.local`,
        password: 'x',
        sharedKeyDailyLimitUsd: '0.50',
      },
    });
    await recordUsage({
      userId: user.id,
      provider: 'openai',
      model: 'gpt-4o-mini',
      promptTokens: 10,
      completionTokens: 5,
      costUsd: 1,
      sharedKey: true,
    });
    const saved = await prisma.usageLedger.findFirst({ where: { userId: user.id } });
    expect(saved?.sharedKey).toBe(true);
    await expect(
      assertSharedKeyQuota({ userId: user.id, sharedKey: true })
    ).rejects.toMatchObject({ statusCode: 429 });
  });

  it('writes chunks in batches and retrieves one by hybrid search', async () => {
    const { prisma } = await import('../../config/prisma');
    const { insertChunks } = await import('../../services/documents/indexing');
    const { findRelevantChunks } = await import('../../services/embeddings/retrieve');
    const user = await prisma.user.create({
      data: { name: 'rag', email: `rag-${Date.now()}@test.local`, password: 'x' },
    });
    const doc = await prisma.document.create({
      data: {
        userId: user.id,
        filename: 'hybrid.txt',
        fileType: 'text/plain',
        fileSize: 12,
        status: 'ready',
        embeddingProvider: 'openai',
      },
    });
    const filler = Array.from({ length: 1001 }, (_, index) => `batch-${index}`);
    await prisma.$transaction(async (tx) => {
      await insertChunks(tx, doc.id, filler, filler.map(() => null), false);
    });
    expect(await prisma.documentChunk.count({ where: { documentId: doc.id } })).toBe(1001);

    const vector = Array.from({ length: 768 }, () => 0.02);
    await prisma.$executeRawUnsafe(
      `INSERT INTO document_chunks (document_id, chunk_index, content, embedding)
       VALUES ($1, $2, $3, $4::vector)`,
      doc.id,
      1001,
      'hybrid marker token',
      `[${vector.join(',')}]`
    );
    const found = await findRelevantChunks(vector, user.id, [doc.id], 5, {}, 'openai', 'marker');
    expect(found.some((row) => row.content.includes('hybrid marker'))).toBe(true);
  });

  it('queryVectorRows orders 768-dim cosine similarity and isolates tenant and embeddingProvider', async () => {
    const { prisma } = await import('../../config/prisma');
    const { queryVectorRows } = await import('../../services/embeddings/vectorSearch');

    const [userA, userB] = await Promise.all([
      prisma.user.create({
        data: { name: 'vecA', email: `vecA-${Date.now()}@test.local`, password: 'x' },
      }),
      prisma.user.create({
        data: { name: 'vecB', email: `vecB-${Date.now()}@test.local`, password: 'x' },
      }),
    ]);

    const [docOpenAiA, docOllamaA, docOpenAiB] = await Promise.all([
      prisma.document.create({
        data: {
          userId: userA.id,
          filename: 'openai-a.txt',
          fileType: 'text/plain',
          fileSize: 10,
          status: 'ready',
          embeddingProvider: 'openai',
        },
      }),
      prisma.document.create({
        data: {
          userId: userA.id,
          filename: 'ollama-a.txt',
          fileType: 'text/plain',
          fileSize: 10,
          status: 'ready',
          embeddingProvider: 'ollama',
        },
      }),
      prisma.document.create({
        data: {
          userId: userB.id,
          filename: 'openai-b.txt',
          fileType: 'text/plain',
          fileSize: 10,
          status: 'ready',
          embeddingProvider: 'openai',
        },
      }),
    ]);

    const closeVec = Array.from({ length: 768 }, (_, i) => (i === 0 ? 1 : 0));
    const farVec = Array.from({ length: 768 }, (_, i) => (i === 0 ? 0.2 : i === 1 ? 0.98 : 0));

    await prisma.$executeRawUnsafe(
      `INSERT INTO document_chunks (document_id, chunk_index, content, embedding)
       VALUES ($1, 0, 'closest match', $4::vector),
              ($1, 1, 'farther match', $5::vector),
              ($2, 0, 'wrong provider', $4::vector),
              ($3, 0, 'other tenant', $4::vector)`,
      docOpenAiA.id,
      docOllamaA.id,
      docOpenAiB.id,
      `[${closeVec.join(',')}]`,
      `[${farVec.join(',')}]`
    );

    const rows = await queryVectorRows(closeVec, userA.id, [], 5, 'openai');
    expect(rows.map((r) => r.content)).toEqual(['closest match', 'farther match']);
    expect(Number(rows[0].similarity)).toBeGreaterThan(Number(rows[1].similarity));
  });

  it('queryFtsRows matches multi-word Ukrainian OR queries against content_tsv', async () => {
    const { prisma } = await import('../../config/prisma');
    const { queryFtsRows } = await import('../../services/embeddings/ftsSearch');

    const user = await prisma.user.create({
      data: { name: 'ftsUk', email: `ftsUk-${Date.now()}@test.local`, password: 'x' },
    });
    const doc = await prisma.document.create({
      data: {
        userId: user.id,
        filename: 'budget-ua.txt',
        fileType: 'text/plain',
        fileSize: 20,
        status: 'ready',
      },
    });

    await prisma.documentChunk.createMany({
      data: [
        {
          documentId: doc.id,
          chunkIndex: 0,
          content: 'Фінансовий бюджет проєкту затверджено на наступний квартал',
        },
        {
          documentId: doc.id,
          chunkIndex: 1,
          content: 'Технічна специфікація серверного обладнання',
        },
      ],
    });

    const rows = await queryFtsRows(
      'Який бюджет компанії у 2099 році?',
      user.id,
      [doc.id],
      5
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].content).toContain('бюджет');
  });
});
