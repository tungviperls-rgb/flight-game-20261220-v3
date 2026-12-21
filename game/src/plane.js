// The mail plane itself: a big red ski-plane in chase view, and a lit
// instrument cockpit when the pilot presses C.
import { PALETTE } from './config.js';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Chase view: the plane fills the lower centre of the frame, banking with roll.
export function drawPlaneChase(ctx, state, width, height, now) {
  const cx = width / 2 + Math.sin(state.roll) * 26;
  const cy = height * 0.68 + state.pitch * 90 + Math.sin(now * 2.1) * 3;
  const s = Math.min(width, height) / 620; // overall scale, plane ~520px wide at 720p
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.88);
  ctx.scale(s, s);

  // Soft shadow blob is skipped in the air; exhaust puffs trail behind instead.
  for (let i = 0; i < 5; i++) {
    const t = (now * 1.6 + i / 5) % 1;
    ctx.fillStyle = `rgba(240,248,255,${0.30 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(-46 - t * 60, 34 + t * 46, 7 + t * 17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizontal tailplane behind the wing.
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(-118, 58); ctx.lineTo(118, 58); ctx.lineTo(88, 84); ctx.lineTo(-88, 84);
  ctx.closePath(); ctx.fill();

  // Main wing: broad cream wing with red tips, seen from behind-above.
  const wing = ctx.createLinearGradient(-270, 0, 270, 0);
  wing.addColorStop(0, PALETTE.planeRed);
  wing.addColorStop(0.14, PALETTE.planeCream);
  wing.addColorStop(0.5, '#fffaf0');
  wing.addColorStop(0.86, PALETTE.planeCream);
  wing.addColorStop(1, PALETTE.planeRed);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-272, -6); ctx.quadraticCurveTo(-280, 26, -238, 34);
  ctx.lineTo(-52, 22); ctx.lineTo(52, 22); ctx.lineTo(238, 34);
  ctx.quadraticCurveTo(280, 26, 272, -6);
  ctx.quadraticCurveTo(140, -30, 0, -30);
  ctx.quadraticCurveTo(-140, -30, -272, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(124,29,22,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  // Wing ribs and registration letters.
  ctx.strokeStyle = 'rgba(160,120,70,0.35)'; ctx.lineWidth = 1.6;
  for (const x of [-210, -160, -110, 110, 160, 210]) {
    ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x * 0.94, 26); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.planeDark;
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POST', -158, 16);
  ctx.fillText('MAIL', 158, 16);

  // Navigation lights: red left, green right, white tail strobe.
  const blink = Math.sin(now * 6) > 0.55;
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath(); ctx.arc(-268, 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3dff7a';
  ctx.beginPath(); ctx.arc(268, 12, 7, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 82, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage from tail (near camera) tapering to the nose and propeller.
  const body = ctx.createLinearGradient(0, -95, 0, 95);
  body.addColorStop(0, '#e8553f');
  body.addColorStop(0.55, PALETTE.planeRed);
  body.addColorStop(1, PALETTE.planeDark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-40, 88);
  ctx.quadraticCurveTo(-52, 10, -34, -52);
  ctx.quadraticCurveTo(-20, -96, 0, -98);
  ctx.quadraticCurveTo(20, -96, 34, -52);
  ctx.quadraticCurveTo(52, 10, 40, 88);
  ctx.quadraticCurveTo(0, 104, -40, 88);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,16,10,0.5)'; ctx.stroke();
  // Cream cheatline down the spine.
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath();
  ctx.moveTo(-9, 92); ctx.quadraticCurveTo(-13, 0, -6, -70);
  ctx.lineTo(6, -70); ctx.quadraticCurveTo(13, 0, 9, 92);
  ctx.quadraticCurveTo(0, 98, -9, 92);
  ctx.closePath(); ctx.fill();

  // Glass canopy with a dawn glint.
  const glass = ctx.createLinearGradient(-30, -70, 30, -6);
  glass.addColorStop(0, '#bfeaff');
  glass.addColorStop(0.5, '#3d7ea6');
  glass.addColorStop(1, '#173d57');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.quadraticCurveTo(-34, -58, 0, -66);
  ctx.quadraticCurveTo(34, -58, 30, -2);
  ctx.quadraticCurveTo(0, 12, -30, -2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-13, -44, 7, 15, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Pilot's helmet silhouette inside the glass.
  ctx.fillStyle = '#5b3418';
  ctx.beginPath(); ctx.arc(0, -26, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c894';
  ctx.beginPath(); ctx.arc(0, -22, 8.5, 0, Math.PI * 2); ctx.fill();

  // Mail sacks strapped behind the canopy.
  for (const [x, y, r] of [[-30, 34, 17], [30, 34, 17], [0, 48, 19]]) {
    ctx.fillStyle = '#c98d4b';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
    ctx.fillStyle = '#7a4a1e';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('✉', x, y + 12);
  }

  // Vertical fin at the tail, nearest the camera, with its envelope emblem.
  ctx.fillStyle = PALETTE.planeDark;
  ctx.beginPath();
  ctx.moveTo(-15, 96); ctx.lineTo(-4, 8); ctx.lineTo(24, 96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.planeCream;
  ctx.save();
  ctx.translate(3, 58); ctx.rotate(0.08);
  ctx.fillRect(-12, -8, 24, 16);
  ctx.strokeStyle = PALETTE.planeRed; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(0, 2); ctx.lineTo(12, -8); ctx.stroke();
  ctx.restore();

  // Skis under the fuselage, ready for the ice runway.
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26, 66); ctx.lineTo(side * 44, 104);
    ctx.moveTo(side * 26, 30); ctx.lineTo(side * 44, 104);
    ctx.stroke();
    ctx.fillStyle = '#8e4a34';
    rounded(ctx, side * 44 - 34, 102, 68, 9, 4); ctx.fill();
  }

  // Propeller: translucent blur disc + two blades + spinner at the nose.
  ctx.save();
  ctx.translate(0, -100);
  ctx.fillStyle = 'rgba(230,244,255,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 30, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(Math.sin(state.propAngle) * 0.24);
  ctx.fillStyle = 'rgba(58,38,24,0.85)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 46, 0, 42, 8, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ringGold;
    ctx.beginPath(); ctx.ellipse(side * 82, side * -5, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(58,38,24,0.85)';
  }
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.restore();
}

// Cockpit view: window frame, nose + prop ahead, and a row of lit gauges.
export function drawCockpit(ctx, state, width, height, now, gauges) {
  const cx = width / 2;
  // Nose and spinning prop over the dashboard.
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(cx - 88, height * 0.78);
  ctx.quadraticCurveTo(cx - 44, height * 0.63, cx, height * 0.615);
  ctx.quadraticCurveTo(cx + 44, height * 0.63, cx + 88, height * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(230,244,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.605, 118, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, height * 0.605);
  ctx.rotate(Math.sin(state.propAngle) * 0.3);
  ctx.fillStyle = 'rgba(58,38,24,0.8)';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 60, 0, 56, 9, side * 0.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Dashboard slab with a stitched leather top edge.
  const dashY = height * 0.74;
  const dash = ctx.createLinearGradient(0, dashY, 0, height);
  dash.addColorStop(0, '#2b1d12');
  dash.addColorStop(0.12, '#17110c');
  dash.addColorStop(1, '#0a0806');
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, dashY + 46);
  ctx.quadraticCurveTo(cx, dashY - 34, width, dashY + 46);
  ctx.lineTo(width, height);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 52);
  ctx.quadraticCurveTo(cx, dashY - 26, width, dashY + 52);
  ctx.stroke();

  // Window pillars framing the view.
  ctx.fillStyle = '#17110c';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * width * 0.5, 0);
    ctx.lineTo(cx + side * width * 0.40, 0);
    ctx.lineTo(cx + side * width * 0.47, dashY + 60);
    ctx.lineTo(cx + side * width * 0.5, dashY + 60);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(0, 0, width, 26);

  // Lit gauges: airspeed, artificial horizon, altimeter, compass.
  drawGauge(ctx, cx - 300, dashY + 92, 62, 'KNOTS', gauges.knots, 0, 180);
  drawHorizon(ctx, cx - 105, dashY + 92, 66, state);
  drawGauge(ctx, cx + 105, dashY + 92, 62, 'ALT FT', gauges.altFt, 0, 3000);
  drawCompass(ctx, cx + 300, dashY + 92, 62, gauges.headingDeg);
  // Amber panel lamps.
  for (let i = 0; i < 7; i++) {
    const x = cx - 180 + i * 60;
    ctx.fillStyle = i === 3 && Math.sin(now * 5) > 0 ? '#ff5c3d' : '#ffb84d';
    ctx.beginPath(); ctx.arc(x, dashY + 26, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,110,0.25)';
    ctx.beginPath(); ctx.arc(x, dashY + 26, 11, 0, Math.PI * 2); ctx.fill();
  }
  // Yoke in front of the pilot.
  ctx.strokeStyle = '#0d0a07'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 92, height - 26);
  ctx.quadraticCurveTo(cx, height - 96, cx + 92, height - 26);
  ctx.stroke();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - 92, height - 26);
  ctx.quadraticCurveTo(cx, height - 96, cx + 92, height - 26);
  ctx.stroke();
}

function gaugeFace(ctx, x, y, r, label) {
  ctx.fillStyle = '#10161c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `700 ${Math.round(r * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.52);
}

function drawGauge(ctx, x, y, r, label, value, min, max) {
  gaugeFace(ctx, x, y, r, label);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const a = Math.PI * 0.75 + t * Math.PI * 1.5;
  ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.font = `800 ${Math.round(r * 0.34)}px system-ui, sans-serif`;
  ctx.fillText(String(Math.round(value)), x, y - r * 0.34);
}

function drawHorizon(ctx, x, y, r, state) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-state.roll);
  const pitchPx = state.pitch * r * 1.1;
  ctx.fillStyle = '#3d8fc4';
  ctx.fillRect(-r * 1.4, -r * 1.4 + pitchPx, r * 2.8, r * 1.4);
  ctx.fillStyle = '#e9f4fb';
  ctx.fillRect(-r * 1.4, pitchPx, r * 2.8, r * 1.4);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  for (const off of [-0.45, -0.22, 0.22, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, pitchPx + off * r);
    ctx.lineTo(r * 0.34, pitchPx + off * r);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x - r * 0.18, y);
  ctx.lineTo(x, y + r * 0.14); ctx.lineTo(x + r * 0.18, y); ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
}

function drawCompass(ctx, x, y, r, headingDeg) {
  gaugeFace(ctx, x, y, r, '');
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  ctx.font = `800 ${Math.round(r * 0.3)}px system-ui, sans-serif`;
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 - headingDeg) * Math.PI / 180 - Math.PI / 2;
    ctx.fillStyle = i === 0 ? '#ff7a5c' : '#e8f4ff';
    ctx.fillText(names[i], x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68 + r * 0.1);
  }
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.moveTo(x - 8, y - r * 0.98); ctx.lineTo(x + 8, y - r * 0.98); ctx.lineTo(x, y - r * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `800 ${Math.round(r * 0.34)}px system-ui, sans-serif`;
  ctx.fillText(`${String(Math.round(headingDeg)).padStart(3, '0')}°`, x, y + r * 0.12);
}
