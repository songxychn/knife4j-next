import { act, useState } from 'react';
import { MemoryRouter } from 'react-router';
import { buildOperationDebugModel } from 'knife4j-core';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createReactTestRoot, stubLayoutApis } from '../../test/reactTestRoot';
import { CustomParamsSection, InjectedGlobalParamsSection, type CustomParamRow } from './DebugParamInputs';
import { DebugParameterTable } from './DebugParameterTable';

// Rendering Ant Design Table under parallel Linux CI load can exceed the default 5s timeout.
vi.setConfig({ testTimeout: 60_000 });

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

let view: ReturnType<typeof createReactTestRoot>;

beforeEach(() => {
  view = createReactTestRoot();
  stubLayoutApis();
});

afterEach(async () => {
  await view.unmount();
  vi.restoreAllMocks();
});

describe('DebugParamInputs', () => {
  test('CustomParamsSection renders lightweight hint and add button when empty, expands on add, and collapses when cleared', async () => {
    function Harness({ emptyHint }: { emptyHint?: string }) {
      const [rows, setRows] = useState<CustomParamRow[]>([]);
      return (
        <CustomParamsSection
          title="apiDebug.customQuery.title"
          addLabel="apiDebug.customParams.add"
          emptyAddLabel="apiDebug.customQuery.add"
          emptyHint={emptyHint}
          compact={Boolean(emptyHint)}
          namePlaceholder="apiDebug.customQuery.namePlaceholder"
          valuePlaceholder="apiDebug.customParams.valuePlaceholder"
          rows={rows}
          onChange={setRows}
        />
      );
    }

    await view.render(<Harness emptyHint="apiDebug.noQueryParams" />);
    expect(view.container.querySelectorAll('table')).toHaveLength(0);
    expect(view.container.textContent).toContain('apiDebug.noQueryParams');
    const addButton = Array.from(view.container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('apiDebug.customQuery.add'),
    )!;
    expect(addButton).toBeDefined();

    await act(async () => addButton.click());
    expect(view.container.querySelectorAll('table')).toHaveLength(1);
    expect(view.container.textContent).toContain('apiDebug.customQuery.title');
    expect(view.container.textContent).not.toContain('apiDebug.noQueryParams');

    const deleteButton = view.container.querySelector<HTMLButtonElement>(
      'button[aria-label="globalParam.btn.delete"]',
    )!;
    expect(deleteButton).not.toBeNull();
    await act(async () => deleteButton.click());

    expect(view.container.querySelectorAll('table')).toHaveLength(0);
    expect(view.container.textContent).toContain('apiDebug.noQueryParams');
    expect(view.container.textContent).toContain('apiDebug.customQuery.add');
  });

  test('CustomParamsSection renders only the lightweight add button when emptyHint is omitted', async () => {
    function Harness() {
      const [rows, setRows] = useState<CustomParamRow[]>([]);
      return (
        <CustomParamsSection
          title="apiDebug.customBody.title"
          addLabel="apiDebug.customParams.add"
          emptyAddLabel="apiDebug.customBody.add"
          namePlaceholder="apiDebug.customBody.namePlaceholder"
          valuePlaceholder="apiDebug.customParams.valuePlaceholder"
          rows={rows}
          onChange={setRows}
        />
      );
    }

    await view.render(<Harness />);
    expect(view.container.querySelectorAll('table')).toHaveLength(0);
    expect(view.container.textContent).toContain('apiDebug.customBody.add');
  });

  test('InjectedGlobalParamsSection uses inherited global parameter heading, read-only override subtitle, and manage link', async () => {
    await view.render(
      <MemoryRouter>
        <InjectedGlobalParamsSection
          compact
          manageTo="/default/globalParam"
          rows={[
            { key: 'app:X-Tenant-Id', name: 'X-Tenant-Id', value: 'acme', masked: false, source: 'application' },
            { key: 'group:locale', name: 'locale', value: 'zh-CN', masked: false, source: 'global' },
          ]}
        />
      </MemoryRouter>,
    );

    expect(view.container.querySelectorAll('table')).toHaveLength(1);
    expect(view.container.textContent).toContain('apiDebug.globalParams.title');
    expect(view.container.textContent).toContain('apiDebug.globalParams.readOnly');
    const manageLink = view.container.querySelector<HTMLAnchorElement>('a[href="/default/globalParam"]');
    expect(manageLink).not.toBeNull();
    expect(manageLink?.textContent).toBe('apiDebug.globalParams.manage');
    expect(view.container.textContent).toContain('X-Tenant-Id');
    expect(view.container.textContent).toContain('locale');
  });

  test.each(['3.0.3', '3.1.0', '3.2.0'])(
    'DebugParameterTable renders string + binary (not file) for OAS %s query parameter with format binary',
    async (openapi) => {
      const model = buildOperationDebugModel({
        doc: {
          openapi,
          info: { title: 'T', version: '1' },
          paths: {
            '/demo/upload': {
              post: {
                parameters: [{ name: 'file', in: 'query', schema: { type: 'string', format: 'binary' } }],
                responses: { '200': { description: 'OK' } },
              },
            },
          },
        },
        path: '/demo/upload',
        method: 'post',
      });

      await view.render(
        <DebugParameterTable
          params={model.queryParams}
          paramValues={{}}
          paramEnabled={{}}
          setParamEnabled={() => undefined}
          updateValue={() => undefined}
          effectiveCookieSource="explicit"
          declaredCookies={false}
          oas32ParameterEntries={{}}
          errorKeys={new Set()}
          emptyText="apiDebug.noQueryParams"
        />,
      );

      const row = Array.from(view.container.querySelectorAll('tbody tr')).find((tr) =>
        tr.querySelectorAll('td')[1]?.textContent?.includes('file'),
      );
      expect(row).toBeDefined();
      const typeCell = row!.querySelectorAll('td')[2];
      expect(typeCell?.textContent).toContain('string');
      expect(typeCell?.textContent).toContain('binary');
      expect(typeCell?.textContent).not.toContain('file');
    },
  );
});
