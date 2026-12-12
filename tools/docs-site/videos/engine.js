/* Explainer engine (from cipi.sh, themed by theme.js): hand-drawn ink on paper, drawn on a canvas, one frame at a time.
   The brand colour is called "lime" here (lime, limeInk, limeSoft, limeB): theme.js sets it to the product's accent.
   Lines "boil" (are redrawn with a new wobble every BOIL frames), strokes draw on, fills sit
   slightly off the line like a print. Text stays crisp. */
const W = 1280, H = 720, FPS = 30, BOIL = 4;
const C = {
  ink: '#14201A', ink2: '#34423A', paper: '#F2F4F1', paper2: '#E7EBE6', card: '#FBFCFA', muted: '#5B675F', rule: '#C9D1C8',
  lime: '#84CC16', limeInk: '#3F6212', limeSoft: '#E3F1CB', limeB: '#A3E635',
  amber: '#F5B74E', amberSoft: '#FCE9C4', red: '#E5484D', redSoft: '#FAD4D2', cyan: '#67D4E4', cyanSoft: '#D3F1F5',
  blue: '#7C9CF5', blueSoft: '#DCE4FD', pink: '#F29BB5', pinkSoft: '#FBE0E8', term: '#0D1310', termText: '#D5E1D7', termDim: '#7A8B80',
  skin: '#F7D9BD', skin2: '#D9A47C', skin3: '#9C6B48',
  ...(window.THEME ? THEME.colors : {}),
};
const F = {
  title: (s, w = 800) => `${w} ${s}px "Geist"`,
  hand: (s, w = 700) => `${w} ${s}px "Caveat"`,
  marker: (s) => `700 ${s}px "Caveat"`,
  mono: (s, w = 400) => `${w} ${s}px "Geist Mono"`,
};
let cv, ctx, FRAME = 0, SEED = 0, T = 0;
/* sound events: what starts in each frame (pops, ticks, typing…), read by render.py to score the video */
const EV = { prev: new Set(), cur: new Set(), out: [], draw: 0, keys: 0, typed: {} };
function ev(type, key, x) {
  const k = type + ':' + key;
  EV.cur.add(k);
  if (!EV.prev.has(k)) EV.out.push([type, Math.round(x ?? 640)]);
}
const IMG = {};

/* ------------------------------------------------------------------ math */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const E = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  lin: (k) => k,
};
/* progress of a beat: 0 before a, 1 after b */
const P = (t, a, b, ease = E.out) => ease(clamp((t - a) / Math.max(1e-6, b - a)));
/* on between a and b, with fade in/out of d seconds */
const ON = (t, a, b, d = .3) => Math.min(P(t, a, a + d, E.lin), 1 - P(t, b - d, b, E.lin));

function ihash(a, b, c) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}
function snoise(x, k, s) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return ihash(i, k, s) * (1 - u) + ihash(i + 1, k, s) * u;
}
function keyOf(pts) {
  const a = pts[0], b = pts[pts.length - 1];
  return ((Math.round(a[0]) * 31 + Math.round(a[1])) * 17 + Math.round(b[0]) * 7 + Math.round(b[1]) * 3 + pts.length) | 0;
}

/* ------------------------------------------------------------------ paths */
function resample(pts, step = 5) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / step));
    for (let j = 1; j <= n; j++) out.push([lerp(x0, x1, j / n), lerp(y0, y1, j / n)]);
  }
  return out;
}
function wobble(pts, amp, key) {
  const r = resample(pts, 5), out = [];
  const gx = amp * .6 * ihash(key, 7, SEED), gy = amp * .6 * ihash(key, 11, SEED);
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    if (i) s += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const o = amp * snoise(s / 38, key, SEED);
    out.push([r[i][0] + nx * o + gx, r[i][1] + ny * o + gy]);
  }
  return out;
}
const SH = {
  line: (x1, y1, x2, y2) => [[x1, y1], [x2, y2]],
  rect(x, y, w, h, r = 10, over = 10) {
    r = Math.min(r, w / 2, h / 2);
    const p = [];
    const arc = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    p.push([x + r, y]); p.push([x + w - r, y]); arc(x + w - r, y + r, -Math.PI / 2);
    p.push([x + w, y + h - r]); arc(x + w - r, y + h - r, 0);
    p.push([x + r, y + h]); arc(x + r, y + h - r, Math.PI / 2);
    p.push([x, y + r]); arc(x + r, y + r, Math.PI);
    p.push([x + r + over, y - 1.5]);
    return p;
  },
  ellipse(cx, cy, rx, ry, a0 = -Math.PI * .62, sweep = Math.PI * 2.1, n = 64) {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * sweep; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return p;
  },
  arc(cx, cy, r, a0, a1, n = 32) { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; },
  bez(p0, p1, p2, p3, n = 40) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      p.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    }
    return p;
  },
  quad(p0, c, p1, n = 30) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]); } return p; },
};

/* ------------------------------------------------------------------ drawing */
function stroke(pts, o = {}) {
  const p = o.p ?? 1;
  if (p <= 0) return;
  if (p < 1 && (o.w ?? 3.4) >= 2.4 && ctx === EV.ctx) EV.draw++;
  const w = o.w ?? 3.4, amp = o.amp ?? 1.6, col = o.c ?? C.ink;
  const key = keyOf(pts) + (o.k || 0);
  const passes = o.double ? 2 : 1;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col;
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.dash) ctx.setLineDash(o.dash);
  for (let pass = 0; pass < passes; pass++) {
    const q = wobble(pts, amp * (pass ? 1.4 : 1), key + pass * 999);
    const n = Math.max(2, Math.ceil(q.length * clamp(p - pass * .12, 0, 1)));
    if (n < 2) continue;
    ctx.lineWidth = pass ? w * .55 : w;
    if (pass) ctx.globalAlpha *= .55;
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(q[i][0], q[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}
function fill(pts, col, o = {}) {
  const a = o.p ?? 1;
  if (a <= 0) return;
  const dx = o.dx ?? 5, dy = o.dy ?? 4;
  const q = wobble(pts, o.amp ?? 1.2, keyOf(pts) + 4242);
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(q[0][0] + dx, q[0][1] + dy);
  for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0] + dx, q[i][1] + dy);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function hatch(pts, o = {}) {
  const p = o.p ?? 1;
  if (p <= 0) return;
  const gap = o.gap ?? 10, ang = o.ang ?? -Math.PI / 4, col = o.c ?? C.ink;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  ctx.save();
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.clip();
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 10;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const n = Math.floor((2 * R) / gap);
  for (let i = 0; i <= n * p; i++) {
    const d = -R + i * gap;
    const ax = cx + -sa * d - ca * R, ay = cy + ca * d - sa * R, bx = cx + -sa * d + ca * R, by = cy + ca * d + sa * R;
    stroke([[ax, ay], [bx, by]], { w: o.w ?? 1.6, c: col, amp: 1.2, alpha: o.alpha ?? .55, k: i });
  }
  ctx.restore();
}
function shape(pts, o = {}) {
  /* fill + outline + optional hatch, with draw-on */
  const p = o.p ?? 1;
  if (o.fill) fill(pts, o.fill, { p: clamp(p * 1.6 - .5), dx: o.dx, dy: o.dy });
  if (o.hatch) hatch(pts, { p: clamp(p * 1.4 - .4), c: o.hatch, gap: o.gap, alpha: o.hAlpha });
  if (o.line !== false) stroke(pts, { p: clamp(p * 1.25), w: o.w, c: o.c, double: o.double, amp: o.amp });
}
function dot(x, y, r, col = C.ink, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }

/* text: crisp, revealed left to right (p), or typed (chars) */
function text(s, x, y, o = {}) {
  const p = o.p ?? 1;
  if (p <= 0 || !s) return;
  ctx.save();
  ctx.font = o.font || F.title(40);
  ctx.fillStyle = o.c || C.ink;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.spacing) ctx.letterSpacing = o.spacing + 'px';
  const m = ctx.measureText(s);
  const w = m.width;
  let left = x; if (ctx.textAlign === 'center') left = x - w / 2; if (ctx.textAlign === 'right') left = x - w;
  if (o.mode === 'fade') { ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 12); ctx.fillText(s, x, y); }
  else if (p < 1) { ctx.beginPath(); ctx.rect(left - 4, y - 400, (w + 8) * p, 800); ctx.clip(); ctx.fillText(s, x, y); if (/Caveat/.test(ctx.font) && ctx === EV.ctx) EV.draw++; }
  else ctx.fillText(s, x, y);
  ctx.restore();
  return w;
}
function measure(s, font) { ctx.save(); ctx.font = font; const w = ctx.measureText(s).width; ctx.restore(); return w; }
/* a marker underline / highlight */
function underline(x, y, w, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  if (o.hl) {
    ctx.save(); ctx.globalAlpha *= .9;
    const q = wobble([[x, y], [x + w, y + 2]], 2, 77);
    ctx.strokeStyle = o.c || C.lime; ctx.lineWidth = o.hw || 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); const n = Math.ceil(q.length * p); for (let i = 1; i < n; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.stroke(); ctx.restore();
    return;
  }
  stroke(SH.quad([x, y], [x + w / 2, y + 7], [x + w, y - 2]), { p, w: o.w ?? 5, c: o.c || C.lime, amp: 1.2 });
}

/* transforms */
function pop(cx, cy, k, fn, rot = 0) {
  if (k <= 0) return;
  if (k < .999 && ctx === EV.ctx) ev('pop', Math.round(cx / 80) + ',' + Math.round(cy / 80), cx);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); if (rot) ctx.rotate(rot); ctx.translate(-cx, -cy);
  if (k < 1) ctx.globalAlpha *= clamp(k * 1.5);
  fn(); ctx.restore();
}
function alpha(a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); }
function at(x, y, fn) { ctx.save(); ctx.translate(x, y); fn(); ctx.restore(); }
const popK = (t, a, d = .5) => E.back(clamp((t - a) / d));

