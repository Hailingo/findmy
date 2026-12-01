import { afterEach, describe, expect, it, vi } from 'vitest';

const getDb = vi.hoisted(() => vi.fn());

vi.mock('@/shared/db/data-source', () => ({ getDb }));

import { register } from './instrumentation';

afterEach(() => {
  vi.unstubAllEnvs();
  getDb.mockReset();
});

describe('register', () => {
  it('connects to the database at startup in development', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('NODE_ENV', 'development');
    getDb.mockResolvedValue({});

    await register();

    expect(getDb).toHaveBeenCalledTimes(1);
  });

  it('does not connect eagerly in production', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('NODE_ENV', 'production');

    await register();

    expect(getDb).not.toHaveBeenCalled();
  });

  it('does nothing outside the Node.js runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    vi.stubEnv('NODE_ENV', 'development');

    await register();

    expect(getDb).not.toHaveBeenCalled();
  });

  it('does not throw when the connection fails', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('NODE_ENV', 'development');
    getDb.mockRejectedValue(new Error('down'));

    await expect(register()).resolves.toBeUndefined();
  });
});
