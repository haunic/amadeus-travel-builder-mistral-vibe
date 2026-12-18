#!/usr/bin/env bash
# Install the Amadeus Travel Builder plugin into Mistral Vibe (CLI, VS Code extension, Desktop).
# For Vibe Code Web (browser), follow docs/vibe-code-web.md instead.
#
# Usage:
#   ./install.sh                         user-wide:     ~/.vibe/plugins/amadeus-travel-builder
#   ./install.sh --project DIR           one project:   DIR/.vibe/plugins/amadeus-travel-builder
#   ./install.sh --skills                bare skills:   ~/.vibe/skills/<skill>
#   ./install.sh --project-skills DIR    bare skills:   DIR/.agents/skills/<skill>
#
# Run it from a clone of this repository, or straight from GitHub:
#   curl -fsSL https://raw.githubusercontent.com/haunic/amadeus-travel-builder-mistral-vibe/main/install.sh | bash
#   curl -fsSL https://raw.githubusercontent.com/haunic/amadeus-travel-builder-mistral-vibe/main/install.sh | bash -s -- --project .
set -euo pipefail

REPO="${AMADEUS_VIBE_REPO:-https://github.com/haunic/amadeus-travel-builder-mistral-vibe.git}"
REF="${AMADEUS_VIBE_REF:-main}"
PLUGIN="amadeus-travel-builder"
MODE="user"
TARGET=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project)        MODE="project";        TARGET="${2:?--project needs a directory}"; shift 2 ;;
    --skills)         MODE="skills";         shift ;;
    --project-skills) MODE="project-skills"; TARGET="${2:?--project-skills needs a directory}"; shift 2 ;;
    -h|--help)        sed -n '2,14p' "$0" 2>/dev/null || true; exit 0 ;;
    *) echo "Unknown option: $1 (try --help)" >&2; exit 1 ;;
  esac
done

# Use the plugin next to this script when run from a clone; otherwise download it.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || echo "")"
if [[ -n "$SCRIPT_DIR" && -f "$SCRIPT_DIR/plugins/$PLUGIN/plugin.json" ]]; then
  SRC="$SCRIPT_DIR/plugins/$PLUGIN"
else
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  echo "Downloading $REPO ($REF) ..."
  git clone --quiet --depth 1 --branch "$REF" "$REPO" "$TMP/src"
  SRC="$TMP/src/plugins/$PLUGIN"
fi
[[ -f "$SRC/plugin.json" ]] || { echo "plugin.json not found in $SRC" >&2; exit 1; }

VIBE_HOME="${VIBE_HOME:-$HOME/.vibe}"

copy_dir() { rm -rf "$2"; mkdir -p "$(dirname "$2")"; cp -R "$1" "$2"; echo "Installed -> $2"; }

case "$MODE" in
  user)    copy_dir "$SRC" "$VIBE_HOME/plugins/$PLUGIN" ;;
  project) copy_dir "$SRC" "$(cd "$TARGET" && pwd)/.vibe/plugins/$PLUGIN"
           echo "Note: Vibe loads project plugins only in a trusted folder." ;;
  skills)  for d in "$SRC"/skills/*/; do copy_dir "${d%/}" "$VIBE_HOME/skills/$(basename "$d")"; done ;;
  project-skills)
           base="$(cd "$TARGET" && pwd)/.agents/skills"
           for d in "$SRC"/skills/*/; do copy_dir "${d%/}" "$base/$(basename "$d")"; done
           echo "Note: Vibe loads project skills only in a trusted folder." ;;
esac

echo "Done. Restart Vibe or run /reload-plugins (plugins) or /reload (skills), then check /skills."
echo "Install one way only: plugin and bare skills together load the same skills twice."
