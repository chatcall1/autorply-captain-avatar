export type V3 = [number, number, number];
export type RGB = [number, number, number];
/** The live parameters a face is drawn from. */
export interface FaceParams {
    lookX: number;
    lookY: number;
    blink: number;
    time: number;
    side: number;
    seed: number;
    read: number;
    sinceKey: number;
}
/** The LED matrix. Faces draw in face-area cells; the matrix reaches past them by `ox`, `oy`. */
export interface Grid {
    v: Float32Array;
    cols: number;
    rows: number;
    ox: number;
    oy: number;
}
/** The light a state shows on the screen and on the headset's mic. */
export interface StateLight {
    screen: RGB | null;
    mic: RGB;
    pulse: (t: number, sinceKey: number) => number;
}
export interface Pose {
    yaw: number;
    pitch: number;
    roll: number;
    x: number;
    lift: number;
    sx: number;
    sy: number;
    headsetDrop: number;
    headsetSpread: number;
    headsetScale: number;
    micPower: number;
    boomSwing: number;
}
/** What a state's motion writes each step. Springs chase these values. */
export interface MotionTargets {
    yaw: number;
    pitch: number;
    roll: number;
    sway: number;
    bob: number;
    lookX: number;
    lookY: number;
    freq: number;
    damping: number;
    shake: number;
}
export interface MotionContext {
    t: number;
    since: number;
    rand: () => number;
    glance: {
        yaw: number;
        pitch: number;
        x: number;
        y: number;
    };
    face: FaceParams;
    target: MotionTargets;
    hop(height: number, spin: number): void;
    kickPitch(v: number): void;
    /**
     * A repeating timer, reset when the state changes. It fires `first()`
     * seconds after the first call, then every `next()` seconds.
     */
    every(key: string, first: () => number, next: () => number): boolean;
}
/**
 * One state: its face on the screen, its light and its motion. Import only
 * the states you use and pass them to the avatar.
 */
export interface CaptainState {
    name: string;
    face: (g: Grid, f: FaceParams) => void;
    light: StateLight;
    motion?: (m: MotionContext) => void;
    rest?: Partial<Pose>;
    followsPointer?: boolean;
    pointerRoll?: number;
    /**
     * The most frames a second this state needs while nothing else moves:
     * no hop, no entrance, no face change, no pointer. Leave it out for
     * the display's full rate.
     */
    calmFps?: number;
}
