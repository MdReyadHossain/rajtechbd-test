#!/bin/sh
set -e

echo "[Startup] Running TypeORM migrations..."
npm run migration:run

echo "[Startup] Running idempotent database seed..."
npm run seed

echo "[Startup] Starting NestJS backend..."
exec node dist/main
