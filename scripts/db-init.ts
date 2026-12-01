// Creates the tables in a new, empty database from the current entities.
// Usage: DATABASE_URL=... pnpm db:init [--force]
import { hasTables, runDbCommand } from './db-connect';

runDbCommand(async (dataSource) => {
  if ((await hasTables(dataSource)) && !process.argv.includes('--force')) {
    console.error(
      [
        'This database already has tables, so nothing was changed.',
        'db:init is for a new, empty database. To update an existing one use',
        '`pnpm db:migrate`. `--force` synchronizes it anyway, which can alter or',
        'drop columns.',
      ].join('\n'),
    );
    process.exitCode = 1;
    return;
  }

  await dataSource.synchronize();
  // The entities already include everything the migrations add, so mark them
  // as applied instead of running them.
  await dataSource.runMigrations({ fake: true });

  const tables: { table_name: string }[] = await dataSource.query(
    `select table_name from information_schema.tables
     where table_schema = 'public' order by table_name`,
  );
  console.log(`Created: ${tables.map((t) => t.table_name).join(', ')}`);
});
