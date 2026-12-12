/* Product demos (from cipi.sh, themed by theme.js): terminal sessions (terms.json) and the real panel (the
   screenshots of docs/img/shots, with the camera, cursor and clicks of the clips in tools/docs-site/clips.php),
   filmed frame by frame on a canvas. Crisp, not hand-drawn. The brand colour is called "lime" here. */
const W = 1280, H = 720, FPS = 30;
const K = {
  paper: '#F2F4F1', paper2: '#E7EBE6', ink: '#14201A', ink2: '#34423A', muted: '#5B675F', rule: '#D4DBD3', card: '#FBFCFA',
  lime: '#84CC16', limeInk: '#3F6212', limeSoft: '#E3F1CB', limeB: '#A3E635',
  term: '#0D1310', term2: '#151D18', termRule: '#253129', text: '#D5E1D7', dim: '#7A8B80', cyan: '#67D4E4', amber: '#F0B35A', red: '#F4776B', hl: '#F3F8F4',
  ...(window.THEME ? THEME.colors : {}), ...(window.THEME ? THEME.demo || {} : {}),
};
const SEG = { cyan: K.cyan, lime: K.limeB, ok: '#86EFAC', dim: K.dim, info: K.cyan, warn: K.amber, err: K.red, hl: K.hl, key: K.amber };
const FT = (s, w = 800) => `${w} ${s}px "Geist"`;
const FM = (s, w = 400) => `${w} ${s}px "Geist Mono"`;
const RGB = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
let cv, ctx, DEMO, TL = [], TERMS = {}, CLIPS = {}, AR = {}, IMG = {}, URLS = {};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out3 = (k) => 1 - Math.pow(1 - k, 3);
const clean = (s) => String(s);

/* ------------------------------------------------------------------ drawing */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function txt(s, x, y, font, col, align = 'left', a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y); ctx.restore();
}
function tw(s, font) { ctx.save(); ctx.font = font; const w = ctx.measureText(s).width; ctx.restore(); return w; }
function bg() {
  ctx.fillStyle = K.paper; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * .82, H * .05, 10, W * .82, H * .05, W * .7);
  g.addColorStop(0, RGB(K.lime, .16)); g.addColorStop(1, RGB(K.lime, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,32,26,.06)';
  for (let x = 16; x < W; x += 28) for (let y = 16; y < H; y += 28) ctx.fillRect(x, y, 2, 2);
}
function mark(x, y, s, a = 1) {
  const im = IMG.__logo; if (!im || a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, x, y, s, s); ctx.restore();
}
function shadowBox(x, y, w, h, r, fill) {
  ctx.save(); ctx.shadowColor = 'rgba(20,32,26,.28)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
  rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}
function pill(x, y, label, o = {}) {
  const font = o.font || FT(16, 700), w = tw(label, font) + 28 + (o.dot ? 18 : 0), h = o.h || 32;
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  ctx.save(); ctx.globalAlpha *= o.a ?? 1;
  rr(x0, y - h / 2, w, h, h / 2); ctx.fillStyle = o.fill || K.card; ctx.fill();
  if (o.stroke !== false) { ctx.strokeStyle = o.stroke || K.rule; ctx.lineWidth = 1.5; ctx.stroke(); }
  if (o.dot) { ctx.fillStyle = o.dotC || K.lime; ctx.beginPath(); ctx.arc(x0 + 18, y, 5, 0, 7); ctx.fill(); }
  txt(label, x0 + 14 + (o.dot ? 18 : 0), y + 5.5, font, o.col || K.ink);
  ctx.restore();
  return w;
}

