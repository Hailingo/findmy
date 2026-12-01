import { getDb } from '@/shared/db/data-source';
import { TABLES } from '@/shared/db/tables';
import type { Budget } from '@/shared/db/entities/Budget';
import type { Category } from '@/shared/db/entities/Category';
import type {
  BudgetDto,
  BudgetProgressDto,
  ForecastDto,
} from '@/shared/types/budget';
import { buildForecast } from '../forecast';
import type { BudgetPeriod, CreateBudgetInput } from '../schemas';

// Spent = the user's expenses in the month that count toward the budget: those
// attached to it, plus unattached ones in its category (any, if it has none).
// An attached expense counts only toward the budget it is attached to.
const PROGRESS_SQL = `
  select b.id, b.goal, b.priority, b."categoryId" as "categoryId", c.name as category,
    b.amount::float8 as amount,
    coalesce((
      select sum(t.amount) from transactions t
      where t."userId" = b."userId" and t.type = 'expense'
        and extract(year from t.date) = $2
        and extract(month from t.date) = $3
        and (
          t."budgetId" = b.id
          or (
            t."budgetId" is null
            and (b."categoryId" is null or t."categoryId" = b."categoryId")
          )
        )
    ), 0)::float8 as spent
  from budgets b
  left join categories c on c.id = b."categoryId"
  where b."userId" = $1
  order by case b.priority when 'required' then 0 when 'maybe' then 1 else 2 end,
    b."createdAt"`;

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function listBudgetProgress(
  userId: string,
  { year, month }: BudgetPeriod,
): Promise<BudgetProgressDto[]> {
  const db = await getDb();
  const rows: Omit<BudgetProgressDto, 'remaining'>[] = await db.query(
    PROGRESS_SQL,
    [userId, year, month],
  );
  return rows.map((r) => ({ ...r, remaining: round2(r.amount - r.spent) }));
}

const INCOME_SQL = `
  select coalesce(sum(amount), 0)::float8 as income
  from transactions
  where "userId" = $1 and type = 'income'
    and extract(year from date) = $2
    and extract(month from date) = $3`;

/** The month's expense forecast by budget priority (see `buildForecast`). */
export async function getForecast(
  userId: string,
  period: BudgetPeriod,
): Promise<ForecastDto> {
  const budgets = await listBudgetProgress(userId, period);
  const db = await getDb();
  const [row]: { income: number }[] = await db.query(INCOME_SQL, [
    userId,
    period.year,
    period.month,
  ]);
  return buildForecast(budgets, row?.income ?? 0);
}

/** Creates a budget; null if the category is not one of the user's. */
export async function createBudget(
  userId: string,
  input: CreateBudgetInput,
): Promise<BudgetDto | null> {
  const db = await getDb();

  if (input.categoryId) {
    const category = await db
      .getRepository<Category>(TABLES.categories)
      .findOneBy({ id: input.categoryId, userId });
    if (!category) return null;
  }

  const saved = await db.getRepository<Budget>(TABLES.budgets).save({
    userId,
    goal: input.goal,
    priority: input.priority,
    categoryId: input.categoryId ?? null,
    amount: input.amount.toFixed(2),
  });
  return {
    id: saved.id,
    goal: saved.goal,
    priority: saved.priority,
    categoryId: saved.categoryId,
    amount: input.amount,
  };
}

export type UpdateBudgetResult =
  | { ok: true; budget: BudgetDto }
  | { ok: false; reason: 'budget' | 'category' };

/** Replaces the fields of one of the user's own budgets. */
export async function updateBudget(
  userId: string,
  id: string,
  input: CreateBudgetInput,
): Promise<UpdateBudgetResult> {
  const db = await getDb();

  if (input.categoryId) {
    const category = await db
      .getRepository<Category>(TABLES.categories)
      .findOneBy({ id: input.categoryId, userId });
    if (!category) return { ok: false, reason: 'category' };
  }

  const result = await db.getRepository<Budget>(TABLES.budgets).update(
    { id, userId },
    {
      goal: input.goal,
      priority: input.priority,
      categoryId: input.categoryId ?? null,
      amount: input.amount.toFixed(2),
    },
  );
  if (!result.affected) return { ok: false, reason: 'budget' };

  return {
    ok: true,
    budget: {
      id,
      goal: input.goal,
      priority: input.priority,
      categoryId: input.categoryId ?? null,
      amount: input.amount,
    },
  };
}

/** Deletes one of the user's own budgets; false if it does not exist. */
export async function deleteBudget(userId: string, id: string) {
  const db = await getDb();
  const result = await db
    .getRepository<Budget>(TABLES.budgets)
    .delete({ id, userId });
  return (result.affected ?? 0) > 0;
}
