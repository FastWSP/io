#!/usr/bin/env bash
# The gate between build and deploy: dist/ must carry the wasm npm published, byte for byte, at the version
# package.json pins, and no page may load a script or stylesheet from another origin.
set -euo pipefail
cd "$(dirname "$0")/.."

pkg=node_modules/@fastwsp/fastwsp
want=$(node -p "require('./package.json').dependencies['@fastwsp/fastwsp']")
have=$(node -p "require('./$pkg/package.json').version")
[ "$want" = "$have" ] || { echo "FAIL installed @fastwsp/fastwsp $have, package.json pins $want"; exit 1; }

count=$(find dist -name '*.wasm' | wc -l | tr -d ' ')
[ "$count" = 1 ] || { echo "FAIL expected one .wasm in dist, found $count"; exit 1; }
wasm=$(find dist -name '*.wasm')
src=$(shasum -a 256 "$pkg/pkg/fastwsp_bg.wasm" | cut -d' ' -f1)
out=$(shasum -a 256 "$wasm" | cut -d' ' -f1)
[ "$src" = "$out" ] || { echo "FAIL $wasm differs from $pkg/pkg/fastwsp_bg.wasm"; exit 1; }

if find dist -name '*.html' -exec grep -Eo '<(script|link)[^>]*>' {} + | grep -E '(src|href)="(https?:)?//'; then
  echo "FAIL a page loads a script or stylesheet from another origin"; exit 1
fi

echo "ok @fastwsp/fastwsp $have: $wasm sha256 $out, same as npm; no foreign scripts or stylesheets"
