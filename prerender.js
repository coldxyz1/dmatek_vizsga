// Usage: node prerender.js <siteDir>  – copies heroHTML() output into index.html's <main> as #pre
const fs = require('fs'), path = require('path'); const dir = process.argv[2];
global.window = global; require(path.join(dir, 'data.js'));
const D = global.DM; const s = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
const a = s.indexOf('  function examRows()'), b = s.indexOf('  const TOOLS = [');
eval(s.slice(a, b) + '; global.__h = heroHTML();');
const h = global.__h.replace('<section class="home-top">', '<section class="home-top" id="pre">');
let idx = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
idx = idx.replace(/<main id="main" tabindex="-1">[\s\S]*?<\/main>/, '<main id="main" tabindex="-1">' + h + '</main>');
fs.writeFileSync(path.join(dir, 'index.html'), idx); console.log('prerendered', h.length);
