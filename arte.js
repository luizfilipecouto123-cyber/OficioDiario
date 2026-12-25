/* Ofício Divino · ornamentos em traço, desenho próprio, sem dependências.
   DWArt.season(chave, {n, title, small}) · DWArt.hour(hora) · DWArt.ring(feitas, agora) · DWArt.initial(letra) · DWArt.margin({h}) · DWArt.vela() · DWArt.icon(nome)
   Cores, todas por variável CSS, com valor de reserva:
     color        → traço            --art-bg    → fundo sob o desenho (faz a oclusão entre as partes)
     --art-gold   → ouro             --art-flame → chama        --art-rose → vela do Gaudete
     --art-tint   → meia-tinta das formas (padrão: a cor do traço a 14%)
   Traços que se bordam: .a-l (pathLength=1, com --i de 0 a 1 para a ordem). Pormenores que só surgem: .a-o. Chamas: .a-flame. Clarões: .a-glow. */
(function (G) {
'use strict';
const R = Math.PI / 180, f = n => Math.round(n * 10) / 10, sin = a => Math.sin(a * R), cos = a => Math.cos(a * R);
const BG = 'fill:var(--art-bg,var(--card,none))', TINT = 'fill:var(--art-tint,currentColor);fill-opacity:var(--art-tint-o,.14)', GOLD = 'fill:var(--art-gold,var(--gold,currentColor))';
// ---- geometria
function smooth(p, closed) { // Catmull-Rom → Bézier
  const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
  return d + (closed ? 'Z' : '');
}
function spine(x, y, ang, len, bend, N) { const o = [[x, y, ang]]; for (let i = 1; i <= N; i++) { const a = ang + bend * (i - .5) / N; x += cos(a) * len / N; y += sin(a) * len / N; o.push([x, y, ang + bend * i / N]); } return o; }
// ---- traços
const L = (d, a) => a && a.includes('stroke-opacity') ? `<path class="a-o" d="${d}" ${a}/>` : `<path class="a-l" pathLength="1" d="${d}" ${a || ''}/>`;                       // linha
const F = (d, a) => `<path d="${d}" stroke="none" style="${BG}"/><path d="${d}" stroke="none" style="${TINT}"/>` + L(d, a); // forma com fundo e meia-tinta
const B = (d, a) => `<path d="${d}" stroke="none" style="${BG}"/>` + L(d, a);                       // forma com fundo, sem tinta
const O = (d, a) => `<path class="a-o" d="${d}" stroke="none" style="${GOLD}" ${a || ''}/>`;         // ouro cheio
const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0Z`;
const ell = (x, y, a, b) => `M${f(x - a)} ${f(y)}a${f(a)} ${f(b)} 0 1 1 ${f(2 * a)} 0a${f(a)} ${f(b)} 0 1 1 ${f(-2 * a)} 0Z`;
const seg = (x, y, u, v) => `M${f(x)} ${f(y)}L${f(u)} ${f(v)}`;
// folha: espinha curva, largura w, ponto mais largo conforme p (<1 perto da base)
function blade(x, y, ang, len, w, o) {
  o = o || {}; const N = o.lobes ? o.lobes * 4 : 6, s = spine(x, y, ang, len, o.bend || 0, N), p = o.p || .8, l = [], r = [];
  s.forEach(([a, b, t], i) => { const u = i / N, k = w / 2 * Math.pow(Math.sin(Math.PI * Math.pow(u, p)), .85) * (o.lobes ? .62 + .5 * Math.abs(Math.sin(Math.PI * o.lobes * u)) : 1);
    l.push([a + sin(t) * k * (o.one ? .35 : 1), b - cos(t) * k * (o.one ? .35 : 1)]); r.push([a - sin(t) * k, b + cos(t) * k]); });
  return { d: smooth(l) + smooth(r.reverse()).replace(/^M[^C]*/, '') + 'Z', rib: smooth(s.slice(0, Math.max(3, Math.ceil(N * (o.rib || .8)) + 1))), tip: s[N] };
}
const leaf = (x, y, ang, len, w, o) => { const b = blade(x, y, ang, len, w, o); return F(b.d) + (o && o.norib ? '' : L(b.rib, 'stroke-opacity=".7"')); };
function spiral(x, y, ang, r0, turns, dir) { // voluta que entra a partir de (x,y), seguindo a direção ang
  const N = Math.round(turns * 10), cx = x + r0 * cos(ang + 90 * dir), cy = y + r0 * sin(ang + 90 * dir), o = [], a0 = ang - 90 * dir;
  for (let i = 0; i <= N; i++) { const u = i / N, r = r0 * Math.pow(1 - u, .8) + r0 * .12 * u; o.push([cx + r * cos(a0 + dir * u * turns * 360), cy + r * sin(a0 + dir * u * turns * 360)]); }
  return { d: smooth(o), end: o[N], c: [cx, cy], o };
}
let UID = 0;
const glow = (x, y, r, k) => { const id = 'dwg' + (++UID), c = 'var(--art-flame,var(--art-gold,var(--gold,currentColor)))'; return `<radialGradient id="${id}"><stop offset="0" style="stop-color:${c};stop-opacity:${k || .42}"/><stop offset=".45" style="stop-color:${c};stop-opacity:${f((k || .42) * 40) / 100}"/><stop offset="1" style="stop-color:${c};stop-opacity:0"/></radialGradient><circle class="a-glow" cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke="none" fill="url(#${id})"/>`; };
const flame = (x, y, h, gl) => (gl === 0 ? '' : glow(x, y - h * .45, h * 1.5)) +
  `<path class="a-flame" d="M${f(x)} ${f(y)}C${f(x - h * .4)} ${f(y - h * .1)} ${f(x - h * .3)} ${f(y - h * .52)} ${f(x + h * .04)} ${f(y - h)}C${f(x + h * .08)} ${f(y - h * .66)} ${f(x + h * .42)} ${f(y - h * .22)} ${f(x)} ${f(y)}Z" stroke="none" style="fill:var(--art-flame,var(--art-gold,var(--gold,currentColor)))"/>`;
function star(x, y, R1, r, n, a0) { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (a0 == null ? -90 : a0) + i * 180 / n, q = i % 2 ? r : (Array.isArray(R1) ? R1[(i / 2) % R1.length] : R1); d += (i ? 'L' : 'M') + f(x + q * cos(a)) + ' ' + f(y + q * sin(a)); } return d + 'Z'; }
const rays = (x, y, r1, r2, n, a, b, alt) => { let o = ''; for (let i = 0; i < n; i++) { const t = a + (b - a) * (n > 1 ? i / (n - 1) : 0); o += L(seg(x + r1 * cos(t), y + r1 * sin(t), x + (i % 2 && alt ? alt : r2) * cos(t), y + (i % 2 && alt ? alt : r2) * sin(t))); } return o; };
// cruz de braços alargados
function pattee(x, y, s, k) { k = k || .3; const c = s * .13, w = s * k; let d = ''; for (let i = 0; i < 4; i++) { const a = i * 90 - 90, X = (u, v) => `${f(x + u * cos(a) - v * sin(a))} ${f(y + u * sin(a) + v * cos(a))}`; d += (i ? 'L' : 'M') + X(c, -c) + `Q${X(s * .55, -c)} ${X(s, -w)}L${X(s, w)}Q${X(s * .55, c)} ${X(c, c)}`; } return d + 'Z'; }
function nimbusCross(x, y, r) { return F(circ(x, y, r)) + L(circ(x, y, r * .84), 'stroke-opacity=".6"'); }

// ---- os desenhos (campo 200 × 200)
const A = {};
A.advento = o => {
  const n = Math.max(0, Math.min(4, o.n == null ? 1 : o.n)), cx = 100, cy = 146, a = 74, b = 25, S = o.small;
  const sprig = (t0, t1, m) => { let s = ''; for (let i = 0; i < m; i++) { const t = t0 + (t1 - t0) * (i + .5) / m, x = cx + a * cos(t), y = cy + b * sin(t), tg = Math.atan2(b * cos(t), -a * sin(t)) / R, len = S ? 27 : 21 + 3 * sin(i * 97), w = S ? 11 : 7.5;
    s += leaf(x, y, tg - 42, len, w, { bend: 26, norib: S }) + leaf(x, y, tg + 42, len, w, { bend: -26, norib: S }) + leaf(x, y, tg, len * .95, w, { norib: S }); } return s; };
  const berry = t => O(circ(cx + a * cos(t), cy + b * sin(t), S ? 4.2 : 3));
  const candle = (x, y, i, rose) => { const h = 66, w = S ? 11 : 9, lit = i < n, top = y - h;
    return `<path d="M${x - w / 2} ${y}V${top + 2}Q${x} ${top - 2} ${x + w / 2} ${top + 2}V${y}Z" stroke="none" style="${BG}"/>` + (rose ? `<path d="M${x - w / 2} ${y}V${top + 2}Q${x} ${top - 2} ${x + w / 2} ${top + 2}V${y}Z" stroke="none" style="fill:var(--art-rose,#d77fa0);fill-opacity:.85"/>` : `<path d="M${x - w / 2} ${y}V${top + 2}Q${x} ${top - 2} ${x + w / 2} ${top + 2}V${y}Z" stroke="none" style="${TINT}"/>`) +
      L(`M${x - w / 2} ${y}V${top + 2}Q${x} ${top - 2} ${x + w / 2} ${top + 2}V${y}`) + L(seg(x, top, x, top - 5)) + (lit ? flame(x, top - 3, S ? 23 : 21) : ''); };
  // acendem da esquerda para a direita; a terceira é a rósea (Gaudete)
  return sprig(182, 358, S ? 7 : 11) + candle(79, 128, 1) + candle(121, 128, 2, true) + candle(42, 158, 0) + candle(158, 158, 3) + sprig(178, 2, S ? 7 : 11) + berry(115) + berry(65) + (S ? '' : berry(90));
};
A.natal = o => {
  const S = o.small, st = [44, 17, 26, 17]; let s = '';
  s += glow(100, 52, 54, .3);
  s += O(star(100, 52, [40, 19, 26, 19, 58, 19, 26, 19], 6.5, 8));
  if (!S) s += rays(100, 52, 32, 40, 8, 22.5 - 90, 22.5 - 90 + 315);
  // palha
  for (let i = 0; i < (S ? 9 : 17); i++) { const u = i / (S ? 8 : 16), x = 42 + 116 * u, a = -150 + 120 * u; s += L(seg(x, 143, x + (13 + 5 * sin(i * 140)) * cos(a), 143 + (13 + 5 * sin(i * 140)) * sin(a)), 'stroke-opacity=".75"'); }
  // o Menino enfaixado (sem ele com o.vazio, nas imagens de compartilhar: imagem.js)
  if (!o.vazio) {
  s += nimbusCross(69, 122, 15) + L('M69 107V113M54 122H60M69 137V131') ;
  const body = 'M76 113C98 106 132 116 146 134C140 146 96 148 76 133Z';
  s += F(body) + (S ? L('M94 110L88 140M116 114L108 143') : L('M90 109.5L84 137M104 110.5L97 141.5M118 114.5L112 143.5M131 121L127 143') + L('M84 112L99 141M99 109.5L115 143.5M114 113L129 142.6', 'stroke-opacity=".45"'));
  s += B(circ(70, 122.5, 9)) + (S ? '' : L('M65.5 122.5Q67 124 68.5 122.5M72 122.5Q73.5 124 75 122.5M68.8 127Q70.3 128 71.8 127'));
  }
  // manjedoura
  s += F('M34 141H166L152 170H48Z') + L('M39.5 151H160.5M44 160.5H156', 'stroke-opacity=".7"') + F('M58 170L46 190H54L68 170Z') + F('M142 170L154 190H146L132 170Z');
  return s;
};
function crown(x, y, w, h) { const l = x - w / 2, r = x + w / 2, t = y - h; return F(`M${l} ${y}L${f(l - w * .07)} ${f(t + h * .28)}Q${f(l + w * .1)} ${f(t + h * .72)} ${f(x - w * .25)} ${f(t + h * .2)}Q${f(x - w * .14)} ${f(t + h * .66)} ${x} ${t}Q${f(x + w * .14)} ${f(t + h * .66)} ${f(x + w * .25)} ${f(t + h * .2)}Q${f(r - w * .1)} ${f(t + h * .72)} ${f(r + w * .07)} ${f(t + h * .28)}L${r} ${y}Q${x} ${f(y + h * .16)} ${l} ${y}Z`) +
  L(`M${f(l - w * .01)} ${f(y - h * .2)}Q${x} ${f(y - h * .02)} ${f(r + w * .01)} ${f(y - h * .2)}`) + [[l - w * .07, t + h * .28], [x - w * .25, t + h * .2], [x, t], [x + w * .25, t + h * .2], [r + w * .07, t + h * .28]].map(([a, b]) => O(circ(a, b - 2.6, 3))).join('') + [-.27, 0, .27].map((k, i) => O(circ(x + w * k, y - h * (i === 1 ? .03 : .075), 1.9))).join(''); }
A.epifania = o => { const S = o.small; return glow(100, 58, 56, .3) + O(star(100, 58, [48, 20, 30, 20], 7, 8)) + (S ? '' : rays(100, 58, 34, 42, 8, -67.5, 247.5)) + crown(45, 148, 46, 38) + crown(155, 148, 46, 38) + crown(100, 176, 54, 44); };
// coroa de espinhos: duas hastes trançadas, com alternância de cima e de baixo
A.quaresma = o => {
  const S = o.small, k = 6, R0 = 66, am = S ? 9 : 10, tw = S ? 9 : 7.5; let s = '';
  const pt = (t, g) => { const r = R0 + g * am * Math.sin(k * t * R) + 1.5 * sin(t * 3 + 40); return [100 + r * cos(t), 100 + r * sin(t)]; };
  const thorns = (g, ph) => { let q = ''; const m = S ? 12 : 20; for (let i = 0; i < m; i++) { const t = (i + ph) * 360 / m, [x, y] = pt(t, g), out = (i + (g > 0 ? 0 : 1)) % 3 !== 2, a = t + (out ? 0 : 180) + (i % 2 ? 26 : -26), l = S ? 20 : 15 + 5 * sin(i * 77), c = cos(a + 90) * tw * .34, e = sin(a + 90) * tw * .34, X = x + l * cos(a), Y = y + l * sin(a); q += F(`M${f(x + c)} ${f(y + e)}Q${f(x + c * .4 + l * .5 * cos(a))} ${f(y + e * .4 + l * .5 * sin(a))} ${f(X)} ${f(Y)}Q${f(x - c * .4 + l * .5 * cos(a))} ${f(y - e * .4 + l * .5 * sin(a))} ${f(x - c)} ${f(y - e)}`); } return q; };
  const part = (n, g) => { const h = 180 / k, a = (n - .5) * h, p = []; for (let i = 0; i <= 6; i++) p.push(pt(a - 1.2 + (h + 2.4) * i / 6, g)); return smooth(p); };
  const tube = d => `<path class="a-o" d="${d}" stroke-width="${tw}" stroke-linecap="butt"/><path class="a-o" d="${d}" stroke-width="${f(tw - (S ? 5 : 3))}" stroke-linecap="butt" style="stroke:var(--art-bg,var(--card,#fff))"/>`;
  s += thorns(1, .2) + thorns(-1, .7);
  for (let n = 0; n < 2 * k; n++) { const up = n % 2 ? 1 : -1; s += tube(part(n, -up)); }
  for (let n = 0; n < 2 * k; n++) { const up = n % 2 ? 1 : -1; s += tube(part(n, up)); }
  return s;
};
// cruz velada: o pano envolve a cruz, atado no cruzamento
A.paixao = o => {
  const S = o.small, fo = 'stroke-opacity=".6"'; let s = F('M95 160H105V186H95Z') + F('M68 194Q100 177 132 194Z');
  s += F('M86 14Q100 8 114 14C112 26 113 38 115 48C132 50 150 48 166 44C171 52 171 68 167 77C150 73 132 72 116 75C114 104 116 136 121 166C113 162 108 170 100 166C92 170 87 162 79 166C84 136 86 104 84 75C68 72 50 73 33 77C29 68 29 52 34 44C50 48 68 50 85 48C87 38 88 26 86 14Z');
  s += L('M94 15C95 28 94 40 90 50M106 15C105 28 106 40 110 50') + L('M36 54C54 57 72 58 88 58M36 67C54 64 72 64 88 66M164 54C146 57 128 58 112 58M164 67C146 64 128 64 112 66', fo) + L('M92 76C91 106 90 136 87 162M108 76C109 106 110 136 113 162') + (S ? '' : L('M100 78C99 106 101 136 100 164', fo));
  s += L('M85 48L116 75M115 48L84 75', `stroke-width="${S ? 4.6 : 3}" style="stroke:var(--art-gold,var(--gold,currentColor))"`) + O(circ(100, 61.5, S ? 6 : 4.6));
  const g = `stroke-width="${S ? 3 : 2}" style="stroke:var(--art-gold,var(--gold,currentColor))"`;
  s += L('M99 65C92 78 97 88 93 100M101 65C108 76 103 90 108 106', g) + O('M90.5 100H95.5L97 112H89Z') + O('M105.5 106H110.5L112 118H104Z');
  return s;
};
function laurel(x, y, ang, len, bend, m, ll, lw, S) { const sp = spine(x, y, ang, len, bend, m * 2); let s = L(smooth(sp)); for (let i = 1; i <= m; i++) { const [a, b, t] = sp[i * 2 - 1], k = 1 - .35 * i / m; s += leaf(a, b, t - 38, ll * k, lw * k, { bend: 24, norib: S }) + leaf(a, b, t + 38, ll * k, lw * k, { bend: -24, norib: S }); } const e = sp[m * 2]; return s + leaf(e[0], e[1], e[2], ll * .7, lw * .65, { norib: S }); }
A.pascoa = o => {
  const S = o.small; let s = (S ? '' : rays(100, 40, 27, 37, 13, -200, 20, 33));
  s += laurel(92, 180, 196, 118, 100, S ? 5 : 7, S ? 30 : 25, S ? 13 : 10.5, S) + laurel(108, 180, -16, 118, -100, S ? 5 : 7, S ? 30 : 25, S ? 13 : 10.5, S);
  s += F('M87 178V64Q100 56 113 64V178Z') + L(ell(100, 64, 13, 4)) + L(seg(100, 63, 100, 56)) + flame(100, 57, 32);
  s += L('M100 90V136M88.5 108H111.5', 'stroke-width="' + (S ? 4.4 : 3) + '" style="stroke:var(--art-gold,var(--gold,currentColor))"');
  if (!S) s += [[100, 90], [100, 108], [100, 136], [89, 108], [111, 108]].map(([x, y]) => O(circ(x, y, 2.8))).join('') + L('M96 83.5L100 73L104 83.5M97.4 80H102.6') + L('M95.6 154H98.4C95 150.5 95.4 143.5 100 143.5S105 150.5 101.6 154H104.4');
  s += F('M78 178H122L128 190H72Z');
  return s;
};
function cloud(x, y, w, S) { const r = w / 7; return F(`M${f(x - w / 2)} ${f(y)}a${f(r)} ${f(r)} 0 0 1 ${f(r * 1.1)} ${f(-r * 1.1)}a${f(r * 1.25)} ${f(r * 1.25)} 0 0 1 ${f(r * 2)} ${f(-r * .7)}a${f(r * 1.4)} ${f(r * 1.4)} 0 0 1 ${f(r * 2.3)} ${f(r * .5)}a${f(r)} ${f(r)} 0 0 1 ${f(r * 1.6)} ${f(r * 1.3)}Z`); }
A.ascensao = o => {
  const S = o.small; let s = rays(100, 84, 64, 80, S ? 13 : 25, -205, 25, 72);
  s += F('M100 20C136 48 136 118 100 150C64 118 64 48 100 20Z') + (S ? '' : L('M100 28C129 54 129 112 100 141C71 112 71 54 100 28Z', 'stroke-opacity=".6"'));
  const gs = 'style="stroke:var(--art-gold,var(--gold,currentColor))" stroke-width="' + (S ? 5 : 3.6) + '"';
  s += L('M100 54V120', gs) + L('M100 55C119 52 119 80 100 78', gs) + L('M84 84L116 114M116 84L84 114', gs);
  s += cloud(52, 168, 74) + cloud(148, 168, 74) + cloud(100, 178, 96);
  return s;
};
A.pentecostes = o => {
  const S = o.small; let s = '';
  s += S ? '' : rays(100, 126, 30, 50, 11, 20, 160, 42);
  const wing = q => { let w = ''; const n = S ? 6 : 9, bone = spine(108, 98, -52, 44, 58, n), X = x => 100 + q * (x - 100), dir = a => q > 0 ? a : 180 - a;
    for (let i = n; i >= 0; i--) { const u = i / n, [x, y] = bone[i]; w += leaf(X(x), y, dir(-84 + 92 * u), 26 + 20 * Math.sin(Math.PI * (.12 + .5 * u)), S ? 14 : 11, { p: 1.7, bend: q * 16, norib: S }); }
    for (let i = n; i >= 0 && !S; i--) { const u = i / n, [x, y] = bone[i]; w += leaf(X(x), y + 3, dir(-80 + 96 * u), 17 + 3 * u, 9, { p: 1.6, bend: q * 12, norib: 1 }); }
    const c = bone[Math.round(n * .5)], e = bone[n]; w += F(`M${X(103)} 90C${X(107)} 82 ${X(c[0] - 6)} ${f(c[1] - 4)} ${X(c[0])} ${f(c[1] + 1)}C${X(c[0] + 8)} ${f(c[1] + 1)} ${X(e[0] - 4)} ${f(e[1] - 3)} ${f(X(e[0] + 4))} ${f(e[1] + 4)}C${X(130)} ${f(e[1] + 14)} ${X(122)} 112 ${X(104)} 118Z`); return w; };
  s += [-122, -58, -111, -69, -100, -80, -90].map(a => leaf(100, 92, a, 46, S ? 13 : 11, { p: 1.8, norib: S })).join('');
  s += wing(-1) + wing(1);
  s += F(circ(100, 131, 19)) + L('M100 150V140M81 131H91M119 131H109', 'style="stroke:var(--art-gold,var(--gold,currentColor))" stroke-width="2.6"') + (S ? '' : L(circ(100, 131, 16.4), 'stroke-opacity=".5"'));
  s += F('M100 80C80 88 80 110 92 120C90.5 123 90.5 128 92.5 131.5C94 134.5 97 136 98 137L100 143.5L102 137C103 136 106 134.5 107.5 131.5C109.5 128 109.5 123 108 120C120 110 120 88 100 80Z') + (S ? '' : L('M94 94Q100 99 106 94M92 103Q100 109 108 103M94 112Q100 117 106 112', 'stroke-opacity=".6"'));
  const m = S ? 5 : 7; for (let i = 0; i < m && !o.sem; i++) { const u = (i / (m - 1) - .5) * 2; s += flame(100 + u * 76, 190 - 20 * u * u, S ? 26 : 22, 0); }
  return s;
};
// parra
function grape(x, y, r, rows) { let s = ''; for (let j = rows - 1; j >= 0; j--) { const n = j < 1 ? 2 : j < 2 ? 3 : rows - j + 1; for (let i = 0; i < n; i++) s += F(circ(x + (i - (n - 1) / 2) * r * 1.85 + (j % 2 ? .6 : -.6), y + j * r * 1.62, r)); } return s; }
function vineLeaf(x, y, ang, s, S) { // cinco lobos
  const pts = [[-90 - 180 + 20, .16], [215, .56], [196, .42], [172, .8], [158, .74], [148, .5], [128, .9], [112, .86], [90, 1.14]], h = pts.slice(1), all = [...h, ...h.slice(0, -1).reverse().map(([a, r]) => [180 - a, r])];
  const X = ([a, r]) => { const t = -a + 90 + ang; return [x + s * .45 * cos(ang) + s * r * cos(t), y + s * .45 * sin(ang) + s * r * sin(t)]; };
  const p = all.map(X); let d = `M${f(x)} ${f(y)}`; // cúspides nas pontas, curvas nos recortes
  p.forEach((q, i) => { const pr = i ? p[i - 1] : [x, y], c = [x + s * .45 * cos(ang), y + s * .45 * sin(ang)], m = [(pr[0] + q[0]) / 2, (pr[1] + q[1]) / 2], k = .1; d += `Q${f(m[0] + (m[0] - c[0]) * k)} ${f(m[1] + (m[1] - c[1]) * k)} ${f(q[0])} ${f(q[1])}`; });
  d += `Q${f((p[p.length - 1][0] + x) / 2)} ${f((p[p.length - 1][1] + y) / 2)} ${f(x)} ${f(y)}Z`;
  const v = [172, 128, 90, 52, 8].map((a, i) => { const e = X([a, [.62, .7, .95, .7, .62][i]]); return seg(x, y, e[0], e[1]); }).join('');
  return F(d) + (S ? L(v.split('M').slice(0, 4).join('M'), 'stroke-opacity=".6"') : L(v, 'stroke-opacity=".6"'));
}
A.comum = o => {
  const S = o.small; let s = '';
  const stem = 'M16 74C44 34 74 34 100 52S158 70 184 34';
  s += L(stem, `stroke-width="${S ? 5 : 3.4}"`);
  const c1 = spiral(150, 58, 40, 13, 1.5, 1), c2 = spiral(44, 47, 150, 11, 1.4, -1);
  s += L(c1.d) + (S ? '' : L(c2.d)) + L('M100 52C104 62 100 72 100 84', `stroke-width="${S ? 4 : 2.6}"`) + L('M62 40C58 56 50 62 46 74') + L('M140 60C146 78 150 84 154 92');
  s += grape(100, 92, S ? 10.5 : 9.6, S ? 5 : 6);
  s += vineLeaf(47, 74, 108, 38, S) + vineLeaf(153, 92, 74, 38, S) + vineLeaf(100, 54, -100, 27, S);
  return s;
};
// lírio
function lily(x, y, ang, k, S) { const b = (a, l, w, bd, p) => leaf(x, y, ang + a, l * k, w * k, { bend: bd, p: p || 1.25, norib: S }); let s = '';
  s += b(-26, 44, 15, -34) + b(26, 44, 15, 34);
  s += [-9, 0, 9].map(a => { const e = [x + 47 * k * cos(ang + a), y + 47 * k * sin(ang + a)]; return L(seg(x, y, e[0], e[1])) + O(ell(e[0], e[1], 2.6 * k, 2.6 * k)); }).join('');
  return s + b(-44, 42, 17, -74) + b(44, 42, 17, 74) + b(0, 34, 17, 0); }
A.maria = o => {
  const S = o.small, w = `stroke-width="${S ? 4 : 2.6}"`; let s = '';
  s += glow(100, 30, 39, .3) + O(star(100, 30, [21, 11], 4.4, 8));
  s += L('M100 194C101 160 99 130 100 106', w) + L('M100 158C86 148 74 138 66 122', w) + L('M100 146C114 138 126 126 134 112', w);
  s += leaf(100, 192, -150, 62, 15, { bend: 46 }) + leaf(100, 188, -32, 62, 15, { bend: -46 });
  s += lily(66, 123, -122, .84, S) + lily(134, 113, -58, .84, S) + lily(100, 108, -90, 1.06, S);
  return s;
};
function palm(x, y, ang, len, bend, m, S) { const sp = spine(x, y, ang, len, bend, m); let s = ''; for (let i = 2; i < m; i++) { const u = i / m, [a, b, t] = sp[i], l = 44 * Math.pow(Math.sin(Math.PI * (.14 + .74 * u)), .8); [-1, 1].forEach(g => { s += leaf(a, b, t + g * (46 - 22 * u), l, S ? 7.5 : 5.2, { bend: g * -16, p: .7, norib: 1 }); }); } const e = sp[m]; return s + leaf(e[0], e[1], e[2], 24, 6, { norib: 1 }) + L(smooth(sp), `stroke-width="${S ? 4 : 2.6}"`); }
A.martires = o => { const S = o.small, m = S ? 11 : 19; return palm(130, 192, -112, 158, -34, m, S) + palm(70, 192, -68, 158, 34, m, S) + crown(100, 66, 48, 38); };
A.santos = o => {
  const S = o.small; let s = rays(100, 72, 50, 62, S ? 13 : 25, -200, 20, 56);
  s += F(circ(100, 72, 42)) + L(circ(100, 72, 36), 'stroke-opacity=".7"');
  if (!S) for (let i = 0; i < 24; i++) s += O(circ(100 + 39 * cos(i * 15), 72 + 39 * sin(i * 15), 1.1));
  s += O(pattee(100, 72, 22, .34));
  const y = 134; // livro aberto
  s += F(`M100 ${y + 12}C82 ${y - 4} 50 ${y - 6} 26 ${y + 2}V${y + 46}C50 ${y + 38} 82 ${y + 40} 100 ${y + 56}C118 ${y + 40} 150 ${y + 38} 174 ${y + 46}V${y + 2}C150 ${y - 6} 118 ${y - 4} 100 ${y + 12}Z`) + L(seg(100, y + 12, 100, y + 56));
  s += L(`M20 ${y + 8}V${y + 54}C48 ${y + 46} 80 ${y + 48} 97 ${y + 61}H103C120 ${y + 48} 152 ${y + 46} 180 ${y + 54}V${y + 8}`);
  for (let i = 0; i < (S ? 2 : 4); i++) { const q = y + (S ? 16 : 13) + i * (S ? 12 : 7.6); s += L(`M38 ${q - 1}C56 ${q - 5} 76 ${q - 2} 90 ${q + 7}M162 ${q - 1}C144 ${q - 5} 124 ${q - 2} 110 ${q + 7}`, 'stroke-opacity=".6"'); }
  return s;
};
// apóstolos: a barca, com o mastro em cruz
A.apostolos = o => {
  const S = o.small; let s = '';
  s += F('M97 20H103V138H97Z') + F('M64 40H136V46H64Z') + O(pattee(100, 13, 10, .4));
  s += F('M68 46C76 72 74 92 60 116C86 126 114 126 140 116C126 92 124 72 132 46Z') + O(pattee(100, 84, 19, .34)) + (S ? '' : L('M80 48C86 72 84 96 76 119M120 48C114 72 116 96 124 119', 'stroke-opacity=".5"'));
  s += L('M64 43L30 134M136 43L172 130', 'stroke-opacity=".7"');
  s += F('M20 126C40 138 70 141 100 141S160 138 184 118C184 146 168 168 146 174H56C36 168 22 150 20 126Z') + L('M24 143C50 153 150 153 180 138') + (S ? '' : L('M31 156C60 164 144 164 172 152', 'stroke-opacity=".6"') + [60, 80, 100, 120, 140].map(x => O(circ(x, 146.6, 1.9))).join(''));
  const wave = (y, x0, n, w) => { let d = `M${x0} ${y}`; for (let i = 0; i < n; i++) d += `q${w / 4} -7 ${w / 2} 0t${w / 2} 0`; return d; };
  s += L(wave(178, 12, 4, 44)) + (S ? '' : L(wave(188, 34, 3, 44), 'stroke-opacity=".6"'));
  return s;
};
A.defuntos = o => {
  const S = o.small, c = x => F(`M${x - 5} 146V84Q${x} 81 ${x + 5} 84V146Z`) + L(seg(x, 82, x, 77)) + flame(x, 79, 23) + F(`M${x - 13} 146H${x + 13}Q${x + 11} 153 ${x + 3} 154V174Q${x + 4} 181 ${x + 16} 184V188H${x - 16}V184Q${x - 4} 181 ${x - 3} 174V154Q${x - 11} 153 ${x - 13} 146Z`) + L(ell(x, 163, 5.5, 3.6));
  return F('M94 28H106V62H132V74H106V170H94V74H68V62H94Z') + (S ? '' : L('M100 34V164M74 68H126', 'stroke-opacity=".5"')) + F('M80 170H120V179H80Z') + F('M70 179H130V188H70Z') + c(38) + c(162);
};
A.eucaristia = o => {
  const S = o.small; let s = rays(100, 58, 40, 54, S ? 13 : 25, -210, 30, 48) + F(circ(100, 58, 32)) + (S ? '' : L(circ(100, 58, 28), 'stroke-opacity=".5"')) + O(pattee(100, 58, 17, .34));
  s += F('M64 96C64 128 80 140 94 143H106C120 140 136 128 136 96Z') + F(ell(100, 96, 36, 6.5)) + L('M70 116C84 124 116 124 130 116', 'stroke-opacity=".6"');
  s += F('M95 143H105L106 152H94Z') + F(ell(100, 157, 12, 6.5)) + F('M95 163H105C106 172 116 178 134 182V189H66V182C84 178 94 172 95 163Z') + O(circ(100, 157, 2.6));
  return s;
};

// ---- festas com desenho próprio
const GS = w => `stroke-width="${w}" style="stroke:var(--art-gold,var(--gold,currentColor))"`; // traço de ouro
// Santíssima Trindade: três anéis iguais entrelaçados (cada um passa por cima do seguinte)
A.trindade = o => {
  const S = o.small, r = 40, c = [-90, 30, 150].map(a => [100 + 31 * cos(a), 106 + 31 * sin(a)]), w = S ? 13 : 11;
  const arc = (i, a, b) => { const p = []; for (let k = 0; k <= 10; k++) { const t = a + (b - a) * k / 10; p.push([c[i][0] + r * cos(t), c[i][1] + r * sin(t)]); } return smooth(p); };
  const tube = d => `<path class="a-o" d="${d}" stroke-width="${w}" stroke-linecap="butt"/><path class="a-o" d="${d}" stroke-width="${f(w - (S ? 5.6 : 3.4))}" stroke-linecap="butt" style="stroke:var(--art-gold,var(--gold,#fff))"/>`;
  let s = rays(100, 106, 80, 93, S ? 12 : 36, 0, 360 - 360 / (S ? 12 : 36), 86);
  for (let i = 0; i < 3; i++) s += tube(arc(i, 0, 360));
  // onde o anel i cruza o seguinte: no ponto de fora ele passa por cima
  for (let i = 0; i < 3; i++) { const n = c[(i + 1) % 3], mx = (c[i][0] + n[0]) / 2, my = (c[i][1] + n[1]) / 2, dx = n[0] - c[i][0], dy = n[1] - c[i][1], D = Math.hypot(dx, dy), h = Math.sqrt(r * r - D * D / 4);
    const X = [1, -1].map(q => [mx + q * h * dy / D, my - q * h * dx / D]).sort((a, b) => Math.hypot(b[0] - 100, b[1] - 106) - Math.hypot(a[0] - 100, a[1] - 106))[0], t = Math.atan2(X[1] - c[i][1], X[0] - c[i][0]) / R; s += tube(arc(i, t - 17, t + 17)); }
  return s;
};
// Sagrado Coração: o coração em chamas, coroado de espinhos, com a chaga e a cruz
A.coracao = o => {
  const S = o.small; let s = rays(100, 112, 72, 88, S ? 13 : 32, -215, 35, 78);
  s += flame(100, 74, 46) + flame(84, 78, 28, 0) + flame(116, 78, 28, 0) + F('M97 18H103V32H115V38H103V62H97V38H85V32H97Z');
  s += F('M100 174C70 152 46 130 46 102C46 82 60 70 76 70C88 70 96 77 100 87C104 77 112 70 124 70C140 70 154 82 154 102C154 130 130 152 100 174Z');
  const y = x => 112 + 7 * Math.sin((x - 48) * 6 * R), P = g => { const p = []; for (let i = 0; i <= 24; i++) { const x = 48 + 104 * i / 24; p.push([x, 113 + g * 5 * sin(i * 60) + 8 * sin(180 * i / 24)]); } return smooth(p); };
  s += L(P(1), `stroke-width="${S ? 4.4 : 2.8}"`) + L(P(-1), `stroke-width="${S ? 4.4 : 2.8}"`);
  for (let i = 1; i < (S ? 7 : 12); i++) { const x = 48 + 104 * i / (S ? 7 : 12), b = 113 + 8 * sin(180 * (x - 48) / 104), q = i % 2 ? -1 : 1; s += L(seg(x, b, x + 5 * q, b + 13 * q)); }
  s += L('M114 136L128 146', GS(S ? 5 : 3.4)) + O('M116 142C114 148 113 150 113 153A3.4 3.4 0 0 0 119.800 153C119.800 150 118 147 116 142Z');
  return s;
};
// Cristo Rei: a coroa sobre o orbe com a cruz
A.rei = o => {
  const S = o.small; let s = rays(100, 66, 52, 65, S ? 11 : 23, -190, 10, 58);
  s += F(circ(100, 142, 42)) + F('M58.600 135C82 145 118 145 141.400 135L141.400 147C118 157 82 157 58.600 147Z') + L('M95 101V139M105 101V139', 'stroke-opacity=".8"') + (S ? '' : [70, 85, 100, 115, 130].map(x => O(circ(x, 148.6 - Math.abs(x - 100) * .09, 2.4))).join(''));
  s += crown(100, 86, 84, 52) + O(pattee(100, 20, 11, .42)) + L(ell(100, 87, 41, 6), 'stroke-opacity=".6"');
  return s;
};
// Candelária: a vela acesa, luz para alumiar as nações, com as duas rolas da oferta
A.candelaria = o => {
  const S = o.small; let s = rays(100, 46, 32, 44, S ? 11 : 25, -210, 30, 38) + F('M91 164V68Q100 62 109 68V164Z') + L(seg(100, 66, 100, 58)) + flame(100, 60, 34) + L('M91 82Q95 92 97 82', 'stroke-opacity=".7"');
  s += F('M72 164H128Q124 176 110 178V184H90V178Q76 176 72 164Z') + F('M78 184H122V191H78Z');
  const dove = q => { const X = x => f(100 + q * (x - 100)); return F(`M${X(26)} 128C${X(22)} 116 ${X(34)} 108 ${X(43)} 115C${X(49)} 121 ${X(52)} 128 ${X(62)} 132C${X(70)} 136 ${X(76)} 142 ${X(86)} 156C${X(74)} 156 ${X(66)} 160 ${X(56)} 160C${X(38)} 160 ${X(28)} 146 ${X(26)} 128Z`) + F(`M${X(42)} 134C${X(54)} 130 ${X(68)} 138 ${X(78)} 152C${X(64)} 154 ${X(48)} 150 ${X(42)} 134Z`) + L(`M${X(26)} 124L${X(18)} 127L${X(26)} 130`) + O(circ(+X(33), 120, S ? 2.6 : 1.8)) + (S ? '' : L(`M${X(50)} 139C${X(58)} 141 ${X(66)} 146 ${X(71)} 151M${X(47)} 144C${X(54)} 148 ${X(60)} 151 ${X(65)} 152`, 'stroke-opacity=".6"')) + L(`M${X(48)} 160L${X(46)} 169M${X(56)} 160L${X(56)} 169`); };
  return s + dove(1) + dove(-1) + L('M24 170H72M128 170H176', 'stroke-opacity=".6"');
};
// Batismo do Senhor: a pomba sobre as águas
A.batismo = o => {
  const S = o.small, wave = (y, x0, n, w, a) => { let d = `M${x0} ${y}`; for (let i = 0; i < n; i++) d += `q${w / 4} -9 ${w / 2} 0t${w / 2} 0`; return L(d, a); };
  let s = rays(100, 60, 58, 74, S ? 11 : 27, 20, 160, 66);
  s += '<g transform="translate(28 -8) scale(.72)">' + A.pentecostes({ small: S, sem: 1 }) + '</g>';
  s += wave(142, 20, 4, 40, `stroke-width="${S ? 4 : 2.4}"`) + wave(156, 10, 5, 36) + wave(170, 20, 4, 40, `stroke-width="${S ? 4 : 2.4}"`) + (S ? '' : wave(184, 34, 3, 44, 'stroke-opacity=".6"'));
  return s;
};
// Transfiguração: a glória sobre o monte
A.transfiguracao = o => {
  const S = o.small; let s = rays(100, 74, 58, 72, S ? 13 : 33, -205, 25, 65);
  s += F('M100 20C130 44 130 100 100 128C70 100 70 44 100 20Z') + (S ? '' : L('M100 28C123 50 123 95 100 119C77 95 77 50 100 28Z', 'stroke-opacity=".6"')) + O(star(100, 74, [38, 16, 28, 16], 6, 8));
  s += F('M8 186C24 170 34 148 46 146C56 146 62 160 72 168L58 188H8Z') + F('M192 186C176 170 166 148 154 146C144 146 138 160 128 168L142 188H192Z') + F('M40 190C62 170 78 134 100 126C122 134 138 170 160 190Z');
  return s + (S ? '' : L('M100 134C96 148 86 162 78 176M108 146C112 158 118 168 126 178M46 154C44 164 38 172 32 180M154 154C156 164 162 172 168 180', 'stroke-opacity=".6"'));
};
// Santa Cruz: a cruz gemada, gloriosa
A.cruz = o => {
  const S = o.small; let s = rays(100, 82, 40, 74, S ? 12 : 36, 5, 355, 62);
  s += F(circ(100, 82, 46)) + L(circ(100, 82, 40), 'stroke-opacity=".5"') + F('M92 14H108V66H156V82H108V178H92V82H44V66H92Z') + L('M96 18V174M104 18V174', 'stroke-opacity=".35"');
  s += [[100, 26], [100, 46], [100, 104], [100, 126], [100, 148], [100, 168], [56, 74], [76, 74], [124, 74], [144, 74]].map(([x, y]) => O(circ(x, y, S ? 3.6 : 3))).join('') + O(star(100, 74, 11, 5, 4));
  return s + F('M68 178H132L140 190H60Z');
};
// Dedicação de uma igreja
A.igreja = o => {
  const S = o.small; let s = O(pattee(100, 18, 11, .36)) + F('M80 64L100 30L120 64Z') + F('M80 64H120V104H80Z') + F('M91 98V82A9 9 0 0 1 109 82V98Z');
  s += F('M24 128L100 96L176 128Z') + F('M32 128H168V184H32Z') + F(circ(100, 113, 7)) + F('M86 184V154A14 14 0 0 1 114 154V184Z') + L('M100 141V184', 'stroke-opacity=".7"');
  s += [46, 62, 124, 140].map(x => F(`M${x} 170V148A7 7 0 0 1 ${x + 14} 148V170Z`)).join('') + F('M20 184H180V192H20Z');
  return s + (S ? '' : L('M84 70H116M30 134H170', 'stroke-opacity=".6"')) + O(circ(96, 164, 1.8)) + O(circ(104, 164, 1.8));
};
// duas asas grandes, para os Anjos
function asas(x, y, S) { let s = ''; [-1, 1].forEach(q => { const D = a => q > 0 ? a : 180 - a, n = S ? 6 : 9;
  for (let i = 0; i < n; i++) { const u = i / (n - 1), px = x + q * (12 + 34 * (1 - u)), py = y - 26 * (1 - u) + 16 * u; s += leaf(px, py, D(-58 + 118 * u), 62 - 26 * u, S ? 15 : 11.5, { p: 1.7, bend: q * 20, norib: S }); }
  for (let i = 0; i < n - 2; i++) { const u = i / (n - 3), px = x + q * (10 + 28 * (1 - u)), py = y - 20 * (1 - u) + 12 * u; s += leaf(px, py, D(-50 + 104 * u), 32 - 9 * u, S ? 13 : 10, { p: 1.5, bend: q * 14, norib: 1 }); } }); return s; }
// São Miguel e os Arcanjos: a espada entre as asas
A.arcanjos = o => {
  const S = o.small; let s = rays(100, 34, 26, 38, S ? 9 : 19, -200, 20, 32) + asas(100, 90, S);
  s += F('M94 66H106V166L100 188L94 166Z') + L('M100 72V172', 'stroke-opacity=".6"') + F('M72 58Q100 66 128 58V66Q100 74 72 66Z') + F('M95.500 34H104.500V60H95.500Z') + (S ? '' : L('M96 41H104M96 47H104M96 53H104', 'stroke-opacity=".7"')) + O(circ(100, 28, 7)) + O(circ(72, 62, 3.4)) + O(circ(128, 62, 3.4));
  return s;
};
// Santos Anjos da Guarda: as asas, o nimbo e a estrela
A.anjos = o => { const S = o.small; return rays(100, 70, 34, 46, S ? 11 : 25, -200, 20, 40) + asas(100, 104, S) + F(circ(100, 70, 26)) + L(circ(100, 70, 21), 'stroke-opacity=".6"') + O(star(100, 70, [17, 11], 4, 8)) + F('M92 98Q100 94 108 98C112 124 116 148 122 172Q100 182 78 172C84 148 88 124 92 98Z') + (S ? '' : L('M96 104C95 126 93 148 90 172M104 104C105 126 107 148 110 172', 'stroke-opacity=".6"')); };
// São João Batista: a cruz de cana com a bandeirola, e a concha
A.batista = o => {
  const S = o.small; let s = rays(100, 44, 26, 40, S ? 9 : 19, -190, 10, 34);
  s += F('M96.500 18H103.500V188H96.500Z') + F('M76 40H124V47H76Z') + (S ? '' : L('M96.500 78H103.500M96.500 116H103.500M96.500 154H103.500'));
  s += F('M103 58C122 50 138 70 164 60C160 72 160 78 166 88C140 98 124 78 103 86Z') + F('M166 88C158 92 152 92 146 90L150 104L158 97L168 103Z') + L('M110 66C124 60 138 78 156 70M110 76C124 70 138 88 156 80', 'stroke-opacity=".6"');
  const sh = [100, 150]; s += F('M62 122C50 124 44 136 48 150C52 164 64 172 74 176L70 184H100L96 176C108 172 118 164 122 150C126 136 120 124 108 122C98 112 72 112 62 122Z') + [-52, -28, 0, 28, 52].map(a => L(`M85 176Q${f(85 + 24 * sin(a))} ${f(158 - 14 * cos(a))} ${f(85 + 44 * sin(a))} ${f(168 - 50 * cos(a))}`, 'stroke-opacity=".7"')).join('');
  return s + [[132, 142], [140, 156], [130, 168]].map(([x, y]) => O(`M${x} ${y - 7}C${x - 6} ${y + 2} ${x - 4} ${y + 7} ${x} ${y + 7}S${x + 6} ${y + 2} ${x} ${y - 7}Z`)).join('');
};
// São José: a vara florida e o esquadro
A.jose = o => {
  const S = o.small, w = `stroke-width="${S ? 6 : 4.4}"`; let s = F('M34 104H46V172H128V184H34Z') + (S ? '' : L('M46 116H40M46 128H38M46 140H40M46 152H38M60 172V178M74 172V180M88 172V178M102 172V180M116 172V178', 'stroke-opacity=".7"')) + L('M46 130L88 172', 'stroke-opacity=".6"');
  s += L('M104 194C103 156 104 116 108 78', w) + leaf(104, 150, -28, 40, 12, { bend: -30 }) + leaf(104, 136, -150, 38, 12, { bend: 30 }) + L('M106 112C118 104 128 96 136 84M106 100C96 92 88 84 82 70', `stroke-width="${S ? 4 : 2.6}"`);
  return s + lily(82, 72, -116, .84, S) + lily(136, 86, -52, .84, S) + lily(108, 78, -88, 1.06, S);
};
// Todos os Santos: os nimbos da multidão, sob a coroa
A.todosantos = o => {
  const S = o.small, n = (x, y, r) => F(circ(x, y, r)) + (S ? '' : L(circ(x, y, r * .82), 'stroke-opacity=".6"')) + O(pattee(x, y, r * .5, .36)); let s = rays(100, 62, 48, 60, S ? 11 : 25, -190, 10, 54);
  s += [[44, 116], [156, 116], [100, 106]].map(([x, y]) => n(x, y, 23)).join('') + [[72, 136], [128, 136]].map(([x, y]) => n(x, y, 24)).join('') + [[42, 164], [158, 164], [100, 166]].map(([x, y]) => n(x, y, 24)).join('');
  return s + crown(100, 66, 72, 46);
};
// a chave de São Pedro, e a espada de São Paulo
function chave(q, S) { const w = S ? 9 : 7; return `<g transform="rotate(${q * 34} 100 104)">` + F(`M${100 - w / 2} 60H${100 + w / 2}V178H${100 - w / 2}Z`) + (q > 0 ? F('M104 146H128V152H118V160H128V176H104V168H112V156H104Z') : F('M96 146H72V152H82V160H72V176H96V168H88V156H96Z')) + F(circ(100, 40, 21)) + B(circ(100, 40, 11)) + O(circ(100, 14, 4)) + O(circ(74, 40, 4)) + O(circ(126, 40, 4)) + F('M92 62H108V70H92Z') + '</g>'; }
const espada = S => '<g transform="rotate(34 100 104)">' + F('M94 62H106V174L100 194L94 174Z') + L('M100 68V178', 'stroke-opacity=".6"') + F('M74 54H126V62H74Z') + F('M95.500 26H104.500V54H95.500Z') + O(circ(100, 20, 6.4)) + '</g>';
A.catedra = o => chave(1, o.small) + chave(-1, o.small) + O(pattee(100, 176, 9, .36));
A.pedropaulo = o => espada(o.small) + chave(-1, o.small);
A.paulo = o => { const S = o.small; return rays(100, 42, 28, 40, S ? 11 : 25, -200, 20, 34) + F('M34 124C54 112 80 114 100 126C120 114 146 112 166 124V176C146 166 120 168 100 180C80 168 54 166 34 176Z') + L('M100 126V180M44 134C60 128 78 130 92 138M44 148C60 142 78 144 92 152M156 134C140 128 122 130 108 138M156 148C140 142 122 144 108 152', 'stroke-opacity=".6"') + F('M94 48H106V142L100 160L94 142Z') + F('M76 40H124V48H76Z') + F('M95.500 16H104.500V40H95.500Z') + O(circ(100, 12, 6)); };
// Ramos: as palmas diante da cruz
A.ramos = o => { const S = o.small, m = S ? 11 : 19; return F('M95 30H105V188H95Z') + F('M66 62H134V72H66Z') + palm(128, 194, -108, 160, -34, m, S) + palm(72, 194, -72, 160, 34, m, S) + O(circ(100, 67, 5)); };
// o Preciosíssimo Sangue fica com o cálice (eucaristia)

// a festa e o seu desenho, pelo título inglês do calendário, com maiúsculas ou sem elas; a primeira linha que serve decide
const FESTA = [
  [/holy trinity|trinity sunday/, 'trindade'], [/sacred heart/, 'coracao'], [/king of the universe|christ the king/, 'rei'], [/presentation of the lord|candlemas/, 'candelaria'], [/baptism of the lord/, 'batismo'], [/transfiguration/, 'transfiguracao'],
  [/palm sunday/, 'ramos'], [/corpus christi|body and blood|precious blood/, 'eucaristia'], [/exaltation of the holy cross|holy cross day/, 'cruz'], [/dedication of/, 'igreja'], [/chair of st\.? peter/, 'catedra'], [/peter (&|and) paul/, 'pedropaulo'], [/conversion of st\.? paul|st\.? paul the apostle/, 'paulo'],
  [/^st\.? joseph(,? (spouse|husband|the worker)|$)/, 'jose'], [/parents of st\.? john/, 'santos'], [/john the baptist/, 'batista'], [/^all saints/, 'todosantos'], [/michael, gabriel/, 'arcanjos'], [/guardian angels/, 'anjos'], [/holy name of jesus/, 'natal'], [/joachim (&|and) anne/, 'santos'], [/passion of st/, 'martires'],
  [/faithful departed|all souls/, 'defuntos'], [/stephen, the first martyr|holy innocents/, 'martires'],
  [/apostle|evangelist/, 'apostolos']
];
const festa = t => { const s = String(t || '').toLowerCase().trim(); if (!s) return null; const x = FESTA.find(([re]) => re.test(s)); return x ? x[1] : null; };

// ---- ramo de acanto para a margem: haste ondulada, volutas alternadas, folhas de bordo recortado
function acanto(h, o) {
  const W = 64, T = 92, n = Math.max(1, Math.round(h / T)), H = n * T; let st = 'M32 0', s = '', g = '';
  for (let i = 0; i < n * 2; i++) { const y = i * T / 2, q = i % 2 ? -1 : 1; st += `C${32 + q * 22} ${y + 13} ${32 + q * 22} ${y + 33} 32 ${y + 46}`; }
  for (let i = 0; i < n * 2; i++) { const y = i * T / 2, q = i % 2 ? -1 : 1, X = x => 32 + q * x, D = a => q > 0 ? a : 180 - a; // a voluta enche o lado côncavo
    const fl = (x, yy, a, l, w, b, c) => { const z = blade(x, yy, a, l, w, { bend: q * b, lobes: 4, p: .8 }); g += `<path d="${z.d}" stroke="none" style="${BG}"/><path class="a-o" d="${z.d}" stroke="none" style="fill:var(--art-${c},currentColor);fill-opacity:var(--art-leaf-o,.55)"/>` + L(z.d) + L(z.rib, 'stroke-opacity=".6"'); };
    // a voluta sai da haste para o lado côncavo e termina em botão de ouro
    const vx = X(-1), sp = spiral(vx, y + 1.5, D(148), 11, 1.45, -q); s += L(sp.d) + O(circ(sp.end[0], sp.end[1], 3));
    fl(X(11.5), y + 11, D(-24), 23, 13, 48, 'abc'[i * 2 % 3]);
    fl(X(16.4), y + 24, D(18), 17, 11, 40, 'abc'[(i * 2 + 1) % 3]);
    g += L(`M${X(10)} ${y + 37}Q${X(20)} ${y + 40} ${X(25)} ${y + 47}`, 'stroke-opacity=".8"') + O(circ(X(26), y + 49, 1.9)); }
  return { W, H, s: L(st, 'stroke-width="1.8"') + s + g };
}

// ---- invólucro
function wrap(vb, body, o, w, cls) { let n = (body.match(/class="a-l"/g) || []).length, i = 0; body = body.replace(/class="a-l"/g, () => `class="a-l" style="--i:${Math.round(i++ / n * 100) / 100}"`).replace(/(class="a-l" style=")([^"]*)"([^>]*?) style="([^"]*)"/g, '$1$2;$4"$3');
  const t = o && o.title; return `<svg class="dwart ${cls || ''}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" focusable="false" ${t ? `role="img" aria-label="${String(t).replace(/[<>&"]/g, '')}"` : 'aria-hidden="true"'}>${body}</svg>`; }
const ALIAS = { septuagesima: 'quaresma', cinzas: 'quaresma', tempocomum: 'comum', confessores: 'santos', doutores: 'santos', virgens: 'maria', senhora: 'maria', espirito: 'pentecostes', corpuschristi: 'eucaristia' };
function season(k, o) { o = o || {}; const g = A[k] || A[ALIAS[k]] || A.comum; return wrap('0 0 200 200', g(o), o, o.small ? 3.2 : 1.7, 'dwart-s'); }

// ---- as Horas: o arco do dia, com o sol no seu lugar
const HX = { mattins: 168, terce: 128, sext: 90, none: 52, evensong: 12, compline: null };
function hour(k, o) { const t = HX[k]; let s = 'M4 34H44'; let b = '';
  if (t == null) { b = L(s) + L('M8 34A16 16 0 0 1 40 34', 'stroke-opacity=".35" ') + `<path class="a-o" d="M29.5 22.5A9 9 0 1 1 20 9.5A7.4 7.4 0 0 0 29.5 22.5Z" stroke="none" style="${GOLD}"/>` + O(star(34, 11, 4, 1.3, 4)); }
  else { const low = t > 160 || t < 20, x = 24 + (low ? 11 : 17) * cos(t), y = 34 - 19 * sin(t); b = (low ? '' : L('M7 34A17 19 0 0 1 41 34', 'stroke-opacity=".35"')) + (low ? `<path class="a-o" d="M${f(x - 6)} 34A6 6 0 0 1 ${f(x + 6)} 34Z" stroke="none" style="${GOLD}"/>` + rays(x, 34, 8.5, 11.5, 5, -160, -20) + (t < 20 ? O(star(15, 14, 4, 1.3, 4)) : '') : O(circ(x, y, 5)) + rays(x, y, 7.6, 10, 8, 0, 315)) + L(s); }
  return wrap('0 0 48 40', b, o, 1.6, 'dwart-h'); }
// ---- anel das Horas: seis arcos; feitas = lista de índices 0–5, agora = índice
function ring(done, now, o) { done = done || []; let b = ''; const gap = 9; for (let i = 0; i < 6; i++) { const a = -90 + i * 60 + gap / 2, e = a + 60 - gap, d = `M${f(32 + 26 * cos(a))} ${f(32 + 26 * sin(a))}A26 26 0 0 1 ${f(32 + 26 * cos(e))} ${f(32 + 26 * sin(e))}`; b += `<path d="${d}" stroke-opacity=".28"/>` + (done.includes(i) ? `<path class="a-l r-done" pathLength="1" d="${d}" style="stroke:var(--art-gold,var(--gold,currentColor))" stroke-width="4.5"/>` : '') + (i === now ? O(circ(32 + 26 * cos((a + e) / 2), 32 + 26 * sin((a + e) / 2), 4), '') : ''); } return wrap('0 0 64 64', b, o, 2.5, 'dwart-r'); }
// ---- inicial filigranada (com '' vem só a moldura, e a letra fica em HTML por cima): a letra fica parada, só a filigrana se desenha
function initial(ch, o) { let b = '', g = '';
  const cor = (x, y, a, q) => { const s1 = spiral(x, y, a, 7.5, 1.35, q); return L(s1.d, 'stroke-opacity=".8"') + O(circ(s1.end[0], s1.end[1], 1.5)); };
  b += L('M4 4H76V76H4Z', 'stroke-width="1.6"') + L('M8 8H72V72H8Z', 'stroke-opacity=".5"');
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([p, q]) => { const X = x => 40 + p * x, Y = y => 40 + q * y, M = (x, y, a, d) => { const s1 = spiral(0, 0, a, 7, 1.3, d); return L(smooth(s1.o.map(([u, v]) => [X(x + u), Y(y + v)])), 'stroke-opacity=".75"') + O(circ(X(x + s1.end[0]), Y(y + s1.end[1]), 1.4)); }; b += M(30.5, 6, 90, 1) + M(6, 30.5, 0, -1); });
  if (ch) g = `<text x="40" y="42" text-anchor="middle" dominant-baseline="central" stroke="none" fill="currentColor" style="font-family:var(--init,serif);font-weight:700;font-size:44px;paint-order:stroke;stroke:var(--art-bg,var(--card));stroke-width:5px">${String(ch).slice(0, 2).replace(/[<>&]/g, '')}</text>`;
  return wrap('0 0 80 80', b + g, o, 1, 'dwart-i'); }
// vela só, para as Completas (campo 56 × 112): o estado aceso é o de repouso
function vela(o) { return wrap('0 0 56 112', F('M23 86V42Q28 39 33 42V86Z') + L(seg(28, 40, 28, 35)) + flame(28, 37, 24) + F('M14 86H42Q40 94 31 95V100Q32 105 44 107V110H12V107Q24 105 25 100V95Q16 94 14 86Z'), o, 1.6, 'dwart-v'); }
function margin(o) { o = o || {}; const a = acanto(o.h || 368, o); return wrap(`-9 -2 ${a.W + 18} ${a.H + 4}`, a.s, o, 1.1, 'dwart-m'); }

// ---- ícones: grade de 24, traço de 1,5, uma cor
const I = {
  missa: 'M7 4h10c0 5-2 7.6-5 8.4C9 11.6 7 9 7 4zM12 12.4V18M8 20.2c.6-1.5 2-2.2 4-2.2s3.4.7 4 2.2zM10.6 14.8h2.8',
  martirologio: 'M6 21C7 13 11 7 18.5 3.5M8 15.6C5.4 14.8 4.4 12.8 4.4 10.4 7 11.2 8.6 12.6 9 14M10 12.2C7.8 11 7.2 9 7.8 6.6 10 7.8 11.2 9.4 11.4 11M13 8.6C11.6 7.2 11.4 5.4 12.4 3.4 14 4.8 14.8 6 14.6 7.4M7.8 16c2.8.8 5 .2 6.6-1.8-2.4-1-4.6-.8-6 .4M10.4 11.8c2.6.6 4.8-.2 6.2-2.2-2.2-.8-4.2-.6-5.4.6',
  meditacao: 'M12 3.2c2 2.6 3.2 4 3.2 6a3.2 3.2 0 0 1-6.4 0c0-2 1.2-3.4 3.2-6zM12 12.4v1.8M9.4 14.2h5.2v4.6H9.4zM6.4 20.8h11.2',
  novena: 'M5.5 5.5h.01M12 5.5h.01M18.5 5.5h.01M5.5 12h.01M12 12h.01M18.5 12h.01M5.5 18.5h.01M12 18.5h.01M18.5 18.5h.01',
  rosario: 'M12 17v5.4M10.1 19h3.8',
  biblia: 'M5 5.6A2.4 2.4 0 0 1 7.4 3.2H19v14.6H7.4A2.4 2.4 0 0 0 5 20.2zM5 20.2A1.4 1.4 0 0 0 6.4 21H19v-3.2M12 6.4v7M9.6 8.8h4.8',
  salterio: 'M6 20.8C4.4 14 5 8 8 3.4c1.4 2 3.4 2.6 5.8 2.2 2.2-.4 4 .6 4.6 2.6M18.4 8.2C18 13 14 18 6 20.8M9 6.8v12.4M12 7.4v10M15 6.8v7.6',
  hinos: 'M3 6h18M3 11h18M3 16h18',
  ladainha: 'M5 5h2M10 5h9M5 9.7h2M10 9.7h9M5 14.4h2M10 14.4h9M5 19h2M10 19h6',
  angelus: 'M6 17V11.4a6 6 0 0 1 12 0V17l1.6 2.2H4.4zM10.4 21.4h3.2M12 5.4V2.6M10.8 3.8h2.4',
  lirio: 'M12 21v-8M12 13c-2.4-2.4-2.6-6 0-9.6 2.6 3.6 2.4 7.2 0 9.6zM12 13c-4.2.4-7-2-7.4-6.4 2.8.2 4.6 1.2 5.8 3M12 13c4.2.4 7-2 7.4-6.4-2.8.2-4.6 1.2-5.8 3M12 19c-1.8-.2-3-1-3.8-2.6M12 19c1.8-.2 3-1 3.8-2.6',
  defuntos: 'M12 3v18M7.4 8.2h9.2M8 21h8',
  livro: 'M12 6.4C9.6 4.6 6.4 4.2 3.2 4.8v13.4c3.2-.6 6.4-.2 8.8 1.6 2.4-1.8 5.6-2.2 8.8-1.6V4.8c-3.2-.6-6.4-.2-8.8 1.6zM12 6.4v13.4',
  latim: 'M5 4.6h14v14.8H5zM8.6 8.2v7.6h3.6M14.6 8.2h2M14.6 15.8h2M15.6 8.2v7.6',
  regras: 'M7 3.2h12v14.4a3 3 0 0 1-3 3H6.6a2.4 2.4 0 0 0 2.4-2.4V3.2M7 3.2a2.4 2.4 0 0 0-2.4 2.4V8H9M12 8h4M12 11.6h4M12 15.2h4',
  comecar: 'M12 3l1.9 7.1L21 12l-7.1 1.9L12 21l-1.9-7.1L3 12l7.1-1.9z',
  santo: 'M12 12.2a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 15.4a6.4 6.4 0 1 0-4.6-1.9M5 21c.8-3.2 3.4-5 7-5s6.2 1.8 7 5',
  sol: 'M7 16a5 5 0 0 1 10 0M3 19.5h18M12 5.2v2.6M5 8.6l1.8 1.8M19 8.6l-1.8 1.8M2.8 15h1.8M19.4 15h1.8',
  lua: 'M19.5 14.4A8 8 0 1 1 10.2 4.2a6.4 6.4 0 0 0 9.3 10.2zM17.5 4v4M15.5 6h4',
  paixao: 'M12 2.8v18.4M5.8 8.6h12.4M8.6 8.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0',
  cristo: 'M12 3v18M12 3.4h2.6a2.7 2.7 0 0 1 0 5.4H12M6.4 9.4l11.2 9.2M17.6 9.4L6.4 18.6',
  oriente: 'M12 2.8v18.4M9.4 5.8h5.2M6.4 9.4h11.2M9 15l6 2.6',
  copta: 'M12 4v16M4 12h16M9 4h6M9 20h6M4 9v6M20 9v6M8.2 8.2l1.4 1.4M15.8 8.2l-1.4 1.4M8.2 15.8l1.4-1.4M15.8 15.8l-1.4-1.4',   // the arms equal and closed, as the Copts draw it
  trindade: 'M12 3.4l8.6 15.4H3.4zM12 10.4a2.9 2.9 0 1 0 0 5.8 2.9 2.9 0 0 0 0-5.8z',
  chama: 'M12 2.8c3.6 4 6 6.6 6 10.8a6 6 0 0 1-12 0C6 9.4 8.4 6.8 12 2.8zM12 19.6a2.6 2.6 0 0 1-2.6-2.6c0-1.6 1.2-2.6 2.6-4.2 1.4 1.6 2.6 2.6 2.6 4.2a2.6 2.6 0 0 1-2.6 2.6z',
  casa: 'M3.6 11.6L12 5l8.4 6.6M6 10v10h12V10M10 20v-5.4a2 2 0 0 1 4 0V20M12 5V2.2M10.8 3.3h2.4',
  oratorio: 'M5.6 21V10.4a6.4 6.4 0 0 1 12.8 0V21M3.6 21h16.8M12 8.4v8.2M9.4 11h5.2',
  esquadro: 'M5 4v16h15zM8.6 12.4v4h4.2z',
  anjo: 'M12 8.4a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM12 11c-1.8 0-2.9 1.4-3.1 3.4L8 21h8l-.9-6.6C14.9 12.4 13.8 11 12 11zM8.8 13C6.2 12.8 3.8 10.6 3 6.4c3 .2 5.6 1.8 6.8 4.8M15.2 13c2.6-.2 5-2.4 5.8-6.6-3 .2-5.6 1.8-6.8 4.8',
  chave: 'M12 13.4v7.8M12 17.4h3M12 20.4h2.2M12 13.4a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM12 6.2V3.4M8.4 9.8H5.6M18.4 9.8h-2.8',
  oleo: 'M9.4 3h5.2M10.4 3v4.6C8 8.8 6.6 11.2 6.6 14a5.4 5.4 0 0 0 10.8 0c0-2.8-1.4-5.2-3.8-6.4V3M12 11v5.4M9.8 13h4.4',
  calendario: 'M4 5.6h16V20H4zM4 10h16M8.4 3.4v4M15.6 3.4v4M12 12.2v5M9.9 14.2h4.2'
};
const icon = (k, s) => `<svg class="dwicon" width="${s || 24}" height="${s || 24}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === 'novena' ? 3 : 1.5}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${I[k] || I.livro}"/>${IX[k] || ''}</svg>`;
const IX = { rosario: '<circle cx="12" cy="9" r="6.4" stroke-width="2.7" stroke-dasharray=".01 4.02"/>', hinos: '<path stroke="none" fill="currentColor" d="M4.6 12.2l3.6-1.6v3.4l-3.6 1.6zM10.2 9.7l3.6-1.6v3.4l-3.6 1.6zM15.8 4.8l3.6-1.6v3.4l-3.6 1.6z"/><path d="M19.4 6v10.5"/>' };

G.DWArt = { season, festa, hour, ring, initial, margin, vela, icon, keys: Object.keys(A), alias: ALIAS, icons: Object.keys(I) };
})(typeof window !== 'undefined' ? window : globalThis);
