// A hét elrendezés. Mindegyik ugyanannak a 2080 golyónak ad célpontot (T), sugarat (TR) és színt (TC).
import { N, rng, gcd, triN, triK, pascalMod, binom, inverse, maxFlow, pruferTree, parseLogic, cityGraph, dijkstra } from './math.js';
import { lin } from './gl.js';
const PAL = { ivory: '#F7F2E7', ink: '#16171D', red: '#E0341F', cobalt: '#1F43C8', yellow: '#FFBE0B', green: '#0B6B50', sky: '#9BD3EC', pink: '#F5A3C4', violet: '#2A1B5E', orange: '#FF7A1A' };
const C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, lin(v)]));
export const hexN = (h) => parseInt(h.slice(1), 16);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ramp = (stops, t) => { t = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1); const i = t | 0; return mix(stops[i], stops[i + 1], t - i); };
const GA = Math.PI * (3 - Math.sqrt(5));
const huA = (n) => { const s = String(n); return s[0] === '5' || (s[0] === '1' && [1, 4, 7].includes(s.length)) ? 'az' : 'a'; };
const FLOOR = (y) => [0, 1, 0, y], WALL = (z) => [0, 0, 1, z];

export function createScenes(S) {
  const { T, TR, set, setCol, delay, setRods } = S; const R = rng(2080);
  const perm = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  const spread = (max) => { for (let i = 0; i < N; i++) delay[i] = R() * max; };

  /* szöveg golyókból: hatszögrács a betűk belsejében, annyi pont, ahány golyó van */
  function textPoints(lines, W) {
    const fs = Math.round(1500 / Math.max(3, ...lines.map((l) => l.length))), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `800 ${fs}px Jost, Futura, "Century Gothic", sans-serif`; x.font = font; const ls = fs * 0.02;
    const wd = lines.map((l) => [...l].reduce((s, ch) => s + x.measureText(ch).width + ls, -ls)); c.width = Math.ceil(Math.max(...wd)) + 40; const lh = fs * 1.02; c.height = Math.ceil(lh * lines.length + fs * 0.35); x.font = font; x.textBaseline = 'alphabetic';
    lines.forEach((l, i) => { let px = (c.width - wd[i]) / 2; for (const ch of l) { x.fillText(ch, px, fs * 1.02 + i * lh); px += x.measureText(ch).width + ls; } });
    const im = x.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, inside = (a, b) => im[((b | 0) * w + (a | 0)) * 4 + 3] > 128;
    const lat = (s) => { const o = []; let row = 0; for (let y = s / 2; y < h; y += s * 0.866, row++) for (let a = (row & 1 ? s : s / 2); a < w; a += s) if (inside(a, y)) o.push([a, y]); return o; };
    let lo = 2, hi = 60; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (lat(m).length >= N) lo = m; else hi = m; }
    let p = lat(lo); const s = lo; const nb = p.map((a) => p.reduce((k, b) => k + (Math.hypot(a[0] - b[0], a[1] - b[1]) < s * 1.1), 0)); const ord = p.map((_, i) => i).sort((a, b) => nb[a] - nb[b]); const drop = new Set(ord.slice(0, p.length - N)); p = p.filter((_, i) => !drop.has(i));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; p.forEach(([a, b]) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
    const k = W / (x1 - x0); return { pts: p.map(([a, b]) => [(a - (x0 + x1) / 2) * k, -(b - (y0 + y1) / 2) * k]), r: s * k * 0.515, h: (y1 - y0) * k };
  }
  function textScene(o) {
    return { ...o, plane: WALL(-0.22), repel: 1, wide: true,
      prep() { const port = S.portrait() && o.lines2, key = port ? 'p' : 'l'; this.c = this.c || {}; return this.c[key] || (this.c[key] = textPoints(port ? o.lines2 : o.lines, o.w)); },
      enter() { const t = this.prep();
        this.size = [o.w + 1, t.h + 1]; const idx = t.pts.map((_, i) => i).sort((a, b) => t.pts[a][0] - t.pts[b][0]);
        idx.forEach((pi, k) => { const i = perm[k], [a, b] = t.pts[pi]; set(i, a, b, 0); TR[i] = t.r; setCol(i, o.color(i, k / N)); delay[i] = (k / N) * 0.55 + R() * 0.18; }); setRods(null); },
      cam: { t: [0, 0, 0], yaw: o.yaw || 0, pitch: o.pitch || 0 }, sway: 1.5 };
  }

  const scenes = [];
  /* 0 – cím */
  scenes.push(textScene({ id: 'cim', bg: '#1F43C8', lines: ['DISZKRÉT'], lines2: ['DISZ', 'KRÉT'], w: 20, yaw: -0.3, pitch: 0.2, color: (i) => { const q = (i * 7919) % 100; return q < 7 ? C.yellow : q < 13 ? C.red : C.ivory; } }));

  /* 1 – Pascal-háromszög modulo m */
  const pas = { id: 'komb', bg: '#FFBE0B', plane: WALL(-0.35), cam: { t: [0, 0, 0], yaw: -0.2, pitch: 0.1 }, size: [20, 18], m: 2, repel: 0.5, sway: 0.8,
    enter(first) { const p = (this.p = pascalMod(this.m)); let on = 0; const st = [C.cobalt, C.red, C.ink, C.ivory];
      for (let i = 0; i < N; i++) { const n = triN[i], k = triK[i], v = p[i]; if (v) on++; set(i, (k - n / 2) * 0.302, (31.5 - n) * 0.262, v ? 0.12 : -0.2); TR[i] = v ? 0.147 : 0.062; setCol(i, v ? (this.m === 2 ? C.cobalt : ramp(st, (v - 1) / (this.m - 2))) : C.ivory); delay[i] = first ? (n / 64) * 0.6 + R() * 0.15 : (n / 64) * 0.25; } setRods(null); this.on = on; },
    pick(i) { return `C(${triN[i]}, ${triK[i]}) = ${binom(triN[i], triK[i]).toLocaleString('hu-HU')}`; }, emph: 1 };
  scenes.push(pas);

  /* 2 – Z_2080 a tóruszon: y ↦ (y mod 65, y mod 32); x golyó helye k·x mod 2080 */
  const tor = { id: 'szam', bg: '#F5A3C4', plane: FLOOR(-6.6), cam: { t: [0, -0.4, 0], yaw: 0.5, pitch: 0.62 }, size: [20, 15.5], k: 1, repel: 0.5, sway: 1, spin: 0,
    enter(first) { const g = (this.g = gcd(this.k, N)); this.inv = inverse(this.k, N); this.used = N / g; const ro = 8.9 + (g > 1 ? (g - 1) * Math.min(0.41, 6.4 / g) : 0); this.size = [ro * 2.25, ro * 1.72]; for (let i = 0; i < N; i++) { TR[i] = g > 1 ? 0.2 : 0.205; setCol(i, ramp([C.cobalt, C.sky, C.ivory, C.yellow, C.red, C.violet, C.cobalt], i / N)); if (first) delay[i] = (i / N) * 0.6; else delay[i] = (i / N) * 0.35; } setRods(null); },
    update(t, dt) { if (!S.reduce) this.spin += dt * 0.12; const g = this.g, st = g > 1 ? Math.min(0.41, 6.4 / g) : 0, per = N / g;
      for (let i = 0; i < N; i++) { const y = (this.k * i) % N, u = ((y % 65) / 65) * 6.28318 + this.spin, v = ((y % 32) / 32) * 6.28318 - this.spin * 0.6, j = Math.floor(i / per), rr = 2.55 + j * st, a = 6.1 + rr * Math.cos(v); set(i, a * Math.cos(u), rr * Math.sin(v), a * Math.sin(u)); } },
    pick(i) { const y = (this.k * i) % N; return `${i}. golyó: ${this.k}·${i} ≡ ${y} (mod 2080)`; } };
  scenes.push(tor);

  /* 3 – hálózat: Mintavizsga 1., 3. feladat. Minden kapacitásegység egy sáv, minden folyamegység egy golyósor. */
  const ids = ['D', 'A', 'B', 'C', 's', 'I', 't', 'E', 'F', 'G', 'H'], NP = { D: [40, 210], A: [210, 60], B: [380, 60], C: [540, 60], s: [210, 210], I: [380, 210], t: [540, 210], E: [720, 210], F: [210, 355], G: [380, 355], H: [540, 355] };
  const raw = [['s', 'A', 8], ['s', 'D', 7], ['s', 'I', 9], ['s', 'F', 2], ['s', 'G', 3], ['D', 'A', 7], ['D', 'F', 6], ['A', 'B', 10], ['A', 'I', 6], ['I', 'B', 3], ['B', 'C', 5], ['C', 't', 10], ['C', 'E', 6], ['I', 't', 3], ['I', 'G', 6], ['F', 'G', 4], ['G', 'H', 11], ['H', 't', 7], ['H', 'E', 5], ['E', 't', 6]];
  const net = { id: 'folyam', bg: '#0B6B50', plane: FLOOR(-0.5), cam: { t: [0, 0, 0.2], yaw: 0, pitch: 0.98 }, size: [20.4, 12.5], repel: 0, sway: 0.5, rigid: true, closed: new Set(), ids, raw,
    P: ids.map((k) => [(NP[k][0] - 380) / 36, 0.12, (NP[k][1] - 208) / 30]), phase: 0,
    enter() { const E = raw.map(([a, b, c], e) => [ids.indexOf(a), ids.indexOf(b), this.closed.has(e) ? 0 : c]); this.r = maxFlow(11, E, 4, 6); const P = this.P, rods = []; this.lanes = []; this.mid = [];
      raw.forEach(([, , c], e) => { const a = P[E[e][0]], b = P[E[e][1]], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, in0 = 0.5; this.mid.push([(a[0] + b[0]) / 2, 0.3, (a[2] + b[2]) / 2]);
        for (let j = 0; j < c; j++) { const o = (j - (c - 1) / 2) * 0.15, A = [a[0] + ux * in0 - uz * o, 0, a[2] + uz * in0 + ux * o], B = [b[0] - ux * in0 - uz * o, 0, b[2] - uz * in0 + ux * o], on = j < this.r.f[e], shut = this.closed.has(e), cut = this.r.cut[e] && !shut;
          rods.push({ a: A, b: B, r: shut ? 0.018 : cut ? 0.05 : 0.026, c: shut ? hexN('#0A4837') : cut ? hexN(PAL.red) : hexN('#3E9C80'), d: 0.5 + R() * 0.3 }); if (on) this.lanes.push([A, B, L - 2 * in0, cut]); } });
      raw.forEach(([, , c], e) => { const a = P[E[e][0]], b = P[E[e][1]], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, w = Math.max(0.22, c * 0.078), q = L - 0.72, tip = [a[0] + ux * q, 0.13, a[2] + uz * q]; for (const sg of [-1, 1]) rods.push({ a: tip, b: [tip[0] - ux * 0.34 - uz * w * sg, 0.13, tip[2] - uz * 0.34 + ux * w * sg], r: 0.045, c: this.closed.has(e) ? hexN('#0A4837') : hexN(PAL.yellow), d: 0.9 }); }); // nyílhegyek
      setRods(rods); const tot = this.lanes.reduce((s, l) => s + l[2], 0), nb = N - 11, sp = Math.max(0.142, tot / nb); this.asg = []; let i = 11;
      this.lanes.forEach(([A, B, L, cut], l) => { const n = Math.min(nb - (i - 11), Math.floor(L / sp)); for (let q = 0; q < n; q++) { this.asg.push([i, l, q / n]); TR[i] = 0.068; setCol(i, cut ? C.yellow : C.ivory); delay[i] = R() * 0.5; i++; } });
      this.spare = N - i; let base = 1; while ((base * (base + 1) * (2 * base + 1)) / 6 < this.spare) base++; // a maradék négyzet alapú gúlában várakozik
      for (let lv = 0, m = base; m > 0 && i < N; m--, lv++) for (let q = 0; q < m * m && i < N; q++, i++) { set(i, 7.4 + ((q % m) - (m - 1) / 2) * 0.2, -0.4 + lv * 0.1414, 6.6 + (((q / m) | 0) - (m - 1) / 2) * 0.2); TR[i] = 0.1; setCol(i, C.sky); delay[i] = 0.2 + lv * 0.05 + R() * 0.2; }
      for (let q = 0; q < 11; q++) { set(q, ...P[q]); TR[q] = 0.62; setCol(q, ids[q] === 's' || ids[q] === 't' ? C.yellow : this.r.X.has(q) ? C.sky : C.ivory); delay[q] = q * 0.03; } },
    update(t, dt) { if (!S.reduce) this.phase += dt * 1.15; for (const [i, l, q] of this.asg) { const [A, B, L] = this.lanes[l]; const f = (q + this.phase / L + l * 0.37) % 1; set(i, A[0] + (B[0] - A[0]) * f, 0.05, A[2] + (B[2] - A[2]) * f); } },
    hit(ray) { const t = -ray.o[1] / ray.d[1], x = ray.o[0] + ray.d[0] * t, z = ray.o[2] + ray.d[2] * t; let best = -1, bd = 0.95; raw.forEach(([a, b], e) => { const A = this.P[ids.indexOf(a)], B = this.P[ids.indexOf(b)], dx = B[0] - A[0], dz = B[2] - A[2], q = Math.min(0.85, Math.max(0.15, ((x - A[0]) * dx + (z - A[2]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - A[0] - dx * q, z - A[2] - dz * q); if (d < bd) { bd = d; best = e; } }); return best; },
    click(i, ray) { const e = this.hit(ray); if (e < 0) return false; if (this.closed.has(e)) this.closed.delete(e); else this.closed.add(e); return true; },
    hover(ray) { const e = this.hit(ray); if (e < 0) return null; const [a, b, c] = raw[e]; return { p: this.mid[e], text: this.closed.has(e) ? `${a} → ${b}: lezárva` : `${a} → ${b}: ${this.r.f[e]}/${c}` }; } };
  scenes.push(net);

  /* 4 – véletlen címkézett fa Prüfer-kódból, élő erő-elrendezéssel (Random Vertex Sampling, Gove 2019) */
  const tree = { id: 'graf', bg: '#9BD3EC', plane: FLOOR(-9), cam: { t: [0, 0, 0], yaw: 0.4, pitch: 0.16 }, size: [20, 19.4], repel: 0.7, sway: 1.2, seed: 1, orbit: 0.09,
    enter(first) { if (!this.X || !first) this.build(); const mx = 8; for (let i = 0; i < N; i++) { const d = this.deg[i + 1]; TR[i] = d === 1 ? 0.072 : 0.055 + Math.min(d, mx) * 0.026; setCol(i, d === 1 ? C.ivory : ramp([C.yellow, C.orange, C.red, C.red], (d - 2) / 4)); delay[i] = Math.min(0.8, this.dep[i] * 0.012); } this.put(); setRods(this.E.map(([a, b]) => ({ i: a - 1, j: b - 1, r: 0.03, c: hexN(PAL.ink), d: 0.75 + Math.max(this.dep[a - 1], this.dep[b - 1]) * 0.012 }))); this.heat = first ? 0.5 : 1; },
    build() { const r = rng(this.seed * 7717 + 13); this.code = Array.from({ length: N - 2 }, () => 1 + Math.floor(r() * N)); const { edges, deg } = pruferTree(this.code); this.E = edges; this.deg = deg; this.leaves = deg.reduce((s, d, i) => s + (i > 0 && d === 1), 0);
      const adj = Array.from({ length: N }, () => []); edges.forEach(([a, b]) => { adj[a - 1].push(b - 1); adj[b - 1].push(a - 1); });
      const bfs = (s) => { const d = new Int32Array(N).fill(-1), par = new Int32Array(N).fill(-1), q = [s]; d[s] = 0; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) { d[v] = d[q[h]] + 1; par[v] = q[h]; q.push(v); } return { d, par, q }; };
      const a = bfs(0).q[N - 1], b = bfs(a); let c = b.q[N - 1]; this.diam = b.d[c]; for (let i = 0; i < this.diam >> 1; i++) c = b.par[c]; const { d, par, q } = bfs(c); this.dep = d; const X = (this.X = new Float32Array(N * 3)), V = (this.V = new Float32Array(N * 3)); V.fill(0); const dir = new Float32Array(N * 3);
      for (let h = 1; h < N; h++) { const i = q[h], p = par[i]; let x = dir[p * 3] * 1.1 + (r() - 0.5) * 1.7, y = dir[p * 3 + 1] * 1.1 + (r() - 0.5) * 1.7, z = dir[p * 3 + 2] * 1.1 + (r() - 0.5) * 1.7; const l = Math.hypot(x, y, z) || 1; dir[i * 3] = x / l; dir[i * 3 + 1] = y / l; dir[i * 3 + 2] = z / l; for (let k = 0; k < 3; k++) X[i * 3 + k] = X[p * 3 + k] + dir[i * 3 + k] * 0.45; }
      for (let i = 0; i < 90; i++) this.step(1 - i / 140, r); this.r = r; },
    step(heat, r) { const X = this.X, V = this.V, n = N, K = 26, ch = 1.7 * heat; for (let i = 0; i < n; i++) { const a = i * 3; let fx = 0, fy = 0, fz = 0; for (let s = 0; s < K; s++) { const b = ((r() * n) | 0) * 3; const x = X[a] - X[b], y = X[a + 1] - X[b + 1], z = X[a + 2] - X[b + 2], q = x * x + y * y + z * z + 0.25; const w = ch / q; fx += x * w; fy += y * w; fz += z * w; } V[a] += fx * 0.05 - X[a] * 0.0035 * heat; V[a + 1] += fy * 0.05 - X[a + 1] * 0.0035 * heat; V[a + 2] += fz * 0.05 - X[a + 2] * 0.0035 * heat; }
      for (let it = 0; it < 2; it++) for (const [p, q] of this.E) { const a = (p - 1) * 3, b = (q - 1) * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], l = Math.hypot(x, y, z) || 0.01, w = ((l - 0.52) / l) * 0.24, ma = 1 / this.deg[p], mb = 1 / this.deg[q], s = w / (ma + mb); V[a] += x * s * ma; V[a + 1] += y * s * ma; V[a + 2] += z * s * ma; V[b] -= x * s * mb; V[b + 1] -= y * s * mb; V[b + 2] -= z * s * mb; }
      for (let i = 0; i < n * 3; i++) { V[i] *= 0.62; X[i] += V[i]; } },
    put() { const X = this.X; let m = 0; const rs = []; for (let i = 0; i < N; i += 4) rs.push(Math.hypot(X[i * 3], X[i * 3 + 1], X[i * 3 + 2])); rs.sort((a, b) => a - b); m = rs[(rs.length * 0.97) | 0]; const k = (this.k = this.k ? this.k + (8.2 / m - this.k) * 0.1 : 8.2 / m); for (let i = 0; i < N; i++) set(i, X[i * 3] * k, X[i * 3 + 1] * k, X[i * 3 + 2] * k); },
    update(t, dt) { if (this.heat > 0.05) { this.heat *= 0.985; this.step(this.heat * 0.6, this.r); this.put(); } },
    pick(i) { const d = this.deg[i + 1]; return `${i + 1}. csúcs: fokszám ${d}, ${d === 1 ? 'nincs a kódban' : `a kódban ${d - 1}-szer`.replace(/([368]|10|20)-szer/, '$1-szor').replace('5-szer', '5-ször')}`; }, emph: 1 };
  scenes.push(tree);

  /* 5 – igazságtábla mint n-dimenziós kocka: 2080/2^n golyó minden csúcson */
  const cube = { id: 'logika', bg: '#D8311C', plane: FLOOR(-8.2), cam: { t: [0, 0, 0], yaw: 0.5, pitch: 0.2 }, size: [17, 16.5], repel: 0.5, sway: 1, src: '(p → q) ∧ (r → s)', ang: 0.6,
    enter(first) { const f = (this.f = parseLogic(this.src)), n = f.vars.length, M = f.rows.length, per = N / M; this.per = per; this.trues = f.rows.filter(Boolean).length; const rb = n >= 5 ? 0.125 : 0.135, sh = (x) => x * Math.sqrt((per - 1) / 3.1); this.rad = [sh(0.055), sh(rb)];
      for (let i = 0; i < N; i++) { const v = i % M, on = f.rows[v]; TR[i] = on ? rb : 0.055; setCol(i, on ? C.yellow : C.ink); delay[i] = first ? R() * 0.5 : v * 0.02; }
      const rods = []; for (let v = 0; v < M; v++) for (let b = 0; b < n; b++) if (!((v >> b) & 1)) rods.push({ i: v, j: v | (1 << b), r: 0.045, c: hexN(PAL.ivory), d: 0.7 + v * 0.02 }); setRods(rods); this.update(0, 0); },
    update(t, dt) { if (!S.reduce) this.ang += dt * 0.22; const f = this.f, n = f.vars.length, M = f.rows.length, a = this.ang, H = n <= 2 ? 3.4 : 3.1; this.C = this.C || []; const rot = (p, i, j, th) => { const c = Math.cos(th), s = Math.sin(th), x = p[i], y = p[j]; p[i] = x * c - y * s; p[j] = x * s + y * c; };
      for (let v = 0; v < M; v++) { const p = [0, 0, 0, 0, 0]; for (let b = 0; b < n; b++) p[b] = (v >> b) & 1 ? 1 : -1; if (n >= 4) { rot(p, 0, 3, a); rot(p, 1, 3, a * 0.6); } if (n >= 5) { rot(p, 2, 4, a * 0.8); rot(p, 0, 4, a * 0.4); } rot(p, 0, 2, a * 0.5); let k = 1; if (n >= 5) k *= 5.5 / (5.5 - p[4]); if (n >= 4) k *= (n >= 5 ? 5 : 3) / ((n >= 5 ? 5 : 3) - p[3] * (n >= 5 ? k : 1)); const s = H * k * (n >= 5 ? 1.05 : n === 4 ? 0.92 : 1.05); this.C[v] = [p[0] * s, p[1] * s, p[2] * s, k]; }
      for (let i = 0; i < N; i++) { const v = i % M, q = (i / M) | 0, on = f.rows[v], c = this.C[v], rb = this.rad[on ? 1 : 0], r = q ? rb : 0, y = 1 - (2 * (q - 0.5)) / Math.max(1, this.per - 1), h = Math.sqrt(Math.max(0, 1 - y * y)), th = q * GA + a; set(i, c[0] + r * h * Math.cos(th), c[1] + r * y, c[2] + r * h * Math.sin(th)); } },
    pick(i) { const f = this.f, v = i % f.rows.length; return f.vars.map((x, b) => `${x} = ${(v >> b) & 1 ? 'i' : 'h'}`).join(', ') + ` → ${f.rows[v] ? 'igaz' : 'hamis'}`; } };
  scenes.push(cube);

  /* 6 – Dijkstra: 2080 kereszteződés, a magasság a kezdőponttól mért távolság */
  const CW = 52, CH = 40, city = cityGraph(CW, CH, 7), jit = Array.from({ length: N }, () => [(R() - 0.5) * 0.2, (R() - 0.5) * 0.2]);
  const dij = { id: 'algo', bg: '#2A1B5E', plane: FLOOR(-3.4), cam: { t: [0, -0.6, 0.4], yaw: 0.42, pitch: 0.72 }, size: [24.6, 15.5], repel: 0, sway: 0.8, src: CW * 23 + 20, wave: 0, city, path: null,
    enter(first) { this.r = dijkstra(city, this.src); this.wave = S.reduce ? 1e9 : -14; this.path = null; const inT = new Uint8Array(city.E.length); this.r.pe.forEach((e) => { if (e >= 0) inT[e] = 1; }); this.inT = inT;
      setRods(city.E.map(([a, b], e) => ({ i: a, j: b, r: inT[e] ? 0.036 : 0.012, c: inT[e] ? hexN('#C9B8FF') : hexN('#6A57B0'), d: first ? 0.7 + R() * 0.4 : 0 })), !first); for (let i = 0; i < N; i++) delay[i] = first ? R() * 0.5 : 0; this.update(0, 0); },
    update(t, dt) { const { d, max } = this.r; this.wave += dt * 62; if (this.wave > max + 200 && !S.reduce) this.wave = max + 200; const w = this.wave, st = [C.ivory, C.yellow, C.orange, C.red, C.pink, C.sky];
      for (let i = 0; i < N; i++) { const x = ((i % CW) - (CW - 1) / 2) * 0.41 + jit[i][0], z = (((i / CW) | 0) - (CH - 1) / 2) * 0.41 + jit[i][1], q = w - d[i]; let y = -2.9, r = 0.07, c = C.violet;
        if (q > 0) { const e = Math.min(1, q / 26), p = Math.exp(-((q - 7) * (q - 7)) / 60); y = -2.9 + (d[i] / max) * 5 * e + p * 0.9; r = 0.122 + p * 0.1; c = mix(ramp(st, d[i] / max), C.ivory, p * 0.8); } else { c = [0.09, 0.055, 0.24]; }
        if (i === this.src) { r = 0.36; c = C.ivory; } set(i, x, y, z); TR[i] = r; setCol(i, c); } const L = S.rodList; if (L && L.length === city.E.length) { const on = hexN('#C9B8FF'), off = hexN('#4A3A8C'), P = this.pe; for (let e = 0; e < L.length; e++) if (this.inT[e]) { const q = city.E[e], a = Math.max(d[q[0]], d[q[1]]) < w; L[e].r = a ? 0.036 : 0.012; L[e].c = a ? on : off; } if (P) for (const e of P) { L[e].r = 0.1; L[e].c = hexN(PAL.ivory); } }
      if (this.path) for (const i of this.path) { TR[i] = Math.max(TR[i], 0.2); setCol(i, C.ivory); } },
    pathTo(i) { if (i === this.cur) return; this.cur = i; if (S.rodList) { this.pe = []; this.path = null; if (i >= 0 && this.r.d[i] < this.wave) { this.path = []; let v = i; while (v >= 0) { this.path.push(v); const e = this.r.pe[v]; if (e >= 0) this.pe.push(e); v = this.r.par[v]; } } } },
    pick(i) { this.pathTo(i); return this.r.d[i] < this.wave ? `legrövidebb út ide: ${this.r.d[i]}, ${this.path.length - 1} élen át` : 'ide még nem ért el'; }, unpick() { this.pathTo(-1); },
    click(i) { if (i < 0) return false; this.pe = null; this.cur = -1; this.src = i; return true; } };
  scenes.push(dij);

  /* 7 – jeles */
  const five5 = lin('#D92A17');
  const five = textScene({ id: 'vege', bg: '#EDEFF2', lines: ['5'], w: 9.4, yaw: -0.26, pitch: 0.12, color: () => five5 }); five.wide = false; scenes.push(five);
  return { scenes, pas, tor, net, tree, cube, dij, huA };
}
