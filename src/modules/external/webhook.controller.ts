import { Router } from "express";
import type { Request, Response } from "express";
import { redis } from "../../config/redis.js";

export const webhookRoutes = Router();
webhookRoutes.post("/external", async (req: Request, res: Response) => {
  const { eventId, payload } = req.body as any;

  if (!eventId) {
    return res.status(400).json({ error: "eventId missing" });
  }

  const key = `webhook:event:${eventId}`;
  const processed = await redis.get(key);

  if (processed) {
    return res.json({ status: "duplicate" });
  }

  await redis.set(key, "done", "EX", 86400);

  // process payload here
  console.log("Webhook processed:", payload);

  return res.json({ status: "ok" });
});
