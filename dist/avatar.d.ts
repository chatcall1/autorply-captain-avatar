import type { CaptainState } from './core/types';
import { type CaptainTheme } from './themes';
/** Below this size, in px, the avatar draws low detail so its face stays readable. */
export declare const SMALL_SIZE = 64;
export interface CaptainAvatarOptions {
    /** The name of the state to show. Unknown names fall back to `idle`. Default `idle`. */
    state?: string;
    /**
     * The states this avatar can show. `idle` is always included. Import
     * only the ones you use, or pass `allStates`.
     */
    states?: CaptainState[];
    /** The box the avatar rests in, in px. Hops and the glow reach past it. Default `160`. */
    size?: number;
    /** The colour set. Default `classic`. */
    theme?: CaptainTheme;
    /** Multiplier on every animation's speed. Default `1`. */
    speed?: number;
    /** Hold the state's still pose. */
    paused?: boolean;
    /** Follow the pointer, and hop and spin on a click. Default `true`. */
    interactive?: boolean;
    /** Draw the soft shadow on the floor under the head. Default `true`. */
    floorShadow?: boolean;
    /** 0–1, offsets the blinks and glances. Default random. */
    seed?: number;
    /** Play the entrance once the avatar is ready. Default `false`. */
    entrance?: boolean;
    /**
     * Drag to turn the head and look around it, like turning a globe. It
     * stays where you leave it, and a click turns it back. On touch screens
     * the avatar takes over touch gestures. Default `false`.
     */
    orbit?: boolean;
    /** The accessible label. Default `Captain, <state>`. */
    label?: string;
}
/** What each event passes to its listeners. */
export interface CaptainAvatarEvents {
    /** The shaders are compiled and the first frame is on screen. */
    ready: undefined;
    /** The avatar stopped rendering for good: the graphics context was lost and did not come back. */
    unsupported: undefined;
    /** The entrance started. */
    enterstart: undefined;
    /** The entrance finished. Fires at once when the entrance is skipped. */
    enterend: undefined;
    /** The state changed through `update`. */
    statechange: {
        from: string;
        to: string;
    };
    /** The avatar was clicked while interactive. */
    poke: undefined;
}
export type CaptainAvatarEvent = keyof CaptainAvatarEvents;
export interface CaptainAvatar {
    /** Whether the avatar renders. False where WebGL2 is missing; then every method does nothing. */
    readonly supported: boolean;
    /** The canvas it draws into, or null when it does not render. */
    readonly canvas: HTMLCanvasElement | null;
    /** Change any options. Leave a key out to keep its value; pass `undefined` to go back to the default. */
    update(options: CaptainAvatarOptions): void;
    /** A hop with a spin, and the happy face if `happy` was passed. */
    poke(): void;
    /** Play the entrance. While still, it is skipped and both its events fire at once. */
    enter(): void;
    /**
     * Tell the avatar the user pressed a key. Call it from an input's `input`
     * event. In `typing`, the eyes read on, the mic light ticks and the
     * head nods.
     */
    keyStroke(): void;
    /** Listen for an event. Returns a function that stops listening. */
    on<E extends CaptainAvatarEvent>(event: E, listener: (detail: CaptainAvatarEvents[E]) => void): () => void;
    /** Stop, remove the canvas, release the element and drop every listener. */
    destroy(): void;
}
export declare function createCaptainAvatar(el: HTMLElement, options?: CaptainAvatarOptions): CaptainAvatar;
