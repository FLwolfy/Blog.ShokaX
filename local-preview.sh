#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

hexo clean
hexo g
hexo s --draft
