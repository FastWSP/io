#!/usr/bin/env bash
# The gate between build and deploy: dist/ must carry the wasm npm published, byte for byte, at the version
# package.json pins, no page may load a script or stylesheet from another origin, and the site's tests must pass.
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

# a <link> that names a page (canonical, alternate) loads nothing; every other <link> and every <script> must be ours
if find dist -name '*.html' -exec grep -Eo '<(script|link)[^>]*>' {} + | grep -Ev '<link rel="(canonical|alternate)"' | grep -E '(src|href)="(https?:)?//'; then
  echo "FAIL a page loads a script or stylesheet from another origin"; exit 1
fi

lib=$(node -p "require('./src/data/library.json').version")
[ "$lib" = "$have" ] || { echo "FAIL src/data/library.json is of fastwsp $lib, the site pins $have (npm run library)"; exit 1; }
for page in dist/index.html dist/algorithms/index.html dist/people/index.html dist/lab/index.html dist/notebook/index.html; do
  [ -f "$page" ] || { echo "FAIL $page was not built"; exit 1; }
  grep -q 'http-equiv="Content-Security-Policy"' "$page" || { echo "FAIL $page has no Content-Security-Policy"; exit 1; }
done

# every algorithm's examples are there, and the JavaScript ones print today what examples/out records
node tools/examples.mjs --check --lang js || { echo "FAIL the examples (tools/examples.mjs)"; exit 1; }

# what the site promises: no published address or outside link lost, the sitemap, llms.txt and every page's cards
# and structured data in step with what is built, every version the pin, the notices served, nothing private
node --test tests/site.test.mjs || { echo "FAIL the site's tests (tests/site.test.mjs)"; exit 1; }

echo "ok @fastwsp/fastwsp $have: $wasm sha256 $out, same as npm; no foreign scripts or stylesheets"
