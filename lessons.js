/* Learn Quantum page: lesson sidebar + one step at a time.

   TO ADD A LESSON: add a <section class="lesson"> inside .simmain with
     id            the link name, e.g. "bell-test" (gives #bell-test, #bell-test-2, ...)
     data-short    title shown in the sidebar and on the Next button
     data-blurb    one-line description under the title in the sidebar
     data-part     group heading in the sidebar, e.g. "Two qubits" (lessons with the same part sit together)
     data-script   the lesson's script file(s), space-separated; loaded only when the lesson is opened
   and inside it an <h2> followed by <div class="step" data-title="..."> blocks. Nothing else needs changing.
   Without JavaScript every lesson and step is shown in order. */
{
const lessons = [...document.querySelectorAll('section.lesson')];
const toc = document.getElementById('toc');
if (lessons.length) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 1100px)');
  let done = {};
  try { done = JSON.parse(localStorage.getItem('sims-done') || '{}') || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem('sims-done', JSON.stringify(done)); } catch (e) {} };

  /* steps, tabs and Back/Next inside each lesson */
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
    return { sec, steps, tabs, nav, loaded: false };
  });

  /* the sidebar, built from the sections */
  let tocLinks = [], tocBox = null, tocNow = null;
  if (toc) {
    tocBox = document.createElement('details'); tocBox.className = 'tocbox';
    const sum = document.createElement('summary'); sum.innerHTML = `<span class="toch">All lessons <small>(${data.length})</small></span><span class="tocnow"></span>`;
    tocNow = sum.querySelector('.tocnow'); tocBox.appendChild(sum);
    let part = null, list = null;
    data.forEach((d, l) => {
      const p = d.sec.dataset.part || '';
      if (p !== part || !list) {
        part = p;
        if (p) { const h = document.createElement('p'); h.className = 'partname'; h.textContent = p; tocBox.appendChild(h); }
        list = document.createElement('ol'); list.className = 'toclist'; tocBox.appendChild(list);
      }
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + d.sec.id; a.className = 'toclesson';
      a.innerHTML = `<b>${l + 1}</b><span>${d.sec.dataset.short}<small>${d.sec.dataset.blurb || ''}</small></span><i class="tick" aria-hidden="true">✓</i>`;
      a.addEventListener('click', e => { e.preventDefault(); go(l, 0, true); if (!wide.matches) tocBox.open = false; });
      const sub = document.createElement('ol'); sub.className = 'tocsteps';
      d.steps.forEach((st, s) => {
        const sl = document.createElement('li'), sa = document.createElement('a');
        sa.href = '#' + d.sec.id + (s ? '-' + (s + 1) : ''); sa.textContent = st.dataset.title;
        sa.addEventListener('click', e => { e.preventDefault(); go(l, s, true); if (!wide.matches) tocBox.open = false; });
        sl.appendChild(sa); sub.appendChild(sl);
      });
      li.append(a, sub); list.appendChild(li);
      tocLinks.push({ li, a, steps: [...sub.querySelectorAll('a')] });
    });
    toc.appendChild(tocBox);
    const syncOpen = () => { tocBox.open = wide.matches; };
    syncOpen(); wide.addEventListener('change', syncOpen);
  }

  function load(d) {
    if (d.loaded) return; d.loaded = true;
    (d.sec.dataset.script || '').split(/\s+/).filter(Boolean).forEach(src => {
      if (document.querySelector(`script[src="${src}"]`)) return;
      const s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s);
    });
  }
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
    const d = data[l]; load(d);
    d.steps.forEach((st, i) => { st.hidden = i !== s; });
    d.tabs.forEach((b, i) => { if (i === s) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('done', i < s); });
    if (s === d.steps.length - 1) { done[d.sec.id] = 1; save(); }
    tocLinks.forEach((t, i) => {
      t.li.classList.toggle('on', i === l); t.li.classList.toggle('done', !!done[data[i].sec.id]);
      if (i === l) t.a.setAttribute('aria-current', 'true'); else t.a.removeAttribute('aria-current');
      t.steps.forEach((a, j) => { if (i === l && j === s) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    });
    if (tocNow) tocNow.textContent = `${l + 1} · ${d.sec.dataset.short}`;
    d.nav.replaceChildren();
    const prev = s > 0 ? [l, s - 1] : l > 0 ? [l - 1, data[l - 1].steps.length - 1] : null;
    const next = s < d.steps.length - 1 ? [l, s + 1] : l < data.length - 1 ? [l + 1, 0] : null;
    if (prev) d.nav.appendChild(button(prev[0] === l ? '← Back' : '← Previous lesson', 'back', prev));
    if (next) d.nav.appendChild(button(next[0] === l ? `Next: ${d.steps[s + 1].dataset.title} →` : `Next lesson: ${data[next[0]].sec.dataset.short} →`, 'next', next));
    else { const p = document.createElement('p'); p.className = 'meta end'; p.textContent = 'That was the latest lesson. More are on the way.'; d.nav.appendChild(p); }
    if (user) { const h = hashOf(l, s); if (location.hash !== h) history.pushState(null, '', h); scrollToLesson(d.sec); }
  }
  addEventListener('popstate', () => { const t = fromHash() || [0, 0]; go(t[0], t[1], false); scrollToLesson(data[t[0]].sec); });
  const start = fromHash();
  go(start ? start[0] : 0, start ? start[1] : 0, false);
  if (start) requestAnimationFrame(() => scrollToLesson(data[start[0]].sec));
}
}
