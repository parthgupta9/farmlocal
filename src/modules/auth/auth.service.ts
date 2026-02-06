import axios from "axios";
import { redis } from "../../config/redis.js";
import { env } from "../../config/env.js";
import { withRedisLock } from "../../utils/redisLock.js";

const TOKEN_KEY = "oauth:access_token";
const LOCK_KEY = "oauth:lock";

export async function getAccessToken(): Promise<string> {
  const cached = await redis.get(TOKEN_KEY);
  if (cached) return cached;

  await withRedisLock(LOCK_KEY, 5000, async () => {
    const again = await redis.get(TOKEN_KEY);
    if (again) return;

    const response = await axios.post(env.oauth.tokenUrl, {
      grant_type: "client_credentials",
      client_id: env.oauth.clientId,
      client_secret: env.oauth.clientSecret
    });

    const token = response.data.access_token;
    const expiresIn = response.data.expires_in;

    await redis.set(TOKEN_KEY, token, "EX", expiresIn - 60);
  });

  const token = await redis.get(TOKEN_KEY);
  if (!token) throw new Error("Failed to obtain OAuth token");

  return token;
}
