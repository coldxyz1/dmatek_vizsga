// 2080 golyó – fő ciklus: rugós fizika, kamera, görgetés, vezérlők.
import { N } from './math.js';
import { createRenderer, lin } from './gl.js';
import { createScenes } from './scenes.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, canvas = $('#c');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = /[?&]still/.test(location.search); // teszt: kézi léptetés
let G = null; try { G = createRenderer(canvas); } catch (e) { console.error(e); }
if (!G) { root.classList.add('nogl'); } else start();

function start() {
  const { pos, col, rods } = G, X = new Float32Array(N * 3), V = new Float32Array(N * 3), T = new Float32Array(N * 3), rad = new Float32Array(N), TR = new Float32Array(N), TC = new Float32Array(N * 3), CC = new Float32Array(N * 3), delay = new Float32Array(N);
  const portrait = () => innerWidth < 860 || innerWidth / innerHeight < 0.95;
  let rodList = null, nextRods = null, rodT = 0, fade = 1, instant = false;
  const S = { T, TR, delay, reduce, portrait, get rodList() { return rodList; }, set(i, x, y, z) { T[i * 3] = x; T[i * 3 + 1] = y; T[i * 3 + 2] = z; }, setCol(i, c) { TC[i * 3] = c[0]; TC[i * 3 + 1] = c[1]; TC[i * 3 + 2] = c[2]; }, setRods(l, now) { if (now) { rodList = l; nextRods = null; rodT = 9; fade = 1; } else { nextRods = l; instant = !rodList; if (!rodList) { rodList = l; nextRods = null; rodT = 0; fade = 1; } else nextRods = l || []; } } };
  const D = createScenes(S), scenes = D.scenes, secs = scenes.map((s) => document.getElementById(s.id));
  let cur = -1, tScene = 0, clock = 0, hoverI = -1;
  const cam = { t: [0, 0, 0], yaw: 0, pitch: 0, dist: 40, fov: 0.5, cx: 0, cy: 0 }, plane = [0, 0, 1, -0.2], bg = lin(scenes[0].bg).slice(), aim = {};
  const orbit = { x: 0, y: 0, vx: 0 }, ptr = { x: 0, y: 0, on: false, sx: 0, sy: 0 };
  const seed = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < N; i++) { X[i * 3] = (seed(i) - 0.5) * 24; X[i * 3 + 1] = 12 + seed(i + 5e3) * 22; X[i * 3 + 2] = 1 + seed(i + 9e3) * 6; }

  function frameCam(s) {
    const p = portrait(), a = canvas.width / canvas.height, Th = Math.tan(cam.fov / 2); let hf, wf, cx, cy;
    const sec = secs[scenes.indexOf(s)], panel = sec && sec.firstElementChild;
    if (p && panel) { const top = 54, bot = Math.max(top + 110, panel.querySelector(s.wide ? 'h1' : 'h2').offsetTop - 14), H = innerHeight; hf = ((bot - top) / H) * 0.94; wf = 0.93; cx = s.wide ? 0.03 : 0; cy = 1 - (top + bot) / H; }
    else if (s.wide) { hf = p ? 0.5 : 0.66; wf = p ? 0.9 : 0.94; cx = p ? 0.03 : 0.045; cy = p ? 0.3 : 0.17; } else if (p) { hf = 0.46; wf = 0.94; cx = 0; cy = 0.44; } else { hf = 0.86; wf = 0.55; cx = 0.35; cy = -0.01; }
    const [w, h] = s.size; aim.dist = Math.max(h / (2 * Th * hf), w / (2 * Th * a * wf)); aim.cx = cx; aim.cy = cy; aim.t = s.cam.t; aim.yaw = s.cam.yaw; aim.pitch = s.cam.pitch; aim.plane = s.plane; aim.bg = lin(s.bg);
  }
  function go(k) {
    if (k === cur) return; const first = cur < 0; if (cur >= 0 && scenes[cur].unpick) scenes[cur].unpick(); cur = k; tScene = 0; hoverI = -1; tip(null); orbit.x = orbit.y = 0; const s = scenes[k];
    s.enter(true); frameCam(s); root.style.setProperty('--bg', s.bg); $('meta[name=theme-color]').content = s.bg; root.dataset.scene = s.id;
    secs.forEach((e, i) => e.classList.toggle('on', i === k)); $$('nav a').forEach((a) => (a.getAttribute('href') === '#' + s.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); readouts(s);
    if (first || reduce) { Object.assign(cam, { dist: aim.dist * (reduce ? 1 : 1.12), cx: aim.cx, cy: aim.cy, yaw: aim.yaw, pitch: aim.pitch, t: aim.t.slice() }); for (let i = 0; i < 4; i++) plane[i] = aim.plane[i]; for (let i = 0; i < 3; i++) bg[i] = aim.bg[i]; }
    if (!first && !reduce) for (let i = 0; i < N; i++) { const a = i * 3, j = seed(i + k * 31); V[a] += (X[a + 1] * 0.5 + (j - 0.5) * 9) * 0.8; V[a + 1] += (-X[a] * 0.5 + (seed(i + 77) - 0.4) * 9) * 0.8; V[a + 2] += seed(i + 99) * 12; }
  }
  function relayout() { const s = scenes[cur]; tScene = 0; s.enter(false); frameCam(s); readouts(s); }

  /* ---- fizika ---- */
  function physics(dt) {
    const s = scenes[cur]; clock += dt; tScene += dt; if (s.update) s.update(clock, dt); const w = reduce ? 40 : 8.5, z = reduce ? 1 : 0.74, kk = w * w, dd = 2 * z * w, rg = s.rigid && tScene > 1.5 ? Math.min(1, (tScene - 1.5) * 1.2) : 0, ec = 1 - Math.exp(-dt * 7), er = 1 - Math.exp(-dt * 9);
    let ro = null, rd; if (ptr.on && s.repel) { const r = G.ray(cam, ptr.x, ptr.y); ro = r.o; rd = r.d; }
    for (let i = 0; i < N; i++) {
      const a = i * 3, live = tScene > delay[i] || reduce; let fx = 0, fy = 0, fz = 0;
      if (live) { fx = (T[a] - X[a]) * kk; fy = (T[a + 1] - X[a + 1]) * kk; fz = (T[a + 2] - X[a + 2]) * kk; }
      const dq = live ? dd : 1.2; fx -= V[a] * dq; fy -= V[a + 1] * dq; fz -= V[a + 2] * dq;
      if (ro) { const px = X[a] - ro[0], py = X[a + 1] - ro[1], pz = X[a + 2] - ro[2], t = px * rd[0] + py * rd[1] + pz * rd[2], qx = px - rd[0] * t, qy = py - rd[1] * t, qz = pz - rd[2] * t, q = Math.sqrt(qx * qx + qy * qy + qz * qz) + 1e-4, Rr = 1.9 * s.repel; if (q < Rr) { const g = (1 - q / Rr) * 330 * s.repel; fx += (qx / q) * g - rd[0] * g * 0.7; fy += (qy / q) * g - rd[1] * g * 0.7; fz += (qz / q) * g - rd[2] * g * 0.7; } }
      V[a] += fx * dt; V[a + 1] += fy * dt; V[a + 2] += fz * dt; X[a] += V[a] * dt; X[a + 1] += V[a + 1] * dt; X[a + 2] += V[a + 2] * dt;
      if (rg) for (let k = 0; k < 3; k++) X[a + k] += (T[a + k] - X[a + k]) * rg;
      if (live) { rad[i] += (TR[i] - rad[i]) * er; for (let k = 0; k < 3; k++) CC[a + k] += (TC[a + k] - CC[a + k]) * ec; } else if (rad[i] < 0.02) rad[i] = TR[i] * 0.9;
    }
    if (nextRods) { fade -= dt * 4.5; if (fade <= 0) { rodList = nextRods.length ? nextRods : null; nextRods = null; rodT = tScene; fade = 1; } } else rodT += dt;
    const L = (k) => 1 - Math.exp(-dt * k), c = L(3.4), m = reduce ? 1 : c; const sway = reduce ? 0 : s.sway || 0;
    orbit.x += orbit.vx; orbit.vx *= Math.exp(-dt * 5); if (s.orbit && !reduce) orbit.x += s.orbit * dt;
    cam.yaw += (aim.yaw + orbit.x + ptr.sx * 0.13 * sway - cam.yaw) * L(5); cam.pitch += (Math.min(1.35, Math.max(-0.05, aim.pitch + orbit.y - ptr.sy * 0.08 * sway)) - cam.pitch) * L(5);
    cam.dist += (aim.dist - cam.dist) * m; cam.cx += (aim.cx - cam.cx) * m; cam.cy += (aim.cy - cam.cy) * m; for (let k = 0; k < 3; k++) { cam.t[k] += (aim.t[k] - cam.t[k]) * m; bg[k] += (aim.bg[k] - bg[k]) * (reduce ? 1 : L(4.5)); }
    for (let k = 0; k < 4; k++) plane[k] += (aim.plane[k] - plane[k]) * m; const pl = Math.hypot(plane[0], plane[1], plane[2]) || 1; for (let k = 0; k < 3; k++) plane[k] /= pl;
  }
  function render() {
    for (let i = 0; i < N; i++) { const a = i * 3, b = i * 4; pos[b] = X[a]; pos[b + 1] = X[a + 1]; pos[b + 2] = X[a + 2]; pos[b + 3] = i === hoverI ? rad[i] * 1.6 : rad[i]; col[b] = CC[a]; col[b + 1] = CC[a + 1]; col[b + 2] = CC[a + 2]; col[b + 3] = 1; }
    let n = 0; if (rodList) for (const q of rodList) { if (n >= G.MAXR) break; const g = reduce ? 1 : Math.min(1, Math.max(0, (rodT - q.d) * 3)); if (g <= 0) continue; const e = 1 - (1 - g) ** 3, o = n * 8; let A = q.a, B = q.b, ax, ay, az, bx, by, bz; if (A) { [ax, ay, az] = A; [bx, by, bz] = B; } else { const i = q.i * 3, j = q.j * 3; ax = X[i]; ay = X[i + 1]; az = X[i + 2]; bx = X[j]; by = X[j + 1]; bz = X[j + 2]; }
      rods[o] = ax; rods[o + 1] = ay; rods[o + 2] = az; rods[o + 3] = q.r * fade; rods[o + 4] = ax + (bx - ax) * e; rods[o + 5] = ay + (by - ay) * e; rods[o + 6] = az + (bz - az) * e; rods[o + 7] = q.c; n++; }
    G.draw(cam, plane, bg, n); overlay();
  }

  /* ---- feliratok a 3D fölött ---- */
  const tipEl = $('#tip'), labels = $('#labels'), nodeL = D.net.ids.map((x) => { const e = document.createElement('b'); e.textContent = x; labels.append(e); return e; }), edgeL = D.net.raw.map(() => { const e = document.createElement('span'); labels.append(e); return e; });
  let tipAt = null; function tip(o) { tipAt = o; tipEl.hidden = !o; if (o) tipEl.textContent = o.text; }
  const place = (e, p) => { const q = G.project(cam, p); e.style.transform = `translate(-50%,-50%) translate(${((q[0] + 1) / 2) * innerWidth}px,${((1 - q[1]) / 2) * innerHeight}px)`; };
  function overlay() {
    const f = scenes[cur] === D.net && tScene > 0.9; labels.classList.toggle('on', f); if (scenes[cur] === D.net) { nodeL.forEach((e, i) => place(e, [D.net.P[i][0], 0.5, D.net.P[i][2] + 0.1])); edgeL.forEach((e, i) => { place(e, D.net.mid[i]); }); }
    if (tipAt) { const p = tipAt.p || [X[hoverI * 3], X[hoverI * 3 + 1], X[hoverI * 3 + 2]], q = G.project(cam, p), w = tipEl.offsetWidth / 2 + 10; tipEl.style.transform = `translate(-50%,-100%) translate(${Math.min(innerWidth - w, Math.max(w, ((q[0] + 1) / 2) * innerWidth))}px,${((1 - q[1]) / 2) * innerHeight - 18}px)`; }
  }

  /* ---- kiolvasások ---- */
  const nf = (x) => x.toLocaleString('hu-HU');
  function readouts(s) {
    if (s === D.pas) { $('#oPas').innerHTML = `<b>${nf(s.on)}</b> golyó színes a 2080-ból: ennyi <span class="nw">C(n, k)</span> <em>nem</em> osztható ${s.m}-${{ 2: 'vel', 3: 'mal', 4: 'gyel', 5: 'tel', 6: 'tal', 7: 'tel', 8: 'cal', 9: 'cel', 10: 'zel', 11: 'gyel', 12: 'vel' }[s.m]}.`; $('#vPas').textContent = s.m; }
    if (s === D.tor) { $('#vTor').textContent = s.k; $('#oTor').innerHTML = `lnko(${s.k}, 2080) = <b>${s.g}</b>. ${s.g === 1 ? `Mind a 2080 hely foglalt, van inverz: ${s.k}<sup>−1</sup> ≡ ${s.inv} (mod 2080).` : `Csak ${nf(s.used)} hely foglalt, ${s.g} golyó áll egymáson, ezért nincs inverz.`}`; }
    if (s === D.net) { const cut = D.net.raw.map((e, i) => (s.r.cut[i] && !s.closed.has(i) ? e : 0)).filter(Boolean); $('#oNet').innerHTML = `<b>${s.r.value}</b> a maximális folyam${cut.length ? `, és ennyi a piros vágás is: <span class="nw">${cut.map((e) => e[2]).join(' + ')} = ${s.r.value}</span>` : ', mert minden út le van zárva'}.`; $('#bNet').hidden = !s.closed.size; D.net.raw.forEach(([, , c], i) => { edgeL[i].textContent = s.closed.has(i) ? 'zárva' : `${s.r.f[i]}/${c}`; edgeL[i].className = s.closed.has(i) ? 'x' : s.r.cut[i] ? 'cut' : ''; }); }
    if (s === D.tree) $('#oTree').innerHTML = `<b>${nf(s.leaves)}</b> levél, a csúcsok ${((100 * s.leaves) / N).toFixed(1).replace('.', ',')}%-a. A leghosszabb út ${s.diam} él. <span class="code">(${s.code.slice(0, 7).join(', ')}, …)</span>`;
    if (s === D.cube) { const M = s.f.rows.length; $('#oCube').innerHTML = `<b>${s.trues}</b> igaz sor a ${M}-${{ 2: 'ből', 4: 'ből', 8: 'ból', 16: 'ból', 32: 'ből' }[M]}. ${s.trues === M ? 'Tautológia.' : s.trues ? 'Kielégíthető, de nem tautológia.' : 'Kielégíthetetlen (ellentmondás).'}`; }
    if (s === D.dij) $('#oDij').innerHTML = `A legtávolabbi pont <b>${s.r.max}</b> egységre van. ${nf(s.city.E.length)} útból ${nf(N - 1)} marad a legrövidebb utak fájában.`;
  }
  $('#rPas').oninput = (e) => { D.pas.m = +e.target.value; relayout(); };
  $('#rTor').oninput = (e) => { D.tor.k = +e.target.value; relayout(); };
  $$('[data-k]').forEach((b) => (b.onclick = () => { D.tor.k = +b.dataset.k; $('#rTor').value = b.dataset.k; relayout(); }));
  $('#bNet').onclick = () => { D.net.closed.clear(); relayout(); };
  $('#bTree').onclick = () => { D.tree.seed = (Math.random() * 1e6) | 0; relayout(); };
  const inp = $('#iCube'), err = $('#eCube'); const setF = () => { const old = D.cube.src; try { D.cube.src = inp.value; if (scenes[cur] === D.cube) relayout(); err.textContent = ''; inp.removeAttribute('aria-invalid'); } catch (e) { D.cube.src = old; err.textContent = e.message; inp.setAttribute('aria-invalid', 'true'); if (scenes[cur] === D.cube) D.cube.enter(false); } };
  inp.oninput = setF; $$('[data-f]').forEach((b) => (b.onclick = () => { inp.value = b.dataset.f; setF(); }));
  $$('[data-sym]').forEach((b) => { b.onpointerdown = (e) => e.preventDefault(); b.onclick = () => { const a = inp.selectionStart ?? inp.value.length; inp.setRangeText(b.dataset.sym, a, inp.selectionEnd ?? a, 'end'); setF(); }; });
  $('#bDij').onclick = () => { D.dij.click((Math.random() * N) | 0); relayout(); };

  /* ---- mutató ---- */
  const nd = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  function pickAt(x, y) { const r = G.ray(cam, x, y); let best = -1, bs = 1e9; const tol = 0.012 * cam.dist * (portrait() ? 1.6 : 1); for (let i = 0; i < N; i++) { const a = i * 3, px = X[a] - r.o[0], py = X[a + 1] - r.o[1], pz = X[a + 2] - r.o[2], t = px * r.d[0] + py * r.d[1] + pz * r.d[2], q = Math.hypot(px - r.d[0] * t, py - r.d[1] * t, pz - r.d[2] * t) - rad[i]; if (q < tol) { const sc = Math.max(q, 0) * 12 + t; if (sc < bs) { bs = sc; best = i; } } } return [best, r]; }
  function hover(x, y) { const s = scenes[cur]; if (tScene < 0.8) return; const [i, r] = s.hit ? [-1, G.ray(cam, x, y)] : pickAt(x, y); if (s.hover) { const h = s.hover(r); tip(h); canvas.style.cursor = h ? 'pointer' : ''; return; } if (!s.pick) return; if (i === hoverI) return; hoverI = i; if (i < 0) { tip(null); if (s.unpick) s.unpick(); } else tip({ text: s.pick(i) }); canvas.style.cursor = i >= 0 && s.click ? 'pointer' : ''; }
  let drag = null, moved = 0;
  addEventListener('pointermove', (e) => { const [x, y] = nd(e); ptr.x = x; ptr.y = y; if (e.pointerType === 'mouse') { ptr.sx = x; ptr.sy = y; } const over = e.target === canvas; ptr.on = over && !drag; if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); orbit.vx = -dx * 0.0016; orbit.x -= dx * 0.004; if (e.pointerType === 'mouse') orbit.y = Math.min(0.7, Math.max(-0.7, orbit.y + dy * 0.003)); drag = { x: e.clientX, y: e.clientY }; } else if (over && e.pointerType === 'mouse') hover(x, y); else if (!over) { tip(null); hoverI = -1; } }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; moved = 0; const [x, y] = nd(e); ptr.x = x; ptr.y = y; if (e.pointerType !== 'mouse' && scenes[cur].wide) { ptr.on = true; } });
  const up = (e) => { if (drag && moved < 8 && e.type === 'pointerup' && e.target === canvas) { const s = scenes[cur], [x, y] = nd(e), [i, r] = pickAt(x, y); if (s.click && s.click(i, r)) { hoverI = -1; tip(null); relayout(); } else if (e.pointerType !== 'mouse') hover(x, y); else if (s.repel === 1) shock(r); if (e.pointerType !== 'mouse' && s.repel === 1) shock(r); } drag = null; ptr.on = ptr.on && e.pointerType === 'mouse'; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => { ptr.on = false; tip(null); });
  function shock({ o, d }) { for (let i = 0; i < N; i++) { const a = i * 3, p = [X[a] - o[0], X[a + 1] - o[1], X[a + 2] - o[2]], t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], q = p.map((v, k) => v - d[k] * t), l = Math.hypot(...q) + 0.05, f = 95 * Math.exp(-l * l / 14); for (let k = 0; k < 3; k++) V[a + k] += (q[k] / l) * f * (0.5 + seed(i + k) * 0.8) - d[k] * f * (0.3 + seed(i + 40) * 0.7); } }

  /* ---- görgetés, méret, ciklus ---- */
  let scale = 1; function resize() { const dpr = Math.min(devicePixelRatio || 1, portrait() ? 2 : 1.75) * scale; canvas.width = Math.max(1, Math.round(innerWidth * dpr)); canvas.height = Math.max(1, Math.round(innerHeight * dpr)); if (cur >= 0) { const s = scenes[cur]; if (s.lines2) s.enter(false); frameCam(s); } }
  let lastW = 0, lastH = 0; const onSize = () => { if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 110 || !portrait()) { lastW = innerWidth; lastH = innerHeight; resize(); } };
  const which = () => { const m = innerHeight * 0.5; let b = 0, bd = 1e9; secs.forEach((e, i) => { const r = e.getBoundingClientRect(), d = r.top > m ? r.top - m : r.bottom < m ? m - r.bottom : 0; if (d < bd) { bd = d; b = i; } }); return b; };
  addEventListener('scroll', () => go(which()), { passive: true }); addEventListener('resize', onSize);
  let last = 0, slow = 0, cnt = 0; function loop(t) { requestAnimationFrame(loop); if (document.hidden) { last = 0; return; } const raw = last ? (t - last) / 1000 : 1 / 60; last = t; let dt = Math.min(raw, 1 / 20); const n = Math.max(1, Math.ceil(dt / (1 / 90))); for (let i = 0; i < n; i++) physics(dt / n); render(); if (raw < 0.25) { slow += raw; if (++cnt === 45) { if (slow / cnt > 0.024 && scale > 0.5) { scale *= 0.8; resize(); } slow = cnt = 0; } } }
  window.__g = { step(sec, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) physics(dt); render(); }, go, D, cam, pickAt, hover, X, T, rad, project: (p) => G.project(cam, p), get cur() { return cur; }, get err() { return G.gl.getError(); }, get rods() { return rodList ? rodList.length : 0; }, shock: (x, y) => shock(G.ray(cam, x, y)), ptr };
  const boot = () => { onSize(); go(which()); root.classList.add('ready'); if (still) __g.step(0.02); else requestAnimationFrame(loop); const idle = window.requestIdleCallback || ((f) => setTimeout(f, 900)); idle(() => { D.tree.X || D.tree.build(); idle(() => scenes[7].prep()); }); };
  Promise.race([document.fonts.load('800 200px Jost', 'DISZKRÉT5'), new Promise((r) => setTimeout(r, 1500))]).then(boot, boot);
}
