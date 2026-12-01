import { NextResponse } from 'next/server';
import { createTransactionSchema } from '@/features/transactions/schemas';
import {
  createTransaction,
  listTransactions,
} from '@/features/transactions/server/transactions-service';
import { requireUser } from '@/shared/auth/session';
import { handle, jsonError } from '@/shared/utils/api';

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const cursor = new URL(req.url).searchParams.get('cursor');
  return NextResponse.json(await listTransactions(user.id, cursor));
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const input = createTransactionSchema.parse(await req.json());
  const transaction = await createTransaction(user.id, input);
  return transaction
    ? NextResponse.json(transaction, { status: 201 })
    : jsonError('Budget not found', 404);
});
