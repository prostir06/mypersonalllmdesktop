import assert from 'node:assert/strict';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { after, afterEach, describe, it } from 'node:test';
import { ARTIFACT_SANDBOX_CSP, UI_CSP } from './security';
import { resolveProxyTarget, startUiServer, type UiServer } from './uiServer';

const BACKEND = 'http://127.0.0.1:5000';

const tempDirs: string[] = [];

function makeUiRoot(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-server-'));
  tempDirs.push(dir);
  fs.writeFileSync(path.join(dir, 'index.html'), '<html>ok</html>');
  return dir;
}

function get(
  url: string
): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 0,
          body: Buffer.concat(chunks).toString('utf8'),
          headers: res.headers,
        });
      });
    });
    req.on('error', reject);
  });
}

function getRawPath(
  port: number,
  rawPath: string
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: rawPath, method: 'GET' },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('resolveProxyTarget', () => {
  it('rejects a malformed URL and a retargeted origin', () => {
    assert.throws(() => resolveProxyTarget('http://%', BACKEND), /Malformed URL/);
    assert.throws(
      () => resolveProxyTarget('http://evil.example/api/x', BACKEND),
      /Malformed URL/
    );
    assert.equal(
      resolveProxyTarget('/api/health', BACKEND).href,
      'http://127.0.0.1:5000/api/health'
    );
  });
});

