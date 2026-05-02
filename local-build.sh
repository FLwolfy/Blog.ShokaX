#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

pnpm install --prod=false
cd ./themes/shokax
node ./toolbox/compiler.mjs
cd ../../
node ./themes/shokax/toolbox/hoistdep.mjs