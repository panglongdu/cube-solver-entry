// Kociemba two-phase solver, written from the coordinate definitions in cube.ts.
//
// Phase 1 brings the cube into the H subgroup (corners and edges oriented, the
// four UD-slice edges inside the slice) with an IDA* search over the
// (twist, flip, slice) coordinates, guided by two combined pruning tables.
// Phase 2 solves inside H with the 10 subgroup moves, over the
// (corner permutation, edge permutation, slice permutation) coordinates.
//
// Everything is budgeted by search nodes, never by the clock: the two runs of
// the entry must answer byte for byte the same, so no wall-clock reading is
// used anywhere in the search.

import {
  PHASE2_MOVES, buildMoveTables, cloneState, cpIdxOf, epIdxOf, fromFacelets,
  inverseMove, moveName, sliceOf, slicePOf, twistOf, flipOf, applyMove,
} from './cube.ts';
import type { CubeState, MoveTables } from './cube.ts';

const SLICE_N = 495;
const SLICEP_N = 24;

/** Breadth-first distances from the solved coordinate, over a move table. */
function bfs(nStates: number, nMoves: number, next: (s: number, m: number) => number): Int8Array {
  const dist = new Int8Array(nStates).fill(-1);
  const queue = new Int32Array(nStates);
  let head = 0, tail = 0;
  dist[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const s = queue[head++];
    const d = dist[s];
    for (let m = 0; m < nMoves; m++) {
      const ns = next(s, m);
      if (dist[ns] < 0) {
        dist[ns] = d + 1;
        queue[tail++] = ns;
      }
    }
  }
  return dist;
}

export interface PruningTables {
  p1ts: Int8Array; // twist x slice: 2187 * 495
  p1fs: Int8Array; // flip x slice: 2048 * 495
  p2cp: Int8Array; // corner perm x slice perm: 40320 * 24
  p2ep: Int8Array; // edge perm x slice perm: 40320 * 24
}

export function buildPruningTables(t: MoveTables): PruningTables {
  const p1ts = bfs(2187 * SLICE_N, 18, (s, m) => {
    const tw = (s / SLICE_N) | 0;
    const sl = s % SLICE_N;
    return t.twist[tw * 18 + m] * SLICE_N + t.slice[sl * 18 + m];
  });
  const p1fs = bfs(2048 * SLICE_N, 18, (s, m) => {
    const fl = (s / SLICE_N) | 0;
    const sl = s % SLICE_N;
    return t.flip[fl * 18 + m] * SLICE_N + t.slice[sl * 18 + m];
  });
  const p2cp = bfs(40320 * SLICEP_N, 10, (s, k) => {
    const cp = (s / SLICEP_N) | 0;
    const sp = s % SLICEP_N;
    return t.cp[cp * 10 + k] * SLICEP_N + t.sliceP[sp * 10 + k];
  });
  const p2ep = bfs(40320 * SLICEP_N, 10, (s, k) => {
    const ep = (s / SLICEP_N) | 0;
    const sp = s % SLICEP_N;
    return t.ep[ep * 10 + k] * SLICEP_N + t.sliceP[sp * 10 + k];
  });
  return { p1ts, p1fs, p2cp, p2ep };
}

function oppositeFace(face: number): number {
  return face < 3 ? face + 3 : face - 3;
}

export interface SolverOptions {
  /** Max phase-1 solutions enumerated at the minimal phase-1 depth. */
  maxPhase1Solutions: number;
  /** Max phase-1 solutions enumerated at minimal depth + 1 (second pass). */
  maxPhase1Extra: number;
  /** Node budget for phase-1 enumeration, per cube. */
  phase1NodeBudget: number;
  /** Node budget for one phase-2 search. */
  phase2NodeBudget: number;
  /** Max phase-1 solutions enumerated at minimal depth + 2 (third pass). */
  maxPhase1Extra2: number;
  /** Only run the depth+2 phase-1 pass when the best total is above this. */
  extra2Threshold: number;
  /** Max phase-1 solutions enumerated at minimal depth + 3 (fourth pass). */
  maxPhase1Extra3: number;
  /** Only run the depth+3 phase-1 pass when the best total is above this. */
  extra3Threshold: number;
  /** Safety net: stop trying further phase-1 solutions once a cube's total
   *  node count passes this, as long as a solution is already in hand. */
  globalNodeCap: number;
}

