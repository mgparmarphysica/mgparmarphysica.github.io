/* Stern–Gerlach simulations for the Learn Quantum page:
   1. One magnet: classical prediction (continuous band) vs nature (two spots)
   2. Magnets in a row (Sakurai's sequential Stern–Gerlach experiments), with "guess first" presets
   Spin state is tracked as a unit Bloch vector r. A magnet measuring along n gives + with probability (1 + r·n)/2,
   after which r = ±n. Atoms from the oven are unpolarised (r uniform on the sphere). */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RED = '#b0172f', INK = '#1c1b19', SOFT = '#6b6862', BAND = '#fbf4f5', RULE = '#d9cfd0';
const MATH = '"STIX Two Text", "Times New Roman", serif', SANS = '"IBM Plex Sans", system-ui, sans-serif';
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const isoDir = () => { const z = 2 * Math.random() - 1, p = 2 * Math.PI * Math.random(), s = Math.sqrt(1 - z * z); return [s * Math.cos(p), s * Math.sin(p), z]; };
function sizer(cv, onResize) {
  const ctx = cv.getContext('2d'), s = { ctx, W: 0, H: 0 };
  let ready = false;
  const fit = () => { const d = dpr(); s.W = cv.clientWidth; s.H = cv.clientHeight; cv.width = Math.round(s.W * d); cv.height = Math.round(s.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); ready && onResize && onResize(); };
  fit(); ready = true; new ResizeObserver(fit).observe(cv); return s;
}
function visible(el) { const st = { on: true }; new IntersectionObserver(es => { st.on = es[0].isIntersecting; }).observe(el); return st; }
function press(btns, on) { btns.forEach(b => b.setAttribute('aria-pressed', b === on ? 'true' : 'false')); }
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function oven(ctx, x, y, w, h, fs) {
  rrect(ctx, x, y - h / 2, w, h, 6); ctx.fillStyle = BAND; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.stroke();
  const g = ctx.createRadialGradient(x + w, y, 1, x + w, y, h * .55); g.addColorStop(0, 'rgba(230,120,40,.55)'); g.addColorStop(1, 'rgba(230,120,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + w, y, h * .55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(176,23,47,.55)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) { const fx = x + w * (.25 + .25 * i); ctx.beginPath(); ctx.moveTo(fx, y + h * .32); ctx.quadraticCurveTo(fx - 4, y + h * .12, fx, y - h * .02); ctx.quadraticCurveTo(fx + 4, y - h * .16, fx, y - h * .3); ctx.stroke(); }
  ctx.fillStyle = SOFT; ctx.font = `${fs}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('oven', Math.max(x + w / 2, ctx.measureText('oven').width / 2 + 1), y + h / 2 + 6);
}

/* ---------- 1. One magnet ---------- */
const c1 = document.getElementById('sg1');
if (c1) {
  const S = sizer(c1, () => draw()), vis = visible(c1), ctx = S.ctx;
  const modeBtns = [...document.querySelectorAll('[data-mode]')], streamBtn = document.getElementById('sg1-stream');
  const slider = document.getElementById('sg1-s'), sv = document.getElementById('sg1-sv'), countEl = document.getElementById('sg1-count'), note = document.getElementById('sg1-note');
  let mode = 'quantum', s = +slider.value, atoms = [], hits = [], running = false, emitT = 0, last = performance.now();
  const G = () => {
    const { W, H } = S, narrow = W < 560;
    const ov = { x: W * .012, w: W * (narrow ? .085 : .07), h: H * .24 };
    return { W, H, narrow, cy: H * .47, ov, x0: ov.x + ov.w, slit: W * .17, m0: W * .27, m1: W * .53, sc0: W * .76, sc1: W * .985, gap: H * .12, D: H * .3, fs: clamp(W * .022, 11.5, 14) };
  };
  function zOf(g, x, dz) {
    const L = g.m1 - g.m0, k = g.D / (L * (L + 2 * (g.sc0 - g.m1)));
    if (x <= g.m0) return 0;
    if (x <= g.m1) return dz * k * (x - g.m0) ** 2;
    return dz * (k * L * L + 2 * k * L * (x - g.m1));
  }
  function newAtom() {
    if (mode === 'classical') { const mz = 2 * Math.random() - 1; return { f: 0, mz, sx: (Math.random() < .5 ? -1 : 1) * Math.sqrt(1 - mz * mz), done: true, s }; }
    return { f: 0, mz: 0, sx: 0, done: false, s };
  }
  function land(a) {
    if (!a.done) { a.mz = Math.random() < .5 ? 1 : -1; a.done = true; }
    hits.push({ dz: a.mz * a.s, jx: clamp(gauss() * .45, -1.2, 1.2), jy: gauss(), q: mode });
    if (hits.length > 2000) hits.shift();
    readout();
  }
  function fire() { const a = newAtom(); if (reduce) { land(a); draw(); } else atoms.push(a); }
  function readout() {
    const n = hits.length;
    sv.textContent = Math.round(s * 100) + '%';
    if (!n) countEl.textContent = 'No atoms on the screen yet.';
    else if (s === 0) countEl.textContent = `Atoms on the screen: ${n}. Magnet off: they all land in one spot.`;
    else if (mode === 'quantum') { const up = hits.filter(h => h.dz > 0).length; countEl.textContent = `Atoms on the screen: ${n} · top spot: ${up} · bottom spot: ${n - up} · in between: 0`; }
    else countEl.textContent = `Atoms on the screen: ${n}, spread all along a continuous band.`;
    note.textContent = mode === 'quantum'
      ? 'What nature does: each atom ends up in one of just two spots, never in between. Before the magnet you cannot say which one; the atom "decides" only when it is measured.'
      : 'Classical prediction: each tiny magnet points in its own random direction, so atoms are pushed by every possible amount and the screen fills a continuous band.';
  }
  function draw() {
    const g = G(), { W, H, cy } = g; if (!W) return;
    ctx.clearRect(0, 0, W, H);
    oven(ctx, g.ov.x, cy, g.ov.w, g.ov.h, g.fs);
    // slit
    ctx.fillStyle = INK; ctx.fillRect(g.slit - 2, cy - H * .2, 4, H * .2 - 5); ctx.fillRect(g.slit - 2, cy + 5, 4, H * .2 - 5);
    // magnet poles: pointed top pole, flat bottom pole (field stronger near the top)
    ctx.fillStyle = 'rgba(176,23,47,.12)'; ctx.strokeStyle = RED; ctx.lineWidth = 1.5;
    rrect(ctx, g.m0, cy - H * .4, g.m1 - g.m0, H * .4 - g.gap, 6); ctx.fill(); ctx.stroke();
    rrect(ctx, g.m0, cy + g.gap, g.m1 - g.m0, H * .4 - g.gap, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = RED; ctx.font = `600 ${g.fs * 1.15}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', (g.m0 + g.m1) / 2, cy - H * .26); ctx.fillText('S', (g.m0 + g.m1) / 2, cy + H * .26);
    ctx.fillStyle = SOFT; ctx.font = `${g.fs}px ${SANS}`; ctx.textBaseline = 'top';
    ctx.fillText(g.narrow ? 'magnet' : 'magnet (field stronger near N)', (g.m0 + g.m1) / 2, cy + H * .4 + 6);
    // screen, seen face-on
    const st = cy - H * .42, sh = H * .84;
    rrect(ctx, g.sc0, st, g.sc1 - g.sc0, sh, 6); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = RULE; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = SOFT; ctx.fillText('screen', (g.sc0 + g.sc1) / 2, st + sh + 6);
    // faint guides: where atoms can go
    const pathAt = (dz, a) => { ctx.beginPath(); for (let x = g.x0; x <= g.sc0; x += 4) { const y = cy - zOf(g, x, dz); x === g.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.strokeStyle = `rgba(176,23,47,${a})`; ctx.lineWidth = 1; ctx.stroke(); };
    if (mode === 'classical' && s > 0) {
      ctx.beginPath(); for (let x = g.m0; x <= g.sc0; x += 4) ctx.lineTo(x, cy - zOf(g, x, s)); for (let x = g.sc0; x >= g.m0; x -= 4) ctx.lineTo(x, cy - zOf(g, x, -s));
      ctx.fillStyle = 'rgba(176,23,47,.05)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(g.x0, cy); ctx.lineTo(g.m0, cy); ctx.strokeStyle = 'rgba(176,23,47,.14)'; ctx.stroke();
    } else { pathAt(s, .14); pathAt(-s, .14); }
    // hits
    const scx = (g.sc0 + g.sc1) / 2, sw = (g.sc1 - g.sc0) * .36;
    ctx.fillStyle = RED;
    for (const h of hits) { ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(scx + h.jx * sw, cy - h.dz * g.D + h.jy * H * .016, 1.8, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1;
    // atoms in flight
    const L = clamp(W * .012, 6, 10);
    for (const a of atoms) {
      const x = g.x0 + a.f * (g.sc0 - g.x0), y = cy - zOf(g, x, a.mz * a.s);
      if (!a.done) { ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.fillStyle = 'rgba(176,23,47,.15)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.2832); ctx.fillStyle = 'rgba(176,23,47,.6)'; ctx.fill(); continue; }
      const dx = a.sx * L, dy = -a.mz * L;
      ctx.strokeStyle = RED; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.2832); ctx.fillStyle = RED; ctx.fill();
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, 6.2832); ctx.fill();
    }
  }
  function setRunning(on) { running = on; streamBtn.textContent = on ? 'Stop the beam' : 'Start the beam'; streamBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function clearAll() { atoms = []; hits = []; readout(); draw(); }
  modeBtns.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; press(modeBtns, b); clearAll(); }));
  document.getElementById('sg1-one').addEventListener('click', fire);
  streamBtn.addEventListener('click', () => { if (reduce) { for (let i = 0; i < 60; i++) fire(); return; } setRunning(!running); });
  document.getElementById('sg1-clear').addEventListener('click', clearAll);
  slider.addEventListener('input', () => { s = +slider.value; clearAll(); });
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on && !reduce) {
      if (running) { emitT += dt; while (emitT > .055) { emitT -= .055; if (atoms.length < 80) atoms.push(newAtom()); } }
      const g = G(), xm = (g.m0 - g.x0) / (g.sc0 - g.x0);
      for (const a of atoms) { a.f += dt * .5; if (!a.done && a.f >= xm) { a.mz = Math.random() < .5 ? 1 : -1; a.done = true; } if (a.f >= 1) { land(a); a.gone = true; } }
      atoms = atoms.filter(a => !a.gone);
      draw();
    }
    requestAnimationFrame(frame);
  }
  readout(); draw();
  if (!reduce) { setRunning(true); requestAnimationFrame(frame); }
}

