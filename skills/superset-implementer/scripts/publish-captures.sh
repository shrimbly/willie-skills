#!/usr/bin/env bash
set -euo pipefail

usage="usage: publish-captures.sh <owner/repo> <slug> <png>... (slug: the PR number or ticket, for example 24585 or dplat-5200)"
repo="${1:?$usage}"
slug="${2:?$usage}"
shift 2
[ $# -gt 0 ] || { echo "$usage" >&2; exit 2; }
for f in "$@"; do
  [ -f "$f" ] || { echo "missing file: $f" >&2; exit 2; }
done

branch="${CAPTURES_BRANCH:-claude/pr-captures}"
remote="https://github.com/$repo.git"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

git -C "$work" init -q
git -C "$work" remote add origin "$remote"
git -C "$work" config user.name "${CAPTURES_AUTHOR_NAME:-Willie}"
git -C "$work" config user.email "${CAPTURES_AUTHOR_EMAIL:-179272798+shrimbly@users.noreply.github.com}"

for attempt in 1 2 3 4 5; do
  if git -C "$work" fetch -q --depth 1 origin "$branch" 2>/dev/null; then
    git -C "$work" checkout -q -B "$branch" FETCH_HEAD
  else
    git -C "$work" checkout -q --orphan "$branch"
    git -C "$work" rm -rq --cached . 2>/dev/null || true
    printf 'Images for pull request bodies and review posts. Not code. Never merge this branch.\n' > "$work/README.md"
    git -C "$work" add README.md
  fi
  if [ ! -f "$work/vercel.json" ]; then
    printf '{\n  "$schema": "https://openapi.vercel.sh/vercel.json",\n  "git": {\n    "deploymentEnabled": false\n  }\n}\n' > "$work/vercel.json"
    git -C "$work" add vercel.json
  fi
  dest="pr-captures/$slug"
  mkdir -p "$work/$dest"
  for f in "$@"; do cp "$f" "$work/$dest/$(basename "$f")"; done
  git -C "$work" add "$dest"
  if git -C "$work" diff --cached --quiet; then
    break
  fi
  git -C "$work" commit -qm "Captures for $slug"
  if git -C "$work" push -q origin "HEAD:refs/heads/$branch" 2>/dev/null; then
    break
  fi
  [ "$attempt" -lt 5 ] || { echo "push to $branch failed 5 times" >&2; exit 1; }
  sleep $((attempt * 2))
  rm -rf "$work/.git/shallow" 2>/dev/null || true
  git -C "$work" reset -q --hard
done

sha="$(git -C "$work" rev-parse HEAD)"
for f in "$@"; do
  file="$(basename "$f")"
  echo "$file https://github.com/$repo/blob/$sha/pr-captures/$slug/$file?raw=true"
done
