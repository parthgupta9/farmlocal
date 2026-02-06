import express from "express";

const mockOAuthApp = express();
mockOAuthApp.use(express.urlencoded({ extended: true }));
mockOAuthApp.use(express.json());

mockOAuthApp.post("/oauth/token", (req, res) => {
    console.log("📨 Received token request");
    
    const authHeader = req.headers.authorization;
    let clientId = "";
    let clientSecret = "";

    // Parse Basic Auth header
    if (authHeader && authHeader.startsWith("Basic ")) {
        const base64Credentials = authHeader.split(" ")[1] || "";
        const credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
        const [id, secret] = credentials.split(":");
        clientId = id || "";
        clientSecret = secret || "";
    }

    console.log(`Client ID: ${clientId}`);

    // Validate credentials (you can use ANY credentials you want here)
    if (clientId === "farmlocal-client" && clientSecret === "farmlocal-secret") {
        console.log("✓ Valid credentials, issuing token");
        res.json({
            access_token: "mock_access_token_" + Date.now(),
            token_type: "Bearer",
            expires_in: 3600,
        });
    } else {
        console.log("❌ Invalid credentials");
        res.status(401).json({
            error: "invalid_client",
            error_description: "Invalid client credentials",
        });
    }
});

mockOAuthApp.listen(4000, () => {
    console.log("🔐 Mock OAuth server running on http://localhost:4000");
    console.log("Use these credentials:");
    console.log("  Client ID: farmlocal-client");
    console.log("  Client Secret: farmlocal-secret");
});