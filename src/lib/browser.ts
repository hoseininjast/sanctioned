/**
 * Firefox exposes promise-based `browser.*`; Chrome MV3 exposes promise-based
 * `chrome.*`. Firefox also supports `chrome.*` in MV3, but prefer `browser`.
 */
type Api = typeof chrome;
const g = globalThis as unknown as { browser?: Api; chrome?: Api };
export const ext: Api = (g.browser ?? g.chrome) as Api;
