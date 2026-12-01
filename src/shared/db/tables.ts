/**
 * Table names, used both to declare the entities and to look them up
 * (`getRepository<User>(TABLES.users)`).
 *
 * Entities are looked up by table name, never by class and never by class
 * name: the instrumentation hook and the route handlers are bundled
 * separately, so each has its own copy of the classes, and production builds
 * minify class names (`User` becomes `s`). The table name survives both.
 */
export const TABLES = {
  users: 'users',
  sessions: 'sessions',
  categories: 'categories',
  transactions: 'transactions',
  budgets: 'budgets',
} as const;
