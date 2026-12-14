import { BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Vector3 } from 'three'

// A stroke is a spline of (x, y, radius) samples, swept with a ball.
// Coordinates are in drawing space, baseline at 0, cap height 120.
function loop(x, y, rx, ry, r) {
  return Array.from({ length: 17 }, (_, i) => {
    const a = (2 * Math.PI * i) / 16
    return [x + rx * Math.cos(a), y + ry * Math.sin(a), r]
  })
}
const arch = (x) => [
  [x, 50, 19],
  [x + 6, 67, 18],
  [x + 22, 75, 19],
  [x + 39, 70, 19],
  [x + 47, 52, 20],
  [x + 48, 20, 20],
]
const bowl = loop(46, 47, 26.8, 27.6, 20)
const shapes = {
  D: [
    [
      [24, 23, 23],
      [24, 96, 23],
    ],
    [
      [24, 96, 23],
      [55, 96, 23],
      [81, 81, 22],
      [88, 58, 22],
      [79, 35, 22],
      [57, 23, 22],
      [24, 23, 23],
    ],
  ],
  o: [loop(48, 47, 27.8, 27.8, 20.5)],
  p: [
    bowl,
    [
      [21, 72, 20.5],
      [20, 17, 20.6],
      [20, -9, 21],
    ],
  ],
  a: [
    bowl,
    [
      [74, 74, 19.5],
      [73, 48, 20],
      [75, 20, 20],
    ],
  ],
  m: [
    [
      [20, 20, 20],
      [20, 73, 20],
    ],
    arch(20),
    arch(68),
  ],
  i: [
    [
      [21, 21, 21.5],
      [21, 70, 21],
    ],
    [[21, 119, 21]],
  ],
  n: [
    [
      [21, 21, 21],
      [21, 73, 21],
    ],
    [
      [21, 46, 20],
      [29, 66, 19],
      [46, 74, 20],
      [64, 69, 20],
      [72, 51, 21],
      [73, 21, 21],
    ],
  ],
  e: [
    [
      [72, 18, 11.5],
      [54, 14, 14],
      [30, 20, 17],
      [19, 40, 19],
      [23, 64, 19],
      [40, 77, 17],
      [61, 77, 17],
      [78, 65, 15],
      [80, 53, 13],
      [65, 48, 10],
      [32, 46, 10],
    ],
  ],
  L: [
    [
      [24, 97, 23.5],
      [23, 24, 23],
      [26, 22, 22],
      [72, 22, 22],
    ],
  ],
  d: [
    bowl,
    [
      [73, 100, 21],
      [73, 49, 21],
      [74, 21, 21],
    ],
  ],
  star: Array.from({ length: 5 }, (_, i) => {
    const a = (2 * Math.PI * i) / 5
    return [
      [0, 0, 39],
      [Math.sin(a) * 32, Math.cos(a) * 32, 28],
      [Math.sin(a) * 63, Math.cos(a) * 63, 17],
    ]
  }),
  heart: [-1, 1].map((s) => [
    [s * 33, 23, 39],
    [s * 28, 9, 40],
    [s * 16, -14, 34],
    [0, -45, 22],
  ]),
  cross: [-1, 1].map((i) => [
    [i * 48, -48, 28],
    [-i * 48, 48, 28],
  ]),
}

