import { Router } from "express";
import type { Request, Response } from "express";
import { getProducts } from "./products.service.js";

export const productRoutes = Router();
productRoutes.get("/", async (req: Request, res: Response) => {
  const {
    limit = 20,
    cursor,
    sortBy = "created_at",
    order = "DESC"
  } = req.query as any;

  const data = await getProducts({
    limit: Number(limit),
    cursor: cursor ? Number(cursor) : undefined,
    sortBy,
    order
  });

  res.json(data);
});
