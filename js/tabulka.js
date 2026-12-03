// Denní periodická tabulka: poloha prvku v tabulce, prvek podle polohy, elektronová konfigurace atomu a iontu.
// Adaptivní: každá položka má přihrádku (Leitner) a den dalšího opakování; chyba → přihrádka 0 a otázka se v kole vrátí,
// správně ale pomalu → přihrádka se nezvýší. Nové položky se odemykají podle osnovy, jen když se daří (≥ 70 % v minulém kole).
const NM = ['', 'vodík', 'helium', 'lithium', 'beryllium', 'bor', 'uhlík', 'dusík', 'kyslík', 'fluor', 'neon', 'sodík', 'hořčík', 'hliník', 'křemík', 'fosfor', 'síra', 'chlor', 'argon',
  'draslík', 'vápník', 'skandium', 'titan', 'vanad', 'chrom', 'mangan', 'železo', 'kobalt', 'nikl', 'měď', 'zinek', 'gallium', 'germanium', 'arsen', 'selen', 'brom', 'krypton',
  'rubidium', 'stroncium', 'yttrium', 'zirkonium', 'niob', 'molybden', 'technecium', 'ruthenium', 'rhodium', 'palladium', 'stříbro', 'kadmium', 'indium', 'cín', 'antimon', 'tellur', 'jod', 'xenon',
  'cesium', 'baryum', 'lanthan'];
const SY = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
  'Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe', 'Cs', 'Ba', 'La'];
const P6 = { 72: ['Hf', 'hafnium'], 73: ['Ta', 'tantal'], 74: ['W', 'wolfram'], 75: ['Re', 'rhenium'], 76: ['Os', 'osmium'], 77: ['Ir', 'iridium'], 78: ['Pt', 'platina'], 79: ['Au', 'zlato'],
  80: ['Hg', 'rtuť'], 81: ['Tl', 'thallium'], 82: ['Pb', 'olovo'], 83: ['Bi', 'bismut'], 84: ['Po', 'polonium'], 85: ['At', 'astat'], 86: ['Rn', 'radon'] };
for (const [z, [s, n]] of Object.entries(P6)) { SY[z] = s; NM[z] = n; }
const ZS = [...Array(58).keys()].slice(1).concat(Object.keys(P6).map(Number));
const BY = Object.fromEntries(ZS.map(z => [SY[z], z]));
const START = [0, 1, 3, 11, 19, 37, 55], END = [0, 2, 10, 18, 36, 54, 86];
function pos(z) {
  const p = END.findIndex((e, i) => i && z <= e), k = z - START[p] + 1;
  let g;
  if (p === 1) g = z === 1 ? 1 : 18;
  else if (p <= 3) g = k <= 2 ? k : k + 10;
  else if (p <= 5) g = k;
  else g = z <= 57 ? z - 54 : z - 68;
  return { p, g, blk: g <= 2 || z === 2 ? 's' : g >= 13 ? 'p' : 'd' };
}
// ---- konfigurace (Madelung + výjimky), zápis po slupkách: [Ar] 3d⁶ 4s²
const ORD = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p'], CAP = { s: 2, p: 6, d: 10, f: 14 };
const EXC = { 24: { '3d': 5, '4s': 1 }, 29: { '3d': 10, '4s': 1 }, 41: { '4d': 4, '5s': 1 }, 42: { '4d': 5, '5s': 1 }, 44: { '4d': 7, '5s': 1 }, 45: { '4d': 8, '5s': 1 },
  46: { '4d': 10, '5s': 0 }, 47: { '4d': 10, '5s': 1 }, 57: { '4f': 0, '5d': 1 }, 78: { '5d': 9, '6s': 1 }, 79: { '5d': 10, '6s': 1 } };
