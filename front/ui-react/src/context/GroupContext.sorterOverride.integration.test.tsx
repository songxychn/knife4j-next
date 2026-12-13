import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SwaggerDoc } from '../types/swagger';
import { GroupProvider, useGroup } from './GroupContext';
import { SettingsProvider, useSettings } from './SettingsContext';

let root: Root;
let container: HTMLDivElement;
let group: ReturnType<typeof useGroup>;
let settings: ReturnType<typeof useSettings>;

function Probe() {
  group = useGroup();
  settings = useSettings();
  return null;
}

const spec: SwaggerDoc = {
  openapi: '3.1.0',
  info: { title: 'Sorter override spec', version: '1.0.0' },
  tags: [
    { name: 'ZAuthorController', 'x-order': 2147483647 },
    { name: 'OrderController', 'x-order': 1 },
    { name: 'AuditController' },
  ],
  paths: {
    '/orders/m-create': {
      post: { tags: ['OrderController'], operationId: 'createOrder', 'x-order': 1 },
    },
    '/orders/a-cancel': {
      delete: { tags: ['OrderController'], operationId: 'cancelOrder', 'x-order': 1 },
    },
    '/orders/z-query': {
      get: { tags: ['OrderController'], operationId: 'getOrder', 'x-order': 1 },
    },
    '/z-author/ping': {
      get: { tags: ['ZAuthorController'], operationId: 'pingAuthor', 'x-order': 2147483647 },
    },
    '/audit/logs': {
      get: { tags: ['AuditController'], operationId: 'listAuditLogs' },
    },
  },
};

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('GroupContext sorter fallback and explicit UI settings override (#1124)', () => {
  it('ignores Integer.MAX_VALUE sentinel, falls back tied x-order to backend sorter in auto mode, and lets explicit UI settings override x-order', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('swagger-config')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ url: '/v3/api-docs', tagsSorter: 'alpha', operationsSorter: 'method' }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(spec),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/default/home']}>
          <SettingsProvider>
            <GroupProvider>
              <Probe />
            </GroupProvider>
          </SettingsProvider>
        </MemoryRouter>,
      );
    });

    // Default 'auto': x-order=1 wins over unannotated tags; 2147483647 sentinel is ignored; ties/rest fall back to backend sorters.
    expect(group.menuTags.map((t) => t.tag)).toEqual(['OrderController', 'AuditController', 'ZAuthorController']);
    expect(group.menuTags.find((t) => t.tag === 'OrderController')?.operations.map((op) => op.operationId)).toEqual([
      'getOrder',
      'createOrder',
      'cancelOrder',
    ]);

    // Single-axis UI override: overriding only operationsSorter keeps tag x-order intact.
    await act(async () => {
      settings.setSetting('operationsSorter', 'alpha');
    });
    expect(group.menuTags.map((t) => t.tag)).toEqual(['OrderController', 'AuditController', 'ZAuthorController']);
    expect(group.menuTags.find((t) => t.tag === 'OrderController')?.operations.map((op) => op.operationId)).toEqual([
      'cancelOrder',
      'createOrder',
      'getOrder',
    ]);

    // Explicit UI override -> alpha overrides x-order on both tags and operations.
    await act(async () => {
      settings.setSetting('tagsSorter', 'alpha');
      settings.setSetting('operationsSorter', 'alpha');
    });
    expect(group.menuTags.map((t) => t.tag)).toEqual(['AuditController', 'OrderController', 'ZAuthorController']);
    expect(group.menuTags.find((t) => t.tag === 'OrderController')?.operations.map((op) => op.operationId)).toEqual([
      'cancelOrder',
      'createOrder',
      'getOrder',
    ]);

    // Explicit UI override -> preserve overrides x-order and restores raw declaration order.
    await act(async () => {
      settings.setSetting('tagsSorter', 'preserve');
      settings.setSetting('operationsSorter', 'preserve');
    });
    expect(group.menuTags.map((t) => t.tag)).toEqual(['ZAuthorController', 'OrderController', 'AuditController']);
    expect(group.menuTags.find((t) => t.tag === 'OrderController')?.operations.map((op) => op.operationId)).toEqual([
      'createOrder',
      'cancelOrder',
      'getOrder',
    ]);
  });
});
