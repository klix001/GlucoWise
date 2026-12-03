#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_URL="${1:-http://10.0.2.2:8443}"

# If container is not running, start it automatically
if ! docker ps --format '{{.Names}}' | grep -q "^glucowise-android$"; then
  echo "==> Android Virtual Device is not currently running. Starting it now..."
  bash "$SCRIPT_DIR/android-start.sh"
fi

echo "==> Opening $TARGET_URL in Android browser..."

# Send intent to open URL in browser inside Android
docker exec glucowise-android adb shell am start -a android.intent.action.VIEW -d "$TARGET_URL"

echo ""
echo "============================================================"
echo "  GlucoWise opened in Android Virtual Device!"
echo "  View the screen at: http://localhost:6080"
echo "============================================================"
