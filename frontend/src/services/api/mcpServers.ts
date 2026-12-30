import type { AxiosResponse } from 'axios';
import { api } from './client';

export interface McpToolSummary {
  name: string;
  description?: string;
  annotations?: {
    readOnlyHint?: boolean;
  };
}

export interface McpServerItem {
  id: number;
  name: string;
  url: string;
  enabled: boolean;
  requireApproval: boolean;
  hasHeaders: boolean;
  headerKeys: string[];
  toolsCount: number;
  cachedTools: McpToolSummary[];
  lastCheckedAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface McpServerCreatePayload {
  name: string;
  url: string;
  headers?: Record<string, string>;
  enabled?: boolean;
  requireApproval?: boolean;
}

export interface McpServerUpdatePayload {
  name?: string;
  url?: string;
  headers?: Record<string, string>;
  clearHeaders?: boolean;
  enabled?: boolean;
  requireApproval?: boolean;
}

export interface McpServerTestResponse {
  ok: boolean;
  server: McpServerItem;
  tools: McpToolSummary[];
  error?: string;
}

export const mcpServersAPI = {
  list: (): Promise<AxiosResponse<{ servers: McpServerItem[] }>> =>
    api.get('/mcp-servers'),
  create: (
    payload: McpServerCreatePayload
  ): Promise<AxiosResponse<{ server: McpServerItem }>> =>
    api.post('/mcp-servers', payload),
  update: (
    id: number,
    payload: McpServerUpdatePayload
  ): Promise<AxiosResponse<{ server: McpServerItem }>> =>
    api.put(`/mcp-servers/${id}`, payload),
  remove: (id: number): Promise<AxiosResponse<{ deleted: boolean; id: number }>> =>
    api.delete(`/mcp-servers/${id}`),
  test: (id: number): Promise<AxiosResponse<McpServerTestResponse>> =>
    api.post(`/mcp-servers/${id}/test`),
};
