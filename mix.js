/* Lesson 2 (Learn Quantum page): pure and mixed states.
   1. Two boxes through one magnet: box A all |→⟩ (pure), box B a coin flip between |↑⟩ and |↓⟩ (mixed)
   2. Build a mixture: blend two pure states, show ρ, Tr ρ² and the point in the Bloch ball
   3. Mystery boxes: measure along any direction, estimate the Bloch vector, label pure or mixed
   A qubit state is its Bloch vector r: |r| = 1 pure, |r| < 1 mixed, ρ = ½[[1+z, x−iy], [x+iy, 1−z]].
   A magnet along n gives + with probability (1 + r·n)/2. */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RED = '#b0172f', INK = '#1c1b19', SOFT = '#6b6862', BAND = '#fbf4f5';
const MATH = '"STIX Two Text", "Times New Roman", serif', SANS = '"IBM Plex Sans", system-ui, sans-serif';
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const isoDir = () => { const z = 2 * Math.random() - 1, p = 2 * Math.PI * Math.random(), s = Math.sqrt(1 - z * z); return [s * Math.cos(p), s * Math.sin(p), z]; };
const dirOf = (thDeg, phDeg) => { const t = thDeg * Math.PI / 180, f = phDeg * Math.PI / 180; return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; };
const click = (r, n) => Math.random() < (1 + dot(r, n)) / 2 ? 1 : -1;
function sizer(cv, onResize) {
  const ctx = cv.getContext('2d'), s = { ctx, W: 0, H: 0 }; let ready = false;
  const fit = () => { const d = dpr(); s.W = cv.clientWidth; s.H = cv.clientHeight; cv.width = Math.round(s.W * d); cv.height = Math.round(s.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); ready && onResize && onResize(); };
  fit(); ready = true; new ResizeObserver(fit).observe(cv); return s;
}
function visible(el) { const st = { on: false }; new IntersectionObserver(es => { st.on = es[0].isIntersecting; }).observe(el); return st; }
function press(btns, on) { btns.forEach(b => b.setAttribute('aria-pressed', b === on ? 'true' : 'false')); }
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const num = (v, d = 2) => { const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d); return t.replace('-', '−'); };
function cnum(re, im) {
  re = Math.abs(re) < .005 ? 0 : re; im = Math.abs(im) < .005 ? 0 : im;
  if (!im) return num(re);
  const ip = Math.abs(im).toFixed(2) + 'i';
  if (!re) return (im < 0 ? '−' : '') + ip;
  return `${num(re)} ${im < 0 ? '−' : '+'} ${ip}`;
}
function rhoHTML(r) { const [x, y, z] = r; return `<span class="mat m2"><span>${num((1 + z) / 2)}</span><span>${cnum(x / 2, -y / 2)}</span><span>${cnum(x / 2, y / 2)}</span><span>${num((1 - z) / 2)}</span></span>`; }
const purity = r => (1 + dot(r, r)) / 2;
// a pure state's ket from its (unit) Bloch direction
function ketHTML(d) {
  const th = Math.acos(clamp(d[2], -1, 1)), ph = Math.round(((Math.atan2(d[1], d[0]) * 180 / Math.PI) + 360) % 360);
  const a = Math.cos(th / 2), b = Math.sin(th / 2);
  if (b < .005) return '|↑⟩';
  if (a < .005) return '|↓⟩';
  const phase = ph % 360 === 0 ? '' : ph === 180 ? '' : `e<sup>i·${ph}°</sup>`;
  return `${a.toFixed(2)}|↑⟩ ${ph === 180 ? '−' : '+'} ${b.toFixed(2)}${phase}|↓⟩`;
}
const AXES = { z: { v: [0, 0, 1], k: ['↑', '↓'] }, x: { v: [1, 0, 0], k: ['→', '←'] }, y: { v: [0, 1, 0], k: ['⊙', '⊗'] } };

/* A Bloch ball you can turn by dragging. items() returns things to draw:
   {t:'arrow', v, col, w, a}  {t:'dot', v, col, r, hollow}  {t:'seg', a, b, col}  */
