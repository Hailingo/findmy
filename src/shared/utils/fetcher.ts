export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(body?.error ?? 'Something went wrong', res.status);
  }
  return body as T;
}

export const postJson = <T>(url: string, data: unknown) =>
  api<T>(url, { method: 'POST', body: JSON.stringify(data) });
