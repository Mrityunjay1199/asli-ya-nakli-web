#!/usr/bin/env bash
# One live-check run on Vertex: token from the helpline service account in a throwaway gcloud config.
set -euo pipefail
cd ~/Personal/asli-ya-nakli-web
eval "$(grep -E '^(GCP_PROJECT|GCP_LOCATION|GCP_MODEL|GOOGLE_APPLICATION_CREDENTIALS)=' ~/Personal/hackathons/secrets/.env | sed 's/^/export /')"
export CLOUDSDK_CONFIG=$(mktemp -d /tmp/gc-XXXX)
trap 'rm -rf "$CLOUDSDK_CONFIG"' EXIT
~/google-cloud-sdk/bin/gcloud auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" --quiet >/dev/null 2>&1
LLM_API_KEY="$(~/google-cloud-sdk/bin/gcloud auth print-access-token)" node scripts/live-check.mjs \
  --model "google/$GCP_MODEL" \
  --router "https://$GCP_LOCATION-aiplatform.googleapis.com/v1/projects/$GCP_PROJECT/locations/$GCP_LOCATION/endpoints/openapi" "$@"
