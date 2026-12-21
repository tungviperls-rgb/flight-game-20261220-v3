// Pseudo-3D renderer: dawn sky, aurora, projected snow-island tiles, rings,
// villages, lighthouse, runway. Plain canvas 2D, no library, no network.
import { PALETTE, RINGS, RING_RADIUS, RUNWAY, VILLAGES, LIGHTHOUSE, VIEW } from './config.js';
import { terrainHeight, iceAmount, pineDensity, hash2, CABINS, HANGAR, lighthouseBaseY } from './world.js';
import { nextRing } from './flight.js';

// Camera basis from heading/pitch; roll is applied as a screen rotation.
export function makeCamera(state, width, height) {
  const h = state.heading, p = state.pitch * 0.72;
  const fwd = [Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)];
  const right = [Math.cos(h), 0, Math.sin(h)];
  const up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ];
  const back = state.camera === 'cockpit' ? 0 : 46;
  const lift = state.camera === 'cockpit' ? 5 : 15;
  const cam = [
    state.x - Math.sin(h) * back,
    state.y + lift,
    state.z + Math.cos(h) * back,
  ];
  const cx = width / 2, cy = height * VIEW.horizon;
  const focal = VIEW.focal * (height / VIEW.height);
  const roll = -state.roll * 0.82;
  const cosR = Math.cos(roll), sinR = Math.sin(roll);
  return {
    cam, fwd, right, up, cx, cy, focal,
    project(x, y, z) {
      const dx = x - cam[0], dy = y - cam[1], dz = z - cam[2];
      const cz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
      if (cz < 3) return null;
      const px = (dx * right[0] + dy * right[1] + dz * right[2]) / cz * focal;
      const py = -(dx * up[0] + dy * up[1] + dz * up[2]) / cz * focal;
      return {
        x: cx + px * cosR - py * sinR,
        y: cy + px * sinR + py * cosR,
        z: cz, scale: focal / cz,
      };
    },
  };
}

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export function drawSky(ctx, state, width, height, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  grad.addColorStop(0, PALETTE.dawnTop);
  grad.addColorStop(0.45, PALETTE.dawnMid);
  grad.addColorStop(0.82, PALETTE.dawnLow);
  grad.addColorStop(1, '#e8f6f2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Fading stars up high, fixed to the sky so they feel far away.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const sx = ((hash2(i, 3) * 1.4 - state.heading * 0.06) % 1 + 1) % 1 * width;
    const sy = hash2(i, 5) * height * 0.3;
    ctx.globalAlpha = 0.25 + hash2(i, 7) * 0.6 * (1 - sy / (height * 0.34));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Aurora ribbons: two waving translucent curtains across the dawn.
  for (const [base, amp, col, phase] of [
    [0.10, 26, PALETTE.auroraA, 0], [0.17, 34, PALETTE.auroraB, 2.1], [0.07, 18, PALETTE.auroraA, 4.2],
  ]) {
    ctx.beginPath();
    for (let x = -40; x <= width + 40; x += 32) {
      const y = height * base + Math.sin(x * 0.004 + now * 0.25 + phase) * amp
        + Math.sin(x * 0.011 - now * 0.12 + phase) * amp * 0.4;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = width + 40; x >= -40; x -= 32) {
      const y = height * base + 74 + Math.sin(x * 0.004 + now * 0.25 + phase) * amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, height * base - 20, 0, height * base + 110);
    g.addColorStop(0, col + '0.42)');
    g.addColorStop(1, col + '0)');
    ctx.fillStyle = g;
    ctx.fill();
  }

  // Low sun ahead-left of the route, with a soft halo.
  const sunX = width * (0.72 - Math.sin(state.heading) * 0.35);
  const sunY = height * 0.40 - state.pitch * 120;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,236,180,0.95)');
  halo.addColorStop(0.16, 'rgba(255,214,140,0.55)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff6da';
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();

  // Distant snow peaks on the horizon, parallaxed by heading.
  ctx.fillStyle = 'rgba(140,180,215,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.52);
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * width;
    const peak = hash2(i + Math.floor(state.heading * 4), 21);
    ctx.lineTo(x, height * (0.52 - peak * 0.13));
    ctx.lineTo(x + width / 48, height * 0.52);
  }
  ctx.lineTo(width, height); ctx.lineTo(0, height);
  ctx.closePath(); ctx.fill();
}

