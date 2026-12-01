import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Command = (dataSource: unknown) => Promise<void>;

const mocks = vi.hoisted(() => ({
  command: undefined as Command | undefined,
  hasTables: vi.fn(),
}));

// The scripts run on import; capture the command they hand to the runner.
vi.mock('./db-connect', () => ({
  runDbCommand: (command: Command) => {
    mocks.command = command;
  },
  hasTables: mocks.hasTables,
}));

const dataSource = {
  synchronize: vi.fn(),
  runMigrations: vi.fn(),
  query: vi.fn(),
};

const originalArgv = process.argv;

async function loadScript(script: string, args: string[] = []) {
  vi.resetModules();
  process.argv = ['node', script, ...args];
  await import(script);
  return mocks.command!;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.command = undefined;
  dataSource.synchronize.mockResolvedValue(undefined);
  dataSource.runMigrations.mockResolvedValue([]);
  dataSource.query.mockResolvedValue([{ table_name: 'users' }]);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  process.argv = originalArgv;
  process.exitCode = undefined; // a refusal sets it; do not fail the test run
  vi.restoreAllMocks();
});

describe('db:init', () => {
  it('creates the tables in an empty database and records the migrations', async () => {
    mocks.hasTables.mockResolvedValue(false);
    const run = await loadScript('./db-init.ts');

    await run(dataSource);

    expect(dataSource.synchronize).toHaveBeenCalledTimes(1);
    // The entities already include what the migrations add: mark, don't run.
    expect(dataSource.runMigrations).toHaveBeenCalledWith({ fake: true });
    expect(process.exitCode).toBeUndefined();
  });

  it('refuses a database that already has tables', async () => {
    mocks.hasTables.mockResolvedValue(true);
    const run = await loadScript('./db-init.ts');

    await run(dataSource);

    expect(dataSource.synchronize).not.toHaveBeenCalled();
    expect(dataSource.runMigrations).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  it('synchronizes an existing database only with --force', async () => {
    mocks.hasTables.mockResolvedValue(true);
    const run = await loadScript('./db-init.ts', ['--force']);

    await run(dataSource);

    expect(dataSource.synchronize).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBeUndefined();
  });
});

describe('db:migrate', () => {
  it('applies the pending migrations', async () => {
    mocks.hasTables.mockResolvedValue(true);
    dataSource.runMigrations.mockResolvedValue([
      { name: 'AddTransactionBudgetId1796166781000' },
    ]);
    const run = await loadScript('./db-migrate.ts');

    await run(dataSource);

    expect(dataSource.runMigrations).toHaveBeenCalledTimes(1);
    expect(console.log).toHaveBeenCalledWith(
      'Applied: AddTransactionBudgetId1796166781000',
    );
  });

  it('says so when nothing is pending', async () => {
    mocks.hasTables.mockResolvedValue(true);
    const run = await loadScript('./db-migrate.ts');

    await run(dataSource);

    expect(console.log).toHaveBeenCalledWith('No pending migrations.');
  });

  it('refuses an empty database instead of recording migrations as done', async () => {
    mocks.hasTables.mockResolvedValue(false);
    const run = await loadScript('./db-migrate.ts');

    await run(dataSource);

    expect(dataSource.runMigrations).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  it('never synchronizes the schema', async () => {
    mocks.hasTables.mockResolvedValue(true);
    const run = await loadScript('./db-migrate.ts');

    await run(dataSource);

    expect(dataSource.synchronize).not.toHaveBeenCalled();
  });
});
