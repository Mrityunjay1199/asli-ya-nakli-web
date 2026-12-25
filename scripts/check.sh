#!/usr/bin/env bash
# Run every local check: unit tests, the type check (when TypeScript is found), the
# network build check (once the .hocon exists) and the conformance check against a
# served site.
# Usage: scripts/check.sh [site URL, default http://localhost:8080/] [--dry-run] [--help]
#   TSC=<path to tsc> sets the TypeScript compiler (not a project dependency).
set -euo pipefail
. "$(dirname "$0")/common.sh"
URL="http://localhost:8080/"
DRY=0
for a in "$@"; do
  case "$a" in
    --help) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --dry-run) DRY=1 ;;
    *) URL="$a" ;;
  esac
done
TSC="${TSC:-$HOME/Personal/SuperTools/node_modules/typescript/bin/tsc}"
run() { echo "+ $*"; if [ "$DRY" = 0 ]; then "$@"; fi; }
cd "$ROOT"
run npm test
if [ -f "$TSC" ]; then run node "$TSC" -p jsconfig.json; else echo "TypeScript not found at $TSC: type check skipped"; fi
if [ "$DRY" = 1 ] || [ -f "$NETWORK" ]; then run "$ROOT/scripts/build.sh" --check; else echo "No $NETWORK yet: build check skipped"; fi
if [ "$DRY" = 0 ]; then need_cr; fi
run node "$CR/conformance/check_site.mjs" "$URL" --local-site --scripted-only
