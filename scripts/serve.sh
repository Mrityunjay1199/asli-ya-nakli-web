#!/usr/bin/env bash
# Serve site/ locally with the challenge's serve_site.mjs (sends CORS on public files).
# Usage: scripts/serve.sh [--port 8080] [other serve_site.mjs options] [--dry-run] [--help]
set -euo pipefail
. "$(dirname "$0")/common.sh"
case "${1:-}" in
  --help) sed -n '2,3p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  --dry-run) shift; echo node "$SK/scripts/serve_site.mjs" "$ROOT/site" --port 8080 "$@"; exit 0 ;;
esac
need_cr
if [ $# -eq 0 ]; then set -- --port 8080; fi
exec node "$SK/scripts/serve_site.mjs" "$ROOT/site" "$@"
