#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "==> Starting GlucoWise Android Virtual Device (Docker)..."

# Ensure KVM is available
if [ ! -e /dev/kvm ]; then
  echo "ERROR: /dev/kvm is not accessible. Hardware acceleration is required."
  exit 1
fi

# Launch the container
docker compose -f "$PROJECT_ROOT/docker-compose.android.yml" up -d

echo ""
echo "Android Virtual Device container started!"
echo "------------------------------------------------------------"
echo "  Web Visual Viewer (noVNC): http://localhost:6080"
echo "  ADB Port:                  5555"
echo "------------------------------------------------------------"
echo ""
echo "Waiting for the Android emulator system to boot (this may take 1-2 minutes on first run)..."

# Wait for boot completion
for i in {1..60}; do
  BOOT_COMPLETED=$(docker exec glucowise-android adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r\n' || true)
  if [ "$BOOT_COMPLETED" = "1" ]; then
    echo "==> Android emulator is fully booted and ready!"
    echo "Open http://localhost:6080 in your browser to interact with the device."
    echo "To open GlucoWise inside Android, run: pnpm android:open"
    exit 0
  fi
  sleep 3
done

echo "Container is initializing in the background."
echo "You can view boot progress directly in your browser: http://localhost:6080"
