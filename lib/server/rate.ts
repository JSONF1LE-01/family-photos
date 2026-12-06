import "server-only";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { db, schema } from "./db";

/** Returns false once `limit` events of this kind happened for this key in the window. Records the attempt when allowed. */
export async function allow(kind: string, key: string, limit: number, windowSeconds: number) {
  const since = new Date(Date.now() - windowSeconds * 1000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.rateEvents)
    .where(and(eq(schema.rateEvents.kind, kind), eq(schema.rateEvents.key, key), gt(schema.rateEvents.at, since)));
  if (n >= limit) return false;
  await db.insert(schema.rateEvents).values({ kind, key });
  // Opportunistic cleanup of anything older than a day.
  if (Math.random() < 0.02) await db.delete(schema.rateEvents).where(lt(schema.rateEvents.at, new Date(Date.now() - 86_400_000)));
  return true;
}

export async function clear(kind: string, key: string) {
  await db.delete(schema.rateEvents).where(and(eq(schema.rateEvents.kind, kind), eq(schema.rateEvents.key, key)));
}