/* ------------------------------------------------------------------ the title strip and chapter label (always on) */
function chrome(t, seg) {
  const a = clamp(t / .4);
  mark(36, 22, 26, a);
  txt(THEME.name, 70, 43, FT(22, 800), K.ink, 'left', a);
  pill(70 + tw(THEME.name, FT(22, 800)) + 14, 35, DEMO.kicker, { font: FM(13, 700), h: 26, fill: K.limeSoft, stroke: RGB(K.limeInk, .25), col: K.limeInk, a });
  if (seg && seg.label) {
    const k = clamp((t - seg.t0) / .4) * clamp((seg.t1 - t) / .3);
    const n = seg.n != null ? `${seg.n} / ${DEMO.nChapters}` : '';
    if (n) txt(n, W - 36, 41, FM(14, 700), K.muted, 'right', k);
    txt(seg.label, W - 36 - (n ? tw(n, FM(14, 700)) + 14 : 0), 41, FT(17, 700), K.ink, 'right', k);
  }
}
function wrapText(s, font, max) {
  const words = String(s).split(' '), lines = [''];
  for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (tw(t, font) > max && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
  return lines;
}
function lowerThird(s, t0, t1, t) {
  if (!s) return;
  const k = clamp((t - t0) / .35) * clamp((t1 - t) / .3);
  if (k <= 0) return;
  const font = FT(23, 700), lines = wrapText(s, font, W - 260), lh = 31;
  const w = Math.max(...lines.map((l) => tw(l, font))) + 64, h = 22 + lines.length * lh, y = H - 26 - h;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - out3(clamp((t - t0) / .35))) * 14);
  shadowBox(W / 2 - w / 2, y, w, h, 14, K.ink);
  ctx.fillStyle = K.lime; rr(W / 2 - w / 2 + 18, y + 16, 6, h - 32, 3); ctx.fill();
  lines.forEach((l, i) => txt(l, W / 2 - w / 2 + 38, y + 11 + lh * (i + .78), font, '#F2F6F3'));
  ctx.restore();
}

