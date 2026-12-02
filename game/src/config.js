// Velocity Verge: configuration.
// Circuits, rivals, pickups, points and physics constants. All values here
// are the game's own design; nothing is copied from another game.
export const VIEW_W = 960;
export const VIEW_H = 600;
export const TRACK_WIDTH = 96;
export const LAPS = 3;
export const POINTS = [10, 8, 6, 5, 4, 3, 2];

export const PHYSICS = {
  maxSpeed: 430, // px/s, about 235 km/h on the HUD
  accel: 310,
  brake: 560,
  reverseMax: 130,
  steerRate: 2.75,
  grip: 9.0,
  driftGrip: 3.4,
  drag: 0.10,
  offTrackMax: 205,
  offTrackGrip: 4.2,
  nitroBoost: 195,
  nitroTime: 2.5,
  shieldTime: 6,
  gripTime: 6,
};

export const PLAYER = {
  name: 'J12O',
  color: '#2fd673',
  dark: '#178a44',
  style: 'spoiler',
  skill: 1.0,
};

export const RIVALS = [
  { name: 'Mira', color: '#e74c3c', dark: '#9c2318', style: 'wing', skill: 0.965 },
  { name: 'Kaito', color: '#3498db', dark: '#1c5f92', style: 'stripe', skill: 0.945 },
  { name: 'Zara', color: '#f1c40f', dark: '#9a7d05', style: 'spoiler', skill: 0.925 },
  { name: 'Felix', color: '#9b59b6', dark: '#5e2f73', style: 'wing', skill: 0.905 },
  { name: 'Nadia', color: '#1abc9c', dark: '#0d7a66', style: 'stripe', skill: 0.885 },
  { name: 'Omar', color: '#e67e22', dark: '#96500f', style: 'spoiler', skill: 0.865 },
];

export const PICKUP_TYPES = {
  nitro: { label: 'NITRO', color: '#ff9f1c', dark: '#b96e00', key: 'N' },
  shield: { label: 'SHIELD', color: '#4cc9f0', dark: '#1d7ea6', key: 'S' },
  repair: { label: 'REPAIR', color: '#80ed99', dark: '#2f9e4f', key: 'R' },
  grip: { label: 'GRIP', color: '#c77dff', dark: '#7b2fbe', key: 'G' },
};

// One pickup of each kind per lap, spaced around the circuit.
export const PICKUP_SPOTS = [
  { sFrac: 0.16, type: 'nitro', lane: -26 },
  { sFrac: 0.38, type: 'shield', lane: 26 },
  { sFrac: 0.61, type: 'repair', lane: -26 },
  { sFrac: 0.84, type: 'grip', lane: 26 },
];

export const CIRCUITS = [
  {
    id: 'verge-park',
    name: 'Verge Park',
    sub: 'Day - parkland circuit',
    timeOfDay: 'day',
    grass: '#55a03e',
    grassDark: '#478a34',
    asphalt: '#3d4149',
    asphaltEdge: '#2e3238',
    kerbA: '#e33e2b',
    kerbB: '#f5f2e8',
    centreLine: '#e8e4d2',
    sky: '#79b8e8',
    tint: null,
    accent: '#ffd23f',
    seed: 11,
    points: [
      [260, 320], [760, 240], [1280, 260], [1760, 300], [2080, 520],
      [1960, 900], [2140, 1180], [1820, 1420], [1320, 1340], [1080, 1560],
      [620, 1480], [300, 1240], [220, 760],
    ],
  },
  {
    id: 'harbour-loop',
    name: 'Harbour Loop',
    sub: 'Dusk - harbourfront',
    timeOfDay: 'dusk',
    grass: '#7d8a4a',
    grassDark: '#6b7840',
    asphalt: '#413d46',
    asphaltEdge: '#322f36',
    kerbA: '#e33e2b',
    kerbB: '#f5f2e8',
    centreLine: '#efe8c8',
    sky: '#e8975a',
    tint: 'rgba(232, 120, 60, 0.10)',
    accent: '#ff9f1c',
    seed: 23,
    points: [
      [300, 420], [1000, 300], [1700, 320], [2150, 480], [2050, 820],
      [2250, 1050], [1900, 1300], [1500, 1420], [900, 1480], [420, 1320],
      [260, 900],
    ],
  },
  {
    id: 'night-ridge',
    name: 'Night Ridge',
    sub: 'Night - mountain ridge',
    timeOfDay: 'night',
    grass: '#1e3a24',
    grassDark: '#182f1d',
    asphalt: '#33363d',
    asphaltEdge: '#26292f',
    kerbA: '#d8d8d8',
    kerbB: '#3a6ea5',
    centreLine: '#cfd2c2',
    sky: '#0c1230',
    tint: 'rgba(8, 10, 40, 0.42)',
    accent: '#7dd7ff',
    seed: 37,
    points: [
      [400, 400], [900, 280], [1400, 340], [1800, 280], [2100, 560],
      [1850, 820], [2050, 1050], [1700, 1250], [1450, 1050], [1150, 1400],
      [800, 1500], [500, 1250], [350, 900], [650, 700],
    ],
  },
];

export const MODE_NAMES = {
  gp: 'Grand Prix',
  tt: 'Time Trial',
};

export function kmh(pxPerSec) {
  return Math.round(Math.abs(pxPerSec) * 0.55);
}

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}
