import { describe, expect, test, vi } from 'vitest';
import { sha256Hex } from '../apiChange/apiChangeTracker';
import {
  DEFAULT_RESOURCE_LOAD_LIMITS,
  ExternalResourceLoader,
  parseExternalResourceDocument,
  safeResourceDisplay,
  type ResourceGrant,
} from './externalResourceGraph';

const entryUri = 'https://docs.knife4j.example/v3/api-docs';
const pageUri = 'https://docs.knife4j.example/doc.html';

const entryDocument = (schemas: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
  openapi: '3.1.1',
  info: { title: 'Resource graph fixture', version: '1.0.0' },
  paths: {},
  components: { schemas },
  ...extra,
});

const grant = (loader: ExternalResourceLoader, uri: string): ResourceGrant => ({
  scope: 'generation',
  documentScope: loader.documentScope,
  resourceKey: sha256Hex(uri),
});

describe('resource graph discovery and exact grants', () => {
  test.each([
    ['x-knife4j-operation-ref-targets', 'paths', '/orders/{id}'],
    ['x-knife4j-operation-ref-targets-2', 'webhooks', 'x-order-change'],
  ])('follows a generated Link target and its inherited parameters in %s/%s', async (field, section, path) => {
    const schemaUri = 'https://schemas.example.test/order-id.json';
    const opaqueUri = 'https://opaque.example.test/unused.json';
    const parentPointer = `#/${field}/target-1/${section}/${path.replace(/~/g, '~0').replace(/\//g, '~1')}`;
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe(schemaUri);
      return new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } });
    });
    const loader = new ExternalResourceLoader(
      entryDocument(
        {},
        {
          paths: {
            '/selected': {
              get: {
                responses: {
                  200: {
                    description: 'OK',
                    links: {
                      next: { operationRef: `${parentPointer}/get`, parameters: { 'path.id': 'order-1' } },
                    },
                  },
                },
              },
            },
          },
          [field]: {
            'target-1': {
              [section]: {
                [path]: {
                  parameters: [{ $ref: `#/${field}/target-2` }],
                  'x-context': { $ref: opaqueUri },
                  get: { responses: { 200: { description: 'Order' } } },
                },
              },
            },
            'target-2': { name: 'id', in: 'path', required: true, schema: { $ref: schemaUri } },
            'target-3': { parameters: [{ $ref: opaqueUri }] },
          },
        },
      ),
      entryUri,
      { pageUri, fetchImpl },
    );

    expect(loader.currentDiscovery().candidates.map((candidate) => candidate.retrievalUri)).toEqual([schemaUri]);
    expect(loader.currentSnapshot().edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sourcePointer: `${parentPointer}/parameters/0/$ref`, kind: 'reference-object' }),
        expect.objectContaining({ sourcePointer: `#/${field}/target-2/schema/$ref`, kind: 'schema-ref' }),
      ]),
    );
    expect(fetchImpl).not.toHaveBeenCalled();
    const snapshot = await loader.load([grant(loader, schemaUri)]);
    expect(snapshot).toMatchObject({ complete: true, diagnostics: [] });
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(schemaUri);
  });

  test.each(['no Link', 'ordinary extension', 'wrong target name', 'sibling method', 'sibling path'])(
    'keeps generated-looking parent parameters opaque with %s',
    (variant) => {
      const opaqueUri = 'https://opaque.example.test/unused.json';
      const field = variant === 'ordinary extension' ? 'x-business-data' : 'x-knife4j-operation-ref-targets';
      const target = variant === 'wrong target name' ? 'example' : 'target-1';
      const operation = { responses: { 200: { description: 'Display only' } } };
      const pathItem = {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { $ref: opaqueUri, $schema: opaqueUri } }],
        get: operation,
        ...(variant === 'sibling method' ? { post: operation } : {}),
      };
      const loader = new ExternalResourceLoader(
        entryDocument(
          {},
          {
            paths: {
              '/selected': {
                get: {
                  responses: {
                    200: {
                      description: 'OK',
                      ...(variant === 'no Link'
                        ? {}
                        : {
                            links: {
                              next: {
                                operationRef: `#/${field}/${target}/paths/~1orders~1{id}/get`,
                              },
                            },
                          }),
                    },
                  },
                },
              },
            },
            [field]: {
              [target]: {
                paths: {
                  '/orders/{id}': pathItem,
                  ...(variant === 'sibling path' ? { '/another': { get: operation } } : {}),
                },
              },
            },
          },
        ),
        entryUri,
        { pageUri },
      );
      expect(loader.currentDiscovery().candidates).toEqual([]);
      expect(loader.currentSnapshot()).toMatchObject({ complete: true, diagnostics: [] });
    },
  );

  test.each([
    ['#/$defs/Value', { $defs: { Value: { $ref: 'child.json' } } }, 'child.json'],
    [
      '#/$defs/Parent/$defs/Value',
      { $defs: { Parent: { $id: 'nested/', $defs: { Value: { $ref: 'child.json' } } } } },
      'nested/child.json',
    ],
    ['#/$defs/Value', { $defs: { Value: { $id: 'nested/', $ref: 'child.json' } } }, 'nested/child.json'],
  ] as const)('preserves the containing resource base for retrieval fragment %s', async (fragment, schema, suffix) => {
    const retrieval = 'https://schemas.example.test/a.json';
    const canonical = 'https://canonical.example.test/base/';
    const child = `${canonical}${suffix}`;
    const requested: string[] = [];
    const loader = new ExternalResourceLoader(entryDocument({ Value: { $ref: `${retrieval}${fragment}` } }), entryUri, {
      pageUri,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return new Response(
          JSON.stringify(String(input) === retrieval ? { $id: canonical, ...schema } : { type: 'string' }),
          {
            headers: { 'content-type': 'application/schema+json' },
          },
        );
      },
    });

    const snapshot = await loader.load([grant(loader, retrieval), grant(loader, child)]);
    expect(requested).toEqual([retrieval, child]);
    expect(snapshot.complete).toBe(true);
    expect(snapshot.diagnostics).toEqual([]);
  });

  test.each(['paths', 'responses', 'callbacks'])(
    'keeps %s extensions opaque during discovery and indexing',
    (location) => {
      const opaqueUri = 'https://opaque.example.test/display-only.json';
      const opaque = {
        $ref: opaqueUri,
        get: {
          responses: {
            200: { description: 'display only', content: { 'application/json': { schema: { $schema: opaqueUri } } } },
          },
        },
        content: { 'application/json': { schema: { $schema: opaqueUri, $id: opaqueUri } } },
      };
      const operation = {
        responses: { 200: { description: 'ok' }, ...(location === 'responses' ? { 'x-business-data': opaque } : {}) },
        ...(location === 'callbacks' ? { callbacks: { changed: { 'x-business-data': opaque } } } : {}),
      };
      const loader = new ExternalResourceLoader(
        entryDocument(
          { Value: { type: 'string' } },
          {
            paths: { '/value': { get: operation }, ...(location === 'paths' ? { 'x-business-data': opaque } : {}) },
          },
        ),
        entryUri,
        { pageUri },
      );
      expect(loader.currentDiscovery().candidates).toEqual([]);
      expect(loader.currentSnapshot().resourceTargets.has(opaqueUri)).toBe(false);
      expect(loader.currentSnapshot().complete).toBe(true);
    },
  );

  test('keeps x-prefixed names in arbitrary-name maps as protocol objects', () => {
    const external = 'https://schemas.example.test/value.json';
    const loader = new ExternalResourceLoader(
      entryDocument(
        {},
        {
          webhooks: { 'x-notification': { $ref: external } },
          components: { responses: { 'x-result': { $ref: external } }, schemas: { 'x-value': { $ref: external } } },
        },
      ),
      entryUri,
      { pageUri },
    );
    expect(loader.currentDiscovery().candidates[0].references).toHaveLength(3);
  });

  test('normalizes encoded anchor fragments for local and external Schema targets', async () => {
    const external = 'https://schemas.example.test/encoded.json';
    const loader = new ExternalResourceLoader(
      entryDocument({
        Value: { $anchor: 'foo', type: 'string' },
        Alias: { $ref: '#%66oo' },
        External: { $ref: `${external}#%6Eode` },
      }),
      entryUri,
      {
        pageUri,
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              $defs: { Value: { $dynamicAnchor: 'node', $ref: '#%66oo' }, String: { $anchor: 'foo', type: 'string' } },
            }),
            { headers: { 'content-type': 'application/schema+json' } },
          ),
      },
    );
    expect(loader.currentSnapshot().diagnostics).toEqual([]);
    const snapshot = await loader.load([grant(loader, external)]);
    expect(snapshot.complete).toBe(true);
    expect(snapshot.diagnostics).toEqual([]);
    expect(snapshot.edges).toHaveLength(3);
  });

  test('keeps same-origin and cross-origin references pending with zero requests by default', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}'));
    const loader = new ExternalResourceLoader(
      entryDocument({
        Same: { $ref: './schemas/same.json' },
        Cross: { $ref: 'https://schemas.example.test/cross.json' },
      }),
      entryUri,
      { pageUri, fetchImpl },
    );

    const discovery = loader.discover();
    expect(discovery.candidates).toHaveLength(2);
    expect(discovery.candidates.map((candidate) => candidate.sameOrigin)).toEqual([true, false]);
    expect(fetchImpl).not.toHaveBeenCalled();

    const snapshot = await loader.load([]);
    expect(snapshot.nodes.size).toBe(1);
    expect(snapshot.complete).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('deduplicates fragments, parses the complete document, and indexes retrieval and canonical ids', async () => {
    const resourceUri = 'https://schemas.example.test/common.json';
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            $id: 'https://canonical.example.test/common',
            $defs: {
              A: { type: 'string' },
              B: { $anchor: 'namedB', type: 'integer' },
            },
          }),
          { headers: { 'content-type': 'application/schema+json' } },
        ),
    );
    const loader = new ExternalResourceLoader(
      entryDocument({
        A: { $ref: `${resourceUri}#/$defs/A` },
        B: { $ref: `${resourceUri}#/$defs/B` },
      }),
      entryUri,
      { pageUri, fetchImpl },
    );

    const snapshot = await loader.load([grant(loader, resourceUri)]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(snapshot.complete).toBe(true);
    expect(snapshot.edges).toHaveLength(2);
    expect(snapshot.edges.every((edge) => edge.state === 'loaded')).toBe(true);
    expect(snapshot.nodes.get(resourceUri)?.resourceUris).toEqual(
      expect.arrayContaining([resourceUri, 'https://canonical.example.test/common']),
    );
    expect(snapshot.resourceTargets.get(resourceUri)).toMatchObject({
      ownerRetrievalUri: resourceUri,
      pointer: '#',
    });
    expect(snapshot.resourceTargets.get('https://canonical.example.test/common')).toMatchObject({
      ownerRetrievalUri: resourceUri,
      pointer: '#',
    });
    expect(snapshot.anchorTargets.get('https://canonical.example.test/common#namedB')).toMatchObject({
      ownerRetrievalUri: resourceUri,
      pointer: '#/$defs/B',
    });
    expect(Object.isFrozen(snapshot.nodes.get(resourceUri)?.document)).toBe(true);
  });

  test('does not expose the mutable backing map through readonly snapshot callbacks', () => {
    const loader = new ExternalResourceLoader(entryDocument({ Local: { type: 'string' } }), entryUri, { pageUri });
    const snapshot = loader.currentSnapshot();
    let callbackMap: ReadonlyMap<string, unknown> | undefined;

    snapshot.nodes.forEach((_value, _key, map) => {
      callbackMap = map;
    });

    expect(callbackMap).toBe(snapshot.nodes);
    expect(() => Map.prototype.clear.call(callbackMap)).toThrow();
    expect(snapshot.nodes.size).toBe(1);

    snapshot.resourceTargets.forEach((_value, _key, map) => {
      callbackMap = map;
    });
    expect(callbackMap).toBe(snapshot.resourceTargets);
    expect(() => Map.prototype.clear.call(callbackMap)).toThrow();
    expect(snapshot.resourceTargets.size).toBeGreaterThan(0);
  });

  test('indexes marked portable Schema resources without treating similarly named user data as schemas', () => {
    const originalUri = 'https://schemas.example.test/original.json';
    const ignoredUri = 'https://schemas.example.test/ignored.json';
    const document = {
      openapi: '3.1.1',
      info: { title: 'Portable', version: '1.0.0' },
      paths: {
        '/value': {
          get: {
            responses: {
              200: {
                description: 'ok',
                content: {
                  'application/json': { schema: { $ref: `${originalUri}#/$defs/value` } },
                },
              },
            },
          },
        },
      },
      'x-knife4j-schema-resources': {
        userOwned: { $id: ignoredUri, type: 'string' },
      },
      'x-knife4j-schema-resources-10': {
        version: 1,
        resources: {
          original: {
            $schema: 'https://json-schema.org/draft/2020-12/schema',
            $id: originalUri,
            $defs: { value: { type: 'string' } },
          },
        },
      },
    };
    const loader = new ExternalResourceLoader(document, entryUri, { pageUri });
    const snapshot = loader.currentSnapshot();

    expect(snapshot.complete).toBe(true);
    expect(loader.currentDiscovery().candidates).toEqual([]);
    expect(snapshot.resourceTargets.get(originalUri)).toMatchObject({
      ownerRetrievalUri: entryUri,
      pointer: '#/x-knife4j-schema-resources-10/resources/original',
    });
    expect(snapshot.resourceTargets.has(ignoredUri)).toBe(false);
  });

  test('uses embedded ids as the base for relative refs and resolves local anchors and dynamic anchors', async () => {
    const root = 'https://schemas.example.test/root.json';
    const child = 'https://schemas.example.test/nested/child.json';
    const requested: string[] = [];
    const loader = new ExternalResourceLoader(entryDocument({ Root: { $ref: `${root}#/$defs/Embedded` } }), entryUri, {
      pageUri,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return String(input) === root
          ? new Response(
              JSON.stringify({
                $defs: {
                  Embedded: {
                    $id: 'nested/',
                    $anchor: 'inside',
                    $dynamicAnchor: 'node',
                    type: 'object',
                    properties: {
                      relative: { $ref: 'child.json' },
                      anchored: { $ref: '#inside' },
                      dynamic: { $dynamicRef: '#node' },
                    },
                  },
                },
              }),
              { headers: { 'content-type': 'application/schema+json' } },
            )
          : new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } });
      },
    });

    const snapshot = await loader.load([grant(loader, root), grant(loader, child)]);
    expect(requested).toEqual([root, child]);
    expect(snapshot.complete).toBe(true);
    expect(snapshot.nodes.get(root)?.resourceUris).toEqual(
      expect.arrayContaining([root, 'https://schemas.example.test/nested/']),
    );
    expect(snapshot.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'schema-ref', targetRetrievalUri: child, state: 'loaded' }),
        expect.objectContaining({ kind: 'schema-ref', fragment: '#inside', state: 'local' }),
        expect.objectContaining({ kind: 'schema-dynamic-ref', fragment: '#node', state: 'local' }),
      ]),
    );
  });

  test('continues discovery from an embedded canonical target without scanning unrelated document content', async () => {
    const root = 'https://schemas.example.test/root.json';
    const canonical = 'https://schemas.example.test/embedded';
    const nested = 'https://schemas.example.test/nested.json';
    const requested: string[] = [];
    const loader = new ExternalResourceLoader(
      entryDocument({
        Visible: { $ref: `${root}#/$defs/Visible` },
        Embedded: { $ref: canonical },
      }),
      entryUri,
      {
        pageUri,
        fetchImpl: async (input) => {
          requested.push(String(input));
          return new Response(
            JSON.stringify({
              $defs: {
                Visible: { type: 'string' },
                Embedded: { $id: canonical, $ref: nested },
                Unrelated: { $ref: 'https://schemas.example.test/unrelated.json' },
              },
            }),
            { headers: { 'content-type': 'application/schema+json' } },
          );
        },
      },
    );

    const snapshot = await loader.load([grant(loader, root)]);
    const candidates = loader.currentDiscovery().candidates;

    expect(requested).toEqual([root]);
    expect(snapshot.complete).toBe(false);
    expect(candidates.map((candidate) => candidate.retrievalUri)).toEqual([nested]);
    expect(candidates.some((candidate) => candidate.retrievalUri.includes('unrelated'))).toBe(false);
  });

  test('expands a new edge into an embedded resource owned by an already loaded document', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const canonical = 'https://schemas.example.test/a-embedded';
    const nested = 'https://schemas.example.test/nested.json';
    const releases = new Map<string, () => void>();
    const loader = new ExternalResourceLoader(
      entryDocument({ A: { $ref: `${a}#/$defs/Visible` }, B: { $ref: b } }),
      entryUri,
      {
        pageUri,
        fetchImpl: (input) =>
          new Promise<Response>((resolve) => {
            const uri = String(input);
            const document =
              uri === a
                ? { $defs: { Visible: { type: 'string' }, Embedded: { $id: canonical, $ref: nested } } }
                : { $ref: canonical };
            releases.set(uri, () =>
              resolve(
                new Response(JSON.stringify(document), {
                  headers: { 'content-type': 'application/schema+json' },
                }),
              ),
            );
          }),
      },
    );

    const loading = loader.load([grant(loader, a), grant(loader, b)]);
    await vi.waitFor(() => expect(releases.size).toBe(2));
    releases.get(b)!();
    await vi.waitFor(() => expect(loader.currentSnapshot().nodes.has(b)).toBe(true));
    releases.get(a)!();
    await loading;

    expect(loader.currentDiscovery().candidates.map((candidate) => candidate.retrievalUri)).toEqual([nested]);
  });

  test('counts a reachable reference field once when multiple incoming edges select the same target', async () => {
    const root = 'https://schemas.example.test/root.json';
    const nested = 'https://schemas.example.test/nested.json';
    const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: root }, B: { $ref: `${root}#` } }), entryUri, {
      pageUri,
      fetchImpl: async () =>
        new Response(JSON.stringify({ $ref: nested }), {
          headers: { 'content-type': 'application/schema+json' },
        }),
    });

    const snapshot = await loader.load([grant(loader, root)]);
    const nestedCandidate = loader.currentDiscovery().candidates.find((candidate) => candidate.retrievalUri === nested);

    expect(
      snapshot.edges.filter((edge) => edge.sourceRetrievalUri === root && edge.sourcePointer === '#/$ref'),
    ).toHaveLength(1);
    expect(nestedCandidate?.references).toHaveLength(1);
  });

  test('decodes a JSON Pointer fragment before tokenization and rejects invalid tilde escapes', async () => {
    const root = 'https://schemas.example.test/pointers.json';
    const nested = 'https://schemas.example.test/nested.json';
    const wrong = 'https://schemas.example.test/wrong.json';
    const invalid = 'https://schemas.example.test/invalid.json';
    const document = {
      a: { b: { $ref: nested } },
      'a/b': { $ref: wrong },
      'foo~2bar': { $ref: invalid },
    };
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify(document), { headers: { 'content-type': 'application/schema+json' } }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ Value: { $ref: `${root}#/a%2Fb` } }), entryUri, {
      pageUri,
      fetchImpl,
    });

    await loader.load([grant(loader, root)]);
    const candidate = loader.currentDiscovery().candidates[0];
    expect(candidate.retrievalUri).toBe(nested);
    expect(candidate.references[0].sourcePointer).toBe('#/a/b/$ref');

    const invalidLoader = new ExternalResourceLoader(
      entryDocument({ Value: { $ref: `${root}#/foo~2bar` } }),
      entryUri,
      { pageUri, fetchImpl },
    );
    const invalidSnapshot = await invalidLoader.load([grant(invalidLoader, root)]);
    expect(invalidSnapshot.nodes.size).toBe(1);
    expect(invalidSnapshot.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'FRAGMENT_NOT_FOUND' })]),
    );
  });

  test('discovers only protocol resource edges, not link-only OpenAPI URLs', () => {
    const loader = new ExternalResourceLoader(
      entryDocument(
        {
          Pet: {
            type: 'object',
            discriminator: {
              propertyName: 'kind',
              mapping: {
                localName: 'Pet',
                external: './schemas/dog.json#/Dog',
              },
            },
          },
        },
        {
          externalDocs: { url: 'https://links.example.test/docs' },
          servers: [{ url: 'https://api.example.test' }],
          components: {
            schemas: {
              Pet: {
                type: 'object',
                discriminator: {
                  propertyName: 'kind',
                  mapping: { localName: 'Pet', external: './schemas/dog.json#/Dog' },
                },
              },
            },
            examples: { Pet: { externalValue: 'https://links.example.test/example.json' } },
          },
        },
      ),
      entryUri,
      { pageUri },
    );

    const candidates = loader.discover().candidates;
    expect(candidates).toHaveLength(1);
    expect(candidates[0].displayUri).toContain('/schemas/dog.json');
    expect(candidates[0].references[0].kind).toBe('discriminator-mapping');
  });

  test('discovers Example Object references in parameters, headers, and media types', () => {
    const loader = new ExternalResourceLoader(
      entryDocument(
        {},
        {
          paths: {
            '/pets': {
              get: {
                parameters: [
                  {
                    name: 'filter',
                    in: 'query',
                    examples: { parameter: { $ref: './examples/parameter.json' } },
                  },
                ],
                responses: {
                  200: {
                    description: 'ok',
                    headers: {
                      'X-Trace': {
                        examples: { header: { $ref: './examples/header.json' } },
                      },
                    },
                    content: {
                      'application/json': {
                        examples: { media: { $ref: './examples/media.json' } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ),
      entryUri,
      { pageUri },
    );

    const candidates = loader.discover().candidates;
    expect(candidates.map((candidate) => candidate.retrievalUri)).toEqual([
      'https://docs.knife4j.example/v3/examples/header.json',
      'https://docs.knife4j.example/v3/examples/media.json',
      'https://docs.knife4j.example/v3/examples/parameter.json',
    ]);
    expect(
      candidates
        .flatMap((candidate) => candidate.references)
        .every((reference) => reference.kind === 'reference-object'),
    ).toBe(true);
  });

  test('resolves path-relative discriminator mappings from the document retrieval URI, not a Schema id', () => {
    const loader = new ExternalResourceLoader(
      entryDocument({
        Pet: {
          $id: 'nested/',
          type: 'object',
          discriminator: {
            propertyName: 'kind',
            mapping: {
              componentName: 'Pet',
              pathRelative: 'schemas/dog.json#/Dog',
              dotRelative: './schemas/cat.json#/Cat',
            },
          },
        },
      }),
      entryUri,
      { pageUri },
    );

    expect(loader.discover().candidates.map((candidate) => candidate.retrievalUri)).toEqual([
      'https://docs.knife4j.example/v3/schemas/cat.json',
      'https://docs.knife4j.example/v3/schemas/dog.json',
    ]);
  });

  test('rejects userinfo, file, and mixed-content targets before any request', () => {
    const fetchImpl = vi.fn(async () => new Response('{}'));
    const loader = new ExternalResourceLoader(
      entryDocument({
        Userinfo: { $ref: 'https://u:p@schemas.example.test/a.json' },
        File: { $ref: 'file:///tmp/a.json' },
        Mixed: { $ref: 'http://schemas.example.test/a.json' },
      }),
      entryUri,
      { pageUri, fetchImpl },
    );
    const discovery = loader.discover();

    expect(discovery.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(
      expect.arrayContaining([
        'RESOURCE_URI_CREDENTIALS_FORBIDDEN',
        'RESOURCE_SCHEME_UNSUPPORTED',
        'RESOURCE_MIXED_CONTENT_BLOCKED',
      ]),
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('redacts URL credentials and query values from every display identity', () => {
    const display = safeResourceDisplay('https://user:secret@schemas.example.test/pet.json?token=secret#Pet');
    expect(display).toBe('https://schemas.example.test/pet.json?…#Pet');
    expect(display).not.toMatch(/user|secret|token/);
  });
});

describe('complete JSON/YAML parsing and graph budgets', () => {
  test('rejects duplicate JSON keys, trailing content, YAML merge/custom tags, and multiple YAML documents', () => {
    const limits = { maxParsedNodesPerDocument: 1000, maxDepth: 32, maxYamlAliases: 100 };
    expect(() =>
      parseExternalResourceDocument(
        { mediaType: { format: 'json', legacy: false, essence: 'application/json' }, text: '{"a":1,"a":2}' },
        limits,
      ),
    ).toThrow(expect.objectContaining({ code: 'DOCUMENT_PARSE_FAILED' }));
    expect(() =>
      parseExternalResourceDocument(
        { mediaType: { format: 'json', legacy: false, essence: 'application/json' }, text: '{} trailing' },
        limits,
      ),
    ).toThrow(expect.objectContaining({ code: 'DOCUMENT_PARSE_FAILED' }));
    expect(() =>
      parseExternalResourceDocument(
        { mediaType: { format: 'json', legacy: false, essence: 'application/json' }, text: '\u00a0{}' },
        limits,
      ),
    ).toThrow(expect.objectContaining({ code: 'DOCUMENT_PARSE_FAILED' }));
    for (const text of [
      'base: &base { a: 1 }\nvalue:\n  <<: *base\n',
      'value: !custom test\n',
      '---\na: 1\n---\nb: 2\n',
    ]) {
      expect(() =>
        parseExternalResourceDocument(
          { mediaType: { format: 'yaml', legacy: false, essence: 'application/yaml' }, text },
          limits,
        ),
      ).toThrow(expect.objectContaining({ code: 'DOCUMENT_PARSE_FAILED' }));
    }
  });

  test('loads safe YAML and reports a legacy media type without exposing query values', async () => {
    const resourceUri = 'https://schemas.example.test/pet.yaml?token=secret';
    const loader = new ExternalResourceLoader(entryDocument({ Pet: { $ref: `${resourceUri}#/Pet` } }), entryUri, {
      pageUri,
      fetchImpl: async () =>
        new Response('Pet:\n  type: object\n  properties:\n    id:\n      type: integer\n', {
          headers: { 'content-type': 'text/yaml' },
        }),
    });
    const discovery = loader.discover();
    expect(discovery.candidates[0].displayUri).toContain('?…');
    expect(discovery.candidates[0].displayUri).not.toContain('secret');

    const snapshot = await loader.load([grant(loader, resourceUri)]);
    expect(snapshot.nodes.get(resourceUri)?.document).toMatchObject({ Pet: { type: 'object' } });
    expect(snapshot.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'LEGACY_MEDIA_TYPE' })]),
    );
  });

  test('aborts a graph-wide document budget before issuing the next request and discards partial nodes', async () => {
    const first = 'https://schemas.example.test/a.json';
    const second = 'https://schemas.example.test/b.json';
    const fetchImpl = vi.fn(
      async () => new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: first }, B: { $ref: second } }), entryUri, {
      pageUri,
      fetchImpl,
      limits: { maxDocuments: 1 },
    });

    const snapshot = await loader.load([grant(loader, first), grant(loader, second)]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(snapshot.nodes.size).toBe(1);
    expect(snapshot.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'GRAPH_RESOURCE_LIMIT' })]),
    );
  });

  test('deduplicates a cross-resource cycle and fetches each exact URI once', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const uri = String(input);
      return new Response(JSON.stringify({ $ref: uri === a ? b : a }), {
        headers: { 'content-type': 'application/schema+json' },
      });
    });
    const loader = new ExternalResourceLoader(entryDocument({ Cycle: { $ref: a } }), entryUri, {
      pageUri,
      fetchImpl,
    });

    const snapshot = await loader.load([grant(loader, a), grant(loader, b)]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(snapshot.nodes.size).toBe(3);
    expect(snapshot.complete).toBe(true);
  });

  test('rejects the entire generation for duplicate canonical ids regardless of response order', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const canonical = 'https://schemas.example.test/canonical';
    const run = async (first: string, second: string) => {
      const releases = new Map<string, () => void>();
      const fetchImpl = vi.fn(
        (input: RequestInfo | URL) =>
          new Promise<Response>((resolve) => {
            const uri = String(input);
            releases.set(uri, () =>
              resolve(
                new Response(JSON.stringify({ $id: canonical, const: uri }), {
                  headers: { 'content-type': 'application/schema+json' },
                }),
              ),
            );
          }),
      );
      const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: a }, B: { $ref: b } }), entryUri, {
        pageUri,
        fetchImpl,
      });
      const loading = loader.load([grant(loader, a), grant(loader, b)]);
      await vi.waitFor(() => expect(releases.size).toBe(2));
      releases.get(first)!();
      await vi.waitFor(() => expect(loader.currentSnapshot().nodes.has(first)).toBe(true));
      releases.get(second)!();
      const snapshot = await loading;

      expect(fetchImpl).toHaveBeenCalledTimes(2);
      expect(snapshot.nodes.size).toBe(1);
      expect(snapshot.nodes.has(a)).toBe(false);
      expect(snapshot.nodes.has(b)).toBe(false);
      expect(snapshot.complete).toBe(false);
      expect(snapshot.diagnostics).toEqual(
        expect.arrayContaining([expect.objectContaining({ code: 'RESOURCE_URI_CONFLICT', phase: 'index' })]),
      );
    };

    await run(a, b);
    await run(b, a);
  });

  test('rejects unsupported external dialects as a resource-level diagnostic', async () => {
    const resourceUri = 'https://schemas.example.test/custom.json';
    const loader = new ExternalResourceLoader(entryDocument({ Custom: { $ref: resourceUri } }), entryUri, {
      pageUri,
      fetchImpl: async () =>
        new Response('{"$schema":"https://dialects.example.test/custom","type":"string"}', {
          headers: { 'content-type': 'application/schema+json' },
        }),
    });

    const snapshot = await loader.load([grant(loader, resourceUri)]);
    expect(snapshot.nodes.size).toBe(1);
    expect(snapshot.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'DIALECT_UNSUPPORTED', phase: 'index' })]),
    );
  });

  test('enforces graph depth before the next request and discards the partial graph', async () => {
    const uris = Array.from({ length: 7 }, (_, index) => `https://schemas.example.test/depth-${index}.json`);
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const index = uris.indexOf(String(input));
      return new Response(JSON.stringify(index < uris.length - 1 ? { $ref: uris[index + 1] } : { type: 'string' }), {
        headers: { 'content-type': 'application/schema+json' },
      });
    });
    const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: uris[0] } }), entryUri, {
      pageUri,
      fetchImpl,
      limits: { maxDepth: 5 },
    });

    const snapshot = await loader.load(uris.map((uri) => grant(loader, uri)));
    expect(fetchImpl).toHaveBeenCalledTimes(5);
    expect(snapshot.nodes.size).toBe(1);
    expect(snapshot.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'GRAPH_DEPTH_LIMIT' })]),
    );
  });
});

