#!/usr/bin/env bash
# Replace the app database on a connected Android device with a local .osb file.
#
#   scripts/push-to-device.sh [path-to-db] [package-name]
#
# The app must be stopped first, or SQLite may overwrite the file from its
# in-memory state on the next write.

set -euo pipefail

DB_PATH="${1:-scripts/data/osb.db}"
PACKAGE="${2:-host.exp.exponent}"
ADB="${ADB:-adb}"

if [ ! -f "$DB_PATH" ]; then
  echo "No database at $DB_PATH — run 'bun run db:seed' or 'bun run db:import' first." >&2
  exit 1
fi

echo "Stopping $PACKAGE"
"$ADB" shell am force-stop "$PACKAGE"

echo "Pushing $DB_PATH"
"$ADB" push "$DB_PATH" /data/local/tmp/osb.db

echo "Installing into the app sandbox"
"$ADB" shell run-as "$PACKAGE" sh -c 'cat /data/local/tmp/osb.db > files/SQLite/osb.db' \
  || echo "run-as failed — the app must be debuggable. For Expo Go, import through the app UI instead."

echo "Done. Start the app again."
