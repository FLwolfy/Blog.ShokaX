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

# Only stage and commit the shokaX submodule pointer.
# Guard against accidentally committing unrelated files.
if ! git diff --quiet -- themes/shokaX; then
  if ! git diff --cached --quiet; then
    echo "ERROR: staged changes already exist. Please clear staging area first."
    git diff --cached --name-only
    exit 1
  fi

  git add themes/shokaX

  staged_files="$(git diff --cached --name-only)"
  if [ "$staged_files" != "themes/shokaX" ]; then
    echo "ERROR: unexpected staged files detected:"
    echo "$staged_files"
    exit 1
  fi

  git commit -m "chore: bump shokaX submodule"
fi
