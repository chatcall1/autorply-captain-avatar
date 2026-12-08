import type { CaptainSim } from './sim';
import type { CaptainState, Grid } from './types';
export declare class LedScreen {
    readonly grid: Grid;
    readonly bytes: Uint8Array;
    private prev;
    private row;
    private prevFace;
    constructor(cols: number, rows: number);
    /** Compose this frame. Without a sim, draw the state's still face. */
    compose(sim: CaptainSim | null, state: CaptainState): Uint8Array;
    private pack;
}
