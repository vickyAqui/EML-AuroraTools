#!/bin/sh
set -e

# O dotenv não sobrescreve variáveis que já vêm do ambiente do Render.
# Assim DATABASE_URL, ORIGIN, JWT_SECRET_KEY, GH_TOKEN etc. continuam valendo.
if [ ! -f /app/env/.env ]; then
  cp /app/env/.env.default /app/env/.env
fi
if [ ! -L /app/.env ]; then
  ln -s /app/env/.env /app/.env
fi

mkdir -p /app/files /app/data

# O Render injeta PORT (10000); o `node .` do AdminTool a respeita.
export PORT="${PORT:-10000}"

echo "Aplicando schema do banco..."
npx dotenv run -f /app/.env -- npx prisma db push --accept-data-loss

echo "Aplicando migrações de dados..."
npx dotenv run -f /app/.env -- node /app/migration-scripts/migrate.js

echo "Iniciando Aurora Admin na porta $PORT..."
exec npm run serve
