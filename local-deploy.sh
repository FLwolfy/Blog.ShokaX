#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

HEXO_INCLUDE_DRAFTS=1 pnpm run build:bilingual
pnpm dlx pagefind --site public
pnpm run export-sitemaps
pnpm run verify:seo
./tools/validate-catecards.sh
python3 -m http.server 4000 -d public
