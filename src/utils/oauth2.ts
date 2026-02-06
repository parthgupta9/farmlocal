import { redis } from "../config/redis.js";

interface OAuthTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
}

const REDIS_TOKEN_KEY = "oauth:access_token";
const REDIS_LOCK_KEY = "oauth:token_fetch_lock";
const LOCK_TTL = 10;
const TOKEN_REFRESH_BUFFER = 60;

let isFetching = false;
const pendingRequests: Array<{
    resolve: (token: string | null) => void;
    reject: (error: Error) => void;
}> = [];

async function fetchTokenFromProvider(): Promise<OAuthTokenResponse | null> {
    const tokenUrl = process.env.OAUTH_TOKEN_URL;
    const clientId = process.env.OAUTH_CLIENT_ID;
    const clientSecret = process.env.OAUTH_CLIENT_SECRET;
    const audience = process.env.OAUTH_AUDIENCE;

    console.log("=== OAuth Config ===");
    console.log("Token URL:", tokenUrl);
    console.log("Client ID:", clientId);
    console.log("Client Secret:", clientSecret ? "***" : "MISSING");
    console.log("Audience:", audience);

    if (!tokenUrl || !clientId || !clientSecret) {
        console.error("❌ Missing OAuth configuration in environment variables");
        return null;
    }

    console.log("🔐 Fetching OAuth token from provider...");

    try {
        const authString = `${clientId}:${clientSecret}`;
        const base64Auth = Buffer.from(authString).toString("base64");
        
        console.log("Auth Header:", `Basic ${base64Auth}`);

        const body = new URLSearchParams({
            grant_type: "client_credentials",
            scope: process.env.OAUTH_SCOPE || "",
        });

        // Add audience if provided
        if (audience) {
            body.append("audience", audience);
        }

        const response = await fetch(tokenUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Authorization: `Basic ${base64Auth}`,
            },
            body: body,
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.error("❌ OAuth token fetch failed:", response.status, errorText);
            return null;
        }

        const data: OAuthTokenResponse = await response.json();
        console.log("✓ OAuth token fetched successfully:", data);
        return data;
    } catch (error) {
        console.error("❌ Error fetching OAuth token:", error);
        return null;
    }
}

async function acquireLock(): Promise<boolean> {
    try {
        const result = await redis.set(REDIS_LOCK_KEY, "locked", "EX", LOCK_TTL, "NX");
        return result === "OK";
    } catch (error) {
        console.error("Error acquiring lock:", error);
        return false;
    }
}

async function releaseLock(): Promise<void> {
    try {
        await redis.del(REDIS_LOCK_KEY);
    } catch (error) {
        console.error("Error releasing lock:", error);
    }
}

async function storeTokenInRedis(token: string, expiresIn: number): Promise<void> {
    try {
        const ttl = expiresIn - TOKEN_REFRESH_BUFFER;
        await redis.setex(REDIS_TOKEN_KEY, ttl, token);
        console.log(`✓ Token cached in Redis (TTL: ${ttl}s)`);
    } catch (error) {
        console.error("Error storing token in Redis:", error);
    }
}

async function getTokenFromCache(): Promise<string | null> {
    try {
        const token = await redis.get(REDIS_TOKEN_KEY);
        if (token) {
            console.log("✓ Using cached token from Redis");
        }
        return token;
    } catch (error) {
        console.error("Error getting token from Redis:", error);
        return null;
    }
}

async function fetchAndCacheToken(): Promise<string | null> {
    const lockAcquired = await acquireLock();

    if (!lockAcquired) {
        console.log("⏳ Another process is fetching token, waiting...");
        await new Promise((resolve) => setTimeout(resolve, 500));
        const cachedToken = await getTokenFromCache();
        if (cachedToken) {
            return cachedToken;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return await getTokenFromCache();
    }

    try {
        const cachedToken = await getTokenFromCache();
        if (cachedToken) {
            await releaseLock();
            return cachedToken;
        }

        const tokenData = await fetchTokenFromProvider();

        if (!tokenData || !tokenData.access_token) {
            await releaseLock();
            return null;
        }

        await storeTokenInRedis(tokenData.access_token, tokenData.expires_in);

        await releaseLock();
        return tokenData.access_token;
    } catch (error) {
        console.error("Error in fetchAndCacheToken:", error);
        await releaseLock();
        return null;
    }
}

export async function fetchOAuthToken(): Promise<string | null> {
    try {
        const cachedToken = await getTokenFromCache();
        if (cachedToken) {
            return cachedToken;
        }

        if (isFetching) {
            console.log("⏳ Token fetch in progress, queuing request...");
            return new Promise((resolve, reject) => {
                pendingRequests.push({ resolve, reject });
            });
        }

        isFetching = true;

        const token = await fetchAndCacheToken();

        isFetching = false;
        while (pendingRequests.length > 0) {
            const request = pendingRequests.shift();
            if (request) {
                request.resolve(token);
            }
        }

        return token;
    } catch (error) {
        console.error("Error in fetchOAuthToken:", error);
        isFetching = false;
        
        while (pendingRequests.length > 0) {
            const request = pendingRequests.shift();
            if (request) {
                request.reject(error as Error);
            }
        }
        
        return null;
    }
}

export async function clearTokenCache(): Promise<void> {
    try {
        await redis.del(REDIS_TOKEN_KEY);
        await releaseLock();
        console.log("✓ Token cache cleared");
    } catch (error) {
        console.error("Error clearing token cache:", error);
    }
}

export async function getTokenTTL(): Promise<number> {
    try {
        return await redis.ttl(REDIS_TOKEN_KEY);
    } catch (error) {
        console.error("Error getting token TTL:", error);
        return -1;
    }
}
