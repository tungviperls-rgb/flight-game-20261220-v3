// HUD and screens: heading tape, ALT/SPD readouts, score, target arrow,
// title card and the end-of-run report. Big type, readable at a glance.
import { PALETTE, PLANE, RINGS, RUN } from './config.js';
import { targetPoint, gradeFor } from './flight.js';

export function headingDegrees(state) {
  return ((state.heading * 180 / Math.PI) % 360 + 360) % 360;
}
export function altitudeFeet(state) { return Math.max(0, Math.round(state.y * 3.28)); }
export function speedKnots(state) { return Math.round(state.speed * 1.94); }

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

function label(ctx, text, x, y, size, colour = PALETTE.hudDim, align = 'left', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, state, width, height, now) {
  const hdg = headingDegrees(state);

  // Heading tape across the top centre.
  const tapeW = 380, tapeX = width / 2 - tapeW / 2;
  panel(ctx, tapeX, 14, tapeW, 52);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(tapeX, 14, tapeW, 52, 12); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 5) {
    const deg = ((Math.round(hdg / 5) * 5 + d) % 360 + 360) % 360;
    const x = width / 2 + (deg - hdg + (Math.abs(deg - hdg) > 180 ? (deg > hdg ? -360 : 360) : 0)) * 3.1;
    if (x < tapeX + 6 || x > tapeX + tapeW - 6) continue;
    ctx.strokeStyle = PALETTE.hudDim; ctx.lineWidth = deg % 45 === 0 ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x, deg % 45 === 0 ? 38 : 45); ctx.stroke();
    if (names[deg]) label(ctx, names[deg], x, 34, 17, deg === 0 ? PALETTE.warn : PALETTE.hudInk, 'center', 800);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 9, 14); ctx.lineTo(width / 2 + 9, 14); ctx.lineTo(width / 2, 28);
  ctx.closePath(); ctx.fill();
  label(ctx, `HDG ${String(Math.round(hdg)).padStart(3, '0')}°`, width / 2, 86, 19, PALETTE.hudInk, 'center', 800);

  // Score / rings / clock, top left.
  panel(ctx, 16, 14, 248, 96);
  label(ctx, 'SCORE', 32, 40, 15);
  label(ctx, String(state.score).padStart(6, '0'), 32, 72, 34, '#ffffff', 'left', 800);
  label(ctx, `RINGS ${state.ringsDone}/${RINGS.length}   ✉ ${state.mailDelivered}`, 32, 98, 16, PALETTE.hudInk);
  const mins = Math.floor(state.timeLeft / 60), secs = Math.floor(state.timeLeft % 60);
  panel(ctx, width - 176, 14, 160, 62);
  label(ctx, 'DAWN LEFT', width - 160, 38, 14);
  label(ctx, `${mins}:${String(secs).padStart(2, '0')}`, width - 160, 68, 30,
    state.timeLeft < 30 ? PALETTE.warn : '#ffffff', 'left', 800);

  // Altitude tape, left edge; speed tape, right edge.
  drawTape(ctx, 16, height * 0.30, 'ALT', altitudeFeet(state), 'FT', 0, 2100, 250);
  drawTape(ctx, width - 116, height * 0.30, 'SPD', speedKnots(state), 'KT', 0, 180, 20);

  // Throttle + parcels, bottom left; controls hint, bottom right.
  panel(ctx, 16, height - 86, 250, 70);
  label(ctx, 'THROTTLE  SHIFT / CTRL', 30, height - 58, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(30, height - 48, 222, 16, 8); ctx.fill();
  const thGrad = ctx.createLinearGradient(30, 0, 252, 0);
  thGrad.addColorStop(0, '#3dff7a'); thGrad.addColorStop(0.75, PALETTE.amber); thGrad.addColorStop(1, PALETTE.warn);
  ctx.fillStyle = thGrad;
  ctx.beginPath(); ctx.roundRect(30, height - 48, 222 * state.throttle, 16, 8); ctx.fill();
  label(ctx, `MAIL SACKS ${'✉'.repeat(state.parcels)}${'·'.repeat(RUN.parcels - state.parcels)}  [SPACE] DROP`,
    30, height - 21, 14, PALETTE.hudInk);
  label(ctx, 'MOUSE / ←↑↓→ steer · C cockpit · P pause', width - 16, height - 20, 15, PALETTE.hudDim, 'right');

  // Target arrow + distance under the heading tape.
  const target = targetPoint(state);
  const dx = target.x - state.x, dz = target.z - state.z;
  const dist = Math.round(Math.hypot(dx, dz));
  const bearing = Math.atan2(dx, -dz);
  let rel = bearing - state.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const ax = width / 2, ay = 122;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(rel);
  ctx.fillStyle = PALETTE.ringGold;
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(0, 4); ctx.lineTo(-11, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, `${target.label} · ${dist} m`, ax, ay + 40, 18, '#fff3d6', 'center', 800);

  // Centre reticle.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  const cy = height * 0.46;
  ctx.beginPath();
  ctx.arc(width / 2, cy, 17, 0, Math.PI * 2);
  ctx.moveTo(width / 2 - 34, cy); ctx.lineTo(width / 2 - 22, cy);
  ctx.moveTo(width / 2 + 22, cy); ctx.lineTo(width / 2 + 34, cy);
  ctx.stroke();

  if (state.speed < PLANE.stallSpeed && state.phase === 'flying' && Math.sin(now * 7) > -0.2) {
    label(ctx, '⚠ STALL — NOSE DOWN, ADD POWER', width / 2, height * 0.265, 27, PALETTE.warn, 'center', 900);
  }
  if (state.message && now < state.messageUntil) {
    const alpha = Math.min(1, (state.messageUntil - now) / 0.5);
    ctx.globalAlpha = alpha;
    label(ctx, state.message, width / 2, height * 0.325, state.message.length > 34 ? 27 : 34, '#ffffff', 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (state.ringFlash > 0) {
    ctx.strokeStyle = `rgba(125,255,176,${state.ringFlash * 0.8})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(width / 2, cy, 60 + (1 - state.ringFlash) * 130, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTape(ctx, x, y, title, value, unit, min, max, step) {
  const h = 240;
  panel(ctx, x, y, 100, h);
  label(ctx, title, x + 50, y + 28, 17, PALETTE.hudDim, 'center', 800);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y + 36, 100, h - 88, 8); ctx.clip();
  const pxPerUnit = (h - 88) / (step * 4);
  const first = Math.floor((value - step * 2) / step) * step;
  for (let v = first; v <= value + step * 2; v += step) {
    if (v < min || v > max) continue;
    const yy = y + 36 + (h - 88) / 2 - (v - value) * pxPerUnit;
    ctx.strokeStyle = PALETTE.hudDim; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 26, yy); ctx.stroke();
    label(ctx, String(v), x + 60, yy + 6, 16, PALETTE.hudInk, 'center', 700);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 36 + (h - 88) / 2 - 9);
  ctx.lineTo(x + 18, y + 36 + (h - 88) / 2);
  ctx.lineTo(x + 2, y + 36 + (h - 88) / 2 + 9);
  ctx.closePath(); ctx.fill();
  label(ctx, `${value} ${unit}`, x + 50, y + h - 18, 24, '#ffffff', 'center', 900);
}

export function drawTitle(ctx, state, width, height, now) {
  ctx.fillStyle = 'rgba(5,26,44,0.34)';
  ctx.fillRect(0, 0, width, height);
  const cx = width / 2;
  label(ctx, '✉  AURORA POST  ✉', cx, height * 0.20, 74, '#ffffff', 'center', 900);
  label(ctx, 'Fly the dawn mail over the snow archipelago', cx, height * 0.20 + 46, 26, '#dff3ff', 'center', 700);
  const lines = [
    'Thread 8 golden rings between the islands, drop mail on the glowing pads,',
    'then land on the ice runway before the dawn runs out.',
    '',
    'MOUSE or ARROW KEYS / WASD — steer        SHIFT / CTRL — throttle',
    'SPACE — drop a mail sack        C — cockpit view        P — pause',
  ];
  lines.forEach((line, i) => label(ctx, line, cx, height * 0.38 + i * 34, 21, '#eaf7ff', 'center', 650));
  if (Math.sin(now * 3.4) > -0.35) {
    panel(ctx, cx - 210, height * 0.68, 420, 62);
    label(ctx, 'CLICK OR PRESS ENTER TO TAKE OFF', cx, height * 0.68 + 41, 23, PALETTE.ringNext, 'center', 900);
  }
}

export function drawEnd(ctx, state, width, height) {
  ctx.fillStyle = 'rgba(5,26,44,0.55)';
  ctx.fillRect(0, 0, width, height);
  const cx = width / 2;
  const headline = {
    landed: 'MAIL DELIVERED!', crashed: 'DOWN IN THE SNOW', timeout: 'THE DAWN RAN OUT',
  }[state.phase] || 'FLIGHT OVER';
  label(ctx, headline, cx, height * 0.24, 62, '#ffffff', 'center', 900);
  label(ctx, gradeFor(state), cx, height * 0.24 + 52, 30, PALETTE.ringNext, 'center', 800);
  const rows = [
    ['Golden rings', `${state.ringsDone} / ${RINGS.length}`],
    ['Mail sacks delivered', `${state.mailDelivered} / ${RUN.parcels}`],
    ['Flight time', `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`],
    ['FINAL SCORE', String(state.score)],
  ];
  rows.forEach(([k, v], i) => {
    label(ctx, k, cx - 190, height * 0.42 + i * 44, 24, PALETTE.hudDim, 'left', 700);
    label(ctx, v, cx + 190, height * 0.42 + i * 44, 24, '#ffffff', 'right', 900);
  });
  panel(ctx, cx - 190, height * 0.74, 380, 58);
  label(ctx, 'PRESS R TO FLY AGAIN', cx, height * 0.74 + 38, 23, PALETTE.ringNext, 'center', 900);
}

export function drawPaused(ctx, width, height) {
  ctx.fillStyle = 'rgba(5,26,44,0.5)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'PAUSED', width / 2, height / 2, 56, '#ffffff', 'center', 900);
  label(ctx, 'Press P to keep flying', width / 2, height / 2 + 44, 22, '#dff3ff', 'center', 700);
}
