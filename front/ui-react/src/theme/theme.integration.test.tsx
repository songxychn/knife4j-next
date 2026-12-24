import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { KNIFE4J_STORAGE_KEYS } from '../storage/knife4jStorage';
import { stubComputedStyle } from '../test/reactTestRoot';
import { SettingsProvider } from '../context/SettingsContext';
import Settings from '../pages/document/Settings';

const state = vi.hoisted(() => ({
  group: {
    groups: [{ value: 'demo', label: 'Demo' }],
    activeGroup: { value: 'demo', label: 'Demo', apis: [] },
    markdownDocs: [],
    documentDiagnostics: [],
    setActiveGroupValue: () => {},
    swaggerDoc: { openapi: '3.0.3', info: { title: 'Demo API', version: '1.0' } },
  },
}));

vi.mock('../context/GroupContext', () => ({
  GroupProvider: ({ children }: { children: React.ReactNode }) => children,
  useGroup: () => state.group,
}));
vi.mock('../context/AuthContext', () => ({ AuthProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('../context/GlobalParamContext', () => ({
  GlobalParamProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../context/ApiChangeContext', () => ({
  ApiChangeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../context/SchemaEngineContext', () => ({
  SchemaEngineProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../components/schema/ExternalResourcePanel', () => ({ default: () => null }));
vi.mock('../components/SettingsDrawer', () => ({ default: () => null }));
vi.mock('../components/SidebarSearchMenu', () => ({ default: () => <div /> }));

import App from '../App';

describe('theme mode and accent color integration', () => {
  let root: Root;
  let container: HTMLDivElement;
  let systemDark = false;
  const darkListeners = new Set<() => void>();

  function setSystemDark(next: boolean) {
    systemDark = next;
    for (const listener of [...darkListeners]) listener();
  }

  beforeEach(async () => {
    systemDark = false;
    darkListeners.clear();
    stubComputedStyle();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return query.includes('prefers-color-scheme: dark') ? systemDark : false;
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, listener: () => void) => {
        if (query.includes('prefers-color-scheme: dark')) darkListeners.add(listener);
      },
      removeEventListener: (_: string, listener: () => void) => {
        darkListeners.delete(listener);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    }));

    localStorage.clear();
    localStorage.setItem(KNIFE4J_STORAGE_KEYS.language, 'zh-CN');
    sessionStorage.clear();
    document.head.querySelectorAll('meta[name="color-scheme"]').forEach((node) => node.remove());
    delete document.documentElement.dataset.colorScheme;
    delete document.documentElement.dataset.themeColor;
    await i18n.changeLanguage('zh-CN');

    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('toggles between system and dark from the header button, reacts to OS changes, and syncs across tabs', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/demo/home']}>
          <Routes>
            <Route path="/" element={<App />}>
              <Route path="*" element={<p>Workspace</p>} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );
    });

    const meta = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    expect(meta()?.content).toBe('light dark');
    expect(document.documentElement.dataset.colorScheme).toBeUndefined();

    // Header button offers switching to dark when rendered light.
    const toDarkBtn = container.querySelector<HTMLButtonElement>('button[aria-label="切换为深色主题"]')!;
    expect(toDarkBtn).not.toBeNull();
    await act(async () => toDarkBtn.click());

    expect(meta()?.content).toBe('dark');
    expect(document.documentElement.dataset.colorScheme).toBe('dark');
    expect(localStorage.getItem(KNIFE4J_STORAGE_KEYS.colorScheme)).toBe('dark');
    expect(container.querySelector('button[aria-label="切换为浅色主题"]')).not.toBeNull();

    // OS switches to dark and back to light: explicit override stays pinned.
    await act(async () => setSystemDark(true));
    expect(localStorage.getItem(KNIFE4J_STORAGE_KEYS.colorScheme)).toBe('dark');
    await act(async () => setSystemDark(false));
    expect(meta()?.content).toBe('dark');

    // Toggling back to light when OS is light removes the override (returns to system).
    const toLightBtn = container.querySelector<HTMLButtonElement>('button[aria-label="切换为浅色主题"]')!;
    await act(async () => toLightBtn.click());

    expect(meta()?.content).toBe('light dark');
    expect(document.documentElement.dataset.colorScheme).toBeUndefined();
    expect(localStorage.getItem(KNIFE4J_STORAGE_KEYS.colorScheme)).toBeNull();

    // Following system reacts immediately to OS preference changes.
    await act(async () => setSystemDark(true));
    expect(container.querySelector('button[aria-label="切换为浅色主题"]')).not.toBeNull();

    // Cross-tab storage event updates theme mode and accent color.
    localStorage.setItem(KNIFE4J_STORAGE_KEYS.colorScheme, 'light');
    localStorage.setItem(KNIFE4J_STORAGE_KEYS.themeColor, 'purple');
    localStorage.setItem(
      KNIFE4J_STORAGE_KEYS.settings,
      JSON.stringify({ version: 2, overrides: { themeMode: 'light', themeColor: 'purple' } }),
    );
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: KNIFE4J_STORAGE_KEYS.colorScheme }));
    });
    expect(meta()?.content).toBe('light');
    expect(document.documentElement.dataset.colorScheme).toBe('light');
    expect(document.documentElement.dataset.themeColor).toBe('purple');
  });

  it('exposes three-state appearance mode and accent color options in Settings', async () => {
    await act(async () => {
      root.render(
        <SettingsProvider>
          <Settings />
        </SettingsProvider>,
      );
    });

    // System option shows current OS state ("浅色").
    expect(container.textContent).toContain('跟随系统（当前浅色）');

    // Switch to dark via Settings radio button.
    const darkRadio = [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find(
      (input) => input.value === 'dark',
    )!;
    expect(darkRadio).toBeDefined();
    await act(async () => darkRadio.click());
    expect(localStorage.getItem(KNIFE4J_STORAGE_KEYS.colorScheme)).toBe('dark');

    // Switch accent color to teal via native radio input inside radiogroup.
    const tealRadio = container.querySelector<HTMLInputElement>('input[name="knife4j-theme-color"][value="teal"]')!;
    expect(tealRadio).not.toBeNull();
    await act(async () => tealRadio.click());
    expect(tealRadio.checked).toBe(true);
    expect(tealRadio.closest('label')?.dataset.checked).toBe('true');
    expect(localStorage.getItem(KNIFE4J_STORAGE_KEYS.themeColor)).toBe('teal');
  });
});
