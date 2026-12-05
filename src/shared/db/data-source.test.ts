import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({
  initialize: vi.fn(),
  options: undefined as
    | {
        extra?: { max?: number; maxUses?: number };
        migrationsRun?: boolean;
        migrations?: unknown[];
      }
    | undefined,
}));

// A stand-in for TypeORM's DataSource that never touches a database.
vi.mock('typeorm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('typeorm')>();
  class FakeDataSource {
    isInitialized = false;
    constructor(options: NonNullable<typeof fake.options>) {
      fake.options = options;
    }
    async initialize() {
      // Like TypeORM: the flag flips before the setup work has finished, and
      // is reset again (via destroy()) if that work fails.
      this.isInitialized = true;
      try {
        await fake.initialize();
      } catch (error) {
        this.isInitialized = false;
        throw error;
      }
      return this;
    }
  }
  return { ...actual, DataSource: FakeDataSource };
});

const globals = globalThis as unknown as {
  dataSource?: unknown;
  dbReady?: unknown;
};

async function loadModule(env: Record<string, string> = {}) {
  vi.resetModules();
  delete globals.dataSource;
  delete globals.dbReady;
  vi.stubEnv('DATABASE_URL', 'postgres://user:pass@localhost:5432/db');
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import('./data-source');
}

beforeEach(() => {
  fake.initialize.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('getDb', () => {
  it('opens a single connection for many parallel requests', async () => {
    const { getDb } = await loadModule();

    // The page fires several API calls at once on a cold start.
    const results = await Promise.all(Array.from({ length: 7 }, () => getDb()));

    expect(fake.initialize).toHaveBeenCalledTimes(1);
    expect(new Set(results).size).toBe(1);
  });

  it('waits for setup to finish even though TypeORM flags it initialized early', async () => {
    let finishSetup!: () => void;
    fake.initialize.mockImplementation(
      () => new Promise<void>((resolve) => (finishSetup = resolve)),
    );
    const { getDb } = await loadModule();

    const first = getDb();
    let secondResolved = false;
    const second = getDb().then(() => (secondResolved = true));
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Setup is still running, so nobody may be handed the connection yet.
    expect(secondResolved).toBe(false);

    finishSetup();
    await Promise.all([first, second]);
    expect(secondResolved).toBe(true);
    expect(fake.initialize).toHaveBeenCalledTimes(1);
  });

  it('does not reconnect once connected', async () => {
    const { getDb } = await loadModule();

    await getDb();
    await getDb();

    expect(fake.initialize).toHaveBeenCalledTimes(1);
  });

  it('retries on the next request after a failed attempt', async () => {
    fake.initialize.mockRejectedValueOnce(new Error('too many connections'));
    const { getDb } = await loadModule();

    await expect(getDb()).rejects.toThrow('too many connections');
    await expect(getDb()).resolves.toBeDefined();

    expect(fake.initialize).toHaveBeenCalledTimes(2);
  });

  it('logs why the connection failed even when the error has no message', async () => {
    // Connecting to `localhost` fails with an AggregateError with message ''.
    fake.initialize.mockRejectedValueOnce(
      new AggregateError([new Error('connect ECONNREFUSED 127.0.0.1:5432')]),
    );
    const { getDb } = await loadModule();

    await expect(getDb()).rejects.toThrow();

    expect(console.error).toHaveBeenCalledWith(
      '[db] not connected:',
      'connect ECONNREFUSED 127.0.0.1:5432',
    );
  });

  it('fails clearly when DATABASE_URL is missing', async () => {
    const { getDb } = await loadModule({ DATABASE_URL: '' });

    await expect(getDb()).rejects.toThrow('DATABASE_URL is not set');
    expect(fake.initialize).not.toHaveBeenCalled();
  });
});

describe('schema management', () => {
  it('applies migrations on connect in production, not synchronize', async () => {
    await loadModule({ NODE_ENV: 'production' });

    expect(fake.options).toMatchObject({
      synchronize: false,
      migrationsRun: true,
    });
    expect(fake.options?.migrations?.length).toBeGreaterThan(0);
  });

  it('follows the entities with synchronize in development, without migrations', async () => {
    await loadModule({ NODE_ENV: 'development' });

    // Migrations would run before synchronize creates the tables on a fresh
    // development database and fail, so they stay production-only.
    expect(fake.options).toMatchObject({
      synchronize: true,
      migrationsRun: false,
    });
  });
});

describe('connection lifetime', () => {
  it('closes each connection after use in production', async () => {
    await loadModule({ NODE_ENV: 'production' });
    expect(fake.options?.extra?.maxUses).toBe(1);
  });

  it('keeps connections in development', async () => {
    await loadModule({ NODE_ENV: 'development' });
    expect(fake.options?.extra?.maxUses).toBeUndefined();
  });
});

describe('connection pool size', () => {
  it('is small in production', async () => {
    await loadModule({ NODE_ENV: 'production' });
    expect(fake.options?.extra?.max).toBe(1);
  });

  it('is larger in development', async () => {
    await loadModule({ NODE_ENV: 'development' });
    expect(fake.options?.extra?.max).toBe(10);
  });

  it('can be set with DB_POOL_MAX', async () => {
    await loadModule({ NODE_ENV: 'production', DB_POOL_MAX: '3' });
    expect(fake.options?.extra?.max).toBe(3);
  });
});