/* ------------------------------------------------------------------ terminal chapters */
const CPS = 26;
function planTerm(name, t0, speed = 1) {
  const sc = TERMS[name];
  const prompt = sc.prompt || THEME.prompt || '~$';
  const lines = [];
  let t = t0 + .5;
  for (const st of sc.script) {
    if (st.clear) { lines.push({ clear: true, t }); continue; }
    if (st.wait) { t += st.wait / 1000 / speed; continue; }
    if (st.c != null) {
      const c = clean(st.c);
      t += .25;
      const dur = c.length / CPS / speed;
      lines.push({ kind: 'cmd', p: st.p || prompt, c, t, t1: t + dur });
      t += dur + .35;
    } else if (st.o != null) {
      t += (st.d ?? 70) / 1000 / speed;
      const segs = typeof st.o === 'string' ? [[clean(st.o), '']] : st.o.map((s) => (typeof s === 'string' ? [clean(s), ''] : [clean(s[0]), s[1] || '']));
      lines.push({ kind: 'out', segs, t, ok: segs.some((s) => /\bok\b/.test(s[1]) && /✓/.test(s[0])) });
    } else if (st.bar != null) {
      const ms = (st.ms || 1600) / 1000 / speed;
      lines.push({ kind: 'bar', label: clean(st.bar), t, t1: t + ms });
      t += ms;
    }
  }
  return { lines, end: t + 1.6, title: sc.title };
}
const TFS = 17;
function runsOf(l, t) {
  // a logical line as coloured character runs: [[text, colour, weight]]
  if (l.kind === 'cmd') {
    const m = /^(.*?@[^:]+)(:)([^$#]*)([$#])$/.exec(l.p);
    if (!m && /^(.*?)([$#])$/.test(l.p)) { const q = /^(.*?)([$#])$/.exec(l.p); const runs0 = [[q[1], K.cyan, 400], [q[2] + ' ', K.limeB, 700]]; const n0 = Math.floor(clamp((t - l.t) / Math.max(.01, l.t1 - l.t)) * l.c.length); runs0.push([l.c.slice(0, n0), '#F2F4F1', 400]); return { runs: runs0, typing: n0 < l.c.length }; }
    const runs = m ? [[m[1], K.limeB, 700], [m[2], K.text, 400], [m[3], K.cyan, 400], [m[4] + ' ', K.text, 400]] : [[l.p + ' ', K.limeB, 700]];
    const n = Math.floor(clamp((t - l.t) / Math.max(.01, l.t1 - l.t)) * l.c.length);
    runs.push([l.c.slice(0, n), '#F2F4F1', 400]);
    return { runs, typing: n < l.c.length };
  }
  if (l.kind === 'out') return { runs: l.segs.map(([s, cls]) => [s, cls.split(' ').map((k) => SEG[k]).find(Boolean) || K.text, /hl/.test(cls) ? 700 : 400]) };
  return { runs: [], bar: true };
}
function wrapRuns(runs, maxC) {
  // soft-wrap at maxC characters (monospace), continuation rows indented by two
  const rows = [[]]; let col = 0;
  for (const [s, c, wt] of runs) {
    let rest = s;
    while (rest.length) {
      const room = maxC - col;
      if (room <= 0) { rows.push([['  ', c, wt]]); col = 2; continue; }
      const take = rest.slice(0, room);
      rows[rows.length - 1].push([take, c, wt]); col += take.length; rest = rest.slice(take.length);
    }
  }
  return rows;
}
function termRows(plan, t, maxC) {
  let start = 0;
  plan.lines.forEach((l, i) => { if (l.clear && l.t <= t) start = i + 1; });
  const out = [];
  plan.lines.slice(start).filter((l) => !l.clear && l.t <= t).forEach((l, i, arr) => {
    const r = runsOf(l, t);
    if (r.bar) { out.push({ l, bar: true }); return; }
    const rows = wrapRuns(r.runs, maxC);
    rows.forEach((row, j) => out.push({ l, row, first: j === 0, last: j === rows.length - 1, cursor: l.kind === 'cmd' && i === arr.length - 1 && j === rows.length - 1, typing: r.typing }));
  });
  return out;
}
function drawTerm(seg, t) {
  const plan = seg.plan;
  const zoom = 1 + .03 * ease(clamp((t - seg.t0) / (seg.t1 - seg.t0)));
  const x = 110, y = 74, w = W - 220, h = 560;
  ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(y + h / 2));
  shadowBox(x, y, w, h, 16, K.term);
  rr(x, y, w, 40, [16, 16, 0, 0]); ctx.fillStyle = K.term2; ctx.fill();
  ['#F4776B', '#F0B35A', '#A3E635'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 22 + i * 18, y + 20, 6, 0, 7); ctx.fill(); });
  txt(seg.host, x + w / 2, y + 25, FM(14), K.dim, 'center');
  ctx.fillStyle = K.termRule; ctx.fillRect(x, y + 40, w, 1);
  const cw = tw('M', FM(TFS)), maxC = Math.floor((w - 56) / cw);
  const rows = termRows(plan, t, maxC);
  const lh = 27, top = y + 76, maxRows = Math.floor((h - 70) / lh);
  const before = termRows(plan, t - .16, maxC).length;
  const off = lerp(Math.max(0, before - maxRows), Math.max(0, rows.length - maxRows), clamp(1 - (before === rows.length ? 0 : .5)));
  ctx.save(); rr(x, y + 41, w, h - 41, [0, 0, 16, 16]); ctx.clip();
  rows.forEach((r, i) => {
    const yy = top + (i - off) * lh;
    if (yy < y + 30 || yy > y + h + lh) return;
    let xx = x + 28;
    const l = r.l;
    if (r.bar) {
      const k = clamp((t - l.t) / (l.t1 - l.t));
      txt(l.label, xx, yy, FM(TFS), K.text); xx += tw(l.label, FM(TFS)) + 8;
      const bw = 300; ctx.fillStyle = K.termRule; rr(xx, yy - 12, bw, 10, 5); ctx.fill();
      ctx.fillStyle = K.limeB; rr(xx, yy - 12, Math.max(10, bw * k), 10, 5); ctx.fill();
      txt(Math.round(k * 100) + '%', xx + bw + 12, yy, FM(TFS), K.dim);
      return;
    }
    if (l.kind === 'out' && l.ok && t - l.t < .9) { ctx.fillStyle = `rgba(134,239,172,${.14 * (1 - (t - l.t) / .9)})`; ctx.fillRect(x + 12, yy - 19, w - 24, 26); }
    for (const [s2, c, wt] of r.row) { txt(s2, xx, yy, FM(TFS, wt), c); xx += cw * s2.length; }
    if (r.cursor && (r.typing || Math.floor(t * 2) % 2 === 0)) { ctx.fillStyle = K.limeB; ctx.fillRect(xx + 2, yy - 15, 10, 19); }
  });
  ctx.restore();
  ctx.restore();
}

/* ------------------------------------------------------------------ panel chapters (clips) */
function camAt(seg, t) {
  // camera, cursor and image of a clip at time t, easing between shots
  const shots = seg.shots;
  let i = shots.findIndex((s) => t < s.t1); if (i < 0) i = shots.length - 1;
  const s = shots[i], p = shots[i - 1] || s;
  const k = ease(clamp((t - s.t0) / Math.min(.9, (s.t1 - s.t0) * .45)));
  const cut = s.img !== p.img;
  const cam = cut ? s.cam : [lerp(p.cam[0], s.cam[0], k), lerp(p.cam[1], s.cam[1], k), lerp(p.cam[2], s.cam[2], k)];
  const ck = ease(clamp((t - s.t0) / Math.min(1.0, (s.t1 - s.t0) * .5)));
  const pc = p.cur || s.cur || [.5, .5], sc = s.cur || pc;
  const cur = [lerp(pc[0], sc[0], ck), lerp(pc[1], sc[1], ck) - Math.sin(ck * Math.PI) * .03];
  const clickAt = s.click ? s.t0 + Math.min(1.25, (s.t1 - s.t0) * .55) : null;
  return { i, s, p, cam, pcam: p.cam, cur, showCur: !!(s.cur || p.cur), clickAt, imgFade: cut ? ease(clamp((t - s.t0) / .5)) : 1 };
}
function drawShot(img, cam, vx, vy, vw, vh, a) {
  const im = IMG[img]; if (!im || a <= 0) return null;
  const s = cam[0], iw = vw * s, ih = iw * (im.height / im.width);
  let ox = vx + vw / 2 - cam[1] * iw, oy = vy + vh / 2 - cam[2] * ih;
  ox = Math.min(vx, Math.max(vx + vw - iw, ox));
  oy = ih <= vh ? vy : Math.min(vy, Math.max(vy + vh - ih, oy));
  ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, ox, oy, iw, ih); ctx.restore();
  return { ox, oy, iw, ih };
}
function drawPanel(seg, t) {
  const x = 90, y = 70, w = W - 180, h = 560, bar = 40;
  shadowBox(x, y, w, h, 14, K.card);
  ctx.save(); rr(x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = '#EEF1ED'; ctx.fillRect(x, y, w, bar);
  ['#F4776B', '#F0B35A', '#A3E635'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 22 + i * 18, y + 20, 6, 0, 7); ctx.fill(); });
  rr(x + w / 2 - 170, y + 9, 340, 22, 11); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  const st0 = camAt(seg, t);
  txt('🔒  ' + ((URLS[st0.s.img] || THEME.panelHost || '').replace(/^https?:\/\//, '')), x + w / 2, y + 25, FM(13), K.muted, 'center');
  ctx.fillStyle = K.rule; ctx.fillRect(x, y + bar, w, 1);
  const st = camAt(seg, t);
  const vx = x, vy = y + bar + 1, vw = w, vh = h - bar - 1;
  ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(vx, vy, vw, vh);
  let geo = null;
  if (st.imgFade < 1) drawShot(st.p.img, st.pcam, vx, vy, vw, vh, 1);
  geo = drawShot(st.s.img, st.cam, vx, vy, vw, vh, st.imgFade);
  ctx.restore();
  // cursor, in image coordinates so it moves with the page
  if (geo && st.showCur) {
    const cx = geo.ox + st.cur[0] * geo.iw, cy = geo.oy + st.cur[1] * geo.ih;
    if (st.s.spot) {
      const a = .34 * clamp((t - st.s.t0 - .5) / .5) * clamp((st.s.t1 - t) / .4);
      if (a > 0) {
        ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
        const g = ctx.createRadialGradient(cx, cy, 70, cx, cy, 230);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,10,14,' + a + ')');
        ctx.fillStyle = g; ctx.fillRect(vx, vy, vw, vh);
        ctx.strokeStyle = RGB(K.lime, a * 2.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 64, 0, 7); ctx.stroke();
        ctx.restore();
      }
    }
    let press = 1;
    if (st.clickAt != null && t >= st.clickAt && t < st.clickAt + .6) {
      const k = (t - st.clickAt) / .6;
      ctx.save(); ctx.strokeStyle = RGB(K.lime, 1 - k); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 10 + k * 34, 0, 7); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.fillStyle = RGB(K.lime, .25 * (1 - k)); ctx.beginPath(); ctx.arc(cx, cy, 10 + k * 20, 0, 7); ctx.fill(); ctx.restore();
      press = k < .2 ? .86 : 1;
    }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.25 * press, 1.25 * press);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(5.5, 17); ctx.lineTo(9.5, 26); ctx.lineTo(13, 24.5); ctx.lineTo(9, 16); ctx.lineTo(16, 16); ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = K.rule; ctx.lineWidth = 1.5; rr(x, y, w, h, 14); ctx.stroke();
  lowerThird(st.s.cap, st.s.t0 + .15, st.s.t1, t);
}

/* ------------------------------------------------------------------ title and end cards */
function card(seg, t) {
  const lt = t - seg.t0;
  if (seg.kind === 'intro') {
    pill(W / 2, 236, DEMO.kicker, { align: 'center', font: FM(15, 700), h: 32, fill: K.limeSoft, stroke: RGB(K.limeInk, .25), col: K.limeInk, a: clamp(lt / .4) });
    const a = clamp((lt - .2) / .5);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - out3(a)) * 16);
    txt(DEMO.title, W / 2, 330, FT(62, 800), K.ink, 'center');
    ctx.restore();
    txt(DEMO.sub, W / 2, 386, FT(25, 500), K.muted, 'center', clamp((lt - .7) / .5));
    const font = FT(17, 700), widths = DEMO.chapters.map((c, i) => tw(`${i + 1}  ${c.short}`, font) + 28), gap = 14;
    let xx = W / 2 - (widths.reduce((a2, b2) => a2 + b2, 0) + gap * (widths.length - 1)) / 2;
    DEMO.chapters.forEach((c, i) => { pill(xx, 466, `${i + 1}  ${c.short}`, { font, a: clamp((lt - 1.0 - i * .15) / .3), fill: K.card }); xx += widths[i] + gap; });
  } else if (seg.kind === 'chapter') {
    const a = clamp(lt / .3) * clamp((seg.t1 - t) / .3);
    ctx.save(); ctx.globalAlpha = a;
    txt(String(seg.n).padStart(2, '0'), W / 2, 300, FM(64, 700), K.lime, 'center');
    const b2 = clamp((lt - .1) / .4);
    ctx.translate(0, (1 - out3(b2)) * 14);
    txt(seg.label, W / 2, 380, FT(54, 800), K.ink, 'center');
    if (seg.sub) txt(seg.sub, W / 2, 430, FT(24, 500), K.muted, 'center', clamp((lt - .3) / .4));
    ctx.restore();
    // progress: one dot per chapter
    const n = DEMO.nChapters;
    for (let i = 0; i < n; i++) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = i < seg.n ? K.lime : K.rule; rr(W / 2 - n * 22 + i * 44 + 4, 486, 36, 6, 3); ctx.fill(); ctx.restore(); }
  } else {
    const a = clamp(lt / .5);
    const nw = tw(THEME.name, FT(72, 800)), x0 = W / 2 - (nw + 84) / 2;
    mark(x0, 150, 64, a);
    txt(THEME.name, x0 + 84, 207, FT(72, 800), K.ink, 'left', a);
    txt(DEMO.end || THEME.slogan, W / 2, 300, FT(40, 800), K.ink, 'center', clamp((lt - .3) / .5));
    (DEMO.points || []).forEach((pt, i) => {
      const k2 = clamp((lt - .7 - i * .2) / .4), y = 362 + i * 44;
      ctx.save(); ctx.globalAlpha = k2;
      ctx.strokeStyle = K.limeInk; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2 - 260, y - 6); ctx.lineTo(W / 2 - 250, y + 3); ctx.lineTo(W / 2 - 234, y - 13); ctx.stroke();
      txt(pt, W / 2 - 220, y + 3, FT(23, 600), K.ink2 || K.ink, 'left');
      ctx.restore();
    });
    const a3 = clamp((lt - 1.2) / .5), yy = 362 + (DEMO.points || []).length * 44 + 34;
    pill(W / 2, yy, DEMO.cta || THEME.domain, { align: 'center', font: FM(18, 700), h: 44, fill: K.lime, stroke: false, col: K.onLime || '#FFFFFF', a: a3 });
  }
}

