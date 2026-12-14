import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import i18n from './i18n';

const state = vi.hoisted(() => ({
  group: {
    groups: [{ value: 'audit', label: 'Audit' }],
    activeGroup: {
      value: 'audit',
      label: 'Audit',
      apis: [] as Array<{ key: string; method: string; path: string; summary: string; tag: string }>,
    },
    markdownDocs: [],
    documentDiagnostics: [],
    setActiveGroupValue: () => {},
    swaggerDoc: { openapi: '3.0.3', info: { title: 'Audit', version: '1' } },
  },
  settings: {
    language: 'zh-CN',
    enableGroup: true,
    enableSwaggerModels: true,
    enableDebug: true,
    enableOpenApi: true,
    enableFooter: false,
  },
  lastSelectedKey: '',
}));
vi.mock('./context/GroupContext', () => ({
  GroupProvider: ({ children }: { children: React.ReactNode }) => children,
  useGroup: () => state.group,
}));
vi.mock('./context/SettingsContext', () => ({
  SettingsProvider: ({ children }: { children: React.ReactNode }) => children,
  useSettings: () => ({
    settings: state.settings,
    setSetting: () => {},
  }),
}));
vi.mock('./context/AuthContext', () => ({ AuthProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('./context/GlobalParamContext', () => ({
  GlobalParamProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./context/ApiChangeContext', () => ({
  ApiChangeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./context/SchemaEngineContext', () => ({
  SchemaEngineProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./components/schema/ExternalResourcePanel', () => ({ default: () => null }));
vi.mock('./components/SettingsDrawer', () => ({ default: () => null }));
vi.mock('./components/SidebarSearchMenu', () => ({
  default: ({ selectedKey, onMenuClick }: { selectedKey: string; onMenuClick: (info: { key: string }) => void }) => {
    state.lastSelectedKey = selectedKey;
    return (
      <div>
        <button onClick={() => onMenuClick({ key: '/audit/schema' })}>Open models</button>
        {state.group.activeGroup.apis.map((api) => (
          <button key={api.key} data-sidebar-api={api.key} onClick={() => onMenuClick({ key: api.key })}>
            {api.summary}
          </button>
        ))}
      </div>
    );
  },
}));
import App from './App';

let root: Root;
let container: HTMLDivElement;
let width = 390;
const queries = new Set<{ query: string; listener: () => void }>();
function matches(query: string) {
  const max = /max-width:\s*(\d+)px/.exec(query);
  const min = /min-width:\s*(\d+)px/.exec(query);
  return (!max || width <= Number(max[1])) && (!min || width >= Number(min[1]));
}
async function mount() {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={['/audit/home']}>
        <Routes>
          <Route path="/" element={<App />}>
            <Route path="*" element={<p>Document workspace</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    ),
  );
}
async function click(label: string) {
  const button = container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  expect(button).not.toBeNull();
  await act(async () => button.click());
}
beforeEach(async () => {
  width = 390;
  queries.clear();
  const computedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => computedStyle(element));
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
      return matches(query);
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: () => void) => queries.add({ query, listener }),
    removeEventListener: (_: string, listener: () => void) => {
      for (const item of queries) if (item.listener === listener) queries.delete(item);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  }));
  sessionStorage.clear();
  localStorage.clear();
  state.lastSelectedKey = '';
  state.group.groups = [{ value: 'audit', label: 'Audit' }];
  state.group.activeGroup = { value: 'audit', label: 'Audit', apis: [] };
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
it('keeps compact navigation outside the workspace and closes it after navigation', async () => {
  await mount();
  expect(container.querySelector('aside')).toBeNull();
  expect(document.querySelector('.ant-drawer-open')).toBeNull();
  await click('展开导航');
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(container.querySelector('.knife4j-app-layout')?.hasAttribute('inert')).toBe(true);
  expect(document.querySelector('[role="dialog"]')?.closest('[inert]')).toBeNull();
  expect(document.querySelectorAll('#knife4j-navigation')).toHaveLength(1);
  const link = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Open models')!;
  await act(async () => link.click());
  expect(document.querySelector('.ant-drawer-open')).toBeNull();
  expect(container.querySelector('.knife4j-app-layout')?.hasAttribute('inert')).toBe(false);
});
it('preserves desktop width, exposes keyboard resizing and hides the handle when collapsed', async () => {
  width = 1280;
  await mount();
  const handle = container.querySelector<HTMLElement>('.react-resizable-handle')!;
  expect(handle.getAttribute('aria-valuenow')).toBe('320');
  await act(async () => handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
  expect(handle.getAttribute('aria-valuenow')).toBe('330');
  await click('收起导航');
  expect(handle.hidden).toBe(true);
  expect(handle.tabIndex).toBe(-1);
  await click('展开导航');
  expect(handle.getAttribute('aria-valuenow')).toBe('330');
});
it('switches responsive mode without leaving a modal or duplicate navigation behind', async () => {
  await mount();
  await click('展开导航');
  await act(async () => {
    width = 1280;
    for (const item of [...queries]) item.listener();
  });
  expect(container.querySelector('aside')).not.toBeNull();
  expect(document.querySelector('.ant-drawer-open')).toBeNull();
  expect(document.querySelectorAll('#knife4j-navigation')).toHaveLength(1);
});
it('preserves each operation sub-tab and sidebar selection when switching tabs in a non-ASCII spaced group', async () => {
  width = 1280;
  const groupName = '1. 核心业务示例';
  const encodedGroup = encodeURIComponent(groupName);
  const userTag = encodeURIComponent('用户管理');
  const systemTag = encodeURIComponent('系统监控');
  const api1Key = `/${encodedGroup}/${userTag}/pageUsers`;
  const api2Key = `/${encodedGroup}/${systemTag}/listAuditLogs`;

  state.group.groups = [{ value: groupName, label: groupName }];
  state.group.activeGroup = {
    value: groupName,
    label: groupName,
    apis: [
      { key: api1Key, method: 'GET', path: '/api/users', summary: '分页查询用户列表', tag: '用户管理' },
      { key: api2Key, method: 'GET', path: '/api/system/audit-logs', summary: '分页查询审计日志', tag: '系统监控' },
    ],
  };

  function OperationProbe() {
    const loc = useLocation();
    const nav = useNavigate();
    return (
      <div>
        <output data-route-path="">{loc.pathname}</output>
        <button data-switch-debug="" onClick={() => nav(`${api1Key}/debug`)}>
          Switch to Debug
        </button>
      </div>
    );
  }

  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[`/${encodedGroup}/home`]}>
        <Routes>
          <Route path="/" element={<App />}>
            <Route path="*" element={<OperationProbe />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    ),
  );

  // Open Tab 1 from sidebar -> defaults to /doc, then switch Tab 1 to /debug.
  await act(async () => container.querySelector<HTMLButtonElement>(`[data-sidebar-api="${api1Key}"]`)!.click());
  expect(container.querySelector('[data-route-path]')?.textContent).toBe(`${api1Key}/doc`);
  await act(async () => container.querySelector<HTMLButtonElement>('[data-switch-debug]')!.click());
  expect(container.querySelector('[data-route-path]')?.textContent).toBe(`${api1Key}/debug`);
  expect(state.lastSelectedKey).toBe(api1Key);

  // Open Tab 2 -> defaults to /doc and updates sidebar selectedKey.
  await act(async () => container.querySelector<HTMLButtonElement>(`[data-sidebar-api="${api2Key}"]`)!.click());
  expect(container.querySelector('[data-route-path]')?.textContent).toBe(`${api2Key}/doc`);
  expect(state.lastSelectedKey).toBe(api2Key);

  // Switch back to Tab 1 via workspace tab bar -> must stay on /debug (not reset to /doc) and restore sidebar selectedKey.
  const tab1 = [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find((el) =>
    el.textContent?.includes('分页查询用户列表'),
  )!;
  expect(tab1).toBeDefined();
  await act(async () => tab1.click());
  expect(container.querySelector('[data-route-path]')?.textContent).toBe(`${api1Key}/debug`);
  expect(state.lastSelectedKey).toBe(api1Key);
});
