#!/usr/bin/env bash
# Copy plugins/amadeus-travel-builder from the official Amadeus repository, unchanged.
#
#   scripts/sync-upstream.sh            # check: does our copy match the pinned commit?
#   scripts/sync-upstream.sh --update   # replace our copy with the pinned commit
#
# The pinned commit lives in UPSTREAM_COMMIT at the root of this repository.
# To move to a newer Amadeus version: put the new commit SHA in UPSTREAM_COMMIT,
# run with --update, then commit both.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="https://github.com/AmadeusITGroup/amadeus-travel-toolkit.git"
SUB="plugins/amadeus-travel-builder"
COMMIT="$(tr -d '[:space:]' < "$ROOT/UPSTREAM_COMMIT")"
MODE="${1:---check}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git clone --quiet --filter=blob:none --no-checkout "$REPO" "$TMP/src"
git -C "$TMP/src" sparse-checkout set --no-cone "/$SUB/"
git -C "$TMP/src" checkout --quiet "$COMMIT"

case "$MODE" in
  --check)
    if diff -r "$TMP/src/$SUB" "$ROOT/$SUB" >/dev/null; then
      echo "OK: $SUB is identical to upstream commit $COMMIT"
    else
      echo "DRIFT: $SUB differs from upstream commit $COMMIT" >&2
      diff -r "$TMP/src/$SUB" "$ROOT/$SUB" >&2 || true
      exit 1
    fi
    ;;
  --update)
    rm -rf "${ROOT:?}/$SUB"
    cp -R "$TMP/src/$SUB" "$ROOT/$SUB"
    echo "Updated $SUB to upstream commit $COMMIT"
    ;;
  *) echo "Usage: $0 [--check|--update]" >&2; exit 1 ;;
esac