export const DEFAULT_OPTIONS: SolverOptions = {
  maxPhase1Solutions: 5000,
  maxPhase1Extra: 1300,
  maxPhase1Extra2: 800,
  maxPhase1Extra3: 500,
  phase1NodeBudget: 15000000,
  phase2NodeBudget: 15000000,
  extraPassThreshold: 19,
  extra2Threshold: 20,
  extra3Threshold: 21,
  globalNodeCap: 300000000,
};

export class TwoPhaseSolver {
  tables: MoveTables;
  prune: PruningTables;
  nodes = 0;
  aborted = false;
  /** Diagnostics from the last solve(): phase-1 heuristic, depth, solutions. */
  lastH1 = 0;
  lastD1 = -1;
  lastP1Count = 0;
  lastP1Nodes = 0;
  lastBestTotal = 0;

  constructor() {
    this.tables = buildMoveTables();
    this.prune = buildPruningTables(this.tables);
  }

  private h1(tw: number, fl: number, sl: number): number {
    const a = this.prune.p1ts[tw * SLICE_N + sl];
    const b = this.prune.p1fs[fl * SLICE_N + sl];
    return a > b ? a : b;
  }

  private h2(cp: number, ep: number, sp: number): number {
    const a = this.prune.p2cp[cp * SLICEP_N + sp];
    const b = this.prune.p2ep[ep * SLICEP_N + sp];
    return a > b ? a : b;
  }

  /** Enumerate phase-1 solutions of exactly `limit` moves. Returns the
   *  solutions found (each a list of move numbers). Stops early when the
   *  node limit is reached or maxSols solutions are collected. With
   *  `reverse` the moves are tried in the opposite order, which yields a
   *  different, less correlated set of solutions. With a non-empty `prefix`
   *  the search starts after those moves, so a caller can enumerate one
   *  first-move group at a time and get a diverse set of solutions. */
  private enumeratePhase1(tw0: number, fl0: number, sl0: number, limit: number, maxSols: number, nodeLimit: number, reverse = false, prefix: number[] = []): number[][] {
    const sols: number[][] = [];
    const path: number[] = prefix.slice();
    const t = this.tables;
    const order: number[] = [];
    for (let m = 0; m < 18; m++) order.push(reverse ? 17 - m : m);
    let tw = tw0, fl = fl0, sl = sl0;
    let lastFace = -1, prevFace = -1;
    for (const m of prefix) {
      tw = t.twist[tw * 18 + m];
      fl = t.flip[fl * 18 + m];
      sl = t.slice[sl * 18 + m];
      prevFace = lastFace;
      lastFace = (m / 3) | 0;
    }
    const dfs = (tw2: number, fl2: number, sl2: number, depth: number, lf: number, pf: number): boolean => {
      if (this.aborted) return true;
      this.nodes++;
      if (this.nodes > nodeLimit) { this.aborted = true; return true; }
      const h = this.h1(tw2, fl2, sl2);
      if (h === 0) {
        if (depth === limit) {
          sols.push(path.slice());
          return sols.length >= maxSols;
        }
        return false;
      }
      if (depth + h > limit) return false;
      for (const m of order) {
        const face = (m / 3) | 0;
        if (face === lf) continue;
        if (pf >= 0 && face === pf && lf === oppositeFace(pf)) continue;
        path.push(m);
        const stop = dfs(t.twist[tw2 * 18 + m], t.flip[fl2 * 18 + m], t.slice[sl2 * 18 + m], depth + 1, face, lf);
        path.pop();
        if (stop) return true;
      }
      return false;
    };
    dfs(tw, fl, sl, prefix.length, lastFace, prevFace);
    return sols;
  }

