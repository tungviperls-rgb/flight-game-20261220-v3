// Flight model and run state: a forgiving mail-plane, not a simulator exam.
import { PLANE, RINGS, RING_RADIUS, RUN, RUNWAY, START, VILLAGES } from './config.js';
import { terrainHeight, isRunwaySurface } from './world.js';

export function newRun() {
  return {
    phase: 'title', // title | flying | landed | crashed | timeout
    x: START.x, y: START.y, z: START.z,
    heading: START.heading, pitch: 0, roll: 0,
    speed: PLANE.cruiseSpeed, throttle: PLANE.startThrottle,
    score: 0, ringsDone: 0, ringFlash: 0, lastRingQuality: '',
    parcels: RUN.parcels, dropped: [], mailDelivered: 0,
    timeLeft: RUN.seconds, elapsed: 0, message: '', messageUntil: 0,
    camera: 'chase', shake: 0, propAngle: 0, touchdown: null,
  };
}

export function nextRing(state) {
  return state.ringsDone < RINGS.length ? RINGS[state.ringsDone] : null;
}

export function targetPoint(state) {
  const ring = nextRing(state);
  if (ring) return { x: ring.x, y: ring.y, z: ring.z, label: `RING ${state.ringsDone + 1}/${RINGS.length}` };
  return { x: RUNWAY.x, y: RUNWAY.y + 30, z: (RUNWAY.zNear + RUNWAY.zFar) / 2, label: 'RUNWAY — LAND' };
}

function say(state, text, now) {
  state.message = text;
  state.messageUntil = now + 2.6;
}

// Advance the plane one step. `input` carries pitch/roll intent in -1..1 and
// throttle intent in -1..1, already merged from keyboard and mouse.
export function stepFlight(state, input, dt, now) {
  if (state.phase !== 'flying') return;
  state.elapsed += dt;
  state.timeLeft = Math.max(0, RUN.seconds - state.elapsed);
  if (state.timeLeft <= 0) { state.phase = 'timeout'; return; }

  const stalling = state.speed < PLANE.stallSpeed;
  const targetPitch = input.pitch * PLANE.maxPitch - (stalling ? 0.34 : 0);
  const targetRoll = input.roll * PLANE.maxRoll;
  state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 2.6);
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 3.2);
  state.heading += Math.sin(state.roll) * PLANE.turnRate * dt * (0.55 + state.speed / PLANE.maxSpeed);
  state.throttle = Math.min(1, Math.max(0.08, state.throttle + input.throttle * dt * 0.55));

  // Throttle pushes, drag and climbing bleed speed, diving wins it back.
  const thrust = state.throttle * 46;
  const drag = 0.011 * state.speed * state.speed * 0.22 + 6;
  const gravityAlong = -Math.sin(state.pitch) * 26;
  state.speed = Math.min(PLANE.maxSpeed, Math.max(12, state.speed + (thrust - drag + gravityAlong) * dt));
  state.propAngle += dt * (14 + state.throttle * 46);

  const fx = Math.sin(state.heading), fz = -Math.cos(state.heading);
  const horizontal = Math.cos(state.pitch) * state.speed;
  state.x += fx * horizontal * dt;
  state.z += fz * horizontal * dt;
  const sink = stalling ? (PLANE.stallSpeed - state.speed) * 0.55 : 0;
  state.y += (Math.sin(state.pitch) * state.speed * PLANE.climbRate - sink) * dt;
  state.y = Math.min(state.y, 640);
  state.shake = Math.max(0, state.shake - dt * 2.2);
  state.ringFlash = Math.max(0, state.ringFlash - dt * 1.6);

  checkRing(state, now);
  stepParcels(state, dt, now);
  checkGround(state, now);
}

