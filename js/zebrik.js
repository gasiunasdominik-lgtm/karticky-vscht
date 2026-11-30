// Jedno tlačítko: žebříky (zebriky.json) – malé kroky od základů. Krok = krátký text + vzor + úlohy.
// Dál až po 2 správných za sebou; 3 chyby v kroku → o krok zpět (a zápis do k_chybi, ať se vysvětlení zlepší).
// Zvládnuté kroky se vracejí jako opakování (1, 2, 4, 8, 16, 30 dní) – vždy dřív než nová látka.
const GAP = [1, 1, 2, 4, 8, 16, 30], KEY = 'k_zeb';
export function initZeb(Z, A) {          // A = { el, H, btns, ls, today, toast, save(), redraw(), extra(box) }
  let S = A.ls.get(KEY, { st: {}, days: {} });
  const store = () => { A.ls.set(KEY, S); A.save(); };
  const k = (z, i) => `${z.id}:${i}`, st = key => S.st[key] || {};
  let V = null;   // aktuální zobrazení: { z, i, mode: 'learn'|'q'|'fb', u, ok, rev, t0 }
  const due = () => { const out = []; for (const z of Z) z.k.forEach((s, i) => { const r = st(k(z, i)); if (r.m && r.nx <= A.today()) out.push({ z, i }); }); return out; };
  const curOf = z => { const i = z.k.findIndex((s, i) => !st(k(z, i)).m); return i < 0 ? null : i; };
  const active = () => Z.find(z => curOf(z) != null);
  const today = () => S.days[A.today()] || 0, streak = () => { let n = 0, d = A.today() - (today() ? 0 : 1); while (S.days[d]) { n++; d--; } return n; };
  function pickItem(z, i, avoid) { const U = z.k[i].u; const c = U.filter((u, j) => j !== avoid); const L = c.length ? c : U; const u = L[Math.random() * L.length | 0]; return U.indexOf(u); }
  function nextView() {
    const d = due(); if (d.length) { const { z, i } = d[0]; V = { z, i, mode: 'q', u: pickItem(z, i), rev: true, t0: Date.now() }; return; }
    const z = active(); if (!z) { V = null; return; }
    const i = curOf(z), r = st(k(z, i));
    V = r.seen ? { z, i, mode: 'q', u: pickItem(z, i, r.lu), t0: Date.now() } : { z, i, mode: 'learn' };
  }
  function answer(ok) {
    const key = k(V.z, V.i), r = { ...st(key) }, sec = (Date.now() - V.t0) / 1000; r.lu = V.u; r.ts = Date.now();
    S.days[A.today()] = today() + 1; V.ok = ok; V.msg = '';
    if (V.rev) {
      if (ok) { r.b = Math.min(6, (r.b || 1) + (sec > 40 ? 0 : 1)); r.nx = A.today() + GAP[r.b]; }
      else { r.b = 1; r.nx = A.today() + 1; V.msg = 'Zítra to přijde znovu.'; }
    } else if (ok) {
      r.ok = (r.ok || 0) + 1; r.bad = 0;
      if (r.ok >= 2) { r.m = true; r.b = 1; r.nx = A.today() + 1; V.msg = `Krok zvládnutý. Další: ${V.z.k[V.i + 1] ? V.z.k[V.i + 1].n : 'hotovo – celý žebřík'}.`; }
    } else {
      r.ok = 0; r.bad = (r.bad || 0) + 1;
      if (r.bad >= 3 && V.i > 0) {
        r.bad = 0; r.seen = false; const pk = k(V.z, V.i - 1); S.st[pk] = { ...st(pk), m: false, ok: 0, seen: false };
        V.msg = `Třikrát nevyšlo – vrátím tě o krok zpět („${V.z.k[V.i - 1].n}“), tam je základ, na kterém tohle stojí.`;
        const L = A.ls.get('k_chybi', []); L.push({ t: V.z.id, n: 'krok ' + (V.i + 1), i: 0, x: V.z.k[V.i].n, d: A.today() }); A.ls.set('k_chybi', L.slice(-200));
      }
    }
    S.st[key] = r; V.mode = 'fb'; store(); A.redraw();
  }
  function draw(box) {
    if (!V || (V.mode !== 'fb' && V.mode !== 'learn' && !V.z)) nextView();
    if (!V) { const c = A.el('div', 'card ucard zb'); c.append(A.el('h2', null, 'Všechno zvládnuté'), A.el('p', 'note', 'Na dnes nic dalšího. Opakování přijde samo.')); box.appendChild(c); A.extra(box); return; }
    const { z, i } = V, s = z.k[i], c = A.el('div', 'card ucard zb');
    c.appendChild(A.el('div', 'meta', `${z.n} · krok ${i + 1}/${z.k.length}${V.rev ? ' · opakování' : ''}`));
    if (V.mode === 'learn') {
      c.append(A.el('h2', 'zb-n', s.n), A.H('ucont zb-t', s.t));
      if (s.v) c.append(A.el('div', 'meta', 'Vzor'), A.H('ucont zb-v', s.v));
      box.appendChild(c);
      box.appendChild(A.btns([['Zkusím to', 'primary', () => { S.st[k(z, i)] = { ...st(k(z, i)), seen: true }; store(); V = { z, i, mode: 'q', u: pickItem(z, i), t0: Date.now() }; A.redraw(); }]]));
    } else {
      const u = s.u[V.u]; c.appendChild(A.H('q zb-q', u.q));
      if (V.mode === 'q') {
        if (u.o) {
          const w = A.el('div', 'pt-opts'); [...u.o].sort(() => Math.random() - .5).forEach(o => { const b = A.el('button', 'pt-o'); b.type = 'button'; b.appendChild(A.H('zb-o', o)); b.onclick = () => { V.pick = o; answer(o === u.a); }; w.appendChild(b); });
          c.appendChild(w); box.appendChild(c);
        } else { box.appendChild(c); box.appendChild(A.btns(V.shown ? [['Měl jsem to', 'g3', () => answer(true)], ['Neměl', 'g1', () => answer(false)]] : [['Ukázat odpověď', 'primary', () => { V.shown = true; A.redraw(); }]])); if (V.shown) c.append(A.el('div', 'meta', 'Odpověď'), A.H('a', u.a)); }
      } else {
        c.appendChild(A.el('div', 'zb-res ' + (V.ok ? 'ok' : 'bad'), V.ok ? 'Správně' : 'Ne tak docela'));
        if (!V.ok) c.append(A.el('div', 'meta', 'Správně je'), A.H('a', u.a));
        if (u.p) c.append(A.el('div', 'meta', 'Proč'), A.H('ucont', u.p));
        if (!V.ok && !V.rev) { const d = A.el('details', 'ufb'), sm = A.el('summary'); sm.textContent = 'Ukaž znovu vysvětlení kroku'; d.append(sm, A.H('ucont', s.t), s.v ? A.H('ucont zb-v', s.v) : ''); c.appendChild(d); }
        if (V.msg) c.appendChild(A.el('div', 'zb-msg', V.msg));
        box.appendChild(c);
        box.appendChild(A.btns([['Další', 'primary', () => { V = null; A.redraw(); window.scrollTo({ top: 0 }); }]]));
      }
    }
    const f = A.el('div', 'zb-foot note', `dnes ${today()} · série ${streak()} ${streak() === 1 ? 'den' : streak() > 1 && streak() < 5 ? 'dny' : 'dní'} · můžeš kdykoli skončit`); box.appendChild(f);
    A.extra(box);
  }
  return {
    has: () => Z.length > 0, draw,
    payload: () => JSON.stringify(S),
    merge(v) { let ch = false; for (const [key, r] of Object.entries(v.st || {})) if (!S.st[key] || (r.ts || 0) > (S.st[key].ts || 0)) { S.st[key] = r; ch = true; } for (const d in v.days || {}) if ((v.days[d] || 0) > (S.days[d] || 0)) { S.days[d] = v.days[d]; ch = true; } A.ls.set(KEY, S); return ch; }
  };
}
