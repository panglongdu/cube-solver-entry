// Cube model for the Rubik's Cube solver bounty.
//
// The 54-letter facelet string, the cubie model and the six face turns are the
// competition's own subject definition: faces U, R, F, D, L, B; corners
// URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB; edges UR, UF, UL, UB, DR, DF, DL,
// DB, FR, FL, BL, BR. A move number is face * 3 + power (0 quarter, 1 half,
// 2 counter-quarter). Everything in this file is written from that definition.

export const FACES = 'URFDLB';

// Corner and edge positions, in the order above.
export const URF = 0, UFL = 1, ULB = 2, UBR = 3, DFR = 4, DLF = 5, DBL = 6, DRB = 7;
export const UR = 0, UF = 1, UL = 2, UB = 3, DR = 4, DF = 5, DL = 6, DB = 7, FR = 8, FL = 9, BL = 10, BR = 11;

const f = (face: string, n: number): number => 9 * FACES.indexOf(face) + n - 1;

// Facelet indices of each corner, in the order of its colour letters.
export const CORNER_FACELET: number[][] = [
  [f('U', 9), f('R', 1), f('F', 3)],
  [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)],
  [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)],
  [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)],
  [f('D', 9), f('R', 9), f('B', 7)],
];
// Facelet indices of each edge, in the order of its colour letters.
export const EDGE_FACELET: number[][] = [
  [f('U', 6), f('R', 2)],
  [f('U', 8), f('F', 2)],
  [f('U', 4), f('L', 2)],
  [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)],
  [f('D', 2), f('F', 8)],
  [f('D', 4), f('L', 8)],
  [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)],
  [f('F', 4), f('L', 6)],
  [f('B', 6), f('L', 4)],
  [f('B', 4), f('R', 6)],
];

export const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
export const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export interface MoveDef {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

/** The six face turns as cubie permutations and orientation changes. */
export const BASIC: MoveDef[] = [
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

/** A cube in cubie form: cp/co (8 corners), ep/eo (12 edges). */
export interface CubeState {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export function solvedState(): CubeState {
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
}

export function cloneState(s: CubeState): CubeState {
  return { cp: s.cp.slice(), co: s.co.slice(), ep: s.ep.slice(), eo: s.eo.slice() };
}

/** Applies move number m in place: face = m / 3, power = m % 3 quarter turns. */
export function applyMove(s: CubeState, m: number): void {
  const face = BASIC[(m / 3) | 0];
  const turns = (m % 3) + 1;
  for (let k = 0; k < turns; k++) {
    const ncp = new Array(8);
    const nco = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = face.cp[to];
      ncp[to] = s.cp[from];
      nco[to] = (s.co[from] + face.co[to]) % 3;
    }
    const nep = new Array(12);
    const neo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = face.ep[to];
      nep[to] = s.ep[from];
      neo[to] = (s.eo[from] + face.eo[to]) % 2;
    }
    s.cp = ncp;
    s.co = nco;
    s.ep = nep;
    s.eo = neo;
  }
}

/** The inverse of move number m (same face, opposite power). */
export function inverseMove(m: number): number {
  const face = (m / 3) | 0;
  const power = m % 3;
  return face * 3 + (power === 0 ? 2 : power === 2 ? 0 : 1);
}

export function isSolved(s: CubeState): boolean {
  for (let i = 0; i < 8; i++) if (s.cp[i] !== i || s.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (s.ep[i] !== i || s.eo[i] !== 0) return false;
  return true;
}

/** The name of move number m: U, U2, U', R, ... */
export function moveName(m: number): string {
  return FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
}

/** A move string (moves separated by white space) as move numbers. */
export function parseMoves(text: string): number[] | null {
  const out: number[] = [];
  for (const tok of text.split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}

/** The cube a facelet string names, or null when it names none a cube can be in. */
export function fromFacelets(s: string): CubeState | null {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = solvedState();
  const seenC = new Set<number>();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) {
      j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  if (toFacelets(c) !== s) return null;
  return c;
}

/** The facelet string of a cubie state. */
export function toFacelets(s: CubeState): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + s.co[i]) % 3]] = CORNER_COLOR[s.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + s.eo[i]) % 2]] = EDGE_COLOR[s.ep[i]][n];
  return out.join('');
}

// ---------------------------------------------------------------------------
// Kociemba coordinates. Each coordinate is a small integer describing one aspect
// of the cube, with move tables built by decoding the coordinate to a cubie
// state, applying a move, and re-encoding. All tables are derived from BASIC
// above, so they agree with the checker by construction.
//
//   twist  corner orientation, base 3 over the first 7 corners: 0..2186
//   flip   edge orientation, base 2 over the first 11 edges: 0..2047
//   slice  positions of the 4 UD-slice edges (FR, FL, BL, BR) among 12: 0..494
//   cpIdx  corner permutation, factorial index: 0..40319
//   epIdx  permutation of the 8 non-slice edges: 0..40319
//   sliceP permutation of the 4 slice edges in their home positions: 0..23
// ---------------------------------------------------------------------------

const FACT8 = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const FACT4 = [1, 1, 2, 6, 24];

function binom(n: number, k: number): number {
  if (n < k || k < 0) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

/** Factorial index of a permutation of 0..n-1. */
export function permIndex(p: number[]): number {
  let idx = 0;
  const n = p.length;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) smaller++;
    idx += smaller * FACT8[n - 1 - i];
  }
  return idx;
}

