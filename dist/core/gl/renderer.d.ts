import type { Frame } from '../layout';
import type { CaptainSim } from '../sim';
import type { CaptainState, Pose, RGB } from '../types';
export interface Palette {
    shell: RGB;
    trim: RGB;
    rubber: RGB;
    led: RGB;
}
export interface DrawOptions {
    floorShadow: boolean;
    low: boolean;
}
/** The context the avatar asks for. A software-rendered context is refused. */
export declare const CONTEXT_ATTRIBUTES: WebGLContextAttributes;
export declare const headsetLayout: () => import("../geometry").HeadsetLayout;
export declare class GLRenderer {
    private gl;
    private shape;
    private parallel;
    private programs;
    private linked;
    private hu;
    private su;
    private headVao;
    private spriteVao;
    private buffers;
    private ledTex;
    private count;
    private led;
    private padded;
    private padW;
    private padH;
    private R;
    private albedo;
    private ledColor;
    private micColor;
    private micHot;
    private micLit;
    private micShoulder;
    private micEdge;
    private rgbA;
    private rgbB;
    private rgbC;
    private rgbD;
    constructor(gl: WebGL2RenderingContext);
    /** Make every GPU resource. Called again after the context is restored. */
    build(): void;
    /**
     * Whether the shaders are ready. With parallel compiling, this does not
     * block, so the page stays responsive while they compile.
     */
    ready(): boolean;
    draw(frame: Frame, dpr: number, pose: Pose, sim: CaptainSim | null, state: CaptainState, palette: Palette, opts: DrawOptions): void;
    private uploadLeds;
    private drawMic;
    /** Free every GPU resource. The context stays; the caller drops it. */
    dispose(): void;
    /** After a context loss: forget the dead resources, so `build` starts clean. */
    forget(): void;
}
