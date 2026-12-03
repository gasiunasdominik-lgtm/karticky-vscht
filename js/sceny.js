// Dynamická vysvětlení: (1) živá rovnice – koeficienty mění počty atomů a náboj vlevo/vpravo, (2) scény – úprava výrazu po krocích, členy se stěhují.
// Scéna = { kroky: [[popis, [[klíč, tex], …]], …] }; stejný klíč v dalším kroku = stejný člen, který se přesune. Klíč "=" je rovnítko.
const SUBN = { '₀': 0, '₁': 1, '₂': 2, '₃': 3, '₄': 4, '₅': 5, '₆': 6, '₇': 7, '₈': 8, '₉': 9 }, SUPN = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
const ELS = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi U'.split(' '));
export function atomy(f) {               // 'Cr₂O₇²⁻' → { a: {Cr:2,O:7}, q: -2 }; null = není to vzorec
  let q = 0; const m = f.match(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/);
  if (m) { q = (m[1] ? +[...m[1]].map(c => SUPN[c]).join('') : 1) * (m[2] === '⁺' ? 1 : -1); f = f.slice(0, -m[0].length); }
  const st = [{}]; let i = 0;
  const num = () => { let s = ''; while (i < f.length && f[i] in SUBN) s += SUBN[f[i++]]; return s ? +s : 1; };
  while (i < f.length) {
    const c = f[i];
    if (c === '(' || c === '[') { st.push({}); i++; }
    else if (c === ')' || c === ']') { if (st.length < 2) return null; i++; const n = num(), t = st.pop(), o = st[st.length - 1]; for (const k in t) o[k] = (o[k] || 0) + t[k] * n; }
    else { let e = f.slice(i, i + 2); if (!ELS.has(e)) e = c; if (!ELS.has(e)) return null; i += e.length; const o = st[st.length - 1]; o[e] = (o[e] || 0) + num(); }
  }
  return st.length === 1 && Object.keys(st[0]).length ? { a: st[0], q } : null;
}
export function rozeber(txt) {           // první úplná a vyčíslená rovnice v textu → { L: [[n, vzorec]], R: [...] }
  const s = (txt || '').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/\s+\((?!.*→).*$/, '').replace(/[↑↓]/g, '').trim(), p = s.split('→');
  if (p.length !== 2) return null;
  const side = x => x.trim().split(/\s+\+\s+/).map(t => { const m = t.trim().match(/^(\d+)?\s*(\S+)$/); return m && atomy(m[2]) ? [+(m[1] || 1), m[2]] : null; });
  const L = side(p[0]), R = side(p[1]); if (L.includes(null) || R.includes(null)) return null;
  const E = { L, R }, b = bilance(E); return b.every(x => x.l === x.r) ? E : null;   // nevyčíslená nebo useknutá rovnice se nezobrazuje
}
function bilance(E) {
  const o = {}; let ql = 0, qr = 0, ion = false;
  for (const [k, S] of [['l', E.L], ['r', E.R]]) for (const [n, f] of S) { const x = atomy(f); for (const e in x.a) { o[e] = o[e] || { e, l: 0, r: 0 }; o[e][k] += n * x.a[e]; } if (x.q) ion = true; if (k === 'l') ql += n * x.q; else qr += n * x.q; }
  const r = Object.values(o).sort((a, b) => 'OH'.indexOf(a.e) - 'OH'.indexOf(b.e)); if (ion) r.push({ e: 'náboj', l: ql, r: qr }); return r;
}
export function rovnice(A, E) {          // živá rovnice: začíná nevyčíslená, − / + mění počty atomů; „Ukaž postup“ dorovná po jednom
  const w = A.el('div', 'sc'), N = { L: E.L.map(x => [1, x[1]]), R: E.R.map(x => [1, x[1]]) }, eq = A.el('div', 'sc-eq'), tb = A.el('div', 'sc-bil'), note = A.el('div', 'note'); note.setAttribute('aria-live', 'polite');
  let tm = null; const cells = [];
  const upd = () => {
    cells.forEach(([b, x]) => { b.textContent = x[0]; b.classList.toggle('dim', x[0] === 1); });
    const B = bilance(N); tb.textContent = '';
    const mx = Math.max(1, ...B.map(x => Math.max(Math.abs(x.l), Math.abs(x.r))));
    for (const x of B) {
      const r = A.el('div', 'sc-r' + (x.l === x.r ? ' ok' : '')), l = A.el('i', 'l'), g = A.el('i', 'r'); l.style.width = Math.abs(x.l) / mx * 100 + '%'; g.style.width = Math.abs(x.r) / mx * 100 + '%';
      const tl = A.el('span', 'tr l'), tr = A.el('span', 'tr r'); tl.appendChild(l); tr.appendChild(g); r.append(A.el('b', null, String(x.l)), tl, A.el('span', 'e', x.e), tr, A.el('b', null, String(x.r))); tb.appendChild(r);
    }
    const bad = B.filter(x => x.l !== x.r); note.textContent = bad.length ? `Nesedí: ${bad.map(x => `${x.e} (${x.l} ≠ ${x.r})`).join(', ')}` : 'Sedí všechno vlevo i vpravo.';
  };
  const side = k => N[k].forEach((x, j) => {
    if (j) eq.appendChild(A.el('span', null, '+')); const g = A.el('span', 'sc-t'), b = A.el('b');
    const mk = (t, d) => { const q = A.el('button', 'pz-c', t); q.type = 'button'; q.setAttribute('aria-label', `${t === '+' ? 'víc' : 'míň'} ${x[1]}`); q.onclick = () => { clearInterval(tm); x[0] = Math.max(1, Math.min(24, x[0] + d)); upd(); }; return q; };
    cells.push([b, x]); g.append(mk('−', -1), b, mk('+', 1), A.el('span', 'f', x[1])); eq.appendChild(g);
  });
  side('L'); eq.appendChild(A.el('span', 'sc-ar', '→')); side('R');
  const go = A.el('button', 'ghost', 'Ukaž postup'); go.type = 'button';
  go.onclick = () => {
    clearInterval(tm); N.L.concat(N.R).forEach(x => { x[0] = 1; }); upd();
    const T = E.L.concat(E.R), M = N.L.concat(N.R), ok = new Set(), hl = j => cells.forEach(([b], i) => b.parentNode.classList.toggle('now', i === j));
    const ord = T.map((_, i) => i).filter(i => T[i][0] > 1).sort((a, b) => +/^(H₂O|H⁺|OH⁻|O₂)$/.test(T[a][1]) - +/^(H₂O|H⁺|OH⁻|O₂)$/.test(T[b][1]));
    tm = setInterval(() => { const i = ord.find(i => !ok.has(i)); if (i == null || !w.isConnected) { clearInterval(tm); hl(-1); return; } ok.add(i); M[i][0] = T[i][0]; hl(i); upd(); }, 1300);
  };
  w.append(A.el('div', 'meta', 'Vyzkoušej si to: atomy vlevo a vpravo'), eq, tb, note, go); upd(); return w;
}
// ---- scény
const SC = {
  'MAT-Z01:8': { kroky: [['Začátek: y′ napiš jako zlomek.', [['dy', '\\frac{dy}{dx}'], ['=', '='], ['x', '2x'], ['y', '\\cdot y']]], ['Vyděl y: odejde doleva pod dy.', [['dy', '\\frac{1}{dx}'], ['y', '\\frac{dy}{y}'], ['=', '='], ['x', '2x']]], ['Vynásob dx: přejde doprava. Vlevo jen y, vpravo jen x.', [['y', '\\frac{dy}{y}'], ['=', '='], ['x', '2x'], ['dy', 'dx']]]] },
  'MAT-Z01:9': { kroky: [['Máš separováno.', [['y', '\\frac{dy}{y}'], ['=', '='], ['x', '2x\\,dx']]], ['Před obě strany napiš integrál.', [['i', '\\int'], ['y', '\\frac{dy}{y}'], ['=', '='], ['j', '\\int'], ['x', '2x\\,dx']]], ['Integruj každou stranu. C jen jednou, vpravo.', [['y', '\\ln|y|'], ['=', '='], ['x', 'x^2'], ['c', '+\\,C']]]] },
  'MAT-Z01:10': { kroky: [['Chceš y, ale je schované v logaritmu.', [['ln', '\\ln'], ['y', '|y|'], ['=', '='], ['x', 'x^2'], ['c', '+\\,C']]], ['Obě strany dej do exponentu e. Vlevo se e a ln zruší.', [['y', '|y|'], ['=', '='], ['ln', 'e'], ['x', '^{\\,x^2+C}']]], ['Součet v exponentu = součin.', [['y', '|y|'], ['=', '='], ['c', 'e^{C}'], ['x', '\\cdot\\, e^{x^2}']]], ['e^C je jen číslo. S ± z absolutní hodnoty je to nová konstanta K.', [['y', 'y'], ['=', '='], ['c', 'K'], ['x', '\\cdot\\, e^{x^2}']]]] },
  'MAT-Z01:15': { kroky: [['Zakryj pravou stranu: místo ní 0.', [['d', "y'"], ['a', '+\\,2'], ['y', 'y'], ['=', '='], ['b', '0']]], ['Vezmi číslo (funkci) u y a integruj ho.', [['A', 'A='], ['i', '\\int'], ['a', '2'], ['y', 'dx'], ['=', '='], ['b', '2x']]], ['Dej ho s mínusem do exponentu.', [['A', '\\varphi='], ['a', 'e^{-A}'], ['=', '='], ['b', 'e^{-2x}']]], ['Řešení bez pravé strany.', [['A', 'y='], ['c', 'C\\cdot'], ['b', 'e^{-2x}']]]] },
  'MAT-Z01:16': { kroky: [['Z minulého kroku. C je zatím číslo.', [['y', 'y='], ['c', 'C'], ['f', '\\cdot e^{-x}']]], ['Trik: z čísla C udělej funkci C(x).', [['y', 'y_P='], ['c', 'C(x)'], ['f', '\\cdot e^{-x}']]], ['Po dosazení do y′ + y = eˣ zbude jen tohle.', [['c', "C'(x)"], ['f', '\\cdot e^{-x}'], ['=', '='], ['b', 'e^{x}']]], ['Vyděl e⁻ˣ (= vynásob eˣ).', [['c', "C'(x)"], ['=', '='], ['b', 'e^{x}'], ['f', '\\cdot e^{x}'], ['g', '=e^{2x}']]], ['Integruj.', [['c', 'C(x)'], ['=', '='], ['b', '\\frac{e^{2x}}{2}']]]] },
  'MAT-Z01:17': { kroky: [['Máš dvě části.', [['h', 'C\\,e^{-x}'], ['p', '\\quad y_P=\\frac{e^{2x}}{2}\\cdot e^{-x}']]], ['Druhou zjednoduš: sečti exponenty.', [['h', 'C\\,e^{-x}'], ['p', '\\quad y_P=\\frac{e^{x}}{2}']]], ['Výsledek je jejich součet.', [['y', 'y='], ['h', 'C\\,e^{-x}'], ['p', '+\\,\\frac{e^{x}}{2}']]]] },
  'OACC-Z01:39': { kroky: [['1) Normální vyčíslená rovnice.', [['a', '\\ce{CuO}'], ['+', '+'], ['h', '\\ce{2HCl}'], ['=', '\\to'], ['c', '\\ce{CuCl2}'], ['w', '+\\ce{H2O}']]], ['2) Rozepiš kyselinu a rozpustnou sůl. Oxid a voda zůstanou celé.', [['a', '\\ce{CuO}'], ['+', '+'], ['h', '\\ce{2H+}'], ['k', '+\\ce{2Cl-}'], ['=', '\\to'], ['c', '\\ce{Cu^2+}'], ['l', '+\\ce{2Cl-}'], ['w', '+\\ce{H2O}']]], ['3) Cl⁻ je stejný vlevo i vpravo = divák. Škrtni ho.', [['a', '\\ce{CuO}'], ['+', '+'], ['h', '\\ce{2H+}'], ['k', '+\\ce{2Cl-}', 'x'], ['=', '\\to'], ['c', '\\ce{Cu^2+}'], ['l', '+\\ce{2Cl-}', 'x'], ['w', '+\\ce{H2O}']]], ['Zbylo to, co opravdu reaguje. Náboj: +2 = +2.', [['a', '\\ce{CuO}'], ['+', '+'], ['h', '\\ce{2H+}'], ['=', '\\to'], ['c', '\\ce{Cu^2+}'], ['w', '+\\ce{H2O}']]]] }
};
const EQ = { 'OACC-Z01:25': 'CO₂ + 2 NaOH → Na₂CO₃ + H₂O', 'OACC-Z01:26': '3 Cl₂ + 6 KOH → 5 KCl + KClO₃ + 3 H₂O', 'OACC-Z01:28': 'MnO₄⁻ + 5 Fe²⁺ + 8 H⁺ → Mn²⁺ + 5 Fe³⁺ + 4 H₂O', 'OACC-Z01:37': 'N₂ + 3 H₂ → 2 NH₃' };
function scena(A, S) {
  const w = A.el('div', 'sc'), st = A.el('div', 'sc-st'), n = A.el('div', 'sc-n'), row = A.el('div', 'row'); n.setAttribute('aria-live', 'polite'); let i = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const show = () => {
    const old = {}; st.querySelectorAll('[data-k]').forEach(e => { old[e.dataset.k] = e.getBoundingClientRect(); }); st.textContent = '';
    for (const [k, tex, cls] of S.kroky[i][1]) { const s = A.H('sc-k' + (cls ? ' x' : ''), ''); s.dataset.k = k; const m = A.el('span', 'math'); m.dataset.tex = tex; s.appendChild(m); A.mathify(s); st.appendChild(s); }
    if (!calm && Object.keys(old).length) st.querySelectorAll('[data-k]').forEach(e => { const o = old[e.dataset.k], r = e.getBoundingClientRect(); e.animate(o ? [{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
    n.textContent = `${i + 1}/${S.kroky.length} · ${S.kroky[i][0]}`; b1.disabled = !i; b2.textContent = i === S.kroky.length - 1 ? 'Znovu' : 'Další krok ›';
  };
  const b1 = A.el('button', 'ghost', '‹'), b2 = A.el('button', 'ghost'); b1.type = b2.type = 'button'; b1.setAttribute('aria-label', 'Předchozí krok');
  b1.onclick = () => { i--; show(); }; b2.onclick = () => { i = (i + 1) % S.kroky.length; show(); };
  row.append(b1, b2); w.append(st, n, row); show(); return w;
}
// ---- vysvětlení spočítané přímo z úlohy: oxidační číslo a valenční elektrony
const SKUP = [['NH₃', 0], ['H₂O', 0], ['NH₄', 1], ['S₂O₃', -2], ['SO₄', -2], ['ClO₄', -1], ['NO₃', -1], ['CN', -1], ['OH', -1], ['CO', 0], ['en', 0], ['Cl', -1], ['Br', -1], ['F', -1], ['I', -1], ['K', 1], ['Na', 1], ['Cs', 1], ['Li', 1]];
const PRAV = { O: -2, H: 1, F: -1, Li: 1, Na: 1, K: 1, Cs: 1, Mg: 2, Ca: 2, Ba: 2, Al: 3 };
const VAL = { H: 1, Be: 2, B: 3, Al: 3, C: 4, Si: 4, N: 5, P: 5, As: 5, Sb: 5, O: 6, S: 6, Se: 6, Te: 6, F: 7, Cl: 7, Br: 7, I: 7, Xe: 8, Kr: 8 };
const ROM = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], zn = n => (n > 0 ? '+' : n < 0 ? '-' : '') + Math.abs(n), naboj = n => n ? zn(n) : '0';
function kusy(f, el) {                   // 'K₄[Fe(CN)₆]' → [['K',4,+1],['Fe',1,null],['CN',6,−1]]; null = neumím
  const a = atomy(f.replace(/en/g, 'C')); if (!a) return null; const out = [];
  if (!f.includes('[')) { for (const e in a.a) { if (e !== el && !(e in PRAV)) return null; out.push([e, a.a[e], e === el ? null : PRAV[e]]); } return { L: out, q: a.q }; }
  const s = f.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/, ''); let i = 0; const nm = () => { let t = ''; while (i < s.length && s[i] in SUBN) t += SUBN[s[i++]]; return t ? +t : 1; };
  while (i < s.length) {
    if ('[]'.includes(s[i])) { i++; if (s[i] in SUBN) return null; continue; }
    const zav = s[i] === '('; if (zav) i++; let g = !zav && s.startsWith(el, i) ? [el, null] : SKUP.find(x => s.startsWith(x[0], i)); if (!g) return null; i += g[0].length; if (zav && s[i++] !== ')') return null; out.push([g[0], nm(), g[1]]);
  }
  return { L: out, q: a.q };
}
const tx = t => `\\text{${t.replace(/[₀-₉]/g, d => `}_{${SUBN[d]}}\\text{`)}}`.replace(/\\text\{\}/g, '');
function oxScena(f, el, ans) {
  const K = kusy(f, el); if (!K) return null; const X = K.L.filter(x => x[2] == null); if (X.length !== 1) return null;
  const n = X[0][1], Z = K.L.filter(x => x[2] != null), sum = Z.reduce((a, x) => a + x[1] * x[2], 0), x = (K.q - sum) / n, ax = `${n > 1 ? n : ''}x`;
  const r = (ans || '').replace('−', '-').replace('+', ''), v = r.replace('-', ''), got = (ROM.includes(v) ? ROM.indexOf(v) : parseInt(v, 10)) * (r.startsWith('-') ? -1 : 1);
  if (got !== x) return null;            // vysvětlení musí vyjít stejně jako odpověď v úloze
  const par = v2 => v2 < 0 ? `(${v2})` : `${v2}`;
  return { kroky: [['Rozeber látku na části a spočítej kusy.', K.L.map(([e, c], j) => [e + j, `${j ? '\\;\\;' : ''}${c}\\times${tx(e)}`])],
    [`Co znáš: ${Z.map(([e, , q]) => `${e} = ${naboj(q)}`).join(', ') || 'nic dalšího'}. Hledané ${el} je x.`, K.L.map(([e, c, q], j) => [e + j, (j ? '+' : '') + (q == null ? ax : `${c}\\cdot${par(q)}`)])],
    [`Součet = náboj celé látky (${naboj(K.q)}).`, [...K.L.map(([e, c, q], j) => [e + j, (j ? '+' : '') + (q == null ? ax : `${c}\\cdot${par(q)}`)]), ['=', '='], ['q', naboj(K.q)]]],
    ['Sečti, co znáš.', [[X[0][0] + K.L.indexOf(X[0]), ax], ...(sum ? [['s', zn(sum)]] : []), ['=', '='], ['q', naboj(K.q)]]],
    [`${el} má oxidační číslo ${naboj(x)}.`, [[X[0][0] + K.L.indexOf(X[0]), 'x'], ['=', '='], ['q', naboj(x)]]]] };
}
function valScena(f, ans) {
  const K = atomy(f); if (!K || Object.keys(K.a).some(e => !(e in VAL))) return null; const E = Object.entries(K.a), s = E.reduce((a, [e, n]) => a + n * VAL[e], 0); if (s - K.q !== +ans) return null;
  const kr = [['Kolik je kterých atomů?', E.map(([e, n], j) => [e, `${j ? '\\;\\;' : ''}${n}\\times${tx(e)}`])], ['Každý atom dá tolik elektronů, jaké je číslo skupiny bez desítky.', E.map(([e, n], j) => [e, `${j ? '+' : ''}${n}\\cdot ${VAL[e]}`])], ['Sečti.', [['s', `${s}`]]]];
  if (K.q) kr.push([K.q < 0 ? `Náboj ${K.q}: elektrony navíc, přičti ${-K.q}.` : `Náboj +${K.q}: elektrony chybí, odečti ${K.q}.`, [['s', `${s}`], ['q', zn(-K.q)], ['=', '='], ['v', `${s - K.q}`]]]);
  return { kroky: kr };
}
export function zUlohy(u) {
  const q = (u.q || '').replace(/<[^>]+>/g, ''); let m = q.match(/^(?:Ox\.|Oxidační) číslo ([A-Z][a-z]?) v (\S+?)\?/); if (m) return oxScena(m[2], m[1], u.a);
  m = q.match(/^Kolik valenčních elektronů má (\S+)\?/); return m ? valScena(m[1], u.a) : null;
}
// vysvětlení ke kroku žebříku; u = úloha (po chybě): umí-li se z ní vyčíst rovnice, ukáže se přímo ta
export function vizual(A, key, u) {
  if (u) { const s = zUlohy(u); if (s) return scena(A, s); const e = u.puz ? { L: u.puz.L, R: u.puz.R } : rozeber(u.a); if (e && e.L.every(x => atomy(x[1])) && e.R.every(x => atomy(x[1])) && e.L.concat(e.R).some(x => x[0] > 1)) return rovnice(A, e); }
  if (SC[key]) return scena(A, SC[key]);
  return EQ[key] ? rovnice(A, rozeber(EQ[key])) : null;
}
export const _sc = { SC, EQ };
