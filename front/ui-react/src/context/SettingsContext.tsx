import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, type AppSettings } from '../types/settings';
import { KNIFE4J_STORAGE_KEYS, getKnife4jStorageItem, setKnife4jStorageItem } from '../storage/knife4jStorage';
import { readStoredColorScheme, readStoredThemeColor, syncThemeStorage } from '../theme/themeConfig';
import {
  readSettingsOverrides,
  resolveAppSettings,
  SETTINGS_STORAGE_VERSION,
  type SettingsOverrides,
} from './settingsStorage';

interface StoredSettings {
  version: typeof SETTINGS_STORAGE_VERSION;
  overrides: SettingsOverrides;
}

function loadOverrides(): SettingsOverrides {
  let overrides: SettingsOverrides = {};
  try {
    const raw = getKnife4jStorageItem(localStorage, KNIFE4J_STORAGE_KEYS.settings);
    if (raw) {
      overrides = readSettingsOverrides(JSON.parse(raw) as unknown);
    }
  } catch {
    overrides = {};
  }

  if (overrides.themeMode === undefined) {
    const storedScheme = readStoredColorScheme(localStorage);
    if (storedScheme !== DEFAULT_SETTINGS.themeMode) {
      overrides = { ...overrides, themeMode: storedScheme };
    }
  }
  if (overrides.themeColor === undefined) {
    const storedColor = readStoredThemeColor(localStorage);
    if (storedColor !== DEFAULT_SETTINGS.themeColor) {
      overrides = { ...overrides, themeColor: storedColor };
    }
  }
  return overrides;
}

function saveOverrides(overrides: SettingsOverrides): boolean {
  try {
    const payload: StoredSettings = { version: SETTINGS_STORAGE_VERSION, overrides };
    return setKnife4jStorageItem(localStorage, KNIFE4J_STORAGE_KEYS.settings, JSON.stringify(payload));
  } catch {
    return false;
  }
}

function shallowEqualSettings(a: SettingsOverrides, b: SettingsOverrides): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const typedKey = key as keyof AppSettings;
    if (a[typedKey] !== b[typedKey]) return false;
  }
  return true;
}

interface SettingsContextValue {
  settings: AppSettings;
  userSettings: Partial<AppSettings>;
  persistenceFailed: boolean;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  resetSettings: () => void;
  setServerSettings: (settings: SettingsOverrides) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [serverSettings, setServerSettingsState] = useState<SettingsOverrides>({});
  const [overrides, setOverridesState] = useState<SettingsOverrides>(() => loadOverrides());
  const [persistenceFailed, setPersistenceFailed] = useState(false);
  const overridesRef = useRef(overrides);

  const settings = useMemo(() => resolveAppSettings(serverSettings, overrides), [serverSettings, overrides]);

  const setSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const next: SettingsOverrides = { ...overridesRef.current };
    if (
      (key === 'themeMode' && value === DEFAULT_SETTINGS.themeMode) ||
      (key === 'themeColor' && value === DEFAULT_SETTINGS.themeColor)
    ) {
      delete next[key];
    } else {
      next[key] = value;
    }
    overridesRef.current = next;
    setOverridesState(next);
    if (key === 'themeMode' || key === 'themeColor') {
      syncThemeStorage(
        localStorage,
        next.themeMode ?? DEFAULT_SETTINGS.themeMode,
        next.themeColor ?? DEFAULT_SETTINGS.themeColor,
      );
    }
    setPersistenceFailed(!saveOverrides(next));
  }, []);

  const resetSettings = useCallback(() => {
    const next: SettingsOverrides = {};
    overridesRef.current = next;
    setOverridesState(next);
    syncThemeStorage(localStorage, DEFAULT_SETTINGS.themeMode, DEFAULT_SETTINGS.themeColor);
    setPersistenceFailed(!saveOverrides(next));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (
        event.key !== null &&
        event.key !== KNIFE4J_STORAGE_KEYS.settings &&
        event.key !== KNIFE4J_STORAGE_KEYS.colorScheme &&
        event.key !== KNIFE4J_STORAGE_KEYS.themeColor
      ) {
        return;
      }
      const synced = loadOverrides();
      if (!shallowEqualSettings(overridesRef.current, synced)) {
        overridesRef.current = synced;
        setOverridesState(synced);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setServerSettings = useCallback((next: SettingsOverrides) => {
    setServerSettingsState((prev) => (shallowEqualSettings(prev, next) ? prev : next));
  }, []);

  const value = useMemo(
    () => ({
      settings,
      userSettings: overrides,
      persistenceFailed,
      setSetting,
      resetSettings,
      setServerSettings,
    }),
    [settings, overrides, persistenceFailed, setSetting, resetSettings, setServerSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSettings = (): SettingsContextValue => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
};