  /** Enumerate up to `total` phase-1 solutions of exactly `limit` moves,
   *  spread across all 18 first moves so the set is diverse: solutions
   *  sharing a first move tend to share a phase-2 distance, so a set drawn
   *  from one corner of the tree wastes phase-2 searches on near-twins. */
  private enumerateGrouped(tw0: number, fl0: number, sl0: number, limit: number, total: number, nodeLimit: number, reverse = false): number[][] {
    const sols: number[][] = [];
    const perGroup = Math.max(1, Math.ceil(total / 18));
    const firstMoves: number[] = [];
    for (let m = 0; m < 18; m++) firstMoves.push(reverse ? 17 - m : m);
    for (const m of firstMoves) {
      if (sols.length >= total || this.aborted) break;
      const group = this.enumeratePhase1(tw0, fl0, sl0, limit, perGroup, nodeLimit, reverse, [m]);
      sols.push(...group);
    }
    return sols;
  }

  /** First phase-2 solution for the given start coordinates, with depth
   *  strictly below `maxDepth` (exclusive upper bound), or null. */
  private searchPhase2(cp0: number, ep0: number, sp0: number, maxDepth: number, budget: number): number[] | null {
    const t = this.tables;
    const startNodes = this.nodes;
    let found: number[] | null = null;
    const h0 = this.h2(cp0, ep0, sp0);
    for (let limit = h0; limit < maxDepth && !this.aborted && found === null; limit++) {
      const path: number[] = [];
      const dfs = (cp: number, ep: number, sp: number, depth: number, lastFace: number, prevFace: number): boolean => {
        if (this.aborted) return true;
        this.nodes++;
        if (this.nodes - startNodes > budget) { this.aborted = true; return true; }
        const h = this.h2(cp, ep, sp);
        if (h === 0) {
          if (depth === limit) { found = path.slice(); return true; }
          return false;
        }
        if (depth + h > limit) return false;
        for (let k = 0; k < 10; k++) {
          const mv = PHASE2_MOVES[k];
          const face = (mv / 3) | 0;
          if (face === lastFace) continue;
          if (prevFace >= 0 && face === prevFace && lastFace === oppositeFace(prevFace)) continue;
          path.push(mv);
          const stop = dfs(t.cp[cp * 10 + k], t.ep[ep * 10 + k], t.sliceP[sp * 10 + k], depth + 1, face, lastFace);
          path.pop();
          if (stop) return true;
        }
        return false;
      };
      dfs(cp0, ep0, sp0, 0, -1, -1);
    }
    return found;
  }