const TILE = 150, RANGE = 13; // tiles each way from the camera

export function drawTerrain(ctx, cam, state, width, height) {
  const baseX = Math.round(cam.cam[0] / TILE) * TILE;
  const baseZ = Math.round(cam.cam[2] / TILE) * TILE;
  const quads = [];
  for (let iz = -RANGE; iz <= RANGE; iz++) {
    for (let ix = -RANGE; ix <= RANGE; ix++) {
      const x0 = baseX + ix * TILE, z0 = baseZ + iz * TILE;
      const corners = [
        [x0, z0], [x0 + TILE, z0], [x0 + TILE, z0 + TILE], [x0, z0 + TILE],
      ].map(([x, z]) => {
        const h = terrainHeight(x, z);
        return { x, z, h, p: cam.project(x, Math.max(0, h), z) };
      });
      if (corners.some((c) => !c.p)) continue;
      const dist = Math.hypot(x0 + TILE / 2 - cam.cam[0], z0 + TILE / 2 - cam.cam[2]);
      quads.push({ corners, dist, ix: Math.round(x0 / TILE), iz: Math.round(z0 / TILE) });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  const pines = [];
  for (const q of quads) {
    const avgH = q.corners.reduce((s, c) => s + c.h, 0) / 4;
    const maxH = Math.max(...q.corners.map((c) => c.h));
    const fog = Math.min(0.55, q.dist / 3400);
    let colour;
    if (maxH <= 1.5) {
      const ice = iceAmount(q.ix, q.iz);
      colour = ice > 0.72 ? PALETTE.seaIce : ice > 0.3 ? mix(PALETTE.seaMid, PALETTE.iceEdge, ice)
        : (hash2(q.ix, q.iz) > 0.5 ? PALETTE.seaMid : PALETTE.seaDeep);
    } else if (avgH < 9) colour = mix(PALETTE.iceEdge, PALETTE.snowShade, 0.5);
    else if (avgH < 42) colour = mix(PALETTE.snowShade, PALETTE.snow, avgH / 42);
    else colour = mix(PALETTE.snow, '#ffffff', Math.min(1, (avgH - 42) / 90));
    ctx.beginPath();
    q.corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.p.x, c.p.y) : ctx.lineTo(c.p.x, c.p.y)));
    ctx.closePath();
    ctx.fillStyle = mix(colour.startsWith('#') ? colour : '#7fb6cc', '#cfe6f2', fog);
    if (!colour.startsWith('#')) ctx.fillStyle = colour;
    ctx.fill();
    // Sunlit edge on raised tiles sells the relief at a glance.
    if (maxH > 12 && q.dist < 1700) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (q.dist < 1250 && pineDensity(q.corners[0].x, q.corners[0].z, avgH)) {
      pines.push({ x: q.corners[0].x + 60, z: q.corners[0].z + 70, h: avgH, dist: q.dist, seed: q.ix * 31 + q.iz });
    }
  }
  // Pine forests: dark triangles with snowy tips on the lower slopes.
  pines.sort((a, b) => b.dist - a.dist);
  for (const pine of pines) {
    for (let k = 0; k < 3; k++) {
      const ox = (hash2(pine.seed, k) - 0.5) * 110;
      const oz = (hash2(k, pine.seed) - 0.5) * 110;
      const x = pine.x + ox, z = pine.z + oz;
      const groundY = Math.max(0, terrainHeight(x, z));
      const base = cam.project(x, groundY, z);
      const top = cam.project(x, groundY + 17, z);
      if (!base || !top) continue;
      const w = Math.max(1.5, base.scale * 7);
      ctx.fillStyle = PALETTE.pine;
      ctx.beginPath();
      ctx.moveTo(base.x - w, base.y); ctx.lineTo(top.x, top.y); ctx.lineTo(base.x + w, base.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(top.x - w * 0.32, top.y + (base.y - top.y) * 0.34);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(top.x + w * 0.32, top.y + (base.y - top.y) * 0.34);
      ctx.closePath(); ctx.fill();
    }
  }
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawRunway(ctx, cam, now) {
  const y = RUNWAY.y + 2.5;
  const corners = [
    [RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zNear], [RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zNear],
    [RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zFar], [RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zFar],
  ].map(([x, z]) => cam.project(x, y, z));
  if (corners.some((p) => !p)) return;
  poly(ctx, corners, '#2c4055');
  // White edge lines so the strip reads against the snow at a glance.
  ctx.strokeStyle = '#f5fbff';
  ctx.lineWidth = 3;
  for (const side of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(corners[side].x, corners[side].y);
    ctx.lineTo(corners[3 - side].x, corners[3 - side].y);
    ctx.stroke();
  }
  // Approach lights on the centreline, leading the pilot in from the sea.
  for (let z = RUNWAY.zNear + 90; z <= RUNWAY.zNear + 450; z += 90) {
    const p = cam.project(RUNWAY.x, y + 4, z);
    if (!p) continue;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.scale * 2.2), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,184,77,0.3)';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, p.scale * 5), 0, Math.PI * 2); ctx.fill();
  }
  // Centreline dashes and threshold bars.
  ctx.fillStyle = '#f5fbff';
  for (let z = RUNWAY.zNear - 40; z > RUNWAY.zFar + 30; z -= 90) {
    const a = cam.project(RUNWAY.x - 2.4, y + 0.4, z);
    const b = cam.project(RUNWAY.x + 2.4, y + 0.4, z);
    const c = cam.project(RUNWAY.x + 2.4, y + 0.4, z - 42);
    const d = cam.project(RUNWAY.x - 2.4, y + 0.4, z - 42);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f5fbff');
  }
  // Edge lights: amber dots guiding the final approach.
  for (let z = RUNWAY.zNear; z >= RUNWAY.zFar; z -= 100) {
    for (const side of [-1, 1]) {
      const p = cam.project(RUNWAY.x + side * (RUNWAY.halfWidth + 7), y + 3, z);
      if (!p) continue;
      const r = Math.max(1.6, p.scale * 1.7);
      ctx.fillStyle = Math.floor(now * 2 + z / 100) % 2 ? PALETTE.amber : '#fff0c0';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Hangar beside the strip.
  drawBox(ctx, cam, HANGAR.x, RUNWAY.y, HANGAR.z, HANGAR.w, HANGAR.h, HANGAR.d, '#8e4a34', '#5d2d1f');
}

export function drawBox(ctx, cam, x, y, z, w, h, d, wall, roof) {
  const c = [
    [x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2],
  ].map(([px, py, pz]) => cam.project(px, py, pz));
  const t = [
    [x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2],
    [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2],
  ].map(([px, py, pz]) => cam.project(px, py, pz));
  if ([...c, ...t].some((p) => !p)) return;
  poly(ctx, [c[3], c[2], t[2], t[3]], wall);           // south face, toward the pilot
  poly(ctx, [c[1], c[2], t[2], t[1]], mix('#000000', wall, 0.72)); // east face, shaded
  const ridgeL = cam.project(x - w / 2, y + h + h * 0.45, z);
  const ridgeR = cam.project(x + w / 2, y + h + h * 0.45, z);
  if (ridgeL && ridgeR) {
    poly(ctx, [t[3], t[2], ridgeR, ridgeL], roof);
    poly(ctx, [t[3], ridgeL, t[0]], '#f4f9ff');
  }
}

export function drawVillages(ctx, cam, now, state) {
  for (const cabin of CABINS) {
    if (state && Math.hypot(cabin.x - state.x, cabin.z - state.z) > 1900) continue;
    drawBox(ctx, cam, cabin.x, cabin.y, cabin.z, cabin.w, cabin.h, cabin.w * 0.8, '#7a5230', cabin.roof);
    if (cabin.lit) {
      const win = cam.project(cabin.x, cabin.y + cabin.h * 0.5, cabin.z + cabin.w * 0.42);
      if (win) {
        ctx.fillStyle = '#ffd98a';
        const s = Math.max(1.4, win.scale * 2.6);
        ctx.fillRect(win.x - s / 2, win.y - s / 2, s, s);
      }
    }
  }
  // Glowing mail-drop pads with a pulsing ring and a light pillar.
  for (const v of VILLAGES) {
    if (state && Math.hypot(v.padX - state.x, v.padZ - state.z) > 2100) continue;
    const gy = Math.max(0, terrainHeight(v.padX, v.padZ));
    const centre = cam.project(v.padX, gy + 2, v.padZ);
    if (!centre) continue;
    const top = cam.project(v.padX, gy + 150, v.padZ);
    if (top) {
      ctx.strokeStyle = 'rgba(255,200,80,0.35)';
      ctx.lineWidth = Math.max(2, centre.scale * 5);
      ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.ringGold;
    ctx.lineWidth = Math.max(2, centre.scale * 3);
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, centre.scale * 46, centre.scale * 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = `700 ${Math.max(11, centre.scale * 13)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('MAIL DROP', centre.x, centre.y - centre.scale * 22);
  }
}

export function drawLighthouse(ctx, cam, now) {
  const baseY = lighthouseBaseY();
  const base = cam.project(LIGHTHOUSE.x, baseY, LIGHTHOUSE.z);
  const top = cam.project(LIGHTHOUSE.x, baseY + 64, LIGHTHOUSE.z);
  if (!base || !top) return;
  const w = Math.max(3, base.scale * 11);
  for (let i = 0; i < 5; i++) {
    const y0 = base.y + (top.y - base.y) * (i / 5);
    const y1 = base.y + (top.y - base.y) * ((i + 1) / 5);
    const w0 = w * (1 - i * 0.09), w1 = w * (1 - (i + 1) * 0.09);
    ctx.fillStyle = i % 2 ? '#f4f9ff' : '#d63b2f';
    ctx.beginPath();
    ctx.moveTo(base.x - w0, y0); ctx.lineTo(base.x + w0, y0);
    ctx.lineTo(base.x + w1, y1); ctx.lineTo(base.x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  // Rotating beam sweeping the frozen sea.
  const ang = now * 0.7;
  const beamEnd = cam.project(
    LIGHTHOUSE.x + Math.sin(ang) * 520, baseY + 40, LIGHTHOUSE.z - Math.cos(ang) * 520);
  if (beamEnd) {
    const g = ctx.createLinearGradient(top.x, top.y, beamEnd.x, beamEnd.y);
    g.addColorStop(0, 'rgba(255,240,180,0.5)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(3, base.scale * 9);
    ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(beamEnd.x, beamEnd.y); ctx.stroke();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(3, base.scale * 5), 0, Math.PI * 2); ctx.fill();
}

export function drawRings(ctx, cam, state, now) {
  const target = nextRing(state);
  const ordered = RINGS.map((ring, i) => ({ ring, i }))
    .filter(({ i }) => i >= state.ringsDone - 1 && i <= state.ringsDone + 2)
    .sort((a, b) => Math.hypot(b.ring.x - state.x, b.ring.z - state.z)
      - Math.hypot(a.ring.x - state.x, a.ring.z - state.z));
  for (const { ring, i } of ordered) {
    const done = i < state.ringsDone;
    const isNext = ring === target;
    const points = [];
    for (let a = 0; a <= 28; a++) {
      const t = (a / 28) * Math.PI * 2;
      const p = cam.project(ring.x + Math.cos(t) * RING_RADIUS, ring.y + Math.sin(t) * RING_RADIUS, ring.z);
      if (p) points.push(p);
    }
    if (points.length < 8) continue;
    const scale = points[0].scale;
    if (isNext) {
      // Light pillar down to the sea + pulsing halo so the target reads instantly.
      const foot = cam.project(ring.x, 0, ring.z);
      const centre = cam.project(ring.x, ring.y, ring.z);
      if (foot && centre) {
        ctx.strokeStyle = 'rgba(255,210,90,0.30)';
        ctx.lineWidth = Math.max(3, scale * 7);
        ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(foot.x, foot.y); ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,226,122,${0.35 + 0.25 * Math.sin(now * 4)})`;
      ctx.lineWidth = Math.max(6, scale * 13);
      ctx.beginPath();
      points.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
    ctx.strokeStyle = done ? PALETTE.ringDone : isNext ? PALETTE.ringNext : 'rgba(255,197,61,0.75)';
    ctx.lineWidth = Math.max(2.5, scale * (isNext ? 6.5 : 4.5));
    ctx.beginPath();
    points.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    // Pennant flags around the rim, alternating red and cream.
    for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2 + 0.4;
      const p = cam.project(ring.x + Math.cos(t) * RING_RADIUS, ring.y + Math.sin(t) * RING_RADIUS, ring.z);
      if (!p) continue;
      const s = Math.max(2, scale * 7);
      ctx.fillStyle = a % 2 ? PALETTE.planeRed : PALETTE.planeCream;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + s, p.y + s * 0.4); ctx.lineTo(p.x, p.y + s * 0.8);
      ctx.closePath(); ctx.fill();
    }
    if (isNext) {
      const centre = cam.project(ring.x, ring.y + RING_RADIUS + 26, ring.z);
      if (centre) {
        ctx.fillStyle = '#fff3d6';
        ctx.font = `800 ${Math.max(13, scale * 20)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`▼ RING ${i + 1}`, centre.x, centre.y);
      }
    }
  }
}

export function drawParcels(ctx, cam, state) {
  for (const p of state.dropped) {
    const s = cam.project(p.x, p.y, p.z);
    if (!s) continue;
    const size = Math.max(3, s.scale * 6);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(p.landed ? 0 : Math.sin(p.spin) * 0.5);
    ctx.fillStyle = '#c98d4b';
    ctx.fillRect(-size / 2, -size / 2, size, size * 0.78);
    ctx.strokeStyle = '#7a4a1e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-size / 2, -size / 2, size, size * 0.78);
    ctx.beginPath();
    ctx.moveTo(-size / 2, 0); ctx.lineTo(size / 2, 0);
    ctx.moveTo(0, -size / 2); ctx.lineTo(0, size * 0.28);
    ctx.stroke();
    if (!p.landed) { // little red parachute canopy
      ctx.fillStyle = PALETTE.planeRed;
      ctx.beginPath();
      ctx.arc(0, -size * 0.9, size * 0.85, Math.PI, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

// Drifting snow streaks near the plane sell the speed.
export function drawSnowStreaks(ctx, state, width, height, now) {
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  const speedFactor = state.speed / 60;
  for (let i = 0; i < 46; i++) {
    const seed = hash2(i, 31);
    const x = ((seed * 1.7 + now * 0.05 * (0.4 + seed)) % 1) * width;
    const y = ((hash2(i, 37) + now * 0.11 * speedFactor * (0.5 + seed)) % 1) * height;
    const len = 8 + seed * 22 * speedFactor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.sin(state.roll) * len * 0.6, y + len);
    ctx.stroke();
  }
}
