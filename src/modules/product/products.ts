import { db } from "../../config/mysql.js";

export async function getProductsFromDB(
  limit: number,
  cursor?: number,
  sortBy = "created_at",
  order = "DESC"
) {
  let sql = `SELECT * FROM products WHERE 1=1`;
  const params: any[] = [];

  if (cursor) {
    sql += ` AND id > ?`;
    params.push(cursor);
  }

  sql += ` ORDER BY ${sortBy} ${order} LIMIT ?`;
  params.push(limit);

  const [rows] = await db.query(sql, params);
  return rows;
}
