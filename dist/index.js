import {
  COLS2,
  ROWS2,
  EYE_L2,
  EYE_R2,
  EYE_TOP2,
  EYE_W2,
  EYE_H2,
  EYE_MID2,
  put2,
  rect2,
  sprite2,
  pill2,
  eyes2,
  noise2,
  clamp,
  idle2,
  classic2,
  midnight2,
  snow2,
  grape2,
  allThemes2,
  SMALL_SIZE2,
  createCaptainAvatar2
} from "./chunk-7409kscz.js";
// src/states/thinking.ts
var EYE_ROWS = 5;
var SCAN_RATE = 4.2;
var TRAIL_ROWS = 2.2;
var BASE = 0.3;
var BANDING = 0.8;
var CORNER = 0.35;
var DRIFT_W = 1.4;
var DRIFT_H = 0.9;
var DRIFT_UP = -1.2;
var DRIFT_SPEED = 1.3;
var DRIFT_LEAN = 0.5;
var MICRO_EVERY = 4.2;
var MICRO_START = 1.2;
var MICRO_LENGTH = 0.9;
var SQUINT = 0.5;
var GESTURES = 4;
function noise(x, y, k) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 2246822519) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
var thinking = {
  name: "thinking",
  face(g, f) {
    const a = f.time * DRIFT_SPEED;
    const dx = Math.round(f.side * DRIFT_LEAN + Math.cos(a) * DRIFT_W);
    const ly = Math.round(DRIFT_UP + Math.sin(a) * DRIFT_H);
    const slot = Math.floor(f.time / MICRO_EVERY);
    const into = f.time - slot * MICRO_EVERY - MICRO_START;
    const bump = into >= 0 && into < MICRO_LENGTH ? Math.sin(into / MICRO_LENGTH * Math.PI) : 0;
    const gesture = Math.floor(noise(slot, 7, Math.floor(f.seed * 1000)) * GESTURES);
    const sweep = f.time * SCAN_RATE / (Math.PI * 2) % 1;
    for (let eye = 0;eye < 2; eye++) {
      let close = f.blink;
      if (gesture === 3)
        close = Math.max(close, bump);
      if (gesture === 1 + eye)
        close = Math.max(close, bump * SQUINT);
      const open = Math.max(1, Math.round(EYE_ROWS - (EYE_ROWS - 1) * close));
      const top = EYE_TOP2 + Math.floor((EYE_H2 - EYE_ROWS) / 2) + ly + Math.floor((EYE_ROWS - open) / 2);
      const col = (eye === 0 ? EYE_L2 : EYE_R2) + dx;
      const head = sweep * (open + TRAIL_ROWS) - 0.5;
      for (let y = 0;y < open; y++) {
        const row = top + y;
        const behind = head - y;
        const lit = behind >= 0 && behind < TRAIL_ROWS ? Math.pow(1 - behind / TRAIL_ROWS, 1.5) : behind > -0.5 && behind < 0 ? 0.5 : 0;
        const level = (BASE + (1 - BASE) * lit) * (row % 2 ? BANDING : 1);
        for (let x = 0;x < EYE_W2; x++) {
          const corner = open >= 3 && (x === 0 || x === EYE_W2 - 1) && (y === 0 || y === open - 1);
          put2(g, col + x, row, level * (corner ? CORNER : 1));
        }
      }
    }
  },
  light: { screen: null, mic: [255, 184, 64], pulse: (t) => 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * SCAN_RATE)) },
  motion(m) {
    if (m.every("side", () => 3, () => 3 + m.rand() * 2))
      m.face.side = -m.face.side;
    const s = m.face.side;
    const tg = m.target;
    tg.yaw = 0.24 * s + Math.sin(m.t * 0.9) * 0.05;
    tg.pitch = 0.17 + Math.sin(m.t * 1.3) * 0.03;
    tg.roll = -0.13 * s;
    tg.freq = 0.9;
  },
  rest: { yaw: 0.24, pitch: 0.17, roll: -0.13 }
};
// src/states/searching.ts
var searching = {
  name: "searching",
  face(g, f) {
    eyes2(g, f);
    const first = -g.ox, last = COLS2 - 1 + g.ox;
    const sweep = first + (Math.sin(f.time * 1.6 + 0.4) * 0.5 + 0.5) * (last - first);
    const dir = Math.cos(f.time * 1.6 + 0.4) > 0 ? -1 : 1;
    for (let k = 0;k < 5; k++) {
      const c = Math.round(sweep + dir * k);
      const v = 0.32 * (1 - k / 5);
      for (let r = -g.oy;r < ROWS2 + g.oy; r++)
        put2(g, c, r, v);
    }
  },
  light: { screen: null, mic: [90, 220, 255], pulse: (t) => t * 2.4 % 1 < 0.18 ? 1 : 0.25 },
  motion(m) {
    const ph = m.t * 1.6;
    const tg = m.target;
    tg.yaw = Math.sin(ph) * 0.55;
    tg.pitch = -0.04 + Math.sin(ph * 2) * 0.04;
    tg.roll = Math.sin(ph) * -0.06;
    tg.lookX = clamp(Math.sin(ph + 0.4) * 3, -3, 3);
    tg.freq = 2.2;
    tg.damping = 0.8;
  },
  rest: { yaw: 0.3, roll: -0.04 }
};
// src/states/listening.ts
var BARS = 10;
var listening = {
  name: "listening",
  followsPointer: true,
  pointerRoll: 0.12,
  face(g, f) {
    eyes2(g, f, 5, 1, -1);
    const left = EYE_MID2 - BARS / 2;
    for (let i = 0;i < BARS; i++) {
      const centre = 1 - Math.abs(i - (BARS - 1) / 2) / 6;
      const level = noise2(f.time * 7 + i * 1.9 + f.seed * 10) * centre;
      const h = Math.max(1, Math.round(level * 5));
      for (let k = 0;k < h; k++)
        put2(g, left + i, 15 - k, 0.75 - k * 0.1);
    }
  },
  light: { screen: null, mic: [96, 255, 150], pulse: () => 0.95 },
  motion(m) {
    const tg = m.target;
    tg.yaw = -0.14;
    tg.pitch = 0.02;
    tg.roll = 0.17;
    if (m.every("nod", () => 2.5, () => 2 + m.rand() * 2.5))
      m.kickPitch(-0.9);
  },
  rest: { yaw: -0.14, pitch: 0.02, roll: 0.17 }
};
// src/states/typing.ts
var CARET_ROW = 13;
var CARET_TRAVEL = 2;
var BLINK_HZ = 1.1;
var SOLID_SECONDS = 0.5;
var TICK = 0.45;
var TICK_FADE = 9;
var typing = {
  name: "typing",
  followsPointer: true,
  pointerRoll: 0.12,
  face(g, f) {
    eyes2(g, f, 5, 1, -1, 0, f.read);
    const solid = f.sinceKey < SOLID_SECONDS || Math.floor(f.time * BLINK_HZ * 2) % 2 === 0;
    if (solid)
      rect2(g, EYE_MID2 + Math.round(f.read * CARET_TRAVEL), CARET_ROW, 1, 2, 0.9);
  },
  light: { screen: null, mic: [186, 154, 255], pulse: (_t, sinceKey) => 0.55 + TICK * Math.exp(-sinceKey * TICK_FADE) },
  motion(m) {
    const tg = m.target;
    tg.yaw = -0.14;
    tg.pitch = 0.02;
    tg.roll = 0.17;
  },
  rest: { yaw: -0.14, pitch: 0.02, roll: 0.17 }
};
// src/states/speaking.ts
var MOUTH = 8;
var speaking = {
  name: "speaking",
  followsPointer: true,
  face(g, f) {
    eyes2(g, f, 5, 1, -1);
    const env = Math.max(0, Math.sin(f.time * 2.1) * 0.5 + Math.sin(f.time * 3.7 + 1) * 0.5);
    const left = EYE_MID2 - MOUTH / 2;
    for (let i = 0;i < MOUTH; i++) {
      const centre = 1 - Math.abs(i - (MOUTH - 1) / 2) / 5;
      const a = noise2(f.time * 11 + i * 0.9) * centre * (0.35 + env);
      const rows = a > 0.55 ? 3 : a > 0.28 ? 2 : 1;
      rect2(g, left + i, rows === 3 ? 11 : 12, 1, rows, 1);
    }
  },
  light: { screen: null, mic: [255, 250, 240], pulse: (t) => 0.55 + 0.45 * noise2(t * 11) },
  motion(m) {
    const t = m.t;
    const tg = m.target;
    tg.yaw = Math.sin(t * 0.7) * 0.12;
    tg.pitch = 0.03 + Math.sin(t * 6.3) * 0.025 * (0.5 + 0.5 * Math.sin(t * 2.1));
    tg.roll = Math.sin(t * 0.9) * 0.05;
    tg.bob += Math.abs(Math.sin(t * 6.3)) * 0.01;
    tg.freq = 1.8;
  }
};
// src/states/working.ts
var BAR = 12;
var working = {
  name: "working",
  face(g, f) {
    eyes2(g, f, 3, 1, 1, 0, 0, 1);
    const fill = Math.round(f.time / 2.6 % 1 * BAR);
    const left = EYE_MID2 - BAR / 2;
    for (let i = 0;i < BAR; i++)
      put2(g, left + i, 12, i < fill ? 0.95 : 0.16);
    put2(g, left - 1, 12, 0.4);
    put2(g, left + BAR, 12, 0.4);
  },
  light: { screen: null, mic: [110, 160, 255], pulse: (t) => t * 1.7 % 1 < 0.5 ? 1 : 0.35 },
  motion(m) {
    const t = m.t;
    const tg = m.target;
    tg.yaw = Math.sin(t * 0.8) * 0.08;
    tg.pitch = -0.16;
    tg.roll = Math.sin(t * 0.5) * 0.04;
    tg.bob += Math.abs(Math.sin(t * 7)) * 0.012;
    if (m.every("hop", () => 3 + m.rand() * 4, () => 5 + m.rand() * 3))
      m.hop(0.2, m.rand() < 0.5 ? 1 : -1);
  },
  rest: { pitch: -0.16 }
};
// src/states/happy.ts
var ARCH = ["+#+", "#.#", "#.#"];
var SMILE = ["#......#", ".######."];
var happy = {
  name: "happy",
  followsPointer: true,
  face(g, f) {
    const hop = Math.round(Math.max(0, Math.sin(f.time * 5.6)) * -1);
    sprite2(g, EYE_L2, EYE_TOP2 + 1 + hop, ARCH, 1);
    sprite2(g, EYE_R2, EYE_TOP2 + 1 + hop, ARCH, 1);
    sprite2(g, EYE_L2, 10 + hop, SMILE, 0.9);
  },
  light: { screen: null, mic: [255, 130, 200], pulse: (t) => 0.8 + 0.2 * Math.sin(t * 8) },
  motion(m) {
    const t = m.t;
    const tg = m.target;
    tg.yaw = Math.sin(t * 2.2) * 0.18;
    tg.roll = Math.sin(t * 4.4) * 0.12;
    tg.pitch = 0.08;
    if (m.every("hop", () => 0, () => 1.05 + m.rand() * 0.4))
      m.hop(0.17, m.rand() < 0.34 ? m.rand() < 0.5 ? 1 : -1 : 0);
  },
  rest: { pitch: 0.08, roll: 0.06 }
};
// src/states/error.ts
var CROSS = ["#.#", ".#.", "#.#"];
var error = {
  name: "error",
  face(g, f) {
    const on = Math.sin(f.time * 7) > -0.6 ? 1 : 0.55;
    sprite2(g, EYE_L2, 5, CROSS, on);
    sprite2(g, EYE_R2, 5, CROSS, on);
    for (let i = 0;i < 8; i++)
      put2(g, EYE_L2 + i, i % 2 ? 11 : 12, 0.8);
  },
  light: { screen: [255, 70, 64], mic: [255, 60, 50], pulse: (t) => t * 3 % 1 < 0.5 ? 1 : 0.15 },
  motion(m) {
    const c = m.t % 2.4 / 0.7;
    const tg = m.target;
    tg.shake = c < 1 ? Math.sin(c * Math.PI * 7) * 0.22 * (1 - c) : 0;
    tg.pitch = -0.06;
    tg.roll = -0.05;
    tg.freq = 1.6;
  },
  rest: { pitch: -0.06, roll: -0.05 }
};
// src/states/sleeping.ts
var Z_BIG = ["####", "..#.", ".#..", "####"];
var Z_SMALL = ["###", ".#.", "###"];
var sleeping = {
  name: "sleeping",
  calmFps: 30,
  face(g, f) {
    for (let e = 0;e < 2; e++) {
      const c = e === 0 ? EYE_L2 : EYE_R2;
      put2(g, c - 1, 6, 0.32);
      rect2(g, c, 7, EYE_W2, 1, 0.42);
      put2(g, c + EYE_W2, 6, 0.32);
    }
    for (let z = 0;z < 2; z++) {
      const big = z === 0;
      const p = (f.time + (big ? 0 : 1.1)) / 2.2 % 1;
      const v = Math.sin(p * Math.PI) * 0.6;
      const y = Math.round(7 - p * 7);
      const x = 16 + Math.round(p * 3);
      sprite2(g, x, y, big ? Z_BIG : Z_SMALL, v);
    }
  },
  light: { screen: null, mic: [255, 250, 240], pulse: () => 0 },
  motion(m) {
    const tg = m.target;
    tg.pitch = -0.34;
    tg.roll = 0.13;
    tg.yaw = 0.06;
    tg.bob = Math.sin(m.t * 1.15) * 0.016;
    tg.freq = 0.55;
    tg.damping = 0.9;
    if (m.every("nod", () => 2.5, () => 5 + m.rand() * 4))
      m.kickPitch(-0.5);
  },
  rest: { pitch: -0.34, roll: 0.13, yaw: 0.06 }
};
// src/states/all.ts
var allStates = [idle2, thinking, searching, listening, typing, speaking, working, happy, error, sleeping];
export {
  COLS2 as COLS,
  EYE_H2 as EYE_H,
  EYE_L2 as EYE_L,
  EYE_MID2 as EYE_MID,
  EYE_R2 as EYE_R,
  EYE_TOP2 as EYE_TOP,
  EYE_W2 as EYE_W,
  ROWS2 as ROWS,
  SMALL_SIZE2 as SMALL_SIZE,
  allStates,
  allThemes2 as allThemes,
  classic2 as classic,
  createCaptainAvatar2 as createCaptainAvatar,
  error,
  eyes2 as eyes,
  grape2 as grape,
  happy,
  idle2 as idle,
  listening,
  midnight2 as midnight,
  noise2 as noise,
  pill2 as pill,
  put2 as put,
  rect2 as rect,
  searching,
  sleeping,
  snow2 as snow,
  speaking,
  sprite2 as sprite,
  thinking,
  typing,
  working
};
