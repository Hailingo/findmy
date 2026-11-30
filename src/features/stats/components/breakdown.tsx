import { formatMoney } from '@/shared/utils/format';

export function Breakdown({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; income: number; expense: number }[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-medium text-neutral-600">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">No data.</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-neutral-100">
                <td className="py-1">{r.label}</td>
                <td className="text-right text-green-700">
                  {r.income ? formatMoney(r.income) : ''}
                </td>
                <td className="text-right text-red-700">
                  {r.expense ? formatMoney(r.expense) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