/* ---------- 2. Magnets in a row ---------- */
const c2 = document.getElementById('sg2');
if (c2) {
  const S = sizer(c2, () => draw()), vis = visible(c2), ctx = S.ctx;
  const mags = [{ th: 0, pass: 1 }, { th: 0, pass: 1 }, { th: 0, pass: 1 }];
  let n = 2, atoms = [], plus = [0, 0, 0], minus = [0, 0, 0], running = !reduce, emitT = 0, last = performance.now();
  const streamBtn = document.getElementById('sg2-stream'), res = document.getElementById('sg2-res');
  const nBtns = [...document.querySelectorAll('#sg2-n [data-n]')], presetBtns = [...document.querySelectorAll('[data-preset]')];
  const quiz = document.getElementById('sg2-quiz'), qEl = document.getElementById('sg2-q'), optsEl = document.getElementById('sg2-opts'), ansEl = document.getElementById('sg2-a');
  const nvec = th => { const t = th * Math.PI / 180; return [Math.sin(t), 0, Math.cos(t)]; };
  const kets = th => th === 0 ? ['↑', '↓'] : th === 90 ? ['→', '←'] : th === 180 ? ['↓', '↑'] : ['+', '−'];
  const axisName = th => th === 0 ? 'z' : th === 90 ? 'x' : th === 180 ? '−z' : `${th}° from z`;

  function sample() {
    let r = isoDir(); const outs = [];
    for (let k = 0; k < n; k++) {
      const v = nvec(mags[k].th), p = (1 + r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) / 2, sg = Math.random() < p ? 1 : -1;
      r = v.map(c => c * sg); outs.push(sg);
      if (k < n - 1 && sg !== mags[k].pass) return { outs, blocked: true };
    }
    return { outs, blocked: false };
  }
  function tally(a) { a.outs.forEach((sg, k) => sg > 0 ? plus[k]++ : minus[k]++); }
  function G() {
    const { W, H } = S, narrow = W < 600, cy = H * .5;
    const xs = W * .085, xEnd = W * (narrow ? .78 : .83), slot = (xEnd - xs) / n;
    const bw = Math.min(slot * .42, 118, W * .17), bh = Math.min(H * .36, 100);
    const boxes = []; for (let k = 0; k < n; k++) { const l = xs + slot * k + slot * .2; boxes.push({ l, r: l + bw }); }
    boxes.forEach((b, k) => { const next = k < n - 1 ? boxes[k + 1].l : xEnd; b.bx = b.r + (next - b.r) * .45; b.next = next; });
    return { W, H, narrow, cy, xs, xEnd, boxes, bw, bh, off: H * .27, fs: clamp(W * .021, 11.5, 14.5) };
  }
  function route(g, a) {
    const { cy, off, boxes } = g, pts = [[g.xs, cy]];
    for (let k = 0; k < a.outs.length; k++) {
      const b = boxes[k], sg = a.outs[k]; if (!b) break;
      pts.push([b.l, cy], [b.r, cy]);
      if (k === n - 1) { pts.push([g.xEnd, cy - sg * off]); break; }
      pts.push([b.bx, cy - sg * off]);
      if (a.blocked && k === a.outs.length - 1) break;
    }
    return pts;
  }
  function at(pts, f) {
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d = f * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const t = seg[i] ? d / seg[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, L]; } d -= seg[i]; }
    const p = pts[pts.length - 1]; return [p[0], p[1], L];
  }
  function ket(txt, x, y, size, col, align) { ctx.fillStyle = col; ctx.font = `italic ${size}px ${MATH}`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`|${txt}⟩`, x, y); }
  function draw() {
    const g = G(), { W, H, cy, off, fs } = g; if (!W) return;
    ctx.clearRect(0, 0, W, H);
    oven(ctx, W * .01, cy, g.xs - W * .01 - 2, H * .22, fs);
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(176,23,47,.35)';
    ctx.beginPath(); ctx.moveTo(g.xs, cy); ctx.lineTo(g.boxes[0].l, cy); ctx.stroke();
    g.boxes.forEach((b, k) => {
      const m = mags[k], [kp, km] = kets(m.th), last = k === n - 1;
      // beams out of the magnet
      for (const sg of [1, -1]) {
        const y = cy - sg * off, passes = last || sg === m.pass;
        ctx.strokeStyle = passes ? 'rgba(176,23,47,.4)' : 'rgba(107,104,98,.35)'; ctx.setLineDash(passes ? [] : [4, 4]); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(b.r, cy);
        if (last) ctx.lineTo(g.xEnd, y); else { ctx.lineTo(b.bx, y); if (passes) ctx.lineTo(b.next, cy); }
        ctx.stroke(); ctx.setLineDash([]);
        const lx = last ? b.r + (g.xEnd - b.r) * .38 : b.r + (b.bx - b.r) * .5, ly = cy - sg * off * (last ? .38 : .5) - sg * (fs * .9);
        ket(sg > 0 ? kp : km, lx, ly, fs * 1.1, passes ? INK : SOFT);
        if (!last) {
          const cnt = sg > 0 ? plus[k] : minus[k];
          ctx.fillStyle = passes ? INK : SOFT; ctx.font = `600 ${fs}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = sg > 0 ? 'bottom' : 'top';
          ctx.fillText(passes || g.narrow ? String(cnt) : `${cnt} blocked`, b.bx, y - sg * 12);
          if (!passes) { ctx.fillStyle = INK; ctx.fillRect(b.bx - 3, y - 11, 6, 22); }
        }
      }
      // the magnet box with its measuring direction
      rrect(ctx, b.l, cy - g.bh / 2, g.bw, g.bh, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();
      const cx = (b.l + b.r) / 2, t = m.th * Math.PI / 180, dx = Math.sin(t), dy = -Math.cos(t), L = Math.min(g.bh, g.bw) * .32;
      ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx - dx * L, cy - dy * L); ctx.lineTo(cx + dx * L, cy + dy * L); ctx.stroke();
      const hx = cx + dx * L, hy = cy + dy * L, a = Math.atan2(dy, dx);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 9 * Math.cos(a - .45), hy - 9 * Math.sin(a - .45)); ctx.lineTo(hx - 9 * Math.cos(a + .45), hy - 9 * Math.sin(a + .45)); ctx.closePath(); ctx.fillStyle = RED; ctx.fill();
      ctx.fillStyle = SOFT; ctx.font = `${fs}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(g.narrow && m.th % 90 ? `${m.th}°` : axisName(m.th), cx, cy + g.bh / 2 + 5);
    });
    // counters after the last magnet
    const lm = mags[n - 1], [kp, km] = kets(lm.th), dw = W - g.xEnd - W * .01, dh = Math.min(H * .26, 70);
    const tot = plus[n - 1] + minus[n - 1];
    [[1, plus[n - 1], kp], [-1, minus[n - 1], km]].forEach(([sg, cnt, k]) => {
      const y = cy - sg * off;
      rrect(ctx, g.xEnd, y - dh / 2, dw, dh, 8); ctx.fillStyle = BAND; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 1.4; ctx.stroke();
      ket(k, g.xEnd + dw / 2, y - dh * .22, fs * 1.1, INK);
      ctx.fillStyle = RED; ctx.font = `600 ${fs * 1.3}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(cnt), g.xEnd + dw / 2, y + dh * .2);
      if (tot) { ctx.fillStyle = SOFT; ctx.font = `${fs * .9}px ${SANS}`; ctx.textBaseline = sg > 0 ? 'bottom' : 'top'; ctx.fillText(`${Math.round(cnt / tot * 100)}%`, g.xEnd + dw / 2, y - sg * (dh / 2 + 4)); }
    });
    // atoms
    ctx.fillStyle = RED;
    for (const a of atoms) { const [x, y] = at(route(g, a), a.f); ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.2832); ctx.fill(); }
  }
  function prediction() {
    if (n === 1) return .5;
    const prev = mags[n - 2], v0 = nvec(prev.th), v1 = nvec(mags[n - 1].th);
    return (1 + prev.pass * (v0[0] * v1[0] + v0[2] * v1[2])) / 2;
  }
  function readout() {
    const [kp, km] = kets(mags[n - 1].th), P = prediction(), a = plus[n - 1], b = minus[n - 1], t = a + b;
    const pct = x => Math.round(x * 100) + '%';
    res.innerHTML = (t ? `Atoms reaching the counters: ${t} · <span class="k">|${kp}⟩</span> ${pct(a / t)} · <span class="k">|${km}⟩</span> ${pct(b / t)}` : 'No atoms counted yet.')
      + `<br><span class="meta">Quantum mechanics predicts <span class="k">|${kp}⟩</span> ${pct(P)} and <span class="k">|${km}⟩</span> ${pct(1 - P)} at the last magnet.</span>`;
  }
  function reset() { atoms = []; plus = [0, 0, 0]; minus = [0, 0, 0]; readout(); draw(); }
  function fireMany(k) { for (let i = 0; i < k; i++) tally(sample()); readout(); draw(); }
  function setRunning(on) { running = on; streamBtn.textContent = on ? 'Pause the beam' : 'Start the beam'; streamBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }

  // "Build your own" controls
  const box = document.getElementById('sg2-mags'), rows = [];
  for (let i = 0; i < 3; i++) {
    const fs = document.createElement('fieldset'); fs.className = 'mag';
    fs.innerHTML = `<legend>Magnet ${i + 1}</legend>
<div class="row"><span class="lab">Measures</span><div class="seg"><button type="button" data-th="0">up / down (z)</button><button type="button" data-th="90">right / left (x)</button></div></div>
<div class="row"><label class="lab" for="sg2-th${i}">Tilt from z</label><input type="range" id="sg2-th${i}" min="0" max="180" step="5" value="0"><b class="thv"></b></div>
<div class="row pass"><span class="lab">Let through</span><div class="seg"><button type="button" data-pass="1"></button><button type="button" data-pass="-1"></button></div></div>
<p class="meta lastnote">Both beams go to the counters.</p>`;
    box.appendChild(fs);
    const r = { fs, th: [...fs.querySelectorAll('[data-th]')], pass: [...fs.querySelectorAll('[data-pass]')], range: fs.querySelector('input'), thv: fs.querySelector('.thv'), passRow: fs.querySelector('.pass'), lastNote: fs.querySelector('.lastnote') };
    r.th.forEach(b => b.addEventListener('click', () => { mags[i].th = +b.dataset.th; custom(); }));
    r.range.addEventListener('input', () => { mags[i].th = +r.range.value; custom(); });
    r.pass.forEach(b => b.addEventListener('click', () => { mags[i].pass = +b.dataset.pass; custom(); }));
    rows.push(r);
  }
  function sync() {
    press(nBtns, nBtns.find(b => +b.dataset.n === n));
    rows.forEach((r, i) => {
      const m = mags[i], [kp, km] = kets(m.th);
      r.fs.hidden = i >= n;
      press(r.th, r.th.find(b => +b.dataset.th === m.th) || null);
      r.range.value = m.th; r.thv.textContent = m.th + '°';
      r.pass[0].innerHTML = `<span class="k">|${kp}⟩</span>`; r.pass[1].innerHTML = `<span class="k">|${km}⟩</span>`;
      press(r.pass, r.pass[m.pass > 0 ? 0 : 1]);
      r.passRow.hidden = i === n - 1; r.lastNote.hidden = i !== n - 1;
    });
  }
  function custom() { quiz.hidden = true; press(presetBtns, null); sync(); reset(); }
  nBtns.forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; custom(); }));

  // Classic experiments: guess first, then run
  const PRESETS = [
    { n: 2, mags: [[0, 1], [0, 1]], q: 'The first magnet lets only <span class="k">|↑⟩</span> atoms through. The second magnet measures up/down again. What share comes out <span class="k">|↑⟩</span>?',
      opts: ['All of them', 'About half', 'None'], ans: 0,
      exp: 'All of them. An atom that has just been found <span class="k">|↑⟩</span> stays <span class="k">|↑⟩</span> when you check again. A measurement leaves the atom in the state it reported.' },
    { n: 2, mags: [[0, 1], [90, 1]], q: 'All atoms entering the second magnet are <span class="k">|↑⟩</span>. This magnet is turned sideways, to measure right/left. What happens?',
      opts: ['They all go right', 'Half go right, half go left', 'They all go left'], ans: 1,
      exp: 'Half and half, completely at random. An atom that is definitely up has no definite right or left; the sideways magnet forces it to pick one.' },
    { n: 3, mags: [[0, 1], [90, 1], [0, 1]], q: 'The first magnet throws away every <span class="k">|↓⟩</span> atom. The second keeps only the <span class="k">|→⟩</span> ones. Can any <span class="k">|↓⟩</span> atoms come out of the last magnet?',
      opts: ['No, they were all removed at the start', 'Yes, about half are down again', 'Yes, all of them are down'], ans: 1,
      exp: 'Yes, half are down again! Measuring right/left wiped out the memory of the up/down result. You cannot know both at once: measuring one property disturbs the other.' }
  ];
  presetBtns.forEach(b => b.addEventListener('click', () => {
    const P = PRESETS[+b.dataset.preset];
    n = P.n; P.mags.forEach(([th, pass], i) => { mags[i].th = th; mags[i].pass = pass; });
    sync(); reset(); setRunning(false); press(presetBtns, b);
    qEl.innerHTML = '<b>Guess first.</b> ' + P.q; ansEl.innerHTML = ''; ansEl.className = '';
    optsEl.innerHTML = ''; quiz.hidden = false;
    P.opts.forEach((o, i) => {
      const ob = document.createElement('button'); ob.type = 'button'; ob.textContent = o;
      ob.addEventListener('click', () => {
        [...optsEl.children].forEach((x, j) => { x.disabled = true; if (j === P.ans) x.classList.add('right'); });
        if (i !== P.ans) ob.classList.add('wrong');
        ansEl.innerHTML = `<b>${i === P.ans ? 'You got it.' : 'Not quite.'}</b> ${P.exp} The counters below show 1000 atoms.`;
        ansEl.className = i === P.ans ? 'ok' : 'no';
        fireMany(1000); if (!reduce) setRunning(true);
      });
      optsEl.appendChild(ob);
    });
  }));

  streamBtn.addEventListener('click', () => { if (reduce) { fireMany(50); return; } setRunning(!running); });
  document.getElementById('sg2-many').addEventListener('click', () => fireMany(1000));
  document.getElementById('sg2-clear').addEventListener('click', reset);
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on) {
      if (running) { emitT += dt; while (emitT > .12) { emitT -= .12; if (atoms.length < 40) { const a = sample(); a.f = 0; atoms.push(a); } } }
      const g = G(), speed = g.W * .3;
      for (const a of atoms) { const L = at(route(g, a), 0)[2] || 1; a.f += dt * speed / L; if (a.f >= 1) { tally(a); a.gone = true; readout(); } }
      atoms = atoms.filter(a => !a.gone);
      draw();
    }
    requestAnimationFrame(frame);
  }
  sync(); readout(); draw();
  if (reduce) streamBtn.textContent = 'Fire 50 atoms'; else { setRunning(true); requestAnimationFrame(frame); }
}
}