const NOBLE = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
function fill(n) { const o = {}; let r = n; for (const s of ORD) { if (r <= 0) break; const c = Math.min(r, CAP[s[1]]); o[s] = c; r -= c; } return o; }
function confOf(z, q = 0) {         // q = náboj iontu
  const o = { ...fill(z), ...(EXC[z] || {}) };
  if (q > 0) for (let k = 0; k < q; k++) { const s = Object.keys(o).filter(x => o[x] > 0).sort((a, b) => b[0] - a[0] || 'spdf'.indexOf(b[1]) - 'spdf'.indexOf(a[1]))[0]; o[s]--; }   // nejvyšší n, v ní nejdřív p, pak s
  if (q < 0) { const t = fill(z - q); for (const k in t) o[k] = t[k]; }
  return o;
}
const SUP = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
function fmt(o, total, ion) {
  const core = NOBLE.find(([n]) => (ion ? n <= total : n < total) && Object.entries(fill(n)).every(([k, v]) => (o[k] || 0) >= v));
  const base = core ? fill(core[0]) : {};
  const parts = Object.keys(o).filter(k => o[k] - (base[k] || 0) > 0).sort((a, b) => a[0] - b[0] || 'spdf'.indexOf(a[1]) - 'spdf'.indexOf(b[1])).map(k => k + SUP(o[k] - (base[k] || 0)));
  return ((core ? `[${core[1]}] ` : '') + parts.join(' ')).trim();
}
const conf = (z, q = 0) => fmt(confOf(z, q), z - q, q !== 0);
function wrongConfs(z, q) {          // typické chyby jako možnosti
  const ok = conf(z, q), out = new Set(), o = confOf(z, q), tot = z - q;
  if (EXC[z] && !q) out.add(fmt(fill(z), z, false));                                            // bez výjimky (Cr: 3d⁴ 4s²)
  if (q > 0) { const w = fill(z); for (let k = 0; k < q; k++) { const s = Object.keys(w).filter(x => w[x] > 0).pop(); w[s]--; } out.add(fmt(w, tot, !!q)); }   // ubráno z posledního zaplňovaného (3d místo 4s)
  const d = Object.keys(o).find(k => k[1] === 'd' && o[k] > 0 && o[k] < 10), s = d && Object.keys(o).find(k => k[1] === 's' && +k[0] === +d[0] + 1);
  if (d) { const w = { ...o }; w[d]++; if (s && w[s] > 0) w[s]--; else w[d] -= 2; out.add(fmt(w, tot, !!q)); }
  if (s && o[s] === 1) { const w = { ...o, [s]: 2 }; w[d] = (w[d] || 0) - 1; out.add(fmt(w, tot, !!q)); }
  out.add(fmt(confOf(z + 1, q), tot + 1, !!q)); out.add(fmt(confOf(z - 1, q), tot - 1, !!q));
  if (out.size < 3) out.add(fmt(confOf(z + 2, q), tot + 2, !!q));
  out.delete(ok); return [...out].filter(Boolean).slice(0, 3);
}
const IONS = [['Na', 1], ['Mg', 2], ['Al', 3], ['Cl', -1], ['O', -2], ['S', -2], ['Ca', 2], ['Sc', 3], ['Ti', 3], ['V', 3], ['Cr', 3], ['Mn', 2], ['Fe', 2], ['Fe', 3], ['Co', 2], ['Co', 3], ['Ni', 2],
  ['Cu', 1], ['Cu', 2], ['Zn', 2], ['Ag', 1], ['Sn', 2], ['Pb', 2], ['Ru', 2], ['Rh', 3], ['Pt', 2], ['Au', 3]];
