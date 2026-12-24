import { theme as antdTheme, type ThemeConfig } from 'antd';
import { THEME_COLORS, THEME_MODES, type ThemeColor, type ThemeMode } from '../types/settings';
import {
  KNIFE4J_STORAGE_KEYS,
  getKnife4jStorageItem,
  removeKnife4jStorageItem,
  setKnife4jStorageItem,
} from '../storage/knife4jStorage';

export type ResolvedColorScheme = 'light' | 'dark';

export interface ThemeColorPreset {
  readonly key: ThemeColor;
  readonly swatch: string;
  readonly light: {
    readonly primary: string;
    readonly primaryHover: string;
    readonly primaryActive: string;
    readonly tabSelected: string;
    readonly menuSelectedBg: string;
    readonly menuSelectedText: string;
  };
  readonly dark: {
    readonly primary: string;
    readonly primaryHover: string;
    readonly primaryActive: string;
    readonly tabSelected: string;
    readonly menuSelectedBg: string;
    readonly menuSelectedText: string;
  };
}

export const THEME_COLOR_PRESETS: Record<ThemeColor, ThemeColorPreset> = {
  blue: {
    key: 'blue',
    swatch: '#2563eb',
    light: {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryActive: '#1e40af',
      tabSelected: '#1d4ed8',
      menuSelectedBg: '#bfdbfe',
      menuSelectedText: '#1e3a8a',
    },
    dark: {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryActive: '#1e40af',
      tabSelected: '#60a5fa',
      menuSelectedBg: 'rgba(59, 130, 246, 0.24)',
      menuSelectedText: '#bfdbfe',
    },
  },
  teal: {
    key: 'teal',
    swatch: '#0f766e',
    light: {
      primary: '#0f766e',
      primaryHover: '#115e59',
      primaryActive: '#134e4a',
      tabSelected: '#0f766e',
      menuSelectedBg: '#ccfbf1',
      menuSelectedText: '#115e59',
    },
    dark: {
      primary: '#0f766e',
      primaryHover: '#115e59',
      primaryActive: '#134e4a',
      tabSelected: '#2dd4bf',
      menuSelectedBg: 'rgba(20, 184, 166, 0.24)',
      menuSelectedText: '#99f6e4',
    },
  },
  green: {
    key: 'green',
    swatch: '#047857',
    light: {
      primary: '#047857',
      primaryHover: '#065f46',
      primaryActive: '#064e3b',
      tabSelected: '#047857',
      menuSelectedBg: '#d1fae5',
      menuSelectedText: '#065f46',
    },
    dark: {
      primary: '#047857',
      primaryHover: '#065f46',
      primaryActive: '#064e3b',
      tabSelected: '#34d399',
      menuSelectedBg: 'rgba(16, 185, 129, 0.24)',
      menuSelectedText: '#a7f3d0',
    },
  },
  purple: {
    key: 'purple',
    swatch: '#6d28d9',
    light: {
      primary: '#6d28d9',
      primaryHover: '#5b21b6',
      primaryActive: '#4c1d95',
      tabSelected: '#6d28d9',
      menuSelectedBg: '#ede9fe',
      menuSelectedText: '#4c1d95',
    },
    dark: {
      primary: '#6d28d9',
      primaryHover: '#5b21b6',
      primaryActive: '#4c1d95',
      tabSelected: '#c4b5fd',
      menuSelectedBg: 'rgba(139, 92, 246, 0.26)',
      menuSelectedText: '#ddd6fe',
    },
  },
  orange: {
    key: 'orange',
    swatch: '#b45309',
    light: {
      primary: '#b45309',
      primaryHover: '#92400e',
      primaryActive: '#78350f',
      tabSelected: '#b45309',
      menuSelectedBg: '#fef3c7',
      menuSelectedText: '#78350f',
    },
    dark: {
      primary: '#b45309',
      primaryHover: '#92400e',
      primaryActive: '#78350f',
      tabSelected: '#fbbf24',
      menuSelectedBg: 'rgba(245, 158, 11, 0.24)',
      menuSelectedText: '#fde68a',
    },
  },
};

export function normalizeThemeMode(value: unknown): ThemeMode | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  return (THEME_MODES as readonly string[]).includes(normalized) ? (normalized as ThemeMode) : undefined;
}

export function normalizeThemeColor(value: unknown): ThemeColor | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  return (THEME_COLORS as readonly string[]).includes(normalized) ? (normalized as ThemeColor) : undefined;
}

export function resolveColorScheme(mode: ThemeMode, systemPrefersDark: boolean): ResolvedColorScheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

/**
 * Two-state header toggle rule:
 * 1. Switch to the opposite of the currently rendered scheme.
 * 2. If the target matches the current system preference, return 'system' (remove override).
 * 3. Otherwise return the literal override ('light' or 'dark').
 */
