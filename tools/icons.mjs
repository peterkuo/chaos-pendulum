// Procedural CNC Metal Chaotic Double Pendulum studio icon generator (180, 192, 512 PNG, zero external deps).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

function segProject(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const len2 = vx * vx + vy * vy || 1e-9;
  const t = clamp01((wx * vx + wy * vy) / len2);
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return { d: Math.hypot(px - cx, py - cy), t, nx: px - cx, ny: py - cy };
}

function roundBoxDist(px, py, cx, cy, hx, hy, r) {
  const dx = Math.abs(px - cx) - hx + r;
  const dy = Math.abs(py - cy) - hy + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

// Dynamic asymmetric mid-flip pose of CNC double pendulum
const P1 = { x: 0.50, y: 0.50 };
const TH1 = -1.88; // Primary arm swept up-left, counterweight down-right
const TH2 = 2.36;  // Secondary arm whipping high up-right into open studio space
const L1 = 0.265;
const L1_TAIL = 0.115;
const L2 = 0.255;
const L2_TAIL = 0.055;

const u1 = { x: Math.sin(TH1), y: Math.cos(TH1) }; // screen y is down
const P2 = { x: P1.x + L1 * u1.x, y: P1.y + L1 * u1.y };
const TAIL1 = { x: P1.x - L1_TAIL * u1.x, y: P1.y - L1_TAIL * u1.y };

const u2 = { x: Math.sin(TH2), y: Math.cos(TH2) };
const TIP2 = { x: P2.x + L2 * u2.x, y: P2.y + L2 * u2.y };
const TAIL2 = { x: P2.x - L2_TAIL * u2.x, y: P2.y - L2_TAIL * u2.y };

function arm1Dist(px, py) {
  const s = segProject(px, py, TAIL1.x, TAIL1.y, P2.x, P2.y);
  const w = mix(0.052, 0.036, s.t);
  let d = s.d - w;
  const cw = Math.hypot(px - TAIL1.x, py - TAIL1.y) - 0.058;
  d = Math.min(d, cw);
  // CNC cutout slot in mid-span
  const slotA = { x: P1.x + 0.075 * u1.x, y: P1.y + 0.075 * u1.y };
  const slotB = { x: P1.x + 0.185 * u1.x, y: P1.y + 0.185 * u1.y };
  const sl = segProject(px, py, slotA.x, slotA.y, slotB.x, slotB.y);
  const dSlot = sl.d - 0.013;
  return Math.max(d, -dSlot);
}

function arm2Dist(px, py) {
  const s = segProject(px, py, TAIL2.x, TAIL2.y, TIP2.x, TIP2.y);
  const w = mix(0.033, 0.028, s.t);
  let d = s.d - w;
  const tip = Math.hypot(px - TIP2.x, py - TIP2.y) - 0.036;
  return Math.min(d, tip);
}

function renderPixel(u, v) {
  // Warm studio limestone gradient backdrop
  const rg = Math.hypot(u - 0.48, (v - 0.40) * 0.96);
  let r = mix(226, 174, clamp01(rg * 1.18));
  let g = mix(220, 168, clamp01(rg * 1.18));
  let b = mix(211, 159, clamp01(rg * 1.18));

  const baseY = 0.83;

  // Soft studio desk shadow under plinth
  const deskSh = smoothstep(0.065, -0.02, roundBoxDist(u, v, 0.50, baseY + 0.026, 0.33, 0.048, 0.024));
  r = mix(r, r * 0.68, deskSh * 0.48);
  g = mix(g, g * 0.67, deskSh * 0.48);
  b = mix(b, b * 0.66, deskSh * 0.48);

  // Tapered dark anodized tower stanchion (Rear layer)
  const tow = segProject(u, v, P1.x, P1.y, P1.x, baseY - 0.035);
  const towW = mix(0.028, 0.048, tow.t);
  const towD = tow.d - towW;
  const towA = smoothstep(0.006, -0.002, towD);
  if (towA > 0) {
    const nx = clamp01((u - P1.x) / (towW || 0.03) * 0.5 + 0.5);
    const sheen = Math.pow(1 - Math.abs(nx - 0.34), 3.0);
    const tr = mix(48, 112, sheen);
    const tg = mix(50, 116, sheen);
    const tb = mix(54, 122, sheen);
    r = mix(r, tr, towA);
    g = mix(g, tg, towA);
    b = mix(b, tb, towA);
  }

  // Black walnut chamfered plinth base
  const bd = roundBoxDist(u, v, 0.50, baseY, 0.31, 0.046, 0.018);
  const ba = smoothstep(0.006, -0.002, bd);
  if (ba > 0) {
    const grain = 0.5 + 0.5 * Math.sin((u - 0.5) * 38 + Math.pow((v - baseY) * 18, 2) * 1.8);
    const topBevel = smoothstep(baseY - 0.022, baseY - 0.045, v);
    const wr = mix(58, 88, grain * 0.55) + topBevel * 36;
    const wg = mix(38, 57, grain * 0.55) + topBevel * 27;
    const wb = mix(26, 39, grain * 0.55) + topBevel * 19;
    r = mix(r, wr, ba);
    g = mix(g, wg, ba);
    b = mix(b, wb, ba);
  }

  // Cast shadow of Arm 1 onto tower
  const sh1 = smoothstep(0.022, -0.005, arm1Dist(u - 0.016, v - 0.022));
  if (towA > 0 && sh1 > 0) {
    r = mix(r, r * 0.62, sh1 * towA * 0.55);
    g = mix(g, g * 0.62, sh1 * towA * 0.55);
    b = mix(b, b * 0.64, sh1 * towA * 0.55);
  }

  // Middle Layer: CNC Brushed Titanium-Silver Primary Arm (Arm 1)
  const d1 = arm1Dist(u, v);
  const a1 = smoothstep(0.005, -0.002, d1);
  if (a1 > 0) {
    const along = (u - P1.x) * u1.x + (v - P1.y) * u1.y;
    const across = -(u - P1.x) * u1.y + (v - P1.y) * u1.x;
    const aniso = 0.5 + 0.5 * Math.cos(along * 15.0 - 0.8);
    const brush = (Math.sin(across * 420.0) * 0.5 + 0.5) * 0.06;
    const bevel = smoothstep(-0.013, -0.001, d1);
    const baseLum = mix(138, 224, aniso * 0.82 + brush) + bevel * 36;
    r = mix(r, clamp01(baseLum / 255) * 252, a1);
    g = mix(g, clamp01(baseLum / 255) * 253, a1);
    b = mix(b, clamp01((baseLum + 4) / 255) * 255, a1);
  }

  // Pivot 1 Turned Satin-Brass Bearing Collar & Chrome Cap Screw
  const p1Dist = Math.hypot(u - P1.x, v - P1.y);
  const p1A = smoothstep(0.045, 0.039, p1Dist);
  if (p1A > 0) {
    const ang = Math.atan2(v - P1.y, u - P1.x);
    const sun = 0.5 + 0.5 * Math.cos(ang * 2.0 + 1.1);
    if (p1Dist > 0.021) {
      const race = smoothstep(0.004, 0.0, Math.abs(p1Dist - 0.028));
      const br = mix(164, 242, sun) * (1 - race * 0.55);
      const bg = mix(128, 202, sun) * (1 - race * 0.55);
      const bb = mix(64, 118, sun) * (1 - race * 0.55);
      r = mix(r, br, p1A);
      g = mix(g, bg, p1A);
      b = mix(b, bb, p1A);
    } else {
      const cap = mix(168, 246, sun);
      r = mix(r, cap, p1A);
      g = mix(g, cap, p1A);
      b = mix(b, Math.min(255, cap + 5), p1A);
    }
  }

  // Drop shadow of Front Arm 2 onto Middle Arm 1
  const sh2 = smoothstep(0.024, -0.004, arm2Dist(u - 0.015, v - 0.020));
  if ((a1 > 0 || towA > 0) && sh2 > 0) {
    const mask = Math.max(a1, towA);
    r = mix(r, r * 0.56, sh2 * mask * 0.65);
    g = mix(g, g * 0.56, sh2 * mask * 0.65);
    b = mix(b, b * 0.58, sh2 * mask * 0.65);
  }

  // Front Layer: CNC Brushed Titanium-Silver Secondary Arm (Arm 2)
  const d2 = arm2Dist(u, v);
  const a2 = smoothstep(0.005, -0.002, d2);
  if (a2 > 0) {
    const along = (u - P2.x) * u2.x + (v - P2.y) * u2.y;
    const across = -(u - P2.x) * u2.y + (v - P2.y) * u2.x;
    const aniso = 0.5 + 0.5 * Math.cos(along * 17.0 + 0.4);
    const fuller = smoothstep(0.011, 0.003, Math.abs(across)) *
      smoothstep(0.04, 0.07, along) * smoothstep(0.19, 0.16, along);
    const bevel = smoothstep(-0.011, -0.001, d2);
    const lum = mix(150, 238, aniso * 0.86) - fuller * 26 + bevel * 34;
    r = mix(r, clamp01(lum / 255) * 253, a2);
    g = mix(g, clamp01(lum / 255) * 254, a2);
    b = mix(b, clamp01((lum + 4) / 255) * 255, a2);

    // Flush Satin-Brass Inertia Weight Plug at Arm 2 Tip
    const tipD = Math.hypot(u - TIP2.x, v - TIP2.y);
    const tipBrass = smoothstep(0.020, 0.015, tipD);
    if (tipBrass > 0) {
      const ang = Math.atan2(v - TIP2.y, u - TIP2.x);
      const sun = 0.5 + 0.5 * Math.cos(ang * 2.0 + 0.8);
      r = mix(r, mix(172, 246, sun), tipBrass);
      g = mix(g, mix(134, 208, sun), tipBrass);
      b = mix(b, mix(68, 122, sun), tipBrass);
    }
  }

  // Pivot 2 Turned Satin-Brass Joint Bearing Collar & Chrome Cap
  const p2Dist = Math.hypot(u - P2.x, v - P2.y);
  const p2A = smoothstep(0.036, 0.030, p2Dist);
  if (p2A > 0) {
    const ang = Math.atan2(v - P2.y, u - P2.x);
    const sun = 0.5 + 0.5 * Math.cos(ang * 2.0 + 0.9);
    if (p2Dist > 0.016) {
      const br = mix(168, 245, sun);
      const bg = mix(132, 206, sun);
      const bb = mix(66, 120, sun);
      r = mix(r, br, p2A);
      g = mix(g, bg, p2A);
      b = mix(b, bb, p2A);
    } else {
      const cap = mix(176, 248, sun);
      r = mix(r, cap, p2A);
      g = mix(g, cap, p2A);
      b = mix(b, Math.min(255, cap + 5), p2A);
    }
  }

  return [
    Math.round(clamp01(r / 255) * 255),
    Math.round(clamp01(g / 255) * 255),
    Math.round(clamp01(b / 255) * 255)
  ];
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const rowOff = y * (n * 3 + 1);
    data[rowOff] = 0;
    const v = (y + 0.5) / n;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const [r, g, b] = renderPixel(u, v);
      const off = rowOff + 1 + x * 3;
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