function blochBall(cv) {
  let items = () => [], az = -0.6, el = 0.3, R = 0, cx = 0, cy = 0, drag = null;
  const S = sizer(cv, () => render()), ctx = S.ctx;
  const P = v => { const ca = Math.cos(az), sa = Math.sin(az), x1 = v[0] * ca - v[1] * sa, y1 = v[0] * sa + v[1] * ca, ce = Math.cos(el), se = Math.sin(el);
    return { x: cx + R * x1, y: cy - R * (v[2] * ce + y1 * se), d: -y1 * ce + v[2] * se }; };
  function curve(f, n, col, front, back) {
    let p = P(f(0));
    for (let i = 1; i <= n; i++) { const q = P(f(i / n)), fr = (p.d + q.d) / 2 >= 0;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = col; ctx.globalAlpha = fr ? front : back; ctx.lineWidth = 1; ctx.setLineDash(fr ? [] : [3, 4]); ctx.stroke(); p = q; }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  function label(v, txt, col, size) { const q = P(v); ctx.globalAlpha = q.d >= -0.05 ? 1 : .45; ctx.fillStyle = col; ctx.font = `italic ${size}px ${MATH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, q.x, q.y); ctx.globalAlpha = 1; }
  function render() {
    const { W, H } = S; if (!W) return;
    R = Math.min(W, H) * .36; cx = W / 2; cy = H / 2;
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(.7, 'rgba(176,23,47,.04)'); g.addColorStop(1, 'rgba(176,23,47,.11)');
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = RED; ctx.globalAlpha = .7; ctx.stroke(); ctx.globalAlpha = 1;
    const T = Math.PI * 2;
    curve(s => [Math.cos(s * T), Math.sin(s * T), 0], 100, RED, .5, .18);
    curve(s => [Math.sin(s * T), 0, Math.cos(s * T)], 100, RED, .22, .1);
    curve(s => [0, Math.sin(s * T), Math.cos(s * T)], 100, RED, .22, .1);
    for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) curve(s => ax.map(c => c * (2 * s - 1)), 2, SOFT, .55, .3);
    const fs = clamp(R * .13, 13, 19);
    label([0, 0, 1.24], '|↑⟩', INK, fs); label([0, 0, -1.24], '|↓⟩', INK, fs);
    label([1.27, 0, 0], '|→⟩', SOFT, fs * .9); label([-1.27, 0, 0], '|←⟩', SOFT, fs * .9);
    label([0, 1.27, 0], '|⊙⟩', SOFT, fs * .9); label([0, -1.27, 0], '|⊗⟩', SOFT, fs * .9);
    const o = P([0, 0, 0]);
    for (const it of items()) {
      if (it.t === 'seg') { const a = P(it.a), b = P(it.b); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = it.col; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); }
      if (it.t === 'arrow') {
        const q = P(it.v), L = Math.hypot(q.x - o.x, q.y - o.y); ctx.globalAlpha = (it.a || 1) * (q.d >= 0 ? 1 : .55);
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = it.col; ctx.lineWidth = it.w || 2.4; ctx.stroke();
        if (L > 10) { const an = Math.atan2(q.y - o.y, q.x - o.x); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 10 * Math.cos(an - .42), q.y - 10 * Math.sin(an - .42)); ctx.lineTo(q.x - 10 * Math.cos(an + .42), q.y - 10 * Math.sin(an + .42)); ctx.closePath(); ctx.fillStyle = it.col; ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      if (it.t === 'dot') {
        const q = P(it.v); ctx.beginPath(); ctx.arc(q.x, q.y, it.r || 6, 0, Math.PI * 2);
        if (it.hollow) { ctx.lineWidth = 2.4; ctx.strokeStyle = it.col; ctx.stroke(); } else { ctx.fillStyle = it.col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      }
    }
    ctx.beginPath(); ctx.arc(o.x, o.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  }
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; az += (e.clientX - drag.x) * .01; el = clamp(el + (e.clientY - drag.y) * .01, -1.2, 1.2); drag = { x: e.clientX, y: e.clientY }; render(); });
  const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  return { set(fn) { items = fn; render(); }, render };
}

/* ---------- 1. Two boxes through one magnet ---------- */
const c1 = document.getElementById('mx1');
if (c1) {
  const S = sizer(c1, () => draw()), ctx = S.ctx, vis = visible(c1);
  const dirBtns = [...document.querySelectorAll('#mx1-dir [data-ax]')], streamBtn = document.getElementById('mx1-stream'), res = document.getElementById('mx1-res');
  const BOX = { A: { name: 'A', prep: () => [1, 0, 0] }, B: { name: 'B', prep: () => [0, 0, Math.random() < .5 ? 1 : -1] } };
  let ax = 'z', atoms = [], cnt = { A: [0, 0], B: [0, 0] }, running = !reduce, emitT = 0, last = performance.now();
  const G = () => {
    const { W, H } = S, narrow = W < 560;
    return { W, H, narrow, lanes: { A: H * .27, B: H * .75 }, sx: W * .01, sw: W * (narrow ? .14 : .11), m0: W * .38, mw: Math.min(W * .14, 96), mh: Math.min(H * .3, 80), cx: W * (narrow ? .76 : .8), off: H * .1, fs: clamp(W * .021, 11.5, 14) };
  };
  function newAtom(box) { const r = BOX[box].prep(); return { box, r, s: click(r, AXES[ax].v), f: 0 }; }
  function route(g, a) { const y = g.lanes[a.box]; return [[g.sx + g.sw, y], [g.m0, y], [g.m0 + g.mw, y], [g.cx, y - a.s * g.off]]; }
  function pos(pts, f) {
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d = f * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const t = d / seg[i]; return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, seg: i, L }; } d -= seg[i]; }
    const p = pts[pts.length - 1]; return { x: p[0], y: p[1], seg: seg.length - 1, L };
  }
  function arrow2d(x, y, dx, dy, L, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x - dx * L, y - dy * L); ctx.lineTo(x + dx * L, y + dy * L); ctx.stroke();
    const an = Math.atan2(dy, dx), hx = x + dx * L, hy = y + dy * L;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 5.5 * Math.cos(an - .5), hy - 5.5 * Math.sin(an - .5)); ctx.lineTo(hx - 5.5 * Math.cos(an + .5), hy - 5.5 * Math.sin(an + .5)); ctx.closePath(); ctx.fill();
  }
  function axisGlyph(x, y, dirAx, sign, L, col) {
    if (dirAx === 'y') { ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, L * .75, 0, Math.PI * 2); ctx.stroke();
      if (sign > 0) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); } else { const k = L * .5; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); } return; }
    if (dirAx === 'z') arrow2d(x, y, 0, -sign, L, col); else arrow2d(x, y, sign, 0, L, col);
  }
  function draw() {
    const g = G(), { W, H, fs } = g; if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const [kp, km] = AXES[ax].k;
    for (const box of ['A', 'B']) {
      const y = g.lanes[box], c = cnt[box], tot = c[0] + c[1];
      // source box
      rrect(ctx, g.sx, y - g.mh / 2, g.sw, g.mh, 8); ctx.fillStyle = BAND; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = RED; ctx.font = `600 ${fs * 1.3}px "Space Grotesk", ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(box, g.sx + g.sw / 2, y - g.mh * .12);
      ctx.fillStyle = SOFT; ctx.font = `italic ${fs * .95}px ${MATH}`; ctx.fillText(box === 'A' ? 'all |→⟩' : '|↑⟩ or |↓⟩', g.sx + g.sw / 2, y + g.mh * .24);
      // beams
      ctx.strokeStyle = 'rgba(176,23,47,.32)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(g.sx + g.sw, y); ctx.lineTo(g.m0, y); ctx.stroke();
      for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(g.m0 + g.mw, y); ctx.lineTo(g.cx, y - s * g.off); ctx.stroke(); }
      // magnet
      rrect(ctx, g.m0, y - g.mh / 2, g.mw, g.mh, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();
      axisGlyph(g.m0 + g.mw / 2, y, ax, 1, Math.min(g.mw, g.mh) * .3, RED);
      // counters
      const cw = W - g.cx - W * .01, ch = Math.min(H * .17, 46);
      [[1, c[0], kp], [-1, c[1], km]].forEach(([s, n, k]) => {
        const yy = y - s * g.off;
        rrect(ctx, g.cx, yy - ch / 2, cw, ch, 7); ctx.fillStyle = BAND; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = `italic ${fs * 1.1}px ${MATH}`; ctx.fillText(`|${k}⟩`, g.cx + 7, yy);
        ctx.textAlign = 'right'; ctx.fillStyle = RED; ctx.font = `600 ${fs * 1.05}px ${SANS}`; ctx.fillText(tot ? `${Math.round(n / tot * 100)}%` : '–', g.cx + cw - 7, yy);
      });
    }
    // atoms: before the magnet they carry the arrow of their preparation; after it, the arrow of the result
    for (const a of atoms) {
      const p = pos(route(g, a), a.f), L = 6.5;
      if (p.seg < 1) { if (a.box === 'A') arrow2d(p.x, p.y, 1, 0, L, RED); else arrow2d(p.x, p.y, 0, -a.r[2], L, 'rgba(176,23,47,.75)'); }
      else if (p.seg >= 2) axisGlyph(p.x, p.y, ax, a.s, L, RED);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill(); }
    }
  }
  function readout() {
    const [kp, km] = AXES[ax].k, pc = b => { const t = cnt[b][0] + cnt[b][1]; return t ? cnt[b][0] / t : null; };
    const line = b => { const p = pc(b); return p === null ? `Box ${b}: no atoms yet` : `Box ${b}: <span class="k">|${kp}⟩</span> ${Math.round(p * 100)}% · <span class="k">|${km}⟩</span> ${Math.round((1 - p) * 100)}%`; };
    const pa = pc('A'), pb = pc('B'), na = cnt.A[0] + cnt.A[1], nb = cnt.B[0] + cnt.B[1];
    let verdict = '';
    if (na >= 40 && nb >= 40) verdict = Math.abs(pa - pb) < .15 ? '<br><span class="meta">With this magnet, the two boxes look exactly the same.</span>' : '<br><span class="meta warn">Now they look different! Box A gives one answer every time; box B still splits 50 : 50.</span>';
    res.innerHTML = line('A') + '<br>' + line('B') + verdict;
  }
  function reset() { atoms = []; cnt = { A: [0, 0], B: [0, 0] }; readout(); draw(); }
  function tally(a) { cnt[a.box][a.s > 0 ? 0 : 1]++; }
  function setRunning(on) { running = on; streamBtn.textContent = on ? 'Pause the beams' : 'Start the beams'; streamBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  dirBtns.forEach(b => b.addEventListener('click', () => { ax = b.dataset.ax; press(dirBtns, b); reset(); }));
  streamBtn.addEventListener('click', () => { if (reduce) { for (let i = 0; i < 50; i++) { tally(newAtom('A')); tally(newAtom('B')); } readout(); draw(); return; } setRunning(!running); });
  document.getElementById('mx1-many').addEventListener('click', () => { for (let i = 0; i < 500; i++) { tally(newAtom('A')); tally(newAtom('B')); } readout(); draw(); });
  document.getElementById('mx1-clear').addEventListener('click', reset);
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on) {
      if (running) { emitT += dt; while (emitT > .16) { emitT -= .16; if (atoms.length < 50) { atoms.push(newAtom('A'), newAtom('B')); } } }
      const g = G();
      for (const a of atoms) { const L = pos(route(g, a), 0).L || 1; a.f += dt * g.W * .26 / L; if (a.f >= 1) { tally(a); a.gone = true; } }
      if (atoms.some(a => a.gone)) { atoms = atoms.filter(a => !a.gone); readout(); }
      draw();
    }
    requestAnimationFrame(frame);
  }
  readout(); draw();
  if (reduce) streamBtn.textContent = 'Fire 50 atoms from each box'; else { setRunning(true); requestAnimationFrame(frame); }
}

