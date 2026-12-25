#!/usr/bin/env bash
# Runs Aayama locally. By default this respects .env — if VITE_SUPABASE_URL /
# VITE_SUPABASE_ANON_KEY are set there, the app connects to that Supabase
# project (sign-in required); otherwise it falls back to local "demo mode"
# automatically (see src/lib/supabase.ts). Pass --demo to force demo mode
# even when .env has real credentials.
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-5173}"

if [ "${1:-}" = "--demo" ]; then
  # Vite's dotenv loader only yields to a shell env var that is exported with
  # a value — an unset variable has no priority and .env's value flows
  # through untouched. Exporting empty strings is what actually overrides it.
  export VITE_SUPABASE_URL="" VITE_SUPABASE_ANON_KEY=""
  echo "Forcing demo mode (--demo passed)."
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies…"
  npm install
fi

echo ""
echo "Starting Aayama. Open http://localhost:${PORT} once the server is ready."
echo ""

exec npm run dev -- --port "$PORT"