/* ------------------------------------------------------------------ props */
function arrow(x1, y1, x2, y2, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const bend = o.bend ?? .2;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const c = [mx - dy * bend, my + dx * bend];
  const pts = SH.quad([x1, y1], c, [x2, y2]);
  stroke(pts, { p, w: o.w ?? 3.4, c: o.c, dash: o.dash });
  if (p > .85 && !o.nohead) {
    const a = Math.atan2(y2 - c[1], x2 - c[0]), L = o.head ?? 16;
    const k = clamp((p - .85) / .15);
    stroke([[x2 - Math.cos(a - .5) * L * k, y2 - Math.sin(a - .5) * L * k], [x2, y2], [x2 - Math.cos(a + .5) * L * k, y2 - Math.sin(a + .5) * L * k]], { w: o.w ?? 3.4, c: o.c });
  }
}
function check(x, y, s = 1, o = {}) { if ((o.p ?? 1) > 0 && (o.p ?? 1) < .5 && ctx === EV.ctx) ev('tick', Math.round(x) + ',' + Math.round(y), x); stroke([[x - 14 * s, y], [x - 4 * s, y + 11 * s], [x + 16 * s, y - 13 * s]], { p: o.p ?? 1, w: (o.w ?? 5) * Math.min(1.2, s), c: o.c || C.limeInk }); }
function cross(x, y, s = 1, o = {}) { const p = o.p ?? 1; if (p > 0 && p < .5 && ctx === EV.ctx) ev('error', Math.round(x) + ',' + Math.round(y), x); stroke([[x - 12 * s, y - 12 * s], [x + 12 * s, y + 12 * s]], { p: clamp(p * 2), w: 5 * s, c: o.c || C.red }); stroke([[x + 12 * s, y - 12 * s], [x - 12 * s, y + 12 * s]], { p: clamp(p * 2 - 1), w: 5 * s, c: o.c || C.red }); }
function sparkle(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const r = 14 * s * E.back(clamp(p));
  stroke([[x, y - r], [x, y + r]], { w: 3, c: o.c || C.ink }); stroke([[x - r, y], [x + r, y]], { w: 3, c: o.c || C.ink });
}
function burst(x, y, r, p, col = C.ink, n = 8) {
  if (p <= 0 || p >= 1) return;
  if (p < .3 && ctx === EV.ctx) ev('sparkle', Math.round(x) + ',' + Math.round(y), x);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + .3;
    const r0 = r + p * 18, r1 = r + 12 + p * 26;
    stroke([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], { w: 3, c: col, alpha: 1 - p });
  }
}
function chip(x, y, label, o = {}) {
  if ((o.p ?? 1) > 0 && (o.p ?? 1) < .3 && ctx === EV.ctx) ev('pop', 'chip' + label, x);
  const font = o.font || F.title(o.size || 20, 700);
  const w = measure(label, font) + (o.padX ?? 18) * 2 + (o.icon ? 22 : 0), h = o.h ?? (o.size ? o.size * 1.8 : 36);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, y0 = y - h / 2;
  const pts = SH.rect(x0, y0, w, h, h / 2, 6);
  shape(pts, { fill: o.fill ?? C.limeSoft, p: o.p ?? 1, w: o.lw ?? 2.6, dx: 3, dy: 3 });
  text(label, x0 + (o.padX ?? 18) + (o.icon ? 22 : 0), y + (o.size || 20) * .36, { font, c: o.tc || C.ink, p: clamp(((o.p ?? 1) - .3) / .7) });
  if (o.icon === 'check' && (o.p ?? 1) > .35) check(x0 + 22, y, .55, { w: 4 });
  if (o.icon === 'dot') dot(x0 + 22, y, 6, o.dot || C.lime);
  return w;
}
function bubble(x, y, w, h, o = {}) {
  /* speech bubble, tail at tail: [tx, ty] */
  const p = o.p ?? 1; if (p <= 0) return;
  const k = E.back(clamp(p));
  const cx = x + w / 2, cy = y + h / 2;
  pop(cx, cy, k, () => {
    const r = Math.min(22, h / 2);
    const pts = SH.rect(x, y, w, h, r, 8);
    fill(pts, o.fill || C.card, { dx: 0, dy: 0 });
    if (o.shadow !== false) fill(pts, o.shadowC || C.ink, { dx: 6, dy: 6, p: .12 });
    if (o.tail) {
      const [tx, ty] = o.tail;
      const bx = clamp(tx, x + 30, x + w - 30), by = ty > y + h ? y + h : y;
      const tri = [[bx - 14, by], [tx, ty], [bx + 14, by]];
      fill(tri.concat([[bx - 14, by]]), o.fill || C.card, { dx: 0, dy: ty > y + h ? -2 : 2, amp: .3 });
      stroke(tri, { w: 3 });
    }
    stroke(pts, { w: 3 });
    if (o.text) {
      const lines = Array.isArray(o.text) ? o.text : [o.text];
      const fs = o.size || 28, lh = o.lh || fs * 1.15;
      const total = lines.length * lh;
      lines.forEach((ln, i) => text(ln, o.align === 'left' ? x + 22 : cx, cy - total / 2 + lh * (i + .78), {
        font: o.font || F.hand(fs), align: o.align === 'left' ? 'left' : 'center', c: o.tc || C.ink, p: clamp((p - .35) * 2.5 - i * .25),
      }));
    }
  });
}
function brandMark(x, y, s = 1, o = {}) {
  /* the product's logo (theme.js), popping in. x,y = centre, 64*s wide */
  const p = o.p ?? 1; if (p <= 0) return;
  const im = IMG.__logo; if (!im) return;
  const S = 64 * s;
  pop(x, y, E.back(clamp(p * 1.3)), () => {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 4 * s;
    ctx.drawImage(im, x - S / 2, y - S / 2, S, S); ctx.restore();
  });
}
const cipiMark = brandMark;
function wordmark(x, y, s = 1, o = {}) {
  /* logo + product name; x,y = centre of the logo */
  brandMark(x, y, s, o);
  text(THEME.name, x + 46 * s, y + 21 * s, { font: F.title(60 * s, 800), c: o.inv ? C.paper : C.ink, p: clamp(((o.p ?? 1) - .4) / .6), spacing: -1.5 * s });
}
/* the width of the wordmark, to centre it */
function wordmarkW(s = 1) { return 78 * s + measure(THEME.name, F.title(60 * s, 800)); }
/* the wordmark centred on cx */
function wordmarkC(cx, y, s = 1, o = {}) { wordmark(cx - wordmarkW(s) / 2 + 32 * s, y, s, o); }