/** Permutation of 0..n-1 with the given factorial index. */
export function permFromIndex(idx: number, n: number): number[] {
  const avail: number[] = [];
  for (let i = 0; i < n; i++) avail.push(i);
  const p: number[] = [];
  let rest = idx;
  for (let i = 0; i < n; i++) {
    const f = FACT8[n - 1 - i];
    const q = (rest / f) | 0;
    rest -= q * f;
    p.push(avail.splice(q, 1)[0]);
  }
  return p;
}

export function twistOf(s: CubeState): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + s.co[i];
  return t;
}

export function flipOf(s: CubeState): number {
  let t = 0;
  for (let i = 0; i < 11; i++) t = t * 2 + s.eo[i];
  return t;
}

/** Combination index of the 4 slice-edge positions, sorted ascending; inverted
 *  so the solved cube (slice edges in their home positions) is 0. */
export function sliceOf(s: CubeState): number {
  const pos: number[] = [];
  for (let i = 0; i < 12; i++) if (s.ep[i] >= 8) pos.push(i);
  return 494 - (binom(pos[0], 1) + binom(pos[1], 2) + binom(pos[2], 3) + binom(pos[3], 4));
}

export function cpIdxOf(s: CubeState): number {
  return permIndex(s.cp);
}

export function epIdxOf(s: CubeState): number {
  return permIndex(s.ep.slice(0, 8));
}

export function slicePOf(s: CubeState): number {
  return permIndex([s.ep[8] - 8, s.ep[9] - 8, s.ep[10] - 8, s.ep[11] - 8]);
}

function coFromTwist(t: number): number[] {
  const co = new Array(8).fill(0);
  let sum = 0;
  for (let i = 6; i >= 0; i--) {
    co[i] = t % 3;
    sum += co[i];
    t = (t / 3) | 0;
  }
  co[7] = (3 - (sum % 3)) % 3;
  return co;
}

function eoFromFlip(f: number): number[] {
  const eo = new Array(12).fill(0);
  let sum = 0;
  for (let i = 10; i >= 0; i--) {
    eo[i] = f % 2;
    sum += eo[i];
    f = (f / 2) | 0;
  }
  eo[11] = sum % 2;
  return eo;
}

function epFromSlice(s: number): number[] {
  let rest = 494 - s;
  const pos = new Array(4);
  for (let k = 4; k >= 1; k--) {
    let n = k - 1;
    while (binom(n + 1, k) <= rest) n++;
    pos[k - 1] = n;
    rest -= binom(n, k);
  }
  const ep = new Array(12).fill(-1);
  for (let k = 0; k < 4; k++) ep[pos[k]] = 8 + k;
  let next = 0;
  for (let i = 0; i < 12; i++) if (ep[i] < 0) ep[i] = next++;
  return ep;
}

/** All move tables, built once from BASIC. Phase 1 uses all 18 moves; phase 2
 *  uses the 10 moves that stay inside the H subgroup (U, D quarters and all
 *  half turns), indexed 0..9 in the order U U2 U' D D2 D' R2 L2 F2 B2. */
export interface MoveTables {
  twist: Int32Array; // 2187 x 18
  flip: Int32Array; // 2048 x 18
  slice: Int32Array; // 495 x 18
  cp: Int32Array; // 40320 x 10
  ep: Int32Array; // 40320 x 10
  sliceP: Int32Array; // 24 x 10
}

/** The 10 phase-2 moves, as move numbers. */
export const PHASE2_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

export function buildMoveTables(): MoveTables {
  const twist = new Int32Array(2187 * 18);
  const flip = new Int32Array(2048 * 18);
  const slice = new Int32Array(495 * 18);
  const cp = new Int32Array(40320 * 10);
  const ep = new Int32Array(40320 * 10);
  const sliceP = new Int32Array(24 * 10);

  const st = solvedState();
  for (let t = 0; t < 2187; t++) {
    st.co = coFromTwist(t);
    st.cp = [0, 1, 2, 3, 4, 5, 6, 7];
    for (let m = 0; m < 18; m++) {
      const c = cloneState(st);
      applyMove(c, m);
      twist[t * 18 + m] = twistOf(c);
    }
  }
  for (let fl = 0; fl < 2048; fl++) {
    st.eo = eoFromFlip(fl);
    st.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let m = 0; m < 18; m++) {
      const c = cloneState(st);
      applyMove(c, m);
      flip[fl * 18 + m] = flipOf(c);
    }
  }
  for (let s = 0; s < 495; s++) {
    st.ep = epFromSlice(s);
    st.eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let m = 0; m < 18; m++) {
      const c = cloneState(st);
      applyMove(c, m);
      slice[s * 18 + m] = sliceOf(c);
    }
  }
  for (let c = 0; c < 40320; c++) {
    st.cp = permFromIndex(c, 8);
    st.co = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 10; k++) {
      const s2 = cloneState(st);
      applyMove(s2, PHASE2_MOVES[k]);
      cp[c * 10 + k] = cpIdxOf(s2);
    }
  }
  for (let e = 0; e < 40320; e++) {
    st.ep = permFromIndex(e, 8).concat([8, 9, 10, 11]);
    st.eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 10; k++) {
      const s2 = cloneState(st);
      applyMove(s2, PHASE2_MOVES[k]);
      ep[e * 10 + k] = epIdxOf(s2);
    }
  }
  for (let p = 0; p < 24; p++) {
    st.ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(permFromIndex(p, 4).map((v) => v + 8));
    st.eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 10; k++) {
      const s2 = cloneState(st);
      applyMove(s2, PHASE2_MOVES[k]);
      sliceP[p * 10 + k] = slicePOf(s2);
    }
  }
  return { twist, flip, slice, cp, ep, sliceP };
}
