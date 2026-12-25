#!/usr/bin/env bash
# Build the network JSON and discovery files from site/asli_ya_nakli.hocon and the manifest,
# with the challenge's build_network.mjs. Pass --check to verify without writing.
# Usage: scripts/build.sh [--check] [--dry-run] [--help]
set -euo pipefail
. "$(dirname "$0")/common.sh"
DRY=0
ARGS=()
for a in "$@"; do
  case "$a" in
    --help) sed -n '2,4p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --dry-run) DRY=1 ;;
    *) ARGS+=("$a") ;;
  esac
done
CMD=(node "$SK/scripts/build_network.mjs" "$NETWORK" --manifest "$MANIFEST" "${ARGS[@]}")
if [ "$DRY" = 1 ]; then echo "${CMD[*]}"; exit 0; fi
need_cr
exec "${CMD[@]}"