/* ------------------------------------------------------------------ timeline */
function build(def) {
  DEMO = def;
  TL = [];
  let t = 0;
  TL.push({ kind: 'intro', t0: 0, t1: 3.6 }); t = 3.6;
  def.nChapters = def.chapters.length;
  def.chapters.forEach((c, n) => {
    if (def.chapterCards !== false) { TL.push({ kind: 'chapter', n: n + 1, label: c.label, sub: c.sub, t0: t, t1: t + 1.8 }); t += 1.8; }
    if (c.term) {
      const plan = planTerm(c.term, t, c.speed || 1);
      const host = TERMS[c.term].title || (/^([^:]+@[^:]+)/.exec(TERMS[c.term].prompt || '') || [, 'Terminal'])[1];
      TL.push({ kind: 'term', n: n + 1, label: c.label, host, plan, t0: t, t1: plan.end, notes: c.notes || [] });
      t = plan.end;
    } else if (c.clip) {
      const clip = CLIPS[c.clip];
      let tt = t + .3;
      const src = c.pick ? c.pick.map((i) => clip.shots[i]) : clip.shots;
      const shots = src.map((s, j) => { const cap = (c.caps && c.caps[j] != null) ? c.caps[j] : s.cap; const d = Math.max((s.ms / 1000) * (c.speed || 1.15), 1.2 + cap.length / 26); const o = { ...s, cap, spot: !!s.click || (c.spots || []).includes(j), t0: tt, t1: tt + d }; tt += d; return o; });
      TL.push({ kind: 'clip', n: n + 1, label: c.label, shots, t0: t, t1: tt + .6 });
      t = tt + .6;
    }
  });
  TL.push({ kind: 'end', t0: t, t1: t + 5.2 }); t += 5.2;
  def.duration = t;
}
const XF = .4;
function drawSeg(seg, t) {
  if (seg.kind === 'term') { drawTerm(seg, t); (seg.notes || []).forEach((nt) => lowerThird(nt[1], seg.t0 + nt[0], seg.t0 + nt[0] + (nt[2] || 3.2), t)); }
  else if (seg.kind === 'clip') drawPanel(seg, t);
  else card(seg, t);
}
let scratch, sctx;
function renderFrame(n) {
  const t = n / FPS;
  let i = TL.findIndex((s) => t < s.t1); if (i < 0) i = TL.length - 1;
  const seg = TL[i];
  bg();
  if (seg.kind === 'clip' || seg.kind === 'term') chrome(t, seg);
  drawSeg(seg, t);
  const next = TL[i + 1];
  if (next && t > seg.t1 - XF) {
    const k = ease((t - (seg.t1 - XF)) / XF);
    const prev = ctx; ctx = sctx;
    bg(); if (next.kind === 'clip' || next.kind === 'term') chrome(t, next); drawSeg(next, Math.max(t, next.t0));
    ctx = prev;
    ctx.save(); ctx.globalAlpha = k; ctx.drawImage(scratch, 0, 0); ctx.restore();
  }
}

