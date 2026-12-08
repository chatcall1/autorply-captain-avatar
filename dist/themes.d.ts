export interface CaptainTheme {
    name: string;
    color: string;
    trimColor: string;
    headsetColor: string;
    screenColor: string;
}
/** Chatwoot blue, steel cups, a graphite headset. The default. */
export declare const classic: CaptainTheme;
/** A deep navy shell with cyan LEDs. */
export declare const midnight: CaptainTheme;
/** A white shell with a dark headset. */
export declare const snow: CaptainTheme;
/** A violet shell with lilac cups. */
export declare const grape: CaptainTheme;
/** Every built-in theme. Importing this pulls in all of them. */
export declare const allThemes: CaptainTheme[];
