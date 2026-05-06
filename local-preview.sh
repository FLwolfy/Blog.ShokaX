#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

node tools/generate-taxonomy-map.js

hexo clean
hexo g --draft
pnpm dlx pagefind --site public
hexo s --draft