/* ------------------------------------------------------------------ sound events, in the format of engine.js */
window.soundEvents = () => {
  const frames = Math.round(DEMO.duration * FPS), ev = {};
  const at = (t, item) => { const f = Math.round(t * FPS); (ev[f] = ev[f] || { f, ev: [], draw: 0, keys: 0 }); if (item === 'key') ev[f].keys++; else ev[f].ev.push(item); };
  TL.forEach((seg, i) => {
    if (i) at(seg.t0 - .1, ['whoosh', 640]);
    if (seg.kind === 'intro') { at(.3, ['pop', 640]); seg && DEMO.chapters.forEach((_, j) => at(1.0 + j * .15, ['pop', 400 + j * 120])); }
    if (seg.kind === 'end') { at(seg.t0 + .1, ['pop', 560]); (DEMO.points || []).forEach((_, j) => at(seg.t0 + .75 + j * .2, ['tick', 500])); at(seg.t0 + 1.3, ['sparkle', 640]); }
    if (seg.kind === 'chapter') { at(seg.t0 + .05, ['pop', 640]); }
    if (seg.kind === 'term') {
      seg.plan.lines.forEach((l) => {
        if (l.kind === 'cmd') { for (let c = 0; c < l.c.length; c++) at(l.t + c / CPS, 'key'); at(l.t1 + .15, ['enter', 640]); }
        if (l.kind === 'out' && l.ok) at(l.t, ['tick', 900]);
      });
    }
    if (seg.kind === 'clip') {
      seg.shots.forEach((s, j) => {
        if (j && s.img !== seg.shots[j - 1].img) at(s.t0, ['move', 640]);
        if (s.click) at(s.t0 + Math.min(1.25, (s.t1 - s.t0) * .55), ['click', 640]);
        if (s.cap) at(s.t0 + .15, ['pop', 640]);
      });
    }
  });
  return { frames, scenes: TL.map((s) => s.t0), events: Object.values(ev).sort((a, b) => a.f - b.f), demo: true };
};

