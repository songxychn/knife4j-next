import { act, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ScopedGlobalParamItem } from '../../context/GlobalParamContext';
import { createReactTestRoot, stubLayoutApis } from '../../test/reactTestRoot';
import { DEFAULT_SETTINGS } from '../../types/settings';
import type { MenuOperation, SwaggerDoc } from '../../types/swagger';
import ApiDebug from './ApiDebug';
import { clearDebugSessionStatesForTest } from './debugSessionState';

// Rendering full ApiDebug with Ant Design under parallel Linux CI load can exceed 5s.
vi.setConfig({ testTimeout: 60_000 });

const state = vi.hoisted(() => ({
  document: null as SwaggerDoc | null,
  operation: undefined as MenuOperation | undefined,
  engine: { status: 'inactive', retrievalUri: null, session: null, error: null },
  resources: { status: 'inactive', snapshot: null, documentScope: null, registrationError: null },
  globalParams: {
    effectiveParams: [] as ScopedGlobalParamItem[],
    cookieSession: { credentials: 'same-origin' as const },
  },
  auth: { schemes: {}, ready: true },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
vi.mock('./useCurrentOperation', () => ({
  useCurrentOperation: () => ({ loading: false, swaggerDoc: state.document, operation: state.operation }),
  OperationModeLayout: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('../../context/GroupContext', () => ({
  useGroup: () => ({
    activeSwaggerGroup: null,
    operationRetrievalUri: 'https://example.test/v3/api-docs',
    routeGroupReady: true,
  }),
}));
const TEST_SETTINGS = {
  ...DEFAULT_SETTINGS,
  enableRequestHistory: false,
  enableRequestCache: false,
};

vi.mock('../../context/SettingsContext', () => ({ useSettings: () => ({ settings: TEST_SETTINGS }) }));
vi.mock('../../context/GlobalParamContext', () => ({ useGlobalParam: () => state.globalParams }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => state.auth }));
vi.mock('../../context/SchemaEngineContext', () => ({
  useSchemaEngine: () => state.engine,
  useExternalResources: () => state.resources,
}));

let view: ReturnType<typeof createReactTestRoot>;

function setUploadOperation(extraOperation: Partial<MenuOperation['operation']> = {}) {
  const operationDef: MenuOperation['operation'] = {
    summary: 'Upload File',
    operationId: 'uploadFile',
    parameters: [
      {
        name: 'uploadFileRequest',
        in: 'query',
        required: true,
        schema: { $ref: '#/components/schemas/UploadFileRequest' },
      },
    ],
    responses: { '200': { description: 'OK' } },
    ...extraOperation,
  };
  state.operation = {
    key: 'op-upload-1110',
    path: '/api/files/upload',
    method: 'post',
    summary: 'Upload File',
    operation: operationDef,
  };
  state.document = {
    openapi: '3.0.1',
    info: { title: 'Demo', version: '1.0.0' },
    servers: [{ url: 'https://api.example.test' }],
    paths: { '/api/files/upload': { post: operationDef } },
    components: {
      schemas: {
        UploadFileRequest: {
          type: 'object',
          properties: {
            biz: { type: 'string', example: 'avatar' },
            bucket: { type: 'string', example: 'public' },
          },
        },
      },
    },
  };
}

function setNativeInputValue(input: HTMLInputElement, nextValue: string) {
  const descriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
  descriptor?.set?.call(input, nextValue);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

beforeEach(() => {
  localStorage.clear();
  clearDebugSessionStatesForTest();
  view = createReactTestRoot();
  stubLayoutApis();
  // jsdom has no layout engine; avoid O(N_rules * N_nodes) selector walks from
  // Ant Design autoSize TextArea / rc-motion style probes under parallel CI load.
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    (element) =>
      new Proxy(element.style, {
        get(target, prop, receiver) {
          if (prop === 'getPropertyValue') return (name: string) => target.getPropertyValue(name) || '0px';
          const val = Reflect.get(target, prop, receiver) as unknown;
          if (typeof val === 'function') return (val as (...args: unknown[]) => unknown).bind(target);
          if (typeof val === 'string' && val !== '') return val;
          if (
            prop === 'lineHeight' ||
            prop === 'paddingTop' ||
            prop === 'paddingBottom' ||
            prop === 'borderTopWidth' ||
            prop === 'borderBottomWidth' ||
            prop === 'boxSizing'
          ) {
            return prop === 'boxSizing' ? 'border-box' : prop === 'lineHeight' ? '20px' : '0px';
          }
          return val ?? '';
        },
      }),
  );
});

afterEach(async () => {
  await view.unmount();
  localStorage.clear();
  clearDebugSessionStatesForTest();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ApiDebug OAS 3.0 query object serialization and required override (#1110)', () => {
  test('expands an OAS 3.0 query object parameter into flat query pairs on preview and send', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    setUploadOperation();

    await view.render(
      <MemoryRouter initialEntries={['/default/files/op-upload-1110/debug']}>
        <ApiDebug />
      </MemoryRouter>,
    );

    const previewTab = Array.from(view.container.querySelectorAll<HTMLElement>('[role="tab"]')).find((el) =>
      el.textContent?.includes('apiDebug.tab.preview'),
    )!;
    await act(async () => previewTab.click());

    expect(view.container.textContent).toContain('https://api.example.test/api/files/upload?biz=avatar&bucket=public');

    const sendButton = Array.from(view.container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.send'),
    )!;
    await act(async () => sendButton.click());

    expect(document.querySelector('#knife4j-schema-validation-dialog')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.example.test/api/files/upload?biz=avatar&bucket=public');
  });

  test('allows explicit confirmation override when a required OAS 3.0 query parameter is unchecked in favor of custom query parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    setUploadOperation();

    await view.render(
      <MemoryRouter initialEntries={['/default/files/op-upload-1110/debug']}>
        <ApiDebug />
      </MemoryRouter>,
    );

    const rowCheckbox = view.container.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
    expect(rowCheckbox.checked).toBe(true);
    await act(async () => rowCheckbox.click());
    expect(rowCheckbox.checked).toBe(false);

    const addCustomBtn = Array.from(view.container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.customQuery.add'),
    )!;
    await act(async () => addCustomBtn.click());

    const customInputs = Array.from(
      view.container.querySelectorAll<HTMLInputElement>('[data-custom-params-table] input'),
    );
    await act(async () => {
      setNativeInputValue(customInputs[0], 'biz');
      setNativeInputValue(customInputs[1], 'custom_avatar');
    });

    const sendButton = Array.from(view.container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.send'),
    )!;
    await act(async () => sendButton.click());

    expect(fetchMock).not.toHaveBeenCalled();
    const dialog = document.querySelector<HTMLElement>('#knife4j-schema-validation-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('query:uploadFileRequest');

    const stillSendBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.schemaValidation.stillSend'),
    )!;
    await act(async () => stillSendBtn.click());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.example.test/api/files/upload?biz=custom_avatar');
  });

  test('keeps OAS 3.0 missing required requestBody as a hard blocking error without override dialog', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    setUploadOperation({
      parameters: [],
      requestBody: {
        required: true,
        content: {
          'application/x-www-form-urlencoded': {
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
              },
            },
          },
        },
      },
    });

    await view.render(
      <MemoryRouter initialEntries={['/default/files/op-upload-1110/debug']}>
        <ApiDebug />
      </MemoryRouter>,
    );

    const sendButton = Array.from(view.container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.send'),
    )!;
    await act(async () => sendButton.click());

    expect(document.querySelector('#knife4j-schema-validation-dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(view.container.textContent).toContain('请求体为必填项');
  });

  test.each([
    {
      label: 'Swagger 2.0',
      doc: {
        swagger: '2.0',
        info: { title: 'OAS2 Demo', version: '1.0.0' },
        host: 'api.example.test',
        paths: {
          '/api/files/upload': {
            get: {
              summary: 'Legacy Get',
              parameters: [{ name: 'token', in: 'query', required: true, type: 'string' }],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      } as unknown as SwaggerDoc,
    },
    {
      label: 'unrecognized OpenAPI 3.3.0',
      doc: {
        openapi: '3.3.0',
        info: { title: 'Future Demo', version: '1.0.0' },
        servers: [{ url: 'https://api.example.test' }],
        paths: {
          '/api/files/upload': {
            get: {
              summary: 'Future Get',
              parameters: [{ name: 'token', in: 'query', required: true, schema: { type: 'string' } }],
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      } as SwaggerDoc,
    },
  ])('keeps non-body required parameter errors hard-blocking for $label documents', async ({ doc }) => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const getOp = doc.paths['/api/files/upload'].get!;
    state.operation = {
      key: 'op-legacy-gate',
      path: '/api/files/upload',
      method: 'get',
      summary: getOp.summary ?? 'Gate',
      operation: getOp,
    };
    state.document = doc;

    await view.render(
      <MemoryRouter initialEntries={['/default/files/op-legacy-gate/debug']}>
        <ApiDebug />
      </MemoryRouter>,
    );

    const sendButton = Array.from(view.container.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('apiDebug.send'),
    )!;
    await act(async () => sendButton.click());

    expect(document.querySelector('#knife4j-schema-validation-dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(view.container.textContent).toContain('参数 token 为必填项');
  });
});
