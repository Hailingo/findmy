// Applies the pending migrations to an existing database.
// Usage: DATABASE_URL=... pnpm db:migrate
import { hasTables, runDbCommand } from './db-connect';

runDbCommand(async (dataSource) => {
  if (!(await hasTables(dataSource))) {
    console.error(
      'This database has no tables yet. Create them first with `pnpm db:init`.',
    );
    process.exitCode = 1;
    return;
  }

  const applied = await dataSource.runMigrations();
  console.log(
    applied.length
      ? `Applied: ${applied.map((m) => m.name).join(', ')}`
      : 'No pending migrations.',
  );
});
