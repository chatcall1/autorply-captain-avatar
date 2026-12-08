/**
 * Whether the avatar can render here. Checked once per page: it makes a
 * throwaway WebGL2 context and releases it at once. Where it is false,
 * `createCaptainAvatar` renders nothing and its handle does nothing.
 * Internal: an app that wants to skip loading the avatar does the same
 * check itself, with `failIfMajorPerformanceCaveat: true`.
 */
export declare function isCaptainAvatarSupported(): boolean;
