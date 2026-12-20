/* Tanulási modulok: leckék, edzőterem (generált feladatok), interaktív lépésenkénti algoritmusok,
   Leitner-kártyák, vizsgaszimulátor, haladás, puska, fogalomtár, kereső.
   Tervezési elvek (kutatás):
   - Kidolgozott példák kezdőknek, váltakozva feladatokkal; „fakuló” példák (a tanuló fejezi be) – worked-example effect.
   - Algoritmus-vizualizációnál a tanuló előbb tippel, aztán látja a lépést (predict-then-reveal).
   - Vegyes (interleaved) gyakorlás: egymás után különböző típusú feladatok.
   - Kártyák Leitner-dobozokkal (1, 2, 4, 8, 16 napos ismétlés).
   - Swipe kártyák pointer eventekkel (Christian Heilmann: Tinder-style UI; Frontend Masters CSS Animations – pointer events). */
(function () {
  'use strict';
  const A = window.Algo, Gen = window.Gen, L = window.LESSONS, D = window.DM, G = window.GRAPHS;
  const U = () => window.UI;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = (s) => U().fmt(s);
  const topic = (id) => D.topics.find((t) => t.id === id);
  const art = (x) => ('AEFILMNORSXYÁÉÍÓÖŐÚÜŰ15'.includes(String(x)[0].toUpperCase()) ? 'az ' : 'a ') + x;

  /* ===================== Haladás tárolása ===================== */
  const KEY = 'dm2';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* privát mód */ } };
  const upd = (fn) => { const o = load(); fn(o); save(o); return o; };
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const tick = (o) => { o.days = o.days || {}; o.days[today()] = (o.days[today()] || 0) + 1; };
  function recordDrill(id, ok) { upd((o) => { o.dr = o.dr || {}; const r = o.dr[id] || [0, 0]; r[0]++; if (ok) r[1]++; o.dr[id] = r; tick(o); }); }
  function lessonDone(t, id) { upd((o) => { o.les = o.les || {}; o.les[t + '/' + id] = Date.now(); tick(o); }); }
  const isDone = (t, id) => !!(load().les || {})[t + '/' + id];
  function streak() {
    const days = load().days || {}; let n = 0; const d = new Date();
    for (;;) { const k = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); if (days[k]) { n++; d.setDate(d.getDate() - 1); } else break; }
    return n;
  }

  /* ===================== Közös: feladat megjelenítése ===================== */
  function partInput(pt, i) {
    if (pt.type === 'yesno') return `<div class="part" data-part="${i}" data-type="yesno"><span class="plabel">${f(pt.label)}</span><div class="seg"><button type="button" data-v="igen">igen</button><button type="button" data-v="nem">nem</button></div><span class="mark"></span></div>`;
    if (pt.type === 'choice') return `<div class="part" data-part="${i}" data-type="choice"><span class="plabel">${f(pt.label)}</span><div class="seg wrap">${pt.options.map((o) => `<button type="button" class="mono" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div><span class="mark"></span></div>`;
    const num = pt.type === 'int';
    const ph = { expr: 'szám vagy kifejezés', int: 'egész szám', intNone: 'szám vagy „nincs”', pairNone: 'x, y vagy „nincs”', edges: '(1,2), (3,4), …', list: 'pl. 2,9,3', set: 'pl. s, A, B' }[pt.type] || '';
    return `<label class="part" data-part="${i}"><span class="plabel">${f(pt.label)}</span><input type="text" ${num ? 'inputmode="numeric"' : ''} autocomplete="off" spellcheck="false" placeholder="${ph}"><span class="mark"></span></label>`;
  }
  function readPart(host, i) {
    const el = $(`[data-part="${i}"]`, host);
    if (el.dataset.type) { const b = $('button[aria-pressed="true"]', el); return b ? b.dataset.v : ''; }
    return $('input', el).value.trim();
  }
  /* opts: { exam: bool, onResult(ok) } → vezérlő { check, grade, reveal } */
  function renderProblem(host, p, opts = {}) {
    window.__lastProblem = p; // tesztekhez
    const t = topic(p.topic);
    host.innerHTML = `<article class="prob" data-t="${p.topic}">
      <div class="prob-head"><span class="ptopic">${t.n}. ${t.title}</span><span class="ptitle">${esc(p.title)}</span>${opts.exam ? '' : `<span class="pseed" title="Feladat azonosító">#${p.seed}</span>`}</div>
      <div class="prob-q">${f(p.q)}</div>
      ${p.graph ? `<div class="gbox">${U().drawGraph(p.graph, p.gopts || {})}</div>` : ''}
      ${p.tree ? `<div class="gbox">${U().treeSvg(p.tree.n, p.tree.edges)}</div>` : ''}
      <div class="inter"></div>
      ${p.parts.length ? `<div class="parts">${p.parts.map(partInput).join('')}</div>` : ''}
      ${opts.exam ? '' : `<div class="prob-actions">${p.parts.length ? '<button class="btn primary" data-act="check">Ellenőrzés</button>' : ''}<button class="btn ghost" data-act="hint">Tipp</button><button class="btn ghost" data-act="sol">Megoldás</button>${opts.next ? '<button class="btn" data-act="next">Új feladat</button>' : ''}</div>`}
      <div class="fbk" aria-live="polite"></div><div class="hints"></div><div class="solution"></div>
    </article>`;
    let first = true, hintN = 0, solved = false;
    const fb = $('.fbk', host);
    $$('.seg button', host).forEach((b) => (b.onclick = () => { $$('button', b.parentNode).forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); }));
    const grade = () => p.parts.map((pt, i) => {
      const raw = readPart(host, i);
      if (!raw) return { ok: false, empty: true };
      try { return pt.validate(raw); } catch (e) { return { ok: false, err: e.message }; }
    });
    const mark = (res) => res.forEach((r, i) => {
      const el = $(`[data-part="${i}"]`, host);
      el.classList.toggle('ok', r.ok); el.classList.toggle('bad', !r.ok && !r.empty);
      $('.mark', el).innerHTML = r.ok ? '<svg class="draw" viewBox="0 0 24 24" aria-label="helyes"><path pathLength="1" d="M4 13l5 5L20 6"/></svg>' : r.empty ? '' : '<svg class="draw" viewBox="0 0 24 24" aria-label="hibás"><path pathLength="1" d="M6 6l12 12"/><path pathLength="1" d="M18 6 6 18"/></svg>';
      $('.mark', el).title = r.err || r.msg || '';
    });
    const finish = (ok, ev) => {
      if (first) { recordDrill(p.id, ok); first = false; }
      if (ok && !solved) solved = true;
      if (opts.onResult) opts.onResult(ok);
    };
    const check = (ev) => {
      const res = grade(); mark(res);
      const ok = res.every((r) => r.ok), errs = res.filter((r) => r.err).map((r) => r.err);
      if (res.every((r) => r.empty)) { fb.innerHTML = '<p class="hint">Írd be a választ.</p>'; return; }
      fb.innerHTML = ok ? '<p class="good">Helyes! Nézd meg a megoldást is, hogy a leírás formája is rögzüljön.</p>' : `<p class="badtxt">Még nem jó${errs.length ? ': ' + esc(errs[0]) : ''}. Próbáld újra, vagy kérj tippet.</p>`;
      finish(ok, ev);
    };
    const reveal = () => {
      const sol = $('.solution', host);
      sol.innerHTML = `<div class="solbox"><h4>Megoldás</h4>${p.parts.length ? `<p class="small">Végeredmény: ${p.parts.map((pt) => `<b>${f(pt.label)}</b> ${esc(pt.show)}`).join(' · ')}</p>` : ''}${f(p.sol(U()))}</div>`;
      if (first && !opts.exam) { recordDrill(p.id, false); first = false; }
    };
    if (!opts.exam) {
      const act = (a, ev) => {
        if (a === 'check') check(ev);
        if (a === 'hint') { const h = p.hints || []; if (hintN < h.length) { $('.hints', host).insertAdjacentHTML('beforeend', `<p class="hintline"><b>${hintN + 1}. tipp:</b> ${f(h[hintN])}</p>`); hintN++; } else $('.hints', host).insertAdjacentHTML('beforeend', '<p class="hint">Nincs több tipp — nézd meg a megoldást.</p>'); }
        if (a === 'sol') reveal();
        if (a === 'next' && opts.next) opts.next();
      };
      $$('[data-act]', host).forEach((b) => (b.onclick = (ev) => act(b.dataset.act, ev)));
      $$('input', host).forEach((inp) => (inp.onkeydown = (e) => { if (e.key === 'Enter') check(e); }));
    }
    if (p.interactive) mountInteractive($('.inter', host), p.interactive, (ok) => { fb.innerHTML = ok ? '<p class="good">Kész, hibátlanul!</p>' : '<p class="hint">Kész. Volt pár téves lépés — próbáld meg egy új feladattal is.</p>'; finish(ok); });
    return { check, grade, reveal, mark };
  }

  /* ===================== Interaktív komponensek ===================== */
  function mountInteractive(el, it, done) {
    if (it.kind === 'euclid') return euclidFill(el, it, done);
    if (it.kind === 'ff') return ffBuilder(el, it.g, done);
    if (it.kind === 'tt') return ttFill(el, it.f, done);
    if (it.kind === 'dijkstra') return dijkstraPredict(el, it.g, it.s, done);
    if (it.kind === 'kruskal' || it.kind === 'prim') return mstClick(el, it.g, it.kind, it.s, done);
  }

  function euclidFill(el, it, done) {
    const rows = it.rows, last = rows.length - 1;
    el.innerHTML = `<div class="tbl-wrap"><table class="t euk"><tr><th>a</th><th>b</th><th>⌊a/b⌋</th><th>lnko</th><th>x</th><th>y</th></tr>${rows.map((r, i) => `<tr><td>${r.a}</td><td>${r.b}</td><td>${r.q == null ? '' : r.q}</td><td>${r.d}</td>${i === last ? '<td>1</td><td>0</td>' : `<td><input data-x="${i}" inputmode="numeric" aria-label="x a(z) ${i + 1}. sorban"></td><td><input data-y="${i}" inputmode="numeric" aria-label="y a(z) ${i + 1}. sorban"></td>`}</tr>`).join('')}</table></div><button class="btn primary" data-ec>Ellenőrzés</button> <span class="emsg hint"></span>`;
    let tries = 0;
    $('[data-ec]', el).onclick = () => {
      tries++; let all = true;
      rows.forEach((r, i) => {
        if (i === last) return;
        [['x', r.x], ['y', r.y]].forEach(([k, v]) => { const inp = $(`[data-${k}="${i}"]`, el); const ok = parseInt(String(inp.value).replace('−', '-'), 10) === v; inp.classList.toggle('ok', ok); inp.classList.toggle('bad', !ok); if (!ok) all = false; });
      });
      $('.emsg', el).textContent = all ? 'Minden cella helyes.' : 'A pirossal jelölt cellák hibásak. Alulról felfelé haladj!';
      if (all) done(tries === 1);
    };
  }

  /* --- Ford–Fulkerson: a tanuló választja a javító utat --- */
  function residualPath(g, flow) {
    const prev = { s: null }, q = ['s'];
    while (q.length) {
      const x = q.shift(); if (x === 't') break;
      g.edges.forEach(([u, v, c], i) => {
        if (u === x && flow[i] < c && !(v in prev)) { prev[v] = x; q.push(v); }
        if (v === x && flow[i] > 0 && !(u in prev)) { prev[u] = x; q.push(u); }
      });
    }
    if (!('t' in prev)) return { path: null, reach: Object.keys(prev) };
    const p = []; let x = 't'; while (x) { p.unshift(x); x = prev[x]; } return { path: p };
  }
  function ffBuilder(el, g, done) {
    const flow = g.edges.map(() => 0); let path = ['s'], steps = [], mistakes = 0, finished = false;
    el.innerHTML = `<div class="ffb"><p class="ffmsg hint">Kattints a pontokra s-től t-ig.</p><div class="gbox clickable"></div>
      <div class="ffdelta" hidden><label>δ = <input inputmode="numeric" class="w-s" aria-label="delta"></label> <button class="btn primary" data-ff="apply">Javítás</button></div>
      <div class="player"><button class="btn ghost" data-ff="reset">Út törlése</button><button class="btn ghost" data-ff="none">Nincs több javító út</button><span class="ffval mono"></span></div><ol class="steps fflog"></ol></div>`;
    const hop = (a, b) => {
      let i = g.edges.findIndex(([u, v, c], j) => u === a && v === b && flow[j] < c); if (i >= 0) return { i, fwd: true };
      i = g.edges.findIndex(([u, v], j) => u === b && v === a && flow[j] > 0); if (i >= 0) return { i, fwd: false };
      return null;
    };
    const hops = () => path.slice(1).map((b, k) => hop(path[k], b));
    const value = () => g.edges.reduce((s, [u], i) => s + (u === 's' ? flow[i] : 0), 0);
    const paint = () => {
      const hl = new Set(hops().map((h) => h.i)), nodeCls = {}; path.forEach((n) => (nodeCls[n] = 'cur'));
      $('.gbox', el).innerHTML = U().drawGraph(g, { flows: flow, hl, nodeCls, nodesClickable: true });
      $('.ffval', el).textContent = `folyam értéke: ${value()}`;
      $$('[data-n]', el).forEach((n) => { n.onclick = () => click(n.dataset.n); n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(n.dataset.n); } }; });
    };
    const msg = (h, cls = 'hint') => { const m = $('.ffmsg', el); m.className = 'ffmsg ' + cls; m.innerHTML = h; };
    const click = (n) => {
      if (finished) return;
      const last = path[path.length - 1];
      if (last === 't') return;
      if (path.includes(n)) { msg(`${n} már szerepel az úton — a javító út nem mehet át kétszer ugyanazon a ponton.`, 'badtxt'); return; }
      const h = hop(last, n);
      if (!h) { mistakes++; msg(`${last} és ${n} között nincs használható él: előre élen f < c, hátra élen f > 0 kellene.`, 'badtxt'); return; }
      path.push(n);
      msg(`${path.join('–')} ${h.fwd ? '' : `(a (${n},${last}) élen hátra mentél)`}`);
      if (n === 't') { $('.ffdelta', el).hidden = false; $('.ffdelta input', el).focus(); msg(`Javító út: <b>${path.join('–')}</b>. Mennyi δ?`); }
      paint();
    };
    const apply = () => {
      const hs = hops(), d = Math.min(...hs.map((h) => (h.fwd ? g.edges[h.i][2] - flow[h.i] : flow[h.i])));
      const v = parseInt($('.ffdelta input', el).value, 10);
      if (v !== d) { mistakes++; msg(`Nem jó. δ = min(előre élek c−f, hátra élek f). Számold újra!`, 'badtxt'); return; }
      hs.forEach((h) => (flow[h.i] += h.fwd ? d : -d));
      steps.push(`${path.join('–')}: δ = ${d}${hs.some((h) => !h.fwd) ? ' (hátra éllel)' : ''}`);
      $('.fflog', el).innerHTML = steps.map((s) => `<li>${s}</li>`).join('');
      path = ['s']; $('.ffdelta', el).hidden = true; $('.ffdelta input', el).value = '';
      msg(`Javítva. Folyam értéke: ${value()}. Keress újabb javító utat, vagy jelezd, ha nincs több.`, 'good'); paint();
    };
    $('[data-ff="apply"]', el).onclick = apply;
    $('.ffdelta input', el).onkeydown = (e) => { if (e.key === 'Enter') apply(); };
    $('[data-ff="reset"]', el).onclick = () => { path = ['s']; $('.ffdelta', el).hidden = true; msg('Kattints a pontokra s-től t-ig.'); paint(); };
    $('[data-ff="none"]', el).onclick = () => {
      if (finished) return;
      const r = residualPath(g, flow);
      if (r.path) { mistakes++; msg(`Van még javító út (${r.path.length - 1} élű). Nézd meg a hátra éleket is!`, 'badtxt'); return; }
      finished = true;
      const X = r.reach, cv = A.cutValue(g.edges, X);
      msg(`Helyes, nincs több javító út. A maximális folyam értéke <b>${value()}</b>. Minimális vágás: X = {${X.join(', ')}}, értéke ${cv.value}.`, 'good');
      const cut = new Set(g.edges.map((e, i) => (X.includes(e[0]) && !X.includes(e[1]) ? i : -1)).filter((i) => i >= 0));
      $('.gbox', el).innerHTML = U().drawGraph(g, { flows: flow, cut, nodeCls: Object.fromEntries(X.map((n) => [n, 'inX'])) });
      done(mistakes === 0);
    };
    paint();
  }

  function ttFill(el, fstr, done) {
    const tt = A.truthTable([fstr]);
    el.innerHTML = `<div class="tbl-wrap"><table class="t ttf"><tr>${tt.vlist.map((v) => `<th>${v}</th>`).join('')}<th>${esc(A.show(A.parse(fstr)))}</th></tr>${tt.rows.map((r, i) => `<tr>${tt.vlist.map((v) => `<td>${r.env[v] ? 'i' : 'h'}</td>`).join('')}<td><button type="button" class="cell" data-row="${i}" data-v="">?</button></td></tr>`).join('')}</table></div><button class="btn primary" data-tc>Ellenőrzés</button> <span class="tmsg hint"></span><div class="tdnf"></div>`;
    $$('.cell', el).forEach((b) => (b.onclick = () => { const nv = b.dataset.v === '' ? 'i' : b.dataset.v === 'i' ? 'h' : 'i'; b.dataset.v = nv; b.textContent = nv; b.classList.remove('ok', 'bad'); }));
    let tries = 0;
    $('[data-tc]', el).onclick = () => {
      tries++; let all = true;
      $$('.cell', el).forEach((b) => { const ok = b.dataset.v === (tt.rows[+b.dataset.row].vals[0] ? 'i' : 'h'); b.classList.toggle('ok', ok); b.classList.toggle('bad', !ok); if (!ok) all = false; });
      $('.tmsg', el).textContent = all ? 'Hibátlan!' : 'A piros cellák hibásak (koppints rájuk a váltáshoz).';
      if (all) { $('.tdnf', el).innerHTML = `<p>Az igaz sorokból a teljes DNF:</p><p class="mono dnf"><mark>${A.dnf(fstr).text}</mark></p>`; done(tries === 1); }
    };
  }

  /* --- Dijkstra: a tanuló tippeli, melyik pontot veszi ki --- */
  function dijkstraPredict(el, g, s, done) {
    const nodes = Object.keys(g.pos).sort();
    const d = {}, par = {}; nodes.forEach((n) => { d[n] = Infinity; par[n] = null; }); d[s] = 0;
    let S = nodes.slice(), it = 0, mistakes = 0;
    const snap = (v, changed) => ({ it, v, S: S.slice(), changed: changed || [], cells: nodes.map((n) => ({ n, d: d[n], par: par[n] })) });
    const rows = [snap(null)];
    el.innerHTML = `<p class="dmsg hint">0. iteráció: d(${s}) = 0, a többi ∞. Melyik pontot veszi ki az algoritmus?</p><div class="gbox clickable"></div><div class="tbl-wrap dtbl"></div>`;
    const paint = (bad) => {
      const nodeCls = {}; nodes.filter((n) => !S.includes(n)).forEach((n) => (nodeCls[n] = 'done')); if (bad) nodeCls[bad] = 'wrong';
      const hl = new Set(); nodes.forEach((n) => { if (par[n]) hl.add(U().edgeIndex(g, par[n], n, true)); });
      const dl = Object.fromEntries(nodes.map((n) => [n, d[n] === Infinity ? '∞' : d[n] + (par[n] || '')]));
      $('.gbox', el).innerHTML = U().drawGraph(g, { nodeCls, hl, dl, nodesClickable: S.length > 1 });
      $('.dtbl', el).innerHTML = U().dijkstraTable({ rows }, nodes, rows.length - 1, false);
      $$('[data-n]', el).forEach((n) => { n.onclick = () => pick(n.dataset.n); n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.dataset.n); } }; });
    };
    const msg = (h, c = 'hint') => { const m = $('.dmsg', el); m.className = 'dmsg ' + c; m.innerHTML = h; };
    const pick = (v) => {
      if (S.length <= 1) return;
      if (!S.includes(v)) { msg(`${v} már nincs S-ben (korábban kivettük).`, 'badtxt'); return; }
      const min = Math.min(...S.map((n) => d[n]));
      if (d[v] > min) { mistakes++; const best = S.filter((n) => d[n] === min); msg(`Nem: ${v} értéke ${d[v] === Infinity ? '∞' : d[v]}, de S-ben van kisebb (${best.map((n) => `${n}: ${min}`).join(', ')}).`, 'badtxt'); paint(v); return; }
      S = S.filter((n) => n !== v); it++;
      const changed = [], notes = [];
      g.edges.forEach(([a, b, w]) => {
        const u = a === v ? b : b === v ? a : null; if (!u || !S.includes(u)) return;
        if (d[v] + w < d[u]) { notes.push(`${u}: ${d[v]}+${w} = ${d[v] + w} < ${d[u] === Infinity ? '∞' : d[u]} → <b>${d[v] + w}${v}</b>`); d[u] = d[v] + w; par[u] = v; changed.push(u); }
        else notes.push(`${u}: ${d[v]}+${w} = ${d[v] + w} ≥ ${d[u]} → marad`);
      });
      rows.push(snap(v, changed));
      if (S.length <= 1) {
        msg(`Jó! ${it}. iteráció: ${v} kivéve. ${notes.length ? 'Közelítés: ' + notes.join('; ') + '.' : 'Nincs S-beli szomszédja.'}<br><b>Kész</b> (|S| = 1).${mistakes ? ` Téves kattintás: ${mistakes}.` : ' Hibátlan!'} Fenyő: ${nodes.filter((n) => par[n]).map((n) => `(${par[n]}, ${n})`).join(', ')}.`, 'good');
        paint(); done(mistakes === 0); return;
      }
      msg(`Jó! ${it}. iteráció: <b>${v}</b> kivéve (d = ${d[v]}). Közelítés: ${notes.length ? notes.join('; ') : 'nincs S-beli szomszéd'}.<br>Melyik a következő?`, 'good');
      paint();
    };
    paint();
  }

  /* --- Kruskal / Prim: kattintás az éleken --- */
  function mstClick(el, g, kind, s, done) {
    const nodes = Object.keys(g.pos); const chosen = new Set(); let mistakes = 0;
    const comp = {}; nodes.forEach((n) => (comp[n] = n)); const find = (x) => (comp[x] === x ? x : (comp[x] = find(comp[x])));
    const inT = new Set([s]);
    el.innerHTML = `<p class="mmsg hint">${kind === 'prim' ? `A fa most csak ${art(s)} pontból áll. Kattints a következő élre!` : 'Kattints a legkisebb súlyú, kört nem záró élre!'}</p><div class="gbox clickable"></div><p class="mono mlog"></p>`;
    const paint = (bad) => {
      const nodeCls = {}; if (kind === 'prim') inT.forEach((n) => (nodeCls[n] = 'done'));
      $('.gbox', el).innerHTML = U().drawGraph(g, { tree: chosen, hit: chosen.size < nodes.length - 1, nodeCls, bad: bad != null ? new Set([bad]) : null });
      $$('.hit', el).forEach((h) => (h.onclick = () => clickE(+h.dataset.e)));
      $('.mlog', el).textContent = [...chosen].map((i) => `(${g.edges[i][0]},${g.edges[i][1]})`).join(', ');
    };
    const msg = (h, c = 'hint') => { const m = $('.mmsg', el); m.className = 'mmsg ' + c; m.innerHTML = h; };
    const clickE = (i) => {
      if (chosen.has(i)) return;
      const [u, v, w] = g.edges[i];
      if (kind === 'kruskal') {
        if (find(u) === find(v)) { mistakes++; msg(`(${u},${v}) kört zárna — ezt az élt az algoritmus kihagyja.`, 'badtxt'); paint(i); return; }
        const min = Math.min(...g.edges.filter((e, j) => !chosen.has(j) && find(e[0]) !== find(e[1])).map((e) => e[2]));
        if (w > min) { mistakes++; msg(`(${u},${v}) súlya ${w}, de van kisebb (${min}) súlyú, kört nem záró él.`, 'badtxt'); paint(i); return; }
        comp[find(u)] = find(v);
      } else {
        if (inT.has(u) === inT.has(v)) { mistakes++; msg(`(${u},${v}) nem a fából kilépő él (${inT.has(u) ? 'mindkét vége már a fában van' : 'egyik vége sincs a fában'}).`, 'badtxt'); paint(i); return; }
        const min = Math.min(...g.edges.filter((e) => inT.has(e[0]) !== inT.has(e[1])).map((e) => e[2]));
        if (w > min) { mistakes++; msg(`(${u},${v}) súlya ${w}, de van kisebb (${min}) súlyú kilépő él.`, 'badtxt'); paint(i); return; }
        inT.add(u); inT.add(v);
      }
      chosen.add(i);
      if (chosen.size === nodes.length - 1) {
        const tot = [...chosen].reduce((a, j) => a + g.edges[j][2], 0);
        msg(`Kész a minimális súlyú feszítőfa, összsúlya <b>${tot}</b>.${mistakes ? ` Téves kattintás: ${mistakes}.` : ' Hibátlan!'}`, 'good'); paint(); done(mistakes === 0); return;
      }
      msg(`Jó: (${u},${v}) [${w}]. Következő?`, 'good'); paint();
    };
    paint();
  }

  /* ===================== Lépésenkénti algoritmus-lejátszó (leckékhez) ===================== */
  function algoStepper(el, kind, key, start) {
    const g = G[key], nodes = Object.keys(g.pos).sort();
    let frames = [];
    if (kind === 'dijkstra') {
      const r = A.dijkstra(nodes, g.edges, start, false);
      frames = r.rows.map((row, k) => {
        const n = A.dijkstraNarration(r, nodes, g.edges, k);
        const txt = k === 0 ? `Kezdetben d(${start}) = 0, a többi ∞; S = {${nodes.join(', ')}}.` :
          `${k}. iteráció: S-ben a legkisebb érték: <b>${n.v}</b> (${n.dv}). Kivesszük, és a szomszédain közelítünk: ${n.lines.length ? n.lines.map((x) => x.better ? `${x.u}: ${n.dv}+${x.w} = ${x.cand} < ${x.old === Infinity ? '∞' : x.old} → <b>${x.cand}${n.v}</b>` : `${x.u}: ${n.dv}+${x.w} = ${x.cand} ≥ ${x.old} → marad`).join('; ') : 'nincs S-beli szomszéd'}.`;
        return { txt, draw: () => { const nodeCls = {}; nodes.filter((x) => !row.S.includes(x)).forEach((x) => (nodeCls[x] = 'done')); if (row.v) nodeCls[row.v] = 'cur'; const hl = new Set(); const dl = {}; row.cells.forEach((c) => { dl[c.n] = c.d === Infinity ? '∞' : c.d + (c.par || ''); if (c.par) hl.add(U().edgeIndex(g, c.par, c.n, true)); }); return U().drawGraph(g, { nodeCls, hl, dl }) + `<div class="tbl-wrap">${U().dijkstraTable(r, nodes, k, false)}</div>`; } };
      });
    } else if (kind === 'kruskal') {
      const sorted = g.edges.map((e, i) => ({ e, i })).sort((a, b) => a.e[2] - b.e[2] || (a.e[0] + a.e[1] < b.e[0] + b.e[1] ? -1 : 1));
      const comp = {}; nodes.forEach((n) => (comp[n] = n)); const find = (x) => (comp[x] === x ? x : (comp[x] = find(comp[x])));
      const taken = []; frames.push({ txt: 'Kiindulás: az összes pont, él nélkül. Az éleket súly szerint növekvő sorrendben nézzük.', draw: () => U().drawGraph(g, {}) });
      for (const { e, i } of sorted) {
        if (taken.length === nodes.length - 1) break;
        const ok = find(e[0]) !== find(e[1]);
        if (ok) { comp[find(e[0])] = find(e[1]); taken.push(i); }
        const tk = new Set(taken);
        frames.push({ txt: ok ? `A következő legkisebb él: (${e[0]},${e[1]}) [${e[2]}] — nem zár kört, <b>hozzávesszük</b> (${taken.length}. él).` : `(${e[0]},${e[1]}) [${e[2]}] — kört zárna, <b>kihagyjuk</b>.`, draw: () => U().drawGraph(g, { tree: tk, hl: ok ? new Set([i]) : null, bad: ok ? null : new Set([i]) }) });
      }
      frames.push({ txt: `Kész: ${nodes.length - 1} él, összsúly ${taken.reduce((a, i) => a + g.edges[i][2], 0)}.`, draw: () => U().drawGraph(g, { tree: new Set(taken) }) });
    } else {
      const pr = A.prim(nodes, g.edges, start), inT = [start], taken = [];
      frames.push({ txt: `Kiindulás: a fa csak ${art(start)} pontból áll.`, draw: () => U().drawGraph(g, { nodeCls: { [start]: 'done' } }) });
      pr.steps.forEach((st, k) => {
        const cross = g.edges.filter((e) => inT.includes(e[0]) !== inT.includes(e[1])).map((e) => `(${e[0]},${e[1]}) ${e[2]}`);
        const i = U().edgeIndex(g, st.from, st.to, true); taken.push(i); inT.push(st.to);
        const tk = new Set(taken), nodesIn = inT.slice();
        frames.push({ txt: `${k + 1}. lépés: a fából kilépő élek: ${cross.join(', ')}. A legkisebb: <b>(${st.from},${st.to}) [${st.w}]</b> → hozzávesszük az élt és ${art(st.to)} pontot.`, draw: () => U().drawGraph(g, { tree: tk, hl: new Set([i]), nodeCls: Object.fromEntries(nodesIn.map((n) => [n, 'done'])) }) });
      });
    }
    let k = 0, timer = null;
    el.innerHTML = `<div class="stepper"><div class="player"><button class="btn" data-sp="-1" aria-label="Előző lépés"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><span class="pos mono"></span><button class="btn" data-sp="1" aria-label="Következő lépés"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button><button class="btn ghost" data-sp="play">Lejátszás</button><button class="btn ghost" data-sp="try">Most te jössz</button></div><p class="narr" aria-live="polite"></p><div class="gbox sview"></div></div><div class="tryzone"></div>`;
    const paint = () => { $('.pos', el).textContent = `${k}/${frames.length - 1}`; $('.narr', el).innerHTML = frames[k].txt; $('.sview', el).innerHTML = frames[k].draw(); };
    $$('[data-sp]', el).forEach((b) => (b.onclick = () => {
      const a = b.dataset.sp;
      if (a === 'play') { if (timer) { clearInterval(timer); timer = null; b.textContent = 'Lejátszás'; return; } b.textContent = 'Megállítás'; timer = setInterval(() => { if (!el.isConnected || k >= frames.length - 1) { clearInterval(timer); timer = null; b.textContent = 'Lejátszás'; return; } k++; paint(); }, 1800); return; }
      if (a === 'try') { const z = $('.tryzone', el); z.innerHTML = `<h4>Tippelj: ${kind === 'dijkstra' ? 'kattints a következő kivett pontra' : 'kattints az élekre a hozzávétel sorrendjében'}</h4><div></div>`; mountInteractive(z.lastChild, { kind, g, s: start }, () => {}); z.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      k = Math.max(0, Math.min(frames.length - 1, k + +a)); paint();
    }));
    paint();
  }

  function euclidStepper(el, a0, b0) {
    el.innerHTML = `<div class="fields"><label>a<input class="w-m" data-ea value="${a0}" inputmode="numeric"></label><label>b<input class="w-m" data-eb value="${b0}" inputmode="numeric"></label><button class="btn" data-es="-1" aria-label="Előző lépés"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><span class="pos mono"></span><button class="btn" data-es="1" aria-label="Következő lépés"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div><p class="narr"></p><div class="tbl-wrap etab"></div>`;
    let e, k = 0;
    const build = () => { try { e = A.extEuclid(parseInt($('[data-ea]', el).value, 10), parseInt($('[data-eb]', el).value, 10)); k = 1; paint(); } catch (err) { $('.narr', el).textContent = err.message; } };
    const paint = () => {
      const n = e.rows.length, total = 2 * n; k = Math.max(1, Math.min(total, k));
      const down = Math.min(k, n), up = Math.max(0, k - n);
      $('.pos', el).textContent = `${k}/${total}`;
      $('.etab', el).innerHTML = `<table class="t"><tr><th>a</th><th>b</th><th>⌊a/b⌋</th><th>lnko</th><th>x</th><th>y</th></tr>${e.rows.slice(0, down).map((r, i) => { const showXY = i >= n - up; return `<tr${(k <= n && i === down - 1) || (k > n && i === n - up) ? ' class="hl"' : ''}><td>${r.a}</td><td>${r.b}</td><td>${r.q == null ? '' : r.q}</td><td>${k >= n ? r.d : ''}</td><td>${showXY ? r.x : ''}</td><td>${showXY ? r.y : ''}</td></tr>`; }).join('')}</table>`;
      let t;
      if (k < n) { const r = e.rows[k - 1]; t = `(${r.a}, ${r.b}): ⌊${r.a}/${r.b}⌋ = ${r.q}, ${r.a} mod ${r.b} = ${e.rows[k].b} → a következő sor (${r.b}, ${e.rows[k].b}).`; }
      else if (k === n) t = `A második szám 0 lett, ezért lnko = <b>${e.d}</b>. Most felfelé számoljuk x-et és y-t.`;
      else if (up === 1) t = `Utolsó sor: ${e.d} = ${e.d}·1 + 0·0 → x = 1, y = 0.`;
      else { const i = n - up, r = e.rows[i], b = e.rows[i + 1]; t = `(${r.a}, ${r.b}) sor: x = alatta lévő y = <b>${r.x}</b>; y = alatta lévő x − ⌊a/b⌋·alatta lévő y = ${b.x} − ${r.q}·(${b.y}) = <b>${r.y}</b>.${i === 0 ? ` Kész: ${e.d} = ${r.a}·(${r.x}) + ${r.b}·(${r.y}).` : ''}`; }
      $('.narr', el).innerHTML = t;
    };
    $$('[data-es]', el).forEach((b) => (b.onclick = () => { k += +b.dataset.es; paint(); }));
    $$('input', el).forEach((i) => (i.onchange = build));
    build();
  }

  /* ===================== Leckék ===================== */
  const allLessons = () => D.topics.flatMap((t) => (L[t.id] || []).map((l) => ({ t: t.id, ...l })));
  function nextLesson() { return allLessons().find((l) => !isDone(l.t, l.id)); }
  function pageLessons() {
    const nl = nextLesson(), all = allLessons(), done = all.filter((l) => isDone(l.t, l.id)).length;
    return { html: `<h1 data-scramble>Leckék</h1><p class="lede">Rövid leckék a jegyzet gondolatmenetével: kidolgozott példa lépésenként, befejezendő példa, azonnali visszakérdezés, és generált gyakorlófeladat.</p>
      <div class="lprog"><div class="small muted">${done} / ${all.length} lecke kész</div><div class="progress"><i style="width:${(100 * done) / all.length}%"></i></div>${nl ? `<a class="btn primary" href="#/lecke/${nl.t}/${nl.id}">${done ? 'Folytatás' : 'Kezdés'}: ${esc(nl.title)}</a>` : '<p class="good">Minden lecke kész! Jöhet a vizsgaszimulátor.</p>'}</div>
      ${D.topics.map((t) => `<section class="lgroup" data-t="${t.id}"><h2><span class="gnum">${t.n}.</span> ${t.title}</h2><ol class="llist">${(L[t.id] || []).map((l) => `<li><a href="#/lecke/${t.id}/${l.id}" class="${isDone(t.id, l.id) ? 'done' : ''}"><span class="lt">${esc(l.title)}</span><span class="lm">${l.mins} perc${isDone(t.id, l.id) ? ' · kész' : ''}</span></a></li>`).join('')}</ol></section>`).join('')}` };
  }

  function checkBlock(b, i) {
    const inner = b.type === 'yesno' ? `<div class="seg"><button type="button" data-v="igen">igen</button><button type="button" data-v="nem">nem</button></div>`
      : b.type === 'choice' ? `<div class="seg wrap">${b.options.map((o) => `<button type="button" class="mono" data-v="${esc(o)}">${f(esc(o))}</button>`).join('')}</div>`
        : `<input type="text" ${b.type === 'int' || b.type === 'congx' ? 'inputmode="numeric"' : ''} autocomplete="off" spellcheck="false" placeholder="${b.type === 'expr' ? 'szám vagy kifejezés, pl. C(5,2)*C(85,3)' : 'egész szám'}"> <button class="btn primary" data-cgo>Ellenőrzés</button>`;
    return `<div class="check" data-blk="${i}"><div class="qmark" aria-hidden="true">?</div><div><p class="cq">${f(b.q)}</p>${b.graph ? `<div class="gbox">${U().drawGraph(b.graph)}</div>` : ''}<div class="cin">${inner}</div><div class="cfb" aria-live="polite"></div></div></div>`;
  }
  function judge(b, raw) {
    if (b.type === 'expr') return A.evalExpr(raw) === A.evalExpr(b.answer);
    if (b.type === 'int') return parseInt(String(raw).replace(/[\s\u202f]/g, '').replace('−', '-'), 10) === parseInt(b.answer, 10);
    if (b.type === 'congx') { const x = parseInt(String(raw).replace('−', '-'), 10); return Number.isFinite(x) && A.mod(b.a * x - b.b, b.m) === 0; }
    return raw === b.answer;
  }
  function blockHTML(b, i) {
    switch (b.t) {
      case 'p': return `<p class="lp">${f(b.html)}</p>`;
      case 'key': return `<div class="keybox">${f(b.html)}</div>`;
      case 'ex': return `<div class="ex" data-blk="${i}"><h3>${f(b.title)}</h3><ol class="exsteps">${b.steps.map((s, k) => `<li${k ? ' hidden' : ''}>${f(s)}</li>`).join('')}</ol>${b.steps.length > 1 ? `<button class="btn ghost" data-more>Következő lépés (1/${b.steps.length})</button> <button class="linkbtn" data-all>mind</button>` : ''}</div>`;
      case 'fade': return `<div class="ex fade" data-blk="${i}"><h3>${f(b.title)}</h3><ol class="exsteps">${b.steps.map((s, k) => `<li${k ? ' hidden' : ''}>${f(s)}</li>`).join('')}<li class="yours" hidden>${checkBlock({ ...b.ask }, i).replace('class="check"', 'class="check inline"')}</li></ol><button class="btn ghost" data-more>Következő lépés (1/${b.steps.length})</button></div>`;
      case 'check': return checkBlock(b, i);
      case 'calc': return `<div class="calc" data-blk="${i}"><div class="calchead">A megoldó szerint, a vizsgán elvárt formában</div><div class="calcbody"></div></div>`;
      case 'graph': return `<div class="gbox" data-blk="${i}"></div>`;
      case 'table': return `<div class="tbl-wrap"><table class="t"><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${b.rows.map((r) => `<tr>${r.map((c) => `<td class="l">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
      case 'widget': return `<div class="widget" data-blk="${i}"></div>`;
      case 'drill': return `<div class="drillwrap" data-blk="${i}"><div class="drillhead">Gyakorolj: ${esc(Gen.GEN[b.gen].title)} <span class="muted small">(új számokkal, ahányszor csak akarod)</span></div><div class="drillbody"></div></div>`;
      default: return '';
    }
  }
  function mountCheck(el, b) {
    const fb = $('.cfb', el);
    const go = (raw) => {
      let ok = false; try { ok = judge(b, raw); } catch (e) { fb.innerHTML = `<p class="badtxt">${esc(e.message)}</p>`; return; }
      el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok);
      fb.innerHTML = ok ? `<p class="good">Helyes. ${f(b.explain || '')}</p>` : `<p class="badtxt">Nem egészen.</p><button class="linkbtn" data-show>Megmutatom a megoldást</button>`;
      const sh = $('[data-show]', fb); if (sh) sh.onclick = () => { fb.innerHTML = `<p class="hint">${f(b.explain || b.answer)}</p>`; };
    };
    $$('.seg button', el).forEach((bt) => (bt.onclick = () => { $$('button', bt.parentNode).forEach((x) => x.setAttribute('aria-pressed', 'false')); bt.setAttribute('aria-pressed', 'true'); go(bt.dataset.v); }));
    const inp = $('input', el), btn = $('[data-cgo]', el);
    if (btn) { btn.onclick = () => go(inp.value.trim()); inp.onkeydown = (e) => { if (e.key === 'Enter') go(inp.value.trim()); }; }
  }
  function mountBlock(el, b) {
    if (b.t === 'ex' || b.t === 'fade') {
      const lis = $$('.exsteps > li', el), more = $('[data-more]', el), all = $('[data-all]', el);
      const n = b.steps.length; let k = 1;
      const show = () => { lis.forEach((li, j) => (li.hidden = j >= k && !(b.t === 'fade' && li.classList.contains('yours') && k >= n))); if (more) { more.textContent = `Következő lépés (${Math.min(k + 1, n)}/${n})`; more.hidden = k >= n; } if (all) all.hidden = k >= n; };
      if (more) more.onclick = () => { k++; show(); };
      if (all) all.onclick = () => { k = n; show(); };
      if (b.t === 'fade') mountCheck($('.check', el), b.ask);
      show();
    }
    if (b.t === 'check') mountCheck(el, b);
    if (b.t === 'graph') { const o = {}; if (b.flows) o.flows = b.flows; if (b.X) { o.nodeCls = Object.fromEntries(b.X.map((n) => [n, 'inX'])); o.cut = new Set(G[b.key].edges.map((e, j) => (b.X.includes(e[0]) && !b.X.includes(e[1]) ? j : -1)).filter((j) => j >= 0)); } el.innerHTML = U().drawGraph(b.key, o); }
    if (b.t === 'calc') {
      const body = $('.calcbody', el), u = U();
      const html = { euk: () => { const e = A.extEuclid(b.a, b.b); return u.euclidTable(e) + `<p>lnko = ${e.d} = ${b.a}·(${e.x}) + ${b.b}·(${e.y})</p>`; }, cong: () => u.congText(b.a, b.b, b.m, b.shift || 0), pow: () => u.powText(b.a, b.e, b.m), rsa: () => u.rsaText(b.p, b.q, b.e, b.msg, b.op || 'e'), ff: () => u.ffText(G[b.key], b.first), prufDec: () => u.pruferDecText(b.code), prufEnc: () => u.pruferEncText(b.n, b.edges), ent: () => u.entText(b.prem, b.concl), dnf: () => u.dnfText(b.f) }[b.kind];
      body.innerHTML = f(html());
    }
    if (b.t === 'widget') {
      if (b.w === 'euclid') euclidStepper(el, b.a, b.b);
      if (b.w === 'ff') { el.innerHTML = '<div></div>'; ffBuilder(el.firstChild, G[b.key], () => {}); }
      if (b.w === 'algo') algoStepper(el, b.kind, b.key, b.start);
      if (b.w === 'tt') {
        el.innerHTML = `<div class="fields"><label class="grow">Formula(k), pontosvesszővel<input value="${esc(b.f)}" spellcheck="false"></label></div><div class="tto"></div>`;
        const run = () => { try { $('.tto', el).innerHTML = U().ttMini($('input', el).value.split(';').map((x) => x.trim()).filter(Boolean)); } catch (e) { $('.tto', el).innerHTML = `<p class="badtxt">${esc(e.message)}</p>`; } };
        $('input', el).oninput = run; run();
      }
    }
    if (b.t === 'drill') {
      const body = $('.drillbody', el);
      const fresh = () => renderProblem(body, Gen.make(b.gen), { next: fresh });
      fresh();
    }
  }
  function pageLesson(r) {
    const tid = r[1], list = L[tid] || [], idx = Math.max(0, list.findIndex((l) => l.id === r[2])), les = list[idx], t = topic(tid);
    if (!les) return pageLessons();
    const flat = allLessons(), gi = flat.findIndex((l) => l.t === tid && l.id === les.id), next = flat[gi + 1], prev = flat[gi - 1];
    upd((o) => { o.last = tid + '/' + les.id; });
    const html = `<div class="lesson">
      <aside class="lside" data-t="${tid}"><a class="ltopic" href="#/tema/${tid}"><span class="gnum">${t.n}.</span>${t.title}</a><ol>${list.map((l) => `<li><a href="#/lecke/${tid}/${l.id}"${l.id === les.id ? ' aria-current="page"' : ''} class="${isDone(tid, l.id) ? 'done' : ''}">${esc(l.title)}</a></li>`).join('')}</ol></aside>
      <article class="lmain" data-t="${tid}"><p class="muted small">${t.n}. ${t.title} · ${idx + 1}/${list.length}. lecke · kb. ${les.mins} perc</p><h1 data-scramble>${esc(les.title)}</h1>
      ${les.blocks.map(blockHTML).join('')}
      <div class="lend"><button class="btn primary" data-ldone>${isDone(tid, les.id) ? 'Kész' : 'Megértettem, kész'}</button>${prev ? `<a class="btn ghost" href="#/lecke/${prev.t}/${prev.id}">Előző</a>` : ''}${next ? `<a class="btn" href="#/lecke/${next.t}/${next.id}">Következő: ${esc(next.title)}</a>` : `<a class="btn" href="#/szimulacio">Vizsgaszimulátor</a>`}</div>
      </article></div>`;
    return { html, after: () => {
      les.blocks.forEach((b, i) => { const el = $(`[data-blk="${i}"]`); if (el) mountBlock(el, b); });
      $('[data-ldone]').onclick = (e) => { lessonDone(tid, les.id); const b = e.currentTarget; b.innerHTML = '<svg class="ic draw" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4 13l5 5L20 6"/></svg>Kész'; b.disabled = true; };
    } };
  }

  /* ===================== Edzőterem ===================== */
  function drillStats(id) { const r = (load().dr || {})[id]; return r ? { a: r[0], c: r[1] } : { a: 0, c: 0 }; }
  function pageDrills(r) {
    if (r[1]) return pageDrill(r[1]);
    return { html: `<h1 data-scramble>Edzőterem</h1><p class="lede">Végtelen sok új feladat a vizsga típusaiból, azonnali ellenőrzéssel, tippekkel és hivatalos formátumú megoldással.</p>
      <a class="mixed spot" href="#/edzes/vegyes"><span class="mx-t">Vegyes gyakorlás</span><span class="mx-s">Minden feladat más típusú — mint a vizsgán, ahol neked kell felismerni, melyik módszer kell. Ez tartósabb tudást ad, mint ugyanazt a típust egymás után gyakorolni.</span></a>
      ${D.topics.map((t) => `<section class="lgroup" data-t="${t.id}"><h2><span class="gnum">${t.n}.</span> ${t.title}</h2><div class="dgrid">${Object.values(Gen.GEN).filter((g) => g.topic === t.id).map((g) => { const s = drillStats(g.id); return `<a class="dcard spot" href="#/edzes/${g.id}"><span class="dt">${esc(g.title)}</span><span class="ds">${s.a ? `${s.c}/${s.a} helyes` : 'még nem próbáltad'}</span>${s.a ? `<span class="dbar"><i style="width:${(100 * s.c) / s.a}%"></i></span>` : ''}</a>`; }).join('')}</div></section>`).join('')}` };
  }
  let lastMixedTopic = null;
  function pageDrill(id) {
    const mixed = id === 'vegyes';
    if (!mixed && !Gen.GEN[id]) return pageDrills([]);
    const pickId = () => {
      if (!mixed) return id;
      const ids = Object.keys(Gen.GEN).filter((k) => Gen.GEN[k].topic !== lastMixedTopic);
      const k = ids[Math.floor(Math.random() * ids.length)]; lastMixedTopic = Gen.GEN[k].topic; return k;
    };
    let n = 0, ok = 0;
    return { html: `<p class="muted small"><a href="#/edzes">Edzőterem</a> ›</p><h1 data-scramble>${mixed ? 'Vegyes gyakorlás' : esc(Gen.GEN[id].title)}</h1><p class="sessionbar mono"></p><div id="drillHost"></div>`, after: () => {
      const bar = () => ($('.sessionbar').textContent = `Ebben a körben: ${ok}/${n} helyes`);
      const fresh = () => { const host = $('#drillHost'); if (!host) return; let counted = false; renderProblem(host, Gen.make(pickId()), { next: () => { fresh(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, onResult: (res) => { if (!counted) { counted = true; n++; if (res) ok++; bar(); } } }); };
      bar(); fresh();
    } };
  }

  /* ===================== Kártyák (Leitner) ===================== */
  const INTERVAL = [0, 1, 2, 4, 8, 16]; // nap, dobozonként
  const DAY = 864e5;
  function allCards() {
    return [
      ...D.practice.map((p, i) => ({ id: 'p' + i, deck: 'feladat', topic: p.t, front: p.q, back: p.a, note: p.note, graph: p.graph })),
      ...window.GLOSSARY.map((g, i) => ({ id: 'g' + i, deck: 'fogalom', topic: g[0], front: g[1], back: g[2] })),
    ];
  }
  const lt = () => load().lt || {};
  function dueCards(deck) { const s = lt(), now = Date.now(); return allCards().filter((c) => (deck === 'mind' || c.deck === deck) && (!s[c.id] || s[c.id][1] <= now)); }
  function nextDueText() {
    const s = lt(), now = Date.now(), ds = Object.values(s).map((x) => x[1]).filter((d) => d > now);
    if (!ds.length) return 'Válts paklit fent, vagy böngészd az összes feladatot.';
    const m = Math.min(...ds), h = (m - now) / 36e5;
    return 'A következő ' + (h < 1 ? Math.max(1, Math.round(h * 60)) + ' perc múlva' : h < 24 ? Math.round(h) + ' óra múlva' : Math.round(h / 24) + ' nap múlva') + ' jön.';
  }
  function dueCount() { const s = lt(), now = Date.now(); return allCards().filter((c) => s[c.id] && s[c.id][1] <= now).length; }
  function rate(id, good) { upd((o) => { o.lt = o.lt || {}; const cur = o.lt[id] || [0, 0]; const box = good ? Math.min(5, cur[0] + 1) : 1; o.lt[id] = [box, Date.now() + (good ? INTERVAL[box] * DAY : 10 * 60 * 1000)]; tick(o); }); }
  function pageCards(r) {
    const deck = ['feladat', 'fogalom', 'mind'].includes(r[1]) ? r[1] : 'mind';
    const s = lt(), cards = allCards().filter((c) => deck === 'mind' || c.deck === deck);
    const boxes = [0, 0, 0, 0, 0, 0]; cards.forEach((c) => boxes[s[c.id] ? s[c.id][0] : 0]++);
    const due = dueCards(deck);
    return { html: `<h1 data-scramble>Kártyák</h1><p class="lede">Leitner-dobozok: amit tudsz, egyre ritkábban jön elő (1, 2, 4, 8, 16 nap múlva), amit nem, az visszakerül az elsőbe. Húzd jobbra, ha tudtad, balra, ha nem.</p>
      <div class="chips">${[['mind', 'Mind'], ['feladat', 'Vizsgafeladatok'], ['fogalom', 'Fogalmak']].map(([k, l]) => `<a class="chip" href="#/kartyak/${k}" aria-pressed="${k === deck}">${l}</a>`).join('')}</div>
      <div class="boxes" aria-label="Kártyák dobozonként">${boxes.map((n, i) => `<div class="box"><span class="bn">${i === 0 ? 'új' : i + '.'}</span><span class="bbar"><i style="height:${cards.length ? Math.max(4, (100 * n) / cards.length) : 0}%"></i></span><span class="bc mono">${n}</span></div>`).join('')}</div>
      <div class="cardstart"><p><b>${due.length}</b> kártya esedékes most${due.length > 20 ? ' (egy körben legfeljebb 20)' : ''}.</p>${due.length ? '<button class="btn primary" data-start>Ismétlés indítása</button>' : `<p>Most nincs esedékes kártya. ${nextDueText()}</p>`} <a class="btn ghost" href="#/gyakorlas">Összes feladat böngészése</a></div>
      <div id="session"></div>`, after: () => { const b = $('[data-start]'); if (b) b.onclick = () => runSession(deck); } };
  }
  let sessionKeys = null;
  function runSession(deck) {
    const s = lt();
    const due = dueCards(deck).sort((a, b) => (s[a.id] ? s[a.id][0] : 0) - (s[b.id] ? s[b.id][0] : 0));
    const fresh = due.filter((c) => !s[c.id]), old = due.filter((c) => s[c.id]);
    let queue = [...old, ...fresh.sort(() => Math.random() - 0.5).slice(0, Math.max(0, 20 - old.length))].slice(0, 20);
    let i = 0, good = 0, again = new Set();
    const host = $('#session'); $('.cardstart').hidden = true;
    const draw = () => {
      if (i >= queue.length) { host.innerHTML = `<div class="sessend"><h2>Kör vége</h2><p>Elsőre tudtad: <b>${good} / ${queue.length - again.size}</b> kártya.${again.size ? ` Újra előkerült: ${again.size} kártya.` : ''}</p><a class="btn primary" href="#/kartyak/${deck}">Vissza a dobozokhoz</a></div>`; window.UI.rerender && renderNavBadge(); return; }
      const c = queue[i], t = topic(c.topic);
      host.innerHTML = `<div class="swipe-wrap" data-t="${c.topic}"><div class="spos mono">${i + 1} / ${queue.length}</div>
        <div class="swipe" tabindex="0" role="button" aria-label="Kártya, koppints a megfordításhoz"><div class="sw-in"><div class="sw-face sw-front"><span class="sw-tag">${t.n}. ${t.title} · ${c.deck === 'fogalom' ? 'fogalom' : 'feladat'}</span><div class="sw-text">${f(c.front)}</div>${c.graph ? `<div class="gbox">${U().drawGraph(c.graph)}</div>` : ''}<span class="hint sw-tap">Koppints a válaszért</span></div><div class="sw-face sw-back"><span class="sw-tag">Válasz</span><div class="sw-text">${f(c.back)}</div>${c.note ? `<div class="note">${f(c.note)}</div>` : ''}</div></div><span class="sw-stamp yes">TUDTAM</span><span class="sw-stamp no">MÉG NEM</span></div>
        <div class="sw-btns"><button class="btn" data-r="0">Még nem</button><button class="btn primary" data-r="1">Tudtam</button></div><p class="hint sw-keys">Billentyűk: szóköz = fordítás, ← = még nem, → = tudtam</p></div>`;
      const card = $('.swipe', host);
      let decided = false; // gyors dupla koppintás / billentyűismétlés ne léptessen kétszer
      const decide = (ok) => {
        if (decided) return; decided = true;
        rate(c.id, ok); if (ok && !again.has(c.id)) good++; else if (!ok && !again.has(c.id)) { again.add(c.id); queue.push(c); }
        card.style.transition = 'transform .35s ease, opacity .35s'; card.style.transform = `translateX(${ok ? 140 : -140}%) rotate(${ok ? 18 : -18}deg)`; card.style.opacity = '0';
        setTimeout(() => { i++; draw(); }, 280);
      };
      $$('[data-r]', host).forEach((b) => (b.onclick = () => decide(b.dataset.r === '1')));
      // húzás (pointer events)
      let x0 = null, dx = 0, moved = false;
      card.onpointerdown = (e) => { x0 = e.clientX; dx = 0; moved = false; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; };
      card.onpointermove = (e) => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.classList.toggle('to-yes', dx > 60); card.classList.toggle('to-no', dx < -60); };
      const end = () => { if (x0 === null) return; x0 = null; card.style.transition = 'transform .25s ease'; if (dx > 110) decide(true); else if (dx < -110) decide(false); else { card.style.transform = ''; card.classList.remove('to-yes', 'to-no'); if (!moved) card.classList.toggle('flipped'); } };
      card.onpointerup = end; card.onpointercancel = end; card.onlostpointercapture = end;
      card.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); card.classList.toggle('flipped'); } };
      card.focus({ preventScroll: true });
    };
    const kh = (e) => { if (!$('#session') || !$('.swipe')) { removeEventListener('keydown', kh); return; } if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') $('[data-r="1"]').click(); if (e.key === 'ArrowLeft') $('[data-r="0"]').click(); };
    if (sessionKeys) removeEventListener('keydown', sessionKeys);
    sessionKeys = kh; addEventListener('keydown', kh);
    draw();
  }
  function renderNavBadge() { /* a menü legközelebbi kirajzolásakor frissül */ }

  /* ===================== Vizsgaszimulátor ===================== */
  let sim = null;
  function pageSim() {
    const hist = load().ex || [];
    if (sim && !sim.done) return { html: simHTML(), after: mountSim };
    return { html: `<h1 data-scramble>Vizsgaszimulátor</h1><p class="lede">Egy teljes, a mintavizsgákkal azonos felépítésű dolgozat új számokkal: 6 feladat, 51 pont, automatikus javítással. Papíron dolgozz, ide csak a végeredményeket írd be.</p>
      <div class="simset card"><div class="fields"><label>Időkeret<select id="simT"><option value="90">90 perc</option><option value="60">60 perc</option><option value="120">120 perc</option><option value="0">nincs időkorlát</option></select></label><button class="btn primary" data-sstart>Dolgozat indítása</button></div>
      <p class="hint">Feladatok: kombinatorika (8 p) · számelmélet/RSA (9 p) · hálózati folyam (9 p) · gráfok, Prüfer (6 p) · logika (9 p) · gráfalgoritmusok (10 p). A pontot a részfeladatok között egyenlően osztjuk el.</p></div>
      ${hist.length ? `<h2>Eddigi eredményeid</h2><div class="tbl-wrap"><table class="t"><tr><th>dátum</th><th>pont</th><th>%</th></tr>${hist.slice(-10).reverse().map((h) => `<tr><td>${new Date(h[0]).toLocaleString('hu-HU')}</td><td>${h[1]} / ${h[2]}</td><td>${Math.round((100 * h[1]) / h[2])}%</td></tr>`).join('')}</table></div>` : ''}`,
      after: () => { $('[data-sstart]').onclick = () => { sim = { seed: Math.floor(Math.random() * 1e9), start: Date.now(), mins: +$('#simT').value, done: false }; sim.exam = Gen.exam(sim.seed); window.UI.rerender(); }; } };
  }
  function simHTML() {
    return `<div class="simbar"><span class="mono" id="simClock"></span><span class="muted small">Dolgozat #${sim.seed}</span><button class="btn primary" data-ssubmit>Beadás</button></div>
      <article class="paper"><h1>Diszkrét matematika vizsga (gyakorló)</h1>${sim.exam.map((t, k) => `<section class="task" data-t="${t.topic}"><div><span class="tn">${k + 1}.</span><span class="tp">${t.pts} pont · ${topic(t.topic).title}</span></div>${t.items.map((_, j) => `<div class="simitem" id="si${k}_${j}"></div>`).join('')}<div class="tscore"></div></section>`).join('')}
      <div class="simfoot"><button class="btn primary" data-ssubmit>Beadás</button></div><div id="simres"></div></article>`;
  }
  let clock = null;
  function mountSim() {
    const ctrls = sim.exam.map((t, k) => t.items.map((p, j) => renderProblem($(`#si${k}_${j}`), p, { exam: true })));
    // a beírt válaszok megmaradnak, ha közben elnavigálsz (sim.ans: hostId → mezőértékek + lenyomott gombok)
    sim.ans = sim.ans || {};
    const snap = (host) => { sim.ans[host.id] = { v: $$('input', host).map((i) => i.value), p: $$('button[aria-pressed]', host).map((b) => b.getAttribute('aria-pressed')) }; };
    $$('.simitem').forEach((host) => {
      const a = sim.ans[host.id];
      if (a) { $$('input', host).forEach((i, n) => { if (a.v[n] != null) i.value = a.v[n]; }); $$('button[aria-pressed]', host).forEach((b, n) => { if (a.p[n] != null) b.setAttribute('aria-pressed', a.p[n]); }); }
      host.addEventListener('input', () => snap(host)); host.addEventListener('click', () => setTimeout(() => snap(host), 0));
    });
    clearInterval(clock);
    const tickC = () => {
      const el = $('#simClock'); if (!el) { clearInterval(clock); return; }
      if (!sim.mins) { el.textContent = 'Eltelt: ' + mmss(Date.now() - sim.start); return; }
      const left = sim.start + sim.mins * 60000 - Date.now();
      el.textContent = 'Hátralévő idő: ' + mmss(Math.max(0, left)); el.classList.toggle('late', left < 5 * 60000);
      if (left <= 0) { clearInterval(clock); submit(); }
    };
    clock = setInterval(tickC, 1000); tickC();
    const submit = () => {
      if (sim.done) return; sim.done = true; clearInterval(clock);
      let total = 0, max = 0;
      sim.exam.forEach((t, k) => {
        const res = t.items.map((p, j) => { const r = ctrls[k][j].grade(); ctrls[k][j].mark(r); return r; });
        const flat = res.flat(), got = flat.filter((r) => r.ok).length;
        const pts = Math.round((t.pts * got) / flat.length * 2) / 2; total += pts; max += t.pts;
        $$('.task')[k].querySelector('.tscore').innerHTML = `<p class="tsc"><b>${pts} / ${t.pts} pont</b></p>`;
        t.items.forEach((p, j) => { const host = $(`#si${k}_${j}`); const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Megoldás'; b.onclick = () => ctrls[k][j].reveal(); host.querySelector('.prob').appendChild(b); });
      });
      upd((o) => { o.ex = o.ex || []; o.ex.push([Date.now(), total, max]); tick(o); });
      $$('[data-ssubmit]').forEach((b) => (b.hidden = true));
      $('#simres').innerHTML = `<div class="simresult"><h2>Eredmény: ${total} / ${max} pont (${Math.round((100 * total) / max)}%)</h2><p class="muted">A ✗-gal jelölt részeknél nyisd meg a megoldást. A valódi vizsgán a leírt lépésekért is jár pont — ezt itt nem tudjuk mérni.</p><button class="btn primary" data-snew>Új dolgozat</button></div>`;
      $('[data-snew]').onclick = () => { sim = null; window.UI.rerender(); };
      $('#simres').scrollIntoView({ behavior: 'smooth' });
     
    };
    $$('[data-ssubmit]').forEach((b) => (b.onclick = () => { if (confirm('Biztosan beadod a dolgozatot?')) submit(); }));
  }
  const mmss = (ms) => { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

  /* ===================== Haladás ===================== */
  function topicScore(tid) {
    const o = load(), les = L[tid] || [], ld = les.filter((l) => isDone(tid, l.id)).length;
    let a = 0, c = 0; Object.values(Gen.GEN).filter((g) => g.topic === tid).forEach((g) => { const r = (o.dr || {})[g.id]; if (r) { a += r[0]; c += r[1]; } });
    const cards = allCards().filter((x) => x.topic === tid), s = o.lt || {}, strong = cards.filter((x) => s[x.id] && s[x.id][0] >= 3).length;
    const score = (les.length ? ld / les.length : 0) * 0.35 + (a ? c / a : 0) * Math.min(1, a / 8) * 0.45 + (cards.length ? strong / cards.length : 0) * 0.2;
    return { ld, lt: les.length, a, c, strong, cards: cards.length, score };
  }
  function pageProgress() {
    const sc = D.topics.map((t) => ({ t, ...topicScore(t.id) })), weak = sc.slice().sort((x, y) => x.score - y.score)[0];
    const nl = (L[weak.t.id] || []).find((l) => !isDone(weak.t.id, l.id));
    const hist = load().ex || [];
    return { html: `<h1 data-scramble>Haladás</h1><p class="lede">${streak() ? `${streak()} napos sorozat — a` : 'A'} pontszám a leckékből, az edzőtermi pontosságból és a megerősödött kártyákból áll össze.</p>
      <div class="recommend card"><h3>Mit gyakorolj most?</h3><p>A leggyengébb terület most: <b>${weak.t.n}. ${weak.t.title}</b>.</p><p>${nl ? `<a class="btn primary" href="#/lecke/${weak.t.id}/${nl.id}">Lecke: ${esc(nl.title)}</a> ` : ''}<a class="btn" href="#/edzes/${Object.values(Gen.GEN).find((g) => g.topic === weak.t.id).id}">Edzés ebből</a></p></div>
      <div class="ptable">${sc.map((x) => `<a class="prow spot" data-t="${x.t.id}" href="#/tema/${x.t.id}"><span class="pn">${x.t.n}.</span><span class="pt">${x.t.title}</span><span class="pbar"><i style="width:${Math.round(x.score * 100)}%"></i></span><span class="pd small muted">lecke ${x.ld}/${x.lt} · edzés ${x.c}/${x.a} · kártya ${x.strong}/${x.cards}</span></a>`).join('')}</div>
      <h2>Vizsgaszimulátor</h2>${hist.length ? `<div class="spark">${hist.slice(-12).map((h) => `<span title="${h[1]}/${h[2]}" style="height:${Math.max(6, (100 * h[1]) / h[2])}%"></span>`).join('')}</div><p class="muted small">Utolsó ${Math.min(12, hist.length)} dolgozat (%).</p>` : '<p class="muted">Még nem írtál próbadolgozatot. <a href="#/szimulacio">Indíts egyet!</a></p>'}
      <p class="footer"><button class="linkbtn" data-reset>Haladás törlése ezen az eszközön</button></p>`,
      after: () => { $('[data-reset]').onclick = () => { if (confirm('Minden haladás (leckék, edzés, kártyák, dolgozatok) törlődik ezen az eszközön. Biztos?')) { save({}); window.UI.rerender(); } }; } };
  }

  /* ===================== Puska, fogalomtár ===================== */
  function pagePuska() {
    return { html: `<div class="puska-head"><h1 data-scramble>Puska</h1><button class="btn" onclick="window.print()">Nyomtatás</button></div><p class="lede">Az összes képlet és eljárás egy lapon, nyomtatható. (A vizsgán nem használható — ismétléshez.)</p>
      <div class="puska">${window.PUSKA.map((p) => { const t = topic(p.topic); return `<section class="pk" data-t="${p.topic}"><h3><span class="gnum">${t.n}.</span> ${t.title}</h3><table>${p.rows.map(([a, b]) => `<tr><td>${f(esc(a))}</td><td class="mono">${f(esc(b))}</td></tr>`).join('')}</table></section>`; }).join('')}</div>` };
  }
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function pageGloss(r) {
    const tsel = r[1] || '';
    return { html: `<h1 data-scramble>Fogalomtár</h1><p class="lede">${window.GLOSSARY.length} fogalom a jegyzetekből. Írj be egy szót, vagy szűrj témára.</p>
      <div class="fields"><label class="grow">Keresés<input id="gq" type="search" placeholder="pl. vágás, Prüfer, implikáció" autocomplete="off"></label></div>
      <div class="chips"><a class="chip" href="#/fogalmak" aria-pressed="${!tsel}">Mind</a>${D.topics.map((t) => `<a class="chip" href="#/fogalmak/${t.id}" aria-pressed="${tsel === t.id}">${t.n}. ${t.title}</a>`).join('')}</div>
      <dl class="gloss" id="glist"></dl>`, after: () => {
      const draw = () => { const q = norm($('#gq').value.trim()); $('#glist').innerHTML = window.GLOSSARY.filter((g) => (!tsel || g[0] === tsel) && (!q || norm(g[1] + ' ' + g[2]).includes(q))).map((g) => `<div class="gi" data-t="${g[0]}"><dt>${f(esc(g[1]))} <span class="gt">${topic(g[0]).n}</span></dt><dd>${f(esc(g[2]))}</dd></div>`).join('') || '<p class="muted">Nincs találat.</p>'; };
      $('#gq').oninput = draw; draw();
    } };
  }

  /* ===================== Kezdőlap kiegészítés ===================== */
  // Kezdőlap: a vizsgalap soraiba a saját állapot (kék tinta), jobbra élő feladat és a folytatás.
  const PRE_ID = 'komb-lotto', PRE_SEED = 2026;
  // Számlálók: 0-ról felpörögnek (rAF, ease-out), csökkentett mozgásnál azonnal a végérték
  function countUp(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('[data-count]', root).forEach((el) => {
      const to = +el.dataset.count; if (!to) return; const t0 = performance.now(), D2 = 700;
      const step = (t) => { const k = Math.min(1, (t - t0) / D2), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    });
  }
  const HOME_GEN = ['komb-lotto', 'szam-pow', 'szam-kong', 'graf-fokszam', 'logika-ekv', 'folyam-vagas', 'komb-anagramma', 'graf-kn'];
  function fillStatuses() {
    $$('[data-st]').forEach((el) => {
      const s = topicScore(el.dataset.st), parts = [];
      if (s.ld) parts.push(`${s.ld}/${s.lt} lecke`);
      if (s.a) parts.push(`${s.c}/${s.a} helyes`);
      el.textContent = parts.length ? parts.join(' · ') : 'még nem kezdted';
      el.classList.toggle('none', !parts.length);
    });
  }
  function homeAfter() {
    const prob = $('#homeProb'); if (!prob) return;
    fillStatuses();
    const ids = HOME_GEN.filter((id) => Gen.GEN[id]);
    const fresh = (pre) => { const host = $('#homeProb'); if (host) renderProblem(host, pre ? Gen.make(PRE_ID, PRE_SEED) : Gen.make(ids[Math.floor(Math.random() * ids.length)]), { next: () => fresh(false), onResult: () => { try { localStorage.setItem('dm-pre', '1'); } catch (e) { /* */ } } }); };
    // Az első feladat az index.html-ben előre ki van renderelve (azonos seed) – így az LCP nem vár a JS-re.
    let preDone = false; try { preDone = !!localStorage.getItem('dm-pre'); } catch (e) { /* */ }
    fresh(!preDone && !!$('#homeProb [data-pre]'));
    const nl = nextLesson(), last = load().last, all = allLessons(), done = all.filter((l) => isDone(l.t, l.id)).length, due = dueCount();
    const lastL = (last && all.find((l) => l.t + '/' + l.id === last && !isDone(l.t, l.id))) || nl;
    const hist = load().ex || [], best = hist.length ? Math.max(...hist.map((h) => Math.round((100 * h[1]) / h[2]))) : null;
    $('#homeNext').innerHTML = `<h2>${done ? 'Folytasd' : 'Kezdd itt'}</h2>
      ${lastL ? `<a class="nx-main" href="#/lecke/${lastL.t}/${lastL.id}"><span class="nx-k">${topic(lastL.t).n}. ${topic(lastL.t).title} · lecke</span><span class="nx-t">${esc(lastL.title)}</span></a>` : '<p>Minden leckét elvégeztél. Írj egy próbadolgozatot a Vizsgaszimulátorban.</p>'}
      <dl class="nx-stats"><div><dt>Leckék</dt><dd><span data-count="${done}">${done}</span>/${all.length}</dd></div><div><dt>Esedékes kártya</dt><dd data-count="${due}">${due}</dd></div><div><dt>Legjobb dolgozat</dt><dd>${best != null ? `<span data-count="${best}">${best}</span>%` : '–'}</dd></div></dl>`;
    countUp($('#homeNext'));
    const tk = $('[data-tool="kartyak"]'); if (tk) tk.textContent = due ? `${due} esedékes` : 'nincs esedékes';
    const ts = $('[data-tool="szimulacio"]'); if (ts) ts.textContent = best != null ? `legjobb: ${best}%` : '';
  }

  /* ===================== Kereső (Ctrl+K) ===================== */
  function searchIndex() {
    const idx = [];
    D.topics.forEach((t) => idx.push({ t: `${t.n}. ${t.title}`, s: 'vizsgafeladat-típus', h: '#/tema/' + t.id }));
    allLessons().forEach((l) => idx.push({ t: l.title, s: 'lecke · ' + topic(l.t).title, h: `#/lecke/${l.t}/${l.id}` }));
    Object.values(Gen.GEN).forEach((g) => idx.push({ t: g.title, s: 'edzés · ' + topic(g.topic).title, h: '#/edzes/' + g.id }));
    window.GLOSSARY.forEach((g) => idx.push({ t: g[1], s: 'fogalom · ' + g[2], h: '#/fogalmak/' + g[0] }));
    [['Mintavizsga 1.', '#/minta/mv1'], ['Mintavizsga 2.', '#/minta/mv2'], ['Vizsgaszimulátor', '#/szimulacio'], ['Kártyák', '#/kartyak'], ['Puska', '#/puska'], ['Haladás', '#/haladas'], ['Megoldók', '#/megoldo'], ['Feladatgyűjtemény', '#/gyakorlas'], ['Fogalomtár', '#/fogalmak']].forEach(([t, h]) => idx.push({ t, s: 'oldal', h }));
    ['komb', 'szam', 'folyam', 'graf', 'logika', 'algo'].forEach((k) => idx.push({ t: { komb: 'Kombinatorika-számoló', szam: 'Kongruencia, RSA, moduláris hatványozás megoldó', folyam: 'Ford–Fulkerson megoldó', graf: 'Prüfer-kód megoldó', logika: 'Értéktábla, DNF, következtetés megoldó', algo: 'Prim, Kruskal, Dijkstra megoldó' }[k], s: 'megoldó', h: '#/megoldo/' + k }));
    return idx;
  }
  function openSearch() {
    let dlg = $('#palette');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'palette'; dlg.setAttribute('aria-label', 'Keresés');
      dlg.innerHTML = '<input type="search" placeholder="Keresés: lecke, fogalom, feladat… (Esc: bezár)" autocomplete="off" aria-label="Keresés"><ul role="listbox"></ul>';
      document.body.appendChild(dlg);
      const inp = $('input', dlg), ul = $('ul', dlg); const idx = searchIndex(); let sel = 0, res = [];
      const draw = () => {
        const q = norm(inp.value.trim());
        res = (q ? idx.filter((x) => norm(x.t + ' ' + x.s).includes(q)) : idx.slice(0, 12)).slice(0, 30);
        sel = Math.min(sel, Math.max(0, res.length - 1));
        ul.innerHTML = res.map((x, i) => `<li role="option" aria-selected="${i === sel}"><a href="${x.h}"><b>${f(esc(x.t))}</b><span>${esc(x.s.slice(0, 90))}</span></a></li>`).join('') || '<li class="muted">Nincs találat</li>';
      };
      inp.oninput = () => { sel = 0; draw(); };
      inp.onkeydown = (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(res.length - 1, sel + 1); draw(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
        if (e.key === 'Enter' && res[sel]) { location.hash = res[sel].h; dlg.close(); }
        if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
      };
      ul.onclick = (e) => { if (e.target.closest('a')) dlg.close(); };
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      // bezáráskor a fókusz ne maradjon a rejtett mezőben (Safari), különben a „/” nem nyitná újra
      dlg.addEventListener('close', () => { const ae = document.activeElement; if (ae && dlg.contains(ae)) ae.blur(); });
      draw();
    }
    $('input', dlg).value = ''; $('input', dlg).dispatchEvent(new Event('input'));
    dlg.showModal(); $('input', dlg).focus();
  }
  addEventListener('keydown', (e) => {
    const ae = document.activeElement, typing = /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && !ae.closest('dialog:not([open])');
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-search]')) { openSearch(); const sh = $('#sheet'); if (sh && sh.open) sh.close(); }
    if (e.target.closest('[data-theme-toggle]')) toggleTheme(e);
    if (e.target.closest('[data-menu]')) { const sh = $('#sheet'); if (sh) sh.showModal(); }
    if (e.target.closest('#sheet a')) $('#sheet').close();
    if (e.target.id === 'sheet') e.target.close();
  });
  // Témaváltás: kör alakú feltárás a gombtól (View Transitions — Kevin Powell, „Easy theme transitions”)
  function toggleTheme(ev) {
    const d = document.documentElement, cur = d.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { d.dataset.theme = cur; try { localStorage.setItem('dm-theme', cur); } catch (e) { /* */ } $$('meta[name="theme-color"]').forEach((m) => { m.content = cur === 'dark' ? '#111318' : '#EDEFF2'; }); };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce || !ev) { apply(); return; }
    d.style.setProperty('--tx', (ev.clientX || innerWidth / 2) + 'px'); d.style.setProperty('--ty', (ev.clientY || 40) + 'px');
    d.classList.add('theme-vt');
    const vt = document.startViewTransition(apply);
    vt.finished.finally(() => d.classList.remove('theme-vt')).catch(() => {});
    [vt.ready, vt.updateCallbackDone].forEach((x) => x && x.catch(() => {}));
  }

  window.EXT = {
    pages: { tanulas: pageLessons, lecke: pageLesson, edzes: pageDrills, kartyak: pageCards, szimulacio: pageSim, haladas: pageProgress, puska: pagePuska, fogalmak: pageGloss },
    homeAfter, fillStatuses, dueCount, renderProblem, topicScore,
  };
})();
