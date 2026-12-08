// src/core/color.ts
function parseColor(input) {
  const s = input.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1];
    const n = parseInt(h, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  const rgb = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb)
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}

// src/core/grid.ts
var COLS2 = 24;
var ROWS2 = 18;
var EYE_L2 = 6;
var EYE_R2 = 11;
var EYE_TOP2 = 3;
var EYE_W2 = 3;
var EYE_H2 = 6;
var EYE_MID2 = 10;
var PILL_CORNER = 0.35;
function makeGrid(cols, rows) {
  const c = COLS2 + 2 * Math.max(0, Math.ceil((cols - COLS2) / 2));
  const r = ROWS2 + 2 * Math.max(0, Math.ceil((rows - ROWS2) / 2));
  return { v: new Float32Array(c * r), cols: c, rows: r, ox: (c - COLS2) / 2, oy: (r - ROWS2) / 2 };
}
var put2 = (g, c, r, v) => {
  const x = c + g.ox, y = r + g.oy;
  if (x < 0 || y < 0 || x >= g.cols || y >= g.rows)
    return;
  const i = y * g.cols + x;
  if (v > g.v[i])
    g.v[i] = v;
};
var rect2 = (g, c, r, w, h, v) => {
  for (let y = r;y < r + h; y++)
    for (let x = c;x < c + w; x++)
      put2(g, x, y, v);
};
var sprite2 = (g, c, r, rows, v) => {
  for (let y = 0;y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0;x < row.length; x++) {
      if (row[x] === "#")
        put2(g, c + x, r + y, v);
      else if (row[x] === "+")
        put2(g, c + x, r + y, v * 0.5);
    }
  }
};
function pill2(g, c, r, w, h, v, lid = 0) {
  for (let y = 0;y < h; y++) {
    for (let x = 0;x < w; x++) {
      const corner = h >= 3 && (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      let val = corner ? v * PILL_CORNER : v;
      if (lid > 0 && y === 0 && h > 1)
        val *= 1 - lid;
      put2(g, c + x, r + y, val);
    }
  }
}
function eyes2(g, f, h = EYE_H2, v = 1, dy = 0, lid = 0, lookX = 0, lookY = 0) {
  const dx = Math.round(f.lookX + lookX);
  const ly = Math.round(f.lookY + lookY) + dy;
  const open = Math.max(1, Math.round(h - (h - 1) * f.blink));
  const top = EYE_TOP2 + Math.floor((EYE_H2 - h) / 2) + ly + Math.floor((h - open) / 2);
  pill2(g, EYE_L2 + dx, top, EYE_W2, open, v, lid);
  pill2(g, EYE_R2 + dx, top, EYE_W2, open, v, lid);
}
var noise2 = (x) => 0.5 + 0.25 * Math.sin(x * 1.7) + 0.15 * Math.sin(x * 3.1 + 1.3) + 0.1 * Math.sin(x * 5.3 + 4.1);
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// src/core/geometry.ts
var HEAD = {
  bevel: 0.035,
  margin: 0.06,
  gasket: 0.02,
  recess: 0.03
};
var HEADSET = {
  cupY: 0.02,
  cushion: 0.03,
  cup: 0.092,
  bandHalfW: 0.05,
  bandHalfT: 0.018,
  bandGap: 0.06,
  boomFromCup: [0.05, 0.04],
  boomVia: [
    [-0.56, 0.16, 0.17],
    [-0.475, 0.285, 0.3],
    [-0.4, 0.328, 0.33],
    [-0.32, 0.335, 0.345]
  ],
  boomTip: [-0.24, 0.335, 0.35],
  boomRadius: 0.011,
  mic: 0.034
};
var INSET = {
  plate: HEAD.bevel,
  hole: HEAD.bevel + HEAD.margin,
  glass: HEAD.bevel + HEAD.margin + HEAD.gasket
};
var OUTLINE = {
  r: 0.035,
  a: 0.248,
  b: 0.152,
  taper: 0.012,
  bowTop: 0.025,
  bowBottom: 0.018,
  bowSide: 0.012,
  samples: 5,
  depth: 0.56
};
function rotationInto(out, yaw, pitch, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const a0 = cy, a1 = sy * sp, a2 = sy * cp, a4 = cp, a5 = -sp, a6 = -sy, a7 = cy * sp, a8 = cy * cp;
  out[0] = cr * a0;
  out[1] = cr * a1 - sr * a4;
  out[2] = cr * a2 - sr * a5;
  out[3] = sr * a0;
  out[4] = sr * a1 + cr * a4;
  out[5] = sr * a2 + cr * a5;
  out[6] = a6;
  out[7] = a7;
  out[8] = a8;
  return out;
}
var norm = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
var TAU = Math.PI * 2;
function captainCentres() {
  const R = 0.44, r = OUTLINE.r, N = 120;
  const T = [[1.1, 1.13], [0.846, 0.398], [0.496, 0.826]].map(([x, y]) => [x * R, y * R]);
  const ext = (b) => [b[0] + (b[0] - T[0][0]) * 0.6, b[1] + (b[1] - T[0][1]) * 0.6];
  const tri = [T[0], ext(T[1]), ext(T[2])];
  const sdSeg = (px, py, ax, ay, bx, by) => {
    const ex = bx - ax, ey = by - ay, wx = px - ax, wy = py - ay;
    const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    return Math.hypot(wx - ex * t, wy - ey * t);
  };
  const sdTri = (x, y) => {
    let d = Infinity, inside = true, sgn = 0;
    for (let i = 0; i < 3; i++) {
      const p = tri[i], q = tri[(i + 1) % 3];
      d = Math.min(d, sdSeg(x, y, p[0], p[1], q[0], q[1]));
      const c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
      if (sgn === 0) sgn = Math.sign(c); else if (Math.sign(c) !== sgn) inside = false;
    }
    return inside ? -d : d;
  };
  const k = 0.05;
  const sd = (x, y) => {
    const a = Math.hypot(x, y) - R, b = sdTri(x, y);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const out = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * TAU, c = Math.cos(t), s2 = Math.sin(t);
    let lo = 0, hi = 0.9;
    for (let j = 0; j < 40; j++) {
      const m = (lo + hi) / 2;
      if (sd(m * c, m * s2) + r < 0) lo = m; else hi = m;
    }
    out.push([lo * c, lo * s2]);
  }
  return out;
}
function makeShape() {
  const r = OUTLINE.r;
  const pts = captainCentres().map(([x, y]) => ({ x, y, t: Math.atan2(y, x) })).sort((p, q) => p.t - q.t);
  const n = pts.length;
  const edge = [];
  for (let i = 0;i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    edge.push(Math.atan2(-(q.x - p.x), q.y - p.y));
  }
  const corners = pts.map((p, i) => {
    const a0 = edge[(i - 1 + n) % n];
    let da = edge[i] - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return { x: p.x, y: p.y, a0, a1: a0 + da };
  });
  const sdPoly = (x, y) => {
    let d = Infinity;
    let inside = false;
    for (let i = 0;i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const ex = q.x - p.x, ey = q.y - p.y;
      const px = x - p.x, py = y - p.y;
      const t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(px - ex * t, py - ey * t));
      if (p.y > y !== q.y > y && x < (q.x - p.x) * (y - p.y) / (q.y - p.y) + p.x)
        inside = !inside;
    }
    return inside ? -d : d;
  };
  const sd = (x, y, inset) => sdPoly(x, y) - (r - inset);
  let hx = 0, hy = 0;
  for (const p of pts) {
    if (Math.hypot(p.x, p.y) > 0.44 - r + 0.01) continue;
    hx = Math.max(hx, Math.abs(p.x) + r);
    hy = Math.max(hy, Math.abs(p.y) + r);
  }
  const pitch = 2 * (hx - INSET.glass) / COLS2;
  const bx = hx - INSET.plate - 0.1, by = hy - INSET.plate - 0.1;
  return {
    r,
    depth: OUTLINE.depth,
    corners,
    hx,
    hy,
    pitch,
    backScrews: [[-bx, -by, 0.5], [bx, -by, 1.4], [bx, by, 2.3], [-bx, by, 3.2]],
    centres: pts.map((p) => [p.x, p.y]),
    sd
  };
}
var shapeCache = null;
function getShape() {
  if (!shapeCache)
    shapeCache = makeShape();
  return shapeCache;
}
function finish(pos, quads, vn) {
  const nrm = [];
  for (let i = 0;i < vn.length; i += 3)
    nrm.push(...norm(vn[i], vn[i + 1], vn[i + 2]));
  const tris = [];
  for (let q = 0;q < quads.length; q += 4) {
    tris.push(quads[q], quads[q + 1], quads[q + 2], quads[q], quads[q + 2], quads[q + 3]);
  }
  return { pos, nrm, tris };
}
function stitch(rings, samples) {
  const quads = [];
  for (let k = 0;k < rings - 1; k++) {
    for (let j = 0;j < samples; j++) {
      const j2 = (j + 1) % samples;
      quads.push(k * samples + j, k * samples + j2, (k + 1) * samples + j2, (k + 1) * samples + j);
    }
  }
  return quads;
}
function outlineSamples(shape) {
  const outline = [];
  for (const c of shape.corners) {
    const sweep = c.a1 - c.a0;
    const steps = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) * 14));
    for (let i = 0;i <= steps; i++) {
      const a = c.a0 + i / steps * sweep;
      outline.push([c.x, c.y, Math.cos(a), Math.sin(a)]);
    }
  }
  return outline;
}
function buildBody(shape, bevelSteps = 10) {
  const R = shape.r, b = HEAD.bevel, zf = shape.depth / 2;
  const outline = outlineSamples(shape);
  const profile = [];
  for (let i = bevelSteps;i >= 0; i--) {
    const t = i / bevelSteps * (Math.PI / 2);
    profile.push([-zf + b - b * Math.sin(t), b * (1 - Math.cos(t)), -t]);
  }
  for (let i = 0;i <= bevelSteps; i++) {
    const t = i / bevelSteps * (Math.PI / 2);
    profile.push([zf - b + b * Math.sin(t), b * (1 - Math.cos(t)), t]);
  }
  const pos = [], vn = [];
  for (const [z, inset, t] of profile) {
    for (const [cx, cy, nx, ny] of outline) {
      pos.push(cx + (R - inset) * nx, cy + (R - inset) * ny, z);
      vn.push(nx * Math.cos(t), ny * Math.cos(t), Math.sin(t));
    }
  }
  return finish(pos, stitch(profile.length, outline.length), vn);
}
function buildLathe(profile, origin, axis, segments = 36) {
  const e1 = Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e2 = norm(axis[1] * e1[2] - axis[2] * e1[1], axis[2] * e1[0] - axis[0] * e1[2], axis[0] * e1[1] - axis[1] * e1[0]);
  const pos = [], vn = [];
  for (let k = 0;k < profile.length; k++) {
    const [r, t] = profile[k];
    const prev = profile[Math.max(0, k - 1)], next = profile[Math.min(profile.length - 1, k + 1)];
    const dr = next[0] - prev[0], dt = next[1] - prev[1];
    const l = Math.hypot(dr, dt) || 1;
    const nr = dt / l, na = -dr / l;
    for (let j = 0;j < segments; j++) {
      const a = j / segments * TAU;
      const rx = Math.cos(a) * e1[0] + Math.sin(a) * e2[0];
      const ry = Math.cos(a) * e1[1] + Math.sin(a) * e2[1];
      const rz = Math.cos(a) * e1[2] + Math.sin(a) * e2[2];
      pos.push(origin[0] + axis[0] * t + r * rx, origin[1] + axis[1] * t + r * ry, origin[2] + axis[2] * t + r * rz);
      vn.push(rx * nr + axis[0] * na, ry * nr + axis[1] * na, rz * nr + axis[2] * na);
    }
  }
  return finish(pos, stitch(profile.length, segments), vn);
}
var CUSHION_PROFILE = [
  [0.1, -0.015],
  [0.108, 0],
  [0.113, 0.012],
  [0.11, 0.024],
  [0.1, 0.03],
  [0, 0.03]
];
var CUP_PROFILE = [
  [0.112, 0.024],
  [0.12, 0.03],
  [0.124, 0.045],
  [0.122, 0.062],
  [0.112, 0.075],
  [0.09, 0.084],
  [0.05, 0.089],
  [0, 0.092]
];
function buildBand(path, halfW, halfT, segments = 16) {
  const pos = [], vn = [];
  const sgnPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0;i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / tl, ny = -(b[0] - a[0]) / tl;
    for (let j = 0;j < segments; j++) {
      const t = j / segments * TAU;
      const c = Math.cos(t), s = Math.sin(t);
      const u = sgnPow(c, 0.5) * halfT, w = sgnPow(s, 0.5) * halfW;
      pos.push(path[i][0] + nx * u, path[i][1] + ny * u, w);
      const gu = sgnPow(c, 1.5) / halfT, gw = sgnPow(s, 1.5) / halfW;
      vn.push(nx * gu, ny * gu, gw);
    }
  }
  return finish(pos, stitch(path.length, segments), vn);
}
function buildTube(path, radius, segments = 10) {
  const pos = [], vn = [];
  for (let i = 0;i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const t = norm(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let n = norm(t[1], -t[0], 0);
    if (Math.abs(t[2]) > 0.95)
      n = [1, 0, 0];
    const bi = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    for (let j = 0;j < segments; j++) {
      const ang = j / segments * TAU;
      const c = Math.cos(ang), s = Math.sin(ang);
      const d = [n[0] * c + bi[0] * s, n[1] * c + bi[1] * s, n[2] * c + bi[2] * s];
      pos.push(path[i][0] + d[0] * radius, path[i][1] + d[1] * radius, path[i][2] + d[2] * radius);
      vn.push(d[0], d[1], d[2]);
    }
  }
  return finish(pos, stitch(path.length, segments), vn);
}
function spline(pts, per) {
  const out = [];
  for (let i = 0;i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0;k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const at = (j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([at(0), at(1), at(2)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function buildBoom(outer) {
  const { boomFromCup, boomVia, boomTip, boomRadius, cupY } = HEADSET;
  const start = [-outer - boomRadius * 0.5, cupY + boomFromCup[0], boomFromCup[1]];
  const path = spline([start, ...boomVia.map((p) => [p[0], p[1], p[2]]), [boomTip[0], boomTip[1], boomTip[2]]], 10);
  return buildTube(path, boomRadius);
}
function buildPlate(shape, inset, z, nz) {
  const rr = shape.r - inset;
  const pos = [0, 0, z], nrm = [0, 0, nz], tris = [];
  const ring = outlineSamples(shape);
  for (const [cx, cy, nx, ny] of ring) {
    pos.push(cx + rr * nx, cy + rr * ny, z);
    nrm.push(0, 0, nz);
  }
  for (let i = 1;i <= ring.length; i++)
    tris.push(0, i, i % ring.length + 1);
  return { pos, nrm, tris };
}
function buildHeadset(shape) {
  const { cupY, cup, bandHalfW, bandHalfT, bandGap } = HEADSET;
  let lo = 0, hi = shape.hx + 0.1;
  for (let i = 0;i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (shape.sd(mid, cupY, 0) < 0)
      lo = mid;
    else
      hi = mid;
  }
  const sideX = lo - 0.008;
  const rx = sideX + cup / 2;
  const cy = cupY - 0.03;
  const top = -(shape.hy + bandGap + bandHalfT);
  const ry = cy - top;
  const path = [];
  const STEPS = 48;
  for (let i = 0;i <= STEPS; i++) {
    const t = Math.PI - i / STEPS * Math.PI;
    const c = Math.cos(t), s = Math.sin(t);
    path.push([rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / 3), cy - ry * Math.pow(s, 2 / 3)]);
  }
  return {
    meshes: [
      [buildLathe(CUSHION_PROFILE, [-sideX, cupY, 0], [-1, 0, 0]), PART.rubber],
      [buildLathe(CUSHION_PROFILE, [sideX, cupY, 0], [1, 0, 0]), PART.rubber],
      [buildLathe(CUP_PROFILE, [-sideX, cupY, 0], [-1, 0, 0]), PART.cup],
      [buildLathe(CUP_PROFILE, [sideX, cupY, 0], [1, 0, 0]), PART.cup],
      [buildBand(path, bandHalfW, bandHalfT), PART.rubber],
      [buildBoom(sideX + cup), PART.boom]
    ],
    sideX,
    top: top - bandHalfT,
    outer: sideX + cup
  };
}
var PART = { shell: 0, cup: 1, rubber: 2, boom: 3, front: 4, back: 5 };
var STRIDE = 7;
function buildScene(shape) {
  const zf = shape.depth / 2;
  const hs = buildHeadset(shape);
  const parts = [
    [buildBody(shape), PART.shell],
    [buildPlate(shape, INSET.plate, zf, 1), PART.front],
    [buildPlate(shape, INSET.plate, -zf, -1), PART.back],
    ...hs.meshes
  ];
  let count = 0, tris = 0;
  for (const [m] of parts) {
    count += m.pos.length / 3;
    tris += m.tris.length;
  }
  if (count > 65535)
    throw new Error("@chatwoot/captain-avatar: the scene has too many vertices for 16-bit indices");
  const vertices = new Float32Array(count * STRIDE);
  const indices = new Uint16Array(tris);
  let v = 0, t = 0;
  for (const [m, part] of parts) {
    const base = v;
    for (let i = 0;i < m.pos.length / 3; i++, v++) {
      vertices.set([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2], part], v * STRIDE);
    }
    for (const i of m.tris)
      indices[t++] = base + i;
  }
  return { vertices, indices, headset: { sideX: hs.sideX, top: hs.top, outer: hs.outer } };
}

// src/core/screen.ts
var FADE = 0.3;
var GLITCH = 0.13;
var SWITCH_ON = 0.55;
var STILL_FACE = { lookX: 0, lookY: 0, blink: 0, time: 0.4, side: 1, seed: 0, read: 0, sinceKey: 10 };
var smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

class LedScreen {
  grid;
  bytes;
  prev;
  row;
  prevFace = { ...STILL_FACE };
  constructor(cols, rows) {
    this.grid = makeGrid(cols, rows);
    this.prev = makeGrid(this.grid.cols, this.grid.rows);
    this.row = new Float32Array(this.grid.cols);
    this.bytes = new Uint8Array(this.grid.cols * this.grid.rows);
  }
  compose(sim, state) {
    const grid = this.grid;
    const g = grid.v;
    const { cols, rows } = grid;
    g.fill(0);
    if (!sim) {
      state.face(grid, STILL_FACE);
      return this.pack();
    }
    sim.shown.face(grid, sim.face);
    if (sim.switched < FADE) {
      const p = this.prev;
      p.v.fill(0);
      const pf = this.prevFace;
      pf.lookX = sim.face.lookX;
      pf.lookY = sim.face.lookY;
      pf.blink = sim.face.blink;
      pf.side = sim.face.side;
      pf.seed = sim.face.seed;
      pf.time = sim.face.time + 10;
      pf.read = sim.face.read;
      pf.sinceKey = sim.face.sinceKey;
      sim.previous.face(p, pf);
      const k = sim.switched / FADE;
      for (let i = 0;i < g.length; i++)
        g[i] = g[i] * k + p.v[i] * (1 - k);
      if (sim.switched < GLITCH) {
        const seed = Math.floor(sim.time * 30);
        const row = this.row;
        for (let r = 0;r < rows; r++) {
          const shift = Math.floor((Math.sin(seed * 12.9 + r * 78.2) * 0.5 + 0.5) * 3) - 1;
          if (!shift)
            continue;
          for (let c = 0;c < cols; c++)
            row[c] = g[r * cols + c];
          for (let c = 0;c < cols; c++)
            g[r * cols + c] = row[(c - shift + cols) % cols];
        }
        for (let i = 0;i < g.length; i++)
          if (Math.sin(i * 91.7 + seed * 3.1) > 0.93)
            g[i] = Math.max(g[i], 0.3);
      }
    }
    if (sim.age < SWITCH_ON) {
      const open = smooth(0.08, 0.5, sim.age) * (rows / 2 + 0.5);
      for (let r = 0;r < rows; r++) {
        const d = Math.abs(r - (rows - 1) / 2);
        for (let c = 0;c < cols; c++) {
          const i = r * cols + c;
          if (d > open)
            g[i] = 0;
          else if (d > open - 1.2)
            g[i] = Math.max(g[i], 0.85 * (1 - sim.age / SWITCH_ON));
        }
      }
    }
    return this.pack();
  }
  pack() {
    const g = this.grid.v, b = this.bytes;
    for (let i = 0;i < g.length; i++)
      b[i] = g[i] <= 0 ? 0 : g[i] >= 1 ? 255 : g[i] * 255 + 0.5 | 0;
    return b;
  }
}

// src/core/gl/shaders.ts
var f = (n) => Number.isInteger(n) ? n.toFixed(1) : String(n);
var COMMON = `const vec3 KEY=normalize(vec3(-.5,-.78,.62));const vec3 FILL=normalize(vec3(.85,.15,.5));const vec3 BACK=normalize(vec3(.55,-.55,-.62));const vec3 HALF=normalize(KEY+vec3(0.,0.,1.));`;
var headVertex = `#version 300 es
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in float aPart;uniform mat3 uR;uniform vec2 uCanvas;uniform vec2 uBase;uniform vec2 uScale;uniform float uHy;uniform vec4 uHeadset;uniform vec3 uSwing;out vec3 vLocal;out vec3 vNrm;flat out int vPart;void main(){int part=int(aPart+.5);vec3 p=aPos;vec3 n=aNrm;if(part==3){float dy=p.y-uSwing.z;p=vec3(p.x,uSwing.z+dy*uSwing.x-p.z*uSwing.y,dy*uSwing.y+p.z*uSwing.x);n=vec3(n.x,n.y*uSwing.x-n.z*uSwing.y,n.y*uSwing.y+n.z*uSwing.x);}if(part>=1&&part<=3){float k=uHeadset.x;p=vec3(p.x*k*(1.+uHeadset.y),uHeadset.w+(p.y-uHeadset.w)*k-uHeadset.z,p.z*k);}vLocal=p;vPart=part;vec3 r=p*uR;vNrm=n*uR;vec2 px=vec2(uBase.x+r.x*uScale.x,uBase.y+(r.y-uHy)*uScale.y);gl_Position=vec4(px.x/uCanvas.x*2.-1.,1.-px.y/uCanvas.y*2.,-r.z*.4,1.);}`;
function headFragment(s) {
  return `#version 300 es
precision highp float;precision highp int;${COMMON} const float R_OUT=${f(s.r)};const float INSET_PLATE=${f(INSET.plate)};const float INSET_HOLE=${f(INSET.hole)};const float INSET_GLASS=${f(INSET.glass)};const float GASKET=${f(HEAD.gasket)};const float RECESS=${f(HEAD.recess)};const float PLATE_HX=${f(s.plateHx)};const float PLATE_HY=${f(s.plateHy)};const int POLY=${s.polyCount};uniform mat3 uR;uniform vec3 uAlbedo[3];uniform vec3 uLedColor;uniform sampler2D uLed;uniform vec4 uGrid;uniform vec2 uScreenHalf;uniform vec3 uView;uniform float uStreak;uniform vec2 uPoly[${s.polyCount}];uniform vec3 uBackScrews[4];in vec3 vLocal;in vec3 vNrm;flat in int vPart;out vec4 outColor;float environment(vec3 r){float up=-r.y;float horizon=.05+.12*smoothstep(-.25,.3,up);float softbox=1.1*smoothstep(.42,.78,up)*smoothstep(-.9,-.2,r.z-.6*abs(r.x));float win=2.6*smoothstep(.86,.97,dot(r,KEY));float strip=.5*smoothstep(.6,.85,-r.x)*smoothstep(-.35,.05,up)*(1.-smoothstep(.2,.5,up));return horizon+softbox+win+strip;}vec3 radiance(vec3 alb,vec4 m,float rimK,vec3 n){float key=max(0.,(dot(n,KEY)+.12)/1.12);float fill=max(0.,dot(n,FILL));float sky=.5-.5*n.y;float ndv=max(0.,n.z);float fres=m.x+(1.-m.x)*pow(1.-ndv,5.);vec3 r=vec3(2.*ndv*n.x,2.*ndv*n.y,2.*ndv*n.z-1.);float env=environment(r)*fres;float spec=m.z*pow(max(0.,dot(n,HALF)),m.w);float back=max(0.,dot(n,BACK));float rim=rimK*back*back*pow(1.-ndv,1.6);float diffuse=.05+.1*sky+1.25*key+.16*fill;vec3 tint=1.-m.y+m.y*alb*2.2;return alb*diffuse*(1.-fres*.6)+(env+spec)*tint+rim*vec3(.62,.78,1.)*(.35+alb);}vec3 display(vec3 x){vec3 t=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(t,0.,1.),vec3(1./2.2));}vec3 shade(int m,vec3 n){if(m==0)return display(radiance(uAlbedo[0],vec4(.05,.15,.55,70.),.9,n));if(m==1)return display(radiance(uAlbedo[1],vec4(.2,.65,.8,45.),.7,n));return display(radiance(uAlbedo[2],vec4(.04,0.,.25,18.),.5,n));}float tilt(vec3 n,float gloss,float power){n=normalize(n);float diff=(dot(n,KEY)-KEY.z)*.95;float spec=gloss*pow(max(0.,dot(n,HALF)),power);return diff+spec-gloss*pow(HALF.z,power);}vec3 outline(vec2 p,float inset){float d=1e9;vec2 g=vec2(0.);bool inside=false;for(int i=0;i<POLY;i++){vec2 a=uPoly[i];vec2 b=uPoly[i+1==POLY?0:i+1];vec2 e=b-a,w=p-a;vec2 q=a+e*clamp(dot(w,e)/dot(e,e),0.,1.);float dist=length(p-q);if(dist<d){d=dist;g=(p-q)/max(dist,1e-6);}if((a.y>p.y)!=(b.y>p.y)&&p.x<e.x*(p.y-a.y)/e.y+a.x)inside=!inside;}return inside?vec3(-d-(R_OUT-inset),-g):vec3(d-(R_OUT-inset),g);}vec3 relief(vec3 c,float v){return v>0.?mix(c,vec3(1.),min(v,1.)):mix(c,vec3(0.),min(-v,1.));}float grain(){if(uGrid.w>.5)return 0.;return(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)-.5)*.05;}bool inRect(vec2 f,float lo,float hi){return f.x>=lo&&f.y>=lo&&f.x<=hi&&f.y<=hi;}vec3 screen(vec2 q){vec2 sh=uScreenHalf;vec2 img=(q+sh)/(2.*sh);float rad=length((img-vec2(.5,.45))*2.*sh)/(max(sh.x,sh.y)*2.*.65);vec3 col=mix(vec3(1.,1.,1.),vec3(.93,.95,.985),clamp(rad,0.,1.));vec2 size=uGrid.xy;vec2 c=q/uGrid.z+size*.5;vec2 ci=floor(c);vec2 fc=c-ci;bool low=uGrid.w>.5;float v=0.;if(ci.x>=0.&&ci.y>=0.&&ci.x<size.x&&ci.y<size.y)v=texelFetch(uLed,ivec2(ci)+2,0).r;if(!low&&inRect(fc,.1,.9)){col=mix(col,vec3(.9,.93,.98),.22);}vec3 core=uLedColor;if(low||inRect(fc,.04,.96))col=mix(col,uLedColor,min(1.,v*.4));if(low||inRect(fc,.1,.9))col=mix(col,core,min(1.,v));vec2 tsize=size+4.;vec2 t=(c+2.)/tsize;vec2 o=1./tsize;float b1=texture(uLed,t).r;float b2=.25*(texture(uLed,t+vec2(o.x,o.y)).r+texture(uLed,t+vec2(-o.x,o.y)).r+texture(uLed,t+vec2(o.x,-o.y)).r+texture(uLed,t+vec2(-o.x,-o.y)).r);col=mix(col,uLedColor,clamp(.18*b1+.15*b2,0.,.4));float dist=length((img-.5)*2.*sh);float r0=min(sh.x,sh.y)*.6,r1=length(sh*2.)*.55;col=mix(col,vec3(0.),.1*clamp((dist-r0)/(r1-r0),0.,1.));float sheen=0.;col=mix(col,vec3(.745,.824,1.),sheen);vec2 sp=(img-vec2(.3,.2))*2.*sh;sp.y/=.45;col=mix(col,vec3(1.),.07*clamp(1.-length(sp)/(.7*sh.x),0.,1.));return col;}vec3 plateFront(vec2 uv,vec3 base){const float LIP=.018;vec3 hole=outline(uv,INSET_HOLE);if(hole.x>=0.){if(hole.x<LIP){float s=1.-hole.x/LIP;float th=s*s*1.25;return relief(base,tilt(vec3(-hole.yz*sin(th),cos(th)),.55,36.));}return base;}vec3 glass=outline(uv,INSET_GLASS);if(glass.x>=0.){float th=(glass.x/GASKET-.45)*2.2;return relief(vec3(.82,.86,.93),tilt(vec3(glass.yz*sin(th),cos(th)),.22,14.)*.7);}vec2 q=uv-uView.xy*(RECESS/max(uView.z,.05));vec3 col=screen(q);vec2 a=vec2(-.55+uStreak,-.35),d=vec2(.7,.7);float t=dot(uv-a,d)/dot(d,d);float streak=.075*(1.-smoothstep(0.,.07,abs(t-.43)))+.04*(1.-smoothstep(0.,.035,abs(t-.61)));col=mix(col,vec3(.86,.91,1.),streak);float blocked=smoothstep(-.012,.012,outline(uv-KEY.xy*.05,INSET_GLASS).x);return relief(col,-(.18*blocked+.15*exp(glass.x/.014)));}float screw(vec2 uv,vec3 s){const float RS=.013;vec2 dx=uv-s.xy;float d=length(dx);if(d>RS+.006)return-9.;if(d>RS)return-.5*(1.-(d-RS)/.006);float nz=sqrt(max(0.,1.-(d/RS)*(d/RS)))+.6;float val=tilt(vec3(dx/RS,nz),.9,30.)*1.3+.08;float across=abs(dx.x*-sin(s.z)+dx.y*cos(s.z));if(across<.0026&&d<RS*.8)val=-.65;return val;}vec3 plateBack(vec2 uv,vec3 base){for(int i=0;i<4;i++){float s=screw(uv,uBackScrews[i]);if(s>-1.)return relief(base,s);}vec3 panel=outline(uv,INSET_PLATE+.04);if(abs(panel.x)<.006){float th=(panel.x/.006)*1.1;return relief(base,tilt(vec3(-panel.yz*sin(th),cos(th)),.55,36.)*.9-.18);}for(int i=0;i<5;i++){float vy=-.12+float(i)*.055;vec2 w=vec2(max(0.,abs(uv.x)-.196),uv.y-vy);float d=length(w)-.014;if(d<0.)return relief(base,-.72-.15*smoothstep(-.014,0.,-(uv.y-vy)));if(d<.01){vec2 g=normalize(vec2(sign(uv.x)*w.x,w.y)+1e-6);float th=pow(1.-d/.01,2.)*1.2;return relief(base,tilt(vec3(-g*sin(th),cos(th)),.55,36.));}}return base;}void main(){int part=vPart;vec3 col;if(part==4||part==5){float side=part==4?1.:-1.;vec2 uv=vLocal.xy;vec3 nl=normalize(vec3(uv.x/PLATE_HX*.12,uv.y/PLATE_HY*.17,side));vec3 base=shade(0,nl*uR)+grain();col=part==4?plateFront(uv,base):plateBack(vec2(-uv.x,uv.y),base);}else{vec3 n=normalize(vNrm);col=shade(part==0?0:part==1?1:2,n);if(part==0)col+=grain();}outColor=vec4(col,1.);}`;
}
var spriteVertex = `#version 300 es
layout(location=0)in vec2 aCorner;uniform vec2 uCanvas;uniform vec2 uCenter;uniform vec2 uRadius;uniform float uDepth;out vec2 vP;void main(){vP=aCorner;vec2 px=uCenter+aCorner*uRadius;gl_Position=vec4(px.x/uCanvas.x*2.-1.,1.-px.y/uCanvas.y*2.,uDepth,1.);}`;
var spriteFragment = `#version 300 es
precision highp float;uniform int uKind;uniform float uAlpha;uniform vec3 uMicColor;uniform float uMicLevel;uniform vec3 uMicHot;uniform vec3 uMicLit;uniform vec3 uMicShoulder;uniform vec3 uMicEdge;in vec2 vP;out vec4 outColor;const float GLOW=4.2;void main(){float d=length(vP);if(uKind==0){float a=d<.55?mix(1.,.45,d/.55):mix(.45,0.,clamp((d-.55)/.45,0.,1.));outColor=vec4(0.,0.,0.,a*uAlpha);return;}vec2 p=vP*GLOW;float r=length(p);float g=0.;if(uMicLevel>.01){float t=clamp((r-.6)/(GLOW-.6),0.,1.);g=(t<.35?mix(.5,.14,t/.35):mix(.14,0.,(t-.35)/.65))*uMicLevel;}vec4 glow=vec4(uMicColor*g,g);float s=clamp(length(p-vec2(-.18,-.22))/1.,0.,1.);vec3 c=s<.38?mix(uMicHot,uMicLit,s/.38):s<.78?mix(uMicLit,uMicShoulder,(s-.38)/.4):mix(uMicShoulder,uMicEdge,(s-.78)/.22);c=mix(c,vec3(.11,.125,.165),.28*smoothstep(.88,1.,r));c=mix(c,vec3(1.),.95*clamp(1.-length(p-vec2(-.38,-.42))/.38,0.,1.));float aa=fwidth(r);float inside=1.-smoothstep(1.-aa,1.+aa,r);outColor=mix(glow,vec4(c,1.),inside);}`;

// src/core/gl/renderer.ts
var CONTEXT_ATTRIBUTES = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: true,
  depth: true,
  stencil: false,
  powerPreference: "low-power",
  failIfMajorPerformanceCaveat: true
};
var SCREEN_OVER = 0.035;
var FADE2 = 0.3;
var SHADOW_DROP = 0.11;
var SHADOW_FLAT = 0.16;
var MIC_BIAS = 0.004;
var WHITE = [255, 255, 255];
var FROST = [168, 174, 186];
var GLASS = [150, 158, 172];
var RIM_DARK = [70, 76, 88];
var RIM_TINT = [90, 96, 108];
var sceneData = null;
var scene = () => sceneData ??= buildScene(getShape());
var headsetLayout = () => scene().headset;
function mix255(out, a, b, t) {
  for (let i = 0;i < 3; i++)
    out[i] = (a[i] + (b[i] - a[i]) * t) / 255;
}
function mixInto(out, a, b, t) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}
var HEAD_UNIFORMS = ["uR", "uCanvas", "uBase", "uScale", "uHy", "uHeadset", "uSwing", "uAlbedo", "uLedColor", "uLed", "uGrid", "uScreenHalf", "uView", "uStreak", "uPoly", "uBackScrews"];
var SPRITE_UNIFORMS = ["uCanvas", "uCenter", "uRadius", "uDepth", "uKind", "uAlpha", "uMicColor", "uMicLevel", "uMicHot", "uMicLit", "uMicShoulder", "uMicEdge"];

class GLRenderer {
  gl;
  shape = getShape();
  parallel;
  programs = null;
  linked = false;
  hu = {};
  su = {};
  headVao = null;
  spriteVao = null;
  buffers = [];
  ledTex = null;
  count = 0;
  led;
  padded;
  padW;
  padH;
  R = new Float32Array(9);
  albedo = new Float32Array(9);
  ledColor = new Float32Array(3);
  micColor = new Float32Array(3);
  micHot = new Float32Array(3);
  micLit = new Float32Array(3);
  micShoulder = new Float32Array(3);
  micEdge = new Float32Array(3);
  rgbA = [0, 0, 0];
  rgbB = [0, 0, 0];
  rgbC = [0, 0, 0];
  rgbD = [0, 0, 0];
  constructor(gl) {
    this.gl = gl;
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    const s = this.shape;
    const gw = 2 * (s.hx - INSET.glass), gh = 2 * (s.hy - INSET.glass);
    this.led = new LedScreen(Math.ceil(gw / s.pitch), Math.ceil(gh / s.pitch));
    this.padW = this.led.grid.cols + 4;
    this.padH = this.led.grid.rows + 4;
    this.padded = new Uint8Array(this.padW * this.padH);
    this.build();
  }
  build() {
    const gl = this.gl;
    const s = this.shape;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const fragment = headFragment({ r: s.r, polyCount: s.centres.length, plateHx: s.hx - INSET.plate, plateHy: s.hy - INSET.plate });
    const shaders = [
      compile(gl.VERTEX_SHADER, headVertex),
      compile(gl.FRAGMENT_SHADER, fragment),
      compile(gl.VERTEX_SHADER, spriteVertex),
      compile(gl.FRAGMENT_SHADER, spriteFragment)
    ];
    const link = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      return p;
    };
    this.programs = { head: link(shaders[0], shaders[1]), sprite: link(shaders[2], shaders[3]), shaders };
    this.linked = false;
    const sc = scene();
    this.count = sc.indices.length;
    this.headVao = gl.createVertexArray();
    gl.bindVertexArray(this.headVao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, sc.vertices, gl.STATIC_DRAW);
    const stride = STRIDE * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 24);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sc.indices, gl.STATIC_DRAW);
    this.spriteVao = gl.createVertexArray();
    gl.bindVertexArray(this.spriteVao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.buffers = [vbo, ibo, quad];
    this.ledTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.ledTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, this.padW, this.padH, 0, gl.RED, gl.UNSIGNED_BYTE, this.padded);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  ready() {
    if (this.linked)
      return true;
    const gl = this.gl, p = this.programs;
    if (!p)
      return false;
    if (this.parallel && !(gl.getProgramParameter(p.head, this.parallel.COMPLETION_STATUS_KHR) && gl.getProgramParameter(p.sprite, this.parallel.COMPLETION_STATUS_KHR))) {
      return false;
    }
    for (const prog of [p.head, p.sprite]) {
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) {
        const logs = p.shaders.map((sh) => gl.getShaderInfoLog(sh)).filter(Boolean).join(`
`);
        throw new Error(`@chatwoot/captain-avatar: shaders failed to link
${gl.getProgramInfoLog(prog)}
${logs}`);
      }
    }
    for (const sh of p.shaders)
      gl.deleteShader(sh);
    for (const name of HEAD_UNIFORMS)
      this.hu[name] = gl.getUniformLocation(p.head, name);
    for (const name of SPRITE_UNIFORMS)
      this.su[name] = gl.getUniformLocation(p.sprite, name);
    const s = this.shape;
    gl.useProgram(p.head);
    gl.uniform1i(this.hu.uLed, 0);
    gl.uniform2fv(this.hu.uPoly, new Float32Array(s.centres.flat()));
    gl.uniform3fv(this.hu.uBackScrews, new Float32Array(s.backScrews.flat()));
    const g = this.led.grid;
    const gw = s.hx - INSET.glass, gh = s.hy - INSET.glass;
    gl.uniform2f(this.hu.uScreenHalf, Math.max(gw, g.cols / 2 * s.pitch) + SCREEN_OVER, Math.max(gh, g.rows / 2 * s.pitch) + SCREEN_OVER);
    gl.uniform1f(this.hu.uHy, s.hy);
    this.linked = true;
    return true;
  }
  draw(frame, dpr, pose, sim, state, palette, opts) {
    const gl = this.gl;
    if (!this.ready())
      return;
    const p = this.programs;
    const s = this.shape;
    const { drawingBufferWidth: W, drawingBufferHeight: H } = gl;
    const U = frame.unit * dpr;
    const cx = frame.cx * dpr + pose.x * U;
    const rest = frame.cy * dpr;
    const cy = rest - pose.lift * U;
    const by = cy + s.hy * U;
    const R = rotationInto(this.R, pose.yaw, pose.pitch, pose.roll);
    const shown = sim ? sim.shown : state;
    const light = shown.light;
    const fading = sim !== null && sim.switched < FADE2;
    const k = fading ? sim.switched / FADE2 : 1;
    const ledNow = light.screen ?? palette.led;
    const ledWas = fading ? sim.previous.light.screen ?? palette.led : ledNow;
    mix255(this.ledColor, ledWas, ledNow, k);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(p.sprite);
    gl.bindVertexArray(this.spriteVao);
    gl.uniform2f(this.su.uCanvas, W, H);
    if (opts.floorShadow) {
      const up = Math.max(0, pose.lift);
      const rx = U * s.hx * (1 - up * 0.9) * pose.sx;
      const alpha = 0.55 * Math.max(0, 1 - up * 1.6);
      if (rx > 0 && alpha > 0) {
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.uniform1i(this.su.uKind, 0);
        gl.uniform2f(this.su.uCenter, frame.cx * dpr + pose.x * U, rest + (s.hy + SHADOW_DROP) * U);
        gl.uniform2f(this.su.uRadius, rx, rx * SHADOW_FLAT);
        gl.uniform1f(this.su.uDepth, 0.99);
        gl.uniform1f(this.su.uAlpha, alpha);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    const hs = scene().headset;
    gl.useProgram(p.head);
    gl.bindVertexArray(this.headVao);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.uniformMatrix3fv(this.hu.uR, false, R);
    gl.uniform2f(this.hu.uCanvas, W, H);
    gl.uniform2f(this.hu.uBase, cx, by);
    gl.uniform2f(this.hu.uScale, U * pose.sx, U * pose.sy);
    const pivot = HEADSET.cupY - 0.25;
    gl.uniform4f(this.hu.uHeadset, pose.headsetScale, pose.headsetSpread, pose.headsetDrop, pivot);
    const swingC = Math.cos(pose.boomSwing), swingS = Math.sin(pose.boomSwing);
    gl.uniform3f(this.hu.uSwing, swingC, swingS, HEADSET.cupY);
    this.albedo.set(palette.shell, 0);
    this.albedo.set(palette.trim, 3);
    this.albedo.set(palette.rubber, 6);
    gl.uniform3fv(this.hu.uAlbedo, this.albedo);
    gl.uniform3fv(this.hu.uLedColor, this.ledColor);
    const g = this.led.grid;
    gl.uniform4f(this.hu.uGrid, g.cols, g.rows, s.pitch, opts.low ? 1 : 0);
    gl.uniform3f(this.hu.uView, R[6], R[7], R[8]);
    gl.uniform1f(this.hu.uStreak, -0.05 - pose.yaw * 0.9 + pose.pitch * 0.5);
    this.uploadLeds(sim, state);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    if (pose.headsetScale > 0.001)
      this.drawMic(U, cx, by, pose, sim, light, k, W, H);
    gl.bindVertexArray(null);
  }
  uploadLeds(sim, state) {
    const gl = this.gl;
    const src = this.led.compose(sim, state);
    const cols = this.led.grid.cols, rows = this.led.grid.rows;
    const dst = this.padded, pw = this.padW;
    for (let r = 0;r < rows; r++) {
      const o = (r + 2) * pw + 2, i = r * cols;
      for (let c = 0;c < cols; c++)
        dst[o + c] = src[i + c];
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.ledTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, pw, this.padH, gl.RED, gl.UNSIGNED_BYTE, dst);
  }
  drawMic(U, cx, by, pose, sim, light, k, W, H) {
    const gl = this.gl;
    const s = this.shape;
    const R = this.R;
    const t = HEADSET.boomTip, cupY = HEADSET.cupY;
    const c = Math.cos(pose.boomSwing), sn = Math.sin(pose.boomSwing);
    const dy = t[1] - cupY;
    let x = t[0], y = cupY + dy * c - t[2] * sn, z = dy * sn + t[2] * c;
    const hk = pose.headsetScale, pivot = cupY - 0.25;
    x = x * hk * (1 + pose.headsetSpread);
    y = pivot + (y - pivot) * hk - pose.headsetDrop;
    z = z * hk;
    const rx = R[0] * x + R[1] * y + R[2] * z;
    const ry = R[3] * x + R[4] * y + R[5] * z;
    const rz = R[6] * x + R[7] * y + R[8] * z;
    const px = cx + rx * U * pose.sx;
    const py = by + (ry - s.hy) * U * pose.sy;
    const r = HEADSET.mic * U * pose.sx * hk;
    let level = light.pulse(sim ? sim.face.time : 0.3, sim ? sim.face.sinceKey : 10);
    let colour = light.mic;
    if (sim && k < 1) {
      const was = sim.previous.light;
      colour = mixInto(this.rgbA, was.mic, light.mic, k);
      level = was.pulse(sim.face.time + 10, sim.face.sinceKey) * (1 - k) + level * k;
    }
    level *= pose.micPower;
    mix255(this.micColor, colour, colour, 0);
    const lit = mixInto(this.rgbB, FROST, mixInto(this.rgbC, colour, WHITE, 0.35), level);
    mix255(this.micLit, lit, lit, 0);
    mix255(this.micHot, lit, WHITE, 0.6 + level * 0.3);
    mix255(this.micShoulder, lit, mixInto(this.rgbC, GLASS, colour, 0.5), 0.48);
    mix255(this.micEdge, RIM_DARK, mixInto(this.rgbD, colour, RIM_TINT, 0.5), level * 0.55);
    gl.useProgram(this.programs.sprite);
    gl.bindVertexArray(this.spriteVao);
    gl.enable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    const su = this.su;
    gl.uniform2f(su.uCanvas, W, H);
    gl.uniform1i(su.uKind, 1);
    gl.uniform2f(su.uCenter, px, py);
    gl.uniform2f(su.uRadius, r * 4.2, r * 4.2);
    gl.uniform1f(su.uDepth, -rz * 0.4 - MIC_BIAS);
    gl.uniform3fv(su.uMicColor, this.micColor);
    gl.uniform1f(su.uMicLevel, level);
    gl.uniform3fv(su.uMicHot, this.micHot);
    gl.uniform3fv(su.uMicLit, this.micLit);
    gl.uniform3fv(su.uMicShoulder, this.micShoulder);
    gl.uniform3fv(su.uMicEdge, this.micEdge);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  dispose() {
    const gl = this.gl;
    if (gl.isContextLost())
      return;
    const p = this.programs;
    if (p) {
      gl.deleteProgram(p.head);
      gl.deleteProgram(p.sprite);
    }
    for (const b of this.buffers)
      gl.deleteBuffer(b);
    gl.deleteVertexArray(this.headVao);
    gl.deleteVertexArray(this.spriteVao);
    gl.deleteTexture(this.ledTex);
    this.programs = null;
    this.linked = false;
  }
  forget() {
    this.programs = null;
    this.linked = false;
    this.buffers = [];
  }
}

// src/core/layout.ts
var TRAVEL = { hop: 0.3, overshoot: 0.13, shadow: 0.22, side: 0.16 };
var BOX_INSET = 0.05;
function frameFor(shape, headset, box) {
  const top = -headset.top - shape.hy;
  const tall = 2 * shape.hy + top;
  const wide = 2 * headset.outer;
  const inner = box * (1 - 2 * BOX_INSET);
  const unit = Math.min(inner / tall, inner / wide);
  const above = (box - tall * unit) / 2;
  const centreY = above + (shape.hy + top) * unit;
  const reachUp = (TRAVEL.hop + TRAVEL.overshoot) * unit;
  const reachDown = centreY + (shape.hy + TRAVEL.shadow) * unit;
  const reachSide = box / 2 + (headset.outer + TRAVEL.side) * unit;
  const padTop = Math.ceil(Math.max(0, reachUp - above) + 1);
  const padBottom = Math.ceil(Math.max(0, reachDown - box) + 1);
  const padSide = Math.ceil(Math.max(0, reachSide - box) + 1);
  return { box, padTop, padBottom, padSide, unit, cx: padSide + box / 2, cy: padTop + centreY };
}

// src/core/sim.ts
class Spring {
  x = 0;
  v = 0;
  step(target, dt, freq, damping) {
    const w = freq * Math.PI * 2;
    this.v += (w * w * (target - this.x) - 2 * damping * w * this.v) * dt;
    this.x += this.v * dt;
  }
}
function rng(seed) {
  let a = Math.floor(seed * 4294967295) >>> 0 || 1;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var easeInOut = (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
var CROUCH = 0.11;
var REACT_SECONDS = 1.6;
var KEYS_PER_LINE = 8;
var KEY_PAUSE = 2;
var ENTRANCE = {
  headGrow: 0.3,
  headsetAppear: 0.3,
  headsetGrow: 0.2,
  fallStart: 0.5,
  fall: 0.28,
  height: 0.3,
  spread: 0.14,
  squash: 2.4,
  nod: -0.9,
  boomUp: 1.05,
  boomDelay: 0.1,
  boomOvershoot: -0.12,
  micOn: 1.05,
  micFlicker: 0.22,
  screenOn: 1.25,
  react: 1.1
};
var SCREEN_OFF = -100;
var backOut = (p) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
var BASE_POSE = { yaw: 0, pitch: 0, roll: 0, x: 0, lift: 0, sx: 1, sy: 1, headsetDrop: 0, headsetSpread: 0, headsetScale: 1, micPower: 1, boomSwing: 0 };

class CaptainSim {
  state;
  shown;
  previous;
  reaction = null;
  onEnterEnd = null;
  switched = 10;
  age = 0;
  time = 0;
  since = 0;
  pose = { ...BASE_POSE };
  face;
  pointer = null;
  view = { yaw: 0, pitch: 0 };
  dragging = false;
  strokes = 0;
  lastStroke = -100;
  readPos = new Spring;
  viewYaw = new Spring;
  viewPitch = new Spring;
  yaw = new Spring;
  pitch = new Spring;
  roll = new Spring;
  sway = new Spring;
  squash = new Spring;
  spread = new Spring;
  swing = new Spring;
  jump = null;
  random;
  glance = { yaw: 0, pitch: 0, x: 0, y: 0 };
  nextGlance = 0.6;
  nextBlink = 1.5;
  blinkAge = -1;
  reactUntil = -1;
  entering = -1;
  timers = new Map;
  target = { yaw: 0, pitch: 0, roll: 0, sway: 0, bob: 0, lookX: 0, lookY: 0, freq: 1.3, damping: 0.62, shake: 0 };
  ctx;
  constructor(seed, state) {
    this.random = rng(seed);
    this.state = this.shown = this.previous = state;
    this.face = { lookX: 0, lookY: 0, blink: 0, time: 0, side: 1, seed, read: 0, sinceKey: 10 };
    this.nextBlink = 1 + this.random() * 3;
    const sim = this;
    this.ctx = {
      t: 0,
      since: 0,
      rand: this.random,
      glance: this.glance,
      face: this.face,
      target: this.target,
      hop: (h, spin) => this.hop(h, spin),
      kickPitch: (v) => {
        this.pitch.v += v;
      },
      every(key, first, next) {
        const at = sim.timers.get(key);
        if (at === undefined) {
          sim.timers.set(key, sim.time + first());
          return false;
        }
        if (sim.time < at)
          return false;
        sim.timers.set(key, sim.time + next());
        return true;
      }
    };
  }
  setState(s) {
    if (s === this.state)
      return;
    this.state = s;
    this.since = 0;
    this.nextGlance = 0;
    this.timers.clear();
  }
  get calm() {
    return this.entering < 0 && !this.jump && this.switched > 1 && this.time >= this.reactUntil && !this.dragging && this.settled;
  }
  get viewing() {
    return Math.abs(this.view.yaw) > 0.001 || Math.abs(this.view.pitch) > 0.001;
  }
  get settled() {
    return Math.abs(this.viewYaw.x - this.view.yaw) < 0.002 && Math.abs(this.viewPitch.x - this.view.pitch) < 0.002 && Math.abs(this.viewYaw.v) < 0.01 && Math.abs(this.viewPitch.v) < 0.01;
  }
  resetView() {
    const turns = Math.round(this.view.yaw / (Math.PI * 2)) * Math.PI * 2;
    this.viewYaw.x -= turns;
    this.view.yaw = 0;
    this.view.pitch = 0;
  }
  keyStroke() {
    this.strokes++;
    this.lastStroke = this.time;
    this.pitch.v -= 0.3;
  }
  enter() {
    this.entering = 0;
    this.jump = null;
    this.squash.x = this.squash.v = 0;
    this.spread.x = this.spread.v = 0;
    this.swing.x = ENTRANCE.boomUp;
    this.swing.v = 0;
    this.age = SCREEN_OFF;
  }
  poke() {
    this.hop(0.24, this.random() < 0.5 ? 1 : -1);
    this.reactUntil = this.time + REACT_SECONDS;
  }
  hop(height, spin) {
    if (this.jump)
      return;
    this.jump = { age: 0, height, spin, lean: (this.random() - 0.5) * 0.3, air: 0.42 + height * 0.45, landed: false };
  }
  update(dt) {
    if (!(dt > 0))
      return;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0;i < steps; i++)
      this.step(dt / steps);
  }
  step(dt) {
    this.time += dt;
    this.since += dt;
    this.age += dt;
    this.switched += dt;
    const t = this.time;
    const rand = this.random;
    const shown = t < this.reactUntil && this.reaction ? this.reaction : this.state;
    if (shown !== this.shown) {
      this.previous = this.shown;
      this.shown = shown;
      this.switched = 0;
    }
    if (t > this.nextGlance) {
      const g = this.glance;
      g.yaw = (rand() - 0.5) * 0.75;
      g.pitch = (rand() - 0.5) * 0.24;
      g.x = clamp(Math.round(g.yaw * 5), -2, 2);
      g.y = rand() < 0.3 ? -1 : rand() < 0.2 ? 1 : 0;
      this.nextGlance = t + 1.4 + rand() * 2.6;
    }
    const tg = this.target;
    tg.yaw = tg.pitch = tg.roll = tg.sway = tg.lookX = tg.lookY = tg.shake = 0;
    tg.bob = Math.sin(t * 1.9) * 0.008;
    tg.freq = 1.3;
    tg.damping = 0.62;
    this.ctx.t = t;
    this.ctx.since = this.since;
    this.state.motion?.(this.ctx);
    const p = this.pointer;
    if (p && this.state.followsPointer) {
      tg.yaw = clamp(p.x / 260, -1, 1) * 0.55;
      tg.pitch = -clamp(p.y / 260, -1, 1) * 0.32;
      tg.roll = -tg.yaw * 0.12 + (this.state.pointerRoll ?? 0);
      tg.lookX = clamp(p.x / 120, -2.4, 2.4);
      tg.lookY = clamp(p.y / 160, -1.4, 1.4);
    }
    this.yaw.step(tg.yaw, dt, tg.freq, tg.damping);
    this.pitch.step(tg.pitch, dt, tg.freq, tg.damping);
    this.roll.step(tg.roll, dt, tg.freq, tg.damping);
    this.sway.step(tg.sway, dt, 1.2, 0.7);
    let lift = 0, spin = 0, lean = 0;
    let squashTarget = 0;
    const j = this.jump;
    if (j) {
      j.age += dt;
      if (j.age < CROUCH) {
        squashTarget = 0.14;
      } else {
        const ap = (j.age - CROUCH) / j.air;
        if (ap < 1) {
          if (ap < 0.06 && this.squash.x > 0.05) {
            this.squash.v = -2.6;
          }
          lift = 4 * j.height * ap * (1 - ap);
          spin = j.spin * Math.PI * 2 * easeInOut(clamp(ap * 1.08, 0, 1));
          lean = j.lean * Math.sin(ap * Math.PI);
          squashTarget = ap < 0.5 ? -0.05 : 0;
        } else if (!j.landed) {
          j.landed = true;
          this.squash.v += 3.2;
        } else if (j.age - CROUCH - j.air > 0.35) {
          this.jump = null;
        }
      }
    }
    let grow = 1, hsDrop = 0, hsScale = 1, mic = 1;
    if (this.entering >= 0) {
      const E = ENTRANCE;
      const before = this.entering;
      this.entering += dt;
      const e = this.entering;
      const landAt = E.fallStart + E.fall;
      grow = Math.max(0, backOut(clamp(e / E.headGrow, 0, 1)));
      hsScale = e < E.headsetAppear ? 0 : Math.max(0, backOut(clamp((e - E.headsetAppear) / E.headsetGrow, 0, 1)));
      if (e < landAt) {
        const p = clamp((e - E.fallStart) / E.fall, 0, 1);
        hsDrop = E.height * (1 - p * p);
        this.spread.x = E.spread;
        this.spread.v = 0;
      } else if (before < landAt) {
        this.squash.v += E.squash;
        this.pitch.v += E.nod;
      }
      if (e < landAt + E.boomDelay) {
        this.swing.x = E.boomUp;
        this.swing.v = 0;
      }
      if (e < E.micOn)
        mic = 0;
      else if (e < E.micOn + E.micFlicker)
        mic = Math.sin((e - E.micOn) * 70) > 0 ? 1 : 0.15;
      if (e >= E.screenOn) {
        this.entering = -1;
        this.age = 0;
        this.reactUntil = t + E.react;
        this.onEnterEnd?.();
      }
    }
    this.spread.step(0, dt, 2.6, 0.22);
    this.swing.step(0, dt, 2.2, 0.32);
    if (this.swing.x < ENTRANCE.boomOvershoot) {
      this.swing.x = ENTRANCE.boomOvershoot;
      this.swing.v = Math.max(0, this.swing.v);
    }
    this.squash.step(squashTarget, dt, 3.2, 0.32);
    if (t > this.nextBlink) {
      this.blinkAge = 0;
      this.nextBlink = t + 2.2 + rand() * 3.5;
      if (rand() < 0.2)
        this.nextBlink = t + 0.35;
    }
    let blink = 0;
    if (this.blinkAge >= 0) {
      this.blinkAge += dt;
      blink = Math.sin(clamp(this.blinkAge / 0.17, 0, 1) * Math.PI);
      if (this.blinkAge > 0.17)
        this.blinkAge = -1;
    }
    const grip = this.dragging ? 16 : 5;
    this.viewYaw.step(this.view.yaw, dt, grip, 1);
    this.viewPitch.step(this.view.pitch, dt, grip, 1);
    const sq = this.squash.x;
    const pose = this.pose;
    pose.yaw = this.yaw.x + spin + tg.shake + this.viewYaw.x;
    pose.pitch = this.pitch.x + this.viewPitch.x;
    pose.roll = this.roll.x + lean;
    pose.x = this.sway.x;
    pose.lift = lift + tg.bob;
    pose.sx = (1 + sq * 0.55) * grow;
    pose.sy = (1 - sq) * grow;
    pose.headsetDrop = hsDrop;
    pose.headsetSpread = Math.max(-0.03, this.spread.x);
    pose.headsetScale = hsScale;
    pose.micPower = mic;
    pose.boomSwing = this.swing.x;
    const sinceKey = t - this.lastStroke;
    if (sinceKey > KEY_PAUSE)
      this.strokes = 0;
    const readTarget = this.strokes ? (this.strokes - 1) % KEYS_PER_LINE / (KEYS_PER_LINE - 1) * 4 - 2 : 0;
    this.readPos.step(readTarget, dt, 5, 0.85);
    this.face.read = this.readPos.x;
    this.face.sinceKey = sinceKey;
    this.face.lookX = tg.lookX;
    this.face.lookY = tg.lookY;
    this.face.blink = blink;
    this.face.time = this.since;
  }
}
function restPose(state) {
  return { ...BASE_POSE, ...state.rest };
}

// Autorply: logo face (round eyes + smile), drawn on the LED grid
var AUTORPLY_FACE = (() => {
  const mask = (test) => {
    const m = [];
    for (let r = 0; r < 18; r++) for (let c = 0; c < 24; c++) {
      let h = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (test(c + (i + 0.5) / 4 - 12, r + (j + 0.5) / 4 - 9)) h++;
      const v = h / 16;
      if (v > 0.3) m.push([c - 12, r - 9, v > 0.6 ? 1 : 0.5]);
    }
    return m;
  };
  const eye = (ox, oy, sy) => mask((x, y) => (x - ox) ** 2 + ((y - oy) / sy) ** 2 < 1.75 ** 2);
  const smile = mask((x, y) => {
    const d = Math.hypot(x, y + 2), a = Math.atan2(x, y + 2);
    return Math.abs(d - 6) < 0.85 && Math.abs(a) < 0.95;
  });
  return {
    open: [...eye(-3.5, -3.5, 1), ...eye(3.5, -3.5, 1)],
    shut: [...eye(-3.5, -3.5, 0.3), ...eye(3.5, -3.5, 0.3)],
    smile
  };
})();
function autorplyFace(g, f) {
  const dx = Math.round(f.lookX), dy = Math.round(f.lookY);
  for (const [x, y, v] of f.blink > 0.5 ? AUTORPLY_FACE.shut : AUTORPLY_FACE.open) put2(g, 12 + x + dx, 9 + y + dy, v);
  for (const [x, y, v] of AUTORPLY_FACE.smile) put2(g, 12 + x + dx, 9 + y + dy, v);
}

// src/states/idle.ts
var idle2 = {
  name: "idle",
  followsPointer: true,
  calmFps: 60,
  face(g, f) {
    autorplyFace(g, f);
  },
  light: { screen: null, mic: [255, 250, 240], pulse: (t) => 0.75 + 0.1 * Math.sin(t * 1.4) },
  motion(m) {
    const { target: tg, glance } = m;
    tg.yaw = glance.yaw;
    tg.pitch = glance.pitch;
    tg.roll = -glance.yaw * 0.16;
    tg.lookX = glance.x;
    tg.lookY = glance.y;
    if (m.every("hop", () => 6 + m.rand() * 6, () => 7 + m.rand() * 7)) {
      m.hop(0.15 + m.rand() * 0.07, m.rand() < 0.35 ? m.rand() < 0.5 ? 1 : -1 : 0);
    }
  },
  rest: { yaw: -0.18, pitch: 0.04, roll: 0.03 }
};

// src/support.ts
var supported = null;
function isCaptainAvatarSupported() {
  if (supported !== null)
    return supported;
  if (typeof document === "undefined")
    return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", CONTEXT_ATTRIBUTES);
    supported = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    supported = false;
  }
  return supported;
}

// src/themes.ts
var classic2 = {
  name: "classic",
  color: "#0D6EFF",
  trimColor: "#9DB8E8",
  headsetColor: "#1A1F36",
  screenColor: "#0D6EFF"
};
var midnight2 = {
  name: "midnight",
  color: "#22355e",
  trimColor: "#8a96ad",
  headsetColor: "#151922",
  screenColor: "#0D6EFF"
};
var snow2 = {
  name: "snow",
  color: "#e9edf3",
  trimColor: "#a7b1c2",
  headsetColor: "#2c303a",
  screenColor: "#0D6EFF"
};
var grape2 = {
  name: "grape",
  color: "#7357f6",
  trimColor: "#c9bfff",
  headsetColor: "#2a2440",
  screenColor: "#0D6EFF"
};
var allThemes2 = [classic2, midnight2, snow2, grape2];

// src/avatar.ts
var SMALL_SIZE2 = 64;
var DEFAULTS = {
  state: "idle",
  size: 160,
  speed: 1,
  paused: false,
  interactive: true,
  floorShadow: true
};
var POINTER_REACH = 700;
var POINTER_SETTLE = 1000;
var MAX_DPR = 2;
var FRAME_SLACK = 1.5;
var RESTORE_WAIT = 5000;
var OWN_STYLES = ["position", "display", "flex", "width", "height", "cursor", "touchAction"];
var TURN_PER_PX = 0.012;
var MAX_PITCH = 1.35;
var DRAG_THRESHOLD = 4;
var reducedMotionQuery = () => typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
var toLinear = (c) => Math.pow(c / 255, 2.2);
var linear = (rgb) => [toLinear(rgb[0]), toLinear(rgb[1]), toLinear(rgb[2])];
var colour = (hex, fallback) => parseColor(hex) ?? parseColor(fallback);
function palette(t) {
  return {
    shell: linear(colour(t.color, classic2.color)),
    trim: linear(colour(t.trimColor, classic2.trimColor)),
    rubber: linear(colour(t.headsetColor, classic2.headsetColor)),
    led: colour(t.screenColor, classic2.screenColor)
  };
}
function registry(states) {
  const map = new Map([[idle2.name, idle2]]);
  for (const s of states ?? [])
    map.set(s.name, s);
  return map;
}
function defined(o) {
  const out = {};
  for (const k of Object.keys(o))
    if (o[k] !== undefined)
      out[k] = o[k];
  return out;
}
var inert = () => ({
  supported: false,
  canvas: null,
  update() {},
  poke() {},
  enter() {},
  keyStroke() {},
  on: () => () => {},
  destroy() {}
});
function createCaptainAvatar2(el, options = {}) {
  if (!isCaptainAvatarSupported())
    return inert();
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", CONTEXT_ATTRIBUTES);
  if (!gl)
    return inert();
  let given = defined(options);
  let opts = { ...DEFAULTS, ...given };
  let states = registry(opts.states);
  const seed = Math.min(1, Math.max(0, options.seed ?? Math.random()));
  const shape = getShape();
  const resolve = () => states.get(opts.state) ?? idle2;
  const listeners = new Map;
  const emit = (event, detail) => {
    listeners.get(event)?.forEach((fn) => fn(detail));
  };
  const sim = new CaptainSim(seed, resolve());
  sim.reaction = states.get("happy") ?? null;
  sim.onEnterEnd = () => emit("enterend", undefined);
  const renderer = new GLRenderer(gl);
  let pal = palette(opts.theme ?? classic2);
  let frame = frameFor(shape, headsetLayout(), opts.size);
  const before = OWN_STYLES.map((k) => el.style[k]);
  const ownsLabel = !el.hasAttribute("aria-label");
  const hadRole = el.getAttribute("role");
  canvas.setAttribute("aria-hidden", "true");
  el.appendChild(canvas);
  el.setAttribute("role", "img");
  const layout = () => {
    const s = el.style;
    s.position = "relative";
    s.display = "block";
    s.flex = "none";
    s.width = `${opts.size}px`;
    s.height = `${opts.size}px`;
    s.cursor = opts.orbit ? "grab" : opts.interactive ? "pointer" : "";
    s.touchAction = opts.orbit ? "none" : "";
    const c = canvas.style;
    c.position = "absolute";
    c.display = "block";
    c.pointerEvents = "none";
    c.left = `${-frame.padSide}px`;
    c.top = `${-frame.padTop}px`;
    c.width = `${frame.box + 2 * frame.padSide}px`;
    c.height = `${frame.box + frame.padTop + frame.padBottom}px`;
    if (ownsLabel || opts.label)
      el.setAttribute("aria-label", opts.label ?? `Captain, ${resolve().name}`);
  };
  const motionQuery = reducedMotionQuery();
  const still = () => opts.paused || !(opts.speed > 0) || !!motionQuery?.matches;
  let pointerX = NaN, pointerY = NaN, pointerAt = -Infinity, pointerMoved = false;
  let rect = null;
  const onPointer = (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerAt = performance.now();
    pointerMoved = true;
    if (!still())
      run();
  };
  const onPointerAway = () => {
    pointerX = pointerY = NaN;
  };
  const onLayoutChange = () => {
    rect = null;
  };
  document.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("pointerleave", onPointerAway);
  window.addEventListener("blur", onPointerAway);
  window.addEventListener("scroll", onLayoutChange, { passive: true, capture: true });
  window.addEventListener("resize", onLayoutChange, { passive: true });
  let frameId = 0;
  let lastFrame = 0;
  let visible = true;
  let isReady = false;
  let announced = false;
  let lost = false;
  let destroyed = false;
  let pendingEntrance = false;
  const drawOpts = { floorShadow: true, low: false };
  const offset = { x: 0, y: 0 };
  const paint = (animated) => {
    const dpr = Math.min(MAX_DPR, typeof devicePixelRatio === "number" && devicePixelRatio || 1);
    const w = Math.round((frame.box + 2 * frame.padSide) * dpr);
    const h = Math.round((frame.box + frame.padTop + frame.padBottom) * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const state = resolve();
    drawOpts.floorShadow = opts.floorShadow;
    drawOpts.low = opts.size < SMALL_SIZE2;
    let pose = sim.pose;
    if (!animated) {
      pose = restPose(state);
      pose.yaw += sim.view.yaw;
      pose.pitch += sim.view.pitch;
    }
    renderer.draw(frame, dpr, pose, animated ? sim : null, state, pal, drawOpts);
    if (!announced) {
      announced = true;
      emit("ready", undefined);
    }
  };
  const fpsCap = (now) => {
    if (!sim.calm || now - pointerAt < POINTER_SETTLE)
      return Infinity;
    return sim.shown.calmFps ?? Infinity;
  };
  const startEntrance = () => {
    emit("enterstart", undefined);
    if (still())
      emit("enterend", undefined);
    else
      sim.enter();
  };
  const loop = (now) => {
    frameId = 0;
    if (destroyed || lost || !visible)
      return;
    if (!renderer.ready()) {
      frameId = requestAnimationFrame(loop);
      return;
    }
    if (!isReady) {
      isReady = true;
      lastFrame = 0;
      if (pendingEntrance && !still())
        sim.enter();
    }
    if (still()) {
      paint(false);
      flushEntrance();
      return;
    }
    frameId = requestAnimationFrame(loop);
    const cap = fpsCap(now);
    if (lastFrame && cap !== Infinity && now - lastFrame < 1000 / cap - FRAME_SLACK)
      return;
    const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    if (opts.interactive && !sim.viewing && Number.isFinite(pointerX)) {
      if (pointerMoved || !rect)
        rect = el.getBoundingClientRect();
      pointerMoved = false;
      offset.x = pointerX - (rect.left + rect.width / 2);
      offset.y = pointerY - (rect.top + frame.cy - frame.padTop);
      sim.pointer = Math.hypot(offset.x, offset.y) < POINTER_REACH ? offset : null;
    } else
      sim.pointer = null;
    sim.update(dt * opts.speed);
    paint(true);
    flushEntrance();
  };
  function flushEntrance() {
    if (!pendingEntrance)
      return;
    pendingEntrance = false;
    emit("enterstart", undefined);
    if (still())
      emit("enterend", undefined);
  }
  function run() {
    if (!frameId && !destroyed && !lost && visible) {
      lastFrame = 0;
      frameId = requestAnimationFrame(loop);
    }
  }
  const halt = () => {
    if (frameId)
      cancelAnimationFrame(frameId);
    frameId = 0;
  };
  const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    rect = null;
    if (visible)
      run();
    else
      halt();
  }) : null;
  observer?.observe(el);
  const onMotionChange = () => run();
  motionQuery?.addEventListener("change", onMotionChange);
  let restoreTimer = 0;
  let drag = null;
  let suppressClick = false;
  const onDown = (e) => {
    if (!opts.orbit || e.button !== 0 || drag)
      return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id)
      return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD)
        return;
      drag.moved = true;
      sim.dragging = true;
      el.style.cursor = "grabbing";
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    sim.view.yaw += dx * TURN_PER_PX;
    sim.view.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, sim.view.pitch - dy * TURN_PER_PX));
    run();
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id)
      return;
    if (el.hasPointerCapture?.(e.pointerId))
      el.releasePointerCapture(e.pointerId);
    if (drag.moved) {
      sim.dragging = false;
      el.style.cursor = opts.orbit ? "grab" : "";
      suppressClick = true;
      setTimeout(() => suppressClick = false, 50);
      run();
    }
    drag = null;
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  const click = () => {
    if (suppressClick)
      return;
    if (opts.orbit && sim.viewing) {
      sim.resetView();
      run();
      return;
    }
    if (!opts.interactive || still() || !isReady)
      return;
    sim.poke();
    emit("poke", undefined);
    run();
  };
  const release = () => {
    halt();
    observer?.disconnect();
    motionQuery?.removeEventListener("change", onMotionChange);
    document.removeEventListener("pointermove", onPointer);
    document.removeEventListener("pointerleave", onPointerAway);
    window.removeEventListener("blur", onPointerAway);
    window.removeEventListener("scroll", onLayoutChange, { capture: true });
    window.removeEventListener("resize", onLayoutChange);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    el.removeEventListener("click", click);
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    clearTimeout(restoreTimer);
    canvas.remove();
    OWN_STYLES.forEach((k, i) => el.style[k] = before[i]);
    if (ownsLabel)
      el.removeAttribute("aria-label");
    if (hadRole === null)
      el.removeAttribute("role");
    else
      el.setAttribute("role", hadRole);
  };
  function onLost(e) {
    e.preventDefault();
    lost = true;
    halt();
    renderer.forget();
    restoreTimer = window.setTimeout(() => {
      if (!lost || destroyed)
        return;
      destroyed = true;
      release();
      emit("unsupported", undefined);
      listeners.clear();
    }, RESTORE_WAIT);
  }
  function onRestored() {
    clearTimeout(restoreTimer);
    lost = false;
    isReady = false;
    renderer.build();
    run();
  }
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  el.addEventListener("click", click);
  const api = {
    supported: true,
    canvas,
    update(next) {
      if (destroyed)
        return;
      const from = resolve().name;
      given = { ...given, ...next };
      opts = { ...DEFAULTS, ...defined(given) };
      if ("states" in next) {
        states = registry(opts.states);
        sim.reaction = states.get("happy") ?? null;
      }
      const to = resolve();
      sim.setState(to);
      pal = palette(opts.theme ?? classic2);
      frame = frameFor(shape, headsetLayout(), opts.size);
      rect = null;
      if (!opts.orbit && sim.viewing)
        sim.resetView();
      layout();
      run();
      if (to.name !== from)
        emit("statechange", { from, to: to.name });
    },
    poke() {
      if (destroyed || still())
        return;
      sim.poke();
      run();
    },
    enter() {
      if (destroyed)
        return;
      if (!isReady)
        pendingEntrance = true;
      else {
        startEntrance();
        run();
      }
    },
    keyStroke() {
      if (destroyed)
        return;
      sim.keyStroke();
      run();
    },
    on(event, listener) {
      let set = listeners.get(event);
      if (!set)
        listeners.set(event, set = new Set);
      set.add(listener);
      return () => set.delete(listener);
    },
    destroy() {
      if (destroyed)
        return;
      destroyed = true;
      sim.onEnterEnd = null;
      renderer.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      release();
      listeners.clear();
    }
  };
  layout();
  run();
  if (opts.entrance)
    queueMicrotask(() => api.enter());
  return api;
}

export { COLS2, ROWS2, EYE_L2, EYE_R2, EYE_TOP2, EYE_W2, EYE_H2, EYE_MID2, put2, rect2, sprite2, pill2, eyes2, noise2, clamp, idle2, classic2, midnight2, snow2, grape2, allThemes2, SMALL_SIZE2, createCaptainAvatar2 };