/* people: x,y = centre of the head, s = scale */
function person(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const bob = Math.sin(T * 2.2 + x * .01) * 2.2 * (o.still ? 0 : 1);
  y += bob;
  const k = E.back(clamp(p * 1.4));
  pop(x, y + 80 * s, k, () => {
    const hr = 30 * s, shirt = o.shirt || C.lime, skin = o.skin || C.skin;
    // body
    const by = y + hr + 6 * s;
    const body = [[x - 34 * s, by + 92 * s], [x - 38 * s, by + 34 * s], [x - 22 * s, by + 4 * s], [x + 22 * s, by + 4 * s], [x + 38 * s, by + 34 * s], [x + 34 * s, by + 92 * s]];
    if (!o.nobody) {
      fill(body.concat([body[0]]), shirt, { dx: 4, dy: 3 });
      stroke(body, { w: 3.2 });
      // arms
      const wave = o.wave ? Math.sin(T * 7) * .35 : 0;
      if (o.arms === 'up') {
        stroke(SH.quad([x - 36 * s, by + 30 * s], [x - 66 * s, by - 4 * s], [x - 62 * s, by - 40 * s]), { w: 3.2 });
        stroke(SH.quad([x + 36 * s, by + 30 * s], [x + 66 * s, by - 4 * s], [x + 62 * s, by - 40 * s]), { w: 3.2 });
      } else if (o.arms === 'point') {
        stroke(SH.quad([x - 36 * s, by + 30 * s], [x - 48 * s, by + 60 * s], [x - 40 * s, by + 84 * s]), { w: 3.2 });
        const ax = x + 36 * s, ay = by + 30 * s, a = (o.pointA ?? -.5) + wave;
        stroke([[ax, ay], [ax + Math.cos(a) * 58 * s, ay + Math.sin(a) * 58 * s]], { w: 3.2 });
      } else if (o.arms === 'laptop' || o.laptop) {
        stroke(SH.quad([x - 36 * s, by + 30 * s], [x - 30 * s, by + 62 * s], [x - 6 * s, by + 66 * s]), { w: 3.2 });
        stroke(SH.quad([x + 36 * s, by + 30 * s], [x + 30 * s, by + 62 * s], [x + 6 * s, by + 66 * s]), { w: 3.2 });
      } else {
        stroke(SH.quad([x - 36 * s, by + 30 * s], [x - 50 * s, by + 58 * s], [x - 42 * s, by + 84 * s]), { w: 3.2 });
        stroke(SH.quad([x + 36 * s, by + 30 * s], [x + 50 * s, by + 58 * s], [x + 42 * s, by + 84 * s]), { w: 3.2 });
      }
      if (o.laptop) {
        const lx = x - 46 * s, ly = by + 40 * s;
        const lid = [[lx + 8 * s, ly + 32 * s], [lx + 18 * s, ly - 14 * s], [lx + 84 * s, ly - 14 * s], [lx + 92 * s, ly + 32 * s]];
        fill(lid.concat([lid[0]]), C.ink2, { dx: 2, dy: 2 });
        stroke(lid.concat([lid[0]]), { w: 3 });
        stroke([[lx - 4 * s, ly + 33 * s], [lx + 104 * s, ly + 33 * s]], { w: 4 });
        brandMark(lx + 50 * s, ly + 9 * s, .3 * s);
      }
    }
    // head
    const head = SH.ellipse(x, y, hr, hr * 1.04);
    fill(head, skin, { dx: 3, dy: 2 });
    // hair
    const hair = o.hair ?? 'short', hc = o.hairC || C.ink;
    if (hair === 'short') { const h = [[x - hr * 1.02, y - 2 * s], ...SH.arc(x, y - 2 * s, hr * 1.03, Math.PI, Math.PI * 2, 20), [x + hr * 1.02, y - 2 * s], [x + hr * .5, y - hr * .55], [x - hr * .2, y - hr * .4], [x - hr * 1.02, y - 2 * s]]; fill(h, hc, { dx: 0, dy: 0 }); }
    if (hair === 'long') { const h = [[x - hr * 1.05, y + hr * 1.1], [x - hr * 1.1, y - 4 * s], ...SH.arc(x, y - 3 * s, hr * 1.08, Math.PI, Math.PI * 2, 20), [x + hr * 1.1, y - 4 * s], [x + hr * 1.05, y + hr * 1.1], [x + hr * .8, y + hr * 1.1], [x + hr * .75, y - hr * .3], [x - hr * .3, y - hr * .45], [x - hr * .75, y - hr * .3], [x - hr * .8, y + hr * 1.1]]; fill(h, hc, { dx: 0, dy: 0 }); }
    if (hair === 'bun') { fill(SH.ellipse(x + 4 * s, y - hr * 1.25, hr * .42, hr * .36), hc, { dx: 0, dy: 0 }); const h = [[x - hr * 1.02, y], ...SH.arc(x, y - 2 * s, hr * 1.03, Math.PI, Math.PI * 2, 20), [x + hr * 1.02, y], [x + hr * .6, y - hr * .5], [x - hr * .5, y - hr * .5]]; fill(h, hc, { dx: 0, dy: 0 }); }
    if (hair === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; fill(SH.ellipse(x + Math.cos(a) * hr * .9, y - 6 * s + Math.sin(a) * hr * .85, hr * .34, hr * .34), hc, { dx: 0, dy: 0 }); } }
    if (hair === 'cap') { const h = [[x - hr * 1.05, y - 4 * s], ...SH.arc(x, y - 4 * s, hr * 1.05, Math.PI, Math.PI * 2, 20), [x + hr * 1.6, y - 4 * s]]; fill(h, o.capC || C.ink, { dx: 0, dy: 0 }); stroke(h, { w: 3 }); }
    stroke(head, { w: 3.2 });
    // face
    const look = o.look || 0, ex = x + look * 6 * s;
    const blink = ((T + x * .013) % 3.7) < .12 ? .15 : 1;
    if (o.mood === 'closed' || o.mood === 'sleep') {
      stroke(SH.arc(ex - 11 * s, y + 2 * s, 5 * s, .2, Math.PI - .2, 8), { w: 2.6 }); stroke(SH.arc(ex + 11 * s, y + 2 * s, 5 * s, .2, Math.PI - .2, 8), { w: 2.6 });
    } else {
      ctx.save(); ctx.translate(ex, y); ctx.scale(1, blink); dot(-11 * s, 0, 3.4 * s); dot(11 * s, 0, 3.4 * s); ctx.restore();
    }
    if (o.glasses) { stroke(SH.ellipse(ex - 11 * s, y, 9 * s, 8 * s), { w: 2.4 }); stroke(SH.ellipse(ex + 11 * s, y, 9 * s, 8 * s), { w: 2.4 }); stroke([[ex - 2 * s, y], [ex + 2 * s, y]], { w: 2.4 }); }
    const m = o.mood || 'happy';
    if (m === 'happy' || m === 'closed') stroke(SH.arc(ex, y + 8 * s, 10 * s, .35, Math.PI - .35, 12), { w: 3 });
    if (m === 'grin') { const g = SH.arc(ex, y + 6 * s, 12 * s, .1, Math.PI - .1, 14); fill(g, C.card, { dx: 0, dy: 0 }); stroke(g.concat([g[0]]), { w: 2.8 }); }
    if (m === 'wow') stroke(SH.ellipse(ex, y + 15 * s, 5 * s, 6.5 * s), { w: 2.8 });
    if (m === 'worried') { stroke(SH.arc(ex, y + 21 * s, 9 * s, Math.PI + .5, Math.PI * 2 - .5, 12), { w: 3 }); stroke([[ex - 16 * s, y - 12 * s], [ex - 6 * s, y - 9 * s]], { w: 2.4 }); stroke([[ex + 16 * s, y - 12 * s], [ex + 6 * s, y - 9 * s]], { w: 2.4 }); }
    if (m === 'flat') stroke([[ex - 7 * s, y + 14 * s], [ex + 7 * s, y + 14 * s]], { w: 3 });
    if (m === 'sleep') stroke([[ex - 6 * s, y + 14 * s], [ex + 6 * s, y + 14 * s]], { w: 3 });
    if (o.talk && Math.sin(T * 16) > 0) stroke(SH.ellipse(ex, y + 14 * s, 5 * s, 4 * s), { w: 2.6 });
    if (o.blush !== false && m !== 'worried') { dot(ex - 20 * s, y + 9 * s, 5 * s, C.pink, .55); dot(ex + 20 * s, y + 9 * s, 5 * s, C.pink, .55); }
    if (o.sweat) { const d = (T * 1.4) % 1; dot(x + hr * 1.05, y - hr * .3 + d * 18 * s, 4.5 * s, C.cyan, 1 - d); }
  });
}
function robot(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  y += Math.sin(T * 3 + 1) * 3;
  pop(x, y + 60 * s, E.back(clamp(p * 1.4)), () => {
    // antenna
    stroke([[x, y - 46 * s], [x, y - 70 * s]], { w: 3 });
    dot(x, y - 74 * s, 7 * s, Math.sin(T * 6) > 0 ? C.lime : C.limeB);
    stroke(SH.ellipse(x, y - 74 * s, 7.5 * s, 7.5 * s), { w: 2.4 });
    const head = SH.rect(x - 48 * s, y - 46 * s, 96 * s, 80 * s, 18 * s, 6);
    fill(head, o.color || C.cyanSoft); stroke(head, { w: 3.2 });
    const visor = SH.rect(x - 34 * s, y - 30 * s, 68 * s, 40 * s, 14 * s, 4);
    fill(visor, C.term, { dx: 0, dy: 0 });
    const blink = ((T + 1.3) % 3.1) < .12 ? .2 : 1;
    ctx.save(); ctx.translate(x, y - 10 * s); ctx.scale(1, blink); dot(-13 * s, 0, 6 * s, C.limeB); dot(13 * s, 0, 6 * s, C.limeB); ctx.restore();
    if (o.talk && Math.sin(T * 14) > 0) stroke([[x - 6 * s, y + 4 * s], [x + 6 * s, y + 4 * s]], { w: 3, c: C.limeB });
    // ears
    stroke([[x - 48 * s, y - 14 * s], [x - 58 * s, y - 14 * s]], { w: 5 }); stroke([[x + 48 * s, y - 14 * s], [x + 58 * s, y - 14 * s]], { w: 5 });
    if (!o.nobody) {
      const body = SH.rect(x - 34 * s, y + 40 * s, 68 * s, 56 * s, 14 * s, 4);
      fill(body, o.color || C.cyanSoft); stroke(body, { w: 3 });
      brandMark(x, y + 68 * s, .36 * s);
      stroke(SH.quad([x - 34 * s, y + 52 * s], [x - 58 * s, y + 70 * s], [x - 52 * s, y + 92 * s]), { w: 3 });
      const a = o.wave ? Math.sin(T * 7) * .4 : 0;
      stroke(SH.quad([x + 34 * s, y + 52 * s], [x + 58 * s, y + 50 * s + a * 30], [x + 60 * s, y + 24 * s + a * 40]), { w: 3 });
    }
  });
}
/* a server with a face. x,y = top-left */
function server(x, y, w = 200, h = 230, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const k = o.noPop ? 1 : E.back(clamp(p * 1.5));
  const bob = o.still ? 0 : Math.sin(T * 2 + y) * 1.5;
  y += bob;
  pop(x + w / 2, y + h, k, () => {
    const box = SH.rect(x, y, w, h, 16, 8);
    fill(box, o.fill || C.card, { dx: 0, dy: 0 });
    fill(box, C.ink, { dx: 8, dy: 8, p: .1 });
    stroke(box, { w: 3.6, double: true });
    // slots
    const slots = o.slots ?? 3;
    for (let i = 0; i < slots; i++) {
      const sy = y + h - 28 - i * 30;
      stroke([[x + 22, sy], [x + w - 64, sy]], { w: 3 });
      const on = o.leds !== false && Math.sin(T * 5 + i * 1.7 + x) > -.2;
      dot(x + w - 40, sy, 6, on ? C.lime : C.paper2); stroke(SH.ellipse(x + w - 40, sy, 7, 7, 0, Math.PI * 2.05, 16), { w: 2 });
    }
    // face
    const fy = y + 54, fx = x + w / 2, m = o.mood || 'happy';
    const blink = ((T + x * .01) % 4.1) < .12 ? .15 : 1;
    if (m === 'sleep') { stroke(SH.arc(fx - 26, fy, 9, .3, Math.PI - .3, 8), { w: 3 }); stroke(SH.arc(fx + 26, fy, 9, .3, Math.PI - .3, 8), { w: 3 }); }
    else if (m === 'dead') { cross(fx - 26, fy, .45, { c: C.ink }); cross(fx + 26, fy, .45, { c: C.ink }); }
    else { ctx.save(); ctx.translate(fx, fy); ctx.scale(1, blink); dot(-26, 0, 6.5); dot(26, 0, 6.5); if (m !== 'sad') { dot(-24, -2, 2, C.card); dot(28, -2, 2, C.card); } ctx.restore(); }
    if (m === 'happy') stroke(SH.arc(fx, fy + 10, 14, .35, Math.PI - .35, 12), { w: 3.4 });
    if (m === 'grin') { const g = SH.arc(fx, fy + 8, 17, .1, Math.PI - .1, 14); fill(g, C.redSoft, { dx: 0, dy: 0 }); stroke(g.concat([g[0]]), { w: 3 }); }
    if (m === 'sad') stroke(SH.arc(fx, fy + 30, 12, Math.PI + .5, Math.PI * 2 - .5, 12), { w: 3.4 });
    if (m === 'flat') stroke([[fx - 12, fy + 22], [fx + 12, fy + 22]], { w: 3.4 });
    if (m === 'wow') stroke(SH.ellipse(fx, fy + 24, 7, 9), { w: 3 });
    if (m === 'sleep') { stroke([[fx - 8, fy + 22], [fx + 8, fy + 22]], { w: 3 }); }
    if (m !== 'sad' && m !== 'dead') { dot(fx - 46, fy + 16, 8, C.pink, .5); dot(fx + 46, fy + 16, 8, C.pink, .5); }
    if (o.sweat) { const d = (T * 1.3) % 1; dot(x + w - 18, y + 26 + d * 24, 6, C.cyan, 1 - d); }
    if (o.label) text(o.label, x + w / 2, y + h + 34, { font: F.hand(30), align: 'center', c: C.ink2 });
  });
  if (m_zz(o)) zz(x + w - 10, y - 10);
}
function m_zz(o) { return o.mood === 'sleep' && o.zz !== false; }
function zz(x, y) { for (let i = 0; i < 3; i++) { const k = ((T * .6 + i / 3) % 1); text('z', x + k * 40, y - k * 50, { font: F.hand(22 + i * 8), alpha: Math.sin(k * Math.PI), c: C.ink2 }); } }