function checkRing(state, now) {
  const ring = nextRing(state);
  if (!ring) return;
  const dx = state.x - ring.x, dy = state.y - ring.y, dz = state.z - ring.z;
  const dist = Math.hypot(dx, dy, dz);
  // The ring counts when the plane crosses its disc, close to its centre plane.
  if (Math.abs(dz) < state.speed * 0.05 + 4 && Math.hypot(dx, dy) < RING_RADIUS) {
    const centred = 1 - Math.hypot(dx, dy) / RING_RADIUS;
    const gained = RUN.ringPoints + Math.round(RUN.centreBonus * centred);
    state.score += gained;
    state.ringsDone += 1;
    state.ringFlash = 1;
    state.lastRingQuality = centred > 0.72 ? 'DEAD CENTRE!' : centred > 0.4 ? 'CLEAN THROUGH' : 'CLIPPED THE EDGE';
    say(state, `${state.lastRingQuality}  +${gained}`, now);
    if (!nextRing(state)) say(state, 'ALL RINGS DONE — LAND ON THE RUNWAY', now);
  } else if (dist < RING_RADIUS * 0.9 && Math.abs(dz) >= RING_RADIUS) {
    // flew around it; nothing happens, the arrow still points back
  }
}

export function dropParcel(state, now) {
  if (state.phase !== 'flying' || state.parcels <= 0) return false;
  state.parcels -= 1;
  state.dropped.push({
    x: state.x, y: state.y - 4, z: state.z,
    vx: Math.sin(state.heading) * state.speed * 0.82,
    vz: -Math.cos(state.heading) * state.speed * 0.82,
    vy: 0, landed: false, scored: false, spin: 0,
  });
  say(state, 'MAIL AWAY!', now);
  return true;
}

function stepParcels(state, dt, now) {
  for (const p of state.dropped) {
    if (p.landed) continue;
    p.vy -= 22 * dt;
    p.vx *= (1 - dt * 0.35); p.vz *= (1 - dt * 0.35);
    p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
    p.spin += dt * 3;
    const ground = Math.max(0, terrainHeight(p.x, p.z));
    if (p.y <= ground + 2) {
      p.y = ground + 2; p.landed = true;
      for (const v of VILLAGES) {
        if (Math.hypot(p.x - v.padX, p.z - v.padZ) < 120 && !p.scored) {
          p.scored = true;
          state.mailDelivered += 1;
          state.score += RUN.mailPoints;
          say(state, `MAIL DELIVERED TO ${v.name.toUpperCase()}  +${RUN.mailPoints}`, now);
        }
      }
      if (!p.scored) say(state, 'THE MAIL LANDED IN THE SNOW…', now);
    }
  }
}

function checkGround(state, now) {
  const ground = terrainHeight(state.x, state.z);
  const floor = Math.max(0, ground);
  if (state.y > floor + 5) return;
  const aligned = Math.abs(Math.sin(state.heading)) < 0.34 && Math.cos(state.heading) > 0;
  if (isRunwaySurface(state.x, state.z) && aligned && state.speed < 46 && Math.abs(state.roll) < 0.3) {
    const smooth = Math.max(0, 1 - Math.abs(state.pitch) * 2.4);
    const timeBonus = Math.round(state.timeLeft) * RUN.secondBonus;
    const landing = RUN.landingPoints + Math.round(600 * smooth);
    state.score += landing + timeBonus;
    state.touchdown = { smooth, landing, timeBonus };
    state.y = RUNWAY.y + 5;
    state.phase = 'landed';
    say(state, 'TOUCHDOWN ON THE ICE RUNWAY', now);
  } else if (state.y <= floor + 2) {
    state.phase = 'crashed';
    state.shake = 1;
    say(state, floor <= 1 ? 'DITCHED IN THE FROZEN SEA' : 'INTO A SNOWDRIFT', now);
  }
}

export function gradeFor(state) {
  if (state.phase === 'landed' && state.ringsDone === RINGS.length && state.mailDelivered >= 1) return 'S — AURORA ACE';
  if (state.phase === 'landed') return 'A — MAIL DELIVERED';
  if (state.ringsDone >= 6) return 'B — NEARLY HOME';
  if (state.ringsDone >= 3) return 'C — POSTMAN IN TRAINING';
  return 'D — THE SEAGULLS KEEP THE MAIL';
}
