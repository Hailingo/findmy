/**
 * Which category to fill in after a budget is chosen, or undefined to leave
 * the field alone.
 *
 * The category is filled when the field is empty, or still holds what an
 * earlier choice filled in (so switching budgets updates it). A category the
 * user typed themselves is never overwritten, and a budget without a category
 * changes nothing.
 */
export function prefillCategory({
  current,
  lastPrefilled,
  budgetCategory,
}: {
  current: string;
  lastPrefilled: string | undefined;
  budgetCategory: string | null;
}): string | undefined {
  if (!budgetCategory || budgetCategory === current) return undefined;

  const untouchedByUser = current === '' || current === lastPrefilled;
  return untouchedByUser ? budgetCategory : undefined;
}
