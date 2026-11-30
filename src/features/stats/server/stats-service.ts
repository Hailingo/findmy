import { getDb } from '@/shared/db/data-source';
import type { StatsDto } from '@/shared/types/transaction';
import type { StatsQuery } from '../schemas';

const SUMS = `
  coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::float8 as income,
  coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::float8 as expense`;

const BASE = `
  from transactions t
  left join categories c on c.id = t."categoryId"
  where t."userId" = $1 and extract(year from t.date) = $2`;

/**
 * Totals honor every filter; the per-category breakdown ignores the category
 * filter and the per-month breakdown ignores the month filter, so the user
 * can pivot either way.
 */
export async function getStats(
  userId: string,
  { year, month, category }: StatsQuery,
): Promise<StatsDto> {
  const db = await getDb();
  const monthSql = (i: number) =>
    month ? `and extract(month from t.date) = $${i}` : '';
  const categorySql = (i: number) =>
    category ? `and lower(c.name) = lower($${i})` : '';

  const args = (...extra: (number | string | undefined)[]) => [
    userId,
    year,
    ...extra.filter((v) => v !== undefined),
  ];

  const [totals] = await db.query(
    `select ${SUMS} ${BASE} ${monthSql(3)} ${categorySql(month ? 4 : 3)}`,
    args(month, category),
  );
  const byCategory = await db.query(
    `select c.name as category, ${SUMS} ${BASE} ${monthSql(3)}
     group by c.name order by c.name nulls last`,
    args(month),
  );
  const byMonth = await db.query(
    `select extract(month from t.date)::int as month, ${SUMS} ${BASE} ${categorySql(3)}
     group by 1 order by 1`,
    args(category),
  );

  return { totals, byCategory, byMonth };
}
