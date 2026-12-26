export function setupReleases() {
  const section = document.querySelector<HTMLElement>('.section-view')!;
  const rail = section.querySelector<HTMLElement>('.timeline')!;
  const ticks = [...rail.querySelectorAll<HTMLAnchorElement>('[data-version]')];
  const sheets = section.querySelectorAll('[data-sheet]');
  sheets.forEach((sheet, i) =>
    sheet.parentElement!.addEventListener('click', (event) => {
      event.preventDefault();
      select(i);
    }),
  );
  const notes = section.querySelectorAll<HTMLElement>('[data-summary]');
  const pointer = section.querySelector<HTMLElement>('.pointer')!;
  const lang = document.querySelector<HTMLAnchorElement>('[data-lang]')!;
  let active = Number(section.dataset.focus);
  let redraw: (() => void) | undefined;
  function select(index: number, write = true) {
    active = Math.max(0, Math.min(ticks.length - 1, index));
    ticks.forEach((tick, i) => {
      tick.setAttribute('aria-current', String(i === active));
      sheets[i].classList.toggle('lit', i === active);
      notes[i].hidden = i !== active;
    });
    const tick = ticks[active];
    pointer.style.setProperty('--pointer', 85 - (60.5 * active) / (ticks.length - 1 || 1) + '%');
    pointer.querySelector('span')!.textContent = tick.dataset.version!;
    if (rail.scrollWidth > rail.clientWidth)
      rail.scrollLeft = tick.offsetLeft + (tick.offsetWidth - rail.clientWidth) / 2;
    lang.hash = tick.hash;
    if (write) history.replaceState(null, '', tick.hash);
    redraw?.();
  }
  // Keep real fragment targets in the static HTML for no-script visitors.
  document.querySelectorAll('.archive [id]').forEach((row) => row.removeAttribute('id'));
  function read() {
    const index = ticks.findIndex((t) => t.hash === location.hash);
    select(index < 0 ? Number(section.dataset.focus) : index, false);
  }
  read();
  window.addEventListener('hashchange', read);
  rail.addEventListener('keydown', (e) => {
    const next: Record<string, number> = {
      ArrowLeft: active - 1,
      ArrowDown: active - 1,
      ArrowRight: active + 1,
      ArrowUp: active + 1,
      Home: 0,
      End: ticks.length - 1,
    };
    if (Object.hasOwn(next, e.key)) {
      e.preventDefault();
      select(next[e.key]);
      ticks[active].focus({ preventScroll: true });
    }
  });
  ticks.forEach((tick, i) =>
    tick.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(i);
    }),
  );
  function scrub(x: number) {
    let distance = Infinity,
      nearest = active;
    ticks.forEach((tick, i) => {
      const r = tick.getBoundingClientRect(),
        d = Math.abs(r.left + r.width / 2 - x);
      if (d < distance) {
        distance = d;
        nearest = i;
      }
    });
    if (active !== nearest) select(nearest);
  }
  // A fast fling on a link can suppress the next tap in touch browsers.
  rail.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  rail.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    rail.setPointerCapture(e.pointerId);
    scrub(e.clientX);
    if (e.pointerType === 'mouse') ticks[active].focus({ preventScroll: true });
  });
  rail.addEventListener('pointermove', (e) => {
    if (rail.hasPointerCapture(e.pointerId)) scrub(e.clientX);
  });
  if (navigator.hardwareConcurrency <= 2) return;
  const img = new Image();
  img.src = '/atlas/chart.webp';
  Promise.all([img.decode(), import('./terrain')])
    .then(([, engine]) => {
      redraw = engine.strata(section.querySelector('canvas')!, img, ticks.length, () => active, select);
    })
    .catch(() => {
      /* The SVG stack and archive remain usable. */
    });
}
