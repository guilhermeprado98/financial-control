#!/bin/sh
set -e
echo "Running database migrations..."
npx sequelize-cli db:migrate --env production
echo "Starting NestJS..."
exec node dist/main.js
