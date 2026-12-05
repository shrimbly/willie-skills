#!/usr/bin/env bash
set -euo pipefail

usage="usage: fetch-pr-captures.sh <owner/repo> <pr number> <out dir>"
repo="${1:?$usage}"
pr="${2:?$usage}"
out="${3:?$usage}"
mkdir -p "$out"

body="$(gh api "repos/$repo/pulls/$pr" --jq '.body // ""')"
urls="$(printf '%s' "$body" | grep -oE '!\[[^]]*\]\([^)]+\)' | sed -E 's/^!\[[^]]*\]\(([^) ]+).*/\1/' | awk '!seen[$0]++' || true)"
[ -n "$urls" ] || { echo "no images in $repo#$pr body" >&2; exit 1; }

i=0
failed=0
while IFS= read -r url; do
  i=$((i + 1))
  name="$(basename "${url%%\?*}")"
  dest="$out/$(printf '%02d' "$i")-$name"
  if [[ "$url" =~ ^https://github\.com/([^/]+/[^/]+)/blob/([^?]+) ]]; then
    fetched=0
    src="${BASH_REMATCH[1]}"
    IFS=/ read -r -a parts <<< "${BASH_REMATCH[2]}"
    for ((k = 1; k < ${#parts[@]}; k++)); do
      ref="$(IFS=/; echo "${parts[*]:0:k}")"
      path="$(IFS=/; echo "${parts[*]:k}")"
      if gh api -H "Accept: application/vnd.github.raw" "repos/$src/contents/$path?ref=$ref" > "$dest" 2>/dev/null; then
        fetched=1
        break
      fi
    done
  else
    fetched=0
    curl -fsSL "$url" -o "$dest" 2>/dev/null && fetched=1
  fi
  if [ "$fetched" = 1 ]; then
    echo "$dest"
  else
    rm -f "$dest"
    echo "could not fetch $url" >&2
    failed=$((failed + 1))
  fi
done <<< "$urls"
[ "$failed" -lt "$i" ] || exit 1
