#!/usr/bin/env bash
# Build the network JSON and discovery files from site/asli_ya_nakli.hocon and the manifest,
# with the challenge's build_network.mjs. Pass --check to verify without writing.
# Usage: scripts/build.sh [--check] [--dry-run] [--help]
set -euo pipefail
. "$(dirname "$0")/common.sh"
case "${1:-}" in
  --help) sed -n '2,4p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  --dry-run) echo node "$SK/scripts/build_network.mjs" "$NETWORK" --manifest "$MANIFEST"; exit 0 ;;
esac
need_cr
exec node "$SK/scripts/build_network.mjs" "$NETWORK" --manifest "$MANIFEST" "$@"
