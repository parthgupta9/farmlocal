import { redis } from "../config/redis.js";
import { randomUUID } from "crypto";

export async function withRedisLock(
  key: string,
  ttlMs: number,
  fn: () => Promise<void>
) {
  const lockId = randomUUID();

  const acquired = await redis.set(key, lockId, "PX", ttlMs, "NX");
  if (!acquired) {
    await new Promise((r) => setTimeout(r, 100));
    return;
  }

  try {
    await fn();
  } finally {
    const current = await redis.get(key);
    if (current === lockId) {
      await redis.del(key);
    }
  }
}
