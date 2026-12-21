// Aurora Post — shared tuning: palette, flight envelope, scoring, route layout.
export const VIEW = { width: 1280, height: 720, focal: 830, horizon: 0.46 };

export const PALETTE = {
  dawnTop: '#123a6e', dawnMid: '#2a7fa8', dawnLow: '#bfe6ef', sunGlow: '#ffe3a3',
  auroraA: 'rgba(94,255,190,', auroraB: 'rgba(120,170,255,',
  seaDeep: '#0c4a6b', seaMid: '#14708f', seaIce: '#cfe9f2', iceEdge: '#9fd0e2',
  snow: '#eef6ff', snowShade: '#a8c6e2', rock: '#5d7d96', pine: '#14532f',
  ringGold: '#ffc53d', ringNext: '#ffe27a', ringDone: 'rgba(140,255,190,0.55)',
  planeRed: '#d63b2f', planeCream: '#fff3d6', planeDark: '#7c1d16',
  hudInk: '#eaf7ff', hudDim: 'rgba(190,225,245,0.75)', hudPanel: 'rgba(6,32,52,0.62)',
  hudLine: 'rgba(150,220,255,0.55)', amber: '#ffb84d', good: '#7dffb0', warn: '#ff7a5c',
};

export const PLANE = {
  minSpeed: 24, cruiseSpeed: 52, maxSpeed: 92, stallSpeed: 30,
  maxPitch: 0.52, maxRoll: 1.05, turnRate: 0.62, climbRate: 1.0,
  startAltitude: 210, startThrottle: 0.62,
};

export const RUN = {
  seconds: 240, ringPoints: 1000, centreBonus: 500, mailPoints: 600,
  landingPoints: 2000, secondBonus: 12, parcels: 3,
};

// The mail route runs north (-z) over a chain of snow islands. Each ring hangs
// over open water between islands so the pilot must thread the archipelago.
export const RINGS = [
  { x: 0,    y: 205, z: -350 },
  { x: -260, y: 235, z: -1050 },
  { x: 240,  y: 190, z: -1750 },
  { x: -180, y: 260, z: -2450 },
  { x: 300,  y: 215, z: -3150 },
  { x: -300, y: 240, z: -3850 },
  { x: 120,  y: 200, z: -4550 },
  { x: 0,    y: 175, z: -5250 },
];
export const RING_RADIUS = 58;

export const RUNWAY = { x: 0, zNear: -5750, zFar: -6450, halfWidth: 44, y: 26 };
export const START = { x: 0, y: PLANE.startAltitude, z: 650, heading: 0 };

// Snow islands: centre, radius, peak height. The last one carries the runway
// and is flattened around it by terrainHeight() in world.js.
export const ISLANDS = [
  { x: -560, z: 250, r: 470, peak: 95 },
  { x: 680,  z: -250, r: 430, peak: 80 },
  { x: -740, z: -950, r: 520, peak: 130 },
  { x: 760,  z: -1650, r: 460, peak: 105 },
  { x: -680, z: -2350, r: 550, peak: 150 },
  { x: 720,  z: -3050, r: 450, peak: 90 },
  { x: -760, z: -3750, r: 540, peak: 140 },
  { x: 680,  z: -4450, r: 440, peak: 85 },
  { x: -600, z: -5150, r: 480, peak: 110 },
  { x: 0,    z: -6100, r: 760, peak: 60 },
  { x: -1500, z: -1500, r: 900, peak: 190 },
  { x: 1550, z: -2800, r: 950, peak: 205 },
  { x: -1600, z: -4300, r: 900, peak: 180 },
  { x: 1500, z: -5600, r: 850, peak: 165 },
];

// Villages waiting for the mail: lit cabins plus a glowing drop pad.
export const VILLAGES = [
  { name: 'Kittiwake Village', x: -640, z: -2350, padX: -430, padZ: -2250 },
  { name: 'Lantern Bay', x: 640, z: -4450, padX: 430, padZ: -4400 },
];
export const LIGHTHOUSE = { x: 585, z: -5600 };
