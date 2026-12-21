#!/bin/bash
set -e; cd "$(dirname "$0")"; ES="npx --yes esbuild@0.24"
mkdir -p /tmp; $ES main.js --bundle --minify --format=esm --target=es2021 --charset=utf8 --outfile=../app.js --log-level=warning
$ES style.css --minify --charset=utf8 --outfile=/tmp/g.css --log-level=warning
python3 - <<'PY'
import re
s=open('index.src.html',encoding='utf8').read().replace('/*CSS*/',open('/tmp/g.css',encoding='utf8').read().strip())
open('../index.html','w',encoding='utf8').write(s)
PY
cp icon.svg ..