/* ---------- 2. Build a mixture ---------- */
const c2 = document.getElementById('mx2');
if (c2) {
  const STATES = [['↑', [0, 0, 1]], ['↓', [0, 0, -1]], ['→', [1, 0, 0]], ['←', [-1, 0, 0]], ['⊙', [0, 1, 0]], ['⊗', [0, -1, 0]]];
  const ball = blochBall(c2), slider = document.getElementById('mx2-p'), pv = document.getElementById('mx2-pv');
  const out = { recipe: document.getElementById('mx2-recipe'), rho: document.getElementById('mx2-rho'), pur: document.getElementById('mx2-pur'), verdict: document.getElementById('mx2-verdict') };
  let A = 0, B = 1;
  const groups = ['mx2-a', 'mx2-b'].map((id, gi) => {
    const box = document.getElementById(id);
    return STATES.map(([k], i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span class="k">|${k}⟩</span>`; b.setAttribute('aria-label', `State ${gi + 1}: ${k}`); b.addEventListener('click', () => { if (gi) B = i; else A = i; update(); }); box.appendChild(b); return b; });
  });
  function update() {
    const p = +slider.value, a = STATES[A][1], b = STATES[B][1], r = a.map((c, i) => p * c + (1 - p) * b[i]), L = len(r);
    press(groups[0], groups[0][A]); press(groups[1], groups[1][B]);
    pv.textContent = Math.round(p * 100) + '%';
    const part = (w, k) => w > 0 ? `${Math.round(w * 100)}% <span class="k">|${k}⟩</span>` : '';
    out.recipe.innerHTML = 'In the bag: ' + [part(p, STATES[A][0]), part(1 - p, STATES[B][0])].filter(Boolean).join(' + ');
    out.rho.innerHTML = rhoHTML(r);
    out.pur.innerHTML = `<span class="k">Tr(ρ²)</span> = ${purity(r).toFixed(2)} · length of the Bloch vector = ${L.toFixed(2)}`;
    if (L > .999) out.verdict.innerHTML = `<b>Pure.</b> The point is on the surface. This one can be written as a single ket: <span class="k">|ψ⟩ = ${ketHTML(r)}</span>.`;
    else if (L < .001) out.verdict.innerHTML = '<b>Maximally mixed.</b> The point is at the very centre: <span class="k">ρ = I/2</span>. Every magnet direction gives 50 : 50.';
    else out.verdict.innerHTML = '<b>Mixed.</b> The point is inside the ball. No single <span class="k">|ψ⟩</span> describes this bag; only ρ does.';
    ball.set(() => {
      const items = [{ t: 'arrow', v: a, col: SOFT, w: 1.8, a: .8 }, { t: 'dot', v: a, col: SOFT, r: 5 }];
      if (B !== A) items.push({ t: 'arrow', v: b, col: SOFT, w: 1.8, a: .8 }, { t: 'dot', v: b, col: SOFT, r: 5 }, { t: 'seg', a, b, col: 'rgba(176,23,47,.55)' });
      items.push({ t: 'arrow', v: r, col: RED, w: 2.8 }, { t: 'dot', v: r, col: RED, r: 7 });
      return items;
    });
  }
  slider.addEventListener('input', update);
  const PRE = { z: [0, 1, .5], x: [2, 3, .5], pure: [2, 3, 1], part: [0, 2, .75] };
  document.querySelectorAll('[data-mix]').forEach(b => b.addEventListener('click', () => { const [a, bb, p] = PRE[b.dataset.mix]; A = a; B = bb; slider.value = p; update(); }));
  update();
}

/* ---------- 3. Mystery boxes ---------- */
const c3 = document.getElementById('mx3');
if (c3) {
  const ball = blochBall(c3), names = ['A', 'B', 'C', 'D', 'E'];
  const boxesEl = document.getElementById('mx3-boxes'), rowsEl = document.getElementById('mx3-rows'), est = document.getElementById('mx3-est'), which = document.getElementById('mx3-which');
  const tS = document.getElementById('mx3-t'), fS = document.getElementById('mx3-f'), tv = document.getElementById('mx3-tv'), fv = document.getElementById('mx3-fv');
  const dirBtns = [...document.querySelectorAll('#mx3-dir [data-dir]')], score = document.getElementById('mx3-score'), reveal = document.getElementById('mx3-reveal');
  const PRESET = { x: [90, 0], y: [90, 90], z: [0, 0] };
  let boxes = [], cur = 0, checked = false;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function makeBox(kind) {
    if (kind === 'pureAxis') { const [k, v] = shuffle([['↑', [0, 0, 1]], ['↓', [0, 0, -1]], ['→', [1, 0, 0]], ['←', [-1, 0, 0]], ['⊙', [0, 1, 0]], ['⊗', [0, -1, 0]]])[0]; return { r: v, pure: true, recipe: `Every atom in the same state <span class="k">|${k}⟩</span>.` }; }
    if (kind === 'pureRand') { const d = isoDir(); return { r: d, pure: true, recipe: `Every atom in the same state <span class="k">|ψ⟩ = ${ketHTML(d)}</span>.` }; }
    if (kind === 'zero') { const [a, b] = shuffle([['↑', '↓'], ['→', '←'], ['⊙', '⊗']])[0]; return { r: [0, 0, 0], pure: false, recipe: `Half the atoms <span class="k">|${a}⟩</span>, half <span class="k">|${b}⟩</span>. That is the maximally mixed state, <span class="k">ρ = I/2</span>: any other 50 : 50 pair of opposite states gives the same ρ.` }; }
    const L = .25 + .4 * Math.random(), d = isoDir(), p = (1 + L) / 2;
    return { r: d.map(c => c * L), pure: false, recipe: `${Math.round(p * 100)}% of the atoms in <span class="k">|ψ⟩ = ${ketHTML(d)}</span>, the other ${100 - Math.round(p * 100)}% in the opposite state.` };
  }
  function newRound() {
    const nPure = Math.random() < .5 ? 2 : 3, kinds = ['pureAxis', 'pureRand', 'zero', 'part'];
    kinds.push(nPure === 3 ? 'pureRand' : 'part');
    boxes = shuffle(kinds).map(makeBox).map(b => ({ ...b, meas: {}, guess: null }));
    cur = 0; checked = false; score.textContent = ''; reveal.innerHTML = '';
    buildCards(); select(0);
  }
  function buildCards() {
    boxesEl.replaceChildren();
    boxes.forEach((b, i) => {
      const card = document.createElement('div'); card.className = 'mbox';
      card.innerHTML = `<button type="button" class="pick">Box ${names[i]}<small></small></button><div class="seg"><button type="button" data-g="pure">Pure</button><button type="button" data-g="mixed">Mixed</button></div><p class="mark" aria-live="polite"></p>`;
      card.querySelector('.pick').addEventListener('click', () => select(i));
      const gb = [...card.querySelectorAll('[data-g]')];
      gb.forEach(g => g.addEventListener('click', () => { if (checked) return; b.guess = g.dataset.g; press(gb, g); }));
      press(gb, null); b.card = card; boxesEl.appendChild(card);
    });
  }
  const dir = () => dirOf(+tS.value, +fS.value);
  function dirLabel(t, f) { if (t === 0) return 'z'; if (t === 180) return '−z'; if (t === 90 && f === 0) return 'x'; if (t === 90 && f === 90) return 'y'; if (t === 90 && f === 180) return '−x'; if (t === 90 && f === 270) return '−y'; return `${t}°, ${f}°`; }
  function syncDir() {
    const t = +tS.value, f = +fS.value; tv.textContent = t + '°'; fv.textContent = f + '°';
    press(dirBtns, dirBtns.find(b => PRESET[b.dataset.dir][0] === t && (t === 0 || PRESET[b.dataset.dir][1] === f)) || null);
    draw();
  }
  function estimate(b) { const g = k => b.meas[k] ? (b.meas[k].p - b.meas[k].m) / (b.meas[k].p + b.meas[k].m) : null; const v = [g('x'), g('y'), g('z')]; return v.every(c => c !== null) ? v : null; }
  function table() {
    const b = boxes[cur], keys = Object.keys(b.meas);
    rowsEl.innerHTML = keys.length ? keys.map(k => { const m = b.meas[k], n = m.p + m.m; return `<tr><th scope="row">${k}</th><td>${m.p}</td><td>${m.m}</td><td>${num((m.p - m.m) / n)}</td></tr>`; }).join('')
      : '<tr><td colspan="4" class="meta">Nothing measured yet. Fire some atoms.</td></tr>';
    const e = estimate(b);
    if (e) { const S2 = dot(e, e); est.innerHTML = `Averages along x, y, z: (${e.map(c => num(c)).join(', ')}).<br>x² + y² + z² = <b>${S2.toFixed(2)}</b>. Close to 1 means pure (randomness can push it a little above 1); clearly less than 1 means mixed. Your estimate is the hollow circle in the ball.`; }
    else { const miss = ['x', 'y', 'z'].filter(k => !b.meas[k]); est.textContent = `Measure along ${miss.join(', ').replace(/, ([^,]*)$/, ' and $1')} too, and the estimate of the Bloch vector will appear.`; }
  }
  function draw() {
    const b = boxes[cur]; if (!b) return; const e = estimate(b), n = dir();
    ball.set(() => {
      const items = [{ t: 'arrow', v: n.map(c => c * 1.18), col: INK, w: 2 }];
      if (e) items.push({ t: 'dot', v: e, col: RED, r: 8, hollow: true });
      if (checked) items.push({ t: 'arrow', v: b.r, col: RED, w: 2.6 }, { t: 'dot', v: b.r, col: RED, r: 6 });
      return items;
    });
  }
  function showReveal() {
    const b = boxes[cur];
    reveal.innerHTML = checked ? `<b>Box ${names[cur]}: ${b.pure ? 'pure' : 'mixed'}.</b> Recipe: ${b.recipe}<br><span class="k">ρ</span> = ${rhoHTML(b.r)} &nbsp; <span class="k">Tr(ρ²)</span> = ${purity(b.r).toFixed(2)}. The solid red arrow in the ball is the true state.` : '';
  }
  function select(i) {
    cur = i; boxes.forEach((b, j) => b.card.classList.toggle('on', j === i));
    boxes.forEach((b, j) => b.card.querySelector('.pick').setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    which.innerHTML = `Measuring <b>box ${names[i]}</b>. Magnet direction:`;
    table(); draw(); showReveal();
  }
  function fire() {
    const b = boxes[cur], t = +tS.value, f = +fS.value, k = dirLabel(t, f), n = dir(), m = b.meas[k] || (b.meas[k] = { p: 0, m: 0 });
    for (let i = 0; i < 500; i++) click(b.r, n) > 0 ? m.p++ : m.m++;
    const tot = Object.values(b.meas).reduce((s, x) => s + x.p + x.m, 0);
    b.card.querySelector('small').textContent = `${tot} atoms measured`;
    table(); draw();
  }
  dirBtns.forEach(bt => bt.addEventListener('click', () => { const [t, f] = PRESET[bt.dataset.dir]; tS.value = t; fS.value = f; syncDir(); }));
  tS.addEventListener('input', syncDir); fS.addEventListener('input', syncDir);
  document.getElementById('mx3-fire').addEventListener('click', fire);
  document.getElementById('mx3-new').addEventListener('click', newRound);
  document.getElementById('mx3-check').addEventListener('click', () => {
    const left = boxes.filter(b => !b.guess).length;
    if (left) { score.textContent = `Mark every box first: ${left} still without an answer.`; return; }
    checked = true;
    let right = 0;
    boxes.forEach((b, i) => { const ok = (b.guess === 'pure') === b.pure; right += ok; b.card.classList.toggle('right', ok); b.card.classList.toggle('wrong', !ok); b.card.querySelector('.mark').textContent = `${ok ? '✓' : '✗'} ${b.pure ? 'pure' : 'mixed'}`; b.card.querySelectorAll('[data-g]').forEach(x => x.disabled = true); });
    score.textContent = right === 5 ? '5 out of 5. You can tell pure from mixed!' : `${right} out of 5. Tap a box to see its recipe, then try "New boxes".`;
    draw(); showReveal();
  });
  newRound(); syncDir();
}
}
