#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${ROOT_DIR}/docker-compose.prod.yml"
ENV_FILE="${ROOT_DIR}/.env.production"

log() {
  printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"
}

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker is not installed or not in PATH."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: docker compose is not available."
  exit 1
fi

if [ ! -f "${ENV_FILE}" ]; then
  echo "Error: ${ENV_FILE} not found."
  echo "Create it from .env.production.example before deploying."
  exit 1
fi

if [ ! -f "${COMPOSE_FILE}" ]; then
  echo "Error: ${COMPOSE_FILE} not found."
  exit 1
fi

cd "${ROOT_DIR}"

if command -v git >/dev/null 2>&1 && [ -d .git ]; then
  log "Fetching latest code from origin/main"
  git config --global --add safe.directory "${ROOT_DIR}" || true
  git pull origin main
else
  log "Skipping git pull (git or .git folder not found)"
fi

compose() {
  docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" "$@"
}

log "Validating compose configuration"
compose config >/dev/null

log "Building application image"
compose build --pull

log "Running database migrations"
compose --profile tools run --rm migrate

log "Starting and updating services"
compose up -d --remove-orphans

log "Deployment status"
compose ps

log "Done"
