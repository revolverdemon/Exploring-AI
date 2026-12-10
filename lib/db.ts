import 'server-only';
import type { Pool, PoolClient, QueryResultRow } from 'pg';
import { maakPool } from '@/db/verbinding.mjs';

const bewaar = globalThis as unknown as { pool?: Pool };
const pool = () => (bewaar.pool ??= maakPool());

export async function vraag<T extends QueryResultRow>(sql: string, waarden: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(sql, waarden)).rows;
}

// Alles lukt, of er verandert niets.
export async function transactie<T>(werk: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query('begin');
    const uitkomst = await werk(c);
    await c.query('commit');
    return uitkomst;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
