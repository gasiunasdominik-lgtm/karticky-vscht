// Jedno tlačítko: žebříky (zebriky.json) – malé kroky od základů. Krok = krátký text + vzor + úlohy.
// Dál až po 3 správných za sebou (úlohy se v kroku neopakují, dokud nejsou všechny použité).
// Chyba → postup po krocích + podobný vyřešený příklad; „Pořád nerozumím“ nebo 3 chyby → o krok zpět a zápis do k_chybi.
// Zvládnuté kroky se vracejí jako opakování (1, 2, 4, 8, 16, 30 dní) – vždy dřív než nová látka.
// Test nanečisto (žebříky s `casti`): úlohy ze všech částí bez nápověd → odhad bodů; slabé kroky jdou hned do opakování.
// Základy (`zak`): 5× správně a výběr do 20 s, jinak se počítá půl – musí jít samy. Pořadí učení `ord` (základy dřív).
// Papírový test: zapíšeš body po částech → části pod 60 % pošlou zvládnuté kroky hned do opakování.
// Co přijde: body kroku v testu × (1 − odhad, jak ho umíš). Odhad = posledních 5 odpovědí + papírový test po částech; „Nevím“ a „Tipoval jsem“ = neumím.
// Který předmět je na řadě, určuje plán v app.js (focus), ruční volba předmětu platí jen dnes. Přípravu na test skládá autoPlan().
import { vizual } from './sceny.js';
const GAP = [1, 1, 2, 4, 8, 16, 30], KEY = 'k_zeb', NEED = 3, NEED_Z = 5;
// limit pro „automaticky“: 20 s + čas na přečtení (dlouhé možnosti s rovnicemi ~ 40–60 s)
const FASTOF = u => Math.min(60, 20 + Math.round(((u.q || '') + (u.o || []).join('')).replace(/<[^>]+>/g, '').length / 10));
export function initZeb(Z, A) {          // A = { el, H, btns, ls, today, toast, save(), redraw(), extra(box), prio(z) }
  let S = A.ls.get(KEY, { st: {}, days: {}, tests: [] }); S.tests = S.tests || [];
  const store = () => { A.ls.set(KEY, S); A.save(); };
  const k = (z, i) => `${z.id}:${i}`, st = key => S.st[key] || {};
  let V = null, T = null, P = null;   // P = zápis papírového testu   // V = aktuální úloha žebříku, T = běžící test nanečisto
  let RV = 0;                            // kolik opakování šlo za sebou
  let FS = null;                         // předmět, který má na řadě plán
  const sel = () => S.pickD === A.today() ? S.pickS || null : null, pickS = () => sel() || FS;   // ručně zvolený předmět (jen na dnešek) má přednost
  const dz = id => S.dz && S.dz.d === A.today() ? S.dz.n[id] || 0 : 0, dzAdd = (id, n) => { S.dz = { d: A.today(), n: { ...(S.dz && S.dz.d === A.today() ? S.dz.n : {}), [id]: dz(id) + n } }; };   // úlohy dnes po žebřících
  const zak = (z, i) => !!(z.zak && z.zak.includes(i)), need = (z, i) => zak(z, i) ? NEED_Z : NEED;
  const partOf = (z, i) => (z.casti || []).find(c => c.k.includes(i)), papOf = z => S.tests.filter(t => t.z === z.id && t.pap && t.parts).slice(-1)[0];
  const share = (z, c) => { const t = papOf(z); return t && t.parts[c.n] != null ? Math.min(1, t.parts[c.n] / c.b) : null; };
  function umi(z, i) {                   // odhad 0–1, jak krok umíš
    const r = st(k(z, i)), h = r.h || []; if (!r.seen && !r.m && !h.length) return 0;
    let e = h.length ? h.reduce((a, x) => a + x[1], 0) / (h.length + 1) : r.m ? Math.min(.8, .3 + .1 * (r.b || 1)) : .1;
    if (!r.m) e = Math.min(e, .6);
    const c = partOf(z, i), p = c ? share(z, c) : null;
    if (p != null && p < e) { const t = papOf(z), w = 1 / (1 + h.filter(x => x[0] > t.d).length / 2); e = w * p + (1 - w) * e; }   // papír má váhu, dokud ho nepřebijí novější odpovědi
    return e;
  }
  const body = (z, i) => { const c = partOf(z, i); return c ? c.b / c.k.length : 100 / z.k.length; };
  const zisk = (z, i) => body(z, i) * (zak(z, i) ? 1.5 : 1) * (1 - umi(z, i));
  function ordOf(z) {                    // základy, pak části podle ztracených bodů v papírovém testu; uvnitř části pořadí žebříku
    const o = z.ord || z.k.map((_, i) => i); if (!z.casti || !papOf(z)) return o;
    const lost = i => { const c = partOf(z, i); return zak(z, i) ? 1e3 : c ? c.b * (1 - (share(z, c) ?? 0)) : 0; };
    return [...o].sort((a, b) => lost(b) - lost(a));
  }
  const curOf = z => { const i = ordOf(z).find(i => !st(k(z, i)).m); return i == null ? null : i; };
  const sorted = () => [...Z].sort((a, b) => (A.prio ? A.prio(a) - A.prio(b) : 0));
  const due = () => sorted().filter(z => !pickS() || z.s === pickS()).flatMap(z => z.k.map((_, i) => ({ z, i }))
    .filter(({ i }) => { const r = st(k(z, i)); return r.m && r.nx <= A.today(); }).sort((a, b) => zisk(z, b.i) - zisk(z, a.i)));
  const active = () => { const L = sorted(); return (pickS() ? L.filter(z => z.s === pickS()) : L).find(z => curOf(z) != null); };
  // příprava na test: co neumím, rozdělené na dny; zkušební test 4 dny předem, den předem jen opakování
  function autoPlan(z) {
    const t = A.test(z), td = A.today(), out = []; if (!t || t.day < td) return out; const D = t.day, lp = papOf(z);
    const zk = z.casti && D - 4 >= td && !(lp && lp.d >= D - 5) ? D - 4 : null, slabe = ordOf(z).filter(i => umi(z, i) < .75), dny = [];
    for (let d = td; d < D - 1; d++) if (zk == null || (d !== zk && d !== zk + 1)) dny.push(d);
    // nejvýš 6 kroků denně: když se vše nevejde, zůstane to, co dá nejvíc bodů
    const ber = new Set([...slabe].sort((a, b) => zisk(z, b) - zisk(z, a)).slice(0, 6 * dny.length)), todo = slabe.filter(i => ber.has(i)), zbyde = slabe.length - todo.length;
    const n = Math.max(1, Math.ceil(todo.length / Math.max(1, dny.length))), se = Math.max(1, Math.floor(dny.length / Math.max(1, todo.length)));   // n kroků na den, nebo se dní na krok
    let vic = 0;
    dny.forEach((d, j) => {
      if (j % se) return; const kr = todo.slice(j / se * n, (j / se + 1) * n); if (!kr.length) return;
      if (d - td > 7) { vic += kr.length; return; }
      out.push({ d, t: kr.slice(0, 3).map(i => z.k[i].n).join(' · ') + (kr.length > 3 ? ` · a ještě ${kr.length - 3}` : '') });
    });
    if (vic) out.push({ d: td + 8, t: `zbylé kroky (${vic}) podle toho, jak půjdou tyhle` });
    if (zk != null) out.push({ d: zk, t: 'zkušební test na papír, celý a na čas; body zapiš v Učit → Další možnosti' }, { d: zk + 1, t: 'oprava podle klíče, pak nejslabší části' });
    if (D - 1 >= td) out.push({ d: D - 1, t: 'jen opakování a tahák, žádná nová látka' + (zbyde ? `; na ${zbyde} kroků s nejmenším ziskem čas nevyjde` : '') });
    out.push({ d: D, t: t.n }); return out.sort((a, b) => a.d - b.d);
  }
  const today = () => S.days[A.today()] || 0, streak = () => { let n = 0, d = A.today() - (today() ? 0 : 1); while (S.days[d]) { n++; d--; } return n; };
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function pickItem(z, i) {
    const key = k(z, i), r = { ...st(key) }, n = z.k[i].u.length; let us = (r.us || []).filter(x => x < n);
    if (us.length >= n) us = r.lu != null ? [r.lu] : [];
    const free = [...Array(n).keys()].filter(x => !us.includes(x)), u = free[Math.random() * free.length | 0];
    S.st[key] = { ...r, us: [...us, u] }; return u;
  }
  function nextView() {
    const d = due(), z = active();       // po 3 opakováních jedna úloha nové látky, ať opakování nezablokuje postup
    if (d.length && (RV < 3 || !z)) { RV++; const { z, i } = d[0]; V = { z, i, mode: 'q', u: pickItem(z, i), rev: true, t0: Date.now() }; return; }
    RV = 0; if (!z) { V = null; return; }
    const i = curOf(z), r = st(k(z, i));
    V = r.seen ? { z, i, mode: 'q', u: pickItem(z, i), t0: Date.now() } : { z, i, mode: 'learn' };
  }
  function stepBack(why) {
    const key = k(V.z, V.i), r = { ...st(key), bad: 0, ok: 0, seen: false, ts: Date.now() }; S.st[key] = r;
    const o = ordOf(V.z), pi = o[o.indexOf(V.i) - 1];
    if (pi != null) { const pk = k(V.z, pi); S.st[pk] = { ...st(pk), m: false, ok: 0, seen: false, ts: Date.now() }; V.msg = `${why} Vrátím tě o krok zpět („${V.z.k[pi].n}“), tam je základ, na kterém tohle stojí. Pak se sem vrátíš.`; }
    else V.msg = `${why} Projdeme krok znovu od vysvětlení.`;
    const L = A.ls.get('k_chybi', []); const u = V.z.k[V.i].u[V.u]; L.push({ t: V.z.id, n: 'krok ' + (V.i + 1), i: 0, x: `${V.z.k[V.i].n}: ${(u.q || '').replace(/<[^>]+>/g, '').slice(0, 90)}`, d: A.today() }); A.ls.set('k_chybi', L.slice(-200));
  }
  function answer(ok) {
    const key = k(V.z, V.i), r = { ...st(key) }, sec = (Date.now() - V.t0) / 1000; r.lu = V.u; r.ts = Date.now();
    S.days[A.today()] = today() + 1; dzAdd(V.z.id, 1); V.prev = st(key); V.ok = ok; V.msg = '';   // prev = stav před odpovědí (pro „Tipoval jsem“)
    { const u = V.z.k[V.i].u[V.u], pul = u.o && (u.o.length <= 2 || sec > 60); r.h = [...(r.h || []), [A.today(), ok ? (pul ? .5 : 1) : 0]].slice(-5); }
    if (V.rev) {
      if (ok) { const slow = sec > (zak(V.z, V.i) ? FASTOF(V.z.k[V.i].u[V.u]) : 40); r.b = Math.min(6, (r.b || 1) + (slow ? 0 : 1)); r.nx = A.today() + GAP[r.b]; if (slow && zak(V.z, V.i)) V.msg = `Správně, ale ${Math.round(sec)} s – základ má jít sám. Přijde zas brzy.`; }
      else if ((r.b || 1) >= 3) { r.b = 1; r.nx = A.today() + 1; V.msg = 'Dřív ti to šlo, zítra to ověřím znovu.'; }
      else { r.m = false; r.ok = 0; r.bad = 0; V.msg = 'Tohle ještě nesedí, krok se vrací do učení.'; }
      S.st[key] = r;
    } else if (ok) {
      const u0 = V.z.k[V.i].u[V.u], half = u0.o && u0.o.length <= 2;   // 2 možnosti = dá se uhodnout → jen půl
      const N = need(V.z, V.i), slow = zak(V.z, V.i) && u0.o && sec > FASTOF(u0);   // základ: pomalu = ještě není automatické
      r.ok = (r.ok || 0) + (half || slow ? 0.5 : 1); r.bad = 0;
      if (r.ok >= N) {
        r.m = true; r.b = 1; r.nx = A.today() + 1; const o = ordOf(V.z), nx = V.z.k[o[o.indexOf(V.i) + 1]];
        V.msg = nx ? `Krok zvládnutý (${N}× za sebou). Další: ${nx.n}.` : 'Žebřík prošlý. Projít ale neznamená umět to v testu – ověř to testem nanečisto (tlačítko dole).';
      } else V.msg = slow ? `Správně, ale trvalo to ${Math.round(sec)} s. Tady má jít do ${FASTOF(u0)} s – počítám půl. Ještě ${N - r.ok}×.` : half ? `Správně, ale ze 2 možností se dá hádat – počítám půl. Ještě ${N - r.ok}× a jdeš dál.` : `Ještě ${N - r.ok}× správně a jdeš dál.`;
      S.st[key] = r;
    } else {
      r.ok = 0; r.bad = (r.bad || 0) + 1; S.st[key] = r;
      if (r.bad >= 3) stepBack('Třikrát za sebou nevyšlo.');
    }
    V.mode = 'fb'; store(); A.redraw();
  }
  // ---- zobrazení vysvětlení: „Proč“ jako číslované kroky, když jde o řetěz „a → b → c“
  function why(p) {
    if (!p) return null;
    if (/<(ol|p|div|ul)\b/.test(p)) return A.H('ucont', p);
    const parts = p.split(/\s+→\s+|;\s+/).filter(Boolean);
    if (parts.length < 2) return A.H('ucont', p);
    const ol = A.el('ol', 'usteps'); parts.forEach(x => { const li = A.el('li'); li.appendChild(A.H('ucont', x)); ol.appendChild(li); }); return ol;
  }
  // ---- puzzle: sestav rovnici z dílků (látky + strana + koeficienty; dílky navíc jsou typické záměny)
  function puzzle(u, st0, onDone) {
    const P2 = u.puz, w = A.el('div', 'pz');
    if (!st0.tiles) st0.tiles = shuf([...P2.L, ...P2.R].map(x => x[1]).concat(P2.x || [])).map(f => ({ f, s: null, n: 1 }));
    if (!st0.side) st0.side = 'L';
    const rd = () => { w.innerHTML = ''; draw2(); };
    function row(side, label) {
      const r = A.el('div', 'pz-row'); r.appendChild(A.el('div', 'meta', label));
      const tl = st0.tiles.filter(t => t.s === side);
      if (!tl.length) r.appendChild(A.el('div', 'note', 'prázdné'));
      tl.forEach((t, j) => {
        if (j) r.appendChild(A.el('span', 'pz-plus', '+'));
        const g = A.el('span', 'pz-t on');
        const m = A.el('button', 'pz-c', '−'), n = A.el('b', 'pz-n' + (t.n > 1 ? '' : ' dim'), String(t.n)), p = A.el('button', 'pz-c', '+'), f = A.el('button', 'pz-f', t.f);
        [m, p, f].forEach(b => b.type = 'button');
        m.onclick = () => { t.n = Math.max(1, t.n - 1); rd(); }; p.onclick = () => { t.n = Math.min(16, t.n + 1); rd(); }; f.onclick = () => { t.s = null; t.n = 1; rd(); };
        g.append(m, n, p, f); r.appendChild(g);
      });
      return r;
    }
    function draw2() {
      w.append(row('L', 'Vlevo (výchozí látky)'), A.el('div', 'pz-arrow', '→'), row('R', 'Vpravo (produkty)'));
      const sw = A.el('div', 'pz-sw');
      for (const [s2, lab] of [['L', 'Přidávám vlevo'], ['R', 'Přidávám vpravo']]) { const b = A.el('button', 'pz-side' + (st0.side === s2 ? ' on' : ''), lab); b.type = 'button'; b.onclick = () => { st0.side = s2; rd(); }; sw.appendChild(b); }
      w.appendChild(sw);
      const pool = A.el('div', 'pz-pool');
      st0.tiles.filter(t => !t.s).forEach(t => { const b = A.el('button', 'pz-t', t.f); b.type = 'button'; b.onclick = () => { t.s = st0.side; rd(); }; pool.appendChild(b); });
      w.appendChild(pool);
      w.appendChild(A.el('div', 'note', 'Ťukni na dílek → jde na vybranou stranu. − / + mění koeficient, ťuknutí na látku ji vrátí. Některé dílky jsou navíc.'));
      const ok = A.el('button', 'primary uwide', 'Zkontrolovat'); ok.type = 'button';
      ok.onclick = () => {
        const want = {}; P2.L.forEach(([n, f]) => want[f] = { s: 'L', n }); P2.R.forEach(([n, f]) => want[f] = { s: 'R', n });
        const msg = [];
        for (const t of st0.tiles) {
          const W2 = want[t.f];
          if (t.s && !W2) msg.push(`${t.f} do rovnice nepatří`);
          else if (W2 && !t.s) msg.push(`chybí ${t.f}`);
          else if (W2 && t.s !== W2.s) msg.push(`${t.f} patří ${W2.s === 'L' ? 'vlevo' : 'vpravo'}`);
        }
        if (!msg.length) {   // látky sedí → koeficienty (porovnat poměr, kdyby někdo vše zdvojnásobil)
          const tl = st0.tiles.filter(t => t.s), g0 = tl.reduce((a, t) => { const gg = (x, y) => y ? gg(y, x % y) : x; return gg(a, t.n); }, 0);
          if (tl.some(t => t.n / g0 !== want[t.f].n)) msg.push('látky i strany sedí, ale koeficienty ne – spočítej prvky na obou stranách');
        }
        onDone(!msg.length, msg.join(' · '));
      };
      w.appendChild(ok);
    }
    draw2(); return w;
  }
  function optBtns(u, onPick) {
    const w = A.el('div', 'pt-opts');
    shuf(u.o).forEach(o => { const b = A.el('button', 'pt-o'); b.type = 'button'; b.appendChild(A.H('zb-o', o)); b.onclick = () => onPick(o); w.appendChild(b); });
    return w;
  }
  function foot(box) {
    box.appendChild(A.el('div', 'zb-foot note', `dnes ${today()} · série ${streak()} ${streak() === 1 ? 'den' : streak() > 1 && streak() < 5 ? 'dny' : 'dní'} · můžeš kdykoli skončit`));
    const more = document.createElement('details'); more.className = 'zb-more'; more.appendChild(A.el('summary', null, 'Další možnosti')); box.appendChild(more); const box0 = box; box = more;
    for (const z of [(V && V.z) || active() || sorted()[0]]) if (z.casti) {
      const L = S.tests.filter(t => t.z === z.id), last = L.filter(t => !t.pap).slice(-1)[0], lp = L.filter(t => t.pap).slice(-1)[0];
      const b = A.el('button', 'ghost uwide', `Test nanečisto: ${z.n.split(' – ')[0]} (20 otázek, bez nápověd)${last ? ` · minule ~${last.pts} b` : ''}`); b.type = 'button'; b.onclick = () => startTest(z); box.appendChild(b);
      const b2 = A.el('button', 'ghost uwide', `Zapsat body z papírového testu${lp ? ` · minule ${lp.pts} b` : ''}`); b2.type = 'button'; b2.onclick = () => { P = { z }; A.redraw(); window.scrollTo({ top: 0 }); }; box.appendChild(b2);
    }
    A.extra(box); box = box0;
  }
  // ---- test nanečisto
  function startTest(z) {
    const tot = z.casti.reduce((a, c) => a + c.b, 0), N = 20, q = [];
    for (const c of z.casti) {
      const n = Math.max(2, Math.round(N * c.b / tot)), pool = [];
      for (const i of c.k) (z.k[i] ? z.k[i].u : []).forEach((u, j) => pool.push({ i, j, w: u.pap ? 2 : 1 }));
      const pick = shuf(pool.flatMap(x => Array(x.w).fill(x))).filter((x, idx, a) => a.findIndex(y => y.i === x.i && y.j === x.j) === idx).slice(0, n);
      pick.forEach(x => q.push({ ...x, c: c.n }));
    }
    T = { z, q: shuf(q), n: 0, res: [], shown: false }; A.redraw(); window.scrollTo({ top: 0 });
  }
  function drawTest(box) {
    const { z } = T;
    if (T.n >= T.q.length) return testResult(box);
    const it = T.q[T.n], u = z.k[it.i].u[it.j], c = A.el('div', 'card ucard zb');
    c.append(A.el('div', 'meta', `Test nanečisto · ${T.n + 1}/${T.q.length} · část ${it.c} · bez nápověd`), A.H('q zb-q', u.q));
    const go = ok => { T.res.push({ ...it, ok, pap: !u.o }); T.n++; T.shown = false; A.redraw(); window.scrollTo({ top: 0 }); };
    if (u.o) { c.appendChild(optBtns(u, o => go(o === u.a))); box.appendChild(c); }
    else if (u.puz) { T.pz = T.pz && T.pz.n === T.n ? T.pz : { n: T.n }; c.appendChild(puzzle(u, T.pz, ok => go(ok))); box.appendChild(c); }
    else {
      box.appendChild(c);
      if (T.shown) { c.append(A.el('div', 'meta', 'Správně je'), A.H('a', u.a)); box.appendChild(A.btns([['Měl jsem to celé', 'g3', () => go(true)], ['Neměl / jen část', 'g1', () => go(false)]])); }
      else box.appendChild(A.btns([['Napsal jsem – ukázat řešení', 'primary', () => { T.shown = true; A.redraw(); }]]));
    }
    const e = A.el('button', 'ghost uwide', 'Ukončit test'); e.type = 'button'; e.onclick = () => { T = null; A.redraw(); }; box.appendChild(e);
  }
  function testResult(box) {
    const { z } = T, rows = [], weak = new Set(); let pts = 0;
    for (const c of z.casti) {
      const R = T.res.filter(r => r.c === c.n); if (!R.length) continue;
      const sc = R.reduce((a, r) => a + (r.ok ? (r.pap ? 1 : 0.75) : 0), 0) / R.length;   // výběr z možností je v testu snazší než psaní → 0,75
      pts += sc * c.b; rows.push(`${c.n}: ${R.filter(r => r.ok).length}/${R.length} → ~${Math.round(sc * c.b)} z ${c.b} b`);
      R.filter(r => !r.ok).forEach(r => weak.add(r.i));
    }
    pts = Math.round(pts);
    if (!T.saved) {
      T.saved = true; S.tests.push({ z: z.id, d: A.today(), pts });
      for (const i of weak) { const key = k(z, i), r = st(key); if (r.m) S.st[key] = { ...r, nx: A.today(), b: 1, ts: Date.now() }; }
      store();
    }
    const c = A.el('div', 'card ucard ures ' + (pts >= 50 ? 'ok' : ''));
    c.append(A.el('div', 'meta', 'Test nanečisto – odhad'), A.el('h2', null, `~${pts} bodů ze 100`), A.el('p', null, rows.join(' · ')));
    c.appendChild(A.el('p', 'note', 'Odhad je hrubý: u výběru z možností počítám jen 3/4 bodu, protože v testu píšeš sám. Nejpřesnější je papírový zkušební test (reMarkable → OACC) – body pak zapiš přes Další možnosti.'));
    if (weak.size) { c.appendChild(A.el('div', 'meta', 'Slabá místa – přijdou hned jako opakování')); const ul = A.el('ul'); [...weak].sort((a, b) => ordOf(z).indexOf(a) - ordOf(z).indexOf(b)).forEach(i => ul.appendChild(A.el('li', null, z.k[i].n))); c.appendChild(ul); }
    box.appendChild(c); box.appendChild(A.btns([['Hotovo', 'primary', () => { T = null; V = null; A.redraw(); }]]));
  }
  function drawPaper(box) {
    const { z } = P, c = A.el('div', 'card ucard zb');
    c.append(A.el('div', 'meta', 'Papírový test – zapiš body po částech'), A.el('p', 'note', 'Části pod 60 % pošlou svoje kroky hned do opakování.'));
    const inp = {};
    const PS = [...z.casti].sort((a, b) => a.n.localeCompare(b.n)), cz = x => String(x).replace('.', ',');
    for (const p of PS) { const l = A.el('label', 'zb-pap', `Část ${p.n} (max ${p.b}) `), e = document.createElement('input'); e.type = 'number'; e.min = 0; e.max = p.b; e.step = 0.5; e.inputMode = 'decimal'; inp[p.n] = e; l.appendChild(e); c.appendChild(l); }
    if (P.res) { c.append(A.el('h2', null, `${cz(P.res.pts)} bodů ze 100`), A.el('p', null, P.res.txt)); box.appendChild(c); box.appendChild(A.btns([['Hotovo', 'primary', () => { P = null; V = null; A.redraw(); }]])); return; }
    box.appendChild(c);
    box.appendChild(A.btns([['Uložit', 'primary', () => {
      let pts = 0; const weak = [], parts = {};
      for (const p of PS) { const v = Math.max(0, Math.min(p.b, parseFloat((inp[p.n].value || '0').replace(',', '.')) || 0)); parts[p.n] = v; pts += v; if (v < 0.6 * p.b) weak.push(p); }
      pts = Math.round(pts * 2) / 2; S.tests.push({ z: z.id, d: A.today(), pts, pap: 1, parts });
      let n = 0; for (const p of weak) for (const i of p.k) { const key = k(z, i), r = st(key); if (r.m) { S.st[key] = { ...r, nx: A.today(), b: 1, ts: Date.now() }; n++; } }
      store(); P.res = { pts, txt: weak.length ? `Slabé části: ${weak.map(p => `${p.n} (${cz(parts[p.n])}/${p.b})`).join(', ')}. Hned do opakování: ${n} ${n === 1 ? 'krok' : n < 5 && n ? 'kroky' : 'kroků'}, které už máš prošlé. Ostatní přijdou v pořadí žebříku (základy první).` : 'Všechny části nad 60 %.' }; A.redraw();
    }], ['Zpět', 'ghost', () => { P = null; A.redraw(); }]]));
  }
  function draw(box) {
    if (P) return drawPaper(box);
    if (T) return drawTest(box);
    if (!V || (V.mode !== 'fb' && V.mode !== 'learn' && !V.z)) nextView();
    if (!V) {
      if (!Z.some(z => z.casti)) return false;              // nic → appka ukáže bloky podle plánu
      const c = A.el('div', 'card ucard zb'); c.append(A.el('h2', null, 'Žebříky prošlé'), A.el('p', 'note', 'Opakování přijde samo. Teď ověř, jestli to umíš i bez nápověd.')); box.appendChild(c); foot(box); return;
    }
    const { z, i } = V, s = z.k[i], c = A.el('div', 'card ucard zb'), r = st(k(z, i));
    c.appendChild(A.el('div', 'meta', `${A.subj(z.s)} · krok ${ordOf(z).indexOf(i) + 1}/${z.k.length}${zak(z, i) ? ' · základ' : ''}${V.rev ? ' · opakování' : r.ok ? ` · ${r.ok}/${need(z, i)}` : ''}`));
    { const t = A.test(z); c.appendChild(A.el('div', 'note zb-vaha', `${t ? t.n + (z.casti ? `: ~${Math.max(1, Math.round(body(z, i)))} b` : '') + ' · ' : ''}umíš asi ${Math.round(umi(z, i) * 100)} %`)); }
    const viz = u => { const x = vizual(A, k(z, i), u); if (x) c.appendChild(x); return !!x; };   // dynamické vysvětlení (sceny.js)
    if (V.mode === 'learn') {
      c.append(A.el('h2', 'zb-n', s.n), A.H('ucont zb-t', s.t)); viz();
      if (s.v) c.append(A.el('div', 'meta', 'Vzor'), A.H('ucont zb-v', s.v));
      box.appendChild(c);
      box.appendChild(A.btns([['Zkusím to', 'primary', () => { S.st[k(z, i)] = { ...st(k(z, i)), seen: true }; store(); V = { z, i, mode: 'q', u: pickItem(z, i), t0: Date.now() }; A.redraw(); }]]));
      return foot(box);
    }
    const u = s.u[V.u]; c.appendChild(A.H('q zb-q', u.q));
    if (V.mode === 'q') {
      if (u.o) { c.appendChild(optBtns(u, o => { V.pick = o; answer(o === u.a); })); box.appendChild(c); }
      else if (u.puz) { V.pz = V.pz || {}; c.appendChild(puzzle(u, V.pz, (ok, d) => { V.diag = d; answer(ok); })); box.appendChild(c); }
      if (u.o || u.puz) box.appendChild(A.btns([['Nevím – vysvětli', 'ghost', () => { V.deep = true; answer(false); }]]));
      else {
        box.appendChild(c);
        if (V.shown) { c.append(A.el('div', 'meta', 'Správně je'), A.H('a', u.a)); const w = why(u.p); if (w) c.append(A.el('div', 'meta', 'Postup'), w); }
        box.appendChild(A.btns(V.shown ? [['Měl jsem to', 'g3', () => answer(true)], ['Neměl', 'g1', () => answer(false)]] : [[u.pap ? 'Spočítal/napsal jsem – ukázat' : 'Ukázat odpověď', 'primary', () => { V.shown = true; A.redraw(); }]]));
      }
      return foot(box);
    }
    // ---- zpětná vazba
    c.appendChild(A.el('div', 'zb-res ' + (V.ok ? 'ok' : 'bad'), V.ok ? 'Správně' : V.deep ? 'Projdeme to' : 'Ne tak docela'));
    if (!V.ok && (u.o || u.puz)) c.append(A.el('div', 'meta', 'Správně je'), A.H('a', u.a));
    if (!V.ok && V.diag) c.appendChild(A.el('div', 'zb-msg', 'Co nesedělo: ' + V.diag));
    const w = why(u.p); if (w && (u.o || V.ok === false)) c.append(A.el('div', 'meta', V.ok ? 'Proč' : 'Postup krok za krokem'), w);
    const maViz = !V.ok && viz(u);
    if (!V.ok) {
      const others = s.u.map((x, j) => j).filter(j => j !== V.u && s.u[j].p);
      if (others.length) {                     // podobný vyřešený příklad
        const ex = s.u[others[(V.u * 7 + 3) % others.length]], d = A.el('div', 'zb-ex');
        d.append(A.el('div', 'meta', 'Podobný příklad, vyřešený'), A.H('ucont', ex.q), A.H('a', ex.a)); const wx = why(ex.p); if (wx) d.appendChild(wx); c.appendChild(d);
      }
      if (V.deep || V.rev) { const d = document.createElement('details'); d.className = 'zb-more'; d.open = !maViz; d.append(A.el('summary', null, 'Vysvětlení kroku znovu'), A.H('ucont', s.t)); if (s.v) d.appendChild(A.H('ucont zb-v', s.v)); c.appendChild(d); }
    }
    if (V.msg) c.appendChild(A.el('div', 'zb-msg', V.msg));
    box.appendChild(c);
    const nxt = () => { V = null; A.redraw(); window.scrollTo({ top: 0 }); };
    if (V.ok && u.o) box.appendChild(A.btns([['Další', 'primary', nxt], ['Tipoval jsem', 'ghost', () => { S.st[k(z, i)] = V.prev; S.days[A.today()] = today() - 1; dzAdd(z.id, -1); V.deep = true; answer(false); }]]));
    else if (!V.ok && !V.rev && !V.deep) box.appendChild(A.btns([['Rozumím – další', 'primary', nxt], ['Pořád nerozumím', 'ghost', () => { V.deep = true; stepBack('Dobře, zkusíme to jinak.'); store(); A.redraw(); }]]));
    else box.appendChild(A.btns([['Další', 'primary', nxt]]));
    foot(box);
  }
  return {
    has: () => Z.length > 0, draw,
    sel, vyber(s) { S.pickS = s; S.pickD = A.today(); V = null; T = null; P = null; store(); },   // null = vybírá plán
    focus(s) { if (FS !== s) { FS = s; if (V && V.z.s !== pickS()) V = null; } },
    rozdelano: () => !!(V || T || P), plno: () => !!(T || P),            // rozdělaná úloha / běžící test
    // přehled pro Mapu a Plán: pokrok po částech testu, opakování, poslední testy, další krok
    summary: () => sorted().map(z => {
      const m = i => !!st(k(z, i)).m, L = S.tests.filter(t => t.z === z.id), cur = curOf(z);
      const um = L2 => L2.reduce((a, i) => a + umi(z, i), 0) / Math.max(1, L2.length);
      return { id: z.id, n: z.n, s: z.s, dnes: dz(z.id), day: (A.test(z) || { day: 1e9 }).day, temata: z.temata || [], plan: autoPlan(z), um: um(z.k.map((_, i) => i)), tot: z.k.length, done: z.k.filter((_, i) => m(i)).length,
        dueN: z.k.filter((_, i) => m(i) && st(k(z, i)).nx <= A.today()).length, next: cur == null ? null : z.k[cur].n,
        parts: [...(z.casti || [])].sort((a, b) => a.n.localeCompare(b.n)).map(c => ({ n: c.n, b: c.b, um: um(c.k) })),
        lp: L.filter(t => t.pap).slice(-1)[0], lm: L.filter(t => !t.pap).slice(-1)[0] };
    }),
    payload: () => JSON.stringify(S),
    merge(v) { let ch = false; for (const [key, r] of Object.entries(v.st || {})) if (!S.st[key] || (r.ts || 0) > (S.st[key].ts || 0)) { S.st[key] = r; ch = true; } for (const d in v.days || {}) if ((v.days[d] || 0) > (S.days[d] || 0)) { S.days[d] = v.days[d]; ch = true; } for (const t of v.tests || []) if (!S.tests.some(x => x.z === t.z && x.d === t.d && x.pts === t.pts)) { S.tests.push(t); ch = true; } A.ls.set(KEY, S); return ch; }
  };
}
