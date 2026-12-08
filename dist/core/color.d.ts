/** Parse #rgb, #rrggbb or rgb() into 0–255 channels; null for anything else. */
export declare function parseColor(input: string): [number, number, number] | null;
