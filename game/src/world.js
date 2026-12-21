// The snow archipelago: deterministic terrain, ice, villages and the runway island.
import { ISLANDS, RUNWAY, VILLAGES, LIGHTHOUSE } from './config.js';

// Small stable hash so ice floes, pines and cabin lights never flicker between frames.
export function hash2(a, b) {
  let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function islandHeight(isl, x, z) {
  const dx = x - isl.x, dz = z - isl.z;
  const d2 = (dx * dx + dz * dz) / (isl.r * isl.r);
  if (d2 > 2.6) return -30;
  const dome = Math.exp(-d2 * 1.65);
  const ridge = 0.16 * Math.sin(x * 0.006 + isl.z * 0.01) * Math.cos(z * 0.005 - isl.x * 0.008);
  return isl.peak * (dome + ridge * dome) - 14;
}

// Height of the ground (or sea floor, negative) at a world point.
export function terrainHeight(x, z) {
  let h = -26;
  for (const isl of ISLANDS) h = Math.max(h, islandHeight(isl, x, z));
  // Flatten the runway island's strip so the mail plane can actually land on it.
  const rx = Math.abs(x - RUNWAY.x);
  const rz = z < RUNWAY.zNear + 160 && z > RUNWAY.zFar - 160;
  if (rz && rx < 320) {
    const t = Math.min(1, Math.max(0, (320 - rx) / 170));
    h = h * (1 - t) + RUNWAY.y * t;
  }
  return h;
}

export function isRunwaySurface(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth && z <= RUNWAY.zNear && z >= RUNWAY.zFar;
}

// Cabins of both villages, generated once: position, size, roof colour, lit windows.
export const CABINS = [];
for (const v of VILLAGES) {
  for (let i = 0; i < 16; i++) {
    const a = hash2(i, v.x) * Math.PI * 2;
    const r = 40 + hash2(v.z, i) * 210;
    const x = v.x + Math.cos(a) * r;
    const z = v.z + Math.sin(a) * r * 0.8;
    const y = terrainHeight(x, z);
    if (y < 6) continue;
    CABINS.push({
      x, y, z, w: 22 + hash2(i, 7) * 16, h: 13 + hash2(i, 9) * 9,
      roof: ['#b23a2e', '#2e6f8e', '#e08a2e', '#3f7d4e'][i % 4],
      lit: hash2(i, 13) > 0.25,
    });
  }
}

// Hangar + fuel drums beside the runway, and the lighthouse on its point.
export const HANGAR = { x: 185, z: -5980, w: 76, h: 27, d: 62 };
export function lighthouseBaseY() { return Math.max(4, terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z)); }

// Ice floes drift on the sea between islands: a tile is icy by hash, never by time.
export function iceAmount(tileX, tileZ) {
  const h = hash2(tileX * 3, tileZ * 5);
  return h > 0.74 ? (h - 0.74) / 0.26 : 0;
}

// Pine trees stand on the lower snow slopes; returns 0..1 density for a tile.
export function pineDensity(x, z, h) {
  if (h < 10 || h > 78) return 0;
  return hash2(Math.round(x / 140), Math.round(z / 140)) > 0.45 ? 1 : 0;
}
