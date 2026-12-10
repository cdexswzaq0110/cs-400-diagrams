// 圖解繪製引擎：把精簡的圖解規格（JSON）轉成 SVG 字串
(() => {
const B = window.BOOK = window.BOOK || { vols: [], refs: {} };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = n => Math.round(n * 10) / 10;
const cw = (ch, fs) => {
  const c = ch.codePointAt(0);
  if (c > 0x2e80) return fs;
  if (c === 32) return fs * .3;
  if (/[A-Z0-9MW@%#&]/.test(ch)) return fs * .64;
  if (/[il.,:;'|!()\[\]]/.test(ch)) return fs * .32;
  return fs * .54;
};
const tw = (s, fs = 13) => { let w = 0; for (const ch of String(s)) w += cw(ch, fs); return w; };
function wrap(s, max, fs = 13) {
  const out = [];
  for (const para of String(s).split('\n')) {
    const toks = para.match(/[⺀-￿]|[^\s⺀-￿]+|\s+/g) || [''];
    let line = '', w = 0;
    for (const t of toks) {
      const tW = tw(t, fs), sp = /^\s+$/.test(t);
      if (w + tW > max && line.trim()) {
        if (/^[，。、；：！？）」』,.;:!?)]$/.test(t)) { line += t; out.push(line.trim()); line = ''; w = 0; continue; }
        out.push(line.trim()); line = sp ? '' : t; w = sp ? 0 : tW;
      } else { line += t; w += tW; }
    }
    out.push(line.trim());
  }
  return out;
}
const T = (x, y, s, o = {}) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${o.a || 'middle'}"${o.c ? ` class="${o.c}"` : ''}${o.fs ? ` style="font-size:${o.fs}px"` : ''}>${esc(s)}</text>`;
const RC = (x, y, w, h, c, rx = 8) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" class="${c}"/>`;
const A = (x1, y1, x2, y2, c = 'ln') => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${c}" marker-end="url(#ar)"/>`;
const L = (x1, y1, x2, y2, c = 'ln') => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${c}"/>`;
function lab(label, w) {
  const [m, s] = String(label).split('|');
  const ml = wrap(m, w - 14, 13.5), sl = s ? wrap(s, w - 12, 11.5) : [];
  return { ml, sl, h: ml.length * 17 + sl.length * 15 };
}
function labText(cx, cy, Lb, cls = 'b') {
  let y = cy - Lb.h / 2 + 12.5, o = '';
  for (const l of Lb.ml) { o += T(cx, y, l, { c: cls }); y += 17; }
  for (const l of Lb.sl) { o += T(cx, y - 1, l, { c: cls === 'thx' ? 'thx sm' : 'mu', fs: 11.5 }); y += 15; }
  return o;
}
const isH = (s, i) => s.h && s.h.includes(i);
function box(x, y, w, h, label, hl, rx = 8) { return RC(x, y, w, h, hl ? 'bx hl' : 'bx', rx) + labText(x + w / 2, y + h / 2, lab(label, w)); }
function edge(cx, cy, hw, hh, tx, ty, pad = 3) {
  const dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const s = Math.min(dx ? (hw + pad) / Math.abs(dx) : Infinity, dy ? (hh + pad) / Math.abs(dy) : Infinity);
  return [cx + dx * s, cy + dy * s];
}
const G = (k, s) => s ? `<g data-s="${k}">${s}</g>` : '';
const M = t => String(t).split('|')[0].replace(/^\*/, '');
const R = {};

R.flow = s => {
  const n = s.n, N = n.length;
  const k = Math.min(N, s.r || (N <= 5 ? N : Math.ceil(N / Math.ceil(N / 4))));
  const eW = s.e ? Math.max(0, ...s.e.map(t => tw(t || '', 11.5))) + 12 : 0;
  const gap = Math.max(34, Math.min(eW, 96)), W = 640, P = 12;
  const bw = (W - 2 * P - (k - 1) * gap) / k;
  const bh = Math.max(46, ...n.map(t => lab(t, bw).h + 18));
  const rows = Math.ceil(N / k), rg = s.e ? 52 : 40, top = 8;
  let o = ''; const pos = [], gs = n.map(() => ''), cap = n.map(M);
  n.forEach((t, i) => { const rr = Math.floor(i / k), c = i % k, x = P + c * (bw + gap), y = top + rr * (bh + rg); pos.push([x, y]); gs[i] += box(x, y, bw, bh, t, isH(s, i)); });
  for (let i = 0; i < N - 1; i++) {
    const [x1, y1] = pos[i], [x2, y2] = pos[i + 1], lb = s.e && s.e[i];
    if (y1 === y2) {
      gs[i + 1] += A(x1 + bw + 2, y1 + bh / 2, x2 - 3, y2 + bh / 2);
      if (lb) { const ls = wrap(lb, gap + 10, 11.5); ls.forEach((l, j) => gs[i + 1] += T((x1 + bw + x2) / 2, y1 + bh / 2 - 8 - (ls.length - 1 - j) * 13, l, { c: 'el', fs: 11.5 })); }
    } else {
      const my = y1 + bh + rg / 2;
      gs[i + 1] += `<path class="ln" d="M${r1(x1 + bw / 2)} ${r1(y1 + bh + 2)} V${r1(my)} H${r1(x2 + bw / 2)} V${r1(y2 - 3)}" marker-end="url(#ar)"/>`;
      if (lb) gs[i + 1] += T((x1 + x2) / 2 + bw / 2, my - 6, lb, { c: 'el', fs: 11.5 });
    }
  }
  o = gs.map((g, i) => G(i, g)).join('');
  let H = top + rows * bh + (rows - 1) * rg + 10;
  if (s.cyc) {
    const [x1, y1] = pos[N - 1], [x2, y2] = pos[0], yb = H + 18;
    let c = `<path class="ln dash" d="M${r1(x1 + bw / 2)} ${r1(y1 + bh + 2)} V${yb} H${r1(x2 + bw / 2)} V${r1(y2 + bh + 4)}" marker-end="url(#ar)"/>`;
    if (typeof s.cyc === 'string') c += T((x1 + x2 + bw) / 2, yb - 6, s.cyc, { c: 'el', fs: 11.5 });
    o += G(N, c); cap.push(typeof s.cyc === 'string' ? s.cyc : '回到「' + M(n[0]) + '」，重複整個流程');
    H = yb + 10;
  }
  return { w: W, h: H, b: o, cap };
};

R.stack = s => {
  const W = 640, P = 12, side = s.s ? (s.sw || 200) : 0, lw = W - 2 * P - (side ? side + 14 : 0);
  let y = 8, o = '';
  s.n.forEach((t, i) => {
    const _a = o.length, Lb = lab(t, lw), h = Math.max(s.hh || 38, Lb.h + 16);
    o += RC(P, y, lw, h, isH(s, i) ? 'bx hl' : 'bx', 6) + labText(P + lw / 2, y + h / 2, Lb);
    if (side && s.s[i]) {
      const sl = wrap(s.s[i], side - 6, 12); let ty = y + h / 2 - (sl.length - 1) * 7.5 + 4;
      o += L(P + lw + 3, y + h / 2, P + lw + 12, y + h / 2, 'ln dash');
      sl.forEach(l => { o += T(P + lw + 16, ty, l, { a: 'start', c: 'mu', fs: 12 }); ty += 15; });
    }
    o = o.slice(0, _a) + G(i, o.slice(_a));
    y += h + (s.g ?? 6);
  });
  return { w: W, h: y + 4, b: o, cap: s.n.map(M) };
};

R.table = s => {
  const fs = 13, rows = [s.h, ...s.r], nc = s.h.length, cwd = Array(nc).fill(0), P = 8;
  rows.forEach(r => r.forEach((c, j) => { for (const l of String(c).split('\n')) cwd[j] = Math.max(cwd[j], tw(l, fs) + 22); }));
  let W = cwd.reduce((a, b) => a + b, 0);
  if (W < 624) { const k = 624 / W; cwd.forEach((c, j) => cwd[j] = c * k); W = 624; }
  let y = 6, o = '';
  rows.forEach((r, i) => {
    const lines = Math.max(...r.map(c => String(c).split('\n').length)), h = lines * 17 + 13; let x = P;
    if (i === 0) o += RC(P, y, W, h, 'th', 4);
    else if (s.hl && s.hl.includes(i - 1)) o += RC(P, y, W, h, 'hlr', 0);
    r.forEach((c, j) => {
      const ls = String(c).split('\n'); let ty = y + h / 2 - (ls.length - 1) * 8.5 + 4.5;
      ls.forEach(l => { o += T(x + cwd[j] / 2, ty, l, { c: i === 0 ? 'thx' : (j === 0 ? 'b' : '') }); ty += 17; });
      x += cwd[j];
    });
    y += h; if (i) o += L(P, y, P + W, y, 'rule');
  });
  return { w: W + 2 * P, h: y + 6, b: o };
};

R.tree = s => {
  let leaves = 0, maxd = 0; const nodes = [], edges = [];
  const circ = s.c;
  function lay(nd, d, el) {
    if (nd === null) { leaves++; return null; }
    const [label, kids, elab] = Array.isArray(nd) ? nd : [nd, []];
    maxd = Math.max(maxd, d);
    const ch = (kids || []).map(k => lay(k, d + 1));
    const real = ch.filter(Boolean);
    let x;
    if (!(kids || []).length) x = leaves++;
    else { const firstX = ch.find(Boolean), lastX = [...ch].reverse().find(Boolean); x = real.length ? (firstX.x + lastX.x) / 2 : leaves++; if ((kids || []).length === 2 && real.length === 1 && circ) { x = ch[0] ? ch[0].x + .5 : ch[1].x - .5; } }
    const hl = String(label).startsWith('*');
    const me = { label: hl ? String(label).slice(1) : String(label), x, d, hl, el: elab };
    nodes.push(me); real.forEach(c => edges.push([me, c]));
    return me;
  }
  lay(s.n, 0);
  const mw = Math.max(...nodes.map(n => tw(n.label, 13))) + 20;
  const nodeW = circ ? 36 : Math.min(150, mw), unit = Math.max(nodeW + (circ ? 14 : 12), circ ? 46 : 60);
  const W = Math.max(640, leaves * unit + 24), off = (W - leaves * unit) / 2;
  const lh = s.lh || 70, nh = 34;
  const X = n => off + unit / 2 + n.x * unit, Y = n => 10 + n.d * lh;
  let o = ''; const gs = Array(maxd + 1).fill('');
  edges.forEach(([a, b]) => {
    gs[b.d] += L(X(a), Y(a) + nh, X(b), Y(b), b.hl && a.hl ? 'ln ac' : 'ln');
    if (b.el) gs[b.d] += T((X(a) + X(b)) / 2 + (X(b) < X(a) ? -8 : 8), (Y(a) + nh + Y(b)) / 2 + 4, b.el, { c: 'el', fs: 11.5, a: X(b) < X(a) ? 'end' : 'start' });
  });
  nodes.forEach(n => {
    if (circ) gs[n.d] += `<circle cx="${r1(X(n))}" cy="${r1(Y(n) + nh / 2)}" r="17" class="${n.hl ? 'bx hl' : 'bx'}"/>` + T(X(n), Y(n) + nh / 2 + 4.5, n.label, { c: 'b' });
    else { const w = Math.min(150, Math.max(46, tw(n.label, 13) + 20)), Lb = lab(n.label, w); gs[n.d] += RC(X(n) - w / 2, Y(n), w, nh + (Lb.h > 20 ? Lb.h - 17 : 0), n.hl ? 'bx hl' : 'bx', 7) + labText(X(n), Y(n) + (nh + (Lb.h > 20 ? Lb.h - 17 : 0)) / 2, Lb); }
  });
  o = gs.map((g, i) => G(i, g)).join('');
  const cap = gs.map((_, d) => '第 ' + (d + 1) + ' 層：' + nodes.filter(n => n.d === d).sort((p, q) => p.x - q.x).map(n => n.label).join('、'));
  return { w: W, h: 10 + maxd * lh + nh + 26, b: o, cap };
};

R.cols = s => {
  const W = 640, P = 12, k = s.c.length, g = s.vs && k === 2 ? 48 : 14, cw2 = (W - 2 * P - (k - 1) * g) / k;
  let o = '', maxH = 0;
  s.c.forEach((col, i) => {
    const _a = o.length, x = P + i * (cw2 + g), [hd, ...items] = col, HL = lab(hd, cw2), hh = Math.max(40, HL.h + 16);
    o += RC(x, 8, cw2, hh, isH(s, i) ? 'hd hl2' : 'hd', 8) + labText(x + cw2 / 2, 8 + hh / 2, HL, 'thx');
    let y = 8 + hh + 8;
    items.forEach(it => {
      const lines = wrap(it, cw2 - 24, 12.5), h = lines.length * 16 + 12;
      o += RC(x, y, cw2, h, 'bx2', 6);
      lines.forEach((l, j) => o += T(x + 12, y + 18 + j * 16, l, { a: 'start', fs: 12.5 }));
      y += h + 6;
    });
    maxH = Math.max(maxH, y); o = o.slice(0, _a) + G(i, o.slice(_a));
  });
  if (s.vs && k === 2) o += T(W / 2, 8 + (maxH - 8) / 2 + 6, 'VS', { c: 'vs' });
  return { w: W, h: maxH + 4, b: o, cap: s.c.map(c => M(c[0])) };
};

R.grid = s => {
  const W = 640, P = 12, n = s.n.length, k = s.k || Math.min(n, n === 4 ? 2 : n <= 3 ? n : n % 3 === 0 ? 3 : n % 4 === 0 ? 4 : 3), g = 12;
  const bw = (W - 2 * P - (k - 1) * g) / k, rows = Math.ceil(n / k);
  const bh = Math.max(s.bh || 56, ...s.n.map(t => lab(t, bw).h + 22));
  let o = '';
  s.n.forEach((t, i) => { const x = P + (i % k) * (bw + g), y = 8 + Math.floor(i / k) * (bh + g); o += G(i, box(x, y, bw, bh, t, isH(s, i), 10)); });
  return { w: W, h: 8 + rows * bh + (rows - 1) * g + 10, b: o, cap: s.n.map(M) };
};

R.nest = s => {
  const W = 640, n = s.n.length, step = 52, H = 8 + n * step + 50 + n * 12;
  let o = '';
  s.n.forEach((t, i) => {
    const x = 12 + i * 52, y = 6 + i * step, w = W - 24 - i * 104, h = H - 12 - i * (step + 12);
    const [m, sub] = String(t).split('|');
    o += G(i, RC(x, y, w, h, i === n - 1 ? 'nb last' : 'nb', 18) + T(W / 2, y + 24, m, { c: 'b' }) + (sub ? T(W / 2, y + 41, sub, { c: 'mu', fs: 11.5 }) : ''));
  });
  return { w: W, h: H, b: o, cap: s.n.map(M) };
};

R.cycle = s => {
  const W = 640, n = s.n.length, rx = s.rx || 215, ry = s.ry || (n > 4 ? 112 : 92), cx = 320, cy = ry + 34;
  const bw = Math.min(156, Math.max(100, ...s.n.map(t => tw(String(t).split('|')[0], 13.5) + 24)));
  const Ls = s.n.map(t => lab(t, bw)), bh = Math.max(40, ...Ls.map(l => l.h + 14));
  const P = s.n.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  let o = ''; const gs = Array(n + 1).fill(''), eg = Array(n + 1).fill('');
  if (s.c) gs[0] += T(cx, cy + 5, s.c, { c: 'ct' });
  P.forEach((p, i) => {
    const q = P[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, kx = mx + (mx - cx) * .28, ky = my + (my - cy) * .28;
    const [sx, sy] = edge(p[0], p[1], bw / 2, bh / 2, kx, ky), [ex, ey] = edge(q[0], q[1], bw / 2, bh / 2, kx, ky, 5);
    eg[i + 1] += `<path class="ln" d="M${r1(sx)} ${r1(sy)} Q${r1(kx)} ${r1(ky)} ${r1(ex)} ${r1(ey)}" marker-end="url(#ar)"/>`;
  });
  P.forEach((p, i) => gs[i] += RC(p[0] - bw / 2, p[1] - bh / 2, bw, bh, isH(s, i) ? 'bx hl' : 'bx', 20) + labText(p[0], p[1], Ls[i]));
  o = eg.map((g, i) => G(i, g)).join('') + gs.map((g, i) => G(i, g)).join('');
  const cap = [...s.n.map(M), '回到「' + M(s.n[0]) + '」，週而復始'];
  return { w: W, h: cy + ry + bh / 2 + 12, b: o, cap };
};

R.cells = s => {
  const lw = Math.max(0, ...s.r.map(r => tw(r.l || '', 13))) + (s.r.some(r => r.l) ? 16 : 0);
  let y = 6, o = '', maxX = 0;
  s.r.forEach((r, ri) => {
    const _a = o.length, v = typeof r.v === 'string' ? Array.from(r.v) : r.v;
    const c = r.w || s.cw || Math.max(30, ...v.map(t => tw(t, 13) + 14));
    const x0 = 12 + lw + (r.o || 0) * c;
    if (r.a) { o += T(12 + lw + 4, y + 13, '↓ ' + r.a, { a: 'start', c: 'el', fs: 12 }); y += 22; }
    if (r.t) { r.t.forEach((t, j) => o += T(x0 + j * c + c / 2, y + 11, t, { c: 'mu', fs: 10.5 })); y += 16; }
    if (r.l) o += T(12, y + 21, r.l, { a: 'start', c: 'b' });
    v.forEach((t, j) => { o += RC(x0 + j * c, y, c, 32, r.h && r.h.includes(j) ? 'cell hl' : 'cell', 0) + T(x0 + j * c + c / 2, y + 21, t, { c: 'mono' }); });
    let xe = x0 + v.length * c;
    if (r.n) { o += T(xe + 10, y + 21, r.n, { a: 'start', c: 'mu', fs: 12 }); xe += 14 + tw(r.n, 12); }
    maxX = Math.max(maxX, xe);
    o = o.slice(0, _a) + G(ri, o.slice(_a));
    y += 32 + (s.g ?? 12);
  });
  return { w: Math.max(640, maxX + 12), h: y - (s.g ?? 12) + 10, b: o, cap: s.r.map(r => r.l || r.a || r.n || '') };
};

R.seg = s => {
  const totals = s.r.map(r => (r[2] || 0) + r[1].reduce((a, b) => a + b[1], 0));
  const lw = Math.max(0, ...s.r.map(r => tw(r[0] || '', 13))) + 16, W = 640, avail = W - 24 - lw, unit = avail / Math.max(...totals);
  let y = 8, o = '';
  s.r.forEach((r, ri) => {
    const _a = o.length; let x = 12 + lw + (r[2] || 0) * unit;
    if (r[0]) o += T(12, y + 22, r[0], { a: 'start', c: 'b' });
    r[1].forEach(([t, w, hl]) => {
      const ww = w * unit, ls = wrap(t, ww - 6, 12);
      o += RC(x, y, ww, 34, hl ? 'cell hl' : 'cell', 0);
      if (ls.length <= 2) ls.forEach((l, j) => o += T(x + ww / 2, y + 21 - (ls.length - 1) * 7 + j * 14, l, { fs: 12 }));
      x += ww;
    });
    o = o.slice(0, _a) + G(ri, o.slice(_a));
    y += 34 + (s.g ?? 12);
  });
  y -= s.g ?? 12;
  if (s.n) { y += 8; wrap(s.n, W - 24, 12).forEach(l => { y += 16; o += T(12, y, l, { a: 'start', c: 'mu', fs: 12 }); }); }
  return { w: W, h: y + 10, b: o, cap: s.r.map(r => r[0] || '') };
};

R.seq = s => {
  const k = s.a.length, W = 640, P = 12, colW = (W - 2 * P) / k, xs = s.a.map((_, i) => P + colW * (i + .5));
  let o = '', y = 74;
  const rows = s.m.map(m => {
    const [i, j, t] = m, lt = String(t).replace(/^~/, '');
    const ls = i === j ? wrap(lt, Math.min(220, colW * 1.6), 12) : wrap(lt, Math.max(80, Math.abs(xs[j] - xs[i]) - 16), 12);
    const h = i === j ? ls.length * 15 + 22 : 22 + ls.length * 14;
    const r = { i, j, ls, y, dash: String(t)[0] === '~', h }; y += h + 6; return r;
  });
  const H = y + 6;
  s.a.forEach((a, i) => { const w = Math.min(colW - 10, tw(a, 13.5) + 30); o += L(xs[i], 44, xs[i], H - 4, 'ln dash life') + RC(xs[i] - w / 2, 6, w, 38, 'hd', 8) + T(xs[i], 30, a, { c: 'thx' }); });
  rows.forEach((r, ri) => {
    const _a = o.length;
    if (r.i === r.j) {
      const w = Math.max(...r.ls.map(l => tw(l, 12))) + 20, h = r.ls.length * 15 + 12;
      o += RC(xs[r.i] - w / 2, r.y - 4, w, h, 'note', 6);
      r.ls.forEach((l, q) => o += T(xs[r.i], r.y + 12 + q * 15, l, { fs: 12 }));
    } else {
      const ay = r.y + r.ls.length * 14 + 4, dir = Math.sign(xs[r.j] - xs[r.i]);
      o += A(xs[r.i] + dir * 3, ay, xs[r.j] - dir * 4, ay, r.dash ? 'ln dash' : 'ln ac');
      r.ls.forEach((l, q) => o += T((xs[r.i] + xs[r.j]) / 2, r.y + 10 + q * 14, l, { c: 'el', fs: 12 }));
    }
    o = o.slice(0, _a) + G(ri, o.slice(_a));
  });
  return { w: W, h: H, b: o, cap: s.m.map(m => String(m[2]).replace(/^~/, '')) };
};

R.code = s => {
  const fs = 12.5, lh = 18, lines = s.c.split('\n'), out = s.o ? s.o.split('\n') : [];
  const mw = l => { let w = 0; for (const ch of l) w += ch.codePointAt(0) > 0x2e80 ? fs * 1.02 : fs * .61; return w; };
  const maxw = Math.max(...lines.map(mw), ...out.map(mw));
  const W = Math.max(640, maxw + 66);
  const ch = lines.length * lh + 22;
  let o = RC(8, 6, W - 16, ch, 'code', 8);
  if (s.l) o += T(W - 20, 22, s.l, { a: 'end', c: 'codemu', fs: 11 });
  lines.forEach((l, i) => { o += G(i, T(30, 26 + i * lh, i + 1, { a: 'end', c: 'codemu', fs: 11 }) + `<text x="40" y="${26 + i * lh}" class="mono codetx" xml:space="preserve">${esc(l)}</text>`); });
  let y = 6 + ch + 10;
  if (out.length) {
    const _a = o.length, oh = out.length * lh + 30;
    o += RC(8, y, W - 16, oh, 'bx2', 8) + T(20, y + 18, '執行結果', { a: 'start', c: 'el', fs: 11.5 });
    out.forEach((l, i) => o += `<text x="20" y="${y + 38 + i * lh}" class="mono" xml:space="preserve">${esc(l)}</text>`);
    o = o.slice(0, _a) + G(lines.length, o.slice(_a));
    y += oh + 6;
  }
  const cap = lines.map((l, i) => '第 ' + (i + 1) + ' 行'); if (out.length) cap.push('執行結果');
  return { w: W, h: y + 2, b: o, cap };
};

R.quad = s => {
  const W = 640, x0 = 66, y0 = 10, w = 560, h = s.H || 260, g = 6, cw2 = (w - g) / 2, ch = (h - g) / 2;
  let o = '';
  s.q.forEach((t, i) => { const x = x0 + (i % 2) * (cw2 + g), y = y0 + Math.floor(i / 2) * (ch + g); o += G(i, box(x, y, cw2, ch, t, isH(s, i), 6)); });
  if (s.xl) o += T(x0 + w / 2, y0 + h + 40, s.xl + ' →', { c: 'b', fs: 12.5 });
  if (s.x) { o += T(x0 + cw2 / 2, y0 + h + 20, s.x[0], { c: 'mu', fs: 12 }) + T(x0 + cw2 + g + cw2 / 2, y0 + h + 20, s.x[1], { c: 'mu', fs: 12 }); }
  if (s.yl) o += `<text transform="translate(18 ${y0 + h / 2}) rotate(-90)" text-anchor="middle" class="b" style="font-size:12.5px">${esc(s.yl + ' →')}</text>`;
  if (s.y) { o += `<text transform="translate(44 ${y0 + ch / 2}) rotate(-90)" text-anchor="middle" class="mu" style="font-size:12px">${esc(s.y[1])}</text><text transform="translate(44 ${y0 + ch + g + ch / 2}) rotate(-90)" text-anchor="middle" class="mu" style="font-size:12px">${esc(s.y[0])}</text>`; }
  return { w: W, h: y0 + h + (s.xl ? 50 : s.x ? 28 : 8), b: o, cap: s.q.map(M) };
};

R.bar = s => {
  const lw = Math.max(...s.d.map(d => tw(d[0], 13))) + 18, vals = s.d.map(d => d[1]);
  const vw = Math.max(...s.d.map(d => tw(d[2] ?? (d[1] + (s.u || '')), 12.5))) + 14, W = 640, bx = 12 + lw, bm = W - 12 - bx - vw;
  const lg = s.log, mx = Math.max(...vals), mn = Math.min(...vals);
  const sc = v => lg ? (Math.log10(v) - Math.log10(mn) + .35) / (Math.log10(mx) - Math.log10(mn) + .35) : v / mx;
  let o = '', y = 8;
  s.d.forEach((d, i) => {
    const w = Math.max(3, sc(d[1]) * bm);
    o += G(i, T(bx - 10, y + 18, d[0], { a: 'end', c: 'b' }) + RC(bx, y + 3, w, 22, isH(s, i) ? 'bar hl grow' : 'bar grow', 3) + T(bx + w + 8, y + 18, d[2] ?? (d[1] + (s.u || '')), { a: 'start', fs: 12.5, c: 'mono' }));
    y += 32;
  });
  if (s.note) { o += T(bx, y + 10, s.note, { a: 'start', c: 'mu', fs: 11.5 }); y += 18; }
  return { w: W, h: y + 4, b: o, cap: s.d.map(d => d[0] + '：' + (d[2] ?? d[1] + (s.u || ''))) };
};

R.hub = s => {
  const W = 640, n = s.n.length, rx = s.rx || 222, ry = s.ry || 108, cx = 320, cy = ry + 32;
  const bw = Math.min(150, Math.max(96, ...s.n.map(t => tw(String(t).split('|')[0], 13.5) + 22))), Ls = s.n.map(t => lab(t, bw)), bh = Math.max(40, ...Ls.map(l => l.h + 14));
  const cwid = Math.max(110, tw(String(s.c).split('|')[0], 14) + 34), cL = lab(s.c, cwid), chh = Math.max(46, cL.h + 18);
  let o = ''; const gs = s.n.map(() => ''), eg = s.n.map(() => '');
  const pts = s.n.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n + (s.rot || 0); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  pts.forEach((p, i) => { const [x1, y1] = edge(cx, cy, cwid / 2, chh / 2, p[0], p[1], 1), [x2, y2] = edge(p[0], p[1], bw / 2, bh / 2, cx, cy, s.d ? 4 : 1); eg[i] += s.d ? A(x1, y1, x2, y2) : L(x1, y1, x2, y2); });
  o += RC(cx - cwid / 2, cy - chh / 2, cwid, chh, 'hd', 12) + labText(cx, cy, cL, 'thx');
  pts.forEach((p, i) => gs[i] += RC(p[0] - bw / 2, p[1] - bh / 2, bw, bh, isH(s, i) ? 'bx hl' : 'bx', 8) + labText(p[0], p[1], Ls[i]));
  o = eg.map((g, i) => G(i, g)).join('') + o + gs.map((g, i) => G(i, g)).join('');
  return { w: W, h: cy + ry + bh / 2 + 10, b: o, cap: s.n.map(M) };
};

R.graph = s => {
  const W = 640, H = s.H || 260, m = 44;
  const X = x => m + x / 100 * (W - 2 * m), Y = y => 26 + y / 100 * (H - 52);
  const nd = s.n.map(([l, x, y], i) => { const c = tw(l, 13) <= 27; const w = c ? 34 : tw(l, 13) + 22; return { l, x: X(x), y: Y(y), c, hw: c ? 17 : w / 2, hh: 17, hl: s.hn && s.hn.includes(i) }; });
  let o = '';
  const eg = [];
  s.e.forEach(([i, j, lb, hl, bend]) => {
    let o = ''; const cp = nd[i].l + (s.d ? ' → ' : ' — ') + nd[j].l + (lb !== undefined && lb !== '' ? '：' + lb : '');
    const a = nd[i], b = nd[j];
    const ep = (p, q, pad) => { if (p.c) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; return [p.x + dx / d * (17 + pad), p.y + dy / d * (17 + pad)]; } return edge(p.x, p.y, p.hw, p.hh, q.x, q.y, pad); };
    if (bend) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, px = -dy / d, py = dx / d;
      const kx = (a.x + b.x) / 2 + px * bend * 2, ky = (a.y + b.y) / 2 + py * bend * 2;
      const [x1, y1] = ep(a, { x: kx, y: ky }, 1), [x2, y2] = ep(b, { x: kx, y: ky }, s.d ? 4 : 1);
      o += `<path d="M${r1(x1)} ${r1(y1)} Q${r1(kx)} ${r1(ky)} ${r1(x2)} ${r1(y2)}" class="${hl ? 'ln ac' : 'ln'}"${s.d ? ' marker-end="url(#ar)"' : ''}/>`;
      if (lb) o += T((a.x + b.x) / 2 + px * (bend + Math.sign(bend) * 12), (a.y + b.y) / 2 + py * (bend + Math.sign(bend) * 12) + 4, lb, { c: 'el', fs: 12 });
      eg.push([o, hl, cp]); return;
    }
    const [x1, y1] = ep(a, b, 1), [x2, y2] = ep(b, a, s.d ? 4 : 1);
    o += s.d ? A(x1, y1, x2, y2, hl ? 'ln ac' : 'ln') : L(x1, y1, x2, y2, hl ? 'ln ac' : 'ln');
    if (lb !== undefined && lb !== '') { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; o += T(mx - dy / d * 10, my + dx / d * 10 + 4, lb, { c: 'el', fs: 12 }); }
    eg.push([o, hl, cp]);
  });
  let k = 0; const anyHl = s.e.some(e => e[3]), cap = [];
  o += eg.map(([e, hl, cp]) => (anyHl ? hl : s.d) ? (cap.push(cp), G(k++, e)) : e).join('');
  nd.forEach(n => {
    o += n.c ? `<circle cx="${r1(n.x)}" cy="${r1(n.y)}" r="17" class="${n.hl ? 'bx hl' : 'bx'}"/>` : RC(n.x - n.hw, n.y - n.hh, n.hw * 2, n.hh * 2, n.hl ? 'bx hl' : 'bx', 8);
    o += T(n.x, n.y + 4.5, n.l, { c: 'b' });
  });
  return { w: W, h: H, b: o, cap };
};

R.pyr = s => {
  const n = s.n.length, W = 640, x0 = 12, pw = s.s ? 380 : 470, cx = x0 + pw / 2, lh = 46;
  let o = '';
  s.n.forEach((t, i) => {
    const _a = o.length, wt = pw * (i + .55) / (n + .55), wb = pw * (i + 1.55) / (n + .55), y = 8 + i * lh;
    o += `<path class="${isH(s, i) ? 'bx hl' : 'bx'}" d="M${r1(cx - wt / 2)} ${y} H${r1(cx + wt / 2)} L${r1(cx + wb / 2)} ${y + lh - 4} H${r1(cx - wb / 2)}Z"/>`;
    o += labText(cx, y + (lh - 4) / 2, lab(t, wt + 10));
    if (s.s && s.s[i]) o += T(x0 + pw + 22, y + lh / 2 + 2, s.s[i], { a: 'start', c: 'mu', fs: 12 });
    o = o.slice(0, _a) + G(i, o.slice(_a));
  });
  const H = 8 + n * lh + 4;
  if (s.up) {
    const ax = s.s ? W - 20 : x0 + pw + 40;
    o += `<line x1="${ax}" y1="30" x2="${ax}" y2="${H - 28}" class="ln" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
    o += T(ax - (s.s ? 6 : -8), 22, s.up, { a: s.s ? 'end' : 'start', c: 'el', fs: 12 }) + T(ax - (s.s ? 6 : -8), H - 8, s.dn, { a: s.s ? 'end' : 'start', c: 'el', fs: 12 });
  }
  return { w: W, h: H + 4, b: o, cap: s.n.map(M) };
};

R.gantt = s => {
  const lw = Math.max(...s.r.map(r => tw(r[0], 13))) + 16, W = 640, x0 = 12 + lw, x1 = W - 16, u = (x1 - x0) / s.m;
  const keys = []; s.r.forEach(r => r[1].forEach(g => { if (!keys.includes(g[2])) keys.push(g[2]); }));
  const sg = []; s.r.forEach((r, ri) => r[1].forEach((g, gi) => sg.push([g[0], ri, gi]))); sg.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const ts = [...new Set(sg.map(v => v[0]))], rank = new Map(sg.map(v => [v[1] + ',' + v[2], ts.indexOf(v[0])])), gs = ts.map(() => '');
  let o = '', y = 8;
  s.r.forEach((r, ri) => {
    o += T(x0 - 10, y + 21, r[0], { a: 'end', c: 'b' });
    r[1].forEach(([a, b, t], gi) => { const ki = keys.indexOf(t) % 4, _a = o.length; o += RC(x0 + a * u + 1, y, (b - a) * u - 2, 32, 'g' + ki, 3); if (t && (b - a) * u > tw(t, 12) + 6) o += T(x0 + (a + b) / 2 * u, y + 20, t, { c: ki === 0 ? 'thx' : 'b', fs: 12 }); gs[rank.get(ri + ',' + gi)] += o.slice(_a); o = o.slice(0, _a); });
    y += 40;
  });
  o += gs.map((g, k) => G(k, g)).join('') + L(x0, y, x1, y, 'rule');
  const tk = s.tk || 1;
  for (let t = 0; t <= s.m; t += tk) o += L(x0 + t * u, y, x0 + t * u, y + 5, 'rule') + T(x0 + t * u, y + 18, t, { c: 'mu', fs: 11 });
  if (s.note) o += T(x0, y + 38, s.note, { a: 'start', c: 'mu', fs: 12 });
  const cap = ts.map(t => '時間 ' + t + '：' + sg.filter(v => v[0] === t).map(([a, ri, gi]) => s.r[ri][0] + (s.r[ri][1][gi][2] ? ' ' + s.r[ri][1][gi][2] : '')).join('、'));
  return { w: W, h: y + (s.note ? 46 : 26), b: o, cap };
};

R.plot = s => {
  const W = 640, H = s.H || 280, m = { l: 46, r: 118, t: 14, b: 38 }, [xa, xb] = s.xr || [0, 10], [ya, yb] = s.yr || [0, 10];
  const X = x => m.l + (x - xa) / (xb - xa) * (W - m.l - m.r), Y = y => H - m.b - (y - ya) / (yb - ya) * (H - m.t - m.b);
  let o = L(m.l, H - m.b, W - m.r + 10, H - m.b, 'ax') + L(m.l, m.t - 4, m.l, H - m.b, 'ax');
  if (ya < 0 && yb > 0) o += L(m.l, Y(0), W - m.r + 10, Y(0), 'rule');
  if (xa < 0 && xb > 0) o += L(X(0), m.t, X(0), H - m.b, 'rule');
  if (s.xl) o += T(W - m.r + 8, H - m.b + 28, s.xl, { a: 'end', c: 'mu', fs: 12 });
  if (s.yl) o += T(m.l + 6, m.t + 4, s.yl, { a: 'start', c: 'mu', fs: 12 });
  (s.xt || []).forEach(([v, t]) => o += T(X(v), H - m.b + 16, t ?? v, { c: 'mu', fs: 11 }));
  (s.yt || []).forEach(([v, t]) => o += T(m.l - 6, Y(v) + 4, t ?? v, { a: 'end', c: 'mu', fs: 11 }));
  const labs = [], cg = (s.f || []).map(() => '');
  (s.f || []).forEach(([name, fn], k) => {
    let d = '', pen = false, last = null;
    for (let i = 0; i <= 160; i++) {
      const x = xa + (xb - xa) * i / 160, y = fn(x);
      if (!isFinite(y) || y > yb + (yb - ya) * .02 || y < ya - (yb - ya) * .02) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + r1(X(x)) + ' ' + r1(Y(y)); pen = true; last = [X(x), Y(y)];
    }
    cg[k] += `<path d="${d}" class="cv c${k % 5}"/>`;
    if (last && name) labs.push([last[0] + 6, last[1] + 4, name, k]);
  });
  labs.sort((a, b) => a[1] - b[1]); for (let i = 1; i < labs.length; i++) if (labs[i][1] - labs[i - 1][1] < 15) labs[i][1] = labs[i - 1][1] + 15;
  labs.forEach(l => cg[l[3]] += T(Math.min(l[0], W - m.r + 12), l[1], l[2], { a: 'start', c: l[3] === 0 ? 'el' : 'b', fs: 12 }));
  o += cg.map((g, k) => G(k, g)).join(''); let pg = '';
  (s.p || []).forEach(([x, y, t]) => { pg += `<circle cx="${r1(X(x))}" cy="${r1(Y(y))}" r="4.5" class="pt"/>`; if (t) pg += T(X(x) + 8, Y(y) - 8, t, { a: 'start', c: 'b', fs: 12 }); });
  o += G(cg.length, pg);
  const cap = (s.f || []).map((f, k) => f[0] || '曲線 ' + (k + 1)); if (pg) cap.push((s.p || []).map(p => p[2]).filter(Boolean).join('、') || '標記點');
  return { w: W, h: H, b: o, cap };
};

R.nn = s => {
  const W = 640, mx = Math.max(...s.l), H = s.H || Math.max(200, mx * 40 + 54), n = s.l.length;
  const xs = s.l.map((_, i) => 80 + i * (480 / (n - 1)));
  const pts = s.l.map((c, i) => Array.from({ length: c }, (_, j) => [xs[i], (H - 34) / 2 + (j - (c - 1) / 2) * 40]));
  let o = ''; const eg = s.l.map(() => ''), ng = s.l.map(() => '');
  for (let i = 0; i < n - 1; i++) pts[i].forEach(a => pts[i + 1].forEach(b => eg[i + 1] += L(a[0], a[1], b[0], b[1], 'thin')));
  pts.forEach((ly, i) => ly.forEach(p => ng[i] += `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="13" class="${i === 0 ? 'bx' : i === n - 1 ? 'bx hl' : 'bx'}"/>`));
  o += eg.map((g, i) => G(i, g)).join('') + ng.map((g, i) => G(i, g)).join('');
  (s.ll || []).forEach((t, i) => o += T(xs[i], H - 8, t, { c: 'b', fs: 12.5 }));
  return { w: W, h: H, b: o, cap: s.l.map((c, i) => (s.ll && s.ll[i] ? s.ll[i] : '第 ' + (i + 1) + ' 層') + '：' + c + ' 個神經元') };
};

R.venn = s => {
  const W = 640, gs = []; let o = '', H;
  const add = (k, t) => gs[k] = (gs[k] || '') + t;
  if (s.n.length === 2) {
    H = 270; const r = 112, c = [[250, 150], [390, 150]];
    c.forEach((p, i) => add(i, `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" class="vn v${i}"/>`));
    s.n.forEach((t, i) => { const [m, sub] = String(t).split('|'); add(i, T(c[i][0] + (i ? 52 : -52), 30, m, { c: 'b' }) + (sub ? T(c[i][0] + (i ? 52 : -52), 46, sub, { c: 'mu', fs: 11.5 }) : '')); });
    (s.o || []).forEach((t, i) => wrap(t, 120, 12).forEach((l, j, a) => add(i, T(c[i][0] + (i ? 46 : -46), 150 + (j - (a.length - 1) / 2) * 15 + 4, l, { fs: 12 }))));
    if (s.i) wrap(s.i, 62, 12).forEach((l, j, a) => add(2, T(320, 150 + (j - (a.length - 1) / 2) * 15 + 4, l, { c: 'b', fs: 12 })));
  } else {
    H = 330; const r = 100, c = [[262, 120], [378, 120], [320, 220]];
    c.forEach((p, i) => add(i, `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" class="vn v${i}"/>`));
    const lp = [[200, 96], [440, 96], [320, 272]];
    s.n.forEach((t, i) => add(i, T(lp[i][0], lp[i][1], t, { c: 'b' })));
    if (s.i) add(3, T(320, 158, s.i, { c: 'el', fs: 12 }));
  }
  const cap = s.n.map(M); if (s.i) cap.push('交集：' + s.i);
  // 圓先畫、文字後畫，避免後面的圓蓋住前面的字
  for (let k = 0; k < gs.length; k++) { const g = gs[k] || ''; const cs = g.match(/<circle[^>]*\/>/g) || []; o += G(k, cs.join('')); }
  for (let k = 0; k < gs.length; k++) o += G(k, (gs[k] || '').replace(/<circle[^>]*\/>/g, ''));
  return { w: W, h: H, b: o, cap };
};

R.scatter = s => {
  const W = 640, H = s.H || 270, m = 30;
  const X = x => m + x / 100 * (W - 2 * m), Y = y => H - m - y / 100 * (H - 2 * m);
  let seed = s.seed || 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const g = () => (rnd() + rnd() + rnd() - 1.5) * 1.3;
  let o = L(m, H - m, W - m, H - m, 'ax') + L(m, 10, m, H - m, 'ax');
  if (s.xl) o += T(W - m, H - 10, s.xl, { a: 'end', c: 'mu', fs: 12 });
  if (s.yl) o += T(m + 6, 16, s.yl, { a: 'start', c: 'mu', fs: 12 });
  const cap = []; let k = 0, ln = '', pts = '';
  (s.ln || []).forEach(([x1, y1, x2, y2, t, dsh]) => { ln += L(X(x1), Y(y1), X(x2), Y(y2), dsh ? 'cv c1 dash' : 'cv c0'); if (t) ln += T(X(x2) - 4, Y(y2) - 8, t, { a: 'end', c: 'el', fs: 12 }); });
  if (s.reg) { const [a, b, nz, n] = s.reg; for (let i = 0; i < n; i++) { const x = 5 + rnd() * 90, y = a * x + b + g() * nz; pts += `<circle cx="${r1(X(x))}" cy="${r1(Y(y))}" r="4" class="pt"/>`; } o += G(k++, pts); cap.push('資料點'); }
  (s.g || []).forEach(([cx, cy, sd, n, sh, t], gi) => {
    const _a = o.length;
    for (let i = 0; i < n; i++) {
      const x = X(cx + g() * sd), y = Y(cy + g() * sd);
      o += sh === 1 ? `<rect x="${r1(x - 4)}" y="${r1(y - 4)}" width="8" height="8" class="pt1"/>` : sh === 2 ? `<path d="M${r1(x)} ${r1(y - 5)}l5 9h-10z" class="pt2"/>` : `<circle cx="${r1(x)}" cy="${r1(y)}" r="4.3" class="pt"/>`;
    }
    if (s.cent) o += `<path d="M${r1(X(cx) - 7)} ${r1(Y(cy) - 7)}l14 14M${r1(X(cx) + 7)} ${r1(Y(cy) - 7)}l-14 14" class="xm"/>`;
    if (t) o += T(X(cx), Y(cy + sd * 1.7) - 6, t, { c: 'b', fs: 12.5 });
    o = o.slice(0, _a) + G(k++, o.slice(_a)); cap.push(t || '第 ' + (gi + 1) + ' 群');
  });
  if (ln) { o += G(k++, ln); cap.push((s.ln || []).map(l => l[4]).filter(Boolean).join('、') || '直線'); }
  const _b = o.length;
  if (s.ring) { const [x, y, rr] = s.ring; o += `<ellipse cx="${r1(X(x))}" cy="${r1(Y(y))}" rx="${r1(rr / 100 * (W - 2 * m))}" ry="${r1(rr / 100 * (W - 2 * m))}" class="ln dash"/>`; }
  (s.p || []).forEach(([x, y, t]) => { o += `<circle cx="${r1(X(x))}" cy="${r1(Y(y))}" r="8" class="star"/>`; if (t) o += T(X(x), Y(y) - (s.ring ? s.ring[2] / 100 * (W - 2 * m) : 8) - 10, t, { c: 'el', fs: 12.5 }); });
  if (o.length > _b) { o = o.slice(0, _b) + G(k++, o.slice(_b)); cap.push((s.p || []).map(p => p[2]).filter(Boolean).join('、') || '新資料點'); }
  return { w: W, h: H, b: o, cap };
};

R.steps = s => {
  const W = 640; let y = 8, o = '';
  const rows = s.n.map(t => { const [m, sub] = String(t).split('|'); const ml = wrap(m, 560, 14), sl = sub ? wrap(sub, 560, 12.5) : []; return { ml, sl, h: Math.max(40, ml.length * 18 + sl.length * 16 + 12) }; });
  rows.forEach((r, i) => {
    const _a = o.length;
    if (i < rows.length - 1) o += L(30, y + 32, 30, y + r.h + 6, 'ln');
    o += `<circle cx="30" cy="${y + 15}" r="15" class="${isH(s, i) ? 'hd hl2' : 'hd'}"/>` + T(30, y + 20, s.num ? s.num[i] : i + 1, { c: 'thx', fs: 13 });
    let ty = y + 20; r.ml.forEach(l => { o += T(58, ty, l, { a: 'start', c: 'b', fs: 14 }); ty += 18; }); r.sl.forEach(l => { o += T(58, ty, l, { a: 'start', c: 'mu', fs: 12.5 }); ty += 16; });
    o = o.slice(0, _a) + G(i, o.slice(_a));
    y += r.h + 6;
  });
  return { w: W, h: y, b: o, cap: s.n.map(M) };
};

R.tl = s => {
  const W = 640, n = s.n.length, sp = (W - 80) / (n - 1), ly = 46;
  let o = L(24, ly, W - 24, ly, 'ln'), maxY = 0;
  s.n.forEach(([yr, t], i) => {
    const x = 40 + i * sp, _a = o.length;
    o += `<circle cx="${r1(x)}" cy="${ly}" r="7" class="${isH(s, i) ? 'hd' : 'bx'}"/>` + T(x, ly - 16, yr, { c: 'el', fs: 13 });
    const ls = wrap(t, Math.min(150, sp - 14), 12), a = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', tx = i === 0 ? x - 16 : i === n - 1 ? x + 16 : x; ls.forEach((l, j) => o += T(tx, ly + 28 + j * 15, l, { a, fs: 12 })); maxY = Math.max(maxY, ly + 28 + ls.length * 15); o = o.slice(0, _a) + G(i, o.slice(_a));
  });
  return { w: W, h: maxY + 4, b: o, cap: s.n.map(([yr, t]) => yr + '　' + t) };
};

R.span = s => {
  const W = 640, k = s.c.length, g = 30, cw2 = (W - 24 - (k - 1) * g) / k, u = s.u || 34;
  let o = '', maxY = 0;
  s.c.forEach(([hd, items], i) => {
    const x = 12 + i * (cw2 + g), _a = o.length;
    o += T(x + cw2 / 2, 20, hd, { c: 'el', fs: 13 });
    let y = 30;
    items.forEach(([t, sp, hl]) => { const h = sp * u - 4; o += RC(x, y, cw2, h, hl ? 'bx hl' : s.alt ? 'bx2' : 'bx', 6) + labText(x + cw2 / 2, y + h / 2, lab(t, cw2)); y += sp * u; });
    maxY = Math.max(maxY, y); o = o.slice(0, _a) + G(i, o.slice(_a));
  });
  return { w: W, h: maxY + 6, b: o, cap: s.c.map(c => c[0]) };
};

B.render = (spec, title) => {
  const f = R[spec.t];
  if (!f) return '';
  const g = f(spec), cap = g.cap || [], n = (g.b.match(/data-s="\d+"/g) || []).reduce((m, a) => Math.max(m, +a.match(/\d+/)[0] + 1), 0);
  const dur = { code: 450, grid: 700, cells: 800, quad: 800, bar: 700, cols: 800, seq: 1300, flow: 1150, graph: 1150, cycle: 1100, gantt: 650, plot: 1300, hub: 900 }[spec.t] || 1000;
  const pl = n > 1 && spec.still !== 1 ? ` data-n="${n}" data-t="${dur}" data-cap="${esc(JSON.stringify(cap.slice(0, n)))}"` : '';
  return `<svg class="dg" viewBox="0 0 ${Math.ceil(g.w)} ${Math.ceil(g.h)}" role="img" aria-label="${esc(title)}"${pl} style="max-width:${Math.ceil(Math.max(g.w, 640) * 1.12)}px">${g.b}</svg>`;
};
B.esc = esc;
})();
