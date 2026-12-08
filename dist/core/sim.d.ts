import type { CaptainState, FaceParams, Pose } from './types';
export declare const BASE_POSE: Pose;
export declare class CaptainSim {
    state: CaptainState;
    shown: CaptainState;
    previous: CaptainState;
    reaction: CaptainState | null;
    onEnterEnd: (() => void) | null;
    switched: number;
    age: number;
    time: number;
    since: number;
    pose: Pose;
    face: FaceParams;
    pointer: {
        x: number;
        y: number;
    } | null;
    view: {
        yaw: number;
        pitch: number;
    };
    dragging: boolean;
    private strokes;
    private lastStroke;
    private readPos;
    private viewYaw;
    private viewPitch;
    private yaw;
    private pitch;
    private roll;
    private sway;
    private squash;
    private spread;
    private swing;
    private jump;
    private random;
    private glance;
    private nextGlance;
    private nextBlink;
    private blinkAge;
    private reactUntil;
    private entering;
    private timers;
    private target;
    private ctx;
    constructor(seed: number, state: CaptainState);
    setState(s: CaptainState): void;
    /** Nothing is moving fast: no hop, no entrance, no recent face change, no reaction. */
    get calm(): boolean;
    /** Whether a drag has turned the head away from the state's pose. */
    get viewing(): boolean;
    private get settled();
    /** Turn the head back to the state's pose, the short way round. */
    resetView(): void;
    /** The user pressed a key: a tick of the mic light, a tiny nod, and the eyes read on. */
    keyStroke(): void;
    /** A click: a hop with a full turn and the reaction face. */
    /** Pop in, put the headset on, and switch the mic and the screen on. */
    enter(): void;
    poke(): void;
    hop(height: number, spin: number): void;
    update(dt: number): void;
    private step;
}
/** The still pose of a state, for reduced motion and paused avatars. */
export declare function restPose(state: CaptainState): Pose;
