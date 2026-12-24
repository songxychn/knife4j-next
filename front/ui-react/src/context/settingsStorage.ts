import { isRecord } from 'knife4j-core';
import { DEFAULT_LANGUAGE, normalizeSupportedLanguage } from '../locales/language';
import { normalizeThemeColor, normalizeThemeMode } from '../theme/themeConfig';
import { DEFAULT_SETTINGS, type AppSettings } from '../types/settings';

export const SETTINGS_STORAGE_VERSION = 2;

export type SettingsOverrides = Partial<AppSettings>;

export function resolveAppSettings(serverSettings: SettingsOverrides, userOverrides: SettingsOverrides): AppSettings {
  return { ...DEFAULT_SETTINGS, ...serverSettings, ...userOverrides };
}

function sanitizeOverrides(value: unknown): SettingsOverrides {
  if (!isRecord(value)) return {};

  const overrides = { ...value } as SettingsOverrides;
  const language = normalizeSupportedLanguage(value.language);
  if (language) {
    overrides.language = language;
  } else {
    delete overrides.language;
  }

  const themeMode = normalizeThemeMode(value.themeMode);
  if (themeMode && themeMode !== DEFAULT_SETTINGS.themeMode) {
    overrides.themeMode = themeMode;
  } else {
    delete overrides.themeMode;
  }

  const themeColor = normalizeThemeColor(value.themeColor);
  if (themeColor && themeColor !== DEFAULT_SETTINGS.themeColor) {
    overrides.themeColor = themeColor;
  } else {
    delete overrides.themeColor;
  }

  return overrides;
}

function migrateLegacyOverrides(value: unknown): SettingsOverrides {
  if (!isRecord(value)) return {};

  const sanitized = sanitizeOverrides(value);
  const overrides: SettingsOverrides = {};
  if (sanitized.language && sanitized.language !== DEFAULT_LANGUAGE) {
    overrides.language = sanitized.language;
  }

  (Object.keys(DEFAULT_SETTINGS) as Array<keyof AppSettings>).forEach((key) => {
    const setting = sanitized[key];
    if (setting !== undefined && setting !== DEFAULT_SETTINGS[key]) {
      overrides[key] = setting as never;
    }
  });
  return overrides;
}

export function readSettingsOverrides(value: unknown): SettingsOverrides {
  if (isRecord(value) && value.version === SETTINGS_STORAGE_VERSION && isRecord(value.overrides)) {
    return sanitizeOverrides(value.overrides);
  }
  return migrateLegacyOverrides(value);
}
