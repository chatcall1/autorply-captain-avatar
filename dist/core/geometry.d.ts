import type { V3 } from './types';
export declare const HEAD: {
    readonly bevel: 0.075;
    readonly margin: 0.035;
    readonly gasket: 0.02;
    readonly recess: 0.03;
};
export declare const HEADSET: {
    readonly cupY: 0.02;
    readonly cushion: 0.03;
    readonly cup: 0.092;
    readonly bandHalfW: 0.05;
    readonly bandHalfT: 0.018;
    readonly bandGap: 0.06;
    readonly boomFromCup: readonly [0.05, 0.04];
    readonly boomVia: Array<readonly [number, number, number]>;
    readonly boomTip: readonly [-0.24, 0.335, 0.35];
    readonly boomRadius: 0.011;
    readonly mic: 0.034;
};
export declare const INSET: {
    readonly plate: 0.075;
    readonly hole: number;
    readonly glass: number;
};
export interface Mesh {
    pos: number[];
    nrm: number[];
    tris: number[];
}
/** Write Roll · Yaw · Pitch into `out`, row-major. */
export declare function rotationInto(out: Float32Array, yaw: number, pitch: number, roll: number): Float32Array;
interface Corner {
    x: number;
    y: number;
    a0: number;
    a1: number;
}
export interface Shape {
    r: number;
    depth: number;
    corners: Corner[];
    hx: number;
    hy: number;
    pitch: number;
    backScrews: Array<[number, number, number]>;
    centres: Array<[number, number]>;
    /** Signed distance to the outline inset by `inset` (negative inside). */
    sd: (x: number, y: number, inset: number) => number;
}
export declare function getShape(): Shape;
/** The shell's sides and its rolled edges, front and back. */
export declare function buildBody(shape: Shape, bevelSteps?: number): Mesh;
/**
 * A solid of revolution: `profile` is [radius, distance along the axis]
 * from `origin` outward, closing on the axis at its end.
 */
export declare function buildLathe(profile: Array<[number, number]>, origin: V3, axis: V3, segments?: number): Mesh;
/**
 * A band swept along `path` in the x–y plane: a rounded-rectangle section
 * `halfT` thick across the path and `halfW` wide along z.
 */
export declare function buildBand(path: Array<[number, number]>, halfW: number, halfT: number, segments?: number): Mesh;
/** A round tube along a 3D path. */
export declare function buildTube(path: V3[], radius: number, segments?: number): Mesh;
export interface HeadsetLayout {
    sideX: number;
    top: number;
    outer: number;
}
/**
 * What each vertex belongs to. It picks the material and how the vertex
 * moves: the headset and the boom have their own motion in the entrance.
 */
export declare const PART: {
    readonly shell: 0;
    readonly cup: 1;
    readonly rubber: 2;
    readonly boom: 3;
    readonly front: 4;
    readonly back: 5;
};
export type Part = (typeof PART)[keyof typeof PART];
/** Every mesh in one buffer: x, y, z, nx, ny, nz, part per vertex, and triangle indices. */
export interface Scene {
    vertices: Float32Array;
    indices: Uint16Array;
    headset: HeadsetLayout;
}
export declare const STRIDE = 7;
export declare function buildScene(shape: Shape): Scene;
export {};
