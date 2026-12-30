import type { AxiosResponse } from 'axios';
import { api } from './client';

export interface ProjectItem {
  id: number;
  name: string;
  description: string | null;
  systemPrompt: string;
  defaultProvider: string | null;
  defaultModel: string | null;
  color: string | null;
  documentIds: number[];
  documentsCount: number;
  conversationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string | null;
  systemPrompt?: string;
  defaultProvider?: string | null;
  defaultModel?: string | null;
  color?: string | null;
  documentIds?: number[];
}

export type ProjectUpdatePayload = Partial<ProjectCreatePayload>;

export const projectsAPI = {
  list: (): Promise<AxiosResponse<{ projects: ProjectItem[] }>> =>
    api.get('/projects'),
  create: (
    payload: ProjectCreatePayload
  ): Promise<AxiosResponse<{ project: ProjectItem }>> =>
    api.post('/projects', payload),
  update: (
    id: number,
    payload: ProjectUpdatePayload
  ): Promise<AxiosResponse<{ project: ProjectItem }>> =>
    api.put(`/projects/${id}`, payload),
  remove: (id: number): Promise<AxiosResponse<{ deleted: boolean; id: number }>> =>
    api.delete(`/projects/${id}`),
};
