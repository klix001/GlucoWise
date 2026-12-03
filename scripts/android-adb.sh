#!/usr/bin/env bash
set -euo pipefail

# Check if container is running
if ! docker ps --format '{{.Names}}' | grep -q "^glucowise-android$"; then
  echo "ERROR: glucowise-android container is not running."
  echo "Start it first with: pnpm android:start"
  exit 1
fi

# Pass arguments directly to adb inside the container
docker exec -i glucowise-android adb "$@"
