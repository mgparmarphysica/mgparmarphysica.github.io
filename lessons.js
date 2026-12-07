/* Simulations page: show one lesson step at a time.
   Lesson cards at the top pick a lesson; numbered tabs pick a step; Back / Next buttons move on.
   Links: #stern-gerlach opens lesson 1 at step 1, #stern-gerlach-2 at step 2, #pure-mixed lesson 2, and so on.
   Without JavaScript every lesson and step is simply shown in order. */
{
const lessons = [...document.querySelectorAll('section.lesson')];
if (lessons.length) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [...document.querySelectorAll('.series a[data-lesson]')];
  const data = lessons.map((sec, l) => {
    const steps = [...sec.querySelectorAll(':scope > .step')];
    const bar = document.createElement('ol'); bar.className = 'stepbar'; bar.setAttribute('aria-label', 'Steps in this lesson');
    const tabs = steps.map((st, s) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.innerHTML = `<b>${s + 1}</b><span>${st.dataset.title}</span>`;
      b.addEventListener('click', () => go(l, s, true)); li.appendChild(b); bar.appendChild(li); return b;
    });
    sec.querySelector('h2').after(bar);
    const nav = document.createElement('div'); nav.className = 'lessonnav'; sec.appendChild(nav);
    return { sec, steps, tabs, nav };
  });
  const hashOf = (l, s) => '#' + data[l].sec.id + (s ? '-' + (s + 1) : '');
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    for (let l = 0; l < data.length; l++) {
      const id = data[l].sec.id;
      if (h === id) return [l, 0];
      if (h.startsWith(id + '-')) { const s = parseInt(h.slice(id.length + 1), 10) - 1; if (s >= 0 && s < data[l].steps.length) return [l, s]; }
    }
    return null;
  }
  function scrollToLesson(sec) {
    const head = document.querySelector('header.top'), off = head && getComputedStyle(head).position === 'sticky' ? head.offsetHeight + 12 : 12;
    scrollTo({ top: sec.getBoundingClientRect().top + scrollY - off, behavior: reduce ? 'auto' : 'smooth' });
  }
  function button(text, cls, to) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', () => go(...to, true)); return b; }
  function go(l, s, user) {
    data.forEach((d, i) => { d.sec.hidden = i !== l; });
    const d = data[l];
    d.steps.forEach((st, i) => { st.hidden = i !== s; });
    d.tabs.forEach((b, i) => { if (i === s) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('done', i < s); });
    cards.forEach((c, i) => { if (i === l) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    d.nav.replaceChildren();
    const prev = s > 0 ? [l, s - 1] : l > 0 ? [l - 1, data[l - 1].steps.length - 1] : null;
    const next = s < d.steps.length - 1 ? [l, s + 1] : l < data.length - 1 ? [l + 1, 0] : null;
    if (prev) d.nav.appendChild(button(prev[0] === l ? '← Back' : '← Previous lesson', 'back', prev));
    if (next) d.nav.appendChild(button(next[0] === l ? `Next: ${data[l].steps[s + 1].dataset.title} →` : `Next lesson: ${data[next[0]].sec.dataset.short} →`, 'next', next));
    else { const p = document.createElement('p'); p.className = 'meta end'; p.textContent = 'That was the latest lesson. More are on the way.'; d.nav.appendChild(p); }
    if (user) { const h = hashOf(l, s); if (location.hash !== h) history.pushState(null, '', h); scrollToLesson(d.sec); }
  }
  cards.forEach((c, l) => c.addEventListener('click', e => { e.preventDefault(); go(l, 0, true); }));
  addEventListener('popstate', () => { const t = fromHash() || [0, 0]; go(t[0], t[1], false); scrollToLesson(data[t[0]].sec); });
  const start = fromHash();
  go(start ? start[0] : 0, start ? start[1] : 0, false);
  if (start) requestAnimationFrame(() => scrollToLesson(data[start[0]].sec));
}
}
