import express from 'express';
import type { Request } from 'express';

const request = require('supertest');
import requestId from '../middleware/requestId';
import errorHandler from '../middleware/errorHandler';
import type { RequestWithId } from '../types/express';

describe('requestId middleware', () => {
  it('generates X-Request-Id when client omits header', async () => {
    const app = express();
    app.use(requestId);
    app.get('/ping', (req: Request, res) => {
      res.json({ id: (req as RequestWithId).id });
    });

    const res = await request(app).get('/ping');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.id).toBe(res.headers['x-request-id']);
  });

  it('honors incoming X-Request-Id', async () => {
    const app = express();
    app.use(requestId);
    app.get('/ping', (req: Request, res) => {
      res.json({ id: (req as RequestWithId).id });
    });

    const res = await request(app)
      .get('/ping')
      .set('X-Request-Id', 'client-trace-1');
    expect(res.headers['x-request-id']).toBe('client-trace-1');
    expect(res.body.id).toBe('client-trace-1');
  });

  it('errorHandler includes requestId', async () => {
    const app = express();
    app.use(requestId);
    app.get('/boom', () => {
      const err = new Error('boom') as Error & { statusCode?: number };
      err.statusCode = 500;
      throw err;
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.requestId).toBeTruthy();
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });

  it('errorHandler includes requestId when an async handler throws', async () => {
    const app = express();
    app.use(requestId);
    app.get('/boom-async', async () => {
      const err = new Error('boom') as Error & { statusCode?: number };
      err.statusCode = 500;
      throw err;
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom-async');
    expect(res.status).toBe(500);
    expect(res.body.requestId).toBeTruthy();
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
    expect(res.body.error).toBeTruthy();
  });

  it('preserves 4xx err.message in production while masking 5xx as Internal Server Error', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const app = express();
      app.use(requestId);
      app.get('/bad-input', () => {
        const err = new Error('Некоректний формат') as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      });
      app.get('/crash', () => {
        const err = new Error('Sensitive SQL detail') as Error & { statusCode?: number };
        err.statusCode = 500;
        throw err;
      });
      app.use(errorHandler);

      const res400 = await request(app).get('/bad-input');
      expect(res400.status).toBe(400);
      expect(res400.body.error).toBe('Некоректний формат');
      expect(res400.body.stack).toBeUndefined();
      expect(res400.body.requestId).toBeTruthy();

      const res500 = await request(app).get('/crash');
      expect(res500.status).toBe(500);
      expect(res500.body.error).toBe('Internal Server Error');
      expect(res500.body.stack).toBeUndefined();
      expect(res500.body.requestId).toBeTruthy();
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
    }
  });
});