/**
 * A readable reason for a failure. Connecting to `localhost` tries IPv6 and
 * IPv4, and when both fail Node throws an AggregateError whose own message is
 * empty, so `error.message` alone can print nothing.
 */
export function describeError(error: unknown): string {
  if (error instanceof AggregateError && error.errors.length > 0) {
    const reasons = error.errors.map((inner) => describeError(inner));
    return [...new Set(reasons)].join('; ');
  }
  if (error instanceof Error) {
    const code = (error as Error & { code?: string }).code;
    return error.message || code || error.name;
  }
  return String(error);
}

/** A hint for the most common reason the database cannot be reached. */
export function connectionHint(reason: string): string | undefined {
  if (reason.includes('ECONNREFUSED')) {
    return 'Is the database running? Locally: docker compose up -d';
  }
  return undefined;
}
