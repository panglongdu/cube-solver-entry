# Cube Solver — Rubik's Cube Solver (make.fun)

[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/panglongdu/cube-solver-entry/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/panglongdu/cube-solver-entry/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

A Rubik's Cube solver written from scratch for the [make.fun rubiks-cube-solver-01-run-20261129 bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129).

## How it works

Herbert Kociemba's two-phase algorithm, implemented from the cube's own
definitions (no copied solver code):

- **Cube model** (`cube.ts`) — the cubie model (corner/edge permutation and
  orientation), the six face turns, facelet parsing, and the six Kociemba
  coordinates (corner twist, edge flip, UD-slice positions, corner and edge
  permutations, slice permutation) with move tables derived from the face
  turns.
- **Search** (`solver.ts`) — phase 1 brings the cube into the H subgroup
  (oriented corners/edges, slice edges in the slice) with IDA\* over two
  combined pruning tables; phase 2 solves inside H with the 10 subgroup
  moves over two more pruning tables. All four pruning tables are built by
  breadth-first search at startup. Phase-1 solutions are enumerated from
  two angles (plain move order and spread across first moves) at the minimal
  depth and at depths +1/+2/+3, ranked by their phase-2 lower bound, and the
  shortest total wins. The search is budgeted by nodes, never by the clock,
  so two runs answer byte for byte the same.
- **Entry point** (`main.ts`) — reads `/input/<id>/cube.txt` and writes
  `/output/<id>/solution.txt` for every instance of a set in one run.

## Results

- Practice set: **614,161** (house baseline two-phase 1.0.0 scores 564,967),
  average solution 21.0 moves, all 10 instances solved.
- 30 random 16–18 move scrambles: all solved, average 20.9 moves, worst
  single cube 0.5 s; a full 10-cube set runs in about 2 s on this machine
  against the 60 s budget.

## Run locally

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

(`practice/` is the kit's practice set; the entry itself ships no practice data.)
