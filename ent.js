/* Lesson 3 (Learn Quantum page): entangled pairs. Needs simkit.js.
   1. Entangling bench: pulses H, CNOT, X on two qubits; the state, each atom on its own, and joint measurements
   2. Entangled source (|↑↑⟩ + |↓↓⟩)/√2 vs coin-flip source (|↑↑⟩ or |↓↓⟩): agreement in z and in x
   3. Two ways into the Bloch ball: noise vs entangling with a partner; mixed vs maximally mixed; quick check
   Two-qubit amplitudes are real here, indexed 2·(atom 1) + (atom 2) with 0 = ↑ and 1 = ↓. */
{
const K = window.SimKit;
const { C, clamp, len, press } = K;
const R2 = Math.SQRT1_2;
const KET = { z: ['↑', '↓'], x: ['→', '←'] };
const BASIS = ['↑↑', '↑↓', '↓↑', '↓↓'];
const H1 = a => [(a[0] + a[2]) * R2, (a[1] + a[3]) * R2, (a[0] - a[2]) * R2, (a[1] - a[3]) * R2];
const H2 = a => [(a[0] + a[1]) * R2, (a[0] - a[1]) * R2, (a[2] + a[3]) * R2, (a[2] - a[3]) * R2];
const CX = a => [a[0], a[1], a[3], a[2]];
const X2 = a => [a[1], a[0], a[3], a[2]];
// Bloch vector of each atom on its own (reduced state), for real amplitudes
const bloch1 = a => [2 * (a[0] * a[2] + a[1] * a[3]), 0, a[0] ** 2 + a[1] ** 2 - a[2] ** 2 - a[3] ** 2];
const bloch2 = a => [2 * (a[0] * a[1] + a[2] * a[3]), 0, a[0] ** 2 + a[2] ** 2 - a[1] ** 2 - a[3] ** 2];
// outcome probabilities when atom 1 is measured along m1 and atom 2 along m2 (z or x)
function probs(a, m1, m2) { let b = a; if (m1 === 'x') b = H1(b); if (m2 === 'x') b = H2(b); return b.map(v => v * v); }
const pick = p => { let u = Math.random(), i = 0; while (i < 3 && u > p[i]) { u -= p[i]; i++; } return i; };
function ketText(a) {
  const nz = a.map((v, i) => [v, i]).filter(([v]) => Math.abs(v) > 1e-9);
  const mags = nz.map(([v]) => Math.abs(v)), same = mags.every(m => Math.abs(m - mags[0]) < 1e-9);
  if (nz.length === 1) return `${nz[0][0] < 0 ? '−' : ''}|${BASIS[nz[0][1]]}⟩`;
  if (same) { const d = nz.length === 2 ? '√2' : nz.length === 4 ? '2' : '√' + nz.length;
    return '(' + nz.map(([v, i], j) => `${v < 0 ? (j ? ' − ' : '−') : (j ? ' + ' : '')}|${BASIS[i]}⟩`).join('') + `) / ${d}`; }
  return nz.map(([v, i], j) => `${v < 0 ? (j ? ' − ' : '−') : (j ? ' + ' : '')}${Math.abs(v).toFixed(2)}|${BASIS[i]}⟩`).join('');
}

/* ---------- 1. The entangling bench ---------- */
if (document.getElementById('en1-b1')) {
  let a = [1, 0, 0, 0], recipe = [];
  const b1 = K.blochBall(document.getElementById('en1-b1'), { small: true }), b2 = K.blochBall(document.getElementById('en1-b2'), { small: true });
  const el = id => document.getElementById(id);
  const m1b = [...el('en1-m1').querySelectorAll('button')], m2b = [...el('en1-m2').querySelectorAll('button')];
  let m1 = 'z', m2 = 'z', counts = null;
  const NAMES = { H1: 'H₁', H2: 'H₂', CX: 'CNOT', X2: 'X₂' }, OPS = { H1, H2, CX, X2 };
  el('en1-amps').innerHTML = BASIS.map((k, i) => `<div class="hrow"><span class="k">|${k}⟩</span><div class="pbar"><i id="en1-a${i}"></i></div><b id="en1-v${i}"></b></div>`).join('');
  function update() {
    el('en1-recipe').innerHTML = 'Pulses so far: <span class="k">|↑↑⟩</span>' + recipe.map(r => ` → ${NAMES[r]}`).join('') + (recipe.length ? '' : ' <span class="meta">(none yet)</span>');
    el('en1-ket').innerHTML = `|ψ⟩ = ${ketText(a)}`;
    a.forEach((v, i) => { el('en1-a' + i).style.width = (v * v * 100).toFixed(1) + '%'; el('en1-v' + i).textContent = (Math.abs(v) < 1e-9 ? '0' : (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2)); });
    const r1 = bloch1(a), r2 = bloch2(a), L1 = len(r1), L2 = len(r2);
    const desc = L => L > .999 ? 'pure: it has a state of its own' : L < .001 ? 'maximally mixed: no state of its own' : 'mixed';
    el('en1-c1').innerHTML = `<b>Atom 1 alone</b>: ${desc(L1)}`; el('en1-c2').innerHTML = `<b>Atom 2 alone</b>: ${desc(L2)}`;
    const items = r => () => [{ t: 'arrow', v: r, col: C.RED, w: 2.6 }, { t: 'dot', v: r, col: C.RED, r: len(r) < .001 ? 7 : 5.5 }];
    b1.set(items(r1)); b2.set(items(r2));
    const pill = el('en1-status');
    if (L1 < .999) { pill.className = 'pill hot'; pill.textContent = 'Entangled! The pair has one pure state, but neither atom has a state of its own.'; }
    else { pill.className = 'pill'; pill.textContent = 'Not entangled: each atom has its own pure state (a product state).'; }
    counts = null; hist();
  }
  function hist() {
    const lab = i => `<span class="k">${KET[m1][i >> 1]}${KET[m2][i & 1]}</span>`;
    const c = counts || [0, 0, 0, 0], tot = c.reduce((s, x) => s + x, 0), mx = Math.max(1, ...c);
    el('en1-hist').innerHTML = c.map((n, i) => `<div class="hrow"><span>${lab(i)}</span><div class="pbar"><i style="width:${(n / mx * 100).toFixed(1)}%"></i></div><b>${n}</b></div>`).join('');
    if (!tot) { el('en1-agree').textContent = 'Press "Measure 500 pairs".'; return; }
    const same = c[0] + c[3];
    el('en1-agree').innerHTML = `The two atoms gave matching results (both + or both −) in <b>${Math.round(same / tot * 100)}%</b> of ${tot} pairs.`;
  }
  document.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => {
    const op = b.dataset.op;
    if (op === 'reset') { a = [1, 0, 0, 0]; recipe = []; } else { a = OPS[op](a); recipe.push(op); if (recipe.length > 12) recipe.shift(); }
    update();
  }));
  m1b.forEach(b => b.addEventListener('click', () => { m1 = b.dataset.ax; press(m1b, b); counts = null; hist(); }));
  m2b.forEach(b => b.addEventListener('click', () => { m2 = b.dataset.ax; press(m2b, b); counts = null; hist(); }));
  el('en1-run').addEventListener('click', () => { const p = probs(a, m1, m2); counts = counts || [0, 0, 0, 0]; for (let i = 0; i < 500; i++) counts[pick(p)]++; hist(); });
  update();
}

