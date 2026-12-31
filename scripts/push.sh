#!/bin/bash
# Push to GitHub without ever clobbering the bot's pending-approval state.
set -e
cd "$(dirname "$0")/.."
git fetch -q origin main || true
git checkout -q origin/main -- state/pending.json 2>/dev/null || true
git add -A
git reset -q state/pending.json 2>/dev/null || true
git commit -q -m "${1:-update}" || echo "nothing to commit"
python3 /tmp/push_gh.py
