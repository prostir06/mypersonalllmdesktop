import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createUpdateChecker, type UpdateStatus } from './updaterLogic';

describe('createUpdateChecker', () => {
  it('short-circuits to not-available without calling runCheck when canCheck is false', async () => {
    const emitted: UpdateStatus[] = [];
    let status: UpdateStatus = { state: 'idle' };
    let runCalls = 0;

    const check = createUpdateChecker({
      canCheck: () => false,
      runCheck: async () => {
        runCalls += 1;
        return null;
      },
      emit: (next) => {
        status = next;
        emitted.push(next);
      },
      getStatus: () => status,
    });

    const res = await check();
    assert.deepEqual(res, { state: 'not-available' });
    assert.equal(runCalls, 0);
    assert.deepEqual(emitted, [{ state: 'not-available' }]);
  });

  it('deduplicates concurrent checks synchronously via checkInFlight and allows a new check afterwards', async () => {
    const emitted: UpdateStatus[] = [];
    let status: UpdateStatus = { state: 'idle' };
    let runCalls = 0;
    let releaseFirst!: () => void;

    const check = createUpdateChecker({
      canCheck: () => true,
      runCheck: () =>
        new Promise((resolve) => {
          runCalls += 1;
          if (runCalls === 1) {
            releaseFirst = () => {
              status = { state: 'available', version: '2.1.0' };
              emitted.push(status);
              resolve({ updateInfo: { version: '2.1.0' } });
            };
          } else {
            resolve(null);
          }
        }),
      emit: (next) => {
        status = next;
        emitted.push(next);
      },
      getStatus: () => status,
    });

    const p1 = check();
    const p2 = check();
    assert.equal(p1, p2);

    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(runCalls, 1);
    releaseFirst();

    const [r1, r2] = await Promise.all([p1, p2]);
    assert.deepEqual(r1, { state: 'available', version: '2.1.0' });
    assert.deepEqual(r2, { state: 'available', version: '2.1.0' });

    const r3 = await check();
    assert.equal(runCalls, 2);
    assert.deepEqual(r3, { state: 'not-available' });
  });

  it('handles synchronous throws and async rejections in runCheck and resets checkInFlight', async () => {
    let status: UpdateStatus = { state: 'idle' };
    let attempt = 0;

    const check = createUpdateChecker({
      canCheck: () => true,
      runCheck: () => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('sync boom');
        }
        return Promise.reject(new Error('network down'));
      },
      emit: (next) => {
        status = next;
      },
      getStatus: () => status,
    });

    const first = await check();
    assert.deepEqual(first, { state: 'error', message: 'sync boom' });

    const second = await check();
    assert.deepEqual(second, { state: 'error', message: 'network down' });
  });

  it('preserves error status when runCheck emits error and resolves null', async () => {
    let status: UpdateStatus = { state: 'idle' };

    const check = createUpdateChecker({
      canCheck: () => true,
      runCheck: async () => {
        status = { state: 'error', message: 'feed unreachable' };
        return null;
      },
      emit: (next) => {
        status = next;
      },
      getStatus: () => status,
    });

    const result = await check();
    assert.deepEqual(result, { state: 'error', message: 'feed unreachable' });
  });
});