/* ---------- 2. Entangled source vs coin-flip source ---------- */
const c2 = document.getElementById('en2');
if (c2) {
  const S = K.sizer(c2, () => draw()), ctx = S.ctx, vis = K.visible(c2), res = document.getElementById('en2-res'), streamBtn = document.getElementById('en2-stream');
  const m1b = [...document.querySelectorAll('#en2-m1 button')], m2b = [...document.querySelectorAll('#en2-m2 button')];
  const BELL = [R2, 0, 0, R2];
  let m1 = 'z', m2 = 'z', pairs = [], agree = { E: [0, 0], C: [0, 0] }, running = !K.reduce, emitT = 0, last = performance.now();
  function sample(src) {
    if (src === 'E') { const i = pick(probs(BELL, m1, m2)); return [i >> 1, i & 1]; }
    const c = Math.random() < .5 ? 0 : 1, one = m => m === 'z' ? c : (Math.random() < .5 ? 0 : 1);
    return [one(m1), one(m2)];
  }
  const G = () => { const { W, H } = S; return { W, H, lanes: { E: H * .27, C: H * .76 }, cx: W / 2, mL: W * .27, mR: W * .73, mw: Math.min(W * .1, 64), mh: Math.min(H * .26, 64), xL: W * .05, xR: W * .95, off: H * .11, fs: clamp(W * .02, 11.5, 14) }; };
  function route(g, y, side, o) { const m = side < 0 ? g.mL : g.mR, xe = side < 0 ? g.xL : g.xR, s = o ? -1 : 1; return [[g.cx, y], [m - side * g.mw / 2, y], [m + side * g.mw / 2, y], [xe, y - s * g.off]]; }
  function at(pts, f) {
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d = f * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const t = d / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, L]; } d -= seg[i]; }
    const p = pts[pts.length - 1]; return [p[0], p[1], L];
  }
  function magnet(x, y, g, m) {
    K.rrect(ctx, x - g.mw / 2, y - g.mh / 2, g.mw, g.mh, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.RED; ctx.lineWidth = 2; ctx.stroke();
    const L = Math.min(g.mw, g.mh) * .3, dx = m === 'x' ? 1 : 0, dy = m === 'x' ? 0 : -1;
    ctx.beginPath(); ctx.moveTo(x - dx * L, y - dy * L); ctx.lineTo(x + dx * L, y + dy * L); ctx.strokeStyle = C.RED; ctx.lineWidth = 2.2; ctx.stroke();
    const hx = x + dx * L, hy = y + dy * L, an = Math.atan2(dy, dx); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 8 * Math.cos(an - .45), hy - 8 * Math.sin(an - .45)); ctx.lineTo(hx - 8 * Math.cos(an + .45), hy - 8 * Math.sin(an + .45)); ctx.closePath(); ctx.fillStyle = C.RED; ctx.fill();
  }
  function draw() {
    const g = G(), { W, H, fs } = g; if (!W) return;
    ctx.clearRect(0, 0, W, H);
    for (const src of ['E', 'C']) {
      const y = g.lanes[src], a = agree[src], tot = a[0] + a[1];
      ctx.strokeStyle = 'rgba(176,23,47,.3)'; ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) for (const o of [0, 1]) { const p = route(g, y, side, o); ctx.beginPath(); ctx.moveTo(...p[0]); p.slice(1).forEach(q => ctx.lineTo(...q)); ctx.stroke(); }
      magnet(g.mL, y, g, m1); magnet(g.mR, y, g, m2);
      ctx.font = `italic ${fs * 1.05}px ${K.MATH}`; ctx.fillStyle = C.INK; ctx.textBaseline = 'middle';
      for (const [side, m] of [[-1, m1], [1, m2]]) for (const o of [0, 1]) { const xe = side < 0 ? g.xL : g.xR; ctx.textAlign = side < 0 ? 'left' : 'right'; ctx.fillText(`|${KET[m][o]}⟩`, xe, y - (o ? -1 : 1) * (g.off + fs * 1.1)); }
      for (const p of pairs) if (p.src === src) for (const [side, o] of [[-1, p.o[0]], [1, p.o[1]]]) { const [x, yy] = at(route(g, y, side, o), p.f); ctx.beginPath(); ctx.arc(x, yy, 3.4, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); }
      ctx.beginPath(); ctx.arc(g.cx, y, Math.min(g.mh * .42, 24), 0, Math.PI * 2); ctx.fillStyle = src === 'E' ? C.RED : C.BAND; ctx.fill(); ctx.strokeStyle = C.RED; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = src === 'E' ? '#fff' : C.RED; ctx.font = `600 ${fs * 1.2}px "Space Grotesk", ${K.SANS}`; ctx.textAlign = 'center'; ctx.fillText(src, g.cx, y + 1);
      ctx.fillStyle = C.SOFT; ctx.font = `${fs * .95}px ${K.SANS}`; ctx.textBaseline = 'bottom';
      ctx.fillText(src === 'E' ? 'entangled' : 'coin flip', g.cx, y - g.mh * .5 - 4);
      ctx.textBaseline = 'top'; ctx.fillStyle = C.INK; ctx.font = `600 ${fs}px ${K.SANS}`;
      ctx.fillText(tot ? `agree ${Math.round(a[0] / tot * 100)}%` : 'agree –', g.cx, y + g.mh * .5 + 4);
    }
  }
  function tally(src, o) { agree[src][o[0] === o[1] ? 0 : 1]++; }
  function readout() {
    const line = s => { const a = agree[s], t = a[0] + a[1]; return t ? `${Math.round(a[0] / t * 100)}% of ${t} pairs agree` : 'no pairs yet'; };
    const tE = agree.E[0] + agree.E[1], tC = agree.C[0] + agree.C[1];
    let v = '';
    if (tE >= 40 && tC >= 40) v = Math.abs(agree.E[0] / tE - agree.C[0] / tC) < .15 ? '<br><span class="meta">With these magnets the two sources look the same.</span>' : '<br><span class="meta warn">Now they differ! Only the entangled pairs keep agreeing.</span>';
    res.innerHTML = `Source E (entangled): ${line('E')}<br>Source C (coin flip): ${line('C')}${v}`;
  }
  function reset() { pairs = []; agree = { E: [0, 0], C: [0, 0] }; readout(); draw(); }
  function setRunning(on) { running = on; streamBtn.textContent = on ? 'Pause' : 'Start'; streamBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  m1b.forEach(b => b.addEventListener('click', () => { m1 = b.dataset.ax; press(m1b, b); reset(); }));
  m2b.forEach(b => b.addEventListener('click', () => { m2 = b.dataset.ax; press(m2b, b); reset(); }));
  streamBtn.addEventListener('click', () => { if (K.reduce) { for (let i = 0; i < 50; i++) { tally('E', sample('E')); tally('C', sample('C')); } readout(); draw(); return; } setRunning(!running); });
  document.getElementById('en2-many').addEventListener('click', () => { for (let i = 0; i < 500; i++) { tally('E', sample('E')); tally('C', sample('C')); } readout(); draw(); });
  document.getElementById('en2-clear').addEventListener('click', reset);
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis.on) {
      if (running) { emitT += dt; while (emitT > .3) { emitT -= .3; if (pairs.length < 30) pairs.push({ src: 'E', o: sample('E'), f: 0 }, { src: 'C', o: sample('C'), f: 0 }); } }
      const g = G();
      for (const p of pairs) { const L = at(route(g, g.lanes[p.src], 1, 0), 0)[2] || 1; p.f += dt * g.W * .17 / L; if (p.f >= 1) { tally(p.src, p.o); p.gone = true; } }
      if (pairs.some(p => p.gone)) { pairs = pairs.filter(p => !p.gone); readout(); }
      draw();
    }
    requestAnimationFrame(frame);
  }
  readout(); draw();
  if (K.reduce) streamBtn.textContent = 'Fire 50 pairs from each'; else { setRunning(true); requestAnimationFrame(frame); }
}

