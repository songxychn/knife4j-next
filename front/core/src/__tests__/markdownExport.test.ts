import { buildExportDocument, type ExportDocumentSource, type ExportTagSource } from '../exportDocument';
import {
  generateApiMarkdown,
  renderExportDocumentMarkdown,
  renderExportOperationMarkdown,
  type ApiMarkdownLabels,
  type GenerateApiMarkdownOptions,
} from '../markdownExport';

const baseOptions: GenerateApiMarkdownOptions = {
  method: 'post',
  path: '/users',
  docContext: {},
  operation: {
    summary: 'Create user',
    deprecated: true,
    parameters: [
      {
        name: 'traceId',
        in: 'header',
        required: true,
        schema: { type: 'string' },
      },
    ],
    requestBody: {
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['name'],
            properties: {
              name: { type: 'string' },
              age: { type: 'integer' },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: 'ok',
        content: {
          'application/json': {
            schema: { type: 'object' },
          },
        },
      },
    },
  },
};

const japaneseLabels: ApiMarkdownLabels = {
  deprecated: 'この API は非推奨です。',
  requestParameters: 'リクエストパラメータ',
  noRequestParameters: 'リクエストパラメータはありません。',
  requestBody: 'リクエストボディ',
  requestExample: 'リクエスト例',
  noRequestBody: 'リクエストボディはありません。',
  requestBodyNotExpandable: 'リクエストボディのスキーマを展開できません。',
  responseStructure: 'レスポンス構造',
  responseExample: 'レスポンス例',
  noResponse: 'レスポンスは定義されていません。',
  name: '名前',
  location: '位置',
  type: '型',
  required: '必須',
  description: '説明',
  field: 'フィールド',
  yes: 'はい',
  no: 'いいえ',
  status: 'ステータス',
  schema: 'スキーマ',
};

describe('generateApiMarkdown labels', () => {
  test('keeps the existing English output by default', () => {
    const markdown = generateApiMarkdown(baseOptions);

    expect(markdown.split('\n')[0]).toBe('# Create user');
    expect(markdown).toContain('> ⚠️ This API is deprecated.');
    expect(markdown).toContain('## Request Parameters');
    expect(markdown).toContain('| Name | In | Type | Required | Description |');
    expect(markdown).toContain('| `traceId` | header | string | Yes |  |');
    expect(markdown).toContain('## Request Body');
    expect(markdown).toContain('| Field | Type | Required | Description |');
    expect(markdown).toContain('| `age` | integer | No |  |');
    expect(markdown).toContain('## Response Structure');
    expect(markdown).toContain('| Status | Description | Schema |');
  });

  test('uses caller-provided Japanese labels, including empty states', () => {
    const markdown = generateApiMarkdown({ ...baseOptions, labels: japaneseLabels });
    const emptyMarkdown = generateApiMarkdown({
      method: 'get',
      path: '/empty',
      docContext: {},
      operation: {},
      labels: japaneseLabels,
    });
    const primitiveBodyMarkdown = generateApiMarkdown({
      method: 'post',
      path: '/primitive',
      docContext: {},
      operation: {
        requestBody: {
          content: {
            'application/json': {
              schema: { type: 'string' },
            },
          },
        },
      },
      labels: japaneseLabels,
    });

    expect(markdown).toContain('> ⚠️ この API は非推奨です。');
    expect(markdown).toContain('## リクエストパラメータ');
    expect(markdown).toContain('| 名前 | 位置 | 型 | 必須 | 説明 |');
    expect(markdown).toContain('| `traceId` | header | string | はい |  |');
    expect(markdown).toContain('| フィールド | 型 | 必須 | 説明 |');
    expect(markdown).toContain('| `age` | integer | いいえ |  |');
    expect(markdown).toContain('## レスポンス構造');
    expect(markdown).toContain('| ステータス | 説明 | スキーマ |');
    expect(emptyMarkdown).toContain('_リクエストパラメータはありません。_');
    expect(emptyMarkdown).toContain('_リクエストボディはありません。_');
    expect(emptyMarkdown).toContain('_レスポンスは定義されていません。_');
    expect(primitiveBodyMarkdown).toContain('_リクエストボディのスキーマを展開できません。_');
  });
});