function browser(x, y, w, h, o = {}) {
  /* a hand-drawn browser frame with an image inside */
  const p = o.p ?? 1; if (p <= 0) return;
  const k = o.noPop ? 1 : E.back(clamp(p * 1.4));
  pop(x + w / 2, y + h / 2, k, () => {
    const bar = o.bar ?? 38;
    const box = SH.rect(x, y, w, h, 14, 8);
    fill(box, C.ink, { dx: 9, dy: 9, p: .12 });
    fill(box, o.bg || C.card, { dx: 0, dy: 0 });
    const im = IMG[o.img];
    if (im) {
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x + 2, y + bar, w - 4, h - bar - 2, [0, 0, 12, 12]); ctx.clip();
      const iw = w - 4, ih = iw * im.height / im.width;
      const sy = o.scroll ? o.scroll * Math.max(0, ih - (h - bar)) : 0;
      const zoom = o.zoom || 1, zx = o.zx ?? 0, zy = o.zy ?? 0;
      ctx.translate(x + 2, y + bar - sy);
      if (zoom !== 1) { ctx.translate(zx * iw, zy * ih); ctx.scale(zoom, zoom); ctx.translate(-zx * iw, -zy * ih); }
      ctx.drawImage(im, 0, 0, iw, ih);
      ctx.restore();
    }
    stroke([[x + 4, y + bar], [x + w - 4, y + bar]], { w: 3 });
    for (let i = 0; i < 3; i++) dot(x + 22 + i * 18, y + bar / 2, 5.5, [C.red, C.amber, C.lime][i]);
    if (o.url) {
      const uw = Math.min(w * .5, measure(o.url, F.mono(15)) + 30);
      const ux = x + w / 2 - uw / 2;
      shape(SH.rect(ux, y + 8, uw, bar - 16, 9, 3), { fill: C.paper2, w: 2, dx: 0, dy: 0 });
      text(o.url, x + w / 2, y + bar / 2 + 5, { font: F.mono(15), align: 'center', c: C.ink2 });
    }
    stroke(box, { w: 3.6 });
  });
}
function terminal(x, y, w, h, o = {}) {
  /* lines: [{c:'cmd', p:'prompt'} | {o:'output', col}]; chars: number of characters typed in total */
  const p = o.p ?? 1; if (p <= 0) return;
  const k = o.noPop ? 1 : E.back(clamp(p * 1.4));
  pop(x + w / 2, y + h / 2, k, () => {
    const box = SH.rect(x, y, w, h, 14, 8);
    fill(box, C.ink, { dx: 9, dy: 9, p: .14 });
    fill(box, C.term, { dx: 0, dy: 0 });
    for (let i = 0; i < 3; i++) dot(x + 22 + i * 18, y + 20, 5.5, ['#F4776B', '#F0B35A', '#A3E635'][i]);
    if (o.title) text(o.title, x + w / 2, y + 26, { font: F.mono(14), align: 'center', c: C.termDim });
    stroke(box, { w: 3.6 });
    const fs = o.size || 20, lh = fs * 1.55;
    let left = o.chars ?? 1e9, row = 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 8, y + 40, w - 16, h - 48); ctx.clip();
    const lines = o.lines || [];
    // scroll so that the last visible row stays in the box
    let shown = 0, tmp = left;
    for (const ln of lines) { if (tmp <= 0) break; shown++; tmp -= (ln.c || ln.o || '').length + (ln.c ? 8 : 2); }
    const maxRows = Math.floor((h - 60) / lh), off = Math.max(0, shown - maxRows);
    lines.forEach((ln, i) => {
      if (left <= 0) return;
      const yy = y + 52 + fs + (i - off) * lh;
      const s = ln.c ?? ln.o ?? '';
      const n = ln.c != null ? Math.min(s.length, left) : (left > 0 ? s.length : 0);
      left -= s.length + (ln.c != null ? 8 : 2);
      if (i < off) return;
      let xx = x + 22;
      if (ln.c != null) {
        if (ctx === EV.ctx) { const tk = Math.round(x) + ',' + Math.round(y) + ':' + i; EV.keys += Math.max(0, n - (EV.typed[tk] || 0)); EV.typed[tk] = n; }
        const pr = (ln.p ?? THEME.prompt ?? 'you@laptop:~$') + ' ';
        text(pr, xx, yy, { font: F.mono(fs, 700), c: C.limeB });
        xx += measure(pr, F.mono(fs, 700));
        text(s.slice(0, n), xx, yy, { font: F.mono(fs), c: '#F2F4F1' });
        if (n < s.length || (i === lines.length - 1 && Math.sin(T * 8) > 0)) {
          const cw = measure(s.slice(0, n), F.mono(fs));
          ctx.fillStyle = C.limeB; ctx.fillRect(xx + cw + 2, yy - fs * .85, fs * .55, fs);
        }
      } else {
        const col = ln.col || C.termText;
        if (ln.ok) { text('✓ ', xx, yy, { font: F.mono(fs, 700), c: '#86EFAC' }); xx += measure('✓ ', F.mono(fs, 700)); }
        text(s, xx, yy, { font: F.mono(fs), c: col });
      }
      row++;
    });
    ctx.restore();
  });
}
/* the number of characters a terminal shows at time t, typing at cps from a */
const typed = (t, a, cps = 28) => Math.max(0, (t - a) * cps);

