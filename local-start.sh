#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

pnpm run build:bilingual
pnpm dlx pagefind --site public
pnpm run export-sitemaps
pnpm run verify:seo
python3 -m http.server 4000 -d public
