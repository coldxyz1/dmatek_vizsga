// Tiszta matek a jelenetekhez – DOM és WebGL nélkül, külön tesztelhető.
export const N = 2080; // = C(65,2) = 64 sor Pascal-háromszög = 32·65 = 2^5·65
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* 1. Pascal-háromszög: i. golyó → (n,k) */
export const triN = new Uint8Array(N), triK = new Uint8Array(N);
{ let i = 0; for (let n = 0; n < 64; n++) for (let k = 0; k <= n; k++) { triN[i] = n; triK[i] = k; i++; } }
export function pascalMod(m) { const o = new Uint8Array(N); for (let i = 0; i < N; i++) { const n = triN[i], k = triK[i]; o[i] = k === 0 || k === n ? 1 % m : (o[i - n] + o[i - n - 1]) % m; } return o; }
export function binom(n, k) { let r = 1n; for (let i = 1n; i <= BigInt(k); i++) r = (r * (BigInt(n) - i + 1n)) / i; return r; }

/* 2. Moduláris inverz */
export function inverse(a, m) { let [r0, r1, x0, x1] = [a, m, 1, 0]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [x0, x1] = [x1, x0 - q * x1]; } return r0 === 1 ? ((x0 % m) + m) % m : null; }

/* 3. Ford–Fulkerson (BFS) + minimális vágás. edges: [u,v,c] indexekkel */
export function maxFlow(n, edges, s, t) {
  const f = edges.map(() => 0); let value = 0;
  const bfs = () => { const par = Array(n).fill(null), seen = new Set([s]), q = [s]; while (q.length) { const u = q.shift(); edges.forEach(([a, b, c], e) => { if (a === u && !seen.has(b) && f[e] < c) { seen.add(b); par[b] = [e, 1, u]; q.push(b); } else if (b === u && !seen.has(a) && f[e] > 0) { seen.add(a); par[a] = [e, -1, u]; q.push(a); } }); } return { par, seen }; };
  for (;;) { const { par, seen } = bfs(); if (!seen.has(t)) { const cut = edges.map(([a, b]) => seen.has(a) && !seen.has(b)); return { value, f, cut, X: seen }; } let d = Infinity; for (let v = t; v !== s; v = par[v][2]) { const [e, k] = par[v]; d = Math.min(d, k > 0 ? edges[e][2] - f[e] : f[e]); } for (let v = t; v !== s; v = par[v][2]) f[par[v][0]] += par[v][1] * d; value += d; }
}

/* 4. Prüfer-kód → fa (lineáris dekódolás), csúcsok 1..n */
export function pruferTree(code) {
  const n = code.length + 2, deg = new Int32Array(n + 1).fill(1); code.forEach((x) => deg[x]++);
  const D = deg.slice(), E = []; let p = 1; while (D[p] !== 1) p++; let leaf = p;
  for (const x of code) { E.push([leaf, x]); if (--D[x] === 1 && x < p) leaf = x; else { p++; while (D[p] !== 1) p++; leaf = p; } }
  E.push([leaf, n]); return { edges: E, deg };
}
export function pruferEncode(n, edges) { const adj = Array.from({ length: n + 1 }, () => new Set()); edges.forEach(([a, b]) => { adj[a].add(b); adj[b].add(a); }); const out = []; let p = 1; while (adj[p].size !== 1) p++; let leaf = p; for (let i = 0; i < n - 2; i++) { const x = [...adj[leaf]][0]; out.push(x); adj[x].delete(leaf); adj[leaf].clear(); if (adj[x].size === 1 && x < p) leaf = x; else { p++; while (p <= n && adj[p].size !== 1) p++; leaf = p; } } return out; }

