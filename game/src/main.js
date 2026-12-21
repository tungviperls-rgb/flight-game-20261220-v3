// Aurora Post — entry point: game loop, screens, screenshot poses.
// A dawn mail flight over a snow archipelago: thread the golden rings,
// drop mail on the village pads, and land on the ice runway.
import { newRun, stepFlight, dropParcel } from './flight.js';
import {
  makeCamera, drawSky, drawTerrain, drawRunway, drawVillages,
  drawLighthouse, drawRings, drawParcels, drawSnowStreaks,
} from './render.js';
import { drawPlaneChase, drawCockpit } from './plane.js';
import { drawHud, drawTitle, drawEnd, drawPaused, headingDegrees, altitudeFeet, speedKnots } from './hud.js';
import { makeInput } from './input.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').remove();
const input = makeInput(canvas);

let state = newRun();
let paused = false;
let lastTime = performance.now();

// Screenshot poses (?shot=1..4): the real game, parked at a photogenic moment
// of the route so the maker can capture honest frames of the code running.
const shot = new URLSearchParams(location.search).get('shot');
function applyShotPose(n) {
  state.phase = 'flying';
  state.score = [0, 2400, 6900, 8600][n - 1] || 0;
  state.ringsDone = [0, 2, 6, 8][n - 1] || 0;
  state.elapsed = [18, 74, 128, 196][n - 1] || 0;
  state.timeLeft = 240 - state.elapsed;
  if (n === 1) { // cover: first ring dead ahead over the frozen sea
    Object.assign(state, { x: 0, y: 208, z: 30, heading: 0, pitch: 0.03, roll: -0.10, speed: 56, throttle: 0.66 });
  } else if (n === 2) { // cockpit: instruments lit, ring ahead between islands
    Object.assign(state, { x: 110, y: 222, z: -1310, heading: 0.05, pitch: 0.02, roll: 0.06, speed: 58, throttle: 0.7, camera: 'cockpit' });
  } else if (n === 3) { // banked over Lantern Bay, mail sack falling to the pad
    Object.assign(state, { x: 40, y: 242, z: -4120, heading: 0.30, pitch: 0.05, roll: 0.52, speed: 61, throttle: 0.72, parcels: 2, mailDelivered: 1 });
    state.dropped.push({ x: 265, y: 158, z: -4360, vx: 0, vz: 0, vy: 0, landed: false, scored: false, spin: 1.2 });
    state.message = 'MAIL AWAY!';
    state.messageUntil = 1e9;
  } else if (n === 4) { // final approach: ice runway, edge lights, lighthouse
    Object.assign(state, { x: -175, y: 132, z: -5330, heading: 0.07, pitch: -0.06, roll: 0.05, speed: 44, throttle: 0.38, mailDelivered: 2 });
    state.message = 'ALL RINGS DONE — LAND ON THE RUNWAY';
    state.messageUntil = 1e9;
  }
}
if (shot) applyShotPose(Math.min(4, Math.max(1, Number(shot) || 1)));

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function startRun() {
  state = newRun();
  state.phase = 'flying';
  paused = false;
}

function update(dt, now) {
  if (input.take('camera') && state.phase === 'flying') {
    state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  }
  if (input.take('pause') && state.phase === 'flying') paused = !paused;
  if (state.phase === 'title' && input.take('start')) startRun();
  if ((state.phase === 'landed' || state.phase === 'crashed' || state.phase === 'timeout')
      && (input.take('restart') || input.take('start'))) startRun();
  if (paused || shot) return;
  if (input.take('drop')) dropParcel(state, now);
  stepFlight(state, input.intent(), dt, now);
}

function draw(now) {
  const { width, height } = canvas;
  const cam = makeCamera(state, width, height);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 16, (Math.random() - 0.5) * state.shake * 12);
  }
  drawSky(ctx, state, width, height, now);
  drawTerrain(ctx, cam, state, width, height);
  drawRunway(ctx, cam, now);
  drawVillages(ctx, cam, now, state);
  drawLighthouse(ctx, cam, now);
  drawParcels(ctx, cam, state);
  drawRings(ctx, cam, state, now);
  if (state.camera === 'cockpit' && state.phase !== 'title') {
    drawCockpit(ctx, state, width, height, now, {
      knots: speedKnots(state), altFt: altitudeFeet(state), headingDeg: headingDegrees(state),
    });
  } else {
    drawPlaneChase(ctx, state, width, height, now);
  }
  drawSnowStreaks(ctx, state, width, height, now);
  ctx.restore();

  if (state.phase === 'title') drawTitle(ctx, state, width, height, now);
  else {
    drawHud(ctx, state, width, height, now);
    if (state.phase !== 'flying') drawEnd(ctx, state, width, height);
    else if (paused) drawPaused(ctx, width, height);
  }
}

function frame(t) {
  const dt = Math.min(0.05, (t - lastTime) / 1000);
  lastTime = t;
  const now = shot ? 42.5 : t / 1000; // fixed clock for screenshot poses
  // On the title screen the plane drifts over the islands behind the card.
  if (state.phase === 'title' && !shot) {
    state.heading = Math.sin(t / 9000) * 0.35;
    state.roll = Math.cos(t / 9000) * 0.18;
    state.propAngle += dt * 30;
  }
  update(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__auroraPostReady = true;
