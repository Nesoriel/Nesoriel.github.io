type Point = [number, number];

interface Landing {
  lamp: Point;
  bend: Point;
  coast: Point;
}

// The two headlands and the near reef meet the water at different depths.
// Curve away from the number under each lamp, then follow the swell.
function passage(from: Landing, to: Landing, depth: number) {
  const [x, y] = from.coast;
  const [u, v] = to.coast;
  const dx = (u - x) * 0.28;
  // Match the tangent where the light turns onto or off the water.
  const leave = `C${from.bend} ${x - dx * 0.24} ${y - (depth - y) * 0.24} ${from.coast}`;
  const cross = `C${x + dx} ${depth} ${u - dx} ${depth} ${to.coast}`;
  const arrive = `C${u + dx * 0.24} ${v - (depth - v) * 0.24} ${to.bend} ${to.lamp}`;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const measure = (start: Point, section: string) => {
    path.setAttribute('d', `M${start} ${section}`);
    return path.getTotalLength();
  };
  const a = measure(from.lamp, leave);
  const b = measure(from.coast, cross);
  const c = measure(to.coast, arrive);
  return {
    offsetPath: `path("M${from.lamp} ${leave} ${cross} ${arrive}")`,
    start: a / (a + b + c),
    end: (a + b) / (a + b + c),
  };
}

export function installSignals(sea: HTMLElement, motion: MediaQueryList) {
  if (!CSS.supports('offset-path', 'path("M0 0 L1 1")') || !Element.prototype.animate) return;
  const lamps = [...sea.querySelectorAll<HTMLElement>('[data-lamp]')];
  const water = sea.querySelector<HTMLElement>('.water')!;
  const beam = sea.querySelector<HTMLElement>('.signal')!;
  const reflection = sea.querySelector<HTMLElement>('.reflection')!;
  // Slow frames and context loss can hide the wave canvas without a user pause.
  const waves = document.querySelector<HTMLButtonElement>('[data-pause]')!;
  const paused = () => waves.getAttribute('aria-checked') === 'false';
  const flight: Animation[] = [];

  function stop() {
    for (const animation of flight) {
      animation.onfinish = null;
      animation.cancel();
    }
    flight.length = 0;
    sea.classList.remove('relaying');
  }

  function respond(index: number, delay: number, source = false) {
    const flame = lamps[index].querySelector<HTMLElement>('.flame')!;
    const glow = flame.animate(
      [
        { transform: 'scale(1)', boxShadow: '0 0 0 0 transparent' },
        {
          offset: 0.29,
          transform: source ? 'scale(1.14)' : 'scale(1.45)',
          boxShadow: '0 0 18px 7px #ffba3599, inset 0 0 12px #ffe886',
        },
        { transform: 'scale(1)', boxShadow: '0 0 24px 12px transparent' },
      ],
      { delay, duration: source ? 510 : 840, easing: 'ease-out' },
    );
    flight.push(glow);
    return glow;
  }

  function travel(from: Landing, to: Landing, depth: number, delay: number) {
    const { offsetPath, start, end } = passage(from, to, depth);
    // Compress the beam on the slopes and cast a broken reflection only
    // between the two shorelines. The browser runs both on the same timeline.
    const distance = (t: number) => ({ offsetPath, offsetDistance: `${100 * t}%` });
    const frames = [
      { ...distance(0), offset: 0, opacity: 0, transform: 'scale(.25)' },
      { ...distance(start / 2), offset: 0.1, opacity: 0.65, transform: 'scale(.32,.64)' },
      { ...distance(start), offset: 0.2, opacity: 1, transform: 'scale(.45,.8)' },
      { ...distance(start + (end - start) * 0.18), offset: 0.32, opacity: 1, transform: 'scale(1)' },
      { ...distance(end - (end - start) * 0.18), offset: 0.68, opacity: 1, transform: 'scale(1)' },
      { ...distance(end), offset: 0.8, opacity: 1, transform: 'scale(.45,.8)' },
      { ...distance((end + 1) / 2), offset: 0.9, opacity: 0.65, transform: 'scale(.32,.64)' },
      { ...distance(1), offset: 1, opacity: 0, transform: 'scale(.25)' },
    ];
    const duration = 1280;
    flight.push(
      beam.animate(frames, { duration, delay }),
      reflection.animate(
        frames.map(({ offset, offsetPath, offsetDistance }) => ({
          offset,
          offsetPath,
          offsetDistance,
          opacity: offset > 0.2 && offset < 0.8 ? 0.9 : 0,
        })),
        { duration, delay },
      ),
    );
    return delay + duration;
  }

  function send(index: number) {
    stop();
    if (motion.matches || paused() || document.hidden) return;
    const surface = water.getBoundingClientRect();
    if (surface.bottom <= 0 || surface.top >= window.innerHeight) return;
    const box = sea.getBoundingClientRect();
    const horizon = surface.top - box.top;
    const mobile = horizon < box.height * 0.55;
    const shores = mobile ? [0.47, 0.69, 0.19] : [0.47, 0.83, 0.31];
    const ports = lamps.map((lamp, i): Landing => {
      const rect = lamp.getBoundingClientRect();
      const x = rect.left + rect.width / 2 - box.left;
      const y = rect.top + rect.height / 2 - box.top;
      const coastX = shores[i] * box.width;
      return {
        lamp: [x, y],
        bend: [coastX, y + (horizon - y) * 0.28],
        coast: [coastX, horizon + box.height * (i === 2 ? 0.031 : 0.011)],
      };
    });
    const depth =
      horizon +
      Math.min(
        box.height * 0.074,
        (sea.querySelector('.destination')!.getBoundingClientRect().top - box.top - horizon) * 0.78,
      );
    const first = (index + 1) % ports.length;
    const last = (first + 1) % ports.length;
    sea.classList.add('relaying');
    respond(index, 0, true);
    const arrival = travel(ports[index], ports[first], depth, 190);
    respond(first, arrival - 75);
    const end = travel(ports[first], ports[last], depth, arrival + 330);
    respond(last, end - 75).onfinish = stop;
  }

  sea.addEventListener('send-signal', (event) => send((event as CustomEvent<number>).detail));
  sea.addEventListener('cancel-signal', stop);
  motion.addEventListener('change', stop);
  document.addEventListener('visibilitychange', stop);
  window.addEventListener('pagehide', stop);
  window.addEventListener('resize', stop);
  new MutationObserver(() => {
    if (paused()) stop();
  }).observe(waves, { attributes: true, attributeFilter: ['aria-checked'] });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
  }).observe(water);
}
