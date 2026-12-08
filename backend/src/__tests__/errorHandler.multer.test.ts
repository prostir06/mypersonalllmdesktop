import errorHandler from '../middleware/errorHandler';

function run(err: Error & { code?: string; name?: string }) {
  const json = jest.fn();
  const res = { status: jest.fn().mockReturnValue({ json }) } as any;
  errorHandler(err, { url: '/x', method: 'POST' } as any, res, jest.fn());
  return { status: res.status.mock.calls[0][0], body: json.mock.calls[0][0] };
}

it('maps LIMIT_FILE_SIZE to 413', () => {
  const err = Object.assign(new Error('File too large'), {
    name: 'MulterError',
    code: 'LIMIT_FILE_SIZE',
  });
  expect(run(err).status).toBe(413);
});

it('maps other MulterError to 400', () => {
  const err = Object.assign(new Error('Too many files'), {
    name: 'MulterError',
    code: 'LIMIT_FILE_COUNT',
  });
  expect(run(err).status).toBe(400);
});

it('delegates to next when headers have already been sent', () => {
  const next = jest.fn();
  const status = jest.fn();
  const err = new Error('Late failure');
  errorHandler(err, { url: '/x', method: 'GET' } as any, { headersSent: true, status } as any, next);

  expect(next).toHaveBeenCalledWith(err);
  expect(status).not.toHaveBeenCalled();
});

it('handles errors without a string message property', () => {
  const json = jest.fn();
  const res = { status: jest.fn().mockReturnValue({ json }) } as any;
  errorHandler({ statusCode: 400 } as unknown as Error, { url: '/x', method: 'GET' } as any, res, jest.fn());

  expect(res.status).toHaveBeenCalledWith(400);
  expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.any(String) }));
});