describe('startUiServer', () => {
  const open: Array<() => Promise<void>> = [];
  const backendServers: http.Server[] = [];

  function trackBackend(backendServer: http.Server): void {
    backendServers.push(backendServer);
    open.push(
      () =>
        new Promise((resolve, reject) => {
          backendServer.close((err) => (err ? reject(err) : resolve()));
          backendServer.closeAllConnections?.();
        })
    );
  }

  afterEach(async () => {
    while (open.length) {
      const close = open.pop();
      if (close) await close();
    }
  });

  after(() => {
    for (const backendServer of backendServers) {
      backendServer.closeAllConnections?.();
    }
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back when the preferred port is busy', async () => {
    const uiRoot = makeUiRoot();
    const first = await startUiServer({ uiRoot, backendOrigin: BACKEND, port: 0 });
    open.push(() => first.close());
    const second = await startUiServer({
      uiRoot,
      backendOrigin: BACKEND,
      port: first.port,
    });
    open.push(() => second.close());
    assert.notEqual(second.port, first.port);
    const page = await get(`http://127.0.0.1:${second.port}/`);
    assert.equal(page.status, 200);
    assert.match(page.body, /ok/);
  });

  it('returns 400 for a malformed path or null byte', async () => {
    const errors: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args);
    };
    try {
      const ui = await startServer();
      const malformed = await get(`http://127.0.0.1:${ui.port}/%`);
      assert.equal(malformed.status, 400);
      const nullByte = await get(`http://127.0.0.1:${ui.port}/index.html%00.js`);
      assert.equal(nullByte.status, 400);
      assert.equal(errors.length, 0);
    } finally {
      console.error = original;
    }
  });

  it('returns 403 for sibling directory traversal', async () => {
    const uiRoot = makeUiRoot();
    const siblingDir = `${uiRoot}-secret`;
    fs.mkdirSync(siblingDir, { recursive: true });
    tempDirs.push(siblingDir);
    fs.writeFileSync(path.join(siblingDir, 'secret.txt'), 'top-secret');

    const ui = await startUiServer({ uiRoot, backendOrigin: BACKEND, port: 0 });
    open.push(() => ui.close());

    const encodedTraversal = await getRawPath(
      ui.port,
      `/%2e%2e/${path.basename(siblingDir)}/secret.txt`
    );
    assert.equal(encodedTraversal.status, 403);

    const rawTraversal = await getRawPath(
      ui.port,
      `/../${path.basename(siblingDir)}/secret.txt`
    );
    assert.equal(rawTraversal.status, 403);
  });

  it('returns 404 for missing .js asset while serving 200 SPA fallback for routes and /dashboard?file=report.pdf', async () => {
    const uiRoot = makeUiRoot();
    fs.mkdirSync(path.join(uiRoot, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(uiRoot, 'assets', 'app.js'), 'console.log(1);');
    fs.writeFileSync(
      path.join(uiRoot, 'artifact-sandbox.html'),
      '<!doctype html><html>sandbox</html>'
    );

    const ui = await startUiServer({ uiRoot, backendOrigin: BACKEND, port: 0 });
    open.push(() => ui.close());

    const missingJs = await get(`http://127.0.0.1:${ui.port}/assets/missing.js`);
    assert.equal(missingJs.status, 404);
    assert.equal(missingJs.body, 'Not found');

    const existingJs = await get(`http://127.0.0.1:${ui.port}/assets/app.js`);
    assert.equal(existingJs.status, 200);
    assert.equal(existingJs.body, 'console.log(1);');
    assert.equal(existingJs.headers['content-security-policy'], UI_CSP);

    const sandboxHtml = await get(
      `http://127.0.0.1:${ui.port}/artifact-sandbox.html`
    );
    assert.equal(sandboxHtml.status, 200);
    assert.equal(
      sandboxHtml.headers['content-security-policy'],
      ARTIFACT_SANDBOX_CSP
    );

    const spaRoute = await get(`http://127.0.0.1:${ui.port}/chat/123`);
    assert.equal(spaRoute.status, 200);
    assert.match(spaRoute.body, /ok/);

    const spaQueryWithDot = await get(
      `http://127.0.0.1:${ui.port}/dashboard?file=report.pdf`
    );
    assert.equal(spaQueryWithDot.status, 200);
    assert.match(spaQueryWithDot.body, /ok/);
  });

  it('logs an unexpected request error and returns 500', async () => {
    const errors: unknown[][] = [];
    const originalError = console.error;
    const promisesMut = fs.promises as unknown as {
      stat: typeof fs.promises.stat;
    };
    const originalStat = promisesMut.stat;
    console.error = (...args: unknown[]) => {
      errors.push(args);
    };
    promisesMut.stat = async () => {
      throw new Error('stat blew up');
    };
    try {
      const ui = await startServer();
      const res = await get(`http://127.0.0.1:${ui.port}/`);
      assert.equal(res.status, 500);
      assert.equal(res.body, 'Internal error');
      assert.equal(errors.length, 1);
      assert.match(String(errors[0][1]), /stat blew up/);
    } finally {
      promisesMut.stat = originalStat;
      console.error = originalError;
    }
  });

  it('proxies /api?ping=1, forwards X-Forwarded-*, and aborts SSE upstream within <200ms on client drop', async () => {
    const seen: Record<string, string | string[] | undefined> = {};
    let sseConnectedAt = 0;
    let sseUpstreamClosedAt = 0;
    let resolveSseClosed: (() => void) | null = null;
    const sseClosedPromise = new Promise<void>((resolve) => {
      resolveSseClosed = resolve;
    });

    const backendServer = http.createServer((req, res) => {
      if (req.url === '/api?ping=1') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ pong: 1 }));
        return;
      }
      if (req.url === '/api/echo') {
        Object.assign(seen, req.headers);
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('echo');
        return;
      }
      if (req.url === '/api/sse') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(':ok\n\n');
        res.on('close', () => {
          sseUpstreamClosedAt = Date.now();
          resolveSseClosed?.();
        });
        return;
      }
      res.writeHead(404).end();
    });
    await new Promise<void>((resolve) =>
      backendServer.listen(0, '127.0.0.1', resolve)
    );
    trackBackend(backendServer);

    const address = backendServer.address();
    if (!address || typeof address === 'string') throw new Error('no backend port');
    const ui = await startUiServer({
      uiRoot: makeUiRoot(),
      backendOrigin: `http://127.0.0.1:${address.port}`,
      port: 0,
      proxyHeadersTimeoutMs: 500,
    });
    open.push(() => ui.close());

    const ping = await get(`http://127.0.0.1:${ui.port}/api?ping=1`);
    assert.equal(ping.status, 200);
    assert.equal(ping.body, '{"pong":1}');

    const echoed = await get(`http://127.0.0.1:${ui.port}/api/echo`);
    assert.equal(echoed.status, 200);
    assert.equal(seen['x-forwarded-proto'], 'http');
    assert.equal(typeof seen['x-forwarded-for'], 'string');
    assert.equal(typeof seen['x-forwarded-host'], 'string');

    await new Promise<void>((resolve, reject) => {
      const clientReq = http.get(
        `http://127.0.0.1:${ui.port}/api/sse`,
        (clientRes) => {
          clientRes.once('data', () => {
            sseConnectedAt = Date.now();
            clientReq.destroy();
            resolve();
          });
        }
      );
      clientReq.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code !== 'ECONNRESET') reject(err);
      });
    });

    await Promise.race([
      sseClosedPromise,
      new Promise<void>((_, reject) =>
        setTimeout(() => reject(new Error('SSE upstream did not close in <200ms')), 200)
      ),
    ]);
    const elapsed = sseUpstreamClosedAt - sseConnectedAt;
    assert.ok(
      elapsed < 200,
      `Expected SSE upstream res.on("close") in <200ms, took ${elapsed}ms`
    );
  });

  it('returns 502 when the backend does not answer in time', async () => {
    const backendServer = http.createServer(() => {
      /* hang until the proxy times out */
    });
    await new Promise<void>((resolve) =>
      backendServer.listen(0, '127.0.0.1', resolve)
    );
    trackBackend(backendServer);
    const address = backendServer.address();
    if (!address || typeof address === 'string') throw new Error('no backend port');
    const ui = await startUiServer({
      uiRoot: makeUiRoot(),
      backendOrigin: `http://127.0.0.1:${address.port}`,
      port: 0,
      proxyHeadersTimeoutMs: 50,
    });
    open.push(() => ui.close());
    const res = await get(`http://127.0.0.1:${ui.port}/api/hang`);
    assert.equal(res.status, 502);
    assert.match(res.body, /Backend timeout/);
  });

  it('logs a warning when upstream proxy response stream errors mid-response', async () => {
    const net = await import('node:net');
    const warnings: unknown[][] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };

    const rawServer = net.createServer((socket) => {
      socket.once('data', () => {
        socket.write(
          'HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\nNOT_HEX_CHUNK\r\n'
        );
        socket.destroy();
      });
    });
    await new Promise<void>((resolve) =>
      rawServer.listen(0, '127.0.0.1', resolve)
    );
    open.push(
      () =>
        new Promise((resolve) => {
          rawServer.close(() => resolve());
        })
    );
    const address = rawServer.address();
    if (!address || typeof address === 'string') throw new Error('no raw port');

    try {
      const ui = await startUiServer({
        uiRoot: makeUiRoot(),
        backendOrigin: `http://127.0.0.1:${address.port}`,
        port: 0,
      });
      open.push(() => ui.close());
      await get(`http://127.0.0.1:${ui.port}/api/corrupt`).catch(() => undefined);
      await new Promise((r) => setTimeout(r, 30));
      assert.ok(warnings.length >= 1, 'Expected console.warn for proxy stream error');
    } finally {
      console.warn = originalWarn;
    }
  });

  it('sets aligned CSP, Referrer-Policy, and Permissions-Policy headers on static UI responses', async () => {
    const ui = await startServer();
    fs.writeFileSync(path.join(tempDirs[tempDirs.length - 1], 'artifact-sandbox.html'), '<html></html>');

    const rootRes = await get(`http://127.0.0.1:${ui.port}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers['content-security-policy'], UI_CSP);
    assert.match(String(rootRes.headers['content-security-policy']), /object-src 'none'/);
    assert.equal(rootRes.headers['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.equal(
      rootRes.headers['permissions-policy'],
      'camera=(), geolocation=(), payment=(), usb=()'
    );

    const sandboxRes = await get(`http://127.0.0.1:${ui.port}/artifact-sandbox.html`);
    assert.equal(sandboxRes.status, 200);
    assert.equal(sandboxRes.headers['content-security-policy'], ARTIFACT_SANDBOX_CSP);
    assert.match(String(sandboxRes.headers['content-security-policy']), /object-src 'none'/);
    assert.match(String(sandboxRes.headers['content-security-policy']), /base-uri 'self'/);
  });

  async function startServer(): Promise<UiServer> {
    const ui = await startUiServer({
      uiRoot: makeUiRoot(),
      backendOrigin: BACKEND,
      port: 0,
    });
    open.push(() => ui.close());
    return ui;
  }
});