export function computeTwoStateToggleNextMode(currentMode: ThemeMode, systemPrefersDark: boolean): ThemeMode {
  const rendered = resolveColorScheme(currentMode, systemPrefersDark);
  const target: ResolvedColorScheme = rendered === 'dark' ? 'light' : 'dark';
  const systemScheme: ResolvedColorScheme = systemPrefersDark ? 'dark' : 'light';
  return target === systemScheme ? 'system' : target;
}

export function readStoredColorScheme(storage: Pick<Storage, 'getItem'>): ThemeMode {
  const raw = getKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.colorScheme);
  const normalized = normalizeThemeMode(raw);
  return normalized === 'light' || normalized === 'dark' ? normalized : 'system';
}

export function readStoredThemeColor(storage: Pick<Storage, 'getItem'>): ThemeColor {
  const raw = getKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.themeColor);
  return normalizeThemeColor(raw) ?? 'blue';
}

export function syncThemeStorage(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  themeMode: ThemeMode,
  themeColor: ThemeColor,
): void {
  if (themeMode === 'system') {
    removeKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.colorScheme);
  } else {
    setKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.colorScheme, themeMode);
  }

  if (themeColor === 'blue') {
    removeKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.themeColor);
  } else {
    setKnife4jStorageItem(storage, KNIFE4J_STORAGE_KEYS.themeColor, themeColor);
  }
}

export function syncDocumentTheme(themeMode: ThemeMode, themeColor: ThemeColor): void {
  if (typeof document === 'undefined') return;

  const metaContent = themeMode === 'system' ? 'light dark' : themeMode;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta && document.head) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    document.head.appendChild(meta);
  }
  if (meta && meta.content !== metaContent) {
    meta.content = metaContent;
  }

  const root = document.documentElement;
  if (themeMode === 'system') {
    delete root.dataset.colorScheme;
  } else {
    root.dataset.colorScheme = themeMode;
  }

  if (themeColor === 'blue') {
    delete root.dataset.themeColor;
  } else {
    root.dataset.themeColor = themeColor;
  }
}

const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', Roboto, sans-serif";

export function buildAntdThemeConfig(scheme: ResolvedColorScheme, themeColor: ThemeColor): ThemeConfig {
  const preset = THEME_COLOR_PRESETS[themeColor] ?? THEME_COLOR_PRESETS.blue;
  const accent = scheme === 'dark' ? preset.dark : preset.light;
  const isDark = scheme === 'dark';

  return {
    algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: isDark
      ? {
          colorPrimary: accent.primary,
          colorInfo: accent.primary,
          colorLink: accent.tabSelected,
          colorLinkHover: accent.menuSelectedText,
          colorLinkActive: accent.tabSelected,
          colorBgBase: '#111827',
          colorBgContainer: '#111827',
          colorBgElevated: '#1e293b',
          colorBgLayout: '#0b1120',
          colorText: '#f1f5f9',
          colorTextSecondary: '#cbd5e1',
          colorTextDescription: '#cbd5e1',
          colorTextTertiary: '#94a3b8',
          colorBorder: '#334155',
          colorBorderSecondary: '#243044',
          borderRadius: 7,
          fontFamily: FONT_FAMILY,
        }
      : {
          colorPrimary: accent.primary,
          colorInfo: accent.primary,
          colorText: '#0f172a',
          colorTextSecondary: '#475569',
          colorTextDescription: '#475569',
          colorBorder: '#e2e8f0',
          colorBorderSecondary: '#eef2f6',
          borderRadius: 7,
          fontFamily: FONT_FAMILY,
        },
    components: {
      Menu: {
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: isDark ? '#cbd5e1' : '#334155',
        itemHoverBg: isDark ? '#1e293b' : '#f1f5f9',
        itemHoverColor: isDark ? '#f8fafc' : '#0f172a',
        itemSelectedBg: accent.menuSelectedBg,
        itemSelectedColor: accent.menuSelectedText,
        itemHeight: 36,
        itemMarginBlock: 2,
        itemMarginInline: 0,
        itemBorderRadius: 6,
      },
      Tabs: {
        itemSelectedColor: accent.tabSelected,
        cardBg: 'transparent',
      },
      Table: {
        headerBg: isDark ? '#162032' : '#f8fafc',
        headerColor: isDark ? '#cbd5e1' : '#475569',
        borderColor: isDark ? '#243044' : '#eef2f6',
        rowHoverBg: isDark ? '#162032' : '#f8fafc',
      },
      Card: {
        headerFontSizeSM: 13.5,
      },
      Button: {
        colorPrimary: accent.primary,
        colorPrimaryHover: accent.primaryHover,
        colorPrimaryActive: accent.primaryActive,
      },
      Radio: {
        buttonSolidCheckedBg: accent.primary,
        buttonSolidCheckedHoverBg: accent.primaryHover,
        buttonSolidCheckedActiveBg: accent.primaryActive,
        buttonSolidCheckedColor: '#ffffff',
      },
    },
  };
}
