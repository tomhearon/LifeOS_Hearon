#!/usr/bin/env bash
# Builds life-os.html (the published artifact) from app.js + src/*.jsx + patch scripts.
# Usage: npm install && bash build.sh   → dist/life-os.html
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/src"
cat alias.jsx gym.jsx week.jsx recomp.jsx extra.jsx cardio.jsx hb.jsx plans.jsx learn.jsx latin.jsx labook.jsx ladaily.jsx basemaps.js romext.js placesx.js romamap.jsx phd.jsx roma.jsx claims.jsx networth.jsx invextra.jsx cellarmap.jsx cellar.jsx > ../all.jsx
cd "$HERE"
npx esbuild all.jsx --loader:.jsx=jsx --jsx-factory=l.default.createElement --jsx-fragment=l.default.Fragment --target=es2019 --log-level=warning > inject.js
python3 patch.py >/dev/null
npx esbuild app.patched.js --minify --target=es2019 --outfile=app.min.js --log-level=warning
mkdir -p dist
node -e "
const fs=require('fs');let js=fs.readFileSync('app.min.js','utf8').trim();
let hd=fs.readFileSync('head.html','utf8');const k=hd.lastIndexOf('<script>');
const lc=fs.readFileSync('node_modules/leaflet/dist/leaflet.css','utf8').replace(/url\([^)]*\)/g,'none');
const lj=fs.readFileSync('node_modules/leaflet/dist/leaflet.js','utf8').replace(/<\/script/g,'<\\\\/script').replace(/\/\/# sourceMappingURL=.*/,'');
hd=hd.slice(0,k)+'<style>'+lc+'</style>\n<script>'+lj+'</script>\n'+hd.slice(k);
fs.writeFileSync('dist/life-os.html', hd+js.replace(/<\/script/g,'<\\\\/script')+fs.readFileSync('tail.html','utf8'));"
rm -f all.jsx inject.js app.patched.js app.min.js
echo "built dist/life-os.html"