/* ---------- 3. Two ways into the ball ---------- */
const c3 = document.getElementById('en3');
if (c3) {
  const ball = K.blochBall(c3), el = id => document.getElementById(id);
  const modeB = [...el('en3-mode').querySelectorAll('button')], startB = [...el('en3-start').querySelectorAll('button')];
  const START = { z: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0] };
  let mode = 'noise', v0 = 'x';
  function update() {
    const s = +el('en3-s').value; let r;
    el('en3-startbox').hidden = mode !== 'noise';
    el('en3-slab').textContent = mode === 'noise' ? 'Amount of noise' : 'How entangled with the partner';
    el('en3-sv').textContent = Math.round(s * 100) + '%';
    press(modeB, modeB.find(b => b.dataset.mode === mode)); press(startB, startB.find(b => b.dataset.v === v0));
    if (mode === 'noise') { r = START[v0].map(c => c * (1 - s)); el('en3-pair').innerHTML = 'Noise means information leaks into surroundings we do not keep track of. Nothing we hold is pure any more.'; }
    else {
      const th = s * Math.PI / 4, c = Math.cos(th), sn = Math.sin(th);
      r = [0, 0, Math.cos(2 * th)];
      el('en3-pair').innerHTML = `The pair together: <span class="k">|ψ⟩ = ${c.toFixed(2)}|↑↑⟩ + ${sn.toFixed(2)}|↓↓⟩</span>, with <span class="k">Tr(ρ²)</span> = 1.00 for the pair. <b>The pair is still pure</b>, however entangled it gets.`;
    }
    const L = len(r), pill = el('en3-pill');
    if (L > .999) { pill.className = 'pill'; pill.textContent = 'Pure: on the surface'; }
    else if (L < .001) { pill.className = 'pill hot'; pill.textContent = 'Maximally mixed: at the very centre'; }
    else { pill.className = 'pill mid'; pill.textContent = 'Mixed (not maximally): inside the ball'; }
    el('en3-rho').innerHTML = K.rhoHTML(r);
    const best = (1 + L) / 2;
    el('en3-tab').innerHTML = `<tbody>
<tr><th scope="row"><span class="k">Tr(ρ²)</span></th><td>${K.purity(r).toFixed(2)}</td></tr>
<tr><th scope="row">Entropy S</th><td>${K.entropy(r).toFixed(2)} bits</td></tr>
<tr><th scope="row">Length of Bloch vector</th><td>${L.toFixed(2)}</td></tr>
<tr><th scope="row">Best magnet direction gives</th><td>${L < .001 ? '50 : 50 (every direction)' : `${Math.round(best * 100)} : ${100 - Math.round(best * 100)}`}</td></tr></tbody>`;
    ball.set(() => {
      const items = [];
      if (mode === 'noise') items.push({ t: 'dot', v: START[v0], col: C.SOFT, r: 5 }, { t: 'seg', a: START[v0], b: [0, 0, 0], col: 'rgba(107,104,98,.5)' });
      else items.push({ t: 'seg', a: [0, 0, 1], b: [0, 0, 0], col: 'rgba(107,104,98,.5)' });
      items.push({ t: 'arrow', v: r, col: C.RED, w: 2.8 }, { t: 'dot', v: r, col: C.RED, r: 7 });
      return items;
    });
  }
  modeB.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; el('en3-s').value = 0; update(); }));
  startB.forEach(b => b.addEventListener('click', () => { v0 = b.dataset.v; update(); }));
  el('en3-s').addEventListener('input', update);
  update();

  K.quiz(el('en3-quiz'), [
    { q: 'The pair <span class="k">(|↑↑⟩ + |↓↓⟩) / √2</span>, taken as a whole, is…', opts: ['pure', 'mixed', 'maximally mixed'], ans: 0,
      why: 'It is a single ket, so it is pure: <span class="k">Tr(ρ²)</span> = 1 for the pair. Entangled does not mean mixed.' },
    { q: 'One atom of that pair, looked at on its own, is…', opts: ['pure', 'mixed, but not maximally', 'maximally mixed'], ans: 2,
      why: 'Its reduced density matrix is <span class="k">I/2</span>, the centre of the Bloch ball: every direction gives 50 : 50.' },
    { q: 'A box with 90% of its atoms in <span class="k">|↑⟩</span> and 10% in <span class="k">|↓⟩</span> is…', opts: ['pure', 'mixed, but not maximally', 'maximally mixed'], ans: 1,
      why: 'Its point is at z = 0.8: inside the ball, but not at the centre. An up/down magnet gives 90 : 10, so you still know something.' },
    { q: 'Which states give 50 : 50 for every magnet direction?', opts: ['Any pure state', 'Any mixed state', 'Only the maximally mixed state'], ans: 2,
      why: 'Every other state has some direction with a biased result. Only the centre of the ball is unbiased in every direction.' },
    { q: 'Source C (coin flip: <span class="k">|↑↑⟩</span> or <span class="k">|↓↓⟩</span>) and source E (Bell pair) both give matching results in z. What tells them apart?', opts: ['Measuring both atoms along x', 'Measuring atom 1 alone along z', 'Nothing can tell them apart'], ans: 0,
      why: 'Along x the Bell pairs still always match, the coin-flip pairs only half the time. Atom 1 alone is <span class="k">I/2</span> in both cases, so one atom on its own cannot help.' }
  ]);
}
}
