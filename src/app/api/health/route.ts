import { NextResponse } from 'next/server';
import { getDb } from '@/shared/db/data-source';

export async function GET() {
  try {
    const db = await getDb();
    await db.query('SELECT 1');
    return NextResponse.json({ status: 'ok', db: 'up' });
  } catch {
    return NextResponse.json({ status: 'error', db: 'down' }, { status: 503 });
  }
}
