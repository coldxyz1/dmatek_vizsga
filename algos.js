/* Magyar ragok számok és pontbetűk után (hangrend, kötőhang): HU.s(x, 't'|'nal'|'nak'|'bol'|'ba'|'szor')
   pl. 3 → 3-at, 20 → 20-nál, A → A-ból, B → B-be, 5 → 5-szörösét. */
(function (root) {
  const W = { 1: 'egy', 2: 'kettő', 3: 'három', 4: 'négy', 5: 'öt', 6: 'hat', 7: 'hét', 8: 'nyolc', 9: 'kilenc' };
  const T = { 1: 'tíz', 2: 'húsz', 3: 'harminc', 4: 'negyven', 5: 'ötven', 6: 'hatvan', 7: 'hetven', 8: 'nyolcvan', 9: 'kilencven' };
  const ACC = { egy: 'et', kettő: 't', három: 'at', négy: 'et', öt: 'öt', hat: 'ot', hét: 'et', nyolc: 'at', kilenc: 'et', tíz: 'et', húsz: 'at', harminc: 'at', negyven: 'et', ötven: 'et', hatvan: 'at', hetven: 'et', nyolcvan: 'at', kilencven: 'et', száz: 'at', ezer: 'et', millió: 't', nulla: 't' };
  const BACK = new Set(['három', 'hat', 'nyolc', 'húsz', 'harminc', 'hatvan', 'nyolcvan', 'száz', 'millió', 'nulla']);
  function lastWord(x) {
    let n = String(x).replace(/[^0-9]/g, ''); if (!n) return null; n = n.replace(/^0+(?=\d)/, '');
    if (/^0+$/.test(n)) return 'nulla';
    const d = +n.slice(-1); if (d) return W[d];
    const t = n.length > 1 ? +n.slice(-2, -1) : 0; if (t) return T[t];
    const h = n.length > 2 ? +n.slice(-3, -2) : 0; if (h) return 'száz';
    return /0{6}$/.test(n) ? 'millió' : 'ezer';
  }
  function s(x, kind) {
    const str = String(x).trim(); let back, acc, rounded = false, word = '';
    if (/^-?\(?-?\d/.test(str)) { const w = lastWord(str); word = w; back = BACK.has(w); acc = ACC[w]; rounded = w === 'öt'; }
    else { const L = str.slice(-1).toUpperCase(); back = 'AÁHKOÓQUÚ'.includes(L); acc = 't'; }
    switch (kind) {
      case 't': return acc;
      case 'nal': return back ? 'nál' : 'nél';
      case 'nak': return back ? 'nak' : 'nek';
      case 'bol': return back ? 'ból' : 'ből';
      case 'ba': return back ? 'ba' : 'be';
      case 'szor': return back ? 'szorosát' : rounded ? 'szörösét' : 'szeresét';
      case 'as': return word === 'kettő' ? 'es' : acc === 't' ? 's' : acc === 'at' ? 'as' : acc === 'ot' ? 'os' : acc === 'öt' ? 'ös' : 'es';
      default: return '';
    }
  }
  // névelő: „az” magánhangzóval kezdődő kiejtés előtt (1, 5, 50–59, 1000–1999 …; A, E, F, I, L, M, N, O, R, S, X, Y …)
  function a(x) {
    const str = String(x).trim().replace(/^\(/, '');
    if (/^\d/.test(str)) { const d = str.replace(/[^0-9].*$/, ''); return d[0] === '5' || (d[0] === '1' && [1, 4, 7].includes(d.length)) ? 'az' : 'a'; }
    return 'AEFILMNORSXYÁÉÍÓÖŐÚÜŰ'.includes(str[0].toUpperCase()) ? 'az' : 'a';
  }
  root.HU = { s, a, w: (x, kind) => `${x}-${s(x, kind)}` };
})(typeof window !== 'undefined' ? window : globalThis);
/* Diszkrét matek vizsga – megoldó algoritmusok.
   Minden függvény a tárgy hivatalos megoldásaiban használt formátumban adja vissza a lépéseket
   (módosított Euklideszi-táblázat, moduláris hatványozás négyzetre emeléssel, Dijkstra-táblázat,
   Prim/Kruskal lépéslista, Ford–Fulkerson javító utak, Prüfer-kód, értéktáblázat/DNF). */
(function (root) {
  'use strict';

  const mod = (a, m) => ((a % m) + m) % m;

  /* ---------- Számelmélet ---------- */

  // Módosított Euklideszi-algoritmus az (a,b) párra, az előadás táblázatával:
  // oszlopok: a | b | ⌊a/b⌋ | lnko(a,b) | x | y   (lnko = a·x + b·y)
  function extEuclid(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error('Adj meg egész számokat');
    if (Math.abs(a) > 1e12 || Math.abs(b) > 1e12) throw new Error('Túl nagy szám');
    if (a === 0 && b === 0) throw new Error('Legalább az egyik szám legyen nem nulla');
    const rows = [];
    let A = a, B = b;
    while (true) {
      rows.push({ a: A, b: B, q: B === 0 ? null : Math.floor(A / B) });
      if (B === 0) break;
      const r = mod(A, B);
      A = B; B = r;
    }
    const d = rows[rows.length - 1].a;
    let x = 1, y = 0;
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i];
      row.d = d;
      if (i === rows.length - 1) { row.x = 1; row.y = 0; }
      else {
        const nx = y, ny = x - row.q * y;
        row.x = nx; row.y = ny;
      }
      x = row.x; y = row.y;
    }
    return { d, x: rows[0].x, y: rows[0].y, rows };
  }

  // a·x ≡ b mod m  →  b = a·x + m·y'  diofantikus egyenlet
  function congruence(a, b, m) {
    const e = extEuclid(mod(a, m) === a ? a : a, m);
    const d = e.d;
    const res = { a, b, m, euclid: e, d };
    if (b % d !== 0) { res.solvable = false; return res; }
    res.solvable = true;
    const k = b / d;
    res.k = k;
    res.xRaw = e.x * k;               // x = x_E · (b/d)
    res.step = m / d;                 // minden megoldás: x0 + C·(m/d)
    res.x0 = mod(res.xRaw, res.step); // legkisebb nemnegatív
    return res;
  }

  // a·x + b·y = c
  function diophantine(a, b, c) {
    const e = extEuclid(a, b);
    const r = { a, b, c, euclid: e, d: e.d };
    if (c % e.d !== 0) { r.solvable = false; return r; }
    r.solvable = true;
    const k = c / e.d;
    r.x = e.x * k; r.y = e.y * k;
    r.dx = b / e.d; r.dy = a / e.d;   // x + C·b/d , y − C·a/d
    return r;
  }

  // Moduláris hatványozás ismételt négyzetre emeléssel (előadás 6–7. feladat)
  function modPow(a, e, m) {
    const M = BigInt(m);
    const r0 = Number(((BigInt(a) % M) + M) % M);
    const squares = [{ p: 1, v: r0 }];
    let p = 1, v = BigInt(r0);
    while (p * 2 <= e) {
      const sq = v * v;
      v = sq % M; p *= 2;
      squares.push({ p, v: Number(v), from: Number(squares[squares.length - 1].v), raw: sq.toString() });
    }
    // bináris felbontás, nagy kitevőtől lefelé (ahogy a jegyzetben: 26 = 16+8+2)
    const parts = [];
    let rest = e;
    for (let i = squares.length - 1; i >= 0; i--) {
      if (squares[i].p <= rest) { parts.push(squares[i]); rest -= squares[i].p; }
    }
    // páronkénti szorzás, minden lépés után maradékot veszünk
    const chain = [];
    let acc = BigInt(parts[0].v);
    for (let i = 1; i < parts.length; i++) {
      const prod = acc * BigInt(parts[i].v);
      const red = prod % M;
      chain.push({ left: Number(acc), right: parts[i].v, prod: prod.toString(), res: Number(red) });
      acc = red;
    }
    return { a, e, m, r0, squares, parts, chain, result: Number(acc) };
  }

  function rsa(p, q, e) {
    const N = p * q, phi = (p - 1) * (q - 1);
    const c = congruence(e, 1, phi);
    if (!c.solvable) return { N, phi, e, ok: false, cong: c };
    const d = mod(c.xRaw, phi);
    return { p, q, N, phi, e, d, ok: true, cong: c };
  }

  /* ---------- Kombinatorika (BigInt) ---------- */
  const fact = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
  const perm = (n, k) => { let r = 1n; for (let i = 0; i < k; i++) r *= BigInt(n - i); return r; };
  const binom = (n, k) => { if (k < 0 || k > n) return 0n; k = Math.min(k, n - k); let r = 1n; for (let i = 1; i <= k; i++) r = r * BigInt(n - k + i) / BigInt(i); return r; };
  const multinom = (counts) => { const n = counts.reduce((s, x) => s + x, 0); return counts.reduce((r, c) => r / fact(c), fact(n)); };

  /* ---------- Gráfok ---------- */
  // edges: [[u,v,w], ...]; irányítatlan
  function adjacency(nodes, edges, directed) {
    const adj = {}; nodes.forEach((n) => (adj[n] = []));
    edges.forEach(([u, v, w]) => { adj[u].push([v, w]); if (!directed) adj[v].push([u, w]); });
    return adj;
  }
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  function dijkstra(nodes, edges, s, directed) {
    const adj = adjacency(nodes, edges, directed);
    const d = {}, par = {};
    nodes.forEach((n) => { d[n] = Infinity; par[n] = null; });
    d[s] = 0;
    let S = nodes.slice();
    const snap = (it, v, changed) => ({
      it, v, S: S.slice(), changed: changed || [],
      cells: nodes.map((n) => ({ n, d: d[n], par: par[n] })),
    });
    const rows = [snap(0, null)];
    let it = 0;
    while (S.length > 1) {
      let best = null;
      S.forEach((n) => { if (best === null || d[n] < d[best] || (d[n] === d[best] && cmp(n, best) < 0)) best = n; });
      if (d[best] === Infinity) break;
      S = S.filter((n) => n !== best);
      const changed = [];
      adj[best].forEach(([u, w]) => {
        if (S.includes(u) && d[best] + w < d[u]) { d[u] = d[best] + w; par[u] = best; changed.push(u); }
      });
      it++;
      rows.push(snap(it, best, changed));
    }
    const tree = nodes.filter((n) => par[n]).map((n) => [par[n], n]);
    return { rows, d, par, tree };
  }

  const ekey = (u, v) => (cmp(u, v) <= 0 ? u + v : v + u);
  const sortEdges = (edges) => edges.slice().sort((a, b) => a[2] - b[2] || cmp(ekey(a[0], a[1]), ekey(b[0], b[1])));

  function kruskal(nodes, edges) {
    const comp = {}; nodes.forEach((n) => (comp[n] = n));
    const find = (x) => (comp[x] === x ? x : (comp[x] = find(comp[x])));
    const steps = [], skipped = [];
    for (const e of sortEdges(edges)) {
      const [u, v] = e;
      const a = find(u), b = find(v);
      if (a !== b) { comp[a] = b; steps.push(e); if (steps.length === nodes.length - 1) break; }
      else skipped.push(e);
    }
    return { steps, skipped, weight: steps.reduce((s, e) => s + e[2], 0) };
  }

  function prim(nodes, edges, start) {
    const inT = new Set([start]);
    const steps = [];
    while (inT.size < nodes.length) {
      let best = null;
      for (const e of edges) {
        const a = inT.has(e[0]), b = inT.has(e[1]);
        if (a === b) continue;
        const from = a ? e[0] : e[1], to = a ? e[1] : e[0];
        if (!best || e[2] < best.w || (e[2] === best.w && cmp(to + from, best.to + best.from) < 0)) best = { from, to, w: e[2] };
      }
      if (!best) break;
      inT.add(best.to); steps.push(best);
    }
    return { steps, weight: steps.reduce((s, e) => s + e.w, 0) };
  }

  /* Ford–Fulkerson. edges: [[u,v,cap]] irányított. firstPath: ['s','A',...] (opcionális).
     A további javító utakat szélességi kereséssel (legkevesebb élű út) keresi. */
  function fordFulkerson(nodes, edges, s, t, firstPath) {
    const E = edges.map(([u, v, c], i) => ({ i, u, v, c, f: 0 }));
    const steps = [];
    const residualNbrs = (x) => {
      const out = [];
      E.forEach((e) => {
        if (e.u === x && e.f < e.c) out.push({ to: e.v, e, fwd: true });
        if (e.v === x && e.f > 0) out.push({ to: e.u, e, fwd: false });
      });
      out.sort((p, q) => cmp(p.to, q.to));
      return out;
    };
    const pathFromNodes = (seq) => {
      const out = [];
      for (let i = 0; i + 1 < seq.length; i++) {
        const a = seq[i], b = seq[i + 1];
        let st = E.find((e) => e.u === a && e.v === b && e.f < e.c);
        if (st) { out.push({ e: st, fwd: true }); continue; }
        st = E.find((e) => e.u === b && e.v === a && e.f > 0);
        if (st) { out.push({ e: st, fwd: false }); continue; }
        return null;
      }
      return out;
    };
    const bfs = () => {
      const prev = { [s]: null }, q = [s];
      while (q.length) {
        const x = q.shift();
        if (x === t) break;
        for (const nb of residualNbrs(x)) if (!(nb.to in prev)) { prev[nb.to] = { from: x, e: nb.e, fwd: nb.fwd }; q.push(nb.to); }
      }
      if (!(t in prev)) return { path: null, reach: Object.keys(prev) };
      const path = []; let x = t;
      while (prev[x]) { path.unshift({ e: prev[x].e, fwd: prev[x].fwd }); x = prev[x].from; }
      return { path };
    };
    const apply = (path) => {
      const fwdSlack = path.filter((p) => p.fwd).map((p) => p.e.c - p.e.f);
      const backSlack = path.filter((p) => !p.fwd).map((p) => p.e.f);
      const d1 = fwdSlack.length ? Math.min(...fwdSlack) : Infinity;
      const d2 = backSlack.length ? Math.min(...backSlack) : Infinity;
      const delta = Math.min(d1, d2);
      const seq = [s];
      path.forEach((p) => seq.push(p.fwd ? p.e.v : p.e.u));
      path.forEach((p) => (p.e.f += p.fwd ? delta : -delta));
      steps.push({
        seq, delta, d1, d2,
        edges: path.map((p) => ({ u: p.e.u, v: p.e.v, fwd: p.fwd })),
        flow: E.map((e) => e.f),
      });
    };
    let firstOk = null;
    if (firstPath && firstPath.length > 1) {
      const p = pathFromNodes(firstPath);
      firstOk = !!p;
      if (p) apply(p);
    }
    let reach = null, guard = 0;
    while (guard++ < 500) {
      const r = bfs();
      if (!r.path) { reach = r.reach; break; }
      apply(r.path);
    }
    const value = E.filter((e) => e.u === s).reduce((a, e) => a + e.f, 0);
    const X = nodes.filter((n) => reach.includes(n));
    return { steps, value, cut: X, cutValue: cutValue(edges, X), flow: E.map((e) => ({ u: e.u, v: e.v, c: e.c, f: e.f })), firstOk };
  }

  function cutValue(edges, X) {
    const S = new Set(X);
    const out = edges.filter(([u, v]) => S.has(u) && !S.has(v));
    return { value: out.reduce((a, e) => a + e[2], 0), edges: out };
  }

  /* ---------- Prüfer ---------- */
  function pruferDecode(code) {
    const n = code.length + 1;
    const u = code.slice();
    const v = [];
    for (let i = 0; i < u.length; i++) {
      const used = new Set([...v, ...u.slice(i)]);
      let c = 1; while (used.has(c)) c++;
      v.push(c);
    }
    return { n, edges: u.map((x, i) => [x, v[i]]), v };
  }
  function pruferEncode(n, edges) {
    let E = edges.map((e) => e.slice());
    const code = [], removed = [];
    for (let k = 0; k < n - 1; k++) {
      const deg = {}; for (let i = 1; i <= n; i++) deg[i] = 0;
      E.forEach(([a, b]) => { deg[a]++; deg[b]++; });
      let leaf = null;
      for (let i = 1; i <= n; i++) if (deg[i] === 1 && !removed.includes(i)) { leaf = i; break; }
      const e = E.find(([a, b]) => a === leaf || b === leaf);
      const nb = e[0] === leaf ? e[1] : e[0];
      code.push(nb); removed.push(leaf);
      E = E.filter((x) => x !== e);
    }
    return { code, removed };
  }

  /* ---------- Logika ---------- */
  // Nyelvtan: ↔ (leggyengébb) > → (jobbra kötő) > ∨ > ∧ > ¬
  function tokenize(s) {
    const src = s.replace(/<->|<=>|⇔|\u2194/g, '↔').replace(/->|=>|⇒|\u2192/g, '→')
      .replace(/\|\||\||∨|\bv\b(?![a-z])/g, '∨').replace(/&&|&|\^|∧/g, '∧').replace(/!|~|¬|-/g, '¬');
    const out = [];
    for (const ch of src) {
      if (/\s/.test(ch)) continue;
      if ('()↔→∨∧¬'.includes(ch)) out.push(ch);
      else if (/[a-uw-zA-Z]/.test(ch)) out.push({ var: ch });
      else throw new Error('Ismeretlen jel: ' + ch);
    }
    return out;
  }
  function parse(s) {
    const t = tokenize(s); let i = 0;
    const peek = () => t[i];
    const eat = (x) => { if (t[i] !== x) throw new Error('Hiányzik: ' + x); i++; };
    function iff() { let l = imp(); while (peek() === '↔') { i++; l = { op: '↔', l, r: imp() }; } return l; }
    function imp() { const l = or(); if (peek() === '→') { i++; return { op: '→', l, r: imp() }; } return l; }
    function or() { let l = and(); while (peek() === '∨') { i++; l = { op: '∨', l, r: and() }; } return l; }
    function and() { let l = not(); while (peek() === '∧') { i++; l = { op: '∧', l, r: not() }; } return l; }
    function not() {
      if (peek() === '¬') { i++; return { op: '¬', x: not() }; }
      if (peek() === '(') { i++; const e = iff(); eat(')'); return e; }
      const tk = peek();
      if (tk && tk.var) { i++; return { v: tk.var }; }
      throw new Error('Hibás formula');
    }
    const e = iff();
    if (i !== t.length) throw new Error('Hibás formula a(z) ' + (i + 1) + '. jelnél');
    return e;
  }
  function vars(ast, acc = new Set()) {
    if (ast.v) acc.add(ast.v);
    if (ast.x) vars(ast.x, acc);
    if (ast.l) { vars(ast.l, acc); vars(ast.r, acc); }
    return acc;
  }
  function evalF(ast, env) {
    if (ast.v) return env[ast.v];
    switch (ast.op) {
      case '¬': return !evalF(ast.x, env);
      case '∧': return evalF(ast.l, env) && evalF(ast.r, env);
      case '∨': return evalF(ast.l, env) || evalF(ast.r, env);
      case '→': return !evalF(ast.l, env) || evalF(ast.r, env);
      case '↔': return evalF(ast.l, env) === evalF(ast.r, env);
    }
  }
  function show(ast, top = true) {
    if (ast.v) return ast.v;
    if (ast.op === '¬') return '¬' + show(ast.x, false);
    const s = show(ast.l, false) + ' ' + ast.op + ' ' + show(ast.r, false);
    return top ? s : '(' + s + ')';
  }
  const sortVars = (vs) => [...vs].sort((a, b) => {
    const order = 'pqrstuvwxyzabcdefghijklmno';
    return order.indexOf(a.toLowerCase()) - order.indexOf(b.toLowerCase()) || cmp(a, b);
  });
  // sorok: i i i, i i h, ... (a jegyzet sorrendje)
  function interpretations(vlist) {
    const rows = [];
    const n = vlist.length;
    for (let k = 0; k < (1 << n); k++) {
      const env = {};
      vlist.forEach((v, j) => (env[v] = !((k >> (n - 1 - j)) & 1)));
      rows.push(env);
    }
    return rows;
  }
  function truthTable(formulas) {
    const asts = formulas.map(parse);
    const vs = new Set(); asts.forEach((a) => vars(a, vs));
    const vlist = sortVars(vs);
    const rows = interpretations(vlist).map((env) => ({ env, vals: asts.map((a) => evalF(a, env)) }));
    return { vlist, asts, rows };
  }
  function dnf(formula) {
    const tt = truthTable([formula]);
    const terms = tt.rows.filter((r) => r.vals[0]).map((r) => '(' + tt.vlist.map((v) => (r.env[v] ? '' : '¬') + v).join(' ∧ ') + ')');
    return { tt, terms, text: terms.length ? terms.join(' ∨ ') : '(azonosan hamis – nincs igaz sor)' };
  }
  function entails(premises, conclusion) {
    const tt = truthTable([...premises, conclusion]);
    const k = premises.length;
    const counter = tt.rows.filter((r) => r.vals.slice(0, k).every(Boolean) && !r.vals[k]);
    return { tt, valid: counter.length === 0, counter };
  }
  function equivalent(f1, f2) {
    const tt = truthTable([f1, f2]);
    const diff = tt.rows.filter((r) => r.vals[0] !== r.vals[1]);
    return { tt, eq: diff.length === 0, diff };
  }


  /* ---------- Kifejezés-kiértékelő (BigInt): C(n,k), V(n,k), !, ^, *, /, +, - ---------- */
  function evalExpr(src) {
    const s = String(src).replace(/·|×/g, '*').replace(/−/g, '-').replace(/\s+/g, '');
    if (!s) throw new Error('Üres kifejezés');
    let i = 0;
    const peek = () => s[i];
    function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; } return v; }
    function term() {
      let v = power();
      while (peek() === '*' || peek() === '/') {
        const op = s[i++]; const r = power();
        if (op === '*') v *= r; else { if (r === 0n) throw new Error('Nullával osztás'); if (v % r !== 0n) throw new Error('Nem egész hányados: ' + v + ' / ' + r); v /= r; }
      }
      return v;
    }
    function power() { let b = postfix(); if (peek() === '^') { i++; const e = power(); if (e < 0n) throw new Error('Negatív kitevő'); if (e > 5000n) throw new Error('Túl nagy kitevő'); b = b ** e; } return b; }
    function postfix() { let v = atom(); while (peek() === '!') { i++; if (v < 0n || v > 3000n) throw new Error('Hibás faktoriális'); v = fact(Number(v)); } return v; }
    function args() { if (s[i] !== '(') throw new Error('Hiányzik: ('); i++; const a = expr(); if (s[i] !== ',' && s[i] !== ';') throw new Error('Hiányzik: ,'); i++; const b = expr(); if (s[i] !== ')') throw new Error('Hiányzik: )'); i++; return [a, b]; }
    function atom() {
      const c = peek();
      if (c === '-') { i++; return -atom(); }
      if (c === '(') { i++; const v = expr(); if (s[i] !== ')') throw new Error('Hiányzik: )'); i++; return v; }
      if (c === 'C' || c === 'V') { i++; const [n, k] = args(); if (n > 100000n || k > 5000n) throw new Error('Túl nagy érték'); return c === 'C' ? binom(Number(n), Number(k)) : perm(Number(n), Number(k)); }
      const m = /^\d+/.exec(s.slice(i)); if (!m) throw new Error('Váratlan jel: ' + (c || 'vége'));
      i += m[0].length; return BigInt(m[0]);
    }
    const v = expr(); if (i !== s.length) throw new Error('Váratlan jel: ' + s[i]); return v;
  }
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  // determinisztikus véletlen (mulberry32) – a feladat a seedből újra előállítható
  function rng(seed) {
    let t = seed >>> 0;
    const r = () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.shuffle = (arr) => { const c = arr.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
    return r;
  }
  // Erdős–Gallai: megvalósítható-e egyszerű gráffal a fokszámsorozat
  function graphical(deg) {
    const d = deg.slice().sort((a, b) => b - a), n = d.length;
    if (d.reduce((a, b) => a + b, 0) % 2) return false;
    for (let k = 1; k <= n; k++) {
      let l = 0; for (let i = 0; i < k; i++) l += d[i];
      let r = k * (k - 1); for (let i = k; i < n; i++) r += Math.min(d[i], k);
      if (l > r) return false;
    }
    return true;
  }
  // Dijkstra/Prim/Kruskal szöveges magyarázatához: egy Dijkstra-iteráció lépései
  function dijkstraNarration(r, nodes, edges, k) {
    if (k === 0) return { v: null, lines: [] };
    const prev = r.rows[k - 1], row = r.rows[k], v = row.v;
    const dv = prev.cells.find((c) => c.n === v).d;
    const lines = [];
    edges.forEach(([a, b, w]) => {
      let u = null; if (a === v) u = b; else if (b === v) u = a; if (u === null) return;
      if (!prev.S.includes(u) || u === v) return;
      const old = prev.cells.find((c) => c.n === u).d;
      lines.push({ u, w, cand: dv + w, old, better: dv + w < old });
    });
    lines.sort((x, y) => (x.u < y.u ? -1 : 1));
    return { v, dv, lines, minOf: prev.S.map((n) => ({ n, d: prev.cells.find((c) => c.n === n).d })) };
  }

  const Algo = { evalExpr, gcd, rng, graphical, dijkstraNarration, mod, extEuclid, congruence, diophantine, modPow, rsa, fact, perm, binom, multinom,
    dijkstra, kruskal, prim, fordFulkerson, cutValue, pruferDecode, pruferEncode,
    parse, truthTable, dnf, entails, equivalent, show };
  if (typeof module !== 'undefined') module.exports = Algo; else root.Algo = Algo;
})(typeof window !== 'undefined' ? window : globalThis);
