#!/usr/bin/env bash
# Run every local check: unit tests, the type check, the network build check and the
# conformance check against a served site (start scripts/serve.sh first). A missing
# tool is an error, so a pass means every step ran.
# Usage: scripts/check.sh [site URL, default http://localhost:8080/] [--dry-run] [--help]
#   TSC=<path to tsc> sets the TypeScript compiler (not a project dependency, K-051).
set -euo pipefail
. "$(dirname "$0")/common.sh"
URL="http://localhost:8080/"
DRY=0
for a in "$@"; do
  case "$a" in
    --help) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --dry-run) DRY=1 ;;
    -*) echo "Unknown option: $a" >&2; exit 2 ;;
    *) URL="$a" ;;
  esac
done
TSC="${TSC:-$HOME/Personal/SuperTools/node_modules/typescript/bin/tsc}"
run() { echo "+ $*"; if [ "$DRY" = 0 ]; then "$@"; fi; }
cd "$ROOT"
if [ "$DRY" = 0 ]; then
  need_cr
  [ -f "$TSC" ] || { echo "TypeScript not found at $TSC (set TSC)." >&2; exit 2; }
  [ -f "$NETWORK" ] || { echo "No network source at $NETWORK." >&2; exit 2; }
fi
run npm test
run node "$TSC" -p jsconfig.json
run "$ROOT/scripts/build.sh" --check
case "$URL" in
  http://localhost*|http://127.0.0.1*) run node "$CR/conformance/check_site.mjs" "$URL" --local-site --scripted-only ;;
  *) run node "$ROOT/scripts/headers-check.mjs" "$URL"; run node "$CR/conformance/check_site.mjs" "$URL" --scripted-only ;;
esac
