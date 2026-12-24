import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { theme as antdTheme } from 'antd';
import { KNIFE4J_STORAGE_KEYS } from '../storage/knife4jStorage';
import {
  buildAntdThemeConfig,
  computeTwoStateToggleNextMode,
  normalizeThemeColor,
  normalizeThemeMode,
  readStoredColorScheme,
  readStoredThemeColor,
  resolveColorScheme,
  syncThemeStorage,
  THEME_COLOR_PRESETS,
} from './themeConfig';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe('themeConfig normalization and resolution', () => {
  it('normalizes valid theme modes and accent colors and drops unknown values', () => {
    expect(normalizeThemeMode('dark')).toBe('dark');
    expect(normalizeThemeMode(' LIGHT ')).toBe('light');
    expect(normalizeThemeMode('system')).toBe('system');
    expect(normalizeThemeMode('sepia')).toBeUndefined();
    expect(normalizeThemeMode(null)).toBeUndefined();

    expect(normalizeThemeColor('blue')).toBe('blue');
    expect(normalizeThemeColor(' TEAL ')).toBe('teal');
    expect(normalizeThemeColor('purple')).toBe('purple');
    expect(normalizeThemeColor('pink')).toBeUndefined();
    expect(normalizeThemeColor(42)).toBeUndefined();
  });

  it('resolves color scheme from mode and system preference', () => {
    expect(resolveColorScheme('system', false)).toBe('light');
    expect(resolveColorScheme('system', true)).toBe('dark');
    expect(resolveColorScheme('light', true)).toBe('light');
    expect(resolveColorScheme('dark', false)).toBe('dark');
  });

  it('follows two-state toggle semantics without invisibly pinning to the system preference', () => {
    // OS is light, following system -> toggles to explicit dark
    expect(computeTwoStateToggleNextMode('system', false)).toBe('dark');
    // OS is light, explicitly dark -> toggles back to system (removes override)
    expect(computeTwoStateToggleNextMode('dark', false)).toBe('system');
    // OS is dark, following system -> toggles to explicit light
    expect(computeTwoStateToggleNextMode('system', true)).toBe('light');
    // OS is dark, explicitly light -> toggles back to system (removes override)
    expect(computeTwoStateToggleNextMode('light', true)).toBe('system');
    // OS switched to dark while pinned to dark -> toggle switches to explicit light
    expect(computeTwoStateToggleNextMode('dark', true)).toBe('light');
    // OS switched to light while pinned to light -> toggle switches to explicit dark
    expect(computeTwoStateToggleNextMode('light', false)).toBe('dark');
  });

  it('removes storage entries when returning to system scheme or default blue accent', () => {
    const storage = createMemoryStorage();
    syncThemeStorage(storage, 'dark', 'purple');
    expect(storage.dump()).toEqual({
      [KNIFE4J_STORAGE_KEYS.colorScheme]: 'dark',
      [KNIFE4J_STORAGE_KEYS.themeColor]: 'purple',
    });
    expect(readStoredColorScheme(storage)).toBe('dark');
    expect(readStoredThemeColor(storage)).toBe('purple');

    syncThemeStorage(storage, 'system', 'blue');
    expect(storage.dump()).toEqual({});
    expect(readStoredColorScheme(storage)).toBe('system');
    expect(readStoredThemeColor(storage)).toBe('blue');
  });

  it('builds light and dark Ant Design theme configs with the selected accent preset', () => {
    const lightTeal = buildAntdThemeConfig('light', 'teal');
    expect(lightTeal.algorithm).toBe(antdTheme.defaultAlgorithm);
    expect(lightTeal.token?.colorPrimary).toBe(THEME_COLOR_PRESETS.teal.light.primary);

    const darkOrange = buildAntdThemeConfig('dark', 'orange');
    expect(darkOrange.algorithm).toBe(antdTheme.darkAlgorithm);
    expect(darkOrange.token?.colorPrimary).toBe(THEME_COLOR_PRESETS.orange.dark.primary);
    expect(darkOrange.token?.colorBgBase).toBe('#111827');
  });
});

describe('public/theme-init.js FOUC bootstrap', () => {
  const bootstrapSource = readFileSync(path.resolve(__dirname, '../../public/theme-init.js'), 'utf8');

  function runBootstrap(getItem: (key: string) => string | null) {
    const meta = { content: 'light dark' };
    const dataset: Record<string, string | undefined> = {};
    const context = vm.createContext({
      localStorage: { getItem },
      document: {
        documentElement: { dataset },
        querySelector: (selector: string) => (selector === 'meta[name="color-scheme"]' ? meta : null),
      },
    });
    vm.runInContext(bootstrapSource, context);
    return { meta, dataset };
  }

  it('applies stored dark scheme and accent preset before first paint', () => {
    const store: Record<string, string> = {
      [KNIFE4J_STORAGE_KEYS.colorScheme]: 'dark',
      [KNIFE4J_STORAGE_KEYS.themeColor]: 'teal',
    };
    const { meta, dataset } = runBootstrap((key) => store[key] ?? null);
    expect(meta.content).toBe('dark');
    expect(dataset.colorScheme).toBe('dark');
    expect(dataset.themeColor).toBe('teal');
  });

  it('ignores unknown values and falls back cleanly when localStorage throws', () => {
    const invalid = runBootstrap((key) => (key === KNIFE4J_STORAGE_KEYS.colorScheme ? 'sepia' : 'pink'));
    expect(invalid.meta.content).toBe('light dark');
    expect(invalid.dataset.colorScheme).toBeUndefined();
    expect(invalid.dataset.themeColor).toBeUndefined();

    const blocked = runBootstrap(() => {
      throw new Error('storage blocked');
    });
    expect(blocked.meta.content).toBe('light dark');
    expect(blocked.dataset.colorScheme).toBeUndefined();
    expect(blocked.dataset.themeColor).toBeUndefined();
  });
});
