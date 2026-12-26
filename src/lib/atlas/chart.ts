export function setupChart() {
  const map = document.querySelector<HTMLElement>('.map')!;
  const islands = [...document.querySelectorAll<SVGAElement>('[data-island]')];
  const entries = [...document.querySelectorAll<HTMLElement>('[data-port]')];
  const controls = [...document.querySelectorAll<HTMLButtonElement>('[data-scale]')];
  let level = 0,
    index = 0;
  function zoom() {
    const centers = [
      [0.52, 0.29],
      [0.74, 0.64],
      [0.25, 0.68],
    ];
    const [x, y] = centers[index];
    map.style.transform = `translate(${(0.5 - x) * level * 50}%,${(0.5 - y) * level * 50}%) scale(${1 + level * 0.55})`;
    controls[0].disabled = level === 0;
    controls[1].disabled = level === 3;
  }
  function show(i: number, update = true) {
    index = Math.max(i, 0);
    const { x, y, port } = entries[index].dataset;
    map.style.setProperty('--x', Number(x) / 12.54 + '%');
    map.style.setProperty('--y', Number(y) / 12.54 + '%');
    entries.forEach((entry, k) => {
      entry.querySelector('.select')!.setAttribute('aria-expanded', String(index === k));
      islands[k].setAttribute('aria-current', String(index === k));
    });
    if (update) history.replaceState(null, '', '#' + port);
    document.querySelector<HTMLAnchorElement>('[data-lang]')!.hash = port!;
    zoom();
  }
  const read = () => {
    if (location.hash !== '#directory')
      show(
        entries.findIndex((e) => e.dataset.port === location.hash.slice(1)),
        false,
      );
  };
  read();
  window.addEventListener('hashchange', read);
  entries.forEach((entry, i) => {
    for (const target of [entry.querySelector<HTMLAnchorElement>('.select')!, islands[i]]) {
      target.addEventListener('click', (event: Event) => {
        const m = event as MouseEvent;
        if (m.ctrlKey || m.metaKey || m.shiftKey || m.altKey || i === index) return;
        m.preventDefault();
        show(i);
      });
      target.addEventListener('keydown', (event: Event) => {
        const e = event as KeyboardEvent;
        if (e.key === ' ') {
          e.preventDefault();
          show(i);
        }
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
          show((i + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? 2 : 1)) % 3);
          (target === islands[i]
            ? islands[index]
            : entries[index].querySelector<HTMLAnchorElement>('.select')!
          ).focus({ preventScroll: true });
        }
      });
    }
  });
  controls.forEach((button) =>
    button.addEventListener('click', () => {
      level += Number(button.dataset.scale);
      zoom();
    }),
  );
  const plate = map.closest('.atlas')!;
  if (plate.classList.contains('approach')) {
    const img = document.querySelector<HTMLImageElement>('#engraving')!;
    const timeout = setTimeout(() => plate.classList.remove('approach'), 1250);
    Promise.all([img.decode(), import('./terrain')])
      .then(([, terrain]) => {
        if (plate.classList.contains('approach')) terrain.rise(img, map);
      })
      .finally(() => {
        clearTimeout(timeout);
        plate.classList.remove('approach');
      })
      .catch(() => map.classList.remove('rising'));
  }
}
