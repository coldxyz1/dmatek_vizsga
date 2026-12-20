/* Feladatgenerátorok – végtelen sok, a vizsgafeladatokkal azonos típusú gyakorlófeladat.
   Minden generátor determinisztikus (seed), a válasz ellenőrzése tiszta függvény (Node-ban is tesztelhető).
   A megoldás szövegét a felület rajzolja ki (sol(U)), a hivatalos megoldólapok formájában. */
(function (root) {
  'use strict';
  const A = root.Algo || (typeof require !== 'undefined' ? require('./algos.js') : null);
  const G = () => root.GRAPHS;
  const B = (x) => BigInt(x);
  const P = (n, k) => A.perm(n, k);
  const C = (n, k) => A.binom(n, k);
  const art = (x) => HU.a(x) + ' ' + x;
  const big = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');

  /* ---- válaszellenőrzők ---- */
  const parseInt2 = (raw) => { const s = String(raw).replace(/[\s\u202f]/g, '').replace('−', '-'); return /^-?\d+$/.test(s) ? parseInt(s, 10) : NaN; };
  const isNone = (raw) => /^\s*(nincs|nincs megoldás|-|ø|∅|none)\s*$/i.test(String(raw));
  const exprPart = (label, ans) => ({ label, type: 'expr', show: big(ans), validate: (raw) => { const v = A.evalExpr(raw); return { ok: v === ans, val: v }; } });
  const intPart = (label, ans, extra) => ({ label, type: 'int', show: String(ans), validate: (raw) => { const v = parseInt2(raw); if (Number.isNaN(v)) throw new Error('Egész számot írj'); return { ok: v === ans }; }, ...(extra || {}) });
  const yesno = (label, ans) => ({ label, type: 'yesno', show: ans ? 'igen' : 'nem', validate: (raw) => ({ ok: (raw === 'igen') === ans }) });
  const parseEdges = (raw) => [...String(raw).matchAll(/(\w+)\s*[,;\-–]\s*(\w+)/g)].map((m) => [m[1], m[2]]);
  const edgeKey = ([a, b]) => (String(a) < String(b) ? a + '|' + b : b + '|' + a);
  const sameEdgeSet = (xs, ys) => { const s1 = new Set(xs.map(edgeKey)), s2 = new Set(ys.map(edgeKey)); return s1.size === s2.size && [...s1].every((k) => s2.has(k)) && xs.length === ys.length; };

  /* ---- gráfsablonok véletlen súlyokkal ---- */
  const GTPL = ['mv1g', 'mv2g', 'g34'];
  function randGraph(r) {
    const t = G()[r.pick(GTPL)];
    let edges = t.edges.map(([u, v]) => [u, v, r.int(1, 12)]);
    // néha elhagyunk egy élt, ha összefüggő marad
    if (r() < 0.5) {
      const i = r.int(0, edges.length - 1), cand = edges.filter((_, j) => j !== i);
      if (connected(Object.keys(t.pos), cand)) edges = cand;
    }
    return { title: 'Véletlen gráf', directed: false, pos: t.pos, edges };
  }
  function connected(nodes, edges) {
    const adj = {}; nodes.forEach((n) => (adj[n] = []));
    edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const seen = new Set([nodes[0]]), q = [nodes[0]];
    while (q.length) { const x = q.shift(); adj[x].forEach((y) => { if (!seen.has(y)) { seen.add(y); q.push(y); } }); }
    return seen.size === nodes.length;
  }
  const NTPL = ['mv1net', 'mv2net', 'g37', 'g35'];
  function randNet(r) {
    const t = G()[r.pick(NTPL)];
    return { title: 'Véletlen hálózat', directed: true, s: 's', t: 't', pos: t.pos, labelShift: t.labelShift, edges: t.edges.map(([u, v]) => [u, v, r.int(2, 12)]) };
  }

  /* ---- logikai formulák ---- */
  const OPS = ['∧', '∨', '→', '↔'];
  function randFormula(r, vars, depth) {
    if (depth === 0) { const v = r.pick(vars); return r() < 0.3 ? '¬' + v : v; }
    const op = r.pick(OPS);
    const L = randFormula(r, vars, r() < 0.4 ? Math.max(0, depth - 2) : depth - 1), R = randFormula(r, vars, depth - 1);
    const wrap = (s) => (s.length > 2 ? '(' + s + ')' : s);
    const f = wrap(L) + ' ' + op + ' ' + wrap(R);
    return r() < 0.15 ? '¬(' + f + ')' : f;
  }
  function formulaWithVars(r, vars, depth) {
    for (let k = 0; k < 200; k++) {
      const f = randFormula(r, vars, depth);
      const tt = A.truthTable([f]);
      const vals = tt.rows.map((x) => x.vals[0]);
      if (tt.vlist.length === vars.length && vals.some(Boolean) && vals.some((x) => !x)) return f;
    }
    return vars.join(' ∧ ');
  }

  const EQUIV = [
    ['¬(p ∧ q)', '¬p ∨ ¬q', true, 'De Morgan-azonosság.'],
    ['¬(p ∨ q)', '¬p ∧ ¬q', true, 'De Morgan-azonosság.'],
    ['¬(p ∧ q)', '¬p ∧ ¬q', false, 'Tipikus hiba: a tagadás az ∧-t ∨-ra fordítja (De Morgan).'],
    ['p → q', '¬p ∨ q', true, 'Az implikáció csak akkor hamis, ha p igaz és q hamis — pont ekkor hamis ¬p ∨ q is.'],
    ['p → q', 'q → p', false, 'A megfordítás nem ekvivalens: p = h, q = i esetén p → q igaz, q → p hamis.'],
    ['p → q', '¬q → ¬p', true, 'Kontrapozíció.'],
    ['p → q', '¬p → ¬q', false, 'Ez nem a kontrapozíció: p = h, q = i esetén eltér.'],
    ['p ↔ q', '(p → q) ∧ (q → p)', true, 'Az ekvivalencia definíciója a jegyzetben.'],
    ['p ∨ (q ∧ r)', '(p ∨ q) ∧ (p ∨ r)', true, 'Disztributivitás.'],
    ['p ∧ (q ∨ r)', '(p ∧ q) ∨ r', false, 'A zárójel nem tehető át: p = h, r = i esetén eltér.'],
    ['¬(p → q)', 'p ∧ ¬q', true, 'Az implikáció tagadása: előtag igaz, utótag hamis.'],
    ['¬(p ↔ q)', 'p ↔ ¬q', true, 'Pontosan akkor igaz, ha p és q értéke különbözik.'],
    ['(p ∧ q) → r', 'p → (q → r)', true, 'Mindkettő csak p = q = i, r = h esetén hamis.'],
    ['(p ∨ q) → r', '(p → r) ∧ (q → r)', true, 'Ha bármelyik előtag igaz, r-nek igaznak kell lennie.'],
    ['(p ∧ q) → r', '(p → r) ∧ (q → r)', false, 'p = i, q = h, r = h: a bal oldal igaz, a jobb hamis.'],
    ['p → (q ∨ r)', '(p → q) ∨ (p → r)', true, 'Mindkettő csak p = i, q = r = h esetén hamis.'],
    ['¬p → (q ∧ r)', '(p ∨ q) ∧ (p ∨ r)', true, '¬p → X ≡ p ∨ X, majd disztributivitás (gyakorló 39a).'],
    ['(p → q) → (p → r)', 'p ↔ (q ∧ r)', false, 'Gyakorló 39b: nem ekvivalensek.'],
  ];

  const FORMALIZE = [
    { s: 'Ha esik az eső, akkor viszek esernyőt.', m: 'p: esik az eső, q: viszek esernyőt', ok: 'p → q', bad: ['q → p', 'p ↔ q', 'p ∧ q'] },
    { s: 'Csak akkor viszek esernyőt, ha esik az eső.', m: 'p: esik az eső, q: viszek esernyőt', ok: 'q → p', bad: ['p → q', 'p ↔ q', '¬p ∨ q'] },
    { s: 'Akkor és csak akkor viszek esernyőt, ha esik az eső.', m: 'p: esik az eső, q: viszek esernyőt', ok: 'p ↔ q', bad: ['p → q', 'q → p', 'p ∧ q'] },
    { s: 'A és B közül legfeljebb az egyik bűnös.', m: 'p: A bűnös, q: B bűnös', ok: '¬(p ∧ q)', bad: ['p ∨ q', '¬p ∧ ¬q', '¬(p ∨ q)'] },
    { s: 'A és B közül legalább az egyik bűnös.', m: 'p: A bűnös, q: B bűnös', ok: 'p ∨ q', bad: ['p ∧ q', '¬(p ∧ q)', 'p ↔ q'] },
    { s: 'Sem A, sem B nem bűnös.', m: 'p: A bűnös, q: B bűnös', ok: '¬p ∧ ¬q', bad: ['¬(p ∧ q)', '¬p ∨ ¬q', '¬p → ¬q'] },
    { s: 'Nem igaz, hogy ha a Napoli kikap, akkor a Fiorentina lemarad.', m: 'q: a Napoli kikap, t: a Fiorentina lemarad', ok: 'q ∧ ¬t', bad: ['¬q → ¬t', 'q → ¬t', '¬q ∧ t'] },
    { s: 'B akkor és csak akkor ártatlan, ha C ártatlan.', m: 'q: B ártatlan, r: C ártatlan', ok: 'q ↔ r', bad: ['q → r', 'r → q', 'q ∧ r'] },
    { s: 'Ha C bűnös, akkor A is bűnös.', m: 'p: A ártatlan, r: C ártatlan', ok: '¬r → ¬p', bad: ['r → p', '¬p → ¬r', 'p → r'] },
    { s: 'Pontosan az egyik nyer: a Juve vagy a Roma.', m: 'p: a Juve nyer, r: a Roma nyer', ok: '¬(p ↔ r)', bad: ['p ∨ r', 'p ↔ r', '¬(p ∧ r)'] },
    { s: 'Ha nem tanulok, akkor nem megy át a vizsgám.', m: 'p: tanulok, q: átmegyek', ok: '¬p → ¬q', bad: ['p → q', '¬q → ¬p', '¬(p → q)'] },
    { s: 'Csak akkor megyek át, ha tanulok.', m: 'p: tanulok, q: átmegyek', ok: 'q → p', bad: ['p → q', 'p ↔ q', 'p ∧ q'] },
  ];

  /* ================= Generátorok ================= */
  const GEN = {};
  const def = (id, topic, title, make, extra) => (GEN[id] = { id, topic, title, make, ...(extra || {}) });

  /* ---------- 1. Kombinatorika ---------- */
  def('komb-szam', 'komb', 'Számjegyekből képzett számok', (r) => {
    const start = r.pick([0, 0, 1]), top = r.int(5, 8);
    const D = []; for (let d = start; d <= top; d++) D.push(d);
    const rep = r() < 0.45;
    const n = rep ? r.int(4, 6) : r.int(4, Math.min(6, D.length));
    const cond = r.pick(['none', 'paros', 'otos', 'tart']);
    const tartD = r.pick(D.filter((d) => d !== 0));
    const z = D.includes(0) ? 1 : 0;
    const allowedLast = cond === 'paros' ? D.filter((d) => d % 2 === 0) : cond === 'otos' ? D.filter((d) => d % 5 === 0) : D;
    let ans, sol;
    const condTxt = { none: '', paros: ' páros', otos: ' öttel osztható', tart: '' }[cond];
    const q = `A ${D.join(', ')} számjegyekből hány${condTxt} valódi ${n}-jegyű szám készíthető${cond === 'tart' ? `, melyben szerepel ${HU.a(tartD)} ${tartD}-${HU.s(tartD, 'as')} számjegy` : ''}, ha ${rep ? 'egy számjegy többször is szerepelhet' : 'minden számjegy legfeljebb egyszer szerepelhet'}?`;
    if (rep) {
      if (cond === 'tart') {
        const all = B(D.length - z) * B(D.length) ** B(n - 1), wo = B(D.length - 1 - z) * B(D.length - 1) ** B(n - 1);
        ans = all - wo;
        sol = `Komplementer: az összes számból vonjuk ki azokat, melyekben nincs ${tartD}.<br>Összes: az első helyre ${D.length - z} jegy kerülhet${z ? ' (0 nem)' : ''}, a többi ${n - 1} helyre ${D.length}-${D.length}: ${D.length - z}·${D.length}^${n - 1}.<br>${tartD} nélkül: ${D.length - 1 - z}·${D.length - 1}^${n - 1}.<br>Eredmény: ${D.length - z}·${D.length}^${n - 1} − ${D.length - 1 - z}·${D.length - 1}^${n - 1} = <b>${big(ans)}</b>`;
      } else if (cond === 'none') {
        ans = B(D.length - z) * B(D.length) ** B(n - 1);
        sol = `Helyek kitöltése: első helyre ${D.length - z} lehetőség${z ? ' (a 0 nem állhat elöl)' : ''}, a többi ${n - 1} helyre ${D.length}-${D.length} lehetőség.<br>${D.length - z}·${D.length}^${n - 1} = <b>${big(ans)}</b>`;
      } else {
        const L = allowedLast.length;
        ans = B(D.length - z) * B(D.length) ** B(n - 2) * B(L);
        sol = `Az utolsó jegy ${L}-féle lehet (${allowedLast.join(', ')}), az első helyre ${D.length - z}${z ? ' (0 nem)' : ''}, a középső ${n - 2} helyre ${D.length}-${D.length} jegy kerülhet.<br>${D.length - z}·${D.length}^${n - 2}·${L} = <b>${big(ans)}</b>`;
      }
    } else {
      const k = D.length;
      if (cond === 'tart') {
        const all = B(k - z) * P(k - 1, n - 1), Dw = k - 1, wo = B(Dw - z) * P(Dw - 1, n - 1);
        ans = all - wo;
        sol = `Komplementer: összes − ${tartD} nélküliek.<br>Összes: első hely ${k - z}, utána ${k - 1}, ${k - 2}, … → ${k - z}·${chain(k - 1, n - 1)}.<br>${tartD} nélkül (${Dw} jegy): ${Dw - z}·${chain(Dw - 1, n - 1)}.<br>Eredmény: <b>${big(ans)}</b>`;
      } else if (cond === 'none') {
        ans = B(k - z) * P(k - 1, n - 1);
        sol = `Első helyre ${k - z} lehetőség${z ? ' (0 nem)' : ''}; ezután a második helyre ${k - 1} marad (a 0 már jöhet), majd ${k - 2}, … <br>${k - z}·${chain(k - 1, n - 1)} = <b>${big(ans)}</b>`;
      } else {
        // esetszétválasztás az utolsó jegy szerint
        const zeroLast = z && allowedLast.includes(0);
        const nonZeroLast = allowedLast.filter((d) => d !== 0).length;
        const c1 = zeroLast ? P(k - 1, n - 1) : 0n;
        const c2 = B(nonZeroLast) * B(k - 1 - z) * P(k - 2, n - 2);
        ans = c1 + c2;
        sol = `Esetszétválasztás az utolsó jegy szerint (a megkötött helyeket töltjük ki először).<br>` +
          (zeroLast ? `Ha az utolsó jegy 0: a többi ${n - 1} helyre ${chain(k - 1, n - 1)} = ${big(c1)}.<br>` : '') +
          `Ha az utolsó jegy ${allowedLast.filter((d) => d !== 0).join(' vagy ')} (${nonZeroLast} lehetőség): az első helyre ${k - 1 - z} jegy jöhet (${z ? 'se 0, se az utolsó' : 'nem az utolsó'}), a középső ${n - 2} helyre ${chain(k - 2, n - 2)} → ${nonZeroLast}·${k - 1 - z}·${chain(k - 2, n - 2)} = ${big(c2)}.<br>Összesen: <b>${big(ans)}</b>`;
      }
    }
    return { q, parts: [exprPart('Hány ilyen szám van?', ans)], sol: () => sol, hints: ['Az első jegy nem lehet 0. A megkötött helyeket (első, utolsó jegy) töltsd ki először.', cond === 'tart' ? 'Komplementer: összes − amelyikben nincs.' : rep ? 'Ismétléssel minden szabad helyre ugyanannyi jegy kerülhet.' : 'Ha az utolsó jegy 0 lehet, válaszd szét az eseteket (utolsó = 0 / nem 0).'] };
  });
  const chain = (from, len) => (len <= 0 ? '1' : Array.from({ length: len }, (_, i) => from - i).join('·'));

  def('komb-lotto', 'komb', 'Lottó', (r) => {
    const hatos = r() < 0.3, N = hatos ? 45 : 90, k = hatos ? 6 : 5, name = hatos ? 'hatoslottón 45 számból 6' : 'ötöslottón 90 számból 5';
    const v = r.pick(['paros', 'van', 'tartomany', 'talalat']);
    const even = Math.floor(N / 2), odd = N - even;
    let q, ans, sol;
    if (v === 'paros') { const j = r.int(1, k - 1); ans = C(even, j) * C(odd, k - j); q = `A ${name} számot húznak. Hány olyan eredmény van, melyben pontosan ${j} páros szám van?`; sol = `${even} páros számból ${HU.w(j, 't')}, ${odd} páratlanból ${HU.w(k - j, 't')}: C(${even},${j})·C(${odd},${k - j}) = <b>${big(ans)}</b>`; }
    else if (v === 'van') { ans = C(N, k) - C(odd, k); q = `A ${name} számot húznak. Hány olyan eredmény van, melyben van páros szám?`; sol = `Komplementer: összes − nincs páros: C(${N},${k}) − C(${odd},${k}) = <b>${big(ans)}</b>`; }
    else if (v === 'talalat') { const t = r.int(1, k - 1); ans = C(k, t) * C(N - k, k - t); q = `A ${name} számot húznak. Egy szelvényt kitöltve hány esetben lesz pontosan ${t} találatunk?`; sol = `Az általunk megjelölt ${k} számból ${HU.w(t, 't')}, a többi ${HU.w(N - k, 'bol')} ${HU.w(k - t, 't')} húznak ki: C(${k},${t})·C(${N - k},${k - t}) = <b>${big(ans)}</b>`; }
    else {
      // X-et csak olyan értékek közül választjuk, amelyekhez van érvényes Y (hatoslottónál a nagy X-ekhez nem lenne)
      const X = r.pick([10, 15, 20, 25, 30].filter((x) => [N - 40, N - 30, N - 20].some((y) => y > x + 5))), Y = r.pick([N - 40, N - 30, N - 20].filter((y) => y > X + 5)), a = r.int(1, 2), b = r.int(1, 2);
      const lo = X - 1, hi = N - Y, mid = N - lo - hi, rest = k - a - b;
      ans = C(lo, a) * C(hi, b) * C(mid, rest);
      q = `A ${name} számot húznak. Hány olyan eredmény van, melyben pontosan ${a} db ${HU.w(X, 'nal')} kisebb és pontosan ${b} db ${HU.w(Y, 'nal')} nagyobb szám van?`;
      sol = `Az 1–${X - 1} közti ${lo} számból ${HU.w(a, 't')}, ${HU.a(Y + 1)} ${Y + 1}–${N} közti ${hi} számból ${HU.w(b, 't')}, ${HU.a(X)} ${X}–${Y} közti ${mid} számból a maradék ${HU.w(rest, 't')}:<br>C(${lo},${a})·C(${hi},${b})·C(${mid},${rest}) = <b>${big(ans)}</b> — szorozni kell, nem összeadni!`;
    }
    return { q, parts: [exprPart('Eredmény (szám vagy kifejezés, pl. C(90,5)-C(45,5))', ans)], sol: () => sol, hints: ['Kiválasztásnál (sorrend nem számít) C(n,k) kell.', 'Ha több csoportból választasz, a lehetőségeket összeszorzod.'] };
  });

  def('komb-dij', 'komb', 'Díjak, jegyek kiosztása', (r) => {
    const n = r.int(12, 30), k = r.int(3, 5), v = r.pick(['max1', 'tobb', 'kovacs', 'no', 'egyforma']);
    let q, ans, sol;
    const base = `${n} ember között ${k} különböző díjat sorsolnak ki`;
    if (v === 'max1') { ans = P(n, k); q = `${base}, mindenki legfeljebb 1 díjat kaphat. Hányféleképpen?`; sol = `Az 1. díjat ${n}, a 2.-at ${n - 1}, … ember kaphatja: ${chain(n, k)} = <b>${big(ans)}</b>`; }
    else if (v === 'tobb') { ans = B(n) ** B(k); q = `${base}, egy ember több díjat is kaphat. Hányféleképpen?`; sol = `Minden díjat ${n} ember kaphat: ${n}^${k} = <b>${big(ans)}</b>`; }
    else if (v === 'kovacs') { ans = P(n, k) - P(n - 1, k); q = `${base}, mindenki legfeljebb 1-et kaphat. Hány esetben kap Kovács úr díjat?`; sol = `Komplementer: összes − Kovács nem kap: ${chain(n, k)} − ${chain(n - 1, k)} = <b>${big(ans)}</b>`; }
    else if (v === 'no') { const w = r.int(4, n - 5), m = n - w; ans = P(n, k) - P(m, k); q = `${base} (${m} férfi, ${w} nő), mindenki legfeljebb 1-et kaphat. Hány esetben lesz a díjazottak között nő?`; sol = `Komplementer: összes − csak férfiak kapnak: ${chain(n, k)} − ${chain(m, k)} = <b>${big(ans)}</b>`; }
    else { ans = C(n, k); q = `${n} ember között ${k} egyforma ajándékot sorsolnak ki, mindenki legfeljebb 1-et kaphat. Hányféleképpen?`; sol = `Egyforma tárgyaknál csak az számít, KIK kapnak: C(${n},${k}) = <b>${big(ans)}</b>`; }
    return { q, parts: [exprPart('Eredmény', ans)], sol: () => sol, hints: ['Különböző díjak: számít, ki melyiket kapja → sorozat (n·(n−1)·…).', 'Egyforma tárgyak: csak az számít, kik kapnak → C(n,k).'] };
  });

  def('komb-anagramma', 'komb', 'Ismétlődő elemek sorbarendezése', (r) => {
    const digits = r() < 0.5;
    let q, ans, sol;
    if (!digits) {
      const letters = r.shuffle(['A', 'B', 'C', 'D', 'E']).slice(0, 3), cnt = letters.map(() => r.int(1, 4));
      const n = cnt.reduce((a, b) => a + b, 0);
      ans = A.multinom(cnt);
      const word = letters.map((l, i) => l.repeat(cnt[i])).join('').split('').join(',');
      q = `A ${word} betűkből hány (nem feltétlenül értelmes) ${n} betűs szó készíthető?`;
      sol = `Ha minden betű különböző volna: ${n}!. Az azonos betűk sorrendje nem számít, ezért leosztunk: ${n}!/(${cnt.map((c) => c + '!').join('·')}) = <b>${big(ans)}</b>`;
    } else {
      const ds = r.shuffle([0, 1, 2, 3, 4]).slice(0, 3); if (!ds.includes(0)) ds[0] = 0;
      const cnt = ds.map(() => r.int(1, 3)); const n = cnt.reduce((a, b) => a + b, 0);
      const zi = ds.indexOf(0);
      const all = A.multinom(cnt), c0 = cnt.slice(); c0[zi]--; const lead0 = A.multinom(c0);
      ans = all - lead0;
      const list = ds.map((d, i) => Array(cnt[i]).fill(d)).flat().sort().join(',');
      q = `A ${list} számjegyekből hány valódi ${n}-jegyű szám készíthető (mindegyik jegyet pontosan annyiszor használva, ahányszor szerepel)?`;
      sol = `Összes sorrend: ${n}!/(${cnt.map((c) => c + '!').join('·')}) = ${big(all)}. Ebből a 0-val kezdődők: a maradék ${n - 1} jegy sorrendje ${n - 1}!/(${c0.map((c) => c + '!').join('·')}) = ${big(lead0)}.<br>Valódi számok: ${big(all)} − ${big(lead0)} = <b>${big(ans)}</b><br><span class="hint">(A jegyzet módszere: első helyre ${n - cnt[zi]} nem-0 jegy, majd ${n - 1}! a többire, és leosztás az azonosakkal — ugyanez jön ki.)</span>`;
    }
    return { q, parts: [exprPart('Eredmény', ans)], sol: () => sol, hints: ['Különböztesd meg az azonos elemeket, majd oszd le az ismétlődések faktoriálisaival.', 'Ha van 0, az nem állhat elöl.'] };
  });

  def('komb-szetoszt', 'komb', 'Egyforma dolgok szétosztása', (r) => {
    const n = r.int(3, 6), k = r.int(n + 2, 14), v = r.pick(['any', 'any', 'min1']);
    const things = r.pick([['csokit', 'gyerek'], ['egyforma golyót', 'doboz'], ['pár egyforma zoknit', 'fiók']]);
    let ans, sol, q;
    if (v === 'any') { ans = C(k + n - 1, n - 1); q = `${k} ${things[0]} osztunk szét ${n} ${things[1]} között (egy ${things[1]} többet is kaphat, akár semmit). Hányféleképpen?`; sol = `Kódoljuk 0-1 sorozattal (fagyikehely-ötlet a jegyzetből): ${k} db 0 (tárgy) és ${n - 1} db 1 (elválasztó). A ${k + n - 1} helyből az elválasztók helye: C(${k + n - 1},${n - 1}) = <b>${big(ans)}</b>`; }
    else { ans = C(k - 1, n - 1); q = `${k} ${things[0]} osztunk szét ${n} ${things[1]} között úgy, hogy mindegyik legalább 1-et kapjon. Hányféleképpen?`; sol = `Először mindenkinek adunk 1-et, a maradék ${k - n} darabot tetszőlegesen osztjuk szét: C(${k - n + n - 1},${n - 1}) = C(${k - 1},${n - 1}) = <b>${big(ans)}</b>`; }
    return { q, parts: [exprPart('Eredmény', ans)], sol: () => sol, hints: ['k egyforma tárgy n helyre: C(k+n−1, n−1).', '„Legalább 1” → előbb mindenkinek adj egyet.'] };
  });

  /* ---------- 2. Számelmélet ---------- */
  def('szam-kong', 'szam', 'Lineáris kongruencia', (r) => {
    const m = r.int(40, 600);
    let a = r.int(2, m - 1);
    const d = A.gcd(a, m);
    const solvable = d === 1 || r() < 0.7;
    let b = solvable ? d * r.int(1, Math.floor((m - 1) / d)) : (() => { let x; do { x = r.int(1, m - 1); } while (x % d === 0); return x; })();
    const shift = r() < 0.25 ? r.int(10, 150) : 0;
    const q = shift ? `Adjon meg olyan x egész számot, melyre ${a}(x + ${shift}) ≡ ${b} mod (${m})! Ha nincs ilyen, írja: nincs.` : `Adjon meg olyan x egész számot, melyre ${a}x ≡ ${b} mod (${m})! Ha nincs ilyen, írja: nincs.`;
    const ok = (x) => A.mod(a * (x + shift) - b, m) === 0;
    return {
      q, parts: [{ label: 'x =', type: 'intNone', show: solvable ? String(A.mod(A.congruence(a, b, m).x0 - shift, m / d)) + ' (vagy bármely ' + (m / d) + '-vel eltérő)' : 'nincs', validate: (raw) => { if (isNone(raw)) return { ok: !solvable }; const x = parseInt2(raw); if (Number.isNaN(x)) throw new Error('Egész számot vagy „nincs”-et írj'); return { ok: solvable && ok(x) }; } }],
      sol: (U) => U.congText(a, b, m, shift), hints: [`Írd át diofantikus egyenletté: ${b} = ${a}x${shift ? '′' : ''} + ${m}y′.`, `Futtasd a módosított Euklideszt az (${a}; ${m}) párra. Ha lnko ∤ ${b}, nincs megoldás.`],
    };
  });

  def('szam-dio', 'szam', 'Diofantikus egyenlet', (r) => {
    const a = r.int(10, 250), b = r.int(10, 400), d = A.gcd(a, b);
    const solvable = d === 1 || r() < 0.65;
    const c = solvable ? d * r.int(-20, 80) || d * 7 : d * r.int(1, 60) + r.int(1, d - 1);
    return {
      q: `Van-e egész megoldása ${HU.a(a)} ${a}x + ${b}y = ${c} egyenletnek? Ha van, adjon meg egyet! (Ha nincs, írja: nincs.)`,
      parts: [{ label: 'x, y (vesszővel)', type: 'pairNone', show: solvable ? (() => { const s = A.diophantine(a, b, c); return `pl. x = ${s.x}, y = ${s.y}`; })() : 'nincs', validate: (raw) => { if (isNone(raw)) return { ok: !solvable }; const m = String(raw).replace(/−/g, '-').match(/-?\d+/g); if (!m || m.length !== 2) throw new Error('Két egész számot írj, pl. 12, -5'); const [x, y] = m.map(Number); return { ok: a * x + b * y === c }; } }],
      sol: (U) => U.dioText(a, b, c), hints: [`Megoldás pontosan akkor van, ha lnko(${a}, ${b}) | ${c}.`, 'A módosított Euklidesz x, y értékét szorozd c/lnko-val.'],
    };
  });

  def('szam-pow', 'szam', 'Moduláris hatványozás', (r) => {
    const m = r.int(100, 2500), a = r.int(100000, 99999999), e = r.int(10, 64);
    const ans = A.modPow(a, e, m).result;
    return { q: `Moduláris hatványozással: milyen maradékot ad ${m}-${m % 10 === 0 ? 'zel' : 'vel'} osztva ${a}^${e}?`, parts: [intPart('Maradék', ans)], sol: (U) => U.powText(a, e, m), hints: [`Először: ${a} mod ${m} = ${A.mod(a, m)}.`, `Kitevő kettőhatványokra: ${e} = ${A.modPow(a, e, m).parts.map((p) => p.p).join(' + ')}. Négyzetre emelésenként redukálj!`] };
  });

  const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
  def('szam-rsa', 'szam', 'RSA kulcs és kódolás', (r) => {
    const p = r.pick(PRIMES); let q; do { q = r.pick(PRIMES); } while (q === p);
    const phi = (p - 1) * (q - 1);
    let e; do { e = r.int(3, 70); } while (A.gcd(e, phi) !== 1);
    const R = A.rsa(p, q, e), M = r.int(2, Math.min(R.N - 1, 99)), Cc = A.modPow(M, e, R.N).result;
    return {
      q: `Egy RSA-kódban p = ${p}, q = ${q}, e = ${e}.<br>a) Mi a titkos kulcs (N; d)?<br>b) Mi lesz ${HU.a(M)} ${M} üzenet nyilvános kulccsal kódolt alakja?`,
      parts: [intPart('a) d =', R.d), intPart('b) kódolt üzenet', Cc)],
      sol: (U) => U.rsaText(p, q, e, M, 'e'), hints: [`N = ${p}·${q}, (p−1)(q−1) = ${phi}.`, `d: ${e}·d ≡ 1 mod (${phi}), 1 ≤ d < ${phi}. Negatív eredményhez add hozzá ${HU.w(phi, 't')}.`, `Kódolás: ${M}^${e} mod N, moduláris hatványozással.`],
    };
  });

  def('szam-euk', 'szam', 'Módosított Euklidesz-táblázat kitöltése', (r) => {
    let a, b; do { a = r.int(20, 160); b = r.int(a + 15, 420); } while (A.extEuclid(a, b).rows.length < 5 || A.extEuclid(a, b).rows.length > 8);
    const e = A.extEuclid(a, b);
    return { q: `Töltse ki a módosított Euklideszi-algoritmus táblázatának x és y oszlopát az (${a}; ${b}) párra! (Alulról felfelé: az utolsó sorban x = 1, y = 0.)`, interactive: { kind: 'euclid', a, b, rows: e.rows }, parts: [], sol: (U) => U.euclidTable(e) + `<p>lnko = ${e.d} = ${a}·${e.x < 0 ? '(' + e.x + ')' : e.x} + ${b}·${e.y < 0 ? '(' + e.y + ')' : e.y}</p>`, hints: ['Lefelé: (a, b) → (b, a mod b).', 'Felfelé: x = az alatta lévő sor y-ja; y = alatta lévő x − ⌊a/b⌋·alatta lévő y.'] };
  });

  /* ---------- 3. Hálózati folyamok ---------- */
  def('folyam-vagas', 'folyam', 'Vágás értéke', (r) => {
    const g = randNet(r), inner = Object.keys(g.pos).filter((n) => n !== 's' && n !== 't');
    const X = ['s', ...r.shuffle(inner).slice(0, r.int(1, Math.min(4, inner.length - 1)))].sort((a, b) => (a === 's' ? -1 : b === 's' ? 1 : a < b ? -1 : 1));
    const cv = A.cutValue(g.edges, X);
    return { q: `Számítsa ki az (${X.join(', ')}) vágás értékét az ábrán látható hálózatban!`, graph: g, parts: [intPart('A vágás értéke', cv.value)], sol: () => `Az X = {${X.join(', ')}} halmazból KILÉPŐ élek: ${cv.edges.map((e) => `(${e[0]},${e[1]}) ${e[2]}`).join(', ')}.<br>Értéke: ${cv.edges.map((e) => e[2]).join(' + ')} = <b>${cv.value}</b>. (Az X-be belépő élek nem számítanak.)`, hints: ['Csak az X-ből kifelé mutató élek kapacitását add össze.'], gopts: { nodeCls: Object.fromEntries(X.map((n) => [n, 'inX'])) } };
  });

  def('folyam-max', 'folyam', 'Maximális folyam és minimális vágás', (r) => {
    const g = randNet(r), nodes = Object.keys(g.pos), ff = A.fordFulkerson(nodes, g.edges, 's', 't');
    return {
      q: 'A Ford–Fulkerson algoritmussal határozza meg a maximális folyam értékét, és adjon meg egy minimális vágást!', graph: g,
      parts: [intPart('Max. folyam értéke', ff.value), { label: 'Minimális vágás X (pontok vesszővel, s-sel együtt)', type: 'set', show: ff.cut.join(', '), validate: (raw) => { const X = String(raw).split(/[^A-Za-z]+/).filter(Boolean); if (!X.includes('s') || X.includes('t')) return { ok: false, msg: 's ∈ X, t ∉ X kell' }; if (X.some((x) => !g.pos[x])) throw new Error('Ismeretlen pont'); return { ok: A.cutValue(g.edges, X).value === ff.value }; } }],
      sol: (U) => U.ffText(g), hints: ['Keress javító utat s-ből t-be; előre élen f < c, hátra élen f > 0 kell.', 'Ha nincs több javító út: X = ahova s-ből még javító úton eljutsz.'],
    };
  });

  def('folyam-epit', 'folyam', 'Ford–Fulkerson lépésről lépésre (te választod az utat)', (r) => {
    const g = r() < 0.4 ? { ...G().g35, edges: G().g35.edges.map(([u, v]) => [u, v, r.int(3, 11)]) } : randNet(r);
    return { q: 'Kattints a pontokra s-től t-ig egy javító úton, add meg δ-t, és ismételd, amíg van javító út. Hátra élen is mehetsz (ha azon már van folyam).', interactive: { kind: 'ff', g }, parts: [], sol: (U) => U.ffText(g), hints: ['Előre él: f < c. Hátra él: f > 0.', 'δ = min(előre élek c−f, hátra élek f).'] };
  });

  /* ---------- 4. Gráfok, Prüfer ---------- */
  def('graf-prufer-dek', 'graf', 'Fa a Prüfer-kódból', (r) => {
    const n = r.int(6, 9), code = Array.from({ length: n - 2 }, () => r.int(1, n)).concat([n]);
    const t = A.pruferDecode(code);
    return { q: `A tanult módszerrel adja meg a fát az 1, …, ${n} pontokon, melynek Prüfer-kódja (${code.join(',')})!`, parts: [{ label: 'A fa élei, pl. (2,1), (9,2), …', type: 'edges', show: t.edges.map(([u, v]) => `(${u},${v})`).join(', '), validate: (raw) => { const es = parseEdges(raw); if (es.length !== n - 1) return { ok: false, msg: `${n - 1} él kell, ${es.length} van` }; return { ok: sameEdgeSet(es, t.edges.map((e) => e.map(String))) }; } }], sol: (U) => U.pruferDecText(code), hints: ['v₁ = a legkisebb szám, ami NEM szerepel a kódban.', 'vᵢ = a legkisebb, ami nem szerepel a (v₁…vᵢ₋₁, uᵢ…uₙ₋₁) sorozatban; él: (uᵢ, vᵢ).'] };
  });

  def('graf-prufer-kod', 'graf', 'Prüfer-kód a fából', (r) => {
    const n = r.int(6, 9), code = Array.from({ length: n - 2 }, () => r.int(1, n)).concat([n]);
    const t = A.pruferDecode(code);
    return { q: `Adja meg az ábrán látható fa Prüfer-kódját! (Az élek: ${r.shuffle(t.edges).map(([u, v]) => `(${u},${v})`).join(', ')}.)`, tree: { n, edges: t.edges }, parts: [{ label: 'Prüfer-kód, pl. 2,9,3,…', type: 'list', show: code.join(','), validate: (raw) => { const c = String(raw).match(/\d+/g) || []; return { ok: c.join(',') === code.join(',') }; } }], sol: (U) => U.pruferEncText(n, t.edges), hints: ['Mindig a legkisebb sorszámú elsőfokú pontot hagyd el, és a SZOMSZÉDJÁT írd fel.', `A kód hossza ${n - 1}, az utolsó tagja ${n}.`] };
  });

  def('graf-fokszam', 'graf', 'Fokszámok és szomszédsági mátrix', (r) => {
    for (let k = 0; k < 500; k++) {
      const n = r.int(7, 12), c = r.int(1, 3), x = r.int(2, n - 1 - c);
      const rest = Array.from({ length: n - 2 }, () => r.int(Math.max(1, n - 5), n - 1));
      const deg = [...rest, x, x + c];
      if (!A.graphical(deg)) continue;
      const s = deg.reduce((a, b) => a + b, 0), zeros = n * n - s;
      const shown = rest.slice().sort((a, b) => a - b).join(',') + `,x,x+${c}`;
      return { q: `Egy ${n} pontú egyszerű gráfban a pontok fokszámai (${shown}). A gráf szomszédsági mátrixában ${zeros} db 0 szerepel. Számítsa ki x értékét!`, parts: [intPart('x =', x)], sol: () => `A mátrix ${n}·${n} = ${n * n} eleméből ${zeros} db 0, tehát ${n * n - zeros} db 1-es van; ez a fokszámok összege (= 2|E|).<br>${rest.reduce((a, b) => a + b, 0)} + x + (x + ${c}) = ${n * n - zeros} → 2x = ${n * n - zeros - rest.reduce((a, b) => a + b, 0) - c} → <b>x = ${x}</b>`, hints: ['Az 1-esek száma a szomszédsági mátrixban = fokszámok összege.', 'A 0-k száma = n² − fokszámösszeg.'] };
    }
  });

  def('graf-kn', 'graf', 'Teljes gráf: Euler-kör, mátrix', (r) => {
    const n = r.int(6, 40), k = r.int(2, n - 3);
    const d1 = n - k, d2 = n - 1, sum = k * d1 + (n - k) * d2;
    const odd = (d1 % 2 ? k : 0) + (d2 % 2 ? n - k : 0);
    return { q: `A K<sub>${n}</sub> gráfban kiválasztunk ${k} pontot, és elhagyjuk a köztük menő összes élt.<br>a) Van-e a maradék gráfban Euler-kör?<br>b) Van-e benne (nem zárt) Euler-út?<br>c) Hány 0 szerepel a szomszédsági mátrixában?`, parts: [yesno('a) Euler-kör?', odd === 0), yesno('b) Euler-út (nem zárt)?', odd === 2), intPart('c) 0-k száma', n * n - sum)], sol: () => `A kiválasztott ${k} pont foka ${n - 1} − ${k - 1} = ${d1}, a többi ${n - k} ponté ${d2}. A gráf összefüggő.<br>Páratlan fokú pontok: ${odd} db → Euler-kör ${odd === 0 ? 'van' : 'nincs'}, Euler-út ${odd === 2 ? 'van' : 'nincs'}.<br>0-k: ${n}² − (${k}·${d1} + ${n - k}·${d2}) = ${n * n} − ${sum} = <b>${n * n - sum}</b>`, hints: ['Kₙ-ben minden pont foka n−1.', 'Euler-kör: minden fok páros; Euler-út: pontosan 2 páratlan fokú pont.'] };
  });

  /* ---------- 5. Logika ---------- */
  def('logika-tabla', 'logika', 'Értéktábla kitöltése (+ DNF)', (r) => {
    const vars = r() < 0.6 ? ['p', 'q', 'r'] : ['p', 'q'];
    const f = formulaWithVars(r, vars, 2);
    return { q: `Töltse ki az értéktáblát! Kattints a cellákra (i/h). A végén a teljes DNF-et is megmutatjuk.<br><span class="mono">${f}</span>`, interactive: { kind: 'tt', f }, parts: [], sol: (U) => U.dnfText(f), hints: ['A → B csak akkor hamis, ha A igaz és B hamis.', 'A ↔ B igaz, ha A és B értéke megegyezik.'] };
  });

  def('logika-kovet', 'logika', 'Helyes-e a következtetés?', (r) => {
    const want = r() < 0.5;
    for (let k = 0; k < 400; k++) {
      const np = r.int(2, 3), prem = Array.from({ length: np }, () => formulaWithVars(r, ['p', 'q', 'r'].slice(0, r.int(2, 3)), 1));
      const concl = r() < 0.5 ? r.pick(['p', 'q', 'r', '¬p', '¬q', '¬r']) : formulaWithVars(r, ['p', 'q', 'r'], 1);
      const e = A.entails(prem, concl);
      if (e.tt.rows.filter((x) => x.vals.slice(0, np).every(Boolean)).length === 0) continue; // ellentmondásos premisszák kihagyva
      if (e.valid !== want) continue;
      return { q: `Helyes-e a következő következtetési szabály?<br><span class="mono">${prem.join(';  ')}  ⊨  ${concl}</span>`, parts: [yesno('Helyes?', e.valid)], sol: (U) => U.entText(prem, concl), hints: ['Keress olyan sort, ahol minden premissza igaz, de a konklúzió hamis.', 'Ha van ilyen sor → nem helyes (ellenpélda). Ha nincs → helyes.'] };
    }
  });

  def('logika-ekv', 'logika', 'Ekvivalensek-e?', (r) => {
    const [f1, f2, eq, why] = r.pick(EQUIV);
    const sw = r() < 0.5;
    return { q: `Ekvivalens-e a két formula?<br><span class="mono">${sw ? f2 : f1}</span> és <span class="mono">${sw ? f1 : f2}</span>`, parts: [yesno('Ekvivalensek?', eq)], sol: (U) => U.eqText(f1, f2) + `<p class="hint">${why}</p>`, hints: ['Írd fel mindkettő értéktábláját ugyanazokra a sorokra.'] };
  });

  def('logika-formal', 'logika', 'Formalizálás', (r) => {
    const it = r.pick(FORMALIZE), opts = r.shuffle([it.ok, ...it.bad]);
    return { q: `Melyik formula fejezi ki a mondatot?<br><b>„${it.s}”</b><br><span class="hint">${it.m}</span>`, parts: [{ label: 'Válassz', type: 'choice', options: opts, show: it.ok, validate: (raw) => ({ ok: A.equivalent(raw, it.ok).eq }) }], sol: (U) => `Helyes: <span class="mono"><b>${it.ok}</b></span>.<br>` + U.ttMini([it.ok, ...it.bad.filter((b) => !A.equivalent(b, it.ok).eq).slice(0, 2)]), hints: ['„A csak akkor, ha B” = A → B (A-ból következik B).', '„Legfeljebb az egyik” = nem mindkettő: ¬(p ∧ q).'] };
  });

  /* ---------- 6. Gráfalgoritmusok ---------- */
  def('algo-dijkstra', 'algo', 'Dijkstra: tippeld meg a következő lépést', (r) => {
    const g = randGraph(r), ns = Object.keys(g.pos).sort(), s = r.pick(ns);
    return { q: `Dijkstra-algoritmus ${art(s)} pontból. Minden iterációban kattints arra a pontra, amelyiket az algoritmus kiveszi S-ből (a legkisebb ideiglenes értékű). A táblázat lépésenként épül.`, interactive: { kind: 'dijkstra', g, s }, parts: [], sol: (U) => U.dijText(g, s), hints: ['Mindig S-ből a legkisebb értékű pontot veszi ki (egyenlőnél ábécérend).', 'Kivétel után a szomszédokat közelíti: ha d(v)+c < d(u), akkor d(u) := d(v)+c.'] };
  });
  def('algo-kruskal', 'algo', 'Kruskal: kattints az élekre sorrendben', (r) => {
    const g = randGraph(r);
    return { q: 'Kruskal-algoritmus: kattints az élekre abban a sorrendben, ahogy az algoritmus hozzáveszi őket (a legkisebb súlyú, kört nem záró él jön). Egyenlő súlyúaknál bármelyik jó.', interactive: { kind: 'kruskal', g }, parts: [], sol: (U) => U.mstText(g, 'kruskal'), hints: ['Súly szerint növekvő sorrend, ami kört zárna, azt kihagyod.'] };
  });
  def('algo-prim', 'algo', 'Prim: kattints az élekre sorrendben', (r) => {
    const g = randGraph(r), s = r.pick(Object.keys(g.pos).sort());
    return { q: `Prim-algoritmus ${art(s)} pontból: kattints az élekre a hozzávétel sorrendjében (mindig a fából kilépő legkisebb súlyú él jön).`, interactive: { kind: 'prim', g, s }, parts: [], sol: (U) => U.mstText(g, 'prim', s), hints: ['Csak olyan él jöhet, aminek PONTOSAN az egyik vége van már a fában.'] };
  });
  def('algo-tav', 'algo', 'Legrövidebb utak hossza', (r) => {
    const g = randGraph(r), ns = Object.keys(g.pos).sort(), s = r.pick(ns), dj = A.dijkstra(ns, g.edges, s, false);
    const t = r.pick(ns.filter((x) => x !== s));
    const kr = A.kruskal(ns, g.edges);
    return { q: `Az ábrán látható gráfban:<br>a) Mekkora a legrövidebb út hossza ${HU.w(s, 'bol')} ${HU.w(t, 'ba')}?<br>b) Mekkora a minimális súlyú feszítőfa összsúlya?`, graph: g, parts: [intPart(`a) d(${s}, ${t}) =`, dj.d[t]), intPart('b) MST súlya', kr.weight)], sol: (U) => U.dijText(g, s) + U.mstText(g, 'kruskal'), hints: ['Dijkstra-táblázattal biztosabb, mint ránézésre.', 'Kruskal: növekvő súly, kört nem zárunk.'] };
  });

  /* ---- összegző lista + vizsga összeállítása ---- */
  function make(id, seed) {
    const g = GEN[id]; const s = seed == null ? Math.floor(Math.random() * 1e9) : seed;
    const r = A.rng(s);
    const p = g.make(r);
    return { ...p, id, seed: s, topic: g.topic, title: g.title };
  }
  // Vizsga: a mintavizsgák szerkezete (6 feladat, pontok), véletlen számokkal
  const EXAM_PLAN = [
    { topic: 'komb', pts: 8, ids: ['komb-szam', 'komb-lotto', 'komb-dij', 'komb-anagramma', 'komb-szetoszt'], n: 2 },
    { topic: 'szam', pts: 9, ids: ['szam-rsa', 'szam-kong', 'szam-pow', 'szam-dio'], n: 2 },
    { topic: 'folyam', pts: 9, ids: ['folyam-max', 'folyam-vagas'], n: 2, fixed: true },
    { topic: 'graf', pts: 6, ids: ['graf-fokszam', 'graf-prufer-dek', 'graf-kn', 'graf-prufer-kod'], n: 2 },
    { topic: 'logika', pts: 9, ids: ['logika-kovet', 'logika-ekv', 'logika-formal'], n: 2 },
    { topic: 'algo', pts: 10, ids: ['algo-tav'], n: 1 },
  ];
  function exam(seed) {
    const r = A.rng(seed);
    return EXAM_PLAN.map((pl) => {
      const ids = pl.fixed ? pl.ids.slice(0, pl.n) : r.shuffle(pl.ids).slice(0, pl.n);
      return { topic: pl.topic, pts: pl.pts, items: ids.map((id) => make(id, r.int(1, 1e9))) };
    });
  }

  const Gen = { GEN, make, exam, EXAM_PLAN, parseEdges, sameEdgeSet, isNone, parseInt2, EQUIV, FORMALIZE };
  if (typeof module !== 'undefined') module.exports = Gen; else root.Gen = Gen;
})(typeof window !== 'undefined' ? window : globalThis);
