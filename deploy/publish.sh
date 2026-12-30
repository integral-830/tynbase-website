#!/bin/sh
# Lays the built site into a checkout of the repository that serves it: sh deploy/publish.sh SITE PAGES
# Only the folder named after the address is replaced. Everything else there is kept.
set -eu
site=$1 pages=$2
base=$(node -e 'import(process.argv[1]).then((m) => console.log(m.ADDRESS.pathname))' "$(cd "$(dirname "$0")/.." && pwd)/address.mjs")
folder=$(printf %s "$base" | tr -d /)
# With a domain of our own the base is "/", and this way of publishing has to change first.
[ -n "$folder" ] || { echo "the address has no folder" >&2; exit 1; }
[ -f "$site/index.html" ] && [ -f "$site/404.html" ] || { echo "$site is not a built site" >&2; exit 1; }
rm -rf "${pages:?}/$folder"
cp -R "$site" "$pages/$folder"
# GitHub serves only the 404 page at the root.
cp "$site/404.html" "$pages/404.html"
touch "$pages/.nojekyll"
printf '<!DOCTYPE html>\n<meta charset="utf-8">\n<title>TynBase</title>\n<meta http-equiv="refresh" content="0; url=%s">\n<a href="%s">TynBase</a>\n' "$base" "$base" > "$pages/index.html"
