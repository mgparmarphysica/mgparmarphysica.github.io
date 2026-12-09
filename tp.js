/* Lesson 4 (Learn Quantum page): quantum teleportation. Needs simkit.js.
   One figure: the teleportation circuit drawn across Alice's and Bob's labs, stepped through stage by stage
   (0 ready, 1 share a pair, 2 CNOT, 3 H, 4 measure, 5 send two bits, 6 Bob's fix), with each qubit on its own
   in a Bloch ball, the three-qubit state, the table of four outcomes, many runs, and a quick check.
   Three qubits with complex amplitudes [re, im], index 4·q1 + 2·q2 + q3, 0 = |0⟩ (= |↑⟩).
   q1 = Alice's |ψ⟩, q2 = Alice's half of the pair, q3 = Bob's half. Outcome o = 2·m1 + m2. */
{
const K = window.SimKit;
const { C, clamp, len, dot, press } = K;
const R2 = Math.SQRT1_2;
const MASK = [4, 2, 1];
const el = id => document.getElementById(id);
const cv = el('tp1');
if (cv) {
  /* ---------- three-qubit state ---------- */
  function one(s, k, f) { const m = MASK[k]; for (let i = 0; i < 8; i++) if (!(i & m)) { const [A, B] = f(s[i], s[i | m]); s[i] = A; s[i | m] = B; } }
  const Hf = (A, B) => [[(A[0] + B[0]) * R2, (A[1] + B[1]) * R2], [(A[0] - B[0]) * R2, (A[1] - B[1]) * R2]];
  const Xf = (A, B) => [B, A];
  const Zf = (A, B) => [A, [-B[0], -B[1]]];
  function cnot(s, c, t) { const mc = MASK[c], mt = MASK[t]; for (let i = 0; i < 8; i++) if ((i & mc) && !(i & mt)) { const j = i | mt, x = s[i]; s[i] = s[j]; s[j] = x; } }
  const p2 = v => v[0] * v[0] + v[1] * v[1];
  // Bloch vector of qubit k on its own (partial trace over the other two)
  function bloch(s, k) {
    const m = MASK[k]; let p0 = 0, re = 0, im = 0;
    for (let i = 0; i < 8; i++) if (!(i & m)) { const A = s[i], B = s[i | m]; p0 += p2(A); re += A[0] * B[0] + A[1] * B[1]; im += A[1] * B[0] - A[0] * B[1]; }
    return [2 * re, -2 * im, 2 * p0 - 1];
  }
  const outProbs = s => [0, 1, 2, 3].map(o => p2(s[2 * o]) + p2(s[2 * o + 1]));
  function measure(s, o) { const n = Math.sqrt(outProbs(s)[o]); for (let i = 0; i < 8; i++) s[i] = (i >> 1) === o ? [s[i][0] / n, s[i][1] / n] : [0, 0]; }
  const pick = p => { let u = Math.random(), i = 0; while (i < 3 && u > p[i]) { u -= p[i]; i++; } return i; };

  let th = 70, ph = 45, stage = 0, out = 0, anim = null, playing = false, wait = 0, raf = 0;
  let amp = [1, [0, 0]], rPsi = [0, 0, 1];
  function setPsi() {
    const t = th * Math.PI / 180, f = ph * Math.PI / 180, sb = Math.sin(t / 2);
    amp = [Math.cos(t / 2), [Math.cos(f) * sb, Math.sin(f) * sb]];
    rPsi = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];
  }
  function stateAt(st, o) {
    const s = Array.from({ length: 8 }, () => [0, 0]); s[0] = [amp[0], 0]; s[4] = amp[1].slice();
    if (st >= 1) { one(s, 1, Hf); cnot(s, 1, 2); }   // the Bell pair on qubits 2 and 3
    if (st >= 2) cnot(s, 0, 1);
    if (st >= 3) one(s, 0, Hf);
    if (st >= 4) measure(s, o);
    if (st >= 6) { if (o & 1) one(s, 2, Xf); if (o & 2) one(s, 2, Zf); }
    return s;
  }
  const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
  const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  // Bob's arrow while he applies his fix: half a turn about x (X), then half a turn about z (Z)
  function bobFix(v, o, p) {
    const ops = []; if (o & 1) ops.push(rotX); if (o & 2) ops.push(rotZ);
    if (!ops.length) return v;
    const e = p * ops.length;
    ops.forEach((f, i) => { v = f(v, Math.PI * clamp(e - i, 0, 1)); });
    return v;
  }

  /* ---------- text ---------- */
  const NAMES = ['', 'Share a pair', 'CNOT', 'H', 'Measure', 'Send two bits', "Bob's fix"];
  const BRANCH = ['a|0⟩ + b|1⟩', 'a|1⟩ + b|0⟩', 'a|0⟩ − b|1⟩', 'a|1⟩ − b|0⟩'];
  const bits = o => `${o >> 1}${o & 1}`;
  const k = t => `<span class="k">${t}</span>`;
  function nowText() {
    const m1 = out >> 1, m2 = out & 1, fix = !out ? 'nothing: his qubit is already right' : out === 1 ? 'X (because m₂ = 1)' : out === 2 ? 'Z (because m₁ = 1)' : 'X (because m₂ = 1), then Z (because m₁ = 1)';
    return [
      `Alice has a qubit in the state ${k('|ψ⟩ = a|0⟩ + b|1⟩')}. She does not know a and b, and she cannot find them by measuring. Press Next.`,
      `<b>1 · Share a pair.</b> A source sends one atom of the entangled pair ${k('(|00⟩ + |11⟩) / √2')} to Alice and the other to Bob.`,
      `<b>2 · CNOT.</b> Alice's qubit ${k('|ψ⟩')} controls her half of the pair. Now her qubit is entangled with the others.`,
      `<b>3 · H.</b> Alice applies H to qubit 1. Each of her four possible results is now tied to one version of ${k('|ψ⟩')} on Bob's side (the table below).`,
      `<b>4 · Measure.</b> Alice gets m₁m₂ = <b>${bits(out)}</b>. Each result comes up ¼ of the time whatever ${k('|ψ⟩')} is, so these bits say nothing about a and b. Her original ${k('|ψ⟩')} is gone.`,
      `<b>5 · Send two bits.</b> Alice phones Bob: "${m1}, ${m2}". This is an ordinary message, so it cannot travel faster than light.`,
      `<b>6 · Bob's fix.</b> Bob applies ${fix}. His qubit is now exactly ${k('a|0⟩ + b|1⟩')}: the state has been teleported.`
    ][stage];
  }
  function ketText() {
    return [
      `|ψ⟩ = a|0⟩ + b|1⟩ <span class="meta">(qubits 2 and 3 not here yet)</span>`,
      `(a|0⟩ + b|1⟩) ⊗ (|00⟩ + |11⟩) / √2`,
      `[ a|0⟩(|00⟩ + |11⟩) + b|1⟩(|10⟩ + |01⟩) ] / √2`,
      `½ [ ${[0, 1, 2, 3].map(o => `<span class="k">|${bits(o)}⟩(${BRANCH[o]})</span>`).join(' + ')} ]`,
      `|${bits(out)}⟩ ⊗ (${BRANCH[out]})`,
      `|${bits(out)}⟩ ⊗ (${BRANCH[out]})`,
      `|${bits(out)}⟩ ⊗ (a|0⟩ + b|1⟩)`
    ][stage];
  }

  /* ---------- the two Bloch balls ---------- */
  const KETS = ['|0⟩', '|1⟩', '|+⟩', '|−⟩', '|+i⟩', '|−i⟩'];
  const ballA = K.blochBall(el('tp-ba'), { small: true, kets: KETS }), ballB = K.blochBall(el('tp-bb'), { small: true, kets: KETS });
  let vA = rPsi, vB = [0, 0, 0];
  ballA.set(() => [{ t: 'arrow', v: vA, col: C.RED, w: 2.6 }, { t: 'dot', v: vA, col: C.RED, r: len(vA) < .001 ? 7 : 5.5 }]);
  ballB.set(() => {
    if (stage === 0) return [];
    const it = [{ t: 'arrow', v: rPsi, col: 'rgba(107,104,98,.55)', w: 1.8 }];
    if (stage < 4) it.push({ t: 'dot', v: [0, 0, 0], col: C.RED, r: 7 });
    else if (stage < 6) it.push({ t: 'seg', a: [0, 0, 0], b: vB, col: 'rgba(176,23,47,.55)' }, { t: 'dot', v: vB, col: C.RED, r: 6, hollow: true }, { t: 'dot', v: [0, 0, 0], col: C.RED, r: 6 });
    else { const v = bobFix(vB, out, anim ? anim.p : 1); it.push({ t: 'arrow', v, col: C.RED, w: 2.6 }, { t: 'dot', v, col: C.RED, r: 5.5 }); }
    return it;
  });

  /* ---------- the circuit across the two labs ---------- */
  const S = K.sizer(cv, () => draw()), ctx = S.ctx;
  const COL = { pair: .08, cx: .3, h: .44, m: .58, x: .74, z: .87 };
  const HEAD = [[.13, .2, .37, .51, COL.m, COL.m, COL.m], [0, .2, .37, .51, COL.m, COL.m, COL.m], [0, .2, .37, .51, .64, .68, 1]];
  const DUR = [0, 1.6, 1, 1, 1, 1.6, 1.8];
  function geo() {
    const { W, H } = S, x0 = clamp(W * .07, 30, 56), x1 = W - clamp(W * .06, 32, 54);
    return { W, H, x0, x1, X: f => x0 + f * (x1 - x0), y: [H * .2, H * .42, H * .8], aT: H * .04, aB: H * .53, bT: H * .67, bB: H * .96, yg: H * .6,
      bw: clamp(Math.min(W * .055, H * .16), 24, 40), fs: clamp(W * .019, 11.5, 14.5), narrow: W < 520 };
  }
  function heads(p) {   // how far each wire has got, in column units
    return HEAD.map((h, i) => {
      const cur = h[stage], prev = stage ? h[stage - 1] : cur;
      if (stage === 1 && i > 0) return p < .5 ? COL.pair : COL.pair + (cur - COL.pair) * (p - .5) * 2;   // the pair arrives first
      return prev + (cur - prev) * p;
    });
  }
  function polyCut(pts, f) {   // the first fraction f of a polyline
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d = f * L; const outp = [pts[0]];
    for (let i = 0; i < seg.length; i++) {
      if (d >= seg[i]) { outp.push(pts[i + 1]); d -= seg[i]; continue; }
      const t = seg[i] ? d / seg[i] : 0; outp.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]); break;
    }
    return outp;
  }
  function line(pts, col, w, dash) { if (pts.length < 2) return; ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach(q => ctx.lineTo(...q)); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }
  function dbl(pts) { line(pts, C.RED, 5); line(pts, '#fff', 1.8); }   // classical wire: double line
  function box(g, x, y, txt, alpha, glow) {
    const b = g.bw; ctx.globalAlpha = alpha;
    if (glow > 0) { ctx.beginPath(); ctx.arc(x, y, b * (.75 + .5 * (1 - glow)), 0, Math.PI * 2); ctx.fillStyle = `rgba(176,23,47,${.25 * glow})`; ctx.fill(); }
    K.rrect(ctx, x - b / 2, y - b / 2, b, b, 6); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.RED; ctx.lineWidth = 2; ctx.stroke();
    if (txt) { ctx.fillStyle = C.RED; ctx.font = `600 ${b * .5}px "Space Grotesk", ${K.SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); }
    ctx.globalAlpha = 1;
  }
  function meter(g, x, y, bit, tag, glow) {
    box(g, x, y, '', 1, glow); const b = g.bw;
    if (bit === null) {
      ctx.beginPath(); ctx.arc(x, y + b * .18, b * .28, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = C.RED; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + b * .18); ctx.lineTo(x + b * .2, y - b * .2); ctx.stroke();
    } else {
      ctx.fillStyle = C.RED; ctx.font = `600 ${b * .58}px "Space Grotesk", ${K.SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bit, x, y + 1);
      ctx.fillStyle = C.SOFT; ctx.font = `${g.fs * 1.05}px ${K.SANS}`; ctx.textBaseline = 'bottom'; ctx.fillText(tag, x, y - b / 2 - 2);
    }
  }
  const glowAt = (h, c) => anim && h >= c ? clamp(1 - (h - c) / .09, 0, 1) : 0;
  function draw() {
    const g = geo(), { W, H, X, y, fs, bw } = g; if (!W) return;
    const p = anim ? anim.p : 1, hd = heads(p);
    ctx.clearRect(0, 0, W, H);
    // labs
    for (const [t, b, name] of [[g.aT, g.aB, 'Alice'], [g.bT, g.bB, 'Bob']]) {
      K.rrect(ctx, 3, t, W - 6, b - t, 12); ctx.fillStyle = 'rgba(251,244,245,.85)'; ctx.fill(); ctx.strokeStyle = '#ece6e6'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = C.INK; ctx.font = `600 ${fs * 1.05}px "Space Grotesk", ${K.SANS}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(name, 12, t + 7);
    }
    ctx.fillStyle = C.SOFT; ctx.font = `${fs * .92}px ${K.SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!g.narrow) { if (stage === 5) { ctx.textAlign = 'right'; ctx.fillText('phone call: two ordinary bits', X(COL.x) - 12, g.yg); } else ctx.fillText('Alice and Bob can be far apart', X(.46), g.yg); }
    // the entangled pair: a source between the labs
    const sx = X(COL.pair) - clamp(W * .035, 12, 26), px = X(COL.pair);
    if (stage >= 1) {
      const f = stage === 1 ? clamp(p * 2, 0, 1) : 1;
      for (const yy of [y[1], y[2]]) { const pts = polyCut([[sx, g.yg], [px, yy]], f); line(pts, 'rgba(176,23,47,.55)', 1.6, [4, 3]); }
      if (stage === 1 && p < .5) for (const yy of [y[1], y[2]]) { const q = polyCut([[sx, g.yg], [px, yy]], f).pop(); ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); }
      ctx.beginPath(); ctx.arc(sx, g.yg, 6.5, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = C.RED; ctx.font = `500 ${fs * .9}px ${K.SANS}`; ctx.textAlign = 'left'; ctx.fillText('entangled pair', sx + 11, g.yg);
    }
    // quantum wires up to their heads
    const meas = stage >= 4;
    const end = (i) => meas && i < 2 ? COL.m : hd[i];
    line([[X(0), y[0]], [X(end(0)), y[0]]], C.SOFT, 1.6);
    if (stage >= 1 && hd[1] > COL.pair) line([[px, y[1]], [X(end(1)), y[1]]], C.SOFT, 1.6);
    if (stage >= 1 && hd[2] > COL.pair) line([[px, y[2]], [X(hd[2]), y[2]]], C.SOFT, 1.6);
    ctx.fillStyle = C.RED; ctx.font = `italic ${fs * 1.35}px ${K.MATH}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('|ψ⟩', X(0) - 5, y[0]);
    // the two bits travel to Bob along classical wires
    const bw2 = bw / 2, paths = [[[X(COL.m) + bw2, y[1]], [X(COL.x), y[1]], [X(COL.x), y[2] - bw2]], [[X(COL.m) + bw2, y[0]], [X(COL.z), y[0]], [X(COL.z), y[2] - bw2]]];
    if (stage >= 5) {
      const f = stage === 5 ? p : 1;
      paths.forEach((pt, i) => {
        const cut = polyCut(pt, f); dbl(cut);
        if (stage === 5 && p < 1) {
          const q = cut[cut.length - 1], bit = i ? out >> 1 : out & 1, r = Math.max(9, fs * .85);
          K.rrect(ctx, q[0] - r, q[1] - r, 2 * r, 2 * r, 5); ctx.fillStyle = C.RED; ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `600 ${r * 1.2}px "Space Grotesk", ${K.SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bit, q[0], q[1] + 1);
        }
      });
    }
    // gates
    if (hd[0] >= COL.cx) {
      const x = X(COL.cx), gl = glowAt(hd[0], COL.cx), r = bw * .32;
      if (gl) { ctx.beginPath(); ctx.arc(x, (y[0] + y[1]) / 2, bw * (.9 + .4 * (1 - gl)), 0, Math.PI * 2); ctx.fillStyle = `rgba(176,23,47,${.18 * gl})`; ctx.fill(); }
      line([[x, y[0]], [x, y[1] + r]], C.RED, 2);
      ctx.beginPath(); ctx.arc(x, y[0], 5.5, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y[1], r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.RED; ctx.lineWidth = 2; ctx.stroke();
      line([[x - r, y[1]], [x + r, y[1]]], C.RED, 2);
    }
    if (hd[0] >= COL.h) box(g, X(COL.h), y[0], 'H', 1, glowAt(hd[0], COL.h));
    if (stage >= 4) {
      const gl = anim && stage === 4 ? clamp(1 - p * 1.3, 0, 1) : 0, done = stage > 4 || p > .45;
      meter(g, X(COL.m), y[0], done ? String(out >> 1) : null, 'm₁', gl);
      meter(g, X(COL.m), y[1], done ? String(out & 1) : null, 'm₂', gl);
    }
    if (stage >= 6 || (stage === 5 && p >= 1)) {
      box(g, X(COL.x), y[2], 'X', out & 1 ? 1 : .28, stage === 6 && out & 1 ? glowAt(hd[2], COL.x) : 0);
      box(g, X(COL.z), y[2], 'Z', out & 2 ? 1 : .28, stage === 6 && out & 2 ? glowAt(hd[2], COL.z) : 0);
    }
    // where each live qubit is now
    const live = [[!meas, hd[0], 0], [stage >= 1 && !meas && hd[1] > COL.pair, hd[1], 1], [stage >= 1 && hd[2] > COL.pair, hd[2], 2]];
    for (const [on, h, i] of live) if (on) { ctx.beginPath(); ctx.arc(X(h), y[i], 5, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    if (stage === 6 && p >= 1) { ctx.fillStyle = C.RED; ctx.font = `italic ${fs * 1.35}px ${K.MATH}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('|ψ⟩', X(1) + 8, y[2]); }
  }

  /* ---------- controls ---------- */
  const preB = [...el('tp-pre').querySelectorAll('button')], nextB = el('tp-next'), playB = el('tp-play');
  const desc = L => L > .999 ? 'pure' : L < .001 ? 'maximally mixed' : 'mixed';
  function update() {
    el('tp-thv').textContent = th + '°'; el('tp-phv').textContent = ph + '°';
    el('tp-th').value = th; el('tp-ph').value = ph;
    press(preB, preB.find(b => b.dataset.th !== undefined && +b.dataset.th === th && (th === 0 || th === 180 || +b.dataset.ph === ph)));
    el('tp-ab').innerHTML = `Here a = <b>${K.num(amp[0])}</b> and b = <b>${K.cnum(amp[1][0], amp[1][1])}</b>. Alice does not know these numbers; you do, so you can check the result.`;
    const s = stateAt(stage, out);
    vA = bloch(s, 0);
    if (stage >= 4) vB = bloch(stateAt(5, out), 2);
    const LA = len(vA);
    el('tp-ca').innerHTML = `<b>Alice's qubit</b>: ` + (stage >= 4 ? `measured, now plain |${out >> 1}⟩. The original is gone.` : stage >= 2 ? (LA > .999 ? 'pure: not entangled with the others' : `${desc(LA)}: entangled with the other two`) : 'pure: this is |ψ⟩');
    el('tp-cb').innerHTML = `<b>Bob's qubit</b>: ` + (stage === 0 ? 'none yet' : stage < 4 ? 'maximally mixed, whatever Alice does' : stage < 6 ? 'one of four states (hollow circle), but he does not know which yet' : `exactly |ψ⟩: match ${Math.round((1 + dot(bobFix(vB, out, 1), rPsi)) / 2 * 100)}%`);
    el('tp-now').innerHTML = nowText();
    el('tp-ket').innerHTML = ketText();
    el('tp-tab').querySelectorAll('tbody tr').forEach(tr => tr.classList.toggle('on', stage >= 4 && +tr.dataset.o === out));
    nextB.disabled = stage >= 6; nextB.textContent = stage >= 6 ? 'Teleported' : `Next: ${NAMES[stage + 1]} →`;
    ballA.render(); ballB.render(); draw();
  }
  function setPlay(on) { playing = on; playB.textContent = on ? 'Pause' : 'Play all'; playB.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function go(st) {
    stage = st; if (st === 4) out = pick(outProbs(stateAt(3, 0)));
    anim = K.reduce || !DUR[st] ? null : { p: 0, t0: performance.now(), dur: DUR[st] * 1000 };
    wait = performance.now() + DUR[st] * 1000 + 800;
    update(); kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (anim) { anim.p = Math.min(1, (now - anim.t0) / anim.dur); if (anim.p >= 1) anim = null; draw(); ballB.render(); }
    if (playing && !anim && now >= wait) { if (stage < 6) go(stage + 1); else setPlay(false); }
    if (anim || playing) kick();
  }
  function restart() { setPlay(false); anim = null; stage = 0; update(); }
  nextB.addEventListener('click', () => { if (stage < 6) go(stage + 1); });
  playB.addEventListener('click', () => {
    if (playing) { setPlay(false); return; }
    if (stage >= 6) { anim = null; stage = 0; update(); }
    setPlay(true); wait = 0; kick();
  });
  el('tp-reset').addEventListener('click', restart);
  const newPsi = () => { setPsi(); restart(); el('tp-hist').innerHTML = ''; el('tp-stat').textContent = ''; };
  preB.forEach(b => b.addEventListener('click', () => {
    if (b.dataset.rand) { th = Math.round(Math.acos(1 - 2 * Math.random()) * 180 / Math.PI / 5) * 5; ph = Math.round(Math.random() * 71) * 5; }
    else { th = +b.dataset.th; ph = +b.dataset.ph; }
    newPsi();
  }));
  el('tp-th').addEventListener('input', e => { th = +e.target.value; newPsi(); });
  el('tp-ph').addEventListener('input', e => { ph = +e.target.value; newPsi(); });

  /* ---------- many runs ---------- */
  el('tp-many').addEventListener('click', () => {
    const c = [0, 0, 0, 0]; let fix = 0, raw = 0;
    for (let n = 0; n < 1000; n++) {
      const s = stateAt(3, 0), o = pick(outProbs(s)); c[o]++; measure(s, o);
      raw += (1 + dot(bloch(s, 2), rPsi)) / 2;
      if (o & 1) one(s, 2, Xf); if (o & 2) one(s, 2, Zf);
      fix += (1 + dot(bloch(s, 2), rPsi)) / 2;
    }
    const mx = Math.max(...c);
    el('tp-hist').innerHTML = c.map((n, o) => `<div class="hrow"><span>${bits(o)}</span><div class="pbar"><i style="width:${(n / mx * 100).toFixed(1)}%"></i></div><b>${n}</b></div>`).join('');
    el('tp-stat').innerHTML = `Alice's results: each about ¼ of the time. Match with Bob's fix: <b>${(fix / 10).toFixed(1)}%</b>. Match if Bob skips the fix: <b>${(raw / 10).toFixed(1)}%</b>.`;
  });

  setPsi(); update();

  K.quiz(el('tp-quiz'), [
    { q: 'What does Alice actually send to Bob during the protocol?', opts: ['Her qubit itself', 'Two ordinary bits', 'The numbers a and b'], ans: 1,
      why: 'Only two bits go over the phone. The numbers a and b are never sent, and Alice never even learns them.' },
    { q: 'Alice measures and gets m₁m₂ = 01. What must Bob do?', opts: ['Nothing', 'X', 'Z', 'X, then Z'], ans: 1,
      why: 'With 01 his qubit is <span class="k">a|1⟩ + b|0⟩</span>. One flip, X, swaps <span class="k">|0⟩</span> and <span class="k">|1⟩</span> and gives <span class="k">a|0⟩ + b|1⟩</span>.' },
    { q: 'Can Bob learn anything the moment Alice measures, before her call arrives?', opts: ['Yes, his qubit changes at once', 'No: until the bits arrive his qubit is 50 : 50 in every direction', 'Only if they are close together'], ans: 1,
      why: 'Not knowing which of the four results Alice got, Bob sees the maximally mixed state <span class="k">I/2</span>. So teleportation cannot send a message faster than light.' },
    { q: 'After the protocol, how many copies of <span class="k">|ψ⟩</span> exist?', opts: ['Two: Alice keeps hers', 'One: Bob has it and Alice\'s is destroyed', 'None until Bob measures'], ans: 1,
      why: 'Alice\'s measurement leaves her qubits in plain <span class="k">|0⟩</span> or <span class="k">|1⟩</span>. The state moves; it is never copied, just as the no-cloning theorem demands.' }
  ]);
}
}
