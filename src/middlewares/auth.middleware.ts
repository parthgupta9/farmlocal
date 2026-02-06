import type { Request, Response, NextFunction } from "express";
import { fetchOAuthToken } from "../utils/oauth2.js";

declare global {
    namespace Express {
        interface Request {
            accessToken?: string;
        }
    }
}

export async function authenticateRequest(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const token = await fetchOAuthToken();

        if (!token) {
            res.status(401).json({ 
                error: "Authentication failed",
                message: "Unable to obtain access token"
            });
            return;
        }

        req.accessToken = token;
        next();
    } catch (error) {
        console.error("Authentication middleware error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}