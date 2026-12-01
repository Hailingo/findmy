import { AuthGate, UserMenu } from '@/features/auth';
import { BudgetsPanel } from '@/features/budgets';
import { CategoryList } from '@/features/categories';
import { StatsPanel } from '@/features/stats';
import { TransactionForm, TransactionList } from '@/features/transactions';

export default function Home() {
  return (
    <AuthGate>
      {/* On large screens the page is exactly one screen tall and the
          transaction list and side panel scroll inside their own containers;
          on small screens the page scrolls normally. */}
      <div className="flex min-h-screen flex-col lg:h-screen">
        <header className="sticky top-0 z-10 shrink-0 border-b border-neutral-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3">
            <h1 className="text-xl font-semibold">FinDmy</h1>
            <UserMenu />
          </div>
        </header>

        <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 gap-8 p-6 lg:grid-cols-[2fr_1fr]">
          <main className="flex min-h-0 flex-col gap-4">
            <TransactionForm />
            <TransactionList />
          </main>
          <aside className="flex min-h-0 flex-col gap-8 lg:overflow-y-auto">
            <StatsPanel />
            <BudgetsPanel />
            <CategoryList />
          </aside>
        </div>
      </div>
    </AuthGate>
  );
}
