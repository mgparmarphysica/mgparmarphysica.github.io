/* Background: a bath of interacting spins (2D XY model at finite temperature).
   The pointer acts as a local field and a cold spot: nearby spins line up and calm down.
   A click or tap on empty space sends out a "measurement" wave that collapses spins to up or down. */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas');
cv.className = 'bg-field'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');
let W = 0, H = 0, S = 38, cols = 0, rows = 0, ang, flash, px = -1, py = -1, lastMove = -1e9, waves = [], t = 0, last = performance.now(), acc = 0;
function size() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  S = W < 600 ? 32 : 40; cols = Math.ceil(W / S) + 1; rows = Math.ceil(H / S) + 1;
  ang = new Float32Array(cols * rows); flash = new Float32Array(cols * rows);
  for (let i = 0; i < ang.length; i++) ang[i] = Math.random() * Math.PI * 2;
  draw(0, 0, 0);
}
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function field() {
  if (performance.now() - lastMove < 4000 && px >= 0) return [px, py];
  // no pointer: the field point wanders slowly so the bath stays alive (and works on phones)
  return [W * (.5 + .38 * Math.sin(t * .13)), H * (.5 + .34 * Math.sin(t * .19 + 1.3))];
}
function step(dt) {
  t += dt;
  const [fx, fy] = field(), sig2 = 2 * (Math.min(W, H) * .2) ** 2, J = 1.6, Tbase = .9;
  const next = new Float32Array(ang.length);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i, a = ang[k], x = i * S, y = j * S;
    const dx = fx - x, dy = fy - y, near = Math.exp(-(dx * dx + dy * dy) / sig2);
    let torque = 0;
    // neighbour coupling (spins like to align with each other)
    if (i > 0) torque += Math.sin(ang[k - 1] - a); if (i < cols - 1) torque += Math.sin(ang[k + 1] - a);
    if (j > 0) torque += Math.sin(ang[k - cols] - a); if (j < rows - 1) torque += Math.sin(ang[k + cols] - a);
    torque *= J;
    // local field from the pointer: spins point towards it
    torque += 7 * near * Math.sin(Math.atan2(dy, dx) - a);
    const T = Tbase * (1 - .93 * near);
    next[k] = a + torque * dt + Math.sqrt(2 * T * dt) * gauss();
    flash[k] *= Math.exp(-dt * 1.6);
  }
  ang = next;
  // measurement waves
  for (const w of waves) {
    const r0 = w.r; w.r += 520 * dt;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const d = Math.hypot(i * S - w.x, j * S - w.y);
      if (d >= r0 && d < w.r) { const k = j * cols + i; ang[k] = Math.random() < .5 ? -Math.PI / 2 : Math.PI / 2; flash[k] = 1; }
    }
  }
  waves = waves.filter(w => w.r < Math.hypot(W, H));
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  const [fx, fy] = field(), sig2 = 2 * (Math.min(W, H) * .2) ** 2, L = S * .3;
  ctx.lineCap = 'round';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i, x = i * S, y = j * S, a = ang[k];
    const near = Math.exp(-((fx - x) ** 2 + (fy - y) ** 2) / sig2), f = flash[k];
    const alpha = .07 + .26 * near + .4 * f;
    const c = Math.cos(a) * L, s = Math.sin(a) * L;
    ctx.strokeStyle = `rgba(176,23,47,${alpha.toFixed(3)})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(x + c, y + s, 1.9, 0, 6.2832); ctx.fill();
  }
  for (const w of waves) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.2832); ctx.strokeStyle = `rgba(176,23,47,${Math.max(0, .25 - w.r / 2400).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke(); }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt;
  if (!document.hidden && acc >= 1 / 40) { const h = Math.min(acc, .05); acc = 0; step(h); draw(); }
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; lastMove = performance.now(); }, { passive: true });
addEventListener('pointerdown', e => {
  if (reduce || e.target.closest('a,button,input,textarea,select,label,canvas,svg,summary,.cform,.qfig')) return;
  waves.push({ x: e.clientX, y: e.clientY, r: 0 }); px = e.clientX; py = e.clientY; lastMove = performance.now();
});
size();
if (!reduce) requestAnimationFrame(frame);
}
