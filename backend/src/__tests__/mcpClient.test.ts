import {
  callMcpTool,
  listMcpTools,
  MAX_MCP_RESPONSE_BYTES,
  parseMcpJsonRpcResponse,
} from '../services/mcp/mcpClient';

describe('mcpClient', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('lists tools over JSON-RPC with Mcp-Session-Id propagation', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { capabilities: {} } }), {
          status: 200,
          headers: { 'content-type': 'application/json', 'mcp-session-id': 'sess-42' },
        })
      )
      .mockResolvedValueOnce(new Response('', { status: 202 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            result: {
              tools: [
                {
                  name: 'search_issues',
                  description: 'Search GitHub issues',
                  inputSchema: { type: 'object', properties: { q: { type: 'string' } } },
                  annotations: { readOnlyHint: true },
                },
              ],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    global.fetch = fetchMock as unknown as typeof fetch;

    const tools = await listMcpTools('http://127.0.0.1:3100/mcp', {
      Authorization: 'Bearer test-token',
      'Content-Type': 'text/plain',
    });

    expect(tools).toHaveLength(1);
    expect(tools[0]).toMatchObject({
      name: 'search_issues',
      description: 'Search GitHub issues',
      annotations: { readOnlyHint: true },
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    const thirdCallHeaders = (fetchMock.mock.calls[2][1] as RequestInit).headers as Record<string, string>;
    expect(thirdCallHeaders['Mcp-Session-Id']).toBe('sess-42');
    expect(thirdCallHeaders.Authorization).toBe('Bearer test-token');
    expect(thirdCallHeaders['Content-Type']).toBe('application/json');
    const deleteInit = fetchMock.mock.calls[3][1] as RequestInit;
    expect(deleteInit.method).toBe('DELETE');
  });

  it('rejects oversized MCP responses exceeding MAX_MCP_RESPONSE_BYTES', async () => {
    const oversized = 'x'.repeat(MAX_MCP_RESPONSE_BYTES + 10);
    const res = new Response(oversized, {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    await expect(parseMcpJsonRpcResponse(res)).rejects.toThrow(/maximum allowed size/i);
  });

  it('parses text/event-stream responses on tools/call and rejects isError results', async () => {
    const sseBody = [
      'event: message',
      'data: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"Issue #7 found"}]}}',
      '',
    ].join('\n');

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: {} }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(new Response('', { status: 202 }))
      .mockResolvedValueOnce(
        new Response(sseBody, {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        })
      );

    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await callMcpTool('http://127.0.0.1:3100/mcp', 'get_issue', { id: 7 });
    expect(result).toBe('Issue #7 found');

    const errFetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: {} }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(new Response('', { status: 202 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            result: { isError: true, content: [{ type: 'text', text: 'Permission denied' }] },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      );

    global.fetch = errFetchMock as unknown as typeof fetch;

    await expect(callMcpTool('http://127.0.0.1:3100/mcp', 'delete_repo', {})).rejects.toThrow(
      'Permission denied'
    );
  });
});
