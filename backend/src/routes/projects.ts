import express, { type Response } from 'express';
import logger from '../logger';
import auth from '../middleware/auth';
import type { AuthRequest } from '../types/express';
import {
  createProjectForUser,
  deleteProjectForUser,
  listProjectsForUser,
  ProjectValidationError,
  updateProjectForUser,
  type ProjectInput,
  type ProjectUpdateInput,
} from '../services/projectsService';

const router = express.Router();

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseDocIds(raw: unknown): number[] | undefined | null {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length > 100) return null;
  const out: number[] = [];
  for (const item of raw) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0) return null;
    out.push(item);
  }
  return out;
}

function parseCreate(body: unknown): ProjectInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name || name.length > 120) return null;
  if (b.description !== undefined && b.description !== null && typeof b.description !== 'string') return null;
  if (b.systemPrompt !== undefined && typeof b.systemPrompt !== 'string') return null;
  if (b.defaultProvider !== undefined && b.defaultProvider !== null && typeof b.defaultProvider !== 'string') return null;
  if (b.defaultModel !== undefined && b.defaultModel !== null && typeof b.defaultModel !== 'string') return null;
  if (b.color !== undefined && b.color !== null && typeof b.color !== 'string') return null;
  const documentIds = parseDocIds(b.documentIds);
  if (documentIds === null) return null;

  return {
    name,
    description: typeof b.description === 'string' ? b.description.trim().slice(0, 500) || null : null,
    systemPrompt: typeof b.systemPrompt === 'string' ? b.systemPrompt.slice(0, 8000) : '',
    defaultProvider: typeof b.defaultProvider === 'string' ? b.defaultProvider.trim().slice(0, 50) || null : null,
    defaultModel: typeof b.defaultModel === 'string' ? b.defaultModel.trim().slice(0, 255) || null : null,
    color: typeof b.color === 'string' ? b.color.trim().slice(0, 32) || null : null,
    documentIds,
  };
}

function parseUpdate(body: unknown): ProjectUpdateInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  const out: ProjectUpdateInput = {};
  if (b.name !== undefined) {
    if (typeof b.name !== 'string' || !b.name.trim() || b.name.trim().length > 120) return null;
    out.name = b.name.trim();
  }
  if (b.description !== undefined) {
    if (b.description !== null && typeof b.description !== 'string') return null;
    out.description = typeof b.description === 'string' ? b.description.trim().slice(0, 500) || null : null;
  }
  if (b.systemPrompt !== undefined) {
    if (typeof b.systemPrompt !== 'string') return null;
    out.systemPrompt = b.systemPrompt.slice(0, 8000);
  }
  if (b.defaultProvider !== undefined) {
    if (b.defaultProvider !== null && typeof b.defaultProvider !== 'string') return null;
    out.defaultProvider = typeof b.defaultProvider === 'string' ? b.defaultProvider.trim().slice(0, 50) || null : null;
  }
  if (b.defaultModel !== undefined) {
    if (b.defaultModel !== null && typeof b.defaultModel !== 'string') return null;
    out.defaultModel = typeof b.defaultModel === 'string' ? b.defaultModel.trim().slice(0, 255) || null : null;
  }
  if (b.color !== undefined) {
    if (b.color !== null && typeof b.color !== 'string') return null;
    out.color = typeof b.color === 'string' ? b.color.trim().slice(0, 32) || null : null;
  }
  if (b.documentIds !== undefined) {
    const documentIds = parseDocIds(b.documentIds);
    if (documentIds === null) return null;
    out.documentIds = documentIds;
  }
  return out;
}

router.get('/', auth, async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const projects = await listProjectsForUser(req.userId);
    res.json({ projects });
  } catch (err: unknown) {
    logger.error(`Failed to list projects: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to load projects' });
  }
});

router.post('/', auth, async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const input = parseCreate(req.body);
  if (!input) {
    res.status(400).json({ error: 'Invalid project payload' });
    return;
  }
  try {
    const project = await createProjectForUser(req.userId, input);
    res.status(201).json({ project });
  } catch (err: unknown) {
    if (err instanceof ProjectValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2002') {
      res.status(409).json({ error: 'Project with this name already exists' });
      return;
    }
    logger.error(`Failed to create project: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

router.put('/:id', auth, async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const id = parseId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid project id' });
    return;
  }
  const input = parseUpdate(req.body);
  if (!input) {
    res.status(400).json({ error: 'Invalid project update' });
    return;
  }
  try {
    const project = await updateProjectForUser(req.userId, id, input);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ project });
  } catch (err: unknown) {
    if (err instanceof ProjectValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: string }).code === 'P2002') {
      res.status(409).json({ error: 'Project with this name already exists' });
      return;
    }
    logger.error(`Failed to update project: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

router.delete('/:id', auth, async (req: AuthRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const id = parseId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid project id' });
    return;
  }
  try {
    const deleted = await deleteProjectForUser(req.userId, id);
    if (!deleted) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (err: unknown) {
    logger.error(`Failed to delete project: ${err instanceof Error ? err.message : String(err)}`);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

export default router;
