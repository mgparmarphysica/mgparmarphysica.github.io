/* Shared toolkit for the lessons on the Learn Quantum page (window.SimKit).
   New lessons should use this instead of copying helpers:
     sizer(canvas, redraw)       crisp canvas that redraws on resize (and when its step is shown)
     visible(el)                 {on} flag: is the element on screen (pause animations when not)
     press(buttons, active)      set aria-pressed on a button group
     blochBall(canvas, {small, kets})  a Bloch ball you can drag to turn (kets: 6 axis labels, z+ z− x+ x− y+ y−); .set(() => items) draws
                                 items: {t:'arrow', v, col, w, a} {t:'dot', v, col, r, hollow} {t:'seg', a, b, col}
     rhoHTML(r)                  2×2 density matrix of Bloch vector r as an HTML matrix
     purity(r), entropy(r)       Tr(ρ²) and von Neumann entropy (bits) for a qubit
     quiz(container, questions)  multiple-choice check: [{q, opts:[...], ans, why}]  */
window.SimKit = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = { RED: '#b0172f', INK: '#1c1b19', SOFT: '#6b6862', BAND: '#fbf4f5', BLUE: '#2f6db0' };
  const MATH = '"STIX Two Text", "Times New Roman", serif', SANS = '"IBM Plex Sans", system-ui, sans-serif';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  function sizer(cv, onResize) {
    const ctx = cv.getContext('2d'), s = { ctx, W: 0, H: 0 }; let ready = false;
    const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 2); s.W = cv.clientWidth; s.H = cv.clientHeight; cv.width = Math.round(s.W * d); cv.height = Math.round(s.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); ready && onResize && onResize(); };
    fit(); ready = true; new ResizeObserver(fit).observe(cv); return s;
  }
  function visible(el) { const st = { on: false }; new IntersectionObserver(es => { st.on = es[0].isIntersecting; }).observe(el); return st; }
  function press(btns, on) { btns.forEach(b => b.setAttribute('aria-pressed', b === on ? 'true' : 'false')); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const num = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
  function cnum(re, im) {
    re = Math.abs(re) < .005 ? 0 : re; im = Math.abs(im) < .005 ? 0 : im;
    if (!im) return num(re);
    const ip = Math.abs(im).toFixed(2) + 'i';
    if (!re) return (im < 0 ? '−' : '') + ip;
    return `${num(re)} ${im < 0 ? '−' : '+'} ${ip}`;
  }
  const rhoHTML = r => `<span class="mat m2"><span>${num((1 + r[2]) / 2)}</span><span>${cnum(r[0] / 2, -r[1] / 2)}</span><span>${cnum(r[0] / 2, r[1] / 2)}</span><span>${num((1 - r[2]) / 2)}</span></span>`;
  const purity = r => (1 + dot(r, r)) / 2;
  const entropy = r => { const L = Math.min(1, len(r)), h = p => p > 1e-12 ? -p * Math.log2(p) : 0; return h((1 + L) / 2) + h((1 - L) / 2); };

  function blochBall(cv, opt = {}) {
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
      R = Math.min(W, H) * (opt.small ? .38 : .36); cx = W / 2; cy = H / 2;
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
      g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(.7, 'rgba(176,23,47,.04)'); g.addColorStop(1, 'rgba(176,23,47,.11)');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = C.RED; ctx.globalAlpha = .7; ctx.stroke(); ctx.globalAlpha = 1;
      const T = Math.PI * 2;
      curve(s => [Math.cos(s * T), Math.sin(s * T), 0], 100, C.RED, .5, .18);
      curve(s => [Math.sin(s * T), 0, Math.cos(s * T)], 100, C.RED, .22, .1);
      if (!opt.small) curve(s => [0, Math.sin(s * T), Math.cos(s * T)], 100, C.RED, .22, .1);
      for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) curve(s => ax.map(c => c * (2 * s - 1)), 2, C.SOFT, .55, .3);
      const fs = clamp(R * .13, opt.small ? 11 : 13, 19);
      const L = opt.kets || ['|↑⟩', '|↓⟩', '|→⟩', '|←⟩', '|⊙⟩', '|⊗⟩'];
      label([0, 0, 1.24], L[0], C.INK, fs); label([0, 0, -1.24], L[1], C.INK, fs);
      if (!opt.small) { label([1.27, 0, 0], L[2], C.SOFT, fs * .9); label([-1.27, 0, 0], L[3], C.SOFT, fs * .9); label([0, 1.27, 0], L[4], C.SOFT, fs * .9); label([0, -1.27, 0], L[5], C.SOFT, fs * .9); }
      else label([1.3, 0, 0], L[2], C.SOFT, fs * .9);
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
      ctx.beginPath(); ctx.arc(o.x, o.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
    }
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag) return; az += (e.clientX - drag.x) * .01; el = clamp(el + (e.clientY - drag.y) * .01, -1.2, 1.2); drag = { x: e.clientX, y: e.clientY }; render(); });
    const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    return { set(fn) { items = fn; render(); }, render };
  }

  function quiz(box, qs) {
    let right = 0, answered = 0;
    const score = document.createElement('p'); score.className = 'res'; score.setAttribute('aria-live', 'polite');
    qs.forEach((Q, qi) => {
      const card = document.createElement('div'); card.className = 'quiz';
      card.innerHTML = `<p><b>${qi + 1}.</b> ${Q.q}</p><div class="opts"></div><p class="why"></p>`;
      const opts = card.querySelector('.opts'), why = card.querySelector('.why');
      Q.opts.forEach((o, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o;
        b.addEventListener('click', () => {
          [...opts.children].forEach((x, j) => { x.disabled = true; if (j === Q.ans) x.classList.add('right'); });
          if (i !== Q.ans) b.classList.add('wrong');
          why.innerHTML = `<b class="${i === Q.ans ? 'okc' : 'noc'}">${i === Q.ans ? 'Right.' : 'Not quite.'}</b> ${Q.why}`;
          answered++; right += i === Q.ans;
          if (answered === qs.length) score.textContent = `You got ${right} out of ${qs.length}.` + (right === qs.length ? ' Well done!' : '');
        });
        opts.appendChild(b);
      });
      box.appendChild(card);
    });
    box.appendChild(score);
  }
  return { reduce, C, MATH, SANS, clamp, dot, len, sizer, visible, press, rrect, num, cnum, rhoHTML, purity, entropy, blochBall, quiz };
})();
