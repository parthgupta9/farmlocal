import dotenv from "dotenv";
dotenv.config();

import { app } from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📋 Test endpoints:`);
    console.log(`   - GET  http://localhost:${PORT}/oauth-test`);
    console.log(`   - GET  http://localhost:${PORT}/oauth/token-info`);
    console.log(`   - POST http://localhost:${PORT}/oauth/clear-cache`);
    console.log(`   - GET  http://localhost:${PORT}/test/redis`);
});