function cloud(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const bumps = [[-66, 8, 36], [-30, -20, 40], [14, -34, 46], [56, -12, 38], [82, 10, 30]].map(([bx, by, r]) => [x + bx * s, y + by * s, r * s]);
    const x0 = bumps[0][0] - bumps[0][2], x1 = bumps[4][0] + bumps[4][2], yb = y + 32 * s;
    const pts = [[x0 + 6 * s, yb]];
    for (let i = 0; i <= 80; i++) {
      const xx = lerp(x0, x1, i / 80);
      let yy = yb;
      for (const [bx, by, r] of bumps) if (Math.abs(xx - bx) < r) yy = Math.min(yy, by - Math.sqrt(r * r - (xx - bx) * (xx - bx)));
      pts.push([xx, Math.min(yy, yb)]);
    }
    pts.push([x1 - 6 * s, yb]); pts.push([x0 + 6 * s, yb]);
    fill(pts, o.fill || C.card, { dx: 5, dy: 5 });
    stroke(pts, { w: 3.2 });
    if (o.label) text(o.label, x + 8 * s, y + 18 * s, { font: o.font || F.title(26 * s, 800), align: 'center', c: o.tc || C.ink });
  });
}
function lock(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const open = o.open ?? 0;
    stroke(SH.arc(x + open * 22 * s, y - 22 * s - open * 10 * s, 20 * s, Math.PI, Math.PI * 2, 16).concat([[x + 20 * s + open * 22 * s, y - 2 * s - open * 10 * s]]).reverse().concat([]), { w: 5 * Math.min(1, s * 1.2) });
    stroke([[x - 20 * s, y - 22 * s], [x - 20 * s, y - 4 * s]], { w: 5 * Math.min(1, s * 1.2) });
    const b = SH.rect(x - 32 * s, y - 6 * s, 64 * s, 50 * s, 9 * s, 4);
    fill(b, o.fill || C.lime); stroke(b, { w: 3.4 });
    dot(x, y + 14 * s, 5 * s); stroke([[x, y + 16 * s], [x, y + 28 * s]], { w: 4 });
  });
}
function shield(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const pts = [[x, y - 70 * s], [x + 56 * s, y - 50 * s], ...SH.quad([x + 56 * s, y - 50 * s], [x + 60 * s, y + 40 * s], [x, y + 74 * s]).slice(1), ...SH.quad([x, y + 74 * s], [x - 60 * s, y + 40 * s], [x - 56 * s, y - 50 * s]).slice(1), [x, y - 70 * s]];
    fill(pts, o.fill || C.lime);
    if (o.hatch) hatch(pts, { c: C.limeInk, gap: 11, alpha: .35 });
    stroke(pts, { w: 4 * Math.min(1.2, s), double: true });
    if (o.check !== false) check(x, y + 2 * s, 1.5 * s, { p: o.checkP ?? 1, c: C.ink, w: 7 });
    if (o.label) text(o.label, x, y + 12 * s, { font: F.title(26 * s, 800), align: 'center' });
  });
}
function earc(cx, cy, rx, ry, a0, a1, n = 24) { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
function db(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const w = 56 * s, h = 76 * s, ry = w * .34, yt = y - h / 2, yb = y + h / 2;
    const body = [[x - w, yt], [x - w, yb], ...earc(x, yb, w, ry, Math.PI, 0), [x + w, yt], ...earc(x, yt, w, ry, 0, Math.PI)];
    fill(body, o.fill || C.blueSoft, { dx: 4, dy: 3 });
    stroke([[x - w, yt], [x - w, yb], ...earc(x, yb, w, ry, Math.PI, 0), [x + w, yt]], { w: 3.2 });
    stroke(earc(x, y, w, ry, Math.PI, 0), { w: 2.4 });
    const top = earc(x, yt, w, ry, 0, Math.PI * 2.04, 36);
    fill(top, o.top || C.card, { dx: 0, dy: 0 }); stroke(top, { w: 3.2 });
    if (o.label) text(o.label, x, yb + ry + 34 * s, { font: F.hand(28 * s), align: 'center', c: C.ink2 });
  });
}
function doc(x, y, w, h, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h / 2, E.back(clamp(p * 1.4)), () => {
    const f = 22;
    const pts = [[x, y], [x + w - f, y], [x + w, y + f], [x + w, y + h], [x, y + h], [x, y]];
    fill(pts, o.fill || C.card); stroke(pts, { w: 3.2 }); stroke([[x + w - f, y], [x + w - f, y + f], [x + w, y + f]], { w: 2.6 });
    if (o.title) text(o.title, x + 16, y + 34, { font: F.mono(16, 700), c: C.ink });
    const n = o.lines ?? 4;
    for (let i = 0; i < n; i++) stroke([[x + 16, y + (o.title ? 58 : 30) + i * 20], [x + 16 + (w - 40) * (.5 + .5 * Math.abs(ihash(i, 3, 1))), y + (o.title ? 58 : 30) + i * 20]], { w: 2.4, c: C.muted });
  });
}
function gear(x, y, r, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const a0 = (o.rot ?? T) * (o.speed ?? 1);
  const pts = [];
  const n = o.teeth || 9;
  for (let i = 0; i <= n * 4; i++) {
    const a = a0 + (i / (n * 4)) * Math.PI * 2, q = i % 4;
    const rr = q === 1 || q === 2 ? r : r * .78;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  pop(x, y, E.back(clamp(p * 1.4)), () => { fill(pts, o.fill || C.amberSoft); stroke(pts, { w: 3 }); stroke(SH.ellipse(x, y, r * .32, r * .32), { w: 3 }); });
}
function moon(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const R = 50 * s, r = 42 * s, ox = x + 30 * s, oy = y - 18 * s, n = 140;
    let outer = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; outer.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); }
    const keep = outer.map(([px, py]) => Math.hypot(px - ox, py - oy) > r);
    let st = keep.findIndex((k, i) => k && !keep[(i - 1 + n) % n]);
    const arc = []; for (let i = 0; i < n; i++) { const j = (st + i) % n; if (keep[j]) arc.push(outer[j]); else break; }
    const a0 = Math.atan2(arc[arc.length - 1][1] - oy, arc[arc.length - 1][0] - ox), a1 = Math.atan2(arc[0][1] - oy, arc[0][0] - ox);
    let a2 = a1; while (a2 > a0) a2 -= Math.PI * 2;
    const inner = []; for (let i = 0; i <= 40; i++) inner.push([ox + Math.cos(lerp(a0, a2, i / 40)) * r, oy + Math.sin(lerp(a0, a2, i / 40)) * r]);
    let pts = arc.concat(inner.filter(([px, py]) => Math.hypot(px - x, py - y) <= R + 1));
    if (pts.length < 10) pts = arc.concat(inner);
    pts.push(arc[0]);
    fill(pts, C.amber); stroke(pts, { w: 3.2 });
  });
}
function bug(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const wig = Math.sin(T * 18) * 4;
    for (let i = -1; i <= 1; i++) { stroke([[x - 18 * s, y + i * 12 * s], [x - 36 * s, y + i * 14 * s + wig]], { w: 3 }); stroke([[x + 18 * s, y + i * 12 * s], [x + 36 * s, y + i * 14 * s - wig]], { w: 3 }); }
    const b = SH.ellipse(x, y + 4 * s, 22 * s, 28 * s); fill(b, C.red); stroke(b, { w: 3.2 });
    stroke([[x, y - 20 * s], [x, y + 30 * s]], { w: 2.4 });
    const hd = SH.ellipse(x, y - 28 * s, 13 * s, 11 * s); fill(hd, C.ink, { dx: 0, dy: 0 });
    stroke([[x - 6 * s, y - 36 * s], [x - 14 * s, y - 50 * s]], { w: 2.6 }); stroke([[x + 6 * s, y - 36 * s], [x + 14 * s, y - 50 * s]], { w: 2.6 });
    dot(x - 5 * s, y - 29 * s, 2.6 * s, C.card); dot(x + 5 * s, y - 29 * s, 2.6 * s, C.card);
  });
}
function thief(x, y, s = 1, o = {}) {
  /* a little burglar with a mask */
  person(x, y, s, { ...o, shirt: o.shirt || C.ink2, hair: 'cap', capC: C.ink, mood: o.mood || 'grin', blush: false });
  if ((o.p ?? 1) > .5) {
    const mask = SH.rect(x - 30 * s, y - 10 * s, 60 * s, 18 * s, 8 * s, 2);
    fill(mask, C.ink, { dx: 0, dy: 0 });
    dot(x - 11 * s, y - 1 * s, 3.4 * s, C.card); dot(x + 11 * s, y - 1 * s, 3.4 * s, C.card);
  }
}
function bell(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const sw = o.ring ? Math.sin(T * 18) * .25 : 0;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    ctx.save(); ctx.translate(x, y - 30 * s); ctx.rotate(sw); ctx.translate(-x, -(y - 30 * s));
    const pts = [[x - 40 * s, y + 24 * s], ...SH.quad([x - 30 * s, y + 10 * s], [x - 34 * s, y - 34 * s], [x, y - 36 * s]), ...SH.quad([x, y - 36 * s], [x + 34 * s, y - 34 * s], [x + 30 * s, y + 10 * s]), [x + 40 * s, y + 24 * s], [x - 40 * s, y + 24 * s]];
    fill(pts, o.fill || C.amber); stroke(pts, { w: 3.2 });
    dot(x, y + 32 * s, 8 * s); stroke([[x, y - 36 * s], [x, y - 46 * s]], { w: 3 });
    ctx.restore();
    if (o.ring && ctx === EV.ctx) ev('ring', Math.round(x), x);
    if (o.ring) { stroke(SH.arc(x, y - 6 * s, 60 * s, -2.6, -2.1, 8), { w: 3 }); stroke(SH.arc(x, y - 6 * s, 60 * s, -1.0, -.5, 8), { w: 3 }); }
  });
}
function envelope(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const b = SH.rect(x - 50 * s, y - 32 * s, 100 * s, 64 * s, 6 * s, 3);
    fill(b, o.fill || C.card); stroke(b, { w: 3 });
    stroke([[x - 48 * s, y - 30 * s], [x, y + 6 * s], [x + 48 * s, y - 30 * s]], { w: 3 });
    if (o.seal) { dot(x, y + 6 * s, 13 * s, C.red); check(x, y + 6 * s, .4 * s, { c: C.card, w: 3 }); }
  });
}
function key(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.translate(-x, -y);
    const ring = SH.ellipse(x - 30 * s, y, 18 * s, 18 * s); fill(ring, o.fill || C.amber); stroke(ring, { w: 3.2 });
    stroke([[x - 12 * s, y], [x + 40 * s, y]], { w: 5 }); stroke([[x + 28 * s, y], [x + 28 * s, y + 12 * s]], { w: 4.5 }); stroke([[x + 38 * s, y], [x + 38 * s, y + 9 * s]], { w: 4.5 });
    ctx.restore();
  });
}
function stamp(x, y, label, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  if (p < .35 && ctx === EV.ctx) ev('stamp', label, x);
  const k = p < 1 ? lerp(2.2, 1, E.out(p)) : 1;
  ctx.save(); ctx.globalAlpha *= clamp(p * 3); ctx.translate(x, y); ctx.rotate(o.rot ?? -.14); ctx.scale(k, k); ctx.translate(-x, -y);
  const font = o.font || F.title(o.size || 26, 800), w = measure(label, font) + 40, h = (o.size || 26) * 2;
  const col = o.c || C.limeInk;
  stroke(SH.rect(x - w / 2, y - h / 2, w, h, 8, 4), { w: 4, c: col }); stroke(SH.rect(x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12, 5, 3), { w: 2, c: col });
  text(label, x, y + (o.size || 26) * .36, { font, align: 'center', c: col, spacing: 1 });
  ctx.restore();
}
function cursor(x, y, o = {}) {
  const pts = [[x, y], [x, y + 34], [x + 9, y + 26], [x + 16, y + 40], [x + 22, y + 37], [x + 15, y + 23], [x + 27, y + 23], [x, y]];
  fill(pts, C.card, { dx: 0, dy: 0 }); stroke(pts, { w: 2.8 });
  if (o.click != null && o.click > 0 && o.click < 1) { const r = 10 + o.click * 30; stroke(SH.ellipse(x, y, r, r), { w: 3, c: C.lime, alpha: 1 - o.click }); }
}
function folder(x, y, w, h, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h / 2, E.back(clamp(p * 1.4)), () => {
    const pts = [[x, y + 12], [x, y], [x + w * .38, y], [x + w * .46, y + 12], [x + w, y + 12], [x + w, y + h], [x, y + h], [x, y + 12]];
    fill(pts, o.fill || C.amberSoft); stroke(pts, { w: 3.2 });
    if (o.label) text(o.label, x + w / 2, y + h / 2 + 16, { font: o.font || F.mono(20, 700), align: 'center' });
  });
}
function clock(x, y, r, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const c = SH.ellipse(x, y, r, r); fill(c, o.fill || C.card); stroke(c, { w: 3.4 });
    const a = o.angle ?? T * 2;
    stroke([[x, y], [x + Math.cos(a - Math.PI / 2) * r * .7, y + Math.sin(a - Math.PI / 2) * r * .7]], { w: 4 });
    stroke([[x, y], [x + Math.cos(a / 12 - Math.PI / 2) * r * .45, y + Math.sin(a / 12 - Math.PI / 2) * r * .45]], { w: 4.5 });
    dot(x, y, 4);
  });
}
function table(x, y, w) { stroke([[x, y], [x + w, y]], { w: 4 }); stroke([[x + 30, y], [x + 24, y + 90]], { w: 3.4 }); stroke([[x + w - 30, y], [x + w - 24, y + 90]], { w: 3.4 }); }
function plant(x, y, s = 1) {
  const pot = [[x - 20 * s, y], [x + 20 * s, y], [x + 15 * s, y + 34 * s], [x - 15 * s, y + 34 * s], [x - 20 * s, y]];
  fill(pot, C.amber); stroke(pot, { w: 3 });
  const sw = Math.sin(T * 2) * 3;
  for (const [a, l] of [[-.5, 40], [0, 52], [.5, 40]]) { const tx = x + Math.sin(a) * l * s + sw, ty = y - Math.cos(a) * l * s; const leaf = SH.ellipse((x + tx) / 2, (y + ty) / 2, 9 * s, l * s / 2.1, 0, Math.PI * 2.02, 20).map(([px, py]) => { const dx = px - (x + tx) / 2, dy = py - (y + ty) / 2; return [(x + tx) / 2 + dx * Math.cos(a) - dy * Math.sin(a), (y + ty) / 2 + dx * Math.sin(a) + dy * Math.cos(a)]; }); fill(leaf, C.lime); stroke(leaf, { w: 2.6 }); }
}
/* an app cell: rounded square with a label and type */
function cell(x, y, w, h, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h / 2, E.back(clamp(p * 1.4)), () => {
    const b = SH.rect(x, y, w, h, 14, 6);
    fill(b, o.fill || C.limeSoft);
    if (o.hatch) hatch(b, { c: o.hatchC || C.limeInk, gap: 12, alpha: .25 });
    stroke(b, { w: 3.2, c: o.c });
    if (o.name) text(o.name, x + w / 2, y + h / 2 + (o.type ? -2 : 10), { font: F.title(o.size || 26, 800), align: 'center' });
    if (o.type) text(o.type, x + w / 2, y + h / 2 + 28, { font: F.hand(o.tsize || 26), align: 'center', c: C.ink2 });
    if (o.status === 'live') { dot(x + w - 20, y + 20, 7, C.lime); stroke(SH.ellipse(x + w - 20, y + 20, 8, 8, 0, 6.5, 14), { w: 2 }); }
    if (o.status === 'build') { const a = T * 6; stroke(SH.arc(x + w - 20, y + 20, 9, a, a + 4.2, 14), { w: 3, c: C.amber }); }
    if (o.lockP) lock(x + 22, y + 26, .38, { p: o.lockP });
  });
}


