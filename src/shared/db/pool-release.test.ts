import { EventEmitter } from 'node:events';
import { Pool, type PoolConfig } from 'pg';
import { describe, expect, it } from 'vitest';

// The real pg pool with a stand-in for the network connection, to check what
// the production settings actually do with an idle connection.
let open = 0;

class FakeClient extends EventEmitter {
  _queryable = true;
  _ending = false;
  connect(callback: (error?: Error) => void) {
    open += 1;
    process.nextTick(callback);
  }
  end(callback?: () => void) {
    this._ending = true;
    open -= 1;
    if (callback) process.nextTick(callback);
  }
}

const poolWith = (config: PoolConfig) =>
  new Pool({ ...config, Client: FakeClient } as unknown as PoolConfig);

async function useOnce(pool: Pool) {
  const client = await pool.connect();
  client.release();
}

describe('database connections after a request', () => {
  it('stay open with an ordinary pool until a timer closes them', async () => {
    // The serverless problem: a suspended instance never runs that timer.
    open = 0;
    const pool = poolWith({ max: 1 });

    await useOnce(pool);

    expect(open).toBe(1);
    await pool.end();
  });

  it('are closed at once with the production settings', async () => {
    open = 0;
    const pool = poolWith({ max: 1, maxUses: 1 });

    await useOnce(pool);

    expect(open).toBe(0);
    await pool.end();
  });

  it('are still handed to every waiting query, one after another', async () => {
    open = 0;
    let mostOpen = 0;
    const pool = poolWith({ max: 1, maxUses: 1 });

    await Promise.all(
      Array.from({ length: 5 }, async () => {
        const client = await pool.connect();
        mostOpen = Math.max(mostOpen, open);
        client.release();
      }),
    );

    expect(mostOpen).toBe(1);
    expect(open).toBe(0);
    await pool.end();
  });
});
