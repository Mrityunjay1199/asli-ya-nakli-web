# Shared by the scripts in this folder. The challenge repo (cognizant-ai-labs/agentic-web)
# is a clone outside this repo; set AGENTIC_WEB_DIR to use another path.
CR="${AGENTIC_WEB_DIR:-$HOME/Personal/hackathons/agentic-web}"
SK="$CR/skills/agentify-website"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NETWORK="$ROOT/site/asli_ya_nakli.hocon"
MANIFEST="$ROOT/site/agent-manifest.json"
need_cr() {
  if [ ! -f "$SK/scripts/build_network.mjs" ]; then
    echo "Challenge repo not found at $CR (set AGENTIC_WEB_DIR)." >&2
    exit 2
  fi
}
