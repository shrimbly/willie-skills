#!/usr/bin/env bash
set -euo pipefail

usage="usage: slack-upload.sh <upload url from slack_get_file_upload_url> <file>"
url="${1:?$usage}"
file="${2:?$usage}"
[ -f "$file" ] || { echo "missing file: $file" >&2; exit 2; }

case "${file,,}" in
  *.png) type=image/png ;;
  *.jpg|*.jpeg) type=image/jpeg ;;
  *.gif) type=image/gif ;;
  *.webp) type=image/webp ;;
  *) type=application/octet-stream ;;
esac

resp="$(curl -sS -w '\n%{http_code}' -X POST "$url" -H "Content-Type: $type" --data-binary @"$file")"
code="${resp##*$'\n'}"
if [ "$code" != 200 ]; then
  echo "upload failed: HTTP $code ${resp%$'\n'*}" >&2
  [ "$code" = 000 ] || [ "$code" = 403 ] && echo "files.slack.com is likely not in the cloud environment's allowed hosts" >&2
  exit 1
fi
echo "uploaded $(stat -c %s "$file" 2>/dev/null || stat -f %z "$file") bytes"
