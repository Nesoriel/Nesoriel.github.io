import { program, texture } from './gl';
import { geometry, relief } from './relief';
import vertex from './mountain.vert?raw';
import fragment from './mountain.frag?raw';

function terrain(canvas: HTMLCanvasElement, img: HTMLImageElement, atlas: boolean) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: false });
  if (!gl) return;
  const set = program(gl, vertex, fragment);
  const mesh = geometry(atlas);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  texture(gl, img);
  texture(gl, relief(atlas), 1);
  gl.uniform1i(set('field'), 1);
  gl.uniform1i(set('atlas'), Number(atlas));
  gl.enable(gl.DEPTH_TEST);
  const progress = set('progress'),
    layer = set('layer'),
    picking = set('picking');
  return function draw(t: number, count = 1, active = 0, point?: number[]) {
    const scale = Math.min(2, devicePixelRatio, 1800 / canvas.clientWidth);
    const width = Math.round(canvas.clientWidth * scale),
      height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    }
    gl!.uniform1f(progress, t);
    gl!.uniform1i(picking, Number(!!point));
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    for (let i = 0; i < count; i++) {
      gl!.clear(gl!.DEPTH_BUFFER_BIT);
      gl!.uniform4f(layer, i, count, i === active ? 1 : 0, i / (count - 1 || 1));
      gl!.drawElements(gl!.TRIANGLES, mesh.indices.length, gl!.UNSIGNED_INT, 0);
    }
    if (point) {
      const data = new Uint8Array(4);
      gl!.readPixels(
        Math.floor(point[0] * scale),
        height - 1 - Math.floor(point[1] * scale),
        1,
        1,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        data,
      );
      return data[0] - 1;
    }
  };
}
export function rise(img: HTMLImageElement, map: HTMLElement) {
  const canvas = map.querySelector('canvas')!;
  const draw = terrain(canvas, img, true);
  if (!draw) return;
  map.classList.add('rising');
  const start = performance.now();
  function frame(now: number) {
    const t = Math.min(1, (now - start) / 1150);
    draw!(1 - (1 - t) ** 3);
    if (t < 1) requestAnimationFrame(frame);
    else {
      canvas.hidden = true;
      map.classList.remove('rising');
    }
  }
  requestAnimationFrame(frame);
}
export function strata(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  count: number,
  active: () => number,
  select: (i: number) => void,
) {
  const draw = terrain(canvas, img, false);
  if (!draw) return;
  const stage = canvas.parentElement!;
  const reset = () => stage.classList.remove('solid');
  canvas.addEventListener('webglcontextlost', reset);
  const moving = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fromChart =
    performance
      .getEntriesByType('navigation')
      .some((entry) => (entry as PerformanceNavigationTiming).type === 'navigate') &&
    document.referrer &&
    new URL(document.referrer).pathname.endsWith('/projects/');
  let t = moving && fromChart ? 0 : 1;
  function redraw() {
    stage.style.setProperty('--separation', String(t));
    draw!(t, count, active());
  }
  redraw();
  stage.classList.add('solid');
  if (t < 1) {
    const start = performance.now();
    function frame(now: number) {
      t = 1 - Math.pow(1 - Math.min((now - start) / 1080, 1), 3);
      redraw();
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  new ResizeObserver(redraw).observe(stage);
  canvas.addEventListener('click', (e) => {
    const i = draw(1, count, active(), [e.offsetX, e.offsetY]);
    if (i !== undefined && i >= 0) select(i);
    redraw();
  });
  return redraw;
}
