#!/usr/bin/env bash
# One live-check run on Vertex AI Gemini (D-017). Makes a short-lived access token from
# the service account named in secrets/.env, inside a throwaway gcloud config (the
# owner's own gcloud config is never used), and passes it to live-check.mjs as the key.
# The throwaway config holds a copy of the service-account key while it runs; it is
# deleted on exit (also on Ctrl-C/TERM/HUP). After a forced stop, check: ls -d /tmp/gc-*
# Usage: scripts/live-check-vertex.sh --queries <file.json> [--allow-partner] [--out <file.json>]
set -euo pipefail
cd "$(dirname "$0")/.."
ENV_FILE="$HOME/Personal/hackathons/secrets/.env"
GCP_PROJECT="" GCP_LOCATION="" GCP_MODEL="" GOOGLE_APPLICATION_CREDENTIALS=""
while IFS='=' read -r k v; do
  case "$k" in
    GCP_PROJECT) GCP_PROJECT="$v" ;;
    GCP_LOCATION) GCP_LOCATION="$v" ;;
    GCP_MODEL) GCP_MODEL="$v" ;;
    GOOGLE_APPLICATION_CREDENTIALS) GOOGLE_APPLICATION_CREDENTIALS="$v" ;;
  esac
done < <(grep -E '^(GCP_PROJECT|GCP_LOCATION|GCP_MODEL|GOOGLE_APPLICATION_CREDENTIALS)=' "$ENV_FILE")
for n in GCP_PROJECT GCP_LOCATION GCP_MODEL GOOGLE_APPLICATION_CREDENTIALS; do
  [[ -n "${!n}" ]] || { echo "$n missing in $ENV_FILE" >&2; exit 1; }
done
CFG=$(mktemp -d /tmp/gc-XXXXXX)
[[ -d "$CFG" ]] || { echo "mktemp failed" >&2; exit 1; }
export CLOUDSDK_CONFIG="$CFG"
trap 'rm -rf "$CFG"' EXIT
GCLOUD="$HOME/google-cloud-sdk/bin/gcloud"
"$GCLOUD" auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" --quiet >/dev/null
TOKEN=$("$GCLOUD" auth print-access-token) || { echo "Could not get an access token." >&2; exit 1; }
LLM_API_KEY="$TOKEN" node scripts/live-check.mjs \
  --model "google/$GCP_MODEL" \
  --router "https://$GCP_LOCATION-aiplatform.googleapis.com/v1/projects/$GCP_PROJECT/locations/$GCP_LOCATION/endpoints/openapi" "$@"