/* 5. Ítéletlogika: ¬ ∧ ∨ → ↔ (és ! & | -> <->) */
export function parseLogic(src) {
  const s = src.replace(/<->|<=>|⇔/g, '↔').replace(/->|=>|⇒/g, '→').replace(/&&?|\^/g, '∧').replace(/\|\|?/g, '∨').replace(/[!~]/g, '¬').replace(/\s+/g, '');
  let i = 0; const vars = new Set();
  const fail = (m) => { throw new Error(m); };
  const bin = (next, op, fn, right) => () => { let a = next(); while (s[i] === op) { i++; const x = a, y = right ? bin(next, op, fn, right)() : next(); a = (e) => fn(x(e), y(e)); } return a; };
  const atom = () => { const c = s[i]; if (c === undefined) fail('A végéről hiányzik valami.'); if (c === '¬') { i++; const a = atom(); return (e) => !a(e); } if (c === '(') { i++; const a = iff(); if (s[i] !== ')') fail('Hiányzik egy záró zárójel.'); i++; return a; } if (/[a-z]/i.test(c)) { i++; const v = c.toLowerCase(); vars.add(v); return (e) => e[v]; } return fail(`Ezt nem értem: „${c}”`); };
  const and = bin(atom, '∧', (a, b) => a && b), or = bin(and, '∨', (a, b) => a || b), imp = bin(or, '→', (a, b) => !a || b, true), iff = bin(imp, '↔', (a, b) => a === b);
  if (!s) fail('Írj be egy formulát.'); const f = iff(); if (i < s.length) fail(s[i] === ')' ? 'Van egy fölösleges záró zárójel.' : `Ezt nem értem: „${s[i]}”`);
  const V = [...vars].sort(); if (V.length > 5) fail('Legfeljebb 5 változó lehet.');
  const rows = Array.from({ length: 1 << V.length }, (_, m) => { const e = {}; V.forEach((v, b) => (e[v] = !!((m >> b) & 1))); return !!f(e); });
  return { vars: V, rows };
}

/* 6. Úthálózat 40×52 csúccsal, egész élsúlyokkal + Dijkstra kupaccal */
export function cityGraph(cols, rows, seed) {
  const R = rng(seed), n = cols * rows, ph = Array.from({ length: 6 }, () => R() * 6.28);
  const rough = (x, y) => { const v = Math.sin(x * 0.21 + ph[0]) * Math.cos(y * 0.17 + ph[1]) + 0.6 * Math.sin(x * 0.11 + y * 0.29 + ph[2]) + 0.5 * Math.cos(y * 0.41 - x * 0.13 + ph[3]); return Math.min(9, Math.max(1, Math.round(4.6 + 2.9 * v + (R() - 0.5) * 2))); };
  const uf = Int32Array.from({ length: n }, (_, i) => i), find = (a) => { while (uf[a] !== a) a = uf[a] = uf[uf[a]]; return a; };
  const all = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (x + 1 < cols) all.push([i, i + 1]); if (y + 1 < rows) all.push([i, i + cols]); if (x + 1 < cols && y + 1 < rows && R() < 0.35) all.push(R() < 0.5 ? [i, i + cols + 1] : [i + 1, i + cols]); }
  const E = [], skip = []; all.forEach((e) => { if (R() < 0.76) { E.push(e); uf[find(e[0])] = find(e[1]); } else skip.push(e); });
  skip.forEach((e) => { const a = find(e[0]), b = find(e[1]); if (a !== b) { uf[a] = b; E.push(e); } });
  const W = E.map(([a]) => rough(a % cols, (a / cols) | 0)), adj = Array.from({ length: n }, () => []); E.forEach(([a, b], k) => { adj[a].push([b, W[k], k]); adj[b].push([a, W[k], k]); });
  return { n, E, W, adj };
}
export function dijkstra(g, src) {
  const d = new Float64Array(g.n).fill(Infinity), par = new Int32Array(g.n).fill(-1), pe = new Int32Array(g.n).fill(-1), H = [[0, src]]; d[src] = 0;
  const up = (i) => { while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[i], H[c]] = [H[c], H[i]]; i = c; } } return t; };
  while (H.length) { const [du, u] = pop(); if (du > d[u]) continue; for (const [v, w, k] of g.adj[u]) if (du + w < d[v]) { d[v] = du + w; par[v] = u; pe[v] = k; H.push([d[v], v]); up(H.length - 1); } }
  let max = 0; for (const x of d) if (x > max) max = x; return { d, par, pe, max };
}
