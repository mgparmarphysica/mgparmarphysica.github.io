/* Interactive quantum-information figures for the Research page:
   1. Bloch sphere (true 3D projection, state on the surface, gates, measurement)
   2. Bell-pair circuit with a shot histogram
   3. Two-level quantum Otto engine */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RED = '#b0172f', INK = '#1c1b19', SOFT = '#6b6862', COLD = '#2f6db0';
const MATH = '"STIX Two Text", "Times New Roman", serif';
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rot = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd]; };
const ease = p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function canvasSizer(cv, onResize) {
  const ctx = cv.getContext('2d'); const s = { ctx, W: 0, H: 0 };
  const fit = () => { const d = dpr(); s.W = cv.clientWidth; s.H = cv.clientHeight; cv.width = Math.round(s.W * d); cv.height = Math.round(s.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); onResize && onResize(); };
  const ro = new ResizeObserver(fit); ro.observe(cv); fit(); return s;
}
function visible(el) { const st = { on: true }; const io = new IntersectionObserver(es => { st.on = es[0].isIntersecting; }); io.observe(el); return st; }

/* ---------- 1. Bloch sphere ---------- */
const bc = document.getElementById('bloch');
if (bc) {
  const S = canvasSizer(bc), vis = visible(bc), ctx = S.ctx;
  let az = -0.55, el = 0.38, r = norm([0.55, 0.35, 0.76]), trail = [], auto = !reduce, t = 0, queue = [], cur = null, last = performance.now(), drag = null;
  const playBtn = document.getElementById('bloch-play'), out = document.getElementById('bloch-state'), msg = document.getElementById('bloch-msg');
  const p0bar = document.getElementById('bloch-p0'), p1bar = document.getElementById('bloch-p1'), p0t = document.getElementById('bloch-p0t'), p1t = document.getElementById('bloch-p1t');
  let R, cx, cy;
  const P = v => { const ca = Math.cos(az), sa = Math.sin(az), x1 = v[0] * ca - v[1] * sa, y1 = v[0] * sa + v[1] * ca, z = v[2], ce = Math.cos(el), se = Math.sin(el);
    return { x: cx + R * x1, y: cy - R * (z * ce + y1 * se), d: -y1 * ce + z * se }; };
  function curve(f, n, w, col, front, back) {
    let prev = P(f(0));
    for (let i = 1; i <= n; i++) { const q = P(f(i / n)); const fr = (prev.d + q.d) / 2 >= 0;
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = col; ctx.globalAlpha = fr ? front : back; ctx.lineWidth = w;
      ctx.setLineDash(fr ? [] : [3, 4]); ctx.stroke(); prev = q; }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  function label(v, txt, col, size) { const q = P(v); ctx.globalAlpha = q.d >= -0.05 ? 1 : .45; ctx.fillStyle = col; ctx.font = `italic ${size}px ${MATH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, q.x, q.y); ctx.globalAlpha = 1; }
  function draw() {
    const { W, H } = S; R = Math.min(W, H) * 0.36; cx = W / 2; cy = H / 2 + 2;
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(.7, 'rgba(176,23,47,.03)'); g.addColorStop(1, 'rgba(176,23,47,.09)');
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = RED; ctx.globalAlpha = .75; ctx.stroke(); ctx.globalAlpha = 1;
    const T = Math.PI * 2;
    curve(s => [Math.cos(s * T), Math.sin(s * T), 0], 120, 1, RED, .55, .2);
    curve(s => [Math.sin(s * T), 0, Math.cos(s * T)], 120, 1, RED, .25, .1);
    curve(s => [0, Math.sin(s * T), Math.cos(s * T)], 120, 1, RED, .25, .1);
    for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) curve(s => ax.map(c => c * (2 * s - 1) * 1.12), 2, 1, SOFT, .7, .3);
    const fs = Math.max(13, R * .13);
    label([0, 0, 1.27], '|0⟩', INK, fs); label([0, 0, -1.27], '|1⟩', INK, fs);
    label([1.3, 0, 0], '|+⟩', SOFT, fs * .85); label([0, 1.3, 0], '|+i⟩', SOFT, fs * .85);
    // trail on the surface
    for (let i = 1; i < trail.length; i++) { const a = P(trail[i - 1]), b = P(trail[i]); const fr = (a.d + b.d) / 2 >= 0;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = (i / trail.length) * (fr ? .85 : .25); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // state vector, tip exactly on the sphere
    const tip = P(r), o = P([0, 0, 0]), front = tip.d >= 0;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(tip.x, tip.y); ctx.strokeStyle = RED; ctx.lineWidth = 2.6; ctx.globalAlpha = front ? 1 : .5; ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(tip.x, tip.y, front ? 7 : 5.5, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.globalAlpha = 1;
    let dx = tip.x - o.x, dy = tip.y - o.y; const L = Math.hypot(dx, dy); if (L < 12) { dx = 1; dy = -1; } const k = 22 / (Math.hypot(dx, dy));
    ctx.fillStyle = RED; ctx.font = `italic ${fs * 1.05}px ${MATH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = front ? 1 : .6;
    ctx.fillText('|ψ⟩', tip.x + dx * k, tip.y + dy * k); ctx.globalAlpha = 1;
  }
  let lastText = '';
  function readout() {
    const th = Math.acos(clamp(r[2], -1, 1)), ph = (Math.atan2(r[1], r[0]) * 180 / Math.PI + 360) % 360;
    const a = Math.cos(th / 2), b = Math.sin(th / 2), p0 = a * a;
    const txt = `|ψ⟩ = ${a.toFixed(2)} |0⟩ + ${b.toFixed(2)} e<sup>i·${ph.toFixed(0)}°</sup> |1⟩`;
    if (txt !== lastText) { out.innerHTML = txt; lastText = txt; }
    p0bar.style.width = (p0 * 100).toFixed(1) + '%'; p1bar.style.width = ((1 - p0) * 100).toFixed(1) + '%';
    p0t.textContent = p0.toFixed(2); p1t.textContent = (1 - p0).toFixed(2);
  }
  function pushTrail() { const lt = trail[trail.length - 1]; if (!lt || Math.hypot(lt[0] - r[0], lt[1] - r[1], lt[2] - r[2]) > .012) { trail.push(r.slice()); if (trail.length > 220) trail.shift(); } }
  function rotateTo(target, dur) { const ax = cross(r, target); const ang = Math.acos(clamp(dot(r, target), -1, 1)); if (ang < 1e-3) return; queue.push({ axis: Math.hypot(...ax) < 1e-6 ? [1, 0, 0] : norm(ax), angle: ang, dur }); }
  const GATES = { X: [[1, 0, 0], Math.PI], Y: [[0, 1, 0], Math.PI], Z: [[0, 0, 1], Math.PI], H: [norm([1, 0, 1]), Math.PI], S: [[0, 0, 1], Math.PI / 2], T: [[0, 0, 1], Math.PI / 4] };
  function setAuto(on) { auto = on; playBtn.textContent = on ? 'Pause drift' : 'Resume drift'; playBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  document.querySelectorAll('[data-gate]').forEach(b => b.addEventListener('click', () => {
    setAuto(false); const g = b.dataset.gate;
    if (g === 'reset') { rotateTo([0, 0, 1], .8); msg.textContent = 'Reset to |0⟩.'; }
    else if (g === 'measure') {
      const p0 = (1 + r[2]) / 2, res = Math.random() < p0 ? 0 : 1;
      rotateTo([0, 0, res ? -1 : 1], .45); msg.textContent = `Measured |${res}⟩ (it had probability ${(res ? 1 - p0 : p0).toFixed(2)}). The state collapsed.`;
    } else { const [axis, angle] = GATES[g]; queue.push({ axis, angle, dur: .9 }); msg.textContent = `Applied ${g}: a ${angle === Math.PI ? '180°' : angle === Math.PI / 2 ? '90°' : '45°'} rotation of the sphere.`; }
  }));
  playBtn.addEventListener('click', () => { setAuto(!auto); msg.textContent = auto ? 'Drifting: the qubit is driven by a slowly changing field.' : 'Paused. Try the gates.'; });
  bc.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; bc.setPointerCapture(e.pointerId); });
  bc.addEventListener('pointermove', e => { if (!drag) return; az += (e.clientX - drag.x) * .01; el = clamp(el + (e.clientY - drag.y) * .01, -1.2, 1.2); drag = { x: e.clientX, y: e.clientY }; if (reduce) draw(); });
  const end = () => { drag = null; }; bc.addEventListener('pointerup', end); bc.addEventListener('pointercancel', end);
  setAuto(auto);
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on) {
      if (!cur && queue.length) cur = { ...queue.shift(), start: r.slice(), e: 0 };
      if (cur) { cur.e += dt; const p = Math.min(1, cur.e / cur.dur); r = norm(rot(cur.start, cur.axis, cur.angle * ease(p))); if (p >= 1) cur = null; }
      else if (auto) {
        t += dt;
        // driven qubit: rotation axis and Rabi rate both wander, so the state sweeps the whole sphere at uneven speed
        const n = norm([Math.sin(.23 * t) * Math.cos(.11 * t), Math.cos(.17 * t + .6), Math.sin(.31 * t + 1)]);
        const w = 1.0 + .85 * Math.sin(.37 * t) + .35 * Math.sin(1.3 * t);
        r = norm(rot(r, n, w * dt));
      }
      if (!drag && auto) az += .06 * dt;
      pushTrail(); draw(); readout();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ---------- 2. Bell pair circuit ---------- */
const bell = document.getElementById('bell-svg');
if (bell) {
  const pulses = [document.getElementById('pulse0'), document.getElementById('pulse1')];
  const stateEl = document.getElementById('bell-state'), cnotEl = document.getElementById('cnot'), ent = document.getElementById('bell-ent');
  const outs = [document.getElementById('out0'), document.getElementById('out1')], total = document.getElementById('bell-total');
  const counts = { '00': 0, '01': 0, '10': 0, '11': 0 }, vis = visible(bell);
  let x = 60, running = !reduce, shotting = false, wait = 0, last = performance.now();
  const X0 = 60, XH = 170, XC = 300, XM = 470;
  function sample() { const a = Math.random() < .5 ? 0 : 1; const b = ent.checked ? a : 0; return `${a}${b}`; }
  function render() {
    const tot = Object.values(counts).reduce((s, v) => s + v, 0), mx = Math.max(1, ...Object.values(counts));
    for (const k in counts) { document.getElementById('bar' + k).style.width = (counts[k] / mx * 100) + '%'; document.getElementById('cnt' + k).textContent = counts[k]; }
    total.textContent = tot;
  }
  function stage(px) {
    const c = ent.checked;
    if (px < XH) stateEl.innerHTML = '|ψ⟩ = |00⟩';
    else if (px < XC || !c) stateEl.innerHTML = '|ψ⟩ = (|00⟩ + |10⟩) / √2' + (c ? '' : ' <span class="meta">· not entangled</span>');
    else stateEl.innerHTML = '|ψ⟩ = (|00⟩ + |11⟩) / √2 <span class="meta">· entangled Bell state</span>';
  }
  function place(px) { pulses.forEach(p => { p.setAttribute('cx', px); p.style.opacity = px > X0 && px < XM ? 1 : 0; }); }
  function finish() { const o = sample(); counts[o]++; outs[0].textContent = o[0]; outs[1].textContent = o[1]; outs.forEach(e => { e.classList.remove('flash'); void e.getBBox(); e.classList.add('flash'); }); stateEl.innerHTML = `Measured <b>${o}</b> <span class="meta">· the state collapsed</span>`; render(); }
  function oneShot() { shotting = true; x = X0; outs.forEach(e => e.textContent = '?'); }
  document.getElementById('bell-one').addEventListener('click', () => { running = false; oneShot(); });
  document.getElementById('bell-many').addEventListener('click', () => { running = false; for (let i = 0; i < 100; i++) counts[sample()]++; render(); stateEl.innerHTML = 'Ran 100 shots at once.'; });
  document.getElementById('bell-clear').addEventListener('click', () => { for (const k in counts) counts[k] = 0; render(); outs.forEach(e => e.textContent = '?'); stage(X0); });
  ent.addEventListener('change', () => { cnotEl.style.opacity = ent.checked ? 1 : .15; for (const k in counts) counts[k] = 0; render(); stage(x); });
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on) {
      if (shotting) { x += 170 * dt; place(x); stage(x); if (x >= XM) { shotting = false; place(XM + 1); finish(); wait = 1.1; } }
      else if (running) { wait -= dt; if (wait <= 0) oneShot(); }
    }
    requestAnimationFrame(frame);
  }
  render(); stage(X0); place(0);
  requestAnimationFrame(frame);
}

