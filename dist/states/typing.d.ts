import type { CaptainState } from '../core/types';
/**
 * Eyes that read along as the user types: each keystroke moves the gaze on,
 * and a blinking caret follows. The app calls `avatar.keyStroke()` on each
 * key press. The mic flashes and the head nods on each one.
 */
export declare const typing: CaptainState;
