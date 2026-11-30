// Whole-cube rotations for the Kociemba facelet layout, derived from 3D geometry.
// Facelet index: face = i/9 in FACES order 'URFDLB', n = i%9, row = n/3, col = n%3.
// (pos, normal) per face, verified against cube.mjs's CORNER_FACELET/EDGE_FACELET tables.
import { Cube, FACES } from './cube.mjs';

const FACE_NORMAL = {
  U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1],
};
function faceletGeom(i) {
  const face = FACES[(i / 9) | 0];
  const n = i % 9, row = (n / 3) | 0, col = n % 3;
  switch (face) {
    case 'U': return { pos: [col - 1, 1, row - 1], nor: FACE_NORMAL.U };
    case 'R': return { pos: [1, 1 - row, 1 - col], nor: FACE_NORMAL.R };
    case 'F': return { pos: [col - 1, 1 - row, 1], nor: FACE_NORMAL.F };
    case 'D': return { pos: [col - 1, -1, 1 - row], nor: FACE_NORMAL.D };
    case 'L': return { pos: [-1, 1 - row, col - 1], nor: FACE_NORMAL.L };
    case 'B': return { pos: [1 - col, 1 - row, -1], nor: FACE_NORMAL.B };
  }
}
const key = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX = new Map();
for (let i = 0; i < 54; i++) { const g = faceletGeom(i); INDEX.set(key(g.pos, g.nor), i); }
const NORMAL_TO_FACE = new Map(Object.entries(FACE_NORMAL).map(([f, n]) => [n.join(','), f]));

const mv = (M, v) => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const det = (M) =>
  M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
  M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
  M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);

/** All 24 rotations: {M, perm (newIndex per old index), phi (letter rename map)}. */
export function allRotations() {
  const rots = [];
  const perms = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  for (const p of perms) for (let s = 0; s < 8; s++) {
    const signs = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
    const M = [[0,0,0],[0,0,0],[0,0,0]];
    for (let r = 0; r < 3; r++) M[r][p[r]] = signs[r];
    if (det(M) !== 1) continue;
    const perm = new Array(54);
    for (let i = 0; i < 54; i++) {
      const g = faceletGeom(i);
      perm[i] = INDEX.get(key(mv(M, g.pos), mv(M, g.nor)));
    }
    const phi = {};
    for (const f of FACES) phi[f] = NORMAL_TO_FACE.get(mv(M, FACE_NORMAL[f]).join(','));
    rots.push({ M, perm, phi });
  }
  return rots;
}

/** Rotate a facelet string: positions permuted, letters renamed so centres are standard again. */
export function rotateString(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[rot.perm[i]] = rot.phi[s[i]];
  return out.join('');
}

/** Map a solution found in the rotated frame back to original-frame move numbers. */
export function mapMovesBack(moves, rot) {
  const inv = {};
  for (const f of FACES) inv[rot.phi[f]] = f;
  return moves.map((m) => {
    const face = FACES[(m / 3) | 0];
    return FACES.indexOf(inv[face]) * 3 + (m % 3);
  });
}

/** The inverse cube's facelet string, from the cubie inverse (verified in the harness). */
export function inverseString(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) inv.cp[cube.cp[i]] = i;
  for (let to = 0; to < 8; to++) inv.co[to] = (3 - cube.co[inv.cp[to]]) % 3;
  for (let i = 0; i < 12; i++) inv.ep[cube.ep[i]] = i;
  for (let to = 0; to < 12; to++) inv.eo[to] = cube.eo[inv.ep[to]];
  return inv.toFacelets();
}

/** Map a solution of the inverse cube back: reverse the sequence, invert each move. */
export function invertSolution(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + ((2 - (m % 3)) % 3));
}
