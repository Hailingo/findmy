import { AuthGate, UserMenu } from '@/features/auth';
import { CategoryList } from '@/features/categories';
import { StatsPanel } from '@/features/stats';
import { TransactionForm, TransactionList } from '@/features/transactions';

export default function Home() {
  return (
    <AuthGate>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">FinDmy</h1>
          <UserMenu />
        </header>

        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <main className="flex flex-col gap-4">
            <TransactionForm />
            <TransactionList />
          </main>
          <aside className="flex flex-col gap-8 lg:sticky lg:top-6 lg:self-start">
            <StatsPanel />
            <CategoryList />
          </aside>
        </div>
      </div>
    </AuthGate>
  );
}
