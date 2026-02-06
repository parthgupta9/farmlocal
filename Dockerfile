# syntax=docker/dockerfile:1

FROM node:20-alpine AS build
WORKDIR /app/src

COPY src/package.json ./
RUN npm install

COPY src/ ./
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app/src
ENV NODE_ENV=production

COPY src/package.json ./
RUN npm install --omit=dev

COPY --from=build /app/src/dist ./dist

EXPOSE 3000
CMD ["node", "dist/server.js"]
