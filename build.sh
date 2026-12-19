#!/bin/bash
# A forrásfájlokból (olvasható) két minifikált csomagot készít: 2 kérés 8 helyett, kisebb méret,
# és két rövidebb fő szálas feladat egy hosszú helyett (TBT).
# Használat: ./build.sh   (kell hozzá: Node + npx esbuild)
set -e
cd "$(dirname "$0")"
ES="npx --yes esbuild@0.24"; [ -x /home/claude/build/node_modules/.bin/esbuild ] && ES=/home/claude/build/node_modules/.bin/esbuild
cat algos.js graphs.js data.js lessons.js glossary.js > /tmp/dm_core.js
cat gen.js app.js learn.js > /tmp/dm_app.js
$ES /tmp/dm_core.js --minify --charset=utf8 --target=es2020 --log-level=warning > core.min.js
$ES /tmp/dm_app.js --minify --charset=utf8 --target=es2020 --log-level=warning > app.min.js
$ES style.css --minify --charset=utf8 --log-level=warning > style.min.css
for f in core.min.js app.min.js style.min.css; do echo "$f $(wc -c <$f) B, gzip $(gzip -6c $f | wc -c) B"; done
