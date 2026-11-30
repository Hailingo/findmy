/**
 * The message to show for a TanStack Form field, or undefined.
 *
 * A form-level schema validates every field on each change, so untouched
 * fields carry errors too; only show them once the user has interacted with
 * the field (a submit attempt marks all fields as touched).
 */
export function fieldError(meta: {
  errors: unknown[];
  isTouched: boolean;
}): string | undefined {
  if (!meta.isTouched) return undefined;
  const e = meta.errors[0];
  if (!e) return undefined;
  return typeof e === 'string' ? e : (e as { message?: string }).message;
}
