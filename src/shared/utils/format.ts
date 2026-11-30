// A `undefined` locale makes Intl use the browser's language settings.
// These helpers are only used in client components rendered after sign-in,
// so there is no server/client mismatch to worry about.
const money = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'UAH',
});

export const formatMoney = (value: number) => money.format(value);

export const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString(undefined, { month: 'long' }),
);
