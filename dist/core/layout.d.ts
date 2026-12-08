import type { HeadsetLayout, Shape } from './geometry';
export interface Frame {
    box: number;
    padTop: number;
    padBottom: number;
    padSide: number;
    unit: number;
    cx: number;
    cy: number;
}
export declare function frameFor(shape: Shape, headset: HeadsetLayout, box: number): Frame;
