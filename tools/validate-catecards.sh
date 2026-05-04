#!/usr/bin/env bash
set -euo pipefail

check_file() {
  local file="$1"
  local lang="$2"
  local title1="$3"
  local title2="$4"

  if [ ! -f "$file" ]; then
    echo "::error::${lang} index file not found: $file"
    exit 1
  fi

  if ! grep -nE "${title1}|${title2}|<div class=\"cards\">" "$file"; then
    echo "::error::${lang} cateCards not rendered"
    echo "== ${lang} index first 220 lines =="
    sed -n '1,220p' "$file" || true
    exit 1
  fi
}

echo "== check zh-cn cards =="
check_file "public/zh-cn/index.html" "zh-cn" "精选分类" "精選分類"

echo "== check zh-tw cards =="
check_file "public/zh-tw/index.html" "zh-tw" "精選分類" "精选分类"

echo "cateCards validation passed."
