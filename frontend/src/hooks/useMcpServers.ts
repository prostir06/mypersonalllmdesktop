import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  mcpServersAPI,
  type McpServerCreatePayload,
  type McpServerUpdatePayload,
} from '../services/api/mcpServers';

export const MCP_SERVERS_QUERY_KEY = ['mcp-servers'] as const;

export function useMcpServers() {
  return useQuery({
    queryKey: MCP_SERVERS_QUERY_KEY,
    queryFn: async () => {
      const res = await mcpServersAPI.list();
      return res.data.servers;
    },
  });
}

export function useCreateMcpServer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: McpServerCreatePayload) => mcpServersAPI.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MCP_SERVERS_QUERY_KEY });
    },
  });
}

export function useUpdateMcpServer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: McpServerUpdatePayload }) =>
      mcpServersAPI.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MCP_SERVERS_QUERY_KEY });
    },
  });
}

export function useDeleteMcpServer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => mcpServersAPI.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MCP_SERVERS_QUERY_KEY });
    },
  });
}

export function useTestMcpServer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => mcpServersAPI.test(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: MCP_SERVERS_QUERY_KEY });
    },
  });
}