async function bootDemo(def) {
  const data = await (await fetch('/tools/docs-site/videos/.cache/clips.json')).json().catch(() => ({ clips: {}, urls: {} }));
  CLIPS = data.clips || {}; URLS = data.urls || {};
  TERMS = await (await fetch('/tools/docs-site/videos/terms.json')).json().catch(() => ({}));
  build(def);
  const imgs = new Set();
  TL.forEach((s) => s.shots && s.shots.forEach((sh) => imgs.add(sh.img)));
  await Promise.all([...imgs].map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => { console.error('missing ' + n); res(); }; im.src = '/docs/img/shots/' + n + '.webp'; })));
  await new Promise((res) => { const im = new Image(); im.onload = () => { IMG.__logo = im; res(); }; im.onerror = res; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(THEME.logo); });
  cv = document.getElementById('cv'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
  scratch = document.createElement('canvas'); scratch.width = W; scratch.height = H; sctx = scratch.getContext('2d');
  await document.fonts.ready;
  await Promise.all(['800 40px "Geist"', '700 40px "Geist"', '500 40px "Geist"', '400 20px "Geist Mono"', '700 20px "Geist Mono"'].map((f) => document.fonts.load(f)));
  window.READY = { frames: Math.round(def.duration * FPS), duration: def.duration };
}
window.frameJPEG = (n, q = .92) => { renderFrame(n); return cv.toDataURL('image/jpeg', q); };
