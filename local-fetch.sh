#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

git submodule sync --recursive           
git submodule update --init --recursive
git submodule status
git submodule update --remote --recursive
git submodule status