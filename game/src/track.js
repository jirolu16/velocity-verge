// Velocity Verge: the circuit.
// A closed Catmull-Rom loop through the circuit's control points, with
// projection (nearest point on the loop), point lookup, curvature, and the
// trackside dressing (trees, grandstands) placed from a seeded RNG.
import { mulberry32, range } from './random.js';
import { TRACK_WIDTH } from './config.js';

function catmullRomLoop(points, subdiv) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let k = 0; k < subdiv; k++) {
      const t = k / subdiv;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  return out;
}

function buildDecorations(track, def) {
  const rng = mulberry32(def.seed * 7919 + 13);
  const trees = [];
  const patches = [];
  const stands = [];
  const xs = track.pts.map((p) => p[0]);
  const ys = track.pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 160;
  const maxX = Math.max(...xs) + 160;
  const minY = Math.min(...ys) - 160;
  const maxY = Math.max(...ys) + 160;

  // Grass patches: soft darker blobs, kept off the asphalt.
  for (let i = 0; i < 46; i++) {
    const x = range(rng, minX, maxX);
    const y = range(rng, minY, maxY);
    const proj = track.project(x, y);
    if (Math.abs(proj.d) < TRACK_WIDTH / 2 + 60) continue;
    patches.push({ x, y, rx: range(rng, 60, 190), ry: range(rng, 40, 120) });
  }
  // Trees: canopies in three sizes, also kept off the asphalt.
  for (let i = 0; i < 130; i++) {
    const x = range(rng, minX, maxX);
    const y = range(rng, minY, maxY);
    const proj = track.project(x, y);
    if (Math.abs(proj.d) < TRACK_WIDTH / 2 + 46) continue;
    trees.push({ x, y, r: range(rng, 9, 22), shade: rng() });
  }
  // Grandstands: blocks beside the start straight and two corners.
  for (const sFrac of [0.03, 0.3, 0.62]) {
    const at = track.pointAt(sFrac * track.length);
    const nx = -Math.sin(at.angle);
    const ny = Math.cos(at.angle);
    const side = sFrac === 0.03 ? 1 : -1;
    stands.push({
      x: at.x + nx * side * (TRACK_WIDTH / 2 + 78),
      y: at.y + ny * side * (TRACK_WIDTH / 2 + 78),
      angle: at.angle,
      w: 150,
      h: 52,
    });
  }
  return { trees, patches, stands, bounds: { minX, maxX, minY, maxY } };
}

export function buildTrack(def) {
  const pts = catmullRomLoop(def.points, 14);
  const n = pts.length;
  const cum = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = cum[n];

  const track = {
    def,
    pts,
    cum,
    length,
    width: TRACK_WIDTH,
    decorations: null,

    pointAt(s) {
      let w = ((s % length) + length) % length;
      let lo = 0;
      let hi = n;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= w) lo = mid;
        else hi = mid;
      }
      const i = lo;
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const segLen = cum[i + 1] - cum[i] || 1;
      const t = (w - cum[i]) / segLen;
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
        seg: i,
      };
    },

    project(x, y) {
      // Nearest sample, then refine on the two segments beside it.
      let best = 0;
      let bestD2 = Infinity;
      for (let i = 0; i < n; i++) {
        const dx = pts[i][0] - x;
        const dy = pts[i][1] - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = i;
        }
      }
      let out = null;
      for (const i of [(best - 1 + n) % n, best]) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const abx = b[0] - a[0];
        const aby = b[1] - a[1];
        const len2 = abx * abx + aby * aby || 1;
        let t = ((x - a[0]) * abx + (y - a[1]) * aby) / len2;
        t = Math.max(0, Math.min(1, t));
        const px = a[0] + abx * t;
        const py = a[1] + aby * t;
        const dx = x - px;
        const dy = y - py;
        const d2 = dx * dx + dy * dy;
        if (!out || d2 < out.d2) {
          const segLen = Math.sqrt(len2);
          const s = cum[i] + t * segLen;
          const angle = Math.atan2(aby, abx);
          // Lateral offset: positive to the left of travel.
          const d = dx * -Math.sin(angle) + dy * Math.cos(angle);
          out = { s, d, d2, angle, x: px, y: py };
        }
      }
      return out;
    },

    curvatureAt(s, ahead = 120) {
      const a = this.pointAt(s);
      const b = this.pointAt(s + ahead);
      let diff = b.angle - a.angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      return Math.abs(diff);
    },

    // World-space rectangle the whole circuit fits in, for the minimap.
    bounds() {
      return this.decorations.bounds;
    },
  };

  track.decorations = buildDecorations(track, def);
  return track;
}
