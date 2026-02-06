import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),

  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DB || "farmlokal"
  },

  redisUrl: process.env.REDIS_URL || "redis://127.0.0.1:6379",

  oauth: {
    tokenUrl: process.env.OAUTH_TOKEN_URL || "",
    clientId: process.env.OAUTH_CLIENT_ID || "",
    clientSecret: process.env.OAUTH_CLIENT_SECRET || ""
  }
};
