/**
 * "host:port/database" of a connection URL. Safe to print: the user name and
 * password are left out.
 */
export function describeTarget(url: string): string {
  try {
    const { host, pathname } = new URL(url);
    return `${host}${pathname}`;
  } catch {
    return '(DATABASE_URL is not a valid URL)';
  }
}