describe('shared export model Markdown rendering', () => {
  const doc: ExportDocumentSource = {
    info: {
      title: 'Unified API',
      version: '1.2.3',
      description: 'One semantic document.',
    },
    components: {
      schemas: {
        Profile: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', description: 'Contact email' },
          },
        },
        CreateUser: {
          type: 'object',
          required: ['profile'],
          properties: {
            profile: { $ref: '#/components/schemas/Profile' },
          },
        },
        UserEnvelope: {
          type: 'object',
          required: ['data'],
          properties: {
            data: { $ref: '#/components/schemas/CreateUser' },
          },
        },
      },
    },
  };
  const tags: ExportTagSource[] = [
    {
      tag: 'Users',
      description: 'User operations.',
      operations: [
        {
          method: 'post',
          path: '/users',
          operation: {
            summary: 'Create user',
            description: 'Creates one user.',
            parameters: [
              {
                name: 'traceId',
                in: 'header',
                required: true,
                schema: { type: 'string' },
              },
            ],
            requestBody: {
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CreateUser' },
                  example: {
                    profile: { email: 'MARKDOWN_REQUEST_EXAMPLE_643' },
                  },
                },
              },
            },
            responses: {
              201: {
                description: 'Created',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/UserEnvelope' },
                    examples: {
                      created: {
                        value: {
                          data: { profile: { email: 'MARKDOWN_RESPONSE_EXAMPLE_643' } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      ],
    },
  ];

  test('renders the complete document with the agreed heading hierarchy and version', () => {
    const markdown = renderExportDocumentMarkdown(buildExportDocument(doc, tags));
    const lines = markdown.split('\n');

    expect(lines).toContain('# Unified API');
    expect(lines).toContain('**Version:** 1.2.3');
    expect(lines).toContain('# 1 Users');
    expect(lines).toContain('## 1.1 Create user');
    expect(lines).toContain('### Request Parameters');
    expect(lines).toContain('### Request Body');
    expect(lines).toContain('### Response Structure');
    expect(lines).toContain('#### Status `201`');
    expect(lines).toContain('#### Request Example');
    expect(lines).toContain('#### Response Example `201`');
    expect(markdown).toContain('| `profile.email` | string | Yes | Contact email |');
    expect(markdown).toContain('| `data.profile.email` | string | Yes | Contact email |');
    expect(markdown).toContain('MARKDOWN_REQUEST_EXAMPLE_643');
    expect(markdown).toContain('MARKDOWN_RESPONSE_EXAMPLE_643');
  });

  test('generates multi-level heading numbers across tags, operations and empty tags while keeping single-operation output unnumbered', () => {
    const model = buildExportDocument({ info: { title: 'Demo API', version: '1.0.0' } }, [
      {
        tag: 'Users',
        operations: [
          { method: 'get', path: '/users', operation: { summary: 'List users', responses: {} } },
          { method: 'post', path: '/users', operation: { summary: '   ', responses: {} } },
        ],
      },
      {
        tag: 'Empty',
        operations: [],
      },
      {
        tag: 'Orders',
        operations: [{ method: 'get', path: '/orders', operation: { summary: 'List orders', responses: {} } }],
      },
    ]);

    const markdown = renderExportDocumentMarkdown(model);
    const headings = markdown.split('\n').filter((line) => line.startsWith('#'));

    expect(headings).toEqual([
      '# Demo API',
      '# 1 Users',
      '## 1.1 List users',
      '### Request Parameters',
      '### Request Body',
      '### Response Structure',
      '## 1.2 POST /users',
      '### Request Parameters',
      '### Request Body',
      '### Response Structure',
      '# 2 Empty',
      '# 3 Orders',
      '## 3.1 List orders',
      '### Request Parameters',
      '### Request Body',
      '### Response Structure',
    ]);

    const singleOperation = renderExportOperationMarkdown(model.tags[2].operations[0]);
    expect(singleOperation.split('\n')[0]).toBe('# List orders');
  });

  test('omits heading number prefixes cleanly when numberPath is empty', () => {
    const model = buildExportDocument({ info: { title: 'Unnumbered API', version: '1.0.0' } }, [
      {
        tag: 'Users',
        operations: [{ method: 'get', path: '/users', operation: { summary: 'List users', responses: {} } }],
      },
    ]);
    const unnumbered = {
      ...model,
      tags: model.tags.map((tag) => ({
        ...tag,
        numberPath: [],
        operations: tag.operations.map((operation) => ({
          ...operation,
          numberPath: [],
        })),
      })),
    };

    const lines = renderExportDocumentMarkdown(unnumbered).split('\n');
    expect(lines).toContain('# Unnumbered API');
    expect(lines).toContain('# Users');
    expect(lines).toContain('## List users');
  });

  test('renders additive OAS 3.2 notes without changing 3.0/3.1 operations that omit them', () => {
    const base = buildExportDocument(doc, tags);
    const baseMarkdown = renderExportDocumentMarkdown(base);
    expect(baseMarkdown).not.toContain('itemSchema');
    expect(baseMarkdown).not.toContain('**Encoding:**');
    expect(baseMarkdown).not.toContain('**Security:**');
    const annotated = structuredClone(base);
    annotated.securitySchemes = [
      {
        name: 'https://auth.example.test/schemes/bearer.json',
        type: 'http',
        scheme: 'bearer',
      },
    ];
    annotated.tags[0].operations[0].method = 'QUERY';
    annotated.tags[0].operations[0].notes = [{ code: 'BROWSER_EXECUTION_UNSUPPORTED', detail: 'QUERY' }];
    annotated.tags[0].operations[0].security = [
      { schemes: [{ name: 'https://auth.example.test/schemes/bearer.json', scopes: [] }] },
    ];
    annotated.tags[0].operations[0].requestBody = {
      ...annotated.tags[0].operations[0].requestBody!,
      sequentialKind: 'json-seq',
      encodings: [{ kind: 'prefix', contentType: 'text/plain' }],
      itemSchema: {
        mediaType: 'application/json-seq',
        typeDisplay: 'integer',
        kind: 'primitive',
        shallowFields: [],
        fields: [],
        role: 'itemSchema',
      },
    };
    annotated.tags[0].operations[0].responses[0].schema = {
      ...annotated.tags[0].operations[0].responses[0].schema!,
      xml: { nodeType: 'cdata' },
      discriminator: {
        propertyName: 'kind',
        mapping: { known: 'Known' },
        defaultMapping: 'Other',
      },
    };
    const markdown = renderExportDocumentMarkdown(annotated);
    expect(markdown).toContain('**QUERY**');
    expect(markdown).toContain('https://auth.example.test/schemes/bearer.json');
    expect(markdown).toContain('BROWSER_EXECUTION_UNSUPPORTED: QUERY');
    expect(markdown).toContain('**Sequential media:** json-seq');
    expect(markdown).toContain('itemSchema');
    expect(markdown).not.toMatch(/\*\*itemSchema:\*\* json-seq/);
    expect(markdown).toContain('prefix contentType=text/plain');
    expect(markdown).toContain('nodeType=cdata');
    expect(markdown).toContain('defaultMapping=`Other`');
  });

  test('renders encoding-only and note-only parameters that have no expandable fields', () => {
    const annotated = structuredClone(buildExportDocument(doc, tags));
    annotated.tags[0].operations[0].parameters.push(
      {
        name: 'filter',
        location: 'querystring',
        required: false,
        typeDisplay: '-',
        compactTypeDisplay: '-',
        description: '',
        encodings: [{ kind: 'prefix', contentType: 'text/plain' }],
      },
      {
        name: 'trace',
        location: 'query',
        required: false,
        typeDisplay: '-',
        compactTypeDisplay: '-',
        description: '',
        notes: [{ code: 'PARAMETER_NOTE_ONLY' }],
      },
    );
    const markdown = renderExportDocumentMarkdown(annotated);
    expect(markdown).toContain('`filter`');
    expect(markdown).toContain('prefix contentType=text/plain');
    expect(markdown).toContain('PARAMETER_NOTE_ONLY');
  });

  test('renders example-only and empty values with localized labels and a safe Markdown fence', () => {
    const markdown = renderExportDocumentMarkdown(
      buildExportDocument({ info: { title: 'Examples', version: '1' } }, [
        {
          tag: 'Examples',
          operations: [
            {
              method: 'post',
              path: '/examples',
              operation: {
                requestBody: {
                  content: {
                    'text/plain': { example: '' },
                  },
                },
                responses: {
                  202: {
                    description: 'accepted',
                    content: {
                      'text/plain': { example: 'MARKDOWN_FENCE_EXAMPLE_643\n```' },
                    },
                  },
                },
              },
            },
          ],
        },
      ]),
      { labels: japaneseLabels },
    );

    expect(markdown).toContain('#### リクエスト例');
    expect(markdown).toContain('#### レスポンス例 `202`');
    expect(markdown).not.toContain('_リクエストボディはありません。_');
    expect(markdown).toContain('````\nMARKDOWN_FENCE_EXAMPLE_643\n```\n````');
  });

  test('keeps the single-operation compatibility wrapper at H1 while allowing an explicit shift', () => {
    const h1 = generateApiMarkdown(baseOptions);
    const h2 = generateApiMarkdown({ ...baseOptions, headingLevel: 2 });

    expect(h1.split('\n')[0]).toBe('# Create user');
    expect(h1).toContain('## Request Parameters');
    expect(h2.split('\n')[0]).toBe('## Create user');
    expect(h2).toContain('### Request Parameters');
  });

  test('preserves the complete legacy single-operation output while the full document gains detail', () => {
    const markdown = generateApiMarkdown({
      method: 'post',
      path: '/binary',
      docContext: {
        components: {
          schemas: {
            Node: {
              type: 'object',
              properties: {
                value: { type: 'string' },
                child: { $ref: '#/components/schemas/Node' },
              },
            },
          },
        },
      },
      operation: {
        parameters: [
          {
            name: 'offset',
            in: 'query',
            schema: { type: 'integer', format: 'int64' },
          },
          {
            name: 'chunks',
            in: 'query',
            schema: {
              type: 'array',
              items: { type: 'string', format: 'byte' },
            },
          },
          {
            name: 'legacyByte',
            in: 'query',
            type: 'string',
            format: 'byte',
          },
        ],
        requestBody: {
          description: 'Upload payload description',
          content: {
            'application/json': {
              example: { ignored: 'LEGACY_REQUEST_EXAMPLE_643' },
              schema: {
                type: 'object',
                required: ['payload'],
                properties: {
                  payload: { type: 'string', format: 'byte', description: 'binary | data\nline' },
                  nested: {
                    type: 'object',
                    properties: { id: { type: 'integer' } },
                  },
                  child: { $ref: '#/components/schemas/Node' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'ok',
            content: {
              'application/json': {
                example: { ignored: 'LEGACY_RESPONSE_EXAMPLE_643' },
                schema: { type: 'array', items: { type: 'string', format: 'byte' } },
              },
            },
          },
          400: {
            description: 'bad request',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { code: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    });

    expect(markdown).toBe(
      [
        '# /binary',
        '',
        '**POST** `/binary`',
        '',
        '## Request Parameters',
        '',
        '| Name | In | Type | Required | Description |',
        '| --- | --- | --- | --- | --- |',
        '| `offset` | query | integer/int64 | No |  |',
        '| `chunks` | query | byte[] | No |  |',
        '| `legacyByte` | query | string/byte | No |  |',
        '',
        '## Request Body',
        '',
        '| Field | Type | Required | Description |',
        '| --- | --- | --- | --- |',
        '| `payload` | byte | Yes | binary \\| data line |',
        '| `nested` | object | No |  |',
        '| `child` | Node | No |  |',
        '',
        '## Response Structure',
        '',
        '| Status | Description | Schema |',
        '| --- | --- | --- |',
        '| 200 | ok | byte[] |',
        '| 400 | bad request | object |',
        '',
      ].join('\n'),
    );
  });

  test('preserves legacy media selection, fallback order and one-hop root ref behavior', () => {
    const selectionMarkdown = generateApiMarkdown({
      method: 'post',
      path: '/selection',
      docContext: {},
      operation: {
        summary: '   ',
        requestBody: {
          content: {
            'text/plain': {},
            'application/xml': { schema: { type: 'integer' } },
          },
        },
        responses: {
          200: {
            description: 'first entry has no schema',
            content: {
              'text/plain': {},
              'application/xml': { schema: { type: 'integer' } },
            },
          },
          201: {
            description: 'OAS2 fallback wins',
            schema: { type: 'string' },
            content: { 'application/xml': { schema: { type: 'integer' } } },
          },
        },
      },
    });
    const multiHopRefMarkdown = generateApiMarkdown({
      method: 'post',
      path: '/refs',
      docContext: {
        components: {
          schemas: {
            A: { $ref: '#/components/schemas/B' },
            B: { type: 'object', properties: { id: { type: 'string' } } },
          },
        },
      },
      operation: {
        requestBody: {
          content: { 'application/json': { schema: { $ref: '#/components/schemas/A' } } },
        },
      },
    });

    expect(selectionMarkdown.split('\n')[0]).toBe('#    ');
    expect(selectionMarkdown).toContain('_No request body._');
    expect(selectionMarkdown).toContain('| 200 | first entry has no schema |  |');
    expect(selectionMarkdown).toContain('| 201 | OAS2 fallback wins | string |');
    expect(multiHopRefMarkdown).toContain('_Request body schema cannot be expanded._');
    expect(multiHopRefMarkdown).not.toContain('| `id` |');
  });
});
