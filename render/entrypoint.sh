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

# O Render injeta PORT (10000) e RENDER_EXTERNAL_HOSTNAME. Assim ORIGIN e
# ALLOWED_ORIGINS são preenchidos automaticamente com a URL pública do serviço.
export PORT="${PORT:-10000}"
if [ -z "$ORIGIN" ] && [ -n "$RENDER_EXTERNAL_HOSTNAME" ]; then
  export ORIGIN="https://$RENDER_EXTERNAL_HOSTNAME"
fi
if [ -z "$ALLOWED_ORIGINS" ] && [ -n "$ORIGIN" ]; then
  export ALLOWED_ORIGINS="$ORIGIN"
fi

echo "Aplicando schema do banco..."
npx dotenv run -f /app/.env -- npx prisma db push --accept-data-loss

echo "Aplicando migrações de dados..."
npx dotenv run -f /app/.env -- node /app/migration-scripts/migrate.js

echo "Iniciando Aurora Admin na porta $PORT..."
exec npm run serve
