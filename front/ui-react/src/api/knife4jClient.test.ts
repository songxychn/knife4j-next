import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SwaggerDoc } from '../types/swagger';
import {
  fetchSwaggerDocResult,
  fetchSwaggerUiConfig,
  isOpenApi3Document,
  parseGroupsFromConfig,
  parseMenuTags,
} from './knife4jClient';

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

function textResponse(body: string, ok = true, status = 200): Response {
  return {
    ok,
    status,
    text: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('knife4jClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('discovers custom springdoc swagger-config through the Knife4j runtime config endpoint', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, false))
      .mockResolvedValueOnce(
        jsonResponse({
          schemaVersion: '1',
          openapi: {
            apiDocsUrl: 'api/openapi',
            swaggerConfigUrl: 'api/openapi/swagger-config',
          },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ url: '/api/openapi', tagsSorter: 'alpha' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSwaggerUiConfig()).resolves.toEqual({ url: '/api/openapi', tagsSorter: 'alpha' });
    expect(fetchMock).toHaveBeenNthCalledWith(1, 'v3/api-docs/swagger-config');
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'knife4j/config');
    expect(fetchMock).toHaveBeenNthCalledWith(3, 'api/openapi/swagger-config');
  });

  it('uses the single springdoc url when swagger-config has no urls array', () => {
    expect(parseGroupsFromConfig({ url: '/api/openapi' })).toEqual([{ name: 'default', url: '/api/openapi' }]);
  });

  it('distinguishes OpenAPI 3 from Swagger 2 documents', () => {
    expect(isOpenApi3Document({ openapi: '3.2.0', info: { title: 'demo', version: '1' }, paths: {} })).toBe(true);
    expect(isOpenApi3Document({ openapi: '3.1.0', info: { title: 'demo', version: '1' }, paths: {} })).toBe(true);
    expect(isOpenApi3Document({ openapi: '3.0', info: { title: 'demo', version: '1' }, paths: {} })).toBe(true);
    expect(isOpenApi3Document({ openapi: '3.bad', info: { title: 'demo', version: '1' }, paths: {} })).toBe(false);
    expect(isOpenApi3Document({ swagger: '2.0', info: { title: 'demo', version: '1' }, paths: {} })).toBe(false);
  });

  it('normalizes a webhook-only OAS 3.1 response to an empty internal paths map', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        textResponse(
          JSON.stringify({
            openapi: '3.1.1',
            info: { title: 'Webhook API', version: '1' },
            webhooks: { changed: { post: { summary: 'Changed' } } },
          }),
        ),
      ),
    );

    const result = await fetchSwaggerDocResult('/openapi.json');
    expect(result.error).toBeNull();
    expect(result.doc?.paths).toEqual({});
    expect(parseMenuTags(result.doc!)[0].operations[0].source).toBe('webhook');
  });

  it('preserves aggregation route metadata from swagger-config urls', () => {
    expect(
      parseGroupsFromConfig({
        urls: [
          {
            name: '用户中心',
            url: '/iam/v3/api-docs',
            contextPath: '/iam',
            header: 'nacos-user-service',
          },
        ],
      }),
    ).toEqual([
      {
        name: '用户中心',
        url: '/iam/v3/api-docs',
        contextPath: '/iam',
        header: 'nacos-user-service',
      },
    ]);
  });

  it('normalizes OpenAPI docs with missing info', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(textResponse(JSON.stringify({ openapi: '3.0.1', paths: {} })));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchSwaggerDocResult('/v3/api-docs')).resolves.toEqual({
      doc: {
        openapi: '3.0.1',
        info: { title: 'API Docs', version: '' },
        paths: {},
      },
      error: null,
      diagnostics: [],
    });
  });

  it('accepts a components-only OAS 3.1 document and keeps raw structural diagnostics empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        textResponse(
          JSON.stringify({
            openapi: '3.1.2',
            info: {
              title: 'Reusable objects',
              summary: 'Components-only contract',
              version: '1',
              license: { name: 'Apache License 2.0', identifier: 'Apache-2.0' },
            },
            components: {
              securitySchemes: { ClientCertificate: { type: 'mutualTLS' } },
              pathItems: {
                Health: { trace: { summary: 'Trace health', responses: { 204: { description: 'OK' } } } },
              },
            },
          }),
        ),
      ),
    );

    const result = await fetchSwaggerDocResult('/openapi.json');
    expect(result.error).toBeNull();
    expect(result.diagnostics).toEqual([]);
    expect(result.doc).toMatchObject({ paths: {}, info: { summary: 'Components-only contract' } });
  });

  it('models reusable Reference unions and Path Item $ref semantics separately', () => {
    const doc: SwaggerDoc = {
      openapi: '3.1.2',
      info: { title: 'Reference unions', version: '1' },
      components: {
        responses: { Alias: { $ref: '#/components/responses/Ok' } },
        parameters: { Alias: { $ref: '#/components/parameters/Id' } },
        examples: { Alias: { $ref: '#/components/examples/Example' } },
        requestBodies: { Alias: { $ref: '#/components/requestBodies/Body' } },
        headers: { Alias: { $ref: '#/components/headers/Header' } },
        securitySchemes: { Alias: { $ref: '#/components/securitySchemes/Auth' } },
        links: { Alias: { $ref: '#/components/links/Link' } },
        callbacks: { Alias: { $ref: '#/components/callbacks/Callback' } },
        pathItems: { Alias: { $ref: '#/components/pathItems/Path' } },
      },
    };

    expect(doc.components?.responses?.Alias).toEqual({ $ref: '#/components/responses/Ok' });
  });

  it('keeps diagnostics from the raw OAS 3.1 document before display normalization', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        textResponse(
          JSON.stringify({
            openapi: '3.1.2',
            info: {
              title: 'Invalid contract',
              summary: 42,
              version: '1',
              license: { name: 'Apache', identifier: 'Apache-2.0', url: 'https://example.test/license' },
            },
            paths: {
              invalid: {},
              '/missing': { $ref: '#/components/pathItems/Missing' },
            },
            components: { pathItems: {} },
          }),
        ),
      ),
    );

    const result = await fetchSwaggerDocResult('/openapi.json');
    expect(result.doc).not.toBeNull();
    expect(result.error).toBeNull();
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(
      expect.arrayContaining([
        'invalid-field-type',
        'license-fields-mutually-exclusive',
        'invalid-path-key',
        'unresolved-local-reference',
      ]),
    );
    expect(result.diagnostics.every(({ path, reason }) => path.startsWith('#') && reason.length > 0)).toBe(true);
  });

  it('sends the selected UI language when fetching api-docs', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      textResponse(
        JSON.stringify({
          openapi: '3.0.1',
          info: { title: 'demo', version: '1.0.0' },
          paths: {},
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await fetchSwaggerDocResult('/v3/api-docs', { preferredLanguage: 'en-US' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/v3/api-docs',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Accept-Language': expect.stringMatching(/^en-US(?:,|$)/),
        }),
      }),
    );
  });

  it('sends the aggregation route header alongside the selected language when fetching api-docs', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      textResponse(
        JSON.stringify({
          openapi: '3.0.1',
          info: { title: 'demo', version: '1.0.0' },
          paths: {},
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await fetchSwaggerDocResult('/v3/api-docs', {
      preferredLanguage: 'zh-CN',
      routeHeader: 'nacos-user-service',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/v3/api-docs',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Accept-Language': expect.stringMatching(/^zh-CN(?:,|$)/),
          'knife4j-gateway-request': 'nacos-user-service',
        }),
      }),
    );
  });

  it('rejects non OpenAPI JSON responses with a diagnostic message', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(textResponse(JSON.stringify({ error: 'not found' })));
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchSwaggerDocResult('/v3/api-docs');

    expect(result.doc).toBeNull();
    expect(result.error?.key).toBe('error.apiDocs.invalidObject');
  });

  it('diagnoses Base64 encoded api-docs responses', async () => {
    const encoded = btoa(JSON.stringify({ openapi: '3.0.1', info: { title: 'demo', version: '1.0.0' }, paths: {} }));
    const fetchMock = vi.fn().mockResolvedValueOnce(textResponse(JSON.stringify(encoded)));
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchSwaggerDocResult('/v3/api-docs');

    expect(result.doc).toBeNull();
    expect(result.error?.key).toBe('error.apiDocs.base64');
  });

  it('sorts tags and operations by Knife4j x-order extensions', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [
        { name: 'users', description: 'User APIs', 'x-order': 20 },
        { name: 'pets', description: 'Pet APIs', 'x-order': 10 },
      ],
      paths: {
        '/pets/search': {
          get: {
            tags: ['pets'],
            summary: 'Search pets',
            operationId: 'searchPets',
            'x-order': 20,
          },
        },
        '/pets': {
          post: {
            tags: ['pets'],
            summary: 'Create pet',
            operationId: 'createPet',
            'x-order': 10,
          },
        },
        '/users': {
          get: {
            tags: ['users'],
            summary: 'List users',
            operationId: 'listUsers',
            'x-order': 10,
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc);

    expect(menuTags.map((tag) => tag.tag)).toEqual(['pets', 'users']);
    expect(menuTags[0].operations.map((operation) => operation.operationId)).toEqual(['createPet', 'searchPets']);
  });

  it('keeps a stable fallback when Knife4j x-order values tie or are invalid', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [
        { name: 'users', 'x-order': 10 },
        { name: 'pets', 'x-order': '10' },
        { name: 'reports', 'x-order': 'invalid' },
        { name: 'audit', 'x-order': 'NaN' },
      ],
      paths: {
        '/users/search': {
          get: {
            tags: ['users'],
            summary: 'Search users',
            operationId: 'searchUsers',
            'x-order': 20,
          },
        },
        '/users/create': {
          post: {
            tags: ['users'],
            summary: 'Create user',
            operationId: 'createUser',
            'x-order': '20',
          },
        },
        '/users/export': {
          get: {
            tags: ['users'],
            summary: 'Export users',
            operationId: 'exportUsers',
            'x-order': 'invalid',
          },
        },
        '/users/import': {
          post: {
            tags: ['users'],
            summary: 'Import users',
            operationId: 'importUsers',
            'x-order': 'NaN',
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc);

    expect(menuTags.map((tag) => tag.tag)).toEqual(['users', 'pets', 'reports', 'audit']);
    expect(menuTags[0].operations.map((operation) => operation.operationId)).toEqual([
      'searchUsers',
      'createUser',
      'exportUsers',
      'importUsers',
    ]);
  });

  it('preserves source order when Knife4j x-order and sorter options are absent', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [{ name: 'users' }, { name: 'pets' }],
      paths: {
        '/z-users': {
          get: {
            tags: ['users'],
            summary: 'List users',
            operationId: 'listUsers',
          },
        },
        '/a-users': {
          post: {
            tags: ['users'],
            summary: 'Create user',
            operationId: 'createUser',
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc);

    expect(menuTags.map((tag) => tag.tag)).toEqual(['users', 'pets']);
    expect(menuTags[0].operations.map((operation) => operation.operationId)).toEqual(['listUsers', 'createUser']);
  });

  it('filters same-path multi-method operations to the configured method', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [{ name: 'files' }],
      paths: {
        '/files/upload': {
          get: {
            tags: ['files'],
            summary: 'Read upload endpoint',
            operationId: 'readUpload',
          },
          post: {
            tags: ['files'],
            summary: 'Upload file',
            operationId: 'uploadFile',
          },
          put: {
            tags: ['files'],
            summary: 'Replace upload',
            operationId: 'replaceUpload',
          },
        },
        '/files/status': {
          get: {
            tags: ['files'],
            summary: 'Upload status',
            operationId: 'uploadStatus',
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc, {
      filterMultipartApis: true,
      filterMultipartApiMethodType: 'POST',
    });

    expect(menuTags[0].operations.map((operation) => operation.operationId)).toEqual(['uploadFile', 'uploadStatus']);
    expect(menuTags[0].operations.map((operation) => operation.method)).toEqual(['post', 'get']);
  });

  it('falls back to the first same-path operation when the configured filter method is absent', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [{ name: 'files' }],
      paths: {
        '/files/upload': {
          get: {
            tags: ['files'],
            summary: 'Read upload endpoint',
            operationId: 'readUpload',
          },
          put: {
            tags: ['files'],
            summary: 'Replace upload',
            operationId: 'replaceUpload',
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc, {
      filterMultipartApis: true,
      filterMultipartApiMethodType: 'POST',
    });

    expect(menuTags[0].operations.map((operation) => operation.operationId)).toEqual(['readUpload']);
    expect(menuTags[0].operations.map((operation) => operation.method)).toEqual(['get']);
  });

  it('falls back to configured sorters when Knife4j x-order is absent', () => {
    const doc: SwaggerDoc = {
      openapi: '3.0.1',
      info: { title: 'demo', version: '1.0.0' },
      tags: [{ name: 'users' }, { name: 'pets' }],
      paths: {
        '/z-users': {
          get: {
            tags: ['users'],
            summary: 'List users',
            operationId: 'listUsers',
          },
        },
        '/a-users': {
          post: {
            tags: ['users'],
            summary: 'Create user',
            operationId: 'createUser',
          },
        },
      },
    };

    const menuTags = parseMenuTags(doc, { tagsSorter: 'alpha', operationsSorter: 'alpha' });

    expect(menuTags.map((tag) => tag.tag)).toEqual(['pets', 'users']);
    expect(menuTags[1].operations.map((operation) => operation.operationId)).toEqual(['createUser', 'listUsers']);
  });

  it('parses TRACE and webhooks while applying Path Item metadata and inherited parameters', () => {
    const doc = {
      openapi: '3.1.1',
      info: { title: 'Events', version: '1.0.0' },
      paths: {
        '/diagnostics': {
          summary: 'metadata only',
          description: 'Path-level diagnostics description',
          parameters: [{ name: 'requestId', in: 'query' }],
          trace: {
            tags: ['diagnostics'],
            operationId: 'traceDiagnostics',
            summary: 'Trace diagnostics',
          },
        },
      },
      webhooks: {
        petChanged: { $ref: '#/components/pathItems/Pet%20ChangedAlias' },
      },
      components: {
        pathItems: {
          'Pet ChangedAlias': { $ref: '#/components/pathItems/Pet%20Changed' },
          'Pet Changed': {
            post: {
              tags: ['events'],
              operationId: 'petChanged',
              summary: 'Pet changed',
            },
          },
        },
      },
    } as SwaggerDoc;

    const menuTags = parseMenuTags(doc);
    const trace = menuTags.find((tag) => tag.tag === 'diagnostics')?.operations[0];
    const webhook = menuTags.find((tag) => tag.tag === 'events')?.operations[0];

    expect(trace).toMatchObject({ method: 'trace', source: 'path', routeId: 'traceDiagnostics' });
    expect(trace?.operation).toMatchObject({
      description: 'Path-level diagnostics description',
      parameters: [{ name: 'requestId', in: 'query' }],
    });
    expect(webhook).toMatchObject({
      path: 'petChanged',
      method: 'post',
      source: 'webhook',
      routeId: 'webhook:petChanged',
    });
    expect(menuTags.flatMap((tag) => tag.operations)).toHaveLength(2);
  });

  it.each(['3.0.4', '3.1.2'])('ignores Paths specification extensions in OpenAPI %s menus', (openapi) => {
    const doc = {
      openapi,
      info: { title: 'Paths extensions', version: '1.0.0' },
      paths: {
        'x-vendor': {
          get: { summary: 'Extension payload, not an operation' },
        },
        '/pets': {
          get: { tags: ['pets'], summary: 'List pets' },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc).flatMap((tag) => tag.operations.map(({ path, method }) => ({ path, method })))).toEqual([
      { path: '/pets', method: 'get' },
    ]);
  });

  it('keeps non-conflicting Path Item siblings and applies operation parameter overrides', () => {
    const doc = {
      openapi: '3.1.2',
      info: { title: 'Path Item references', version: '1.0.0' },
      paths: {
        '/pets/{id}': {
          $ref: '#/components/pathItems/PetById',
          description: 'Local path description',
          post: {
            tags: ['pets'],
            summary: 'Update pet',
            parameters: [{ $ref: '#/components/parameters/Id', description: 'Operation-specific id' }],
            responses: { 204: { description: 'Updated' } },
          },
        },
      },
      components: {
        parameters: {
          Id: { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          Locale: { name: 'locale', in: 'query', schema: { type: 'string' } },
        },
        pathItems: {
          PetById: {
            summary: 'Pet by id',
            parameters: [{ $ref: '#/components/parameters/Id' }, { $ref: '#/components/parameters/Locale' }],
            get: { tags: ['pets'], summary: 'Read pet', responses: { 200: { description: 'OK' } } },
          },
        },
      },
    } as unknown as SwaggerDoc;

    const operations = parseMenuTags(doc)[0].operations;
    expect(operations.map(({ method }) => method)).toEqual(['get', 'post']);
    expect(operations[1].operation).toMatchObject({
      summary: 'Update pet',
      description: 'Local path description',
      parameters: [
        { name: 'id', in: 'path', description: 'Operation-specific id' },
        { name: 'locale', in: 'query' },
      ],
    });
  });

  it('keeps the existing OpenAPI 3.0 menu behavior for Path Item references', () => {
    const doc = {
      openapi: '3.0.4',
      info: { title: 'Legacy Path Item handling', version: '1.0.0' },
      paths: {
        '/pets': {
          $ref: '#/components/pathItems/Pets',
          post: { tags: ['pets'], summary: 'Local POST' },
        },
      },
      components: {
        pathItems: {
          Pets: { get: { tags: ['pets'], summary: 'Referenced GET' } },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc)[0].operations.map(({ method, summary }) => ({ method, summary }))).toEqual([
      { method: 'get', summary: 'Referenced GET' },
    ]);
  });

  it('accepts a webhook-only OAS 3.1 document with no paths field', () => {
    const doc = {
      openapi: '3.1.1',
      info: { title: 'Webhook only', version: '1.0.0' },
      webhooks: {
        invoicePaid: {
          post: { summary: 'Invoice paid' },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc)[0].operations[0]).toMatchObject({ source: 'webhook', path: 'invoicePaid' });
  });

  it('uses distinct routes for webhook methods without operationId', () => {
    const doc = {
      openapi: '3.1.2',
      info: { title: 'Webhook routes', version: '1.0.0' },
      webhooks: {
        changed: {
          post: { summary: 'Changed by POST' },
          put: { summary: 'Changed by PUT' },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc)[0].operations.map((operation) => operation.routeId)).toEqual([
      'webhook:post:changed',
      'webhook:put:changed',
    ]);
  });

  it('qualifies fallback routes only when path methods collide in the same tag', () => {
    const doc = {
      openapi: '3.1.2',
      info: { title: 'Path routes', version: '1.0.0' },
      paths: {
        '/diagnostics': {
          get: { tags: ['diagnostics'], summary: 'Read diagnostics' },
          trace: { tags: ['diagnostics'], summary: 'Trace diagnostics' },
        },
        '/health': {
          get: { tags: ['diagnostics'], summary: 'Read health' },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc)[0].operations.map((operation) => operation.routeId)).toEqual([
      'get:/diagnostics',
      'trace:/diagnostics',
      '/health',
    ]);
  });

  it('disambiguates valid path and webhook identities that collide across sources', () => {
    const doc = {
      openapi: '3.1.2',
      info: { title: 'Cross-source routes', version: '1.0.0' },
      paths: {
        '/changed': {
          get: { tags: ['events'], operationId: 'webhook:changed' },
        },
      },
      webhooks: {
        changed: {
          post: { tags: ['events'], operationId: 'changed' },
        },
      },
    } as SwaggerDoc;

    expect(parseMenuTags(doc)[0].operations.map((operation) => operation.routeId)).toEqual([
      'path:get:/changed',
      'webhook:post:changed',
    ]);
  });

  it('preserves OAS 3.2 source order for paths, undeclared tags, webhooks, callbacks and additionalOperations (#1105)', () => {
    const doc = {
      openapi: '3.2.0',
      info: { title: 'demo-web-api', version: '1.0.0' },
      paths: {
        '/manage/auth/a3': {
          post: {
            tags: ['ZAuth'],
            summary: 'A01.测试排序a1',
            operationId: 'AuthController_selectA3',
            responses: { '200': { description: 'OK' } },
            callbacks: {
              zHook: {
                '{$request.body#/zUrl}': { post: { responses: { '200': { description: 'OK' } } } },
                '{$request.body#/aUrl}': { post: { responses: { '200': { description: 'OK' } } } },
              },
              aHook: {
                '{$request.body#/only}': { post: { responses: { '200': { description: 'OK' } } } },
              },
            },
          },
          additionalOperations: {
            'Z-METHOD': { tags: ['ZAuth'], summary: 'custom-z', responses: { '200': { description: 'OK' } } },
            'A-METHOD': { tags: ['ZAuth'], summary: 'custom-a', responses: { '200': { description: 'OK' } } },
          },
        },
        '/manage/auth/a2': {
          post: {
            tags: ['ZAuth'],
            summary: 'A02.测试排序a2',
            operationId: 'AuthController_selectA2',
            responses: { '200': { description: 'OK' } },
          },
        },
        '/manage/auth/a1': {
          post: {
            tags: ['ZAuth'],
            summary: 'A03.测试排序a3',
            operationId: 'AuthController_selectA1',
            responses: { '200': { description: 'OK' } },
          },
        },
        '/common/ping': {
          get: {
            tags: ['ACommon'],
            summary: 'A00.在线文档',
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      webhooks: {
        zWebhook: { post: { responses: { '200': { description: 'OK' } } } },
        aWebhook: { post: { responses: { '200': { description: 'OK' } } } },
      },
    } as unknown as SwaggerDoc;

    const menuTags = parseMenuTags(doc, { tagsSorter: 'preserve', operationsSorter: 'preserve' });
    expect(menuTags.map((tag) => tag.tag)).toEqual(['ZAuth', 'callbacks', 'ACommon', 'webhooks']);
    expect(
      menuTags.find((tag) => tag.tag === 'ZAuth')!.operations.map((op) => `${op.method} ${op.path} (${op.summary})`),
    ).toEqual([
      'POST /manage/auth/a3 (A01.测试排序a1)',
      'Z-METHOD /manage/auth/a3 (custom-z)',
      'A-METHOD /manage/auth/a3 (custom-a)',
      'POST /manage/auth/a2 (A02.测试排序a2)',
      'POST /manage/auth/a1 (A03.测试排序a3)',
    ]);
    expect(menuTags.find((tag) => tag.tag === 'callbacks')!.operations.map((op) => op.path)).toEqual([
      '{$request.body#/zUrl}',
      '{$request.body#/aUrl}',
      '{$request.body#/only}',
    ]);
    expect(menuTags.find((tag) => tag.tag === 'webhooks')!.operations.map((op) => op.path)).toEqual([
      'zWebhook',
      'aWebhook',
    ]);
  });

  it('ignores Java Integer.MAX_VALUE default x-order sentinel on tags and operations (#1124)', () => {
    const doc: SwaggerDoc = {
      openapi: '3.1.0',
      info: { title: 'sentinel', version: '1.0.0' },
      tags: [
        { name: 'z-author-only', 'x-order': 2147483647 },
        { name: 'm-string-sentinel', 'x-order': '2147483647' },
        { name: 'a-unannotated' },
      ],
      paths: {
        '/z-op': {
          post: { tags: ['a-unannotated'], operationId: 'zOp', 'x-order': 2147483647 },
        },
        '/m-op': {
          get: { tags: ['a-unannotated'], operationId: 'mOp', 'x-order': '2147483647' },
        },
        '/a-op': {
          delete: { tags: ['a-unannotated'], operationId: 'aOp' },
        },
      },
    };

    const sorted = parseMenuTags(doc, { tagsSorter: 'alpha', operationsSorter: 'alpha' });
    expect(sorted.map((tag) => tag.tag)).toEqual(['a-unannotated', 'm-string-sentinel', 'z-author-only']);
    expect(sorted[0].operations.map((op) => op.operationId)).toEqual(['aOp', 'mOp', 'zOp']);
  });

  it('falls back to configured sorters when x-order values tie or are partially declared (#1124)', () => {
    const doc: SwaggerDoc = {
      openapi: '3.1.0',
      info: { title: 'tie-fallback', version: '1.0.0' },
      tags: [
        { name: 'z-tied', 'x-order': 1 },
        { name: 'a-tied', 'x-order': 1 },
        { name: 'z-rest' },
        { name: 'a-rest' },
      ],
      paths: {
        '/orders/m-create': {
          post: { tags: ['a-tied'], operationId: 'createOrder', 'x-order': 1 },
        },
        '/orders/a-cancel': {
          delete: { tags: ['a-tied'], operationId: 'cancelOrder', 'x-order': 1 },
        },
        '/orders/z-query': {
          get: { tags: ['a-tied'], operationId: 'getOrder', 'x-order': 1 },
        },
        '/orders/pinned': {
          put: { tags: ['a-tied'], operationId: 'pinnedOrder', 'x-order': 0 },
        },
      },
    };

    const byMethod = parseMenuTags(doc, { tagsSorter: 'alpha', operationsSorter: 'method' });
    expect(byMethod.map((tag) => tag.tag)).toEqual(['a-tied', 'z-tied', 'a-rest', 'z-rest']);
    expect(byMethod[0].operations.map((op) => op.operationId)).toEqual([
      'pinnedOrder',
      'getOrder',
      'createOrder',
      'cancelOrder',
    ]);

    const byAlpha = parseMenuTags(doc, { tagsSorter: 'alpha', operationsSorter: 'alpha' });
    expect(byAlpha[0].operations.map((op) => op.operationId)).toEqual([
      'pinnedOrder',
      'cancelOrder',
      'createOrder',
      'getOrder',
    ]);
  });

  it('skips x-order when explicit UI sorter override flags are enabled (#1124)', () => {
    const doc: SwaggerDoc = {
      openapi: '3.1.0',
      info: { title: 'override', version: '1.0.0' },
      tags: [
        { name: 'z-first-declared', 'x-order': 2 },
        { name: 'a-second-declared', 'x-order': 1 },
      ],
      paths: {
        '/z-first': {
          post: { tags: ['a-second-declared'], operationId: 'firstDeclared', 'x-order': 2 },
        },
        '/a-second': {
          get: { tags: ['a-second-declared'], operationId: 'secondDeclared', 'x-order': 1 },
        },
      },
    };

    const overriddenPreserve = parseMenuTags(doc, {
      tagsSorter: 'preserve',
      operationsSorter: 'preserve',
      overrideTagOrder: true,
      overrideOperationOrder: true,
    });
    expect(overriddenPreserve.map((tag) => tag.tag)).toEqual(['z-first-declared', 'a-second-declared']);
    expect(overriddenPreserve[1].operations.map((op) => op.operationId)).toEqual(['firstDeclared', 'secondDeclared']);

    const tagOnlyOverride = parseMenuTags(doc, {
      tagsSorter: 'preserve',
      operationsSorter: 'preserve',
      overrideTagOrder: true,
    });
    expect(tagOnlyOverride.map((tag) => tag.tag)).toEqual(['z-first-declared', 'a-second-declared']);
    expect(tagOnlyOverride[1].operations.map((op) => op.operationId)).toEqual(['secondDeclared', 'firstDeclared']);

    const opOnlyOverride = parseMenuTags(doc, {
      tagsSorter: 'preserve',
      operationsSorter: 'preserve',
      overrideOperationOrder: true,
    });
    expect(opOnlyOverride.map((tag) => tag.tag)).toEqual(['a-second-declared', 'z-first-declared']);
    expect(opOnlyOverride[0].operations.map((op) => op.operationId)).toEqual(['firstDeclared', 'secondDeclared']);
  });
});
