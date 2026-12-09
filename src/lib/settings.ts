import { ext } from './browser';

export type LanguagePref = 'auto' | 'en' | 'fa';

export interface Settings {
  language: LanguagePref;
  /** Optional block-page heuristic (content script). Off by default. */
  heuristic: boolean;
  /** Show a short text on the toolbar badge in addition to the color. */
  badgeText: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'auto',
  heuristic: false,
  badgeText: true,
};

const KEY = 'settings';

/** Settings live in storage.local only, never storage.sync. */
export async function getSettings(): Promise<Settings> {
  try {
    const stored = await ext.storage.local.get(KEY);
    return { ...DEFAULT_SETTINGS, ...((stored?.[KEY] as Partial<Settings>) ?? {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await ext.storage.local.set({ [KEY]: next });
  return next;
}
