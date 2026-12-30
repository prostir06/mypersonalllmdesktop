import prisma from '../config/prisma';
import logger from '../logger';

export interface ProjectInput {
  name: string;
  description?: string | null;
  systemPrompt?: string;
  defaultProvider?: string | null;
  defaultModel?: string | null;
  color?: string | null;
  documentIds?: number[];
}

export interface ProjectUpdateInput {
  name?: string;
  description?: string | null;
  systemPrompt?: string;
  defaultProvider?: string | null;
  defaultModel?: string | null;
  color?: string | null;
  documentIds?: number[];
}

export interface ProjectChatContext {
  projectId: number;
  systemPrompt: string;
  documentIds: number[];
}

export class ProjectValidationError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'ProjectValidationError';
    this.statusCode = statusCode;
  }
}

function normalizeDocIds(raw?: number[]): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  for (const id of raw) {
    if (Number.isInteger(id) && id > 0) seen.add(id);
  }
  return Array.from(seen);
}

async function assertOwnedDocumentIds(
  db: Pick<typeof prisma, 'document'>,
  userId: number,
  docIds: number[]
): Promise<void> {
  if (docIds.length === 0) return;
  const owned = await db.document.findMany({
    where: { userId, id: { in: docIds } },
    select: { id: true },
  });
  if (owned.length !== docIds.length) {
    throw new ProjectValidationError(400, 'One or more documents were not found');
  }
}

function isPrismaCode(err: unknown, code: string): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === code;
}

function serializeProject(row: {
  id: number;
  name: string;
  description: string | null;
  systemPrompt: string;
  defaultProvider: string | null;
  defaultModel: string | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
  documents?: Array<{ documentId: number }>;
  _count?: { conversations?: number };
}) {
  const documentIds = (row.documents ?? []).map((d) => d.documentId);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    systemPrompt: row.systemPrompt,
    defaultProvider: row.defaultProvider,
    defaultModel: row.defaultModel,
    color: row.color,
    documentIds,
    documentsCount: documentIds.length,
    conversationCount: row._count?.conversations ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listProjectsForUser(userId: number) {
  const rows = await prisma.project.findMany({
    where: { userId },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    include: {
      documents: { select: { documentId: true } },
      _count: { select: { conversations: true } },
    },
  });
  return rows.map(serializeProject);
}

export async function createProjectForUser(userId: number, input: ProjectInput) {
  const docIds = normalizeDocIds(input.documentIds);
  await assertOwnedDocumentIds(prisma, userId, docIds);

  try {
    const created = await prisma.project.create({
      data: {
        userId,
        name: input.name,
        description: input.description ?? null,
        systemPrompt: input.systemPrompt ?? '',
        defaultProvider: input.defaultProvider ?? null,
        defaultModel: input.defaultModel ?? null,
        color: input.color ?? null,
        ...(docIds.length > 0
          ? { documents: { create: docIds.map((documentId) => ({ documentId })) } }
          : {}),
      },
      include: {
        documents: { select: { documentId: true } },
        _count: { select: { conversations: true } },
      },
    });
    return serializeProject(created);
  } catch (err: unknown) {
    if (isPrismaCode(err, 'P2003')) {
      throw new ProjectValidationError(400, 'One or more documents were not found');
    }
    throw err;
  }
}

export async function updateProjectForUser(
  userId: number,
  projectId: number,
  input: ProjectUpdateInput
) {
  const hasDocUpdate = input.documentIds !== undefined;
  const docIds = normalizeDocIds(input.documentIds);

  const runUpdate = async (db: Pick<typeof prisma, 'project' | 'document'>) => {
    const existing = await db.project.findFirst({ where: { id: projectId, userId } });
    if (!existing) return null;

    if (hasDocUpdate) {
      await assertOwnedDocumentIds(db, userId, docIds);
    }

    const updated = await db.project.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.systemPrompt !== undefined ? { systemPrompt: input.systemPrompt } : {}),
        ...(input.defaultProvider !== undefined ? { defaultProvider: input.defaultProvider } : {}),
        ...(input.defaultModel !== undefined ? { defaultModel: input.defaultModel } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(hasDocUpdate
          ? {
              documents: {
                deleteMany: {},
                ...(docIds.length > 0
                  ? { create: docIds.map((documentId) => ({ documentId })) }
                  : {}),
              },
            }
          : {}),
      },
      include: {
        documents: { select: { documentId: true } },
        _count: { select: { conversations: true } },
      },
    });
    return serializeProject(updated);
  };

  try {
    if (typeof prisma.$transaction === 'function') {
      return await prisma.$transaction((tx) => runUpdate(tx));
    }
    return await runUpdate(prisma);
  } catch (err: unknown) {
    if (isPrismaCode(err, 'P2003')) {
      throw new ProjectValidationError(400, 'One or more documents were not found');
    }
    if (isPrismaCode(err, 'P2025')) {
      return null;
    }
    throw err;
  }
}

export async function deleteProjectForUser(userId: number, projectId: number): Promise<boolean> {
  const deleted = await prisma.project.deleteMany({ where: { id: projectId, userId } });
  return deleted.count > 0;
}

export async function getProjectChatContext(
  userId: number | undefined,
  conversationId: number
): Promise<ProjectChatContext | null> {
  if (!userId || !prisma.conversation?.findFirst) return null;
  try {
    const conv = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      select: {
        projectId: true,
        project: {
          select: {
            id: true,
            systemPrompt: true,
            documents: { select: { documentId: true } },
          },
        },
      },
    });
    if (!conv?.project) return null;
    return {
      projectId: conv.project.id,
      systemPrompt: conv.project.systemPrompt || '',
      documentIds: conv.project.documents.map((d) => d.documentId),
    };
  } catch (err: unknown) {
    logger.warn(
      `Project chat context lookup skipped: ${err instanceof Error ? err.message : String(err)}`
    );
    return null;
  }
}