/* ------------------------------------------------------------------ more props */
function bricks(x, y, w, h, o = {}) {
  /* a brick wall with openings: o.doors = [{y, h, label}] */
  const p = o.p ?? 1; if (p <= 0) return;
  const bh = 26, bw = w / 2;
  const doors = o.doors || [];
  const inDoor = (yy) => doors.find((d) => yy >= d.y - 2 && yy < d.y + d.h);
  for (let r = 0; r * bh < h * p; r++) {
    const yy = y + r * bh;
    if (inDoor(yy)) continue;
    const off = r % 2 ? bw / 2 : 0;
    for (let c = -1; c < 3; c++) {
      const x0 = Math.max(x, x + c * bw + off), x1 = Math.min(x + w, x + (c + 1) * bw + off);
      if (x1 - x0 < 6) continue;
      shape(SH.rect(x0, yy, x1 - x0, bh, 3, 2), { fill: o.fill || '#E9A48A', w: 2.4, dx: 0, dy: 0 });
    }
  }
  for (const d of doors) {
    if (d.label) text(d.label, x + w / 2, d.y + d.h / 2 + 10, { font: F.mono(22, 700), align: 'center', c: d.closed ? C.muted : C.limeInk, p: clamp(p * 2 - 1) });
    if (d.closed) { shape(SH.rect(x + 4, d.y + 2, w - 8, d.h - 4, 4, 2), { fill: C.paper2, w: 2.6, dx: 0, dy: 0 }); lock(x + w / 2, d.y + d.h / 2 + 2, .42); }
  }
}
function safe(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const b = SH.rect(x - 90 * s, y - 80 * s, 180 * s, 160 * s, 14 * s, 6);
    fill(b, o.fill || C.paper2, { dx: 7, dy: 7 }); stroke(b, { w: 3.6, double: true });
    const d = SH.rect(x - 72 * s, y - 62 * s, 144 * s, 124 * s, 10 * s, 4); stroke(d, { w: 2.6 });
    const dial = SH.ellipse(x - 6 * s, y, 30 * s, 30 * s); fill(dial, C.card, { dx: 0, dy: 0 }); stroke(dial, { w: 3 });
    const a = o.spin != null ? o.spin : 0;
    for (let i = 0; i < 8; i++) { const aa = a + i * Math.PI / 4; stroke([[x - 6 * s + Math.cos(aa) * 22 * s, y + Math.sin(aa) * 22 * s], [x - 6 * s + Math.cos(aa) * 28 * s, y + Math.sin(aa) * 28 * s]], { w: 2 }); }
    dot(x - 6 * s, y, 6 * s);
    stroke([[x + 48 * s, y - 24 * s], [x + 48 * s, y + 24 * s]], { w: 6 });
    if (o.label) text(o.label, x, y + 112 * s, { font: F.title(26 * s, 800), align: 'center' });
  });
}
function toggle(x, y, on, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const w = 76, h = 40, k = clamp(on);
    const b = SH.rect(x - w / 2, y - h / 2, w, h, h / 2, 4);
    fill(b, k > .5 ? C.lime : C.paper2, { dx: 0, dy: 0 }); stroke(b, { w: 3 });
    const kx = lerp(x - w / 2 + h / 2, x + w / 2 - h / 2, E.inOut(k));
    const kn = SH.ellipse(kx, y, 14, 14); fill(kn, C.card, { dx: 0, dy: 0 }); stroke(kn, { w: 2.6 });
    if (o.label) text(o.label, x + w / 2 + 16, y + 10, { font: o.font || F.title(28, 800) });
  });
}
function house(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const body = SH.rect(x - 50 * s, y - 30 * s, 100 * s, 80 * s, 6, 3);
    fill(body, o.fill || C.card); stroke(body, { w: 3 });
    const roof = [[x - 64 * s, y - 26 * s], [x, y - 78 * s], [x + 64 * s, y - 26 * s], [x - 64 * s, y - 26 * s]];
    fill(roof, o.roof || C.red); stroke(roof, { w: 3 });
    stroke(SH.rect(x - 14 * s, y + 12 * s, 28 * s, 38 * s, 3, 2), { w: 2.6 });
    if (o.label) text(o.label, x, y + 90 * s, { font: F.hand(30 * s), align: 'center', c: C.ink2 });
  });
}
function building(x, y, w, h, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h, E.back(clamp(p * 1.3)), () => {
    const b = SH.rect(x, y, w, h, 8, 4); fill(b, o.fill || C.card); stroke(b, { w: 3.4, double: true });
    const cols = Math.floor((w - 30) / 46), rows = Math.floor((h - 90) / 52);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const wx = x + 22 + c * 46, wy = y + 60 + r * 52; shape(SH.rect(wx, wy, 28, 32, 3, 2), { fill: (r + c) % 3 ? C.cyanSoft : C.amberSoft, w: 2.2, dx: 0, dy: 0 }); }
    stroke(SH.rect(x + w / 2 - 20, y + h - 52, 40, 52, 4, 2), { w: 2.8 });
    if (o.sign) { shape(SH.rect(x + 14, y + 12, w - 28, 34, 6, 3), { fill: C.lime, w: 2.6, dx: 0, dy: 0 }); text(o.sign, x + w / 2, y + 37, { font: F.title(22, 800), align: 'center' }); }
  });
}
function phone(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const b = SH.rect(x - 34 * s, y - 60 * s, 68 * s, 120 * s, 12 * s, 4); fill(b, C.card); stroke(b, { w: 3.2 });
    stroke([[x - 10 * s, y + 48 * s], [x + 10 * s, y + 48 * s]], { w: 3 });
    if (o.code) text(o.code, x, y + 6 * s, { font: F.mono(17 * s, 700), align: 'center' });
    if (o.label) text(o.label, x, y - 26 * s, { font: F.title(14 * s, 700), align: 'center', c: C.muted });
  });
}
function stopSign(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pts.push([x + Math.cos(a) * 60 * s, y + Math.sin(a) * 60 * s]); }
    fill(pts, C.red); stroke(pts, { w: 3.6, double: true });
    text(o.label || 'BLOCKED', x, y + 9 * s, { font: F.title(19 * s, 800), align: 'center', c: C.card });
  });
}
function priceTag(x, y, label, price, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const w = o.w || 230, h = 110;
    const pts = [[x - w / 2 + 30, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2 + 30, y + h / 2], [x - w / 2, y], [x - w / 2 + 30, y - h / 2]];
    fill(pts, o.fill || C.card); stroke(pts, { w: 3.2 }); stroke(SH.ellipse(x - w / 2 + 34, y, 7, 7), { w: 2.6 });
    text(label, x + 22, y - 14, { font: F.title(22, 700), align: 'center', c: C.ink2 });
    text(price, x + 22, y + 28, { font: F.title(o.ps || 34, 800), align: 'center', c: o.pc || C.ink });
    if (o.crossP) { stroke([[x - w / 2 + 6, y + h / 2 - 6], [x + w / 2 - 4, y - h / 2 + 8]], { p: o.crossP, w: 6, c: C.red }); }
  });
}
function ledger(x, y, entries, o = {}) {
  /* hash-chained blocks in a row: entries [{t, s}] */
  const p = o.p ?? 1; if (p <= 0) return;
  const bw = o.bw || 220, bh = o.bh || 120, gap = o.gap || 54;
  entries.forEach((e, i) => {
    const k = clamp(p * entries.length - i);
    if (k <= 0) return;
    const bx = x + i * (bw + gap);
    pop(bx + bw / 2, y + bh / 2, E.back(k), () => {
      shape(SH.rect(bx, y, bw, bh, 12, 5), { fill: e.fill || C.card, w: 3, dx: 5, dy: 5 });
      text(e.t, bx + 16, y + 36, { font: F.mono(18, 700) });
      text(e.s, bx + 16, y + 68, { font: F.hand(28), c: C.ink2 });
      if (e.u) text(e.u, bx + 16, y + 98, { font: F.mono(14), c: C.muted });
    });
    if (i && k > .3) { const lx = bx - gap; stroke(SH.ellipse(lx + gap * .35, y + bh / 2, 15, 9), { w: 3 }); stroke(SH.ellipse(lx + gap * .65, y + bh / 2, 15, 9), { w: 3 }); }
  });
}
function laptop(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const lid = SH.rect(x - 60 * s, y - 80 * s, 120 * s, 78 * s, 8, 3);
    fill(lid, o.screen || C.term, { dx: 0, dy: 0 }); stroke(lid, { w: 3 });
    stroke([[x - 78 * s, y], [x + 78 * s, y]], { w: 5 });
    if (o.label) text(o.label, x, y - 34 * s, { font: F.mono(15 * s, 700), align: 'center', c: C.limeB });
  });
}
function coin(x, y, s = 1, o = {}) {
  const c = SH.ellipse(x, y, 30 * s, 30 * s); fill(c, C.amber); stroke(c, { w: 3 }); text(o.label || '$', x, y + 11 * s, { font: F.title(28 * s, 800), align: 'center' });
}
function thumb(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const pts = [[x - 20 * s, y - 2 * s], [x - 6 * s, y - 10 * s], [x, y - 36 * s], [x + 10 * s, y - 34 * s], [x + 10 * s, y - 12 * s], [x + 32 * s, y - 12 * s], [x + 30 * s, y + 26 * s], [x - 20 * s, y + 26 * s], [x - 20 * s, y - 2 * s]];
    fill(pts, C.amber); stroke(pts, { w: 3 });
    const cuff = SH.rect(x - 38 * s, y - 6 * s, 18 * s, 36 * s, 3, 2); fill(cuff, C.lime); stroke(cuff, { w: 3 });
  });
}
function branch(x, y, s = 1, o = {}) {
  stroke([[x, y + 40 * s], [x, y - 40 * s]], { w: 3.4 }); stroke(SH.quad([x, y + 20 * s], [x + 34 * s, y + 10 * s], [x + 34 * s, y - 24 * s]), { w: 3.4 });
  for (const [a, b] of [[x, y + 44 * s], [x, y - 44 * s], [x + 34 * s, y - 28 * s]]) { const c = SH.ellipse(a, b, 9 * s, 9 * s); fill(c, C.lime, { dx: 0, dy: 0 }); stroke(c, { w: 2.6 }); }
}


