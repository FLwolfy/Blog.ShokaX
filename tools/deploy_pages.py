#!/usr/bin/env python3
import argparse
import os
import shutil
import subprocess
from pathlib import Path


def run(cmd, cwd=None):
    subprocess.run(cmd, cwd=cwd, check=True)


def safe_rmtree(path: Path):
    if path.exists():
        shutil.rmtree(path)


def copy_tree_contents(src: Path, dst: Path):
    for item in src.iterdir():
        target = dst / item.name
        if item.is_dir():
            shutil.copytree(item, target, dirs_exist_ok=True)
        else:
            shutil.copy2(item, target)


def clear_target_dir(target: Path):
    for item in target.iterdir():
        if item.name == ".git":
            continue
        if item.is_dir():
            shutil.rmtree(item)
        else:
            item.unlink()


def main():
    parser = argparse.ArgumentParser(description="Deploy static site to pages repo")
    parser.add_argument("--source", required=True, help="Source static directory (e.g. public)")
    parser.add_argument("--target", required=True, help="Checked-out pages repo directory")
    parser.add_argument("--commit-message", default="Deploy blog")
    args = parser.parse_args()

    source = Path(args.source).resolve()
    target = Path(args.target).resolve()

    if not source.exists() or not source.is_dir():
        raise RuntimeError(f"source dir not found: {source}")
    if not target.exists() or not (target / ".git").exists():
        raise RuntimeError(f"target repo missing .git: {target}")

    clear_target_dir(target)
    copy_tree_contents(source, target)

    run(["git", "add", "-A"], cwd=target)

    status = subprocess.check_output(["git", "status", "--porcelain"], cwd=target, text=True).strip()
    if not status:
        print("No changes to deploy.")
        return

    run(["git", "commit", "-m", args.commit_message], cwd=target)
    run(["git", "push", "origin", "main"], cwd=target)
    print("Deploy pushed to pages repository.")


if __name__ == "__main__":
    main()
