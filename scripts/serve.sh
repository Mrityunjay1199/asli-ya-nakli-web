#!/usr/bin/env bash
# Serve site/ locally with the challenge's serve_site.mjs (sends CORS on public files).
# Usage: scripts/serve.sh [--port 8080] [other serve_site.mjs options] [--dry-run] [--help]
set -euo pipefail
. "$(dirname "$0")/common.sh"
DRY=0
ARGS=()
for a in "$@"; do
  case "$a" in
    --help) sed -n '2,3p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --dry-run) DRY=1 ;;
    *) ARGS+=("$a") ;;
  esac
done
if [ ${#ARGS[@]} -eq 0 ]; then ARGS=(--port 8080); fi
CMD=(node "$SK/scripts/serve_site.mjs" "$ROOT/site" "${ARGS[@]}")
if [ "$DRY" = 1 ]; then echo "${CMD[*]}"; exit 0; fi
need_cr
exec "${CMD[@]}"
