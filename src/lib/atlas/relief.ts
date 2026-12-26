import coasts from '../../data/coasts.json';

// All coordinates refer to the 1254-unit engraving. Points are x, y and
// relative summit height. Sampling ridgelines keeps the relief independent
// of the ink colour (snow and unprinted paper are both nearly white).
const spines = [
  [
    [240, 340, 8],
    [433, 214, 53],
    [580, 234, 45],
    [673, 202, 71],
    [722, 133, 102],
    [751, 171, 70],
    [812, 220, 34],
    [916, 182, 14],
  ],
  [
    [492, 579, 6],
    [551, 494, 43],
    [621, 439, 61],
    [663, 379, 73],
    [706, 354, 66],
    [766, 273, 83],
    [847, 318, 35],
    [929, 357, 4],
  ],
  [
    [770, 270, 65],
    [766, 394, 45],
    [794, 479, 12],
  ],
  [
    [218, 705, 8],
    [306, 795, 63],
    [370, 820, 56],
    [457, 895, 9],
  ],
  [
    [212, 1041, 8],
    [288, 915, 61],
    [369, 822, 69],
  ],
  [
    [745, 844, 10],
    [854, 779, 48],
    [934, 771, 42],
    [997, 719, 72],
    [1087, 611, 22],
  ],
  [
    [990, 716, 48],
    [997, 865, 60],
    [972, 968, 10],
  ],
];

export function relief(all: boolean) {
  const size = 627;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = 'white';
  const paths = all ? coasts : coasts.slice(0, 1);
  for (const coast of paths) ctx.fill(new Path2D(coast));
  const pixels = ctx.getImageData(0, 0, size, size),
    data = pixels.data;
  // Two-pass chamfer distance tapers the mountains into a level coastal shelf.
  const dist = new Float32Array(size * size);
  for (let i = 0; i < dist.length; i++) {
    if (data[i * 4 + 3] > 96)
      dist[i] = Math.min(
        dist[i - size] + 1,
        dist[i - 1] + 1,
        dist[i - size - 1] + 1.414,
        dist[i - size + 1] + 1.414,
      );
  }
  for (let i = dist.length - 1; i >= 0; i--) {
    if (dist[i])
      dist[i] = Math.min(
        dist[i],
        dist[i + size] + 1,
        dist[i + 1] + 1,
        dist[i + size + 1] + 1.414,
        dist[i + size - 1] + 1.414,
      );
  }
  const elevation = new Float32Array(dist.length);
  for (const ridge of spines) {
    for (let j = 1; j < ridge.length; j++) {
      const [x, y, h] = ridge[j - 1],
        [u, v, k] = ridge[j],
        dx = u - x,
        dy = v - y;
      for (
        let b = Math.max(0, Math.floor((Math.min(y, v) - 160) / 2));
        b < Math.min(size, (Math.max(y, v) + 160) / 2);
        b++
      ) {
        for (
          let a = Math.max(0, Math.floor((Math.min(x, u) - 160) / 2));
          a < Math.min(size, (Math.max(x, u) + 160) / 2);
          a++
        ) {
          const i = b * size + a;
          if (!dist[i]) continue;
          const t = Math.max(0, Math.min(1, ((2 * a - x) * dx + (2 * b - y) * dy) / (dx * dx + dy * dy)));
          const d = Math.hypot(2 * a - x - dx * t, 2 * b - y - dy * t);
          elevation[i] = Math.max(elevation[i], (h + (k - h) * t) * Math.exp(-d / 67));
        }
      }
    }
  }
  for (let i = 0; i < dist.length; i++) {
    const x = i % size,
      y = Math.floor(i / size),
      d = dist[i];
    const folds =
      Math.sin(x * 0.19 + y * 0.11 + Math.sin(0.21 * y)) * Math.cos(0.16 * y - 0.08 * x) +
      0.45 * Math.sin(0.45 * x + 0.39 * y);
    data[4 * i] = Math.min(
      255,
      (3 + elevation[i] * (1 + 0.105 * folds) + 1.2 * folds) * Math.min(1, d / 11) * 2.45,
    );
    data[4 * i + 1] = Math.min(255, d * 7);
    data[4 * i + 2] = data[4 * i + 3];
    data[4 * i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// Topographic grid and continuous vertical escarpment along every coastline.
// z=0 for terrain, z=1/2 for top/bottom of the side walls.
export function geometry(all: boolean) {
  const vertices: number[] = [],
    indices: number[] = [];
  const step = all ? 9 : 5,
    nx = all ? 140 : 200,
    ny = all ? 140 : 135;
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      vertices.push(i * step + (all ? 0 : 90), j * step + (all ? 0 : 42), 0);
      if (i * j) {
        const k = j * (nx + 1) + i;
        indices.push(k - nx - 2, k - nx - 1, k, k, k - 1, k - nx - 2);
      }
    }
  }
  if (!all)
    for (const ring of coasts[0].split('Z').filter(Boolean)) {
      const corners = ring
        .slice(1)
        .split('L')
        .map((p) => p.split(' ').map(Number));
      const pts = corners.flatMap(([x, y], i) => {
        const [u, v] = corners[(i + 1) % corners.length];
        return [
          [0.82 * x + 0.18 * u, 0.82 * y + 0.18 * v],
          [0.18 * x + 0.82 * u, 0.18 * y + 0.82 * v],
        ];
      });
      const start = vertices.length / 3;
      for (const [x, y] of pts) {
        const k = vertices.length / 3;
        vertices.push(x, y, 1, x, y, 2);
        const next = k + 2 === start + pts.length * 2 ? start : k + 2;
        indices.push(k, k + 1, next, next, k + 1, next + 1);
      }
    }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
