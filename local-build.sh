#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

pnpm install --prod=false
cd ./themes/shokaX
node ./toolbox/compiler.mjs
cd ../../
node ./themes/shokaX/toolbox/hoistdep.mjs