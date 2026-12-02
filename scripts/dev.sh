#!/usr/bin/env bash
# Local development in one command (README, "Running it"): Postgres + Mailpit, the API under the `dev` profile with Mailpit as
# SMTP server, and the Vite dev server. Sign in on http://localhost:5173 with the quick sign-in buttons (seeded accounts).
#
#   scripts/dev.sh          # start everything; Ctrl+C stops the API and the frontend (the containers keep running)
#   scripts/dev.sh --reset  # first wipe the dev database (docker compose down -v), so the seed runs again
#
# An API already listening on :8080 (e.g. started from the IDE) is reused, not started twice. The API's log goes to
# target/dev-api.log. API_PORT and WEB_PORT move the API and the frontend off 8080 / 5173. Development only: nothing here is used by a real deployment.
set -euo pipefail

cd "$(dirname "$0")/.."

api_port="${API_PORT:-8080}"
api_log=target/dev-api.log
api_pid=""

cleanup() {
  if [[ -n "$api_pid" ]] && kill -0 "$api_pid" 2>/dev/null; then
    echo "Stopping the API..."
    kill "$api_pid" 2>/dev/null || true
    wait "$api_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

if [[ "${1:-}" == "--reset" ]]; then
  echo "Removing the dev database volume (docker compose down -v)..."
  docker compose down -v
fi

if [[ ! -f "$HOME/.m2/toolchains.xml" ]]; then
  echo "Missing ~/.m2/toolchains.xml: copy docs/toolchains.sample.xml there and point it at a JDK 21." >&2
  exit 1
fi

echo "Starting Postgres and Mailpit..."
docker compose up -d --wait

if lsof -iTCP:"$api_port" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "An API is already listening on :$api_port, reusing it."
else
  mkdir -p target
  echo "Starting the API (dev profile), log in $api_log..."
  SMTP_HOST=localhost SMTP_PORT=1025 SMTP_SECURITY=NONE MAIL_FROM='RegiVolley <no-reply@regivolley.local>' \
    ./mvnw -q spring-boot:run -Dspring-boot.run.profiles=dev \
    -Dspring-boot.run.arguments="--server.port=$api_port" >"$api_log" 2>&1 &
  api_pid=$!
  printf "Waiting for the API"
  for _ in $(seq 1 120); do
    if ! kill -0 "$api_pid" 2>/dev/null; then
      echo
      echo "The API stopped while starting; last lines of $api_log:" >&2
      tail -n 30 "$api_log" >&2
      exit 1
    fi
    # Any HTTP answer means it is up (the health endpoint may ask for a token).
    if [[ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$api_port/actuator/health" || true)" != "000" ]]; then
      break
    fi
    printf "."
    sleep 1
  done
  echo
fi

cd frontend
export API_PROXY_TARGET="http://localhost:$api_port"
if [[ ! -d node_modules || package-lock.json -nt node_modules/.package-lock.json ]]; then
  echo "Installing frontend dependencies (npm ci)..."
  npm ci
fi

cat <<EOF

  App:     http://localhost:${WEB_PORT:-5173}  (quick sign-in buttons on the sign-in page)
  Mailpit: http://localhost:8025
  Seeded accounts (password dev-password-volley): admin@, coach@, member@volei-lisboa.test

EOF
npm run dev
