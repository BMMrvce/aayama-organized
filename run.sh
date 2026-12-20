#!/usr/bin/env bash
# Runs Aayama locally in "demo mode" — no Supabase project required.
#
# Demo mode is the default whenever VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
# aren't set (see src/lib/supabase.ts), so this script simply makes sure no
# stray .env with those values is picked up, installs dependencies if needed,
# and starts the Vite dev server.
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-5173}"

# Make sure demo mode is forced even if a .env with real Supabase credentials
# exists locally — comment this block out if you want to test the connected,
# non-demo codepath instead.
unset VITE_SUPABASE_URL VITE_SUPABASE_ANON_KEY 2>/dev/null || true

if [ ! -d node_modules ]; then
  echo "Installing dependencies…"
  npm install
fi

echo ""
echo "Starting Aayama in demo mode (local data only, no Supabase needed)."
echo "Open http://localhost:${PORT} once the server is ready."
echo ""

exec npm run dev -- --port "$PORT"
