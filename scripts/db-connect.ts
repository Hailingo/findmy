import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { connectionHint, describeError } from '@/shared/db/describe-error';
import { describeTarget } from '@/shared/db/describe-target';
import { schemaOptions } from '@/shared/db/options';

/**
 * Runs a database command: connects to DATABASE_URL (printing which database
 * that is, without credentials), runs `command`, and always disconnects.
 * Unlike the app, nothing here changes the schema on connect.
 */
export function runDbCommand(
  command: (dataSource: DataSource) => Promise<void>,
) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error(
      'DATABASE_URL is not set. Pass it inline (DATABASE_URL=... pnpm <script>) or put it in .env.',
    );
    process.exit(1);
  }
  console.log(`Database: ${describeTarget(url)}`);

  const dataSource = new DataSource({
    type: 'postgres',
    url,
    ...schemaOptions,
    synchronize: false,
    migrationsRun: false,
    extra: { max: 1 },
  });

  (async () => {
    await dataSource.initialize();
    try {
      await command(dataSource);
    } finally {
      await dataSource.destroy();
    }
  })().catch((error: unknown) => {
    const reason = describeError(error);
    console.error(`Failed: ${reason}`);
    const hint = connectionHint(reason);
    if (hint) console.error(hint);
    process.exit(1);
  });
}

/** Whether the app's tables were created in this database. */
export async function hasTables(dataSource: DataSource) {
  const [row]: { exists: boolean }[] = await dataSource.query(
    `select to_regclass('public.users') is not null as exists`,
  );
  return row.exists;
}