/* ------------------------------------------------------------------ props for the docs sites (charts, radar, cards…) */
function chart(x, y, w, h, o = {}) {
  /* a hand-drawn line chart: o.pts = values 0..1, o.p draws it left to right, o.fill under the line */
  const p = o.p ?? 1; if (p <= 0) return;
  const v = o.pts || [.3, .45, .4, .6, .55, .75, .7, .9];
  stroke([[x, y], [x, y + h], [x + w, y + h]], { w: 3, p: clamp(p * 3) });
  const pts = v.map((k, i) => [x + 14 + (w - 28) * i / (v.length - 1), y + h - 10 - (h - 24) * k]);
  const n = Math.max(2, Math.ceil(pts.length * clamp(p * 1.3 - .3)));
  if (p > .3) {
    const q = pts.slice(0, n);
    if (o.fill !== false) fill(q.concat([[q[q.length - 1][0], y + h], [q[0][0], y + h]]), o.fill || C.limeSoft, { dx: 0, dy: 0, p: .9 });
    stroke(q, { w: o.w ?? 4.2, c: o.c || C.limeInk });
    q.forEach(([px, py], i) => { if (o.dots !== false && i === q.length - 1) dot(px, py, 6.5, o.c || C.limeInk); });
  }
}
function bars(x, y, w, h, vals, o = {}) {
  /* hand-drawn bars growing from the base; vals 0..1 */
  const p = o.p ?? 1; if (p <= 0) return;
  const n = vals.length, gap = o.gap ?? 10, bw = (w - gap * (n - 1)) / n;
  vals.forEach((k, i) => {
    const kk = E.out(clamp(p * 1.6 - i * (.6 / n)));
    if (kk <= 0) return;
    const bh = Math.max(4, h * k * kk), bx = x + i * (bw + gap);
    shape(SH.rect(bx, y + h - bh, bw, bh, 4, 2), { fill: (o.colors && o.colors[i]) || o.fill || C.lime, w: 2.4, dx: 0, dy: 0 });
  });
  stroke([[x - 6, y + h], [x + w + 6, y + h]], { w: 3 });
}
function donut(x, y, r, parts, o = {}) {
  /* parts: [[fraction, colour]] */
  const p = o.p ?? 1; if (p <= 0) return;
  let a = -Math.PI / 2;
  const tot = clamp(p) * Math.PI * 2;
  for (const [f, col] of parts) {
    const a1 = Math.min(a + f * Math.PI * 2, -Math.PI / 2 + tot);
    if (a1 > a) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = r * .42; ctx.beginPath(); ctx.arc(x, y, r * .79, a, a1); ctx.stroke(); ctx.restore(); }
    a += f * Math.PI * 2;
  }
  stroke(SH.ellipse(x, y, r, r), { w: 3, p: clamp(p * 1.5) }); stroke(SH.ellipse(x, y, r * .58, r * .58), { w: 2.6, p: clamp(p * 1.5) });
}
function radar(x, y, r, o = {}) {
  /* a radar screen with a sweeping beam and blips: o.blips [[angle, dist, colour]] */
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.3)), () => {
    const c = SH.ellipse(x, y, r, r); fill(c, o.fill || C.term, { dx: 6, dy: 6 }); fill(c, o.fill || C.term, { dx: 0, dy: 0 });
    for (const k of [.33, .66]) stroke(SH.ellipse(x, y, r * k, r * k), { w: 1.8, c: C.limeB, alpha: .45 });
    stroke([[x - r, y], [x + r, y]], { w: 1.4, c: C.limeB, alpha: .35 }); stroke([[x, y - r], [x, y + r]], { w: 1.4, c: C.limeB, alpha: .35 });
    const a = (o.angle ?? T * 2.2);
    ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r - 3, a - .7, a); ctx.closePath();
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, C.limeB);
    ctx.globalAlpha = .45; ctx.fillStyle = g; ctx.fill(); ctx.restore();
    stroke([[x, y], [x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4)]], { w: 3, c: C.limeB });
    (o.blips || []).forEach(([ba, bd, col], i) => {
      const seen = ((a - ba) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const glow = clamp(1 - seen / 4);
      if ((o.blipP ?? 1) > i / (o.blips.length)) dot(x + Math.cos(ba) * r * bd, y + Math.sin(ba) * r * bd, 7 + glow * 4, col || C.red, .5 + glow * .5);
    });
    stroke(c, { w: 3.6, double: true });
  });
}
function globe(x, y, r, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.3)), () => {
    const c = SH.ellipse(x, y, r, r); fill(c, o.fill || C.cyanSoft); stroke(c, { w: 3.4 });
    stroke(SH.ellipse(x, y, r * .45, r, 0, Math.PI * 2.02, 40), { w: 2.4 });
    stroke([[x - r, y], [x + r, y]], { w: 2.4 }); stroke(SH.arc(x, y + r * 1.1, r * 1.25, -2.1, -1.04, 20), { w: 2.2 }); stroke(SH.arc(x, y - r * 1.1, r * 1.25, 1.04, 2.1, 20), { w: 2.2 });
  });
}
function cookie(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const c = SH.ellipse(x, y, 46 * s, 44 * s); fill(c, o.fill || '#E8B877'); stroke(c, { w: 3.2 });
    for (const [a, b] of [[-16, -14], [14, -6], [-6, 16], [20, 20], [-24, 8]]) dot(x + a * s, y + b * s, 5 * s, '#6B3F1F');
  });
}
function card(x, y, w, h, o = {}) {
  /* a UI card: o.title, o.lines (count of grey lines), o.badge [label, fill], o.fill */
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h / 2, E.back(clamp(p * 1.4)), () => {
    shape(SH.rect(x, y, w, h, 12, 5), { fill: o.fill || C.card, w: 3, dx: 6, dy: 6 });
    let ty = y + 36;
    if (o.title) { text(o.title, x + 18, ty, { font: o.font || F.title(o.size || 22, 800) }); ty += 22; }
    if (o.sub) { text(o.sub, x + 18, ty + 6, { font: F.mono(15), c: C.muted }); ty += 22; }
    const n = o.lines ?? 0;
    for (let i = 0; i < n; i++) stroke([[x + 18, ty + 10 + i * 18], [x + 18 + (w - 50) * (.45 + .5 * Math.abs(ihash(i, x | 0, 2))), ty + 10 + i * 18]], { w: 2.4, c: C.muted, alpha: .7 });
    if (o.badge) chip(x + w - 16, y + 30, o.badge[0], { size: 15, h: 26, padX: 10, fill: o.badge[1] || C.limeSoft, p: 1, align: 'right' });
  });
}
function hourglass(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const k = clamp(o.sand ?? ((T * .3) % 1));
    const top = [[x - 30 * s, y - 44 * s], [x + 30 * s, y - 44 * s], [x + 4 * s, y], [x - 4 * s, y], [x - 30 * s, y - 44 * s]];
    const bot = [[x - 4 * s, y], [x + 4 * s, y], [x + 30 * s, y + 44 * s], [x - 30 * s, y + 44 * s], [x - 4 * s, y]];
    fill([[x - 30 * s * (1 - k), y - 44 * s * (1 - k)], [x + 30 * s * (1 - k), y - 44 * s * (1 - k)], [x, y], [x - 30 * s * (1 - k), y - 44 * s * (1 - k)]], C.amber, { dx: 0, dy: 0 });
    fill([[x - 30 * s * k, y + 44 * s - 30 * s * k], [x + 30 * s * k, y + 44 * s - 30 * s * k], [x + 30 * s, y + 44 * s], [x - 30 * s, y + 44 * s]], C.amber, { dx: 0, dy: 0 });
    stroke(top, { w: 3 }); stroke(bot, { w: 3 });
    stroke([[x - 40 * s, y - 46 * s], [x + 40 * s, y - 46 * s]], { w: 5 }); stroke([[x - 40 * s, y + 46 * s], [x + 40 * s, y + 46 * s]], { w: 5 });
  });
}
function magnifier(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y, E.back(clamp(p * 1.4)), () => {
    const c = SH.ellipse(x, y, 40 * s, 40 * s); fill(c, o.fill || C.cyanSoft, { dx: 0, dy: 0, p: .8 }); stroke(c, { w: 5 });
    stroke([[x + 29 * s, y + 29 * s], [x + 64 * s, y + 64 * s]], { w: 10 * Math.min(1, s * 1.1) });
  });
}
function flag(x, y, s = 1, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x, y + 40 * s, E.back(clamp(p * 1.4)), () => {
    stroke([[x, y - 50 * s], [x, y + 50 * s]], { w: 4 });
    const wv = Math.sin(T * 4) * 5 * s;
    const f = [[x, y - 50 * s], [x + 70 * s, y - 40 * s + wv], [x + 64 * s, y - 14 * s + wv], [x, y - 20 * s], [x, y - 50 * s]];
    fill(f, o.fill || C.lime); stroke(f, { w: 3 });
  });
}


/* a real screenshot in a hand-drawn window: o.img (preloaded), o.url, o.focus [fx, fy, zoom] reached as o.k goes 0 → 1
   (the focus point slides to the centre of the window). Returns a function mapping image fractions to canvas points. */