/* ---------- 3. Quantum Otto engine ---------- */
const oc = document.getElementById('otto');
if (oc) {
  const S = canvasSizer(oc), vis = visible(oc), ctx = S.ctx;
  const rw = document.getElementById('otto-w'), rt = document.getElementById('otto-t');
  const rwv = document.getElementById('otto-wv'), rtv = document.getElementById('otto-tv');
  const eff = document.getElementById('otto-eff'), carnot = document.getElementById('otto-carnot'), work = document.getElementById('otto-work'), note = document.getElementById('otto-note'), stroke = document.getElementById('otto-stroke');
  let s = 0, last = performance.now();
  const pop = (w, T) => 1 / (1 + Math.exp(w / T));
  function params() { const wc = +rw.value, tc = +rt.value; const pH = pop(1, 1), pC = pop(wc, tc); return { wc, tc, pH, pC }; }
  function update() {
    const { wc, tc, pH, pC } = params(); rwv.textContent = wc.toFixed(2); rtv.textContent = tc.toFixed(2);
    const W = (1 - wc) * (pH - pC);
    carnot.textContent = ((1 - tc) * 100).toFixed(0) + '%';
    if (pH > pC) { eff.textContent = ((1 - wc) * 100).toFixed(0) + '%'; work.innerHTML = W.toFixed(3) + ' ħω<sub>h</sub>'; note.textContent = 'Working as an engine: heat flows in from the hot bath and part of it comes out as work.'; note.className = 'meta'; }
    else { eff.textContent = '—'; work.innerHTML = '0 (no work out)'; note.innerHTML = 'Not an engine here: the Otto cycle only gives work when T<sub>c</sub>/T<sub>h</sub> &lt; ω<sub>c</sub>/ω<sub>h</sub>. Raise the gap ratio or cool the cold bath.'; note.className = 'meta warn'; }
    if (reduce) draw();
  }
  rw.addEventListener('input', update); rt.addEventListener('input', update);
  function state(sv) {
    const { wc, pH, pC } = params(); const k = Math.floor(sv) % 4, f = ease(sv - Math.floor(sv));
    if (k === 0) return { w: 1 + (wc - 1) * f, p: pH, k };
    if (k === 1) return { w: wc, p: pH + (pC - pH) * f, k };
    if (k === 2) return { w: wc + (1 - wc) * f, p: pC, k };
    return { w: 1, p: pC + (pH - pC) * f, k };
  }
  const NAMES = ['Adiabatic compression: the gap shrinks, populations stay fixed', 'Cold bath: the qubit cools and releases heat', 'Adiabatic expansion: the gap widens back', 'Hot bath: the qubit absorbs heat'];
  function draw() {
    const { W, H } = S; ctx.clearRect(0, 0, W, H);
    const narrow = H > W * .7;
    const plot = narrow ? { x: 46, y: 16, w: W - 62, h: H * .52 } : { x: 54, y: 18, w: W * .58 - 70, h: H - 62 };
    const lev = narrow ? { x: 20, y: plot.y + plot.h + 52, w: W - 40, h: H - plot.h - 78 } : { x: W * .62, y: 22, w: W * .36, h: H - 50 };
    const { wc, pH, pC } = params(); const st = state(s);
    const X = w => plot.x + (w / 1.1) * plot.w, Y = p => plot.y + plot.h - (p / .5) * plot.h;
    // axes
    ctx.strokeStyle = SOFT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(plot.x, plot.y); ctx.lineTo(plot.x, plot.y + plot.h); ctx.lineTo(plot.x + plot.w, plot.y + plot.h); ctx.stroke();
    ctx.fillStyle = SOFT; ctx.font = `13px "IBM Plex Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('energy gap ω', plot.x + plot.w / 2, plot.y + plot.h + 22);
    ctx.save(); ctx.translate(plot.x - 34, plot.y + plot.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('excited population p', 0, 0); ctx.restore();
    ctx.textBaseline = 'top'; ctx.fillText('ωc', X(wc), plot.y + plot.h + 4); ctx.fillText('ωh', X(1), plot.y + plot.h + 4);
    // cycle area = work
    ctx.beginPath(); ctx.moveTo(X(1), Y(pH)); ctx.lineTo(X(wc), Y(pH)); ctx.lineTo(X(wc), Y(pC)); ctx.lineTo(X(1), Y(pC)); ctx.closePath();
    ctx.fillStyle = pH > pC ? 'rgba(176,23,47,.10)' : 'rgba(107,104,98,.10)'; ctx.fill();
    const seg = (a, b, col, dash) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.setLineDash(dash ? [5, 4] : []); ctx.stroke(); ctx.setLineDash([]); };
    seg([X(1), Y(pH)], [X(wc), Y(pH)], INK, true); seg([X(wc), Y(pH)], [X(wc), Y(pC)], COLD); seg([X(wc), Y(pC)], [X(1), Y(pC)], INK, true); seg([X(1), Y(pC)], [X(1), Y(pH)], RED);
    ctx.fillStyle = INK; ctx.font = `600 13px "IBM Plex Sans", sans-serif`; ctx.textBaseline = 'middle';
    [['A', 1, pH, 10, -10], ['B', wc, pH, -12, -10], ['C', wc, pC, -12, 12], ['D', 1, pC, 10, 12]].forEach(([n, w, p, dx, dy]) => ctx.fillText(n, X(w) + dx, Y(p) + dy));
    ctx.beginPath(); ctx.arc(X(st.w), Y(st.p), 6.5, 0, Math.PI * 2); ctx.fillStyle = st.k === 1 ? COLD : RED; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    // energy-level picture
    const gap = st.w * (lev.h - 46), g0 = lev.y + lev.h - 14, e1 = g0 - gap, mid = lev.x + lev.w / 2, half = Math.min(80, lev.w * .32);
    const bathCol = st.k === 1 ? COLD : st.k === 3 ? RED : null;
    if (bathCol) { ctx.fillStyle = bathCol; ctx.globalAlpha = .08; ctx.fillRect(lev.x, lev.y, lev.w, lev.h); ctx.globalAlpha = 1;
      ctx.fillStyle = bathCol; ctx.font = `600 13px "IBM Plex Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(st.k === 1 ? 'in contact with cold bath' : 'in contact with hot bath', mid, lev.y + 4); }
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(mid - half, g0); ctx.lineTo(mid + half, g0); ctx.moveTo(mid - half, e1); ctx.lineTo(mid + half, e1); ctx.stroke();
    ctx.beginPath(); ctx.arc(mid, e1 - 9, 8, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.globalAlpha = .15 + st.p * 1.7; ctx.fill();
    ctx.beginPath(); ctx.arc(mid, g0 - 9, 8, 0, Math.PI * 2); ctx.globalAlpha = .15 + (1 - st.p) * .85; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = SOFT; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mid + half + 14, g0); ctx.lineTo(mid + half + 14, e1); ctx.stroke();
    ctx.fillStyle = SOFT; ctx.font = `italic 15px ${MATH}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('ħω', mid + half + 20, (g0 + e1) / 2);
    ctx.font = `13px "IBM Plex Sans", sans-serif`; ctx.textAlign = 'right'; ctx.fillText(`p = ${st.p.toFixed(2)}`, mid - half - 8, e1); ctx.fillText(`${(1 - st.p).toFixed(2)}`, mid - half - 8, g0);
    stroke.textContent = NAMES[st.k];
  }
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (vis.on && !reduce) { s = (s + dt * .45) % 4; draw(); } requestAnimationFrame(frame); }
  update(); draw(); requestAnimationFrame(frame);
}
}