const qn = q => (Math.abs(q) > 1 ? SUP(Math.abs(q)) : '') + (q > 0 ? '⁺' : '⁻');
// ---- položky a osnova (pořadí odemykání)
const ITEMS = [], IT = {};
const addI = (k, o) => { o.k = k; ITEMS.push(o); IT[k] = o; };
const per = z => pos(z).p;
for (const p of [1, 2, 3, 4, 5, 6]) {
  for (const z of ZS.filter(z => per(z) === p)) addI('pos:' + SY[z], { t: 'pos', z });
  for (const z of ZS.filter(z => per(z) === p)) if (z <= 57 || z >= 78 && z <= 82) { addI('cfg:' + SY[z], { t: 'cfg', z }); if (p >= 2) addI('who:' + SY[z], { t: 'who', z }); }
  for (const [s, q] of IONS) if (per(BY[s]) === p) addI(`ion:${s}${q}`, { t: 'ion', z: BY[s], q });
}
// důležitost: co je v testech a názvosloví běžné, jde dřív; vzácné prvky až nakonec
const RARE = new Set('Sc Ga Ge As Se Kr Rb Y Zr Nb Mo Tc Ru Rh In Sb Te Xe Cs La Hf Ta W Re Os Ir Tl Bi Po At Rn'.split(' '));
const imp = it => RARE.has(SY[it.z]) ? 1 : 2;
// pravidlo, na kterém položka stojí (nové pravidlo se nejdřív vysvětlí na jiném prvku)
const ruleOf = it => { const o = pos(it.z); if (it.t === 'ion') return it.q < 0 ? 'ion-' : 'ion+' + (o.blk === 'd' ? 'd' : ''); if (it.t === 'cfg') return EXC[it.z] ? 'vyj' : 'cfg' + o.blk; return 'kde' + o.blk + (o.blk === 'p' && o.p <= 3 ? '23' : ''); };
const GAPS = [0, 1, 2, 4, 8, 16, 30];
const KEY = 'k_pt';
export function initPT(A) {          // A = { el, H, $, today, btns, ls, save(), mathify }
  let S = A.ls.get(KEY, { it: {}, days: {}, last: 1 });
  const store = () => { A.ls.set(KEY, S); A.save(); };
  const st = k => S.it[k];
  const due = () => ITEMS.filter(i => st(i.k) && st(i.k).nx <= A.today());
  const fresh = () => ITEMS.filter(i => !st(i.k)).sort((a, b) => imp(b) - imp(a));   // stabilní: uvnitř platí osnova
  const doneToday = () => !!S.days[A.today()];
  const streak = () => { let n = 0, d = A.today() - (doneToday() ? 0 : 1); while (S.days[d]) { n++; d--; } return n; };
  const known = () => ITEMS.filter(i => st(i.k) && st(i.k).b >= 3).length;
  let R = null;
  function build() {
    const d = due().sort((a, b) => imp(b) - imp(a) || st(a.k).b - st(b.k).b || st(a.k).nx - st(b.k).nx);
    const nNew = (S.last ?? 1) >= 0.7 ? 4 : 1;
    const pick = [...d.slice(0, 10)];
    const fr = fresh(); let added = 0;
    for (const i of fr) { if (pick.length >= 10 || added >= nNew) break; pick.push(i); added++; }
    for (const i of fr.slice(added)) { if (pick.length >= 6) break; pick.push(i); }   // aspoň 6 otázek, i když nic není na řadě
    return pick.sort(() => Math.random() - .5);
  }
  function grade(it, ok, slow, fast) {
    const r = st(it.k) || { b: 0 }, nov = !st(it.k);   // co umíš hned a rychle, nechodí každý den (poloha se nedá uhodnout → rovnou 3)
    const up = !fast || R.again.has(it.k) ? 1 : nov ? (it.t === 'pos' ? 3 : 2) : 2;
    const b = ok ? (slow ? Math.max(r.b, 1) : Math.min(6, r.b + up)) : 0;
    S.it[it.k] = { b, nx: A.today() + (ok ? GAPS[b] || 1 : 0), ts: Date.now() };
    R.res.push(ok && !slow ? 1 : ok ? .5 : 0); if (!ok && !R.again.has(it.k)) { R.again.add(it.k); R.q.push(it); }
    store();
  }
  // ---- vykreslení
  function table(onTap, mark) {
    const g = A.el('div', 'pt-grid');
    for (let p = 1; p <= 6; p++) for (let c = 1; c <= 18; c++) {
      const z = ZS.find(z => { const o = pos(z); return o.p === p && o.g === c; });
      const cell = A.el(z ? 'button' : 'span', 'pt-c' + (z ? ' b-' + pos(z).blk : ' pt-e'));
      if (z) { cell.type = 'button'; cell.dataset.z = z; if (mark && mark[z]) { cell.classList.add(mark[z]); if (mark[z] !== 'pt-hl') cell.textContent = SY[z]; }   // pt-hl = hledaný prvek: značku nesmí prozradit
        if (onTap) cell.onclick = () => onTap(z, cell); else cell.disabled = true; }
      g.appendChild(cell);
    }
    return g;
  }
  function why(it) {
    const z = it.z, o = pos(z), k = z - START[o.p] + 1;
    if (it.t === 'pos' || it.t === 'who') return `${SY[z]} má Z = ${z} → ${o.p}. perioda (prvky ${START[o.p]}–${END[o.p]}), ${k}. prvek periody → ${o.g}. skupina, ${o.blk}-blok.`
      + (o.blk === 'd' ? ' Přechodné kovy začínají ve skupině 3.' : o.blk === 'p' && o.p <= 3 ? ' Ve 2. a 3. periodě d-blok chybí: po 2 s-prvcích skáčeš rovnou do skupiny 13.' : '');
    const tot = z - (it.q || 0), core = NOBLE.find(([n]) => n < tot);
    let s = `${it.q ? `${SY[z]}${qn(it.q)}: ${z} − (${it.q}) = ${tot} e⁻` : `Z = ${z}`}. ${core ? `Jádro [${core[1]}] = ${core[0]} e⁻, zbývá ${tot - core[0]}.` : ''} Plní se 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p.`;
    if (EXC[z] && !it.q) s += ` Výjimka: ${SY[z]} si „půjčí“ elektron z s, aby měl d napůl nebo úplně zaplněné (stabilnější).`;
    if (it.q > 0 && o.blk === 'd') s += ' U kationtu přechodného kovu se elektrony berou nejdřív z ns (vnější vrstva), až pak z (n−1)d.';
    if (it.q < 0) s += ' Anion elektrony přibírá do první volné slupky.';
    return s;
  }
  // ---- animované vysvětlení: cesta po periodě / plnění orbitalů
  function walk(z) {
    const o = pos(z), a = START[o.p], g = table(null, null); g.classList.add('pt-walk');
    g.querySelectorAll('.pt-c[data-z]').forEach(c => { const x = +c.dataset.z; if (x < a || x > z) return; c.textContent = SY[x]; c.classList.add(x === z ? 'pt-ok' : 'pt-st'); c.style.animationDelay = (x - a) * 130 + 'ms'; });
    return g;
  }
  function boxes(z, q) {
    const at = confOf(z), io = confOf(z, q), all = { ...at }; for (const k in io) all[k] = Math.max(all[k] || 0, io[k]);
    const core = NOBLE.find(([n]) => n < Math.min(z, z - q) && Object.entries(fill(n)).every(([k, v]) => (io[k] || 0) >= v)), base = core ? fill(core[0]) : {}, w = A.el('div', 'ob'); let t = 0;
    if (core) w.appendChild(A.el('span', 'ob-c', `[${core[1]}]`));
    for (const k of ORD.filter(k => all[k] > 0 && !base[k])) {
      const g = A.el('span', 'ob-g'), bx = A.el('span', 'ob-b'), n = CAP[k[1]] / 2;
      const cs = Array.from({ length: n }, () => { const c = A.el('i'); bx.appendChild(c); return c; });
      for (let e = 0; e < all[k]; e++) { const x = A.el('b', e >= (io[k] || 0) ? 'gone' : e >= (at[k] || 0) ? 'plus' : '', e < n ? '↑' : '↓'); x.style.animationDelay = (x.className === 'gone' ? 2600 : 160 * t++) + 'ms'; cs[e % n].appendChild(x); }
      g.append(bx, A.el('span', 'note', k)); w.appendChild(g);
    }
    return w;
  }
  const anim = it => it.t === 'pos' || it.t === 'who' ? walk(it.z) : boxes(it.z, it.q || 0);
  function intro(box, it, rule) {        // nové pravidlo na jiném prvku, až pak otázka
    const ex = ITEMS.find(x => x.t === it.t && x.z !== it.z && ruleOf(x) === rule) || it, c = A.el('div', 'card ucard');
    c.append(A.el('div', 'meta', 'Nejdřív ukázka'), A.el('div', 'q', it.t === 'pos' || it.t === 'who' ? `Jak najít ${SY[ex.z]} (${NM[ex.z]})` : `Konfigurace ${SY[ex.z]}${ex.q ? qn(ex.q) : ''}: ${conf(ex.z, ex.q || 0)}`), anim(ex), A.el('div', 'note pt-why', why(ex)));
    box.append(c, A.btns([['Zkusím to', 'primary', () => { S.rules = { ...S.rules, [rule]: 1 }; store(); R.redraw(); }]]));
  }
  function opts(it) {
    if (it.t === 'who') { const o = pos(it.z); const near = ZS.filter(z => z !== it.z && (Math.abs(pos(z).g - o.g) <= 1 && Math.abs(pos(z).p - o.p) <= 1)).map(z => SY[z]); return shuf([SY[it.z], ...shuf(near).slice(0, 3)]); }
    return shuf([conf(it.z, it.q || 0), ...wrongConfs(it.z, it.q || 0)]);
  }
  const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function draw(box) {
    const it = R.q[R.i];
    const top = A.el('div', 'stop'); const end = A.el('button', 'ghost', 'Konec'); end.type = 'button'; end.onclick = () => R.close(); const pg = A.el('div', 'prog'), bar = A.el('i');
    bar.style.width = Math.round(R.i / R.q.length * 100) + '%'; pg.appendChild(bar); top.append(end, pg, A.el('span', 'note', `Tabulka ${R.i + 1}/${R.q.length}`)); box.appendChild(top);
    const rule = ruleOf(it);
    if (!st(it.k) && !(S.rules || {})[rule] && !ITEMS.some(x => st(x.k) && st(x.k).b >= 2 && ruleOf(x) === rule)) return intro(box, it, rule);
    const c = A.el('div', 'card ucard'); box.appendChild(c);
    const lab = { pos: 'Kde v tabulce je', who: 'Který prvek je na zvýrazněném místě?', cfg: 'Elektronová konfigurace', ion: 'Elektronová konfigurace iontu' }[it.t];
    const nm = it.t === 'ion' ? `${SY[it.z]}${qn(it.q)}` : `${SY[it.z]} (${NM[it.z]})`;
    c.append(A.el('div', 'meta', 'Denní tabulka · ' + (st(it.k) ? 'opakování' : 'nové')), A.el('div', 'q', it.t === 'who' ? lab : `${lab} ${nm}?`));
    const t0 = Date.now(), lim = it.t === 'pos' || it.t === 'who' ? 10 : 25;
    let nb = null; const after = (ok) => {
      if (nb) nb.remove();
      const sec = (Date.now() - t0) / 1000, slow = ok && sec > lim; grade(it, ok, slow, ok && sec < lim / 2);
      c.append(A.el('div', 'meta', ok ? (slow ? `Správně, ale ${Math.round(sec)} s – zopakuju dřív` : 'Správně') : 'Špatně – vrátí se na konci kola'),
        A.el('div', 'a', it.t === 'pos' || it.t === 'who' ? `${SY[it.z]} – ${NM[it.z]}: ${pos(it.z).p}. perioda, ${pos(it.z).g}. skupina` : conf(it.z, it.q || 0)));
      if (!ok || slow) { const g = c.querySelector('.pt-grid'); if (g && it.t !== 'cfg' && it.t !== 'ion') g.remove(); c.appendChild(anim(it)); }
      c.appendChild(A.el('div', 'note pt-why', why(it)));
      box.appendChild(A.btns([['Další', 'primary', () => { R.i++; R.redraw(); }]]));
    };
    let done = false;
    if (it.t === 'pos') {
      c.appendChild(table((z, cell) => { if (done) return; done = true; const ok = z === it.z; const m = { [it.z]: 'pt-ok' }; if (!ok) m[z] = 'pt-bad'; c.querySelector('.pt-grid').replaceWith(table(null, m)); after(ok); }));
    } else {
      if (it.t === 'who') c.appendChild(table(null, { [it.z]: 'pt-hl' }));
      const ow = A.el('div', 'pt-opts'); c.appendChild(ow); const good = it.t === 'who' ? SY[it.z] : conf(it.z, it.q || 0);
      for (const o of opts(it)) { const b = A.el('button', 'pt-o', o); b.type = 'button'; b.onclick = () => { if (done) return; done = true; ow.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === good) x.classList.add('ok'); }); if (o !== good) b.classList.add('bad'); if (it.t === 'who') c.querySelector('.pt-grid').replaceWith(table(null, { [it.z]: 'pt-ok' })); after(o === good); }; ow.appendChild(b); }
    }
    nb = A.btns([['Nevím – vysvětli', 'ghost', () => { if (done) return; done = true; c.querySelectorAll('.pt-o,.pt-c').forEach(x => { x.disabled = true; }); after(false); }]]); box.appendChild(nb);
  }
  function result(box) {
    const ok = R.res.filter(x => x === 1).length, n = R.res.length; S.last = n ? R.res.reduce((a, b) => a + b, 0) / n : 1; S.days[A.today()] = true; store();
    const c = A.el('div', 'card ucard ures ok'); c.append(A.el('div', 'meta', 'Denní tabulka hotová'), A.el('h2', null, `${ok}/${n} napoprvé a rychle`),
      A.el('p', null, `Série ${streak()} ${streak() === 1 ? 'den' : streak() < 5 ? 'dny' : 'dní'} · zvládnuto ${known()} z ${ITEMS.length} položek · ${S.last >= .7 ? 'zítra přidám nové prvky' : 'zítra víc opakování, nové jen jedna'}.`));
    box.appendChild(c); box.appendChild(A.btns([['Hotovo', 'primary', () => R.close()]]));
  }
  return {
    payload: () => JSON.stringify(S),
    merge(v) { let ch = false; for (const [k, r] of Object.entries(v.it || {})) if (!S.it[k] || (r.ts || 0) > (S.it[k].ts || 0)) { S.it[k] = r; ch = true; } for (const d in v.days || {}) if (!S.days[d]) { S.days[d] = true; ch = true; } S.rules = { ...v.rules, ...S.rules }; A.ls.set(KEY, S); return ch; },
    doneToday, streak, known, total: ITEMS.length, dueN: () => due().length,
    start(onClose, redraw) { R = { q: build(), i: 0, res: [], again: new Set(), close: onClose, redraw }; },
    draw(box) { if (R.i >= R.q.length) return result(box); draw(box); },
    // test: kontrola dat (konfigurace všech položek, polohy unikátní)
    _check: () => ({ n: ITEMS.length, cfg: ITEMS.filter(i => i.t === 'cfg' || i.t === 'ion').map(i => [i.k, conf(i.z, i.q || 0), wrongConfs(i.z, i.q || 0).length]), pos: ZS.map(z => [SY[z], pos(z).p, pos(z).g]) })
  };
}
