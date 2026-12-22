#!/usr/bin/env bash
# Fails if any name, string or URL from the UX reference site slipped into
# the project. Run: npm run check:names
set -euo pipefail
cd "$(dirname "$0")/.."

# Patterns are assembled from parts so this script does not match itself.
P1="holi""day"
P2="holiday""-photobooth"
P3="vercel""\.app"
P4="sig""ils"
PATTERN="${P1}|${P2}|${P3}|${P4}"

if grep -rniE "$PATTERN" . \
    --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist \
    --exclude=package-lock.json --exclude="$(basename "$0")"; then
  echo "✗ Leftover reference names found (see above)." >&2
  exit 1
fi

# Built output too, if present.
if [ -d dist ] && grep -rliE "$PATTERN" dist; then
  echo "✗ Leftover reference names in dist/." >&2
  exit 1
fi

# File names.
if find . -path ./node_modules -prune -o -iname "*${P1}*" -print | grep -q .; then
  echo "✗ A file name still contains the reference name." >&2
  exit 1
fi

echo "✓ No reference-site leftovers. Brand strings in use:"
grep -rhoE "offy photobooth|offy-photobooth" index.html src README.md package.json | sort | uniq -c