function screen(x, y, w, h, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return () => [0, 0];
  const bar = o.bar ?? 34, im = IMG[o.img];
  const k = E.inOut(clamp(o.k ?? 0)), f = o.focus || [.5, .5, 1];
  const vx = x + 2, vy = y + bar, vw = w - 4, vh = h - bar - 2;
  let map = () => [0, 0];
  const kp = o.noPop ? 1 : E.back(clamp(p * 1.4));
  pop(x + w / 2, y + h / 2, kp, () => {
    const box = SH.rect(x, y, w, h, 14, 8);
    fill(box, C.ink, { dx: 9, dy: 9, p: .12 });
    fill(box, C.card, { dx: 0, dy: 0 });
    if (im) {
      const iw0 = vw, ih0 = iw0 * im.height / im.width;
      const s = lerp(1, f[2], k), iw = iw0 * s, ih = ih0 * s;
      const px = f[0] * iw, py = f[1] * ih;
      const tx = lerp(vx + f[0] * iw0, vx + vw / 2, k), ty = lerp(vy + f[1] * ih0 - (o.scroll || 0) * Math.max(0, ih0 - vh), vy + vh / 2, k);
      let ox = tx - px, oy = ty - py;
      ox = Math.min(vx, Math.max(vx + vw - iw, ox)); oy = Math.min(vy, Math.max(vy + vh - ih, oy));
      ctx.save(); ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, [0, 0, 12, 12]); ctx.clip();
      ctx.drawImage(im, ox, oy, iw, ih);
      if (o.dim) { ctx.fillStyle = 'rgba(0,0,0,' + (.32 * clamp(o.dim)) + ')'; ctx.fillRect(vx, vy, vw, vh); }
      ctx.restore();
      map = (fx, fy) => [ox + fx * iw, oy + fy * ih];
    }
    stroke([[x + 4, y + bar], [x + w - 4, y + bar]], { w: 3 });
    for (let i = 0; i < 3; i++) dot(x + 20 + i * 17, y + bar / 2, 5, [C.red, C.amber, C.lime][i]);
    if (o.url) {
      const uw = Math.min(w * .6, measure(o.url, F.mono(14)) + 30), ux = x + w / 2 - uw / 2;
      shape(SH.rect(ux, y + 7, uw, bar - 14, 8, 3), { fill: C.paper2, w: 1.8, dx: 0, dy: 0 });
      text(o.url, x + w / 2, y + bar / 2 + 5, { font: F.mono(14), align: 'center', c: C.ink2 });
    }
    stroke(box, { w: 3.6 });
  });
  return map;
}
/* a marker ring drawn around something, like a pen on a printout */
function ring(x, y, rx, ry, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  if (p < .3 && ctx === EV.ctx) ev('tick', 'ring' + Math.round(x) + ',' + Math.round(y), x);
  stroke(SH.ellipse(x, y, rx, ry, -Math.PI * .7, Math.PI * 2.15, 70), { p, w: o.w ?? 5, c: o.c || C.red, amp: 2.2 });
}
/* a sticky note with handwriting, slightly rotated */
function note(x, y, w, h, lines, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  pop(x + w / 2, y + h / 2, E.back(clamp(p * 1.4)), () => {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(o.rot ?? -.04); ctx.translate(-(x + w / 2), -(y + h / 2));
    shape(SH.rect(x, y, w, h, 4, 3), { fill: o.fill || C.amberSoft, w: 2.6, dx: 5, dy: 5 });
    (Array.isArray(lines) ? lines : [lines]).forEach((l, i) => text(l, x + 16, y + 40 + i * (o.lh || 34), { font: o.font || F.hand(o.size || 30), c: o.c || C.ink }));
    ctx.restore();
  });
}
/* a notification toast, like on a phone or a desktop */
function toast(x, y, w, title, body, o = {}) {
  const p = o.p ?? 1; if (p <= 0) return;
  const h = o.h ?? 84;
  ctx.save(); ctx.translate((1 - E.out(clamp(p))) * 60, 0); ctx.globalAlpha *= clamp(p * 2);
  shape(SH.rect(x, y, w, h, 14, 5), { fill: o.fill || C.card, w: 2.8, dx: 6, dy: 6 });
  if (o.icon) o.icon(x + 40, y + h / 2);
  text(title, x + (o.icon ? 76 : 20), y + 34, { font: F.title(20, 800) });
  text(body, x + (o.icon ? 76 : 20), y + 62, { font: o.bodyFont || F.title(17, 500), c: C.ink2 });
  ctx.restore();
  if (p > 0 && p < .2 && ctx === EV.ctx) ev('ring', 'toast' + title, x);
}
/* a big number that counts up from a to b while k goes 0 → 1 */
function counter(xc, y, a, b, k, o = {}) {
  const v = Math.round(lerp(a, b, E.out(clamp(k))));
  text((o.pre || '') + v.toLocaleString('en') + (o.post || ''), xc, y, { font: o.font || F.title(o.size || 72, 800), align: o.align || 'center', c: o.c || C.ink, p: o.p ?? 1, mode: 'fade' });
}

/* ------------------------------------------------------------------ captions (lower third) */
function caption(s, t, a, b, o = {}) {
  const k = ON(t, a, b, .35);
  if (k <= 0) return;
  if (t - a < .3 && ctx === EV.ctx) ev('whoosh', s.slice(0, 12), o.x ?? 640);
  const font = o.font || F.title(o.size || 34, 800);
  const w = measure(s, font) + 56, h = (o.size || 34) * 1.85;
  const x = o.x ?? W / 2, y = o.y ?? H - 74;
  alpha(k, () => {
    ctx.save(); ctx.translate(0, (1 - E.out(clamp((t - a) / .35))) * 18);
    const pts = SH.rect(x - w / 2, y - h / 2, w, h, 14, 6);
    fill(pts, o.fill || C.ink, { dx: 0, dy: 0, amp: .8 });
    text(s, x, y + (o.size || 34) * .36, { font, align: 'center', c: o.tc || C.paper, p: P(t, a + .1, a + .7, E.lin) });
    if (o.hl) { const hw = measure(o.hl, font), full = measure(s, font), i = s.indexOf(o.hl), pre = measure(s.slice(0, i), font); text(o.hl, x - full / 2 + pre, y + (o.size || 34) * .36, { font, c: C.limeB, p: P(t, a + .1 + .6 * (i / s.length), a + .7, E.lin) }); }
    ctx.restore();
  });
}
/* a big scene title, handwritten underline */
function heading(s, x, y, t, a, o = {}) {
  const size = o.size || 64, font = o.font || F.title(size, 800);
  const p = P(t, a, a + (o.d || .7), E.out);
  text(s, x, y, { font, align: o.align || 'center', p, c: o.c });
  if (o.ul !== false) {
    const w = measure(o.ul || s, font), full = measure(s, font);
    let x0 = o.align === 'left' ? x : x - full / 2;
    if (o.ul) x0 += measure(s.slice(0, s.indexOf(o.ul)), font);
    underline(x0, y + size * .2, w, { p: P(t, a + .5, a + 1.1), w: 6 });
  }
}

/* ------------------------------------------------------------------ paper + frame loop */
function paperBg(col = C.paper) {
  ctx.fillStyle = col; ctx.fillRect(0, 0, W, H);
  // faint dotted grid, like a notebook
  ctx.save(); ctx.fillStyle = 'rgba(20,32,26,.055)';
  for (let x = 20; x < W; x += 32) for (let y = 20; y < H; y += 32) ctx.fillRect(x, y, 2, 2);
  ctx.restore();
}
function grain() {
  if (!grain.c) {
    const g = document.createElement('canvas'); g.width = 256; g.height = 256;
    const x = g.getContext('2d'), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 14; }
    x.putImageData(d, 0, 0); grain.c = g;
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const ox = (FRAME * 37) % 256, oy = (FRAME * 91) % 256;
  ctx.translate(-ox, -oy);
  for (let x = 0; x < W + 256; x += 256) for (let y = 0; y < H + 256; y += 256) ctx.drawImage(grain.c, x, y);
  ctx.restore();
}

let VIDEO = null, scratch = null, sctx = null;
function setup(video) {
  VIDEO = video;
  let t = 0;
  for (const s of video.scenes) { s.t0 = t; t += s.d; }
  video.duration = t;
  cv = document.getElementById('cv'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
  scratch = document.createElement('canvas'); scratch.width = W; scratch.height = H; sctx = scratch.getContext('2d');
}
function drawScene(target, s, lt) {
  const prev = ctx; ctx = target;
  T = (s.t0 || 0) + lt;
  ctx.save(); paperBg(s.bg); s.draw(lt); ctx.restore();
  ctx = prev;
}
const XF = .45;  // crossfade between scenes, seconds
function renderFrame(n) {
  FRAME = n; SEED = Math.floor(n / BOIL);
  EV.ctx = cv.getContext('2d'); EV.prev = EV.cur; EV.cur = new Set();
  const gt = n / FPS, sc = VIDEO.scenes;
  let i = sc.findIndex((s) => gt < s.t0 + s.d); if (i < 0) i = sc.length - 1;
  const s = sc[i], lt = gt - s.t0;
  drawScene(ctx, s, lt);
  const next = sc[i + 1];
  if (next && lt > s.d - XF) {
    const k = E.inOut((lt - (s.d - XF)) / XF);
    drawScene(sctx, next, lt - s.d);
    ctx.save(); ctx.globalAlpha = k; ctx.drawImage(scratch, 0, 0); ctx.restore();
  }
  const prevCtx = ctx; grain();
}
function loadLogo() {
  return new Promise((res) => { const im = new Image(); im.onload = () => { IMG.__logo = im; res(); }; im.onerror = () => { console.error('missing logo'); res(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(THEME.logo); });
}
async function boot(video, images = []) {
  setup(video);
  await document.fonts.ready;
  await Promise.all(['800 40px "Geist"', '700 40px "Geist"', '500 40px "Geist"', '700 40px "Caveat"', '500 40px "Caveat"', '400 20px "Geist Mono"', '700 20px "Geist Mono"'].map((f) => document.fonts.load(f)));
  await loadLogo();
  await Promise.all(images.map((src) => new Promise((res) => { const im = new Image(); im.onload = () => { IMG[src] = im; res(); }; im.onerror = () => { console.error('missing ' + src); res(); }; im.src = src; })));
  window.READY = { frames: Math.round(video.duration * FPS), duration: video.duration };
}
window.frameJPEG = (n, q = .92) => { renderFrame(n); return cv.toDataURL('image/jpeg', q); };
/* every frame's sound events, without encoding: [{f, ev:[[type,x]…], draw, keys}] */
window.soundEvents = () => {
  const out = [];
  EV.prev = new Set(); EV.cur = new Set(); EV.typed = {};
  for (let n = 0; n < Math.round(VIDEO.duration * FPS); n++) {
    EV.out = []; EV.draw = 0; EV.keys = 0;
    renderFrame(n);
    if (EV.out.length || EV.draw || EV.keys) out.push({ f: n, ev: EV.out, draw: EV.draw, keys: EV.keys });
  }
  return { frames: Math.round(VIDEO.duration * FPS), scenes: VIDEO.scenes.map((s) => s.t0), events: out };
};

/* the closing card shared by every video */
function endCard(t, title, sub, o = {}) {
  wordmarkC(640, 210, 1.25, { p: P(t, .1, .9, E.lin) });
  heading(title, 640, 390, t, .7, { size: o.size || 54, ul: o.ul });
  if (sub) text(sub, 640, 465, { font: F.hand(40), align: 'center', c: C.ink2, p: P(t, 1.6, 2.6, E.lin) });
  text(THEME.domain, 640, 560, { font: F.mono(26, 700), align: 'center', c: C.limeInk, p: P(t, 2.2, 2.8, E.lin) });
  sparkle(330, 170, 1, { p: P(t, 1.8, 2.2) }); sparkle(960, 300, .8, { p: P(t, 2.0, 2.4) }); sparkle(900, 140, .6, { p: P(t, 2.2, 2.6) });
}
function titleCard(t, kicker, title, o = {}) {
  if (kicker) chip(640, 180, kicker, { p: P(t, .1, .5), align: 'center', size: 22, fill: C.limeSoft });
  heading(title, 640, o.y || 330, t, .4, { size: o.size || 76, ul: o.ul });
  if (o.sub) text(o.sub, 640, (o.y || 330) + 78, { font: F.hand(42), align: 'center', c: C.ink2, p: P(t, 1.3, 2.3, E.lin) });
}
