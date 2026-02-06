# FarmLocal

API service for FarmLocal.

## Requirements

- Node.js (LTS recommended)
- npm

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create an environment file:

```bash
copy .env.example .env
```

3. Start the server:

```bash
npm run dev
```

## Project Structure

- src/app.ts: Express app wiring
- src/server.ts: Server bootstrap
- src/mock-oauth-server.ts: Mock OAuth server for local testing
- src/config/: Environment and service config
- src/middlewares/: Express middlewares
- src/modules/: Feature modules
- src/utils/: Shared utilities

## Scripts

- `npm run dev`: Start in watch mode
- `npm run build`: Build TypeScript
- `npm start`: Run compiled server

## Notes

Update environment values in .env before running locally.
