import type { FaceParams, Grid } from './types';
export declare const COLS = 24;
export declare const ROWS = 18;
export declare const EYE_L = 6;
export declare const EYE_R = 11;
export declare const EYE_TOP = 3;
export declare const EYE_W = 3;
export declare const EYE_H = 6;
export declare const EYE_MID = 10;
/** A matrix of `cols` × `rows` (each at least the face area, by even steps) with the face area centred. */
export declare function makeGrid(cols: number, rows: number): Grid;
/** Light one cell, in face-area coordinates. The brighter value wins. */
export declare const put: (g: Grid, c: number, r: number, v: number) => void;
export declare const rect: (g: Grid, c: number, r: number, w: number, h: number, v: number) => void;
/** A sprite: '#' full, '+' half, '.' off. */
export declare const sprite: (g: Grid, c: number, r: number, rows: string[], v: number) => void;
/** A pill: a rect with dim corners. `lid` dims the top row. */
export declare function pill(g: Grid, c: number, r: number, w: number, h: number, v: number, lid?: number): void;
/**
 * The Captain's two pill eyes, `h` tall, closing toward their middle.
 * `lookX` and `lookY` shift where they look on top of the face's own look.
 */
export declare function eyes(g: Grid, f: FaceParams, h?: number, v?: number, dy?: number, lid?: number, lookX?: number, lookY?: number): void;
/** A smooth 1D value noise from a few incommensurate sines, about 0–1. */
export declare const noise: (x: number) => number;
export declare const clamp: (v: number, lo: number, hi: number) => number;