const cache = {}
export function inflate(name) {
  if (cache[name]) return cache[name]
  const strokes = shapes[name]
  const step = name.length > 1 ? 3.4 : 2.45
  const points = strokes.flatMap((stroke) => {
    const controls = stroke.map((p) => new Vector3(...p))
    return stroke.length === 1 ? controls : new CatmullRomCurve3(controls).getPoints(stroke.length * 12)
  })
  const x0 = Math.floor(Math.min(...points.map((p) => p.x - p.z)) - step * 3)
  const y0 = Math.floor(Math.min(...points.map((p) => p.y - p.z)) - step * 3)
  const z0 = -Math.ceil(Math.max(...points.map((p) => p.z)) / step + 3) * step
  const nx = Math.ceil((Math.max(...points.map((p) => p.x + p.z)) - x0) / step) + 4
  const ny = Math.ceil((Math.max(...points.map((p) => p.y + p.z)) - y0) / step) + 4
  const nz = Math.round((-2 * z0) / step) + 1
  const area = nx * ny
  const depth = new Float32Array(area).fill(-10000)
  for (const p of points) {
    const { x, y, z: r } = p
    const spread = r * 1.4
    for (
      let j = Math.max(0, Math.floor((y - y0 - spread) / step));
      j < Math.min(ny, (y - y0 + spread) / step);
      j++
    ) {
      const f = r * r - (j * step + y0 - y) ** 2
      for (
        let i = Math.max(0, Math.floor((x - x0 - spread) / step));
        i < Math.min(nx, (x - x0 + spread) / step);
        i++
      ) {
        const q = j * nx + i
        depth[q] = Math.max(depth[q], f - (i * step + x0 - x) ** 2)
      }
    }
  }
  // Round joins in the profile without pinching the lettering.
  const smoothed = depth.slice()
  for (let pass = 0; pass < 5; pass++) {
    for (let q = nx + 1; q < area - nx - 1; q++) {
      smoothed[q] = (4 * depth[q] + depth[q - 1] + depth[q + 1] + depth[q - nx] + depth[q + nx]) * 0.125
    }
    depth.set(smoothed)
  }

  // Surface nets. Intersect the implicit balloon with each cell edge,
  // then join adjacent cells at each sign change.
  const pos = [],
    indices = [],
    cell = new Uint32Array(area * nz)
  const axes = [1, nx, area]
  const corners = [0, 1, nx, nx + 1, area, area + 1, area + nx, area + nx + 1]
  const field = new Float32Array(area * nz)
  for (let k = 0; k < nz; k++) {
    const zz = (z0 + k * step) ** 2
    for (let i = 0; i < area; i++) field[k * area + i] = zz - depth[i]
  }
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const base = k * area + j * nx + i
        let mask = 0
        for (let c = 0; c < 8; c++) if (field[base + corners[c]] < 0) mask |= 1 << c
        if (!mask || mask === 255) continue
        const v = (cell[base] = pos.length / 3)
        const center = [0, 0, 0]
        let count = 0
        for (let a = 0; a < 3; a++) {
          const bit = 1 << a
          for (let c = 0; c < 8; c++) {
            if (c & bit) continue
            const q = base + corners[c]
            const f = field[q],
              g = field[q + axes[a]]
            if (f < 0 === g < 0) continue
            center[0] += c & 1
            center[1] += (c >> 1) & 1
            center[2] += (c >> 2) & 1
            center[a] += f / (f - g)
            count++
            if (c === 0) {
              const u = axes[(a + 1) % 3],
                w = axes[(a + 2) % 3]
              const l = cell[base - u],
                m = cell[base - u - w],
                n = cell[base - w]
              if (f < 0) indices.push(v, l, m, v, m, n)
              else indices.push(v, n, m, v, m, l)
            }
          }
        }
        pos.push(
          x0 + (i + center[0] / count) * step,
          y0 + (j + center[1] / count) * step,
          z0 + (k + center[2] / count) * step,
        )
      }
  const sums = new Float32Array(pos.length),
    weights = new Uint8Array(pos.length / 3)
  for (const v of indices) weights[v]++
  for (let pass = 0; pass < 4; pass++) {
    sums.fill(0)
    for (let i = 0; i < indices.length; i++) {
      const dest = 3 * indices[i],
        source = 3 * indices[i % 3 === 2 ? i - 2 : i + 1]
      for (let d = 0; d < 3; d++) sums[dest + d] += pos[source + d]
    }
    for (let i = 0; i < pos.length; i++)
      pos[i] = pos[i] * 0.47 + (0.53 * sums[i]) / weights[Math.floor(i / 3)]
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals = geo.attributes.normal.array
  for (let pass = 0; pass < 5; pass++) {
    sums.fill(0)
    for (let i = 0; i < indices.length; i++) {
      const dest = 3 * indices[i],
        source = 3 * indices[i % 3 === 2 ? i - 2 : i + 1]
      for (let d = 0; d < 3; d++) sums[dest + d] += normals[source + d]
    }
    for (let i = 0; i < normals.length; i++)
      normals[i] = normals[i] * 0.4 + (0.6 * sums[i]) / weights[Math.floor(i / 3)]
    geo.normalizeNormals()
  }
  return (cache[name] = geo)
}
