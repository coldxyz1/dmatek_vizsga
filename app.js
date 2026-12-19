/* Diszkrét matek vizsga – alkalmazás.
   Animációs technikák (kutatás alapján):
   - Képernyőváltás: View Transitions API — Kevin Powell, „View transitions crash course” (YouTube / Frontend Masters).
   - Címek „dekódolása”: text scramble — Justin Windle CodePen „A little text decoding / scramble effect”, Hyperplexed stílusban.
   - Kártya spotlight: egérkövető radial-gradient (Hyperplexed, youtu.be/oIm6qKTtmH4 ötlete alapján).
   - Gráfrajzolás a betöltőn: SVG stroke-dasharray/pathLength vonalrajzolás (Jake Archibald, CSS-Tricks).
   - Egyéni kurzor: pontos pont + lerp-pel követő gyűrű, hover/lenyomás állapotok (csak finom mutatónál). */
(function () {
  'use strict';
  const A = window.Algo, G = window.GRAPHS, D = window.DM;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privát mód */ } },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const topicById = (id) => D.topics.find((t) => t.id === id);

  /* C(n,k) → binomiális jel, a^k → felső index */
  function fmt(s) {
    return String(s)
      .replace(/C\(([^(),]+),\s*([^(),]+)\)/g, '<span class="binom" role="img" aria-label="$1 alatt $2"><span><i>$1</i><i>$2</i></span></span>')
      .replace(/([0-9a-zA-Z\)])\^\{([^}]+)\}/g, '$1<sup>$2</sup>')
      .replace(/([0-9a-zA-Z\)])\^(−?-?[0-9a-z]+)/g, '$1<sup>$2</sup>');
  }
  const big = (n) => { const s = n.toString(); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : s; };
  const neg = (n) => (n < 0 ? '(' + n + ')' : String(n));

  /* ===================== Gráfrajzoló ===================== */
  function drawGraph(key, o = {}) {
    const g = typeof key === 'string' ? G[key] : key;
    const P = g.pos, R = 15;
    const xs = Object.values(P).map((p) => p[0]), ys = Object.values(P).map((p) => p[1]);
    const minx = Math.min(...xs) - 34, miny = Math.min(...ys) - 34;
    const w = Math.max(...xs) - minx + 34, h = Math.max(...ys) - miny + 34;
    const id = 'ar' + Math.random().toString(36).slice(2, 7);
    let hlb = '', lines = '', labels = '', nodes = '', hits = '';
    g.edges.forEach(([u, v, c], i) => {
      const [x1, y1] = P[u], [x2, y2] = P[v];
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const sx = x1 + ux * R, sy = y1 + uy * R, ex = x2 - ux * (R + (g.directed ? 3 : 0)), ey = y2 - uy * (R + (g.directed ? 3 : 0));
      let cls = 'e';
      if (o.tree && o.tree.has(i)) cls += ' tree';
      if (o.hl && o.hl.has(i)) cls += ' on';
      if (o.bad && o.bad.has(i)) cls += ' bad';
      if (o.dim && o.dim.has(i)) cls += ' dim';
      if (o.cut && o.cut.has(i)) cls += ' cut';
      if (o.flows && o.flows[i] === c && c > 0) cls += ' full';
      if (o.hl && o.hl.has(i)) hlb += `<line class="hlb" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"/>`;
      lines += `<line class="${cls}" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"${g.directed ? ` marker-end="url(#${id}${o.hl && o.hl.has(i) ? 'b' : ''})"` : ''}/>`;
      if (o.hit) hits += `<line class="hit" data-e="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><title>(${u}, ${v}) ${c}</title></line>`;
      // címke a felezőpont mellett, merőlegesen eltolva
      let nx = -uy, ny = ux; if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
      const t = 0.5 + ((o.labelShift && o.labelShift[i]) || (g.labelShift && g.labelShift[i]) || 0);
      const lx = x1 + dx * t + nx * 13, ly = y1 + dy * t + ny * 13;
      const txt = o.flows ? `${o.flows[i]}/${c}` : c;
      labels += `<text class="w${o.flows ? ' f' : ''}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${txt}</text>`;
    });
    Object.entries(P).forEach(([n, [x, y]]) => {
      let cls = 'n';
      if (o.nodeCls && o.nodeCls[n]) cls += ' ' + o.nodeCls[n];
      nodes += `<g class="${cls}" data-n="${esc(n)}"${o.nodesClickable ? ' role="button" tabindex="0" aria-label="' + esc(n) + ' pont"' : ''}><circle cx="${x}" cy="${y}" r="${R}"/><text x="${x}" y="${y}">${esc(n)}</text>`;
      if (o.dl && o.dl[n] != null) nodes += `<text class="dl" x="${x}" y="${y - R - 9}">${esc(o.dl[n])}</text>`;
      nodes += '</g>';
    });
    const defs = g.directed ? `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="ar" d="M0,0 L10,5 L0,10 z"/></marker><marker id="${id}b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="arb" d="M0,0 L10,5 L0,10 z"/></marker></defs>` : '';
    return `<svg class="gsvg" viewBox="${minx} ${miny} ${w} ${h}" role="img" aria-label="${esc(g.title || 'gráf')}">${defs}${hlb}${lines}${hits}${labels}${nodes}</svg>`;
  }
  const edgeIndex = (g, u, v, undirected) => g.edges.findIndex(([a, b]) => (a === u && b === v) || (undirected && a === v && b === u));

  /* ===================== Navigáció ===================== */
  const ICONS = {
    home: '<path d="M3 11l9-7 9 7v9H3z"/>', topics: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7l3 9M16 7l-3 9M8.5 6h7"/>',
    exam: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>', cards: '<rect x="4" y="6" width="13" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/>',
    solve: '<path d="M4 20l6-6M14 4l6 6-8 8-6-6z"/>',
    learn: '<path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-3a3 3 0 0 0-3 3"/>', drill: '<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  function renderNav(route) {
    const cur = route.join('/');
    const isCur = (href) => (href === '' ? cur === '' : cur === href || cur.startsWith(href + '/'));
    const link = (href, k, label, badge) => `<a href="#/${href}"${isCur(href) ? ' aria-current="page"' : ''}><span class="k">${k}</span><span class="lbl">${label}</span>${badge ? `<span class="badge">${badge}</span>` : ''}</a>`;
    const due = window.EXT && window.EXT.dueCount ? window.EXT.dueCount() : 0;
    const html =
      link('', '◦', 'Áttekintés') + link('tanulas', '✎', 'Leckék') + link('haladas', '◔', 'Haladás') +
      '<div class="grp">A 6 vizsgafeladat</div>' +
      D.topics.map((t) => link('tema/' + t.id, t.n, t.title).replace('<a ', `<a data-t="${t.id}" `)).join('') +
      '<div class="grp">Gyakorlás</div>' +
      link('edzes', '⟳', 'Edzőterem') + link('kartyak', '▣', 'Kártyák', due || '') +
      link('minta/mv1', 'M1', 'Mintavizsga 1.') + link('minta/mv2', 'M2', 'Mintavizsga 2.') + link('szimulacio', '⏱', 'Vizsgaszimulátor') +
      '<div class="grp">Eszközök</div>' +
      link('megoldo', '⚙', 'Megoldók') + link('puska', '≡', 'Puska') + link('fogalmak', 'Aa', 'Fogalomtár') + link('gyakorlas', '☰', 'Feladatgyűjtemény');
    $('#nav').innerHTML = html;
    const sheet = $('#sheetNav'); if (sheet) sheet.innerHTML = html;
    const tab = (href, ic, label, match) => `<a href="#/${href}"${match ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[ic]}</svg>${label}</a>`;
    const r0 = route[0] || '';
    $('#tabbar').innerHTML = tab('', 'home', 'Áttekintés', r0 === '') + tab('tanulas', 'learn', 'Leckék', r0 === 'tanulas' || r0 === 'lecke') +
      tab('edzes', 'drill', 'Edzés', r0 === 'edzes') + tab('kartyak', 'cards', 'Kártyák', r0 === 'kartyak') +
      `<button type="button" class="tabmenu" data-menu aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.menu}</svg>Menü</button>`;
  }

  /* ===================== Oldalak ===================== */
  // A 6 témának saját kiemelőszíne van (t1–t6); a sorszám view-transition-name-mel átúszik a témaoldalra.
  function examMap() {
    const sc = window.EXT && window.EXT.topicScore;
    return `<ol class="imap">${D.topics.map((t) => { const p = sc ? Math.round(sc(t.id).score * 100) : 0; return `<li data-t="${t.id}"><a href="#/tema/${t.id}"><span class="inum" style="view-transition-name:tn-${t.id}">${t.n}</span><span class="it">${t.title}</span><span class="is">${t.short}</span><span class="ip mono">${t.pts}</span><span class="ibar" aria-label="haladás ${p}%"><i style="width:${p}%"></i></span></a></li>`; }).join('')}</ol>`;
  }
  const TAPE = ['C(n,k) = n! / (k!·(n−k)!)', 'a ≡ b mod m ⇔ m | a − b', 'lnko(a,b) = a·x + b·y', 'e·d ≡ 1 mod φ(n)', 'max folyam = min vágás', 'Σ d(v) = 2·|E|', 'n<sup>n−2</sup> címkézett fa', 'p → q ≡ ¬p ∨ q', '¬(p ∧ q) ≡ ¬p ∨ ¬q', 'd(u) := d(v) + c(v,u)', 'C(k+n−1, n−1)', 'δ = min(c − f)'];
  // A hős szövegrésze az index.html-ben előre ki van renderelve (#pre) – így az LCP nem vár a JS-re.
  // Ha módosítod, az index.html-ben is módosítsd (a teszt ellenőrzi, hogy egyezik).
  function heroHTML() {
    const word = (w, cls) => `<span class="w ${cls || ''}" aria-hidden="true"><span class="wi">${w}</span></span>`;
    return `<section class="hero3">
      <div class="h3txt">
        <h1 class="mega" aria-label="Diszkrét matek vizsga">${word('Diszkrét')}${word('matek', 'hl')}${word('vizsga', 'sm')}</h1>
        <p class="lede">Hat feladattípus, mindig ugyanaz a felépítés. Leckék lépésenként, végtelen új feladat azonnali ellenőrzéssel, kártyák és vizsgaszimulátor — a hivatalos megoldólapok formájában.</p>
        <div class="hero-cta"><a class="btn primary" href="#/tanulas">Kezdd a leckékkel</a><a class="btn" href="#/edzes/vegyes">Vegyes gyakorlás</a><a class="btn ghost" href="#/szimulacio">Próbavizsga</a></div>
      </div>
      <figure class="hero-graph" style="margin:0">
        <div class="cap"><span id="heroCap">Dijkstra az A pontból — kattints egy pontra, és onnan fut</span><span id="heroStep" class="mono"></span></div>
        <div id="heroSvg" class="clickable"></div>
        <div class="tbl-wrap" id="heroTbl"></div>
      </figure>
    </section>`;
  }
  function pageHome(restOnly) {
    const tape = TAPE.map((x) => `<span>${x}</span>`).join('');
    return `${restOnly ? '' : heroHTML()}
    <div class="tape" aria-hidden="true"><div class="tape-track">${tape}${tape}</div></div>
    <div id="homeExtra"></div>
    <h2>A vizsga hat feladata</h2>
    <p class="muted">A két mintavizsga alapján: 6 feladat, összesen kb. 50 pont. Az „Az algoritmus lépéseit is írja le!” kérés szinte minden gráfos feladatban ott van. A sáv a haladásodat mutatja.</p>
    ${examMap()}
    <h2>Mire figyelj</h2>
    <div class="notes">
      <div class="note-card spot" data-t="komb"><h3>A végeredmény maradhat képlet</h3><p class="small">A hivatalos kombinatorika-megoldások szorzat / binomiális alakban adják meg az eredményt, pl. ${fmt('C(19,2)·C(31,2)·C(40,1)')}. Az indoklás egy mondata számít.</p></div>
      <div class="note-card spot" data-t="algo"><h3>Lépések nélkül pontot veszítesz</h3><p class="small">Prim, Kruskal, Dijkstra, Ford–Fulkerson: a megoldólap minden lépést kiír („Az 1. lépésben hozzáveszi a (G,D) élt…”). A megoldók pontosan ezt a szöveget generálják.</p></div>
      <div class="note-card spot" data-t="logika"><h3>Indokolj</h3><p class="small">Hamilton-kör, Euler-út, következtetés: egy ellenpélda vagy egy fokszám-érv kell, nem csak igen/nem.</p></div>
      <div class="note-card spot" data-t="szam"><h3>„A vizsgán minden előfordult példa szerepelhet”</h3><p class="small">— áll a gyakorló feladatsor tetején. A Kártyák között a teljes gyakorló sor és a ZH-gyakorló is ott van megoldással.</p></div>
    </div>
    <p class="footer">Forrás: a SzE-learning Diszkrét matematika kurzus anyagai (${D.sources.join('; ')}). Ahol a megoldólapon nincs válasz, az oldal számolt értéke külön jelölve van.</p>`;
  }
  let heroTimer = null, heroIO = null;
  function mountHero() {
    const g = G.mv1g, nodes = Object.keys(g.pos).sort();
    let src = 'A', r = A.dijkstra(nodes, g.edges, src, false), k = reduce ? r.rows.length - 1 : 0, visible = true;
    const paint = () => {
      const svgHost = $('#heroSvg'); if (!svgHost) return;
      const row = r.rows[k];
      const nodeCls = {}; nodes.filter((n) => !row.S.includes(n)).forEach((n) => (nodeCls[n] = 'done')); if (row.v) nodeCls[row.v] = 'cur';
      const tree = new Set(); const dl = {};
      row.cells.forEach((c) => { dl[c.n] = c.d === Infinity ? '∞' : c.d; if (c.par) tree.add(edgeIndex(g, c.par, c.n, true)); });
      svgHost.innerHTML = drawGraph(g, { nodeCls, hl: tree, dl, nodesClickable: true });
      $('#heroStep').textContent = `${row.it}. iteráció`;
      $('#heroTbl').innerHTML = dijkstraTable(r, nodes, k, true);
    };
    paint();
    // kattintás egy pontra: onnan indul újra (eseménydelegálás, nem kell minden rajzolásnál újrakötni)
    $('#heroSvg').onclick = (e) => {
      const n = e.target.closest('[data-n]'); if (!n) return;
      src = n.dataset.n; r = A.dijkstra(nodes, g.edges, src, false); k = 0;
      const art = 'AEFILMNORSXY'.includes(src) ? 'az' : 'a';
      $('#heroCap').textContent = `Dijkstra ${art} ${src} pontból — kattints egy másikra is`;
      paint();
    };
    $('#heroSvg').onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-n]')) { e.preventDefault(); $('#heroSvg').onclick(e); } };
    clearInterval(heroTimer); if (heroIO) heroIO.disconnect();
    if (reduce) return;
    // teljesítmény: csak akkor animál, ha látszik és a lap aktív
    heroIO = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }); heroIO.observe($('#heroSvg'));
    heroTimer = setInterval(() => { if (!$('#heroSvg')) { clearInterval(heroTimer); heroIO.disconnect(); return; } if (!visible || document.hidden) return; k = (k + 1) % (r.rows.length + 2); if (k < r.rows.length) paint(); }, 1500);
  }

  function pageTopics() {
    return `<h1 data-scramble>A 6 vizsgafeladat</h1><p class="lede">Mindegyiknél: hogyan kérdezik, milyen módszerrel kell, hogyan kell leírni, és egy megoldó.</p>${examMap()}`;
  }

  function pageTopic(id) {
    const t = topicById(id); if (!t) return pageHome();
    const rel = D.practice.filter((p) => p.t === id).slice(0, 4);
    return `<header class="topic-head" data-t="${t.id}"><div class="bignum" aria-hidden="true" style="view-transition-name:tn-${t.id}">${t.n}</div><div><h1 data-scramble>${t.title}</h1><div class="meta">${t.n}. vizsgafeladat · ${t.pts} · ${t.short}</div></div></header>
      <h2>Így kérdezik</h2><ul class="asks">${t.asks.map((a) => `<li>${fmt(a)}</li>`).join('')}</ul>
      <h2>Módszer</h2><div class="method">${t.method.map(([h, p]) => `<div class="row"><h3>${h}</h3><p>${fmt(p)}</p></div>`).join('')}</div>
      <h2>Leírás</h2><div class="write"><p style="margin:0">${fmt(t.write)}</p></div>
      <h2>Gyakori hibák</h2><ul class="errors">${t.errors.map((e) => `<li>${fmt(e)}</li>`).join('')}</ul>
      <h2>Megoldó</h2><div id="solverMount"></div>
      <h2>Gyakorló feladatok ebből</h2><div class="deck" id="relDeck">${rel.map((p) => cardHTML(p)).join('')}</div>
      <p style="margin-top:16px"><a class="btn" href="#/gyakorlas/${id}">Összes ilyen kártya</a></p>`;
  }

  function pageExam(id) {
    const ex = D.exams.find((e) => e.id === id) || D.exams[0];
    return `<div class="chips" role="tablist">${D.exams.map((e) => `<a class="chip" role="tab" href="#/minta/${e.id}" aria-pressed="${e.id === ex.id}">${e.title}</a>`).join('')}</div>
      <article class="paper"><h1 data-scramble>Diszkrét matematika vizsga (BSc)</h1><p class="muted small" style="text-align:center;margin:-14px auto 10px">${ex.title} — próbáld megoldani papíron, aztán nézd meg a hivatalos választ.</p>
      ${ex.tasks.map((t, i) => `<section class="task"><div><span class="tn">${i + 1}.</span><span class="tp">${t.pts} pont · ${topicById(t.topic).title}</span></div>
        <div class="q">${fmt(t.q)}</div>${t.graph ? `<div class="g">${drawGraph(t.graph)}</div>` : ''}
        <div class="actions"><button class="btn" data-reveal="${i}">Hivatalos megoldás</button>${t.solve ? `<button class="btn ghost" data-solve='${esc(JSON.stringify({ topic: t.topic, ...t.solve }))}'>Lépésenként a megoldóban</button>` : ''}<a class="btn ghost" href="#/tema/${t.topic}">Módszer</a></div>
        <div class="reveal" id="rv${i}">${fmt(t.a)}${t.note ? `<div class="note">${fmt(t.note)}</div>` : ''}</div></section>`).join('')}
      </article>`;
  }

  /* ---------- kártyák ---------- */
  const known = () => store.get('dm-known', {});
  const cardId = (p) => 'c' + D.practice.indexOf(p);
  function cardHTML(p) {
    const id = cardId(p), k = known()[id];
    const top = topicById(p.t);
    return `<div class="flip" data-card="${id}" tabindex="0" role="button" aria-label="Kártya megfordítása">
      <div class="in">
        <div class="face front">${k ? '<span class="known" title="Tudtad"></span>' : ''}<div class="tag"><span>${top.n}. ${top.title}</span><span>${p.src === 'ZH' ? 'ZH-gyakorló' : 'vizsga-gyakorló'}</span></div><p>${fmt(p.q)}</p>${p.graph ? `<div style="max-width:420px">${drawGraph(p.graph)}</div>` : ''}<p class="hint" style="margin-top:auto">Koppints a megoldásért</p></div>
        <div class="face back"><div class="tag"><span>Megoldás${p.calc ? ' (az oldal számolta)' : ''}</span><span>${top.title}</span></div><p>${fmt(p.a)}</p>${p.note ? `<div class="note">${fmt(p.note)}</div>` : ''}
          <div class="row"><button class="btn" data-know="1">Tudtam</button><button class="btn ghost" data-know="0">Még gyakorlom</button>${p.solve ? `<button class="btn ghost" data-solve='${esc(JSON.stringify({ topic: p.t, ...p.solve }))}'>Megoldó</button>` : ''}</div></div>
      </div></div>`;
  }
  function pagePractice(filter) {
    const list = D.practice.filter((p) => !filter || p.t === filter);
    const kn = known(); const done = list.filter((p) => kn[cardId(p)]).length;
    return `<h1 data-scramble>Kártyák</h1><p class="lede">A „Gyakorló feladatok a vizsgára” és a ZH-gyakorló feladatai a hivatalos megoldásokkal. Fordítsd meg, és jelöld, ha tudtad.</p>
      <div class="chips"><a class="chip" href="#/gyakorlas" aria-pressed="${!filter}">Mind (${D.practice.length})</a>${D.topics.map((t) => `<a class="chip" href="#/gyakorlas/${t.id}" aria-pressed="${filter === t.id}">${t.n}. ${t.title}</a>`).join('')}</div>
      <div class="small muted">${done} / ${list.length} kártyát tudtál</div><div class="progress"><i style="width:${list.length ? (100 * done) / list.length : 0}%"></i></div>
      <div class="deck">${list.map(cardHTML).join('')}</div>`;
  }

  /* ---------- megoldók ---------- */
  const SOLVERS = [
    { id: 'komb', title: 'Kombinatorika-számoló' }, { id: 'szam', title: 'Számelmélet / RSA' }, { id: 'folyam', title: 'Ford–Fulkerson' },
    { id: 'graf', title: 'Prüfer-kód, fokszámok' }, { id: 'logika', title: 'Értéktábla, DNF, következtetés' }, { id: 'algo', title: 'Prim, Kruskal, Dijkstra' },
  ];
  function pageSolvers(id) {
    const cur = SOLVERS.find((s) => s.id === id) || SOLVERS[0];
    return `<h1 data-scramble>Megoldók</h1><p class="lede">Beírod a feladat adatait, és a hivatalos megoldólapok formájában kapod meg a lépéseket. Ellenőrzésre — a vizsgán neked kell leírnod.</p>
      <div class="chips">${SOLVERS.map((s) => `<a class="chip" href="#/megoldo/${s.id}" aria-pressed="${s.id === cur.id}">${s.title}</a>`).join('')}</div>
      <div id="solverMount" data-id="${cur.id}"></div>`;
  }

  function tabs(items, sel) {
    return `<div class="solver-tabs" role="tablist">${items.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === sel}">${l}</button>`).join('')}</div>`;
  }
  const num = (el, d) => { const v = parseInt(String(el.value).replace(/[\s\u202f]/g, '').replace('−', '-'), 10); if (Number.isFinite(v)) return v; if (d === undefined) throw new Error('Hiányzó vagy hibás szám: ' + (el.closest('label') ? el.closest('label').firstChild.textContent.trim() : '')); return d; };

  function mountSolver(host, id, preset) {
    const fn = { komb: solverKomb, szam: solverSzam, folyam: solverFolyam, graf: solverGraf, logika: solverLogika, algo: solverAlgo }[id];
    if (!fn) return;
    host.innerHTML = '<div class="solver"></div>';
    fn(host.firstChild, preset || {});
  }

  /* --- Kombinatorika: BigInt kifejezés-kiértékelő --- */
  function evalExpr(src) {
    const s = src.replace(/·|×/g, '*').replace(/−/g, '-').replace(/\s+/g, '');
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
    function power() { let b = postfix(); if (peek() === '^') { i++; const e = power(); if (e > 5000n) throw new Error('Túl nagy kitevő'); b = b ** e; } return b; }
    function postfix() { let v = atom(); while (peek() === '!') { i++; if (v > 3000n) throw new Error('Túl nagy faktoriális'); v = A.fact(Number(v)); } return v; }
    function args() { if (s[i] !== '(') throw new Error('Hiányzik: ('); i++; const a = expr(); if (s[i] !== ',') throw new Error('Hiányzik: ,'); i++; const b = expr(); if (s[i] !== ')') throw new Error('Hiányzik: )'); i++; return [a, b]; }
    function atom() {
      const c = peek();
      if (c === '-') { i++; return -atom(); }
      if (c === '(') { i++; const v = expr(); if (s[i] !== ')') throw new Error('Hiányzik: )'); i++; return v; }
      if (c === 'C' || c === 'V') { i++; const [n, k] = args(); if (n > 100000n || k > 5000n) throw new Error('Túl nagy érték'); return c === 'C' ? A.binom(Number(n), Number(k)) : A.perm(Number(n), Number(k)); }
      const m = /^\d+/.exec(s.slice(i)); if (!m) throw new Error('Váratlan jel: ' + (c || 'vége'));
      i += m[0].length; return BigInt(m[0]);
    }
    const v = expr(); if (i !== s.length) throw new Error('Váratlan jel: ' + s[i]); return v;
  }
  function solverKomb(el) {
    el.innerHTML = `<div class="solver-body">
      <div class="fields"><label class="grow">Kifejezés<input id="kx" value="C(90,5)-C(45,5)" autocomplete="off" spellcheck="false"></label><button class="btn primary" id="kgo">Számol</button></div>
      <p class="hint">C(n,k) = n alatt k · V(n,k) = n·(n−1)·…·(n−k+1) · n! faktoriális · ^ hatvány · * vagy · szorzás · / (csak egész hányados)</p>
      <div class="fields">${['C(90,5)-C(45,5)', 'C(19,2)*C(31,2)*C(40,1)', '9*10^6-9^7', '7*8!/(2!*4!*3!)', '10!/(4!*2!*2!)', 'C(2004,4)'].map((x) => `<button class="chip" data-ex="${x}">${x}</button>`).join('')}</div>
      <div class="out" id="kout"></div>
      <h3 style="margin-top:18px">Melyik képlet mikor?</h3>
      <div class="tbl-wrap"><table class="t"><tr><th>Helyzet</th><th>Képlet</th><th>Példa a jegyzetből</th></tr>
      <tr><td class="l">n különböző dolog sorbarendezése</td><td>n!</td><td class="l">5 ember 5 székre: 120</td></tr>
      <tr><td class="l">k hosszú sorozat, ismétlés nélkül</td><td>n·(n−1)·…·(n−k+1)</td><td class="l">3 különböző díj 50 ember közt: 50·49·48</td></tr>
      <tr><td class="l">k hosszú sorozat, ismétléssel</td><td>n^k</td><td class="l">bárki több díjat is kaphat: 50^3</td></tr>
      <tr><td class="l">k elem kiválasztása (sorrend nem számít)</td><td>C(n,k)</td><td class="l">3 egyforma TV 50 ember közt</td></tr>
      <tr><td class="l">ismétlődő elemek sorbarendezése</td><td>n!/(k₁!·k₂!·…)</td><td class="l">AABBBCCCC: 9!/(2!·3!·4!) = 1260</td></tr>
      <tr><td class="l">k egyforma dolog n ember közt</td><td>C(k+n−1, n−1)</td><td class="l">5 pár zokni 6 fiókba: C(10,5) = 252</td></tr>
      </table></div></div>`;
    const run = () => { const o = $('#kout', el); try { const v = evalExpr($('#kx', el).value); o.innerHTML = `<span class="result">${big(v)}</span>`; } catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; } };
    $('#kgo', el).onclick = run; $('#kx', el).onkeydown = (e) => { if (e.key === 'Enter') run(); };
    $$('[data-ex]', el).forEach((b) => (b.onclick = () => { $('#kx', el).value = b.dataset.ex; run(); }));
    run();
  }

  /* --- Számelmélet --- */
  function euclidTable(e, nameX = 'x', nameY = 'y') {
    return `<div class="tbl-wrap"><table class="t"><tr><th>a</th><th>b</th><th>⌊a/b⌋</th><th>lnko(a,b)</th><th>${nameX}</th><th>${nameY}</th></tr>${e.rows.map((r, i) => `<tr${i === 0 ? ' class="hl"' : ''}><td>${r.a}</td><td>${r.b}</td><td>${r.q == null ? '' : r.q}</td><td>${r.d}</td><td>${r.x}</td><td>${r.y}</td></tr>`).join('')}</table></div>
      <p class="hint">Lefelé: (a, b) → (b, a mod b). Az utolsó sorban x = 1, y = 0. Felfelé: x = az alatta lévő y, y = alatta lévő x − ⌊a/b⌋ · alatta lévő y.</p>`;
  }
  function congText(a, b, m, shift) {
    const v = shift ? 'x′' : 'x';
    const c = A.congruence(a, b, m);
    let h = '';
    if (shift) h += `<p>Az ${a}(x + ${shift}) ≡ ${b} mod (${m}) kongruenciában legyen x′ = x + ${shift}. Ekkor ${a}x′ ≡ ${b} mod (${m}).</p>`;
    h += `<p>Az ${a}${v} ≡ ${b} mod (${m}) azt jelenti, hogy ${m} | ${a}${v} − ${b}, azaz létezik y egész, melyre ${m}y = ${a}${v} − ${b}. Átrendezve, y′ = −y jelöléssel: <b>${b} = ${a}${v} + ${m}y′</b>. Futtassuk le a módosított Euklideszi-algoritmust a (${a}; ${m}) párra:</p>`;
    h += euclidTable(c.euclid, v, 'y′');
    h += `<p>Tehát lnko(${a}; ${m}) = ${c.d} = ${a}·${neg(c.euclid.x)} + ${m}·${neg(c.euclid.y)}.</p>`;
    if (!c.solvable) return h + `<p><span class="result">Nincs megoldás</span> — az lnko = ${c.d} nem osztója a ${b}-nek, így a diofantikus egyenletnek, és a kongruenciának sincs megoldása.</p>`;
    h += `<p>Mivel ${c.d} | ${b}, az egyenletet ${c.k}-${c.k === 1 ? 'gyel' : 'vel'} szorozva: ${v} = ${neg(c.euclid.x)}·${c.k} = ${c.xRaw} megoldás, és minden <b>${v} = ${neg(c.euclid.x)}·${c.k} + A·${c.step}</b> (A egész) is megoldás${c.d > 1 ? ` (a lépésköz m/lnko = ${m}/${c.d} = ${c.step})` : ''}.</p>`;
    h += `<p>Legkisebb nemnegatív: ${v} = <span class="result">${c.x0}</span></p>`;
    if (shift) {
      const x0 = A.mod(c.x0 - shift, c.step);
      const six = x0 + Math.ceil((100000 - x0) / c.step) * c.step;
      h += `<p>Visszahelyettesítve: x = x′ − ${shift} → x = ${x0} + A·${c.step}. Pl. legalább hatjegyű megoldás: <span class="result">x = ${six}</span></p>`;
    } else {
      const six = c.x0 + Math.ceil((100000 - c.x0) / c.step) * c.step;
      h += `<p class="hint">Ha „legalább hatjegyű” megoldás kell: x = ${c.x0} + ${Math.ceil((100000 - c.x0) / c.step)}·${c.step} = ${six}.</p>`;
    }
    return h;
  }
  function dioText(a, b, c) {
    const r = A.diophantine(a, b, c);
    let h = `<p>Futtassuk le a módosított Euklideszi-algoritmust az (${a}; ${b}) párra:</p>` + euclidTable(r.euclid);
    h += `<p>lnko(${a}; ${b}) = ${r.d} = ${a}·${neg(r.euclid.x)} + ${b}·${neg(r.euclid.y)}.</p>`;
    if (!r.solvable) return h + `<p><span class="result">Nincs egész megoldás</span>, mert lnko = ${r.d} nem osztója ${c}-nek.</p>`;
    const k = c / r.d;
    h += `<p>Mivel ${r.d} | ${c}, ${k}-szeresét véve: x = ${neg(r.euclid.x)}·${k} = <b>${r.x}</b>, y = ${neg(r.euclid.y)}·${k} = <b>${r.y}</b> megoldás.</p><p>Egy megoldás: <span class="result">x = ${r.x}, y = ${r.y}</span></p>`;
    h += `<p>Az összes megoldás: x = ${r.x} + C·${r.dx}, y = ${r.y} − C·${r.dy} (C egész).</p>`;
    const C1 = Math.ceil((1000000 - r.x) / r.dx);
    h += `<p class="hint">x ≥ 1000000: C = ${C1} → x = ${r.x + C1 * r.dx}, y = ${r.y - C1 * r.dy}.</p>`;
    // nemnegatív megoldás
    const cl = Math.ceil(-r.x / r.dx), ch = Math.floor(r.y / r.dy);
    h += cl <= ch ? `<p class="hint">Nemnegatív megoldás: C = ${cl} → x = ${r.x + cl * r.dx}, y = ${r.y - cl * r.dy}.</p>` : `<p class="hint">Nemnegatív (x, y ≥ 0) megoldás nincs.</p>`;
    return h;
  }
  function powText(a, e, m) {
    const r = A.modPow(a, e, m);
    let h = `<p>Először: ${a} ≡ ${r.r0} mod (${m}), ezért ${a}^{${e}} ≡ ${r.r0}^{${e}} mod (${m}). Ismételt négyzetre emelés:</p><ul class="steps" style="list-style:none;padding:0">`;
    r.squares.forEach((s, i) => {
      if (i === 0) h += `<li class="mono">${r.r0}^{1} ≡ ${r.r0} mod (${m})</li>`;
      else h += `<li class="mono">${r.r0}^{${s.p}} = (${r.r0}^{${s.p / 2}})^2 ≡ ${s.from}^2 = ${s.raw} ≡ <b>${s.v}</b> mod (${m})</li>`;
    });
    h += '</ul>';
    h += `<p>A kitevő kettőhatványokra bontva: ${e} = ${r.parts.map((p) => p.p).join(' + ')}, így</p>`;
    h += `<p class="mono">${r.r0}^{${e}} = ${r.parts.map((p) => r.r0 + '^{' + p.p + '}').join(' · ')} ≡ ${r.parts.map((p) => p.v).join(' · ')}</p>`;
    if (r.chain.length) h += `<ul class="steps" style="list-style:none;padding:0">${r.chain.map((c) => `<li class="mono">${c.left} · ${c.right} = ${c.prod} ≡ ${c.res} mod (${m})</li>`).join('')}</ul>`;
    h += `<p>Tehát ${a}^{${e}} ≡ <span class="result">${r.result}</span> mod (${m}).</p>`;
    return fmt(h);
  }
  function rsaText(p, q, e, msg, op, givenD) {
    const r = A.rsa(p, q, e);
    let h = `<p>N = p·q = ${p}·${q} = <b>${r.N}</b>, (p−1)(q−1) = ${p - 1}·${q - 1} = <b>${r.phi}</b>.</p>`;
    if (!r.ok) return h + `<p class="err">lnko(e, (p−1)(q−1)) ≠ 1 — ilyen e nem választható.</p>`;
    h += `<p>Olyan d kell, melyre ${e}·d ≡ 1 mod (${r.phi}) és 1 ≤ d < ${r.phi}. Ez azt jelenti, hogy 1 = ${e}d + ${r.phi}y′.</p>` + euclidTable(r.cong.euclid, 'd', 'y′');
    const dr = r.cong.euclid.x;
    h += dr === r.d ? `<p>Így d = <b>${r.d}</b>.</p>` : `<p>Az algoritmus d = ${dr}-at adja; a modulus többszörösét hozzáadva: d = ${dr} + ${(r.d - dr) / r.phi}·${r.phi} = <b>${r.d}</b> (már 1 és ${r.phi - 1} közé esik).</p>`;
    if (givenD && givenD !== r.d) h += `<p class="note">A feladatban megadott d = ${givenD}, a számolt d = ${r.d}.</p>`;
    h += `<p>Nyilvános kulcs: P = (${r.N}; ${e}). Titkos kulcs: <span class="result">S = (${r.N}; ${r.d})</span></p>`;
    if (msg != null && msg !== '' && !Number.isNaN(msg)) {
      const ex = op === 'd' ? r.d : e;
      h += `<h3 style="margin-top:14px">${msg} ${op === 'd' ? 'titkos kulccsal (d-edik hatvány)' : 'nyilvános kulccsal (e-edik hatvány)'}</h3>`;
      h += `<p class="hint">Ha a feladat „a nyilvános kulccsal kódolva C-t kapjuk, mi volt az eredeti?”, akkor a titkos kulcsot kell alkalmazni (és fordítva), mert P(S(M)) = S(P(M)) = M.</p>`;
      h += powText(msg, ex, r.N);
    }
    return h;
  }
  function solverSzam(el, pre) {
    const map = { cong: 'cong', dio: 'dio', pow: 'pow', rsa: 'rsa', euk: 'euk' };
    let tab = map[pre.kind] || 'cong';
    const forms = {
      cong: () => `<div class="fields"><label>a<input class="w-s" id="ca" value="${pre.kind === 'cong' ? pre.a : 49}"></label><label>eltolás (a·(x + s))<input class="w-s" id="cs" value="${pre.kind === 'cong' && pre.shift ? pre.shift : ''}" placeholder="0"></label><label>b<input class="w-s" id="cb" value="${pre.kind === 'cong' ? pre.b : 279}"></label><label>modulus m<input class="w-m" id="cm" value="${pre.kind === 'cong' ? pre.m : 3000}"></label><button class="btn primary" data-go>Megold</button></div><p class="hint">a·x ≡ b mod (m)</p>`,
      dio: () => `<div class="fields"><label>a<input class="w-s" id="da" value="${pre.kind === 'dio' ? pre.a : 33}"></label><label>b<input class="w-s" id="db" value="${pre.kind === 'dio' ? pre.b : 421}"></label><label>c<input class="w-m" id="dc" value="${pre.kind === 'dio' ? pre.c : 730}"></label><button class="btn primary" data-go>Megold</button></div><p class="hint">a·x + b·y = c</p>`,
      pow: () => `<div class="fields"><label>alap<input class="w-m" id="pa" value="${pre.kind === 'pow' ? pre.a : 40399997}"></label><label>kitevő<input class="w-s" id="pe" value="${pre.kind === 'pow' ? pre.e : 27}"></label><label>modulus<input class="w-m" id="pm" value="${pre.kind === 'pow' ? pre.m : 2020}"></label><button class="btn primary" data-go>Megold</button></div>`,
      rsa: () => `<div class="fields"><label>p<input class="w-s" id="rp" value="${pre.kind === 'rsa' ? pre.p : 13}"></label><label>q<input class="w-s" id="rq" value="${pre.kind === 'rsa' ? pre.q : 31}"></label><label>e<input class="w-s" id="re" value="${pre.kind === 'rsa' ? pre.e : 37}"></label><label>üzenet (opcionális)<input class="w-s" id="rm" value="${pre.kind === 'rsa' ? (pre.msg != null ? pre.msg : '') : 7}"></label><label>művelet<select id="ro"><option value="e">üzenet^e mod N (nyilvános kulcs)</option><option value="d">üzenet^d mod N (titkos kulcs)</option></select></label><button class="btn primary" data-go>Megold</button></div><p class="hint">Példa: „A titkos kulccsal kódolva a 7 üzenetet kapjuk. Mi volt az eredeti?” → nyilvános kulcsot alkalmazunk (üzenet^e).</p>`,
      euk: () => `<div class="fields"><label>a<input class="w-m" id="ea" value="33"></label><label>b<input class="w-m" id="eb" value="211"></label><button class="btn primary" data-go>Táblázat</button></div>`,
    };
    const run = () => {
      const o = $('.out', el);
      try {
        if (tab === 'cong') { const m = num($('#cm', el)); if (m <= 0) throw new Error('A modulus legyen pozitív'); o.innerHTML = fmt(congText(num($('#ca', el)), num($('#cb', el)), m, num($('#cs', el), 0))); }
        if (tab === 'dio') o.innerHTML = fmt(dioText(num($('#da', el)), num($('#db', el)), num($('#dc', el))));
        if (tab === 'pow') { const e = num($('#pe', el)), m = num($('#pm', el)); if (e < 1 || m < 2) throw new Error('Kitevő ≥ 1, modulus ≥ 2'); o.innerHTML = powText(num($('#pa', el)), e, m); }
        if (tab === 'rsa') o.innerHTML = fmt(rsaText(num($('#rp', el)), num($('#rq', el)), num($('#re', el)), $('#rm', el).value.trim() === '' ? null : num($('#rm', el)), $('#ro', el).value, pre.d));
        if (tab === 'euk') { const e = A.extEuclid(num($('#ea', el)), num($('#eb', el))); o.innerHTML = euclidTable(e) + `<p>lnko = ${e.d} = ${e.rows[0].a}·${neg(e.x)} + ${e.rows[0].b}·${neg(e.y)}</p>`; }
      } catch (err) { o.innerHTML = `<span class="err">${esc(err.message)}</span>`; }
    };
    const draw = () => {
      el.innerHTML = tabs([['cong', 'Kongruencia'], ['dio', 'Diofantikus'], ['pow', 'Mod. hatványozás'], ['rsa', 'RSA'], ['euk', 'Euklidesz-tábla']], tab) + `<div class="solver-body">${forms[tab]()}<div class="out"></div></div>`;
      $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; pre = {}; draw(); }));
      $('[data-go]', el).onclick = run;
      $$('input', el).forEach((i) => (i.onkeydown = (e) => { if (e.key === 'Enter') run(); }));
      if (pre.kind === 'rsa' && pre.dir) $('#ro', el).value = pre.dir === 'sec' ? 'd' : 'e';
      run();
    };
    draw();
  }

  /* --- Ford–Fulkerson --- */
  const NETS = ['mv1net', 'mv2net', 'g33', 'g37', 'g35'];
  function solverFolyam(el, pre) {
    let key = NETS.includes(pre.graph) ? pre.graph : 'mv1net';
    el.innerHTML = `<div class="solver-body"><div class="fields">
      <label>Hálózat<select id="fg">${NETS.map((k) => `<option value="${k}"${k === key ? ' selected' : ''}>${G[k].title}</option>`).join('')}</select></label>
      <label class="grow">Első javító út (vesszővel)<input id="fp" value="${pre.first || (key === 'mv1net' ? 's,A,B,C,E,t' : key === 'mv2net' ? 's,A,B,E,t' : '')}" placeholder="pl. s,A,B,C,E,t"></label>
      <label>Vágás X (vesszővel)<input class="w-m" id="fx" value="${pre.cut || 's,A,D'}"></label>
      <button class="btn primary" id="fgo">Futtat</button></div><div class="out" id="fout"></div></div>`;
    const run = () => {
      key = $('#fg', el).value;
      const g = G[key], nodes = Object.keys(g.pos);
      const fp = $('#fp', el).value.split(/[,\s–-]+/).map((x) => x.trim()).filter(Boolean);
      const r = A.fordFulkerson(nodes, g.edges, g.s, g.t, fp.length > 1 ? fp : null);
      const X = $('#fx', el).value.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
      const bad = X.filter((x) => !g.pos[x]);
      const cv = A.cutValue(g.edges, X);
      let h = '';
      if (X.length) h += bad.length ? `<p class="err">Ismeretlen pont a vágásban: ${esc(bad.join(', '))}</p>` : `<h3>Az {${X.join(', ')}} vágás értéke</h3><p>A halmazból kilépő élek: ${cv.edges.map((e) => `(${e[0]},${e[1]})`).join(', ') || '—'}. Értéke: ${cv.edges.map((e) => e[2]).join(' + ') || 0} = <span class="result">${cv.value}</span>${X.includes(g.s) && !X.includes(g.t) ? '' : ' <span class="err">(nem s–t vágás: s ∈ X, t ∉ X kell)</span>'}</p>`;
      if (fp.length > 1 && r.firstOk === false) h += `<p class="err">A megadott első út nem javító út ebben a hálózatban — a megoldó szélességi kereséssel indult.</p>`;
      h += `<h3 style="margin-top:16px">Ford–Fulkerson lépései</h3><p class="hint">Kezdetben minden élen 0 a folyam. Előre él: f < c, hátra él (←): f > 0. A további javító utakat a megoldó a legkevesebb élű út szerint választja; más választással más lépések, de ugyanaz a maximum jön ki.</p>`;
      h += `<ol class="steps">${r.steps.map((s) => {
        const parts = s.edges.map((e) => (e.fwd ? `(${e.u},${e.v})` : `(${e.v}←${e.u}) hátra`));
        const allF = s.edges.every((e) => e.fwd);
        return `<li><b>${s.seq.join('–')}</b> javító út${allF ? ' (minden éle előre él)' : ''}: ${parts.join(', ')}. ${s.d2 !== Infinity ? `δ₁ = ${s.d1}, δ₂ = ${s.d2}, ` : ''}δ = <b>${s.delta}</b> — az előre éleken +${s.delta}${s.d2 !== Infinity ? `, a hátra éleken −${s.delta}` : ''}.</li>`;
      }).join('')}</ol>`;
      h += `<p>Nincs több javító út, így a folyam maximális. A maximális folyam értéke <span class="result">${r.value}</span></p>`;
      h += `<p>Egy minimális vágás: X = {${r.cut.join(', ')}} (azon pontok, melyekbe s-ből még van javító út). Értéke ${r.cutValue.value} = a max. folyam.</p>`;
      h += `<div class="player"><button class="btn" data-p="-1" aria-label="Előző lépés">◀</button><span class="pos"></span><button class="btn" data-p="1" aria-label="Következő lépés">▶</button><span class="hint">„folyam/kapacitás” az éleken; kék = aktuális javító út; piros szaggatott = min. vágás kilépő élei</span></div><div class="fsvg"></div>`;
      h += `<details style="margin-top:10px"><summary>Végső folyamértékek élenként</summary><div class="tbl-wrap"><table class="t"><tr><th>él</th>${r.flow.map((f) => `<td>${f.u}→${f.v}</td>`).join('')}</tr><tr><th>f/c</th>${r.flow.map((f) => `<td${f.f === f.c && f.c ? ' class="hl"' : ''}>${f.f}/${f.c}</td>`).join('')}</tr></table></div></details>`;
      $('#fout', el).innerHTML = h;
      const total = r.steps.length, END = total + 1;
      let k = END; // 0 = kezdet, 1..total = javítások, END = vége + minimális vágás
      const cutIdx = new Set(g.edges.map((e, i) => (r.cut.includes(e[0]) && !r.cut.includes(e[1]) ? i : -1)).filter((i) => i >= 0));
      const paint = () => {
        const flows = k === 0 ? g.edges.map(() => 0) : r.steps[Math.min(k, total) - 1].flow;
        const hl = new Set();
        if (k >= 1 && k <= total) r.steps[k - 1].edges.forEach((e) => hl.add(g.edges.findIndex(([a, b]) => a === e.u && b === e.v)));
        const nodeCls = {}; if (k === END) r.cut.forEach((n) => (nodeCls[n] = 'inX'));
        $('.fsvg', el).innerHTML = drawGraph(g, { flows, hl: k === END ? null : hl, cut: k === END ? cutIdx : null, nodeCls });
        $('.pos', el).textContent = k === 0 ? 'kezdet' : k === END ? 'vége' : `${k}/${total}`;
      };
      $$('[data-p]', el).forEach((b) => (b.onclick = () => { k = Math.max(0, Math.min(END, k + +b.dataset.p)); paint(); }));
      paint();
    };
    $('#fgo', el).onclick = run;
    $('#fg', el).onchange = () => { const k2 = $('#fg', el).value; $('#fp', el).value = k2 === 'mv1net' ? 's,A,B,C,E,t' : k2 === 'mv2net' ? 's,A,B,E,t' : ''; $('#fx', el).value = k2 === 'mv2net' ? 's,B,C' : k2 === 'g37' ? 's,A,B,D' : k2 === 'g33' ? 's,A,B,D,I,F,G' : k2 === 'g35' ? 's,A' : 's,A,D'; run(); };
    run();
  }

  /* --- Prüfer, fokszámok --- */
  function treeSvg(n, edges) {
    // rétegezett elrendezés az n-edik pontból (a Prüfer-kód utolsó tagja)
    const adj = {}; for (let i = 1; i <= n; i++) adj[i] = [];
    edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const level = { [n]: 0 }, order = [n], q = [n];
    while (q.length) { const x = q.shift(); adj[x].sort((a, b) => a - b).forEach((y) => { if (!(y in level)) { level[y] = level[x] + 1; order.push(y); q.push(y); } }); }
    const byL = {}; order.forEach((v) => (byL[level[v]] = byL[level[v]] || []).push(v));
    const pos = {}; const L = Object.keys(byL).length;
    Object.entries(byL).forEach(([l, vs]) => vs.forEach((v, i) => (pos[v] = [((i + 1) * 600) / (vs.length + 1), 40 + (+l) * (L > 4 ? 70 : 90)])));
    return drawGraph({ title: 'fa', directed: false, pos, edges: edges.map(([a, b]) => [String(a), String(b), '']) }, {});
  }
  function solverGraf(el, pre) {
    let tab = pre.kind === 'prufer' || !pre.kind ? 'dec' : 'deg';
    const draw = () => {
      el.innerHTML = tabs([['dec', 'Prüfer-kód → fa'], ['enc', 'Fa → Prüfer-kód'], ['deg', 'Fokszámok, mátrix']], tab) + `<div class="solver-body">${
        tab === 'dec' ? `<div class="fields"><label class="grow">Prüfer-kód<input id="pc" value="${pre.code || '2,9,3,5,5,9,6,9'}"></label><button class="btn primary" data-go>Fa</button></div>`
        : tab === 'enc' ? `<div class="fields"><label class="grow">A fa élei<input id="pe" value="(2,1),(9,2),(3,4),(5,3),(5,7),(9,5),(6,8),(9,6)"></label><button class="btn primary" data-go>Kód</button></div><p class="hint">Pontok: 1…n, n = a legnagyobb sorszám.</p>`
        : `<div class="fields"><label class="grow">Fokszámok (vesszővel)<input id="dg" value="8,8,8,8,8,8,9,9,7,9"></label><button class="btn primary" data-go>Számol</button></div>`}<div class="out"></div></div>`;
      $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; pre = {}; draw(); }));
      $('[data-go]', el).onclick = run; $$('input', el).forEach((i) => (i.onkeydown = (e) => { if (e.key === 'Enter') run(); }));
      run();
    };
    const run = () => {
      const o = $('.out', el);
      try {
        if (tab === 'dec') {
          const code = $('#pc', el).value.split(/[^0-9]+/).filter(Boolean).map(Number);
          const n = code.length + 1;
          if (code.some((x) => x < 1 || x > n)) throw new Error(`Minden tag 1 és ${n} közé kell essen`);
          if (code[code.length - 1] !== n) o.innerHTML = `<p class="err">Az utolsó tagnak ${n}-nek kellene lennie (n = kód hossza + 1).</p>`;
          const r = A.pruferDecode(code);
          let h = `<p>(u₁,…,u₍ₙ₋₁₎) = (${code.join(',')}), n = ${n}. v_i = a legkisebb sorszám, ami nem szerepel a (v₁,…,v₍ᵢ₋₁₎, uᵢ,…,u₍ₙ₋₁₎) sorozatban:</p><div class="tbl-wrap"><table class="t"><tr><th>i</th><th>vizsgált sorozat</th><th>vᵢ</th><th>él (uᵢ, vᵢ)</th></tr>`;
          r.edges.forEach(([u, v], i) => { const seq = [...r.v.slice(0, i), ...code.slice(i)]; h += `<tr><td>${i + 1}</td><td class="l">(${seq.join(',')})</td><td class="hl">${v}</td><td>(${u},${v})</td></tr>`; });
          h += `</table></div><p>A fában a <span class="result">${r.edges.map(([u, v]) => `(${u},${v})`).join(', ')}</span> élek vannak benne.</p>` + treeSvg(n, r.edges);
          o.innerHTML = (o.innerHTML.includes('err') ? o.innerHTML : '') + h;
        } else if (tab === 'enc') {
          const pairs = [...$('#pe', el).value.matchAll(/(\d+)\s*[,;-]\s*(\d+)/g)].map((m) => [+m[1], +m[2]]);
          const n = Math.max(...pairs.flat());
          if (pairs.length !== n - 1) throw new Error(`Egy ${n} pontú fának ${n - 1} éle van, itt ${pairs.length} él van`);
          const r = A.pruferEncode(n, pairs);
          o.innerHTML = `<ol class="steps">${r.code.map((c, i) => `<li>A legkisebb sorszámú elsőfokú pont: ${r.removed[i]} → elhagyjuk, a szomszédját (<b>${c}</b>) felírjuk.</li>`).join('')}</ol><p>A Prüfer-kód: <span class="result">(${r.code.join(',')})</span></p>` + treeSvg(n, pairs);
        } else {
          const d = $('#dg', el).value.split(/[^0-9]+/).filter(Boolean).map(Number), n = d.length, s = d.reduce((a, b) => a + b, 0);
          const odd = d.filter((x) => x % 2).length;
          o.innerHTML = `<div class="kv"><span>pontok száma n</span><b>${n}</b><span>fokszámok összege</span><b>${s}</b><span>élek száma = összeg/2</span><b>${s % 2 ? 'nem egész → ilyen gráf nincs' : s / 2}</b><span>szomszédsági mátrix 1-esei</span><b>${s}</b><span>szomszédsági mátrix 0-i (n² − 2|E|)</span><b>${n * n} − ${s} = ${n * n - s}</b><span>illeszkedési mátrix mérete / 1-esei</span><b>${n} × ${s / 2} / ${s}</b><span>páratlan fokú pontok</span><b>${odd}</b><span>Euler-kör (összefüggő esetén)</span><b>${odd === 0 ? 'lehet: minden fok páros' : 'nincs'}</b><span>Euler-út (nem zárt)</span><b>${odd === 2 ? 'lehet: pontosan 2 páratlan fokú pont' : 'nincs'}</b></div>
            <p class="hint" style="margin-top:10px">Mintavizsga 1., 4a: 10 pont → 100 elem, 18 db 0 → 82 db 1-es = fokszámösszeg. 48 + 18 + x + (x + 2) = 82 → x = 7.</p>`;
        }
      } catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
    draw();
  }

  /* --- Logika --- */
  const iv = (b) => (b ? 'i' : 'h');
  function ttTable(tt, heads, mark) {
    return `<div class="tbl-wrap"><table class="t"><tr>${tt.vlist.map((v) => `<th>${v}</th>`).join('')}${heads.map((hh) => `<th>${esc(hh)}</th>`).join('')}</tr>${tt.rows.map((r, i) => `<tr${mark && mark(r) ? ' class="hl"' : ''}>${tt.vlist.map((v) => `<td>${iv(r.env[v])}</td>`).join('')}${r.vals.map((x) => `<td>${iv(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }
  function solverLogika(el, pre) {
    let tab = { dnf: 'dnf', ent: 'ent', eq: 'eq' }[pre.kind] || 'ent';
    const draw = () => {
      el.innerHTML = tabs([['ent', 'Következtetés'], ['dnf', 'DNF'], ['eq', 'Ekvivalencia'], ['tt', 'Értéktábla']], tab) + `<div class="solver-body">${
        tab === 'ent' ? `<div class="fields"><label class="grow">Premisszák (pontosvesszővel)<input id="lp" value="${esc(pre.prem || 'q<->r; ¬r->¬p; p v q')}"></label><label>Konklúzió<input class="w-m" id="lc" value="${esc(pre.concl || '¬q')}"></label><button class="btn primary" data-go>Ellenőriz</button></div>`
        : tab === 'dnf' ? `<div class="fields"><label class="grow">Formula<input id="lf" value="${esc(pre.f || '(p->q)<->(q v r)')}"></label><button class="btn primary" data-go>DNF</button></div>`
        : tab === 'eq' ? `<div class="fields"><label class="grow">F1<input id="l1" value="${esc(pre.f1 || '¬p->(q∧r)')}"></label><label class="grow">F2<input id="l2" value="${esc(pre.f2 || '(p v q)∧(p v r)')}"></label><button class="btn primary" data-go>Ellenőriz</button></div>`
        : `<div class="fields"><label class="grow">Formula(k) pontosvesszővel<input id="lt" value="(p v q)<->p; p->(p∧q)"></label><button class="btn primary" data-go>Tábla</button></div>`}
        <p class="hint">Írható: ¬ vagy ! · ∧ vagy & · ∨ vagy v vagy | · → vagy -> · ↔ vagy &lt;-> · zárójelek. Változók: p, q, r, t, …</p>
        <div class="fields">${['¬', '∧', '∨', '→', '↔'].map((s) => `<button class="chip" data-ins="${s}" type="button">${s}</button>`).join('')}</div><div class="out"></div></div>`;
      $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; pre = {}; draw(); }));
      $('[data-go]', el).onclick = run; $$('input', el).forEach((i) => { i.onkeydown = (e) => { if (e.key === 'Enter') run(); }; i.onfocus = () => (lastInput = i); });
      let lastInput = $('input', el);
      $$('[data-ins]', el).forEach((b) => (b.onclick = () => { const i = lastInput; const p = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, p) + b.dataset.ins + i.value.slice(i.selectionEnd ?? p); i.focus(); i.selectionStart = i.selectionEnd = p + 1; }));
      run();
    };
    const run = () => {
      const o = $('.out', el);
      try {
        if (tab === 'ent') {
          const prem = $('#lp', el).value.split(';').map((s) => s.trim()).filter(Boolean), c = $('#lc', el).value.trim();
          const r = A.entails(prem, c);
          const k = prem.length;
          o.innerHTML = ttTable(r.tt, [...prem.map((p) => A.show(A.parse(p))), A.show(A.parse(c))], (row) => row.vals.slice(0, k).every(Boolean) && !row.vals[k]) +
            (r.valid ? `<p><span class="result">Helyes</span> a ${prem.map((p) => A.show(A.parse(p))).join('; ')} ⊨ ${A.show(A.parse(c))} következtetési szabály: nincs olyan sor, ahol mindegyik premissza igaz, a konklúzió viszont hamis.</p>`
              : `<p><span class="result">Nem helyes</span>, mert van olyan eset, pl. ${r.tt.vlist.map((v) => `|${v}| = ${iv(r.counter[0].env[v])}`).join(', ')}, amikor a premisszák igazak, a konklúzió viszont hamis. (Kiemelt sor${r.counter.length > 1 ? 'ok' : ''}.)</p>`);
        } else if (tab === 'dnf') {
          const f = $('#lf', el).value, r = A.dnf(f);
          o.innerHTML = ttTable(r.tt, [A.show(A.parse(f))], (row) => row.vals[0]) + `<p>Az igaz sorokból (kiemelve) a teljes diszjunktív normálformula:</p><p class="mono" style="font-size:15px;line-height:1.8"><mark>${r.text}</mark></p>`;
        } else if (tab === 'eq') {
          const f1 = $('#l1', el).value, f2 = $('#l2', el).value, r = A.equivalent(f1, f2);
          o.innerHTML = ttTable(r.tt, [A.show(A.parse(f1)), A.show(A.parse(f2))], (row) => row.vals[0] !== row.vals[1]) +
            (r.eq ? `<p><span class="result">Ekvivalensek</span>: minden interpretációban megegyezik a logikai értékük.</p>` : `<p><span class="result">Nem ekvivalensek</span>: pl. ${r.tt.vlist.map((v) => `|${v}| = ${iv(r.diff[0].env[v])}`).join(', ')} esetén eltér az értékük.</p>`);
        } else {
          const fs = $('#lt', el).value.split(';').map((s) => s.trim()).filter(Boolean), r = A.truthTable(fs);
          o.innerHTML = ttTable(r, fs.map((f) => A.show(A.parse(f))));
        }
      } catch (e) { o.innerHTML = `<span class="err">${esc(e.message)}</span>`; }
    };
    draw();
  }

  /* --- Prim / Kruskal / Dijkstra --- */
  const GR = ['mv1g', 'mv2g', 'g34', 'g38'];
  function dijkstraTable(r, nodes, upto, compact) {
    const rows = r.rows.slice(0, upto + 1);
    return `<table class="t"><tr>${nodes.map((n) => `<th>${n}</th>`).join('')}<th>it.</th><th>közelít</th>${compact ? '' : '<th>S halmaz</th>'}</tr>${rows.map((row, i) => `<tr${i === upto ? ' class="hl"' : ''}>${row.cells.map((c) => `<td class="${row.v === c.n ? 'hl' : row.changed.includes(c.n) ? 'ch' : ''}">${c.d === Infinity ? '∞' : c.d + (c.par || '')}</td>`).join('')}<td>${row.it}.</td><td>${row.v || ''}</td>${compact ? '' : `<td class="l">{${row.S.join(', ')}}</td>`}</tr>`).join('')}</table>`;
  }
  function solverAlgo(el, pre) {
    let key = GR.includes(pre.graph) ? pre.graph : 'mv1g';
    el.innerHTML = `<div class="solver-body"><div class="fields">
      <label>Gráf<select id="ag">${GR.map((k) => `<option value="${k}"${k === key ? ' selected' : ''}>${G[k].title}</option>`).join('')}</select></label>
      <label>Prim kezdőpont<select id="ap"></select></label><label>Dijkstra kezdőpont<select id="ad"></select></label><button class="btn primary" id="ago">Futtat</button></div><div class="out"></div></div>`;
    const fillSel = (p, d) => {
      const ns = Object.keys(G[key].pos).sort();
      $('#ap', el).innerHTML = ns.map((n) => `<option${n === p ? ' selected' : ''}>${n}</option>`).join('');
      $('#ad', el).innerHTML = ns.map((n) => `<option${n === d ? ' selected' : ''}>${n}</option>`).join('');
    };
    fillSel(pre.prim || 'G', pre.dij || 'A');
    const run = () => {
      const g = G[key], nodes = Object.keys(g.pos).sort(), ps = $('#ap', el).value, ds = $('#ad', el).value;
      const kr = A.kruskal(nodes, g.edges), pr = A.prim(nodes, g.edges, ps), dj = A.dijkstra(nodes, g.edges, ds, false);
      const artN = (i) => ([1, 5].includes(i + 1) ? 'az' : 'a') + ` ${i + 1}.`;
      const artL = (x) => ('AEFILMNORSXYÁÉÍÓÖŐÚÜŰ'.includes(String(x)[0].toUpperCase()) ? 'az ' : 'a ') + x;
      const cap = (t) => t[0].toUpperCase() + t.slice(1);
      let h = `<h3>Kruskal-algoritmus</h3><p>A Kruskal algoritmus abból az üres gráfból indul ki, mely tartalmazza az összes pontot (${nodes.join(', ')}). ${cap(kr.steps.map((e, i) => `${artN(i)} lépésben hozzáveszi a (${e[0]}, ${e[1]}) élt [${e[2]}]`).join(', '))}. Rajzolja fel a kapott minimális súlyú feszítő fát! (Összsúly: ${kr.weight})</p>`;
      if (kr.skipped.length) h += `<p class="hint">Kihagyott élek (kört zárnának): ${kr.skipped.map((e) => `(${e[0]},${e[1]})`).join(', ')}. Egyenlő súlyú élek sorrendje tetszőleges.</p>`;
      h += `<div class="ksvg"></div>`;
      h += `<h3 style="margin-top:18px">Prim-algoritmus (${ps}-ből)</h3><p>A Prim algoritmus abból a gráfból indul ki, amelyik egyedül ${artL(ps)} pontot tartalmazza. ${cap(pr.steps.map((s, i) => `${artN(i)} lépésben hozzáveszi a (${s.from}, ${s.to}) élt [${s.w}] és ${artL(s.to)} pontot`).join(', '))}. Rajzolja fel a kapott minimális súlyú feszítő fát! (Összsúly: ${pr.weight})</p><div class="psvg"></div>`;
      h += `<h3 style="margin-top:18px">Dijkstra-algoritmus (${ds}-ből)</h3><div class="player"><button class="btn" data-p="-1" aria-label="Előző iteráció">◀</button><span class="pos"></span><button class="btn" data-p="1" aria-label="Következő iteráció">▶</button><span class="hint">sárga = most közelít, sötét = kivéve S-ből, kék = javult érték</span></div><div class="dsvg"></div><div class="tbl-wrap dtbl"></div>`;
      h += `<p>A legrövidebb utak fenyőjében a <span class="result">${dj.tree.map(([a, b]) => `(${a}, ${b})`).join(', ')}</span> élek vannak benne. Rajzolja fel a fenyőt!</p>`;
      $('.out', el).innerHTML = h;
      $('.ksvg', el).innerHTML = drawGraph(g, { tree: new Set(kr.steps.map((e) => g.edges.indexOf(e))) });
      $('.psvg', el).innerHTML = drawGraph(g, { tree: new Set(pr.steps.map((s) => edgeIndex(g, s.from, s.to, true))), nodeCls: { [ps]: 'cur' } });
      let k = dj.rows.length - 1;
      const paint = () => {
        const row = dj.rows[k];
        const nodeCls = {}; nodes.filter((n) => !row.S.includes(n)).forEach((n) => (nodeCls[n] = 'done')); if (row.v) nodeCls[row.v] = 'cur';
        const hl = new Set(), dl = {};
        row.cells.forEach((c) => { dl[c.n] = c.d === Infinity ? '∞' : c.d + (c.par || ''); if (c.par) hl.add(edgeIndex(g, c.par, c.n, true)); });
        $('.dsvg', el).innerHTML = drawGraph(g, { nodeCls, hl, dl });
        $('.dtbl', el).innerHTML = dijkstraTable(dj, nodes, k, false);
        $('.pos', el).textContent = `${row.it}. it.`;
      };
      $$('[data-p]', el).forEach((b) => (b.onclick = () => { k = Math.max(0, Math.min(dj.rows.length - 1, k + +b.dataset.p)); paint(); }));
      paint();
    };
    $('#ag', el).onchange = () => { key = $('#ag', el).value; const ns = Object.keys(G[key].pos).sort(); fillSel(ns[0], ns[0]); run(); };
    $('#ago', el).onclick = run; $('#ap', el).onchange = run; $('#ad', el).onchange = run;
    run();
  }


  /* ===================== Megoldásszövegek (újrahasznosítható) ===================== */
  function ffText(g, firstStr) {
    const nodes = Object.keys(g.pos);
    const fp = firstStr ? String(firstStr).split(/[,\s–-]+/).filter(Boolean) : null;
    const r = A.fordFulkerson(nodes, g.edges, g.s || 's', g.t || 't', fp && fp.length > 1 ? fp : null);
    let h = `<p class="hint">Kezdetben minden élen 0 a folyam.${fp ? ` Az első javító út a megadott ${fp.join('–')}.` : ''} A további utak választása tetszőleges, a maximum ugyanaz.</p><ol class="steps">${r.steps.map((st) => {
      const parts = st.edges.map((e) => (e.fwd ? `(${e.u},${e.v})` : `(${e.v}←${e.u}) hátra`));
      return `<li><b>${st.seq.join('–')}</b>: ${parts.join(', ')}. δ = <b>${st.delta}</b>${st.d2 !== Infinity ? ` (δ₁ = ${st.d1}, δ₂ = ${st.d2})` : ''}.</li>`;
    }).join('')}</ol>`;
    h += `<p>Nincs több javító út. A maximális folyam értéke <span class="result">${r.value}</span>. Egy minimális vágás: X = {${r.cut.join(', ')}}, értéke ${r.cutValue.value}.</p>`;
    const cutIdx = new Set(g.edges.map((e, i) => (r.cut.includes(e[0]) && !r.cut.includes(e[1]) ? i : -1)).filter((i) => i >= 0));
    h += `<div class="gbox">${drawGraph(g, { flows: r.flow.map((f) => f.f), cut: cutIdx, nodeCls: Object.fromEntries(r.cut.map((n) => [n, 'inX'])) })}</div>`;
    return h;
  }
  function pruferDecText(code) {
    const c = Array.isArray(code) ? code : String(code).split(/[^0-9]+/).filter(Boolean).map(Number);
    const n = c.length + 1, r = A.pruferDecode(c);
    let h = `<div class="tbl-wrap"><table class="t"><tr><th>i</th><th>vizsgált sorozat</th><th>vᵢ</th><th>él (uᵢ, vᵢ)</th></tr>`;
    r.edges.forEach(([u, v], i) => { const seq = [...r.v.slice(0, i), ...c.slice(i)]; h += `<tr><td>${i + 1}</td><td class="l">(${seq.join(',')})</td><td class="hl">${v}</td><td>(${u},${v})</td></tr>`; });
    return h + `</table></div><p>A fában a <span class="result">${r.edges.map(([u, v]) => `(${u},${v})`).join(', ')}</span> élek vannak benne.</p><div class="gbox">${treeSvg(n, r.edges)}</div>`;
  }
  function pruferEncText(n, edges) {
    const es = typeof edges === 'string' ? [...edges.matchAll(/(\d+)\s*,\s*(\d+)/g)].map((m) => [+m[1], +m[2]]) : edges;
    const r = A.pruferEncode(n, es);
    return `<ol class="steps">${r.code.map((c, i) => `<li>Legkisebb sorszámú elsőfokú pont: ${r.removed[i]} → elhagyjuk, a szomszédját (<b>${c}</b>) felírjuk.</li>`).join('')}</ol><p>Prüfer-kód: <span class="result">(${r.code.join(',')})</span></p><div class="gbox">${treeSvg(n, es)}</div>`;
  }
  function dnfText(f) {
    const r = A.dnf(f);
    return ttTable(r.tt, [A.show(A.parse(f))], (row) => row.vals[0]) + `<p>Az igaz sorokból (kiemelve) a teljes DNF:</p><p class="mono dnf"><mark>${r.text}</mark></p>`;
  }
  function entText(prem, concl) {
    const P2 = Array.isArray(prem) ? prem : String(prem).split(';').map((x) => x.trim()).filter(Boolean);
    const r = A.entails(P2, concl), k = P2.length;
    return ttTable(r.tt, [...P2.map((x) => A.show(A.parse(x))), A.show(A.parse(concl))], (row) => row.vals.slice(0, k).every(Boolean) && !row.vals[k]) +
      (r.valid ? `<p><span class="result">Helyes</span>: nincs olyan sor, ahol minden premissza igaz, a konklúzió hamis.</p>` : `<p><span class="result">Nem helyes</span>: pl. ${r.tt.vlist.map((v) => `|${v}| = ${r.counter[0].env[v] ? 'i' : 'h'}`).join(', ')} esetén a premisszák igazak, a konklúzió hamis (kiemelt sor).</p>`);
  }
  function eqText(f1, f2) {
    const r = A.equivalent(f1, f2);
    return ttTable(r.tt, [A.show(A.parse(f1)), A.show(A.parse(f2))], (row) => row.vals[0] !== row.vals[1]) + (r.eq ? `<p><span class="result">Ekvivalensek</span>: minden sorban azonos az értékük.</p>` : `<p><span class="result">Nem ekvivalensek</span>: a kiemelt sor(ok)ban eltérnek.</p>`);
  }
  function ttMini(fs) { const r = A.truthTable(fs); return ttTable(r, fs.map((f) => A.show(A.parse(f)))); }
  function dijText(g, s) {
    const nodes = Object.keys(g.pos).sort(), r = A.dijkstra(nodes, g.edges, s, false);
    const tree = new Set(r.tree.map(([a, b]) => edgeIndex(g, a, b, true)));
    return `<div class="tbl-wrap">${dijkstraTable(r, nodes, r.rows.length - 1, false)}</div><p>A legrövidebb utak fenyőjének élei: <span class="result">${r.tree.map(([a, b]) => `(${a}, ${b})`).join(', ')}</span></p><div class="gbox">${drawGraph(g, { tree, dl: Object.fromEntries(nodes.map((n) => [n, r.d[n]])) })}</div>`;
  }
  function mstText(g, kind, s) {
    const nodes = Object.keys(g.pos).sort();
    const artN = (i) => ([1, 5].includes(i + 1) ? 'az' : 'a') + ` ${i + 1}.`;
    const artL = (x) => ('AEFILMNORSXYÁÉÍÓÖŐÚÜŰ'.includes(String(x)[0].toUpperCase()) ? 'az ' : 'a ') + x;
    const cap = (t) => t[0].toUpperCase() + t.slice(1);
    if (kind === 'prim') {
      const pr = A.prim(nodes, g.edges, s);
      return `<p>A Prim algoritmus abból a gráfból indul ki, amelyik egyedül ${artL(s)} pontot tartalmazza. ${cap(pr.steps.map((x, i) => `${artN(i)} lépésben hozzáveszi a (${x.from}, ${x.to}) élt [${x.w}] és ${artL(x.to)} pontot`).join(', '))}. Összsúly: <span class="result">${pr.weight}</span></p><div class="gbox">${drawGraph(g, { tree: new Set(pr.steps.map((x) => edgeIndex(g, x.from, x.to, true))), nodeCls: { [s]: 'cur' } })}</div>`;
    }
    const kr = A.kruskal(nodes, g.edges);
    return `<p>A Kruskal algoritmus abból az üres gráfból indul ki, mely tartalmazza az összes pontot. ${cap(kr.steps.map((e, i) => `${artN(i)} lépésben hozzáveszi a (${e[0]}, ${e[1]}) élt [${e[2]}]`).join(', '))}. Összsúly: <span class="result">${kr.weight}</span></p>${kr.skipped.length ? `<p class="hint">Kihagyva (kört zárna): ${kr.skipped.map((e) => `(${e[0]},${e[1]})`).join(', ')}.</p>` : ''}<div class="gbox">${drawGraph(g, { tree: new Set(kr.steps.map((e) => g.edges.indexOf(e))) })}</div>`;
  }

  // közös eszközök a többi modulnak (learn.js)
  window.UI = { heroHTML,
    $, $$, esc, fmt, big, neg, store, reduce, drawGraph, edgeIndex, treeSvg, ttTable, dijkstraTable, euclidTable,
    congText, dioText, powText, rsaText, ffText, pruferDecText, pruferEncText, dnfText, entText, eqText, ttMini, dijText, mstText,
    confetti: (x, y) => confetti(x, y), scramble: (el) => scramble(el), topicById, cardHTML, mountSolver, rerender: () => render(),
  };

  /* ===================== Router ===================== */
  function parseRoute() { return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); }
  let first = true;
  function render() {
    const r = parseRoute();
    const main = $('#main');
    const go = () => {
      let html, after = null;
      switch (r[0]) {
        case undefined: html = first && $('#pre') ? null : pageHome(); after = () => { mountHero(); if (window.EXT && window.EXT.homeAfter) window.EXT.homeAfter(); }; break;
        case 'temak': html = pageTopics(); break;
        case 'tema': html = pageTopic(r[1]); after = () => { const t = topicById(r[1]); if (t) mountSolver($('#solverMount'), t.solver, takePreset(t.solver)); }; break;
        case 'minta': html = pageExam(r[1]); break;
        case 'gyakorlas': html = pagePractice(r[1]); break;
        case 'megoldo': html = pageSolvers(r[1]); after = () => { const id = $('#solverMount').dataset.id; mountSolver($('#solverMount'), id, takePreset(id)); }; break;
        default: {
          const ext = window.EXT && window.EXT.pages[r[0]];
          if (ext) { const o = ext(r); html = o.html; after = o.after; } else { html = pageHome(); after = mountHero; }
        }
      }
      if (html === null) { const pre = $('#pre'); pre.removeAttribute('id'); pre.insertAdjacentHTML('afterend', pageHome(true)); } // első betöltés: az előrenderelt hős marad (nem villan, nem animál újra)
      else main.innerHTML = html;
      const tAcc = r[0] === 'tema' || r[0] === 'lecke' ? r[1] : (r[0] === 'edzes' && window.Gen && Gen.GEN[r[1]] ? Gen.GEN[r[1]].topic : '');
      if (tAcc) main.dataset.t = tAcc; else delete main.dataset.t;
      renderNav(r);
      if (after) after();
      const h1 = $('[data-scramble]', main); if (h1 && !first) scramble(h1);
      document.title = (h1 ? h1.textContent + ' · ' : '') + 'dmatek vizsga';
      if (!first) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
      first = false;
    };
    if (document.startViewTransition && !reduce && !first) { const vt = document.startViewTransition(go); [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p && p.catch(() => {})); } else go();
  }
  let presetSlot = null;
  const takePreset = (id) => { const p = presetSlot && presetSlot.topic === id ? presetSlot : null; presetSlot = null; return p; };
  window.addEventListener('hashchange', render);

  /* ===================== Események (delegálva) ===================== */
  document.addEventListener('click', (e) => {
    const rv = e.target.closest('[data-reveal]');
    if (rv) { const b = $('#rv' + rv.dataset.reveal); const open = b.classList.toggle('open'); rv.textContent = open ? 'Megoldás elrejtése' : 'Hivatalos megoldás'; return; }
    const sv = e.target.closest('[data-solve]');
    if (sv) {
      e.stopPropagation();
      const p = JSON.parse(sv.dataset.solve);
      const map = { rsa: 'szam', cong: 'szam', pow: 'szam', dio: 'szam', ff: 'folyam', prufer: 'graf', ent: 'logika', dnf: 'logika', eq: 'logika', algo: 'algo' };
      const sid = map[p.kind] || p.topic;
      const pre = { ...p, topic: sid };
      if (p.kind === 'ff') { pre.first = p.first; pre.cut = p.cut; }
      if (p.kind === 'algo') { pre.prim = p.prim || Object.keys(G[p.graph].pos).sort()[0]; }
      presetSlot = pre;
      const target = '#/megoldo/' + sid;
      if (location.hash === target) render(); else location.hash = target;
      return;
    }
    const kn = e.target.closest('[data-know]');
    if (kn) {
      e.stopPropagation();
      const card = kn.closest('[data-card]'); const all = known();
      if (kn.dataset.know === '1') { all[card.dataset.card] = 1; confetti(e.clientX, e.clientY); } else delete all[card.dataset.card];
      store.set('dm-known', all);
      setTimeout(() => { if (parseRoute()[0] === 'gyakorlas') { const y = scrollY; render(); requestAnimationFrame(() => scrollTo(0, y)); } else card.classList.remove('on'); }, kn.dataset.know === '1' ? 650 : 150);
      return;
    }
    const fl = e.target.closest('.flip');
    if (fl && !e.target.closest('button,a')) fl.classList.toggle('on');
  });
  document.addEventListener('keydown', (e) => { const fl = e.target.closest && e.target.closest('.flip'); if (fl && (e.key === 'Enter' || e.key === ' ') && e.target === fl) { e.preventDefault(); fl.classList.toggle('on'); } });

  /* spotlight */
  document.addEventListener('pointermove', (e) => { const c = e.target.closest && e.target.closest('.spot'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });

  /* text scramble */
  function scramble(el) {
    if (reduce || el.textContent.length > 34) return;
    const target = el.textContent, chars = '∧∨¬→↔≡∑∂01ABCDst';
    let frame = 0; const total = 18;
    const q = [...target].map((ch, i) => ({ ch, start: Math.floor(Math.random() * 6), end: 6 + Math.floor(Math.random() * 12) + Math.floor(i / 3) }));
    const tick = () => {
      let out = '', done = 0;
      q.forEach((x) => { if (frame >= x.end || x.ch === ' ') { out += x.ch; done++; } else if (frame >= x.start) out += chars[Math.floor(Math.random() * chars.length)]; else out += x.ch; });
      el.textContent = out;
      if (done < q.length && frame < total + 30) { frame++; requestAnimationFrame(tick); } else el.textContent = target;
    };
    tick();
  }

  /* confetti (kis részecske-fizika) */
  const cv = $('#confetti'), cx = cv.getContext('2d'); let parts = [], raf = 0;
  function confetti(x, y) {
    if (reduce) return;
    cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const cols = ['#FFD43B', '#2F57E0', '#1A2238', '#C93A3A'];
    for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 6, c: cols[i % 4], life: 70 + Math.random() * 30 }); }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach((p) => { p.vy += 0.28; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); cx.restore(); });
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 20);
    raf = parts.length ? requestAnimationFrame(step) : (cx.clearRect(0, 0, innerWidth, innerHeight), 0);
  }

  /* egyéni kurzor: pont + lerp gyűrű */
  if (matchMedia('(pointer: fine)').matches && !reduce) {
    document.documentElement.classList.add('cur');
    const dot = $('.cursor-dot'), ring = $('.cursor-ring');
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate3d(${mx}px,${my}px,0)`; const h = e.target.closest && e.target.closest('a,button,select,input,.flip,[role=button]'); ring.classList.toggle('hov', !!h); }, { passive: true });
    addEventListener('pointerdown', () => ring.classList.add('down')); addEventListener('pointerup', () => ring.classList.remove('down'));
    document.addEventListener('mouseleave', () => { mx = my = -100; });
    // teljesítmény: a rAF-ciklus csak mozgás közben fut, nyugalomban leáll
    let running = false;
    const loop = () => { rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) requestAnimationFrame(loop); else running = false; };
    addEventListener('pointermove', () => { if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });
  }

  // defer-rel betöltve: a DOMContentLoaded mindkét csomag lefutása után jön (learn.js EXT-je ekkor már kész)
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', render); else render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
