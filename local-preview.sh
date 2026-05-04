#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

TAXONOMY_TMP=".tmp-taxonomy.generated.yml"

cleanup() {
  rm -f "$TAXONOMY_TMP"
}
trap cleanup EXIT INT TERM

node tools/generate-taxonomy-map.js --out "$TAXONOMY_TMP"

hexo clean
hexo g --config _config.yml,"$TAXONOMY_TMP" --draft
hexo s --config _config.yml,"$TAXONOMY_TMP" --draft