  /** Solve one cube. Returns the move list, or null when the node budget ran
   *  out before any complete solution was found. */
  solve(cube: CubeState, opts: SolverOptions = DEFAULT_OPTIONS): number[] | null {
    this.nodes = 0;
    this.aborted = false;
    const tw0 = twistOf(cube);
    const fl0 = flipOf(cube);
    const sl0 = sliceOf(cube);
    const h1 = this.h1(tw0, fl0, sl0);
    this.lastH1 = h1;
    this.lastD1 = -1;
    this.lastP1Count = 0;
    this.lastBestTotal = 0;
    if (h1 === 0) {
      // Already in H: phase 2 only.
      const p2 = this.searchPhase2(cpIdxOf(cube), epIdxOf(cube), slicePOf(cube), 31, opts.phase2NodeBudget);
      return p2;
    }
    let best: number[] | null = null;
    let bestTotal = 31;
    let d1 = -1;
    const trySolutions = (sols: number[][]): void => {
      // Rank the phase-1 solutions by their phase-2 lower bound first, so the
      // most promising one sets a low best total early and the rest get
      // pruned by the bound check instead of a full phase-2 search.
      const ranked = sols.map((p1) => {
        const mid = cloneState(cube);
        for (const m of p1) applyMove(mid, m);
        return { p1, mid, h2: this.h2(cpIdxOf(mid), epIdxOf(mid), slicePOf(mid)) };
      }).sort((a, b) => a.h2 - b.h2);
      for (const { p1, mid, h2 } of ranked) {
        this.aborted = false;
        if (best !== null && this.nodes > opts.globalNodeCap) break;
        if (p1.length + h2 >= bestTotal) continue;
        const p2 = this.searchPhase2(cpIdxOf(mid), epIdxOf(mid), slicePOf(mid), bestTotal - p1.length, opts.phase2NodeBudget);
        if (p2 !== null && p1.length + p2.length < bestTotal) {
          bestTotal = p1.length + p2.length;
          best = p1.concat(p2);
        }
      }
    };
    // Collect phase-1 solutions at a depth from two angles and merge them:
    // the plain enumeration (first N in move order) and the grouped one
    // (spread across first moves). Either alone misses good phase-2 starts
    // the other finds, and the merged set costs little because phase-2
    // searches are ranked by their lower bound and pruned against the best
    // total found so far.
    const collect = (limit: number, total: number, reverse: boolean): number[][] => {
      const seen = new Set<string>();
      const out: number[][] = [];
      const add = (sols: number[][]): void => {
        for (const s of sols) {
          const k = s.join(',');
          if (!seen.has(k)) { seen.add(k); out.push(s); }
        }
      };
      this.aborted = false;
      add(this.enumeratePhase1(tw0, fl0, sl0, limit, total, this.nodes + opts.phase1NodeBudget, reverse));
      this.aborted = false;
      add(this.enumerateGrouped(tw0, fl0, sl0, limit, total, this.nodes + opts.phase1NodeBudget, reverse));
      return out;
    };
    // Stage 1: find the minimal phase-1 depth with a single solution each.
    for (let limit = h1; limit <= 12; limit++) {
      this.aborted = false;
      const probe = this.enumeratePhase1(tw0, fl0, sl0, limit, 1, this.nodes + opts.phase1NodeBudget);
      if (probe.length > 0) { d1 = limit; break; }
      if (this.aborted) break;
    }
    if (d1 > 0) {
      this.lastD1 = d1;
      // Stage 2: collect a diverse set of solutions at that depth.
      const p1Start = this.nodes;
      const sols = collect(d1, opts.maxPhase1Solutions, false);
      this.lastP1Count = sols.length;
      this.lastP1Nodes = this.nodes - p1Start;
      trySolutions(sols);
    }
    if (best !== null && bestTotal > opts.extraPassThreshold && d1 > 0 && d1 < 12 && this.nodes <= opts.globalNodeCap) {
      trySolutions(collect(d1 + 1, opts.maxPhase1Extra, true));
    }
    if (best !== null && bestTotal > opts.extra2Threshold && d1 > 0 && d1 < 11 && this.nodes <= opts.globalNodeCap) {
      trySolutions(collect(d1 + 2, opts.maxPhase1Extra2, false));
    }
    if (best !== null && bestTotal > opts.extra3Threshold && d1 > 0 && d1 < 10 && this.nodes <= opts.globalNodeCap) {
      trySolutions(collect(d1 + 3, opts.maxPhase1Extra3, true));
    }
    this.lastBestTotal = bestTotal;
    return best;
  }
}

/** Solve a facelet string; returns the move string or null. */
export function solveFacelets(solver: TwoPhaseSolver, facelets: string, opts?: SolverOptions): string | null {
  const cube = fromFacelets(facelets);
  if (cube === null) return null;
  const moves = solver.solve(cube, opts);
  if (moves === null) return null;
  return moves.map(moveName).join(' ');
}

export { inverseMove };
