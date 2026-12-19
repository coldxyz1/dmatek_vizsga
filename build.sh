#!/bin/bash
# A forrásfájlokból (olvasható) egy minifikált bundle-t készít: 1 kérés 8 helyett, kisebb méret.
# Használat: ./build.sh   (kell hozzá: Node + npx esbuild)
set -e
cd "$(dirname "$0")"
cat algos.js graphs.js data.js lessons.js glossary.js gen.js app.js learn.js > /tmp/dm_bundle.js
npx --yes esbuild@0.24 /tmp/dm_bundle.js --minify --charset=utf8 --target=es2020 --log-level=warning > app.min.js
npx --yes esbuild@0.24 style.css --minify --charset=utf8 --log-level=warning > style.min.css
