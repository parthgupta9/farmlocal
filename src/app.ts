import express from "express";
import { fetchOAuthToken, clearTokenCache, getTokenTTL } from "./utils/oauth2.js";
import { authenticateRequest } from "./middlewares/auth.middleware.js";
import { rateLimiter } from "./middlewares/rateLimiters.js";
import { errorHandler } from "./middlewares/errorhandler.js";
import { productRoutes } from "./modules/product/controller.js";
import { webhookRoutes } from "./modules/external/webhook.controller.js";

export const app = express();

app.use(express.json());

/**
 * Health / test routes (NO rate limiter)
 */
app.get("/test/redis", async (_req, res) => {
  res.json({ message: "Redis test successful", timestamp: new Date() });
});

app.get("/oauth-test", async (_req, res) => {
  try {
    const token = await fetchOAuthToken();

    if (!token) {
      return res.status(500).json({ error: "Failed to fetch token" });
    }

    res.json({
      message: "OAuth working",
      access_token: token,
    });
  } catch (error: any) {
    console.error("OAuth test error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/oauth/token-info", async (_req, res) => {
  try {
    const ttl = await getTokenTTL();
    res.json({
      cached: ttl > 0,
      ttl: ttl > 0 ? ttl : null,
      expiresIn: ttl > 0 ? `${ttl} seconds` : "Not cached",
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to get token info" });
  }
});

app.post("/oauth/clear-cache", async (_req, res) => {
  try {
    await clearTokenCache();
    res.json({ message: "Token cache cleared" });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear cache" });
  }
});

/**
 * Protected / rate-limited routes
 */
app.use(rateLimiter);
app.use("/products", authenticateRequest, productRoutes);
app.use("/webhooks", authenticateRequest, webhookRoutes);

/**
 * Global error handler
 */
app.use(errorHandler);
