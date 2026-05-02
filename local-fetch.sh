#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

git submodule sync --recursive
git submodule update --init --recursive

# Force-clean all submodule working trees to avoid local/CI drift.
git submodule foreach --recursive 'git reset --hard'
git submodule foreach --recursive 'git clean -fdx'

git submodule status
git submodule update --remote --recursive
git submodule status
