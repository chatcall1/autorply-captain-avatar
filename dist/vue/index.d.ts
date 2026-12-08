import { type PropType } from 'vue';
import type { CaptainState } from '../core/types';
import type { CaptainTheme } from '../themes';
export declare const CaptainAvatarView: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    state: {
        type: StringConstructor;
        default: undefined;
    };
    states: {
        type: PropType<CaptainState[]>;
        default: undefined;
    };
    size: {
        type: NumberConstructor;
        default: undefined;
    };
    theme: {
        type: PropType<CaptainTheme>;
        default: undefined;
    };
    speed: {
        type: NumberConstructor;
        default: undefined;
    };
    paused: {
        type: BooleanConstructor;
        default: undefined;
    };
    interactive: {
        type: BooleanConstructor;
        default: undefined;
    };
    floorShadow: {
        type: BooleanConstructor;
        default: undefined;
    };
    seed: {
        type: NumberConstructor;
        default: undefined;
    };
    entrance: {
        type: BooleanConstructor;
        default: undefined;
    };
    orbit: {
        type: BooleanConstructor;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}> | null, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    ready: () => true;
    unsupported: () => true;
    enterStart: () => true;
    enterEnd: () => true;
    stateChange: (_detail: {
        from: string;
        to: string;
    }) => true;
    poke: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    state: {
        type: StringConstructor;
        default: undefined;
    };
    states: {
        type: PropType<CaptainState[]>;
        default: undefined;
    };
    size: {
        type: NumberConstructor;
        default: undefined;
    };
    theme: {
        type: PropType<CaptainTheme>;
        default: undefined;
    };
    speed: {
        type: NumberConstructor;
        default: undefined;
    };
    paused: {
        type: BooleanConstructor;
        default: undefined;
    };
    interactive: {
        type: BooleanConstructor;
        default: undefined;
    };
    floorShadow: {
        type: BooleanConstructor;
        default: undefined;
    };
    seed: {
        type: NumberConstructor;
        default: undefined;
    };
    entrance: {
        type: BooleanConstructor;
        default: undefined;
    };
    orbit: {
        type: BooleanConstructor;
        default: undefined;
    };
    label: {
        type: StringConstructor;
        default: undefined;
    };
}>> & Readonly<{
    onReady?: (() => any) | undefined;
    onUnsupported?: (() => any) | undefined;
    onPoke?: (() => any) | undefined;
    onEnterStart?: (() => any) | undefined;
    onEnterEnd?: (() => any) | undefined;
    onStateChange?: ((_detail: {
        from: string;
        to: string;
    }) => any) | undefined;
}>, {
    label: string;
    state: string;
    states: CaptainState[];
    size: number;
    theme: CaptainTheme;
    speed: number;
    paused: boolean;
    interactive: boolean;
    floorShadow: boolean;
    seed: number;
    entrance: boolean;
    orbit: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export { CaptainAvatarView as CaptainAvatar };
export type { CaptainAvatarOptions } from '../avatar';