describe('bounded scheduling, cancellation, retry, and generation isolation', () => {
  test('continues with new grants after cancellation and discards late responses from the previous operation', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const queued = 'https://schemas.example.test/queued.json';
    const requested: string[] = [];
    let releaseA: (() => void) | undefined;
    const loader = new ExternalResourceLoader(
      entryDocument({ A: { $ref: a }, B: { $ref: b }, Queued: { $ref: queued } }),
      entryUri,
      {
        pageUri,
        limits: { maxConcurrency: 1 },
        fetchImpl: async (input) => {
          const uri = String(input);
          requested.push(uri);
          if (uri === a)
            await new Promise<void>((resolve) => {
              releaseA = resolve;
            });
          return new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } });
        },
      },
    );
    const first = loader.continueLoad([grant(loader, a), grant(loader, queued)]);
    await vi.waitFor(() => expect(releaseA).toBeTypeOf('function'));
    loader.cancel();
    const second = await loader.continueLoad([grant(loader, b)]);
    releaseA!();
    await first;

    expect(requested).toEqual([a, b]);
    expect(second.nodes.has(b)).toBe(true);
    expect(loader.currentSnapshot().nodes.has(a)).toBe(false);
    expect(loader.currentDiscovery().candidates.map((candidate) => candidate.retrievalUri)).toEqual([a, queued]);
    await loader.continueLoad([]);
    expect(requested).toEqual([a, b]);
  });

  test('requires explicit retry for failures and retries only the selected URI after another operation', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const requested: string[] = [];
    const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: a }, B: { $ref: b } }), entryUri, {
      pageUri,
      fetchImpl: async (input) => {
        requested.push(String(input));
        return new Response('{}', {
          status: requested.length === 1 ? 503 : 200,
          headers: { 'content-type': 'application/schema+json' },
        });
      },
    });
    await loader.continueLoad([grant(loader, a)]);
    await loader.continueLoad([grant(loader, a)]);
    expect(requested).toEqual([a]);
    await loader.continueLoad([grant(loader, b)], AbortSignal.abort());
    await loader.retry(sha256Hex(a));
    expect(requested).toEqual([a, a]);
    expect(loader.currentSnapshot().nodes.has(a)).toBe(true);
    expect(loader.currentSnapshot().nodes.has(b)).toBe(false);
  });

  test.each(['documents', 'bytes', 'parsed-nodes'] as const)(
    'preserves the cumulative %s budget across continuation',
    async (kind) => {
      const a = 'https://schemas.example.test/a.json';
      const b = 'https://schemas.example.test/b.json';
      const entry = entryDocument({ A: { $ref: a } });
      const entryNodes = parseExternalResourceDocument(
        {
          text: JSON.stringify(entry),
          mediaType: { format: 'json', essence: 'application/json', legacy: false },
        },
        DEFAULT_RESOURCE_LOAD_LIMITS,
      ).nodes;
      const aText = JSON.stringify({ $ref: b });
      const bText = '{"type":"string"}';
      const limits =
        kind === 'documents'
          ? { maxDocuments: 1 }
          : kind === 'bytes'
            ? { maxTotalBytes: new TextEncoder().encode(aText + bText).byteLength - 1 }
            : { maxTotalParsedNodes: entryNodes + 3 };
      const requested: string[] = [];
      const loader = new ExternalResourceLoader(entry, entryUri, {
        pageUri,
        limits,
        fetchImpl: async (input) => {
          requested.push(String(input));
          return new Response(String(input) === a ? aText : bText, {
            headers: { 'content-type': 'application/schema+json' },
          });
        },
      });
      const first = await loader.continueLoad([grant(loader, a)]);
      expect(first.nodes.has(a)).toBe(true);
      const second = await loader.continueLoad([grant(loader, b)]);
      expect(second.nodes.size).toBe(1);
      expect(second.complete).toBe(false);
      expect(second.generation).toBe(first.generation);
      const code =
        kind === 'documents' ? 'GRAPH_RESOURCE_LIMIT' : kind === 'bytes' ? 'RESOURCE_TOO_LARGE' : 'GRAPH_NODE_LIMIT';
      expect(second.diagnostics).toEqual(expect.arrayContaining([expect.objectContaining({ code })]));
      expect(requested).toEqual(kind === 'documents' ? [a] : [a, b]);
      const exhausted = [...requested];
      await loader.continueLoad([grant(loader, a), grant(loader, b)]);
      expect(requested).toEqual(exhausted);
    },
  );

  test('retains a cancelled request in the document budget', async () => {
    const a = 'https://schemas.example.test/a.json';
    const b = 'https://schemas.example.test/b.json';
    const fetchImpl = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), {
            once: true,
          });
        }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ A: { $ref: a }, B: { $ref: b } }), entryUri, {
      pageUri,
      fetchImpl,
      limits: { maxDocuments: 1 },
    });
    const first = loader.continueLoad([grant(loader, a)]);
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledOnce());
    loader.cancel();
    await first;
    const second = await loader.continueLoad([grant(loader, b)]);
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(second.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'GRAPH_RESOURCE_LIMIT' })]),
    );
  });

  test('does not share retained data or grants with another entry document', async () => {
    const resource = 'https://schemas.example.test/shared.json';
    const fetchImpl = vi.fn(
      async () => new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } }),
    );
    const first = new ExternalResourceLoader(entryDocument({ Value: { $ref: resource } }), entryUri, {
      pageUri,
      fetchImpl,
    });
    const firstSnapshot = await first.continueLoad([grant(first, resource)]);
    first.dispose();
    const second = new ExternalResourceLoader(entryDocument({ Value: { $ref: resource } }), `${entryUri}/other`, {
      pageUri,
      fetchImpl,
    });
    await second.continueLoad([grant(first, resource)]);
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(second.currentSnapshot().nodes.has(resource)).toBe(false);
    const secondSnapshot = await second.continueLoad([grant(second, resource)]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(secondSnapshot.nodes.get(resource)).not.toBe(firstSnapshot.nodes.get(resource));
  });

  test('caps concurrent GET requests at the configured scheduler limit', async () => {
    const uris = Array.from({ length: 6 }, (_, index) => `https://schemas.example.test/${index}.json`);
    const releases: Array<() => void> = [];
    let active = 0;
    let maxActive = 0;
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          active += 1;
          maxActive = Math.max(maxActive, active);
          releases.push(() => {
            active -= 1;
            resolve(new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } }));
          });
        }),
    );
    const loader = new ExternalResourceLoader(
      entryDocument(Object.fromEntries(uris.map((uri, index) => [`Schema${index}`, { $ref: uri }]))),
      entryUri,
      { pageUri, fetchImpl, limits: { maxConcurrency: 4 } },
    );

    const loading = loader.load(uris.map((uri) => grant(loader, uri)));
    await vi.waitFor(() => expect(releases).toHaveLength(4));
    releases.splice(0).forEach((release) => release());
    await vi.waitFor(() => expect(releases).toHaveLength(2));
    releases.splice(0).forEach((release) => release());
    const snapshot = await loading;

    expect(maxActive).toBe(4);
    expect(snapshot.complete).toBe(true);
  });

  test('cancels an in-flight generation without surfacing cancellation as a failure', async () => {
    const resourceUri = 'https://schemas.example.test/slow.json';
    const fetchImpl = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), {
            once: true,
          });
        }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ Slow: { $ref: resourceUri } }), entryUri, {
      pageUri,
      fetchImpl,
    });

    const loading = loader.load([grant(loader, resourceUri)]);
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledOnce());
    loader.cancel();
    const snapshot = await loading;

    expect(snapshot.nodes.size).toBe(1);
    expect(snapshot.diagnostics.some((diagnostic) => diagnostic.code === 'RESOURCE_ABORTED')).toBe(false);
  });

  test('allows one explicit retry, keeps its byte/request budget, and advances generation', async () => {
    const resourceUri = 'https://schemas.example.test/retry.json';
    const fetchImpl = vi.fn(
      async () => new Response('{}', { status: 503, headers: { 'content-type': 'application/schema+json' } }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ Retry: { $ref: resourceUri } }), entryUri, {
      pageUri,
      fetchImpl,
    });

    const first = await loader.load([grant(loader, resourceUri)]);
    const second = await loader.retry(sha256Hex(resourceUri));
    const exhausted = loader.currentDiscovery().candidates.find((candidate) => candidate.retrievalUri === resourceUri);
    const third = await loader.retry(sha256Hex(resourceUri));

    expect(second.generation).toBeGreaterThan(first.generation);
    expect(third.generation).toBe(second.generation);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(exhausted?.retryable).toBe(false);
  });

  test('does not reuse response bodies across grant generations', async () => {
    const resourceUri = 'https://schemas.example.test/generation.json';
    const fetchImpl = vi.fn(
      async () => new Response('{"type":"string"}', { headers: { 'content-type': 'application/schema+json' } }),
    );
    const loader = new ExternalResourceLoader(entryDocument({ Value: { $ref: resourceUri } }), entryUri, {
      pageUri,
      fetchImpl,
    });

    const first = await loader.load([grant(loader, resourceUri)]);
    const second = await loader.load([grant(loader, resourceUri)]);

    expect(second.generation).toBeGreaterThan(first.generation);
    expect(second.nodes.get(resourceUri)?.authorizationScope).toBe('generation');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  test('preserves entry document object key order while keeping documentScope and contentDigest stable (#1105)', () => {
    const first = entryDocument(
      {
        ZModel: { type: 'object', properties: { zProp: { type: 'string' }, aProp: { type: 'string' } } },
        AModel: { type: 'string' },
      },
      {
        paths: {
          '/z': { get: { responses: { default: { description: 'fallback' }, '2XX': { description: 'ok' } } } },
          '/a': { get: { responses: { '200': { description: 'ok' } } } },
        },
      },
    );
    const permuted = entryDocument(
      {
        AModel: { type: 'string' },
        ZModel: { type: 'object', properties: { aProp: { type: 'string' }, zProp: { type: 'string' } } },
      },
      {
        paths: {
          '/a': { get: { responses: { '200': { description: 'ok' } } } },
          '/z': { get: { responses: { '2XX': { description: 'ok' }, default: { description: 'fallback' } } } },
        },
      },
    );

    const firstLoader = new ExternalResourceLoader(first, entryUri, { pageUri });
    const permutedLoader = new ExternalResourceLoader(permuted, entryUri, { pageUri });
    const firstNode = firstLoader.currentSnapshot().nodes.get(entryUri)!;
    const permutedNode = permutedLoader.currentSnapshot().nodes.get(entryUri)!;
    const entryDoc = firstNode.document as {
      paths: Record<string, { get: { responses: Record<string, unknown> } }>;
      components: { schemas: { ZModel: { properties: Record<string, unknown> }; AModel: unknown } };
    };

    expect(Object.keys(entryDoc.paths)).toEqual(['/z', '/a']);
    expect(Object.keys(entryDoc.paths['/z'].get.responses)).toEqual(['default', '2XX']);
    expect(Object.keys(entryDoc.components.schemas)).toEqual(['ZModel', 'AModel']);
    expect(Object.keys(entryDoc.components.schemas.ZModel.properties)).toEqual(['zProp', 'aProp']);
    expect(firstLoader.documentScope).toBe(permutedLoader.documentScope);
    expect(firstNode.contentDigest).toBe(permutedNode.contentDigest);
  });
});
