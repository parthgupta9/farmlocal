import crypto from "crypto";
import { redis } from "../../config/redis.js";
import { getProductsFromDB } from "./products.js";

export async function getProducts(query: any) {
  const key =
    "products:" +
    crypto.createHash("md5").update(JSON.stringify(query)).digest("hex");

  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const data = await getProductsFromDB(
    query.limit,
    query.cursor,
    query.sortBy,
    query.order
  );

  await redis.set(key, JSON.stringify(data), "EX", 60);
  return data;
}
