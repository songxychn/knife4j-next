import { buildOperationDebugModel } from '../../debug/operationDebugModel';

describe('buildOperationDebugModel — OAS3', () => {
  const oas3Doc = {
    openapi: '3.0.1',
    info: { title: 'Test', version: '1.0' },
    paths: {
      '/users/{id}': {
        get: {
          operationId: 'getUser',
          summary: 'Get user by ID',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'integer', format: 'int64' } },
            {
              name: 'detail',
              in: 'query',
              required: false,
              style: 'form',
              explode: false,
              schema: { type: 'boolean' },
            },
            { name: 'X-Request-Id', in: 'header', required: false, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: { '200': { description: 'OK' } },
        },
        post: {
          operationId: 'createUser',
          summary: 'Create user',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    age: { type: 'integer' },
                  },
                  required: ['name'],
                },
              },
            },
          },
          responses: { '200': { description: 'OK' } },
        },
      },
    },
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: { id: { type: 'integer' }, name: { type: 'string' } },
        },
      },
    },
  };

  test('parses OAS3 GET with path + query + header params', () => {
    const model = buildOperationDebugModel({
      doc: oas3Doc as any,
      path: '/users/{id}',
      method: 'get',
    });

    expect(model.pathParams).toHaveLength(1);
    expect(model.pathParams[0].name).toBe('id');
    expect(model.pathParams[0].required).toBe(true);
    expect(model.pathParams[0].type).toBe('integer');

    expect(model.queryParams).toHaveLength(1);
    expect(model.queryParams[0].name).toBe('detail');
    expect(model.queryParams[0].type).toBe('boolean');
    expect(model.queryParams[0].required).toBe(false);
    expect(model.queryParams[0].style).toBe('form');
    expect(model.queryParams[0].explode).toBe(false);

    expect(model.headerParams).toHaveLength(1);
    expect(model.headerParams[0].name).toBe('X-Request-Id');

    expect(model.bodyContents).toHaveLength(0);
    expect(model.bodyRequired).toBe(false);
  });

  test('reads an array item enum from the standard OAS3 schema.items.enum location', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/statuses': {
          get: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: {
                  type: 'array',
                  items: { type: 'string', enum: ['OPEN', 'CLOSED'] },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/statuses',
      method: 'get',
    });

    expect(model.queryParams[0]).toEqual(
      expect.objectContaining({
        name: 'status',
        type: 'array',
        enum: ['OPEN', 'CLOSED'],
      }),
    );
  });

  test('resolves a referenced OAS3 array item enum', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      components: {
        schemas: {
          Status: { type: 'string', enum: ['OPEN', 'CLOSED'] },
        },
      },
      paths: {
        '/statuses': {
          get: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Status' },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/statuses',
      method: 'get',
    });

    expect(model.queryParams[0].enum).toEqual(['OPEN', 'CLOSED']);
  });

  test('intersects a referenced enum with OAS 3.1 sibling enum constraints', () => {
    const doc = {
      openapi: '3.1.1',
      info: { title: 'T', version: '1' },
      components: {
        schemas: {
          Status: { type: 'string', enum: ['OPEN', 'CLOSED', 'REMOVED'] },
        },
      },
      paths: {
        '/statuses': {
          get: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Status',
                    enum: ['OPEN', 'CLOSED'],
                  },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/statuses',
      method: 'get',
    });

    expect(model.queryParams[0].enum).toEqual(['OPEN', 'CLOSED']);
  });

  test('ignores Reference Object siblings in OAS 3.0', () => {
    const doc = {
      openapi: '3.0.4',
      info: { title: 'T', version: '1' },
      components: {
        schemas: {
          Status: { type: 'string', enum: ['OPEN', 'CLOSED'] },
        },
      },
      paths: {
        '/statuses': {
          get: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Status',
                    enum: ['REMOVED'],
                  },
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/statuses',
      method: 'get',
    });

    expect(model.queryParams[0].enum).toEqual(['OPEN', 'CLOSED']);
  });

  test('does not reinterpret an array-level scalar enum as item choices', () => {
    const doc = {
      openapi: '3.2.0',
      info: { title: 'T', version: '1' },
      paths: {
        '/statuses': {
          get: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: {
                  type: 'array',
                  enum: ['OPEN', 'CLOSED'],
                },
              },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/statuses',
      method: 'get',
    });

    expect(model.queryParams[0].enum).toBeUndefined();
  });

  test('parses OAS3 POST with requestBody', () => {
    const model = buildOperationDebugModel({
      doc: oas3Doc as any,
      path: '/users/{id}',
      method: 'post',
    });

    expect(model.pathParams).toHaveLength(1);
    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].mediaType).toBe('application/json');
    expect(model.bodyContents[0].category).toBe('json');
    expect(model.bodyRequired).toBe(true);

    expect(model.bodyContents[0].exampleValue).toBeDefined();
    const parsed = JSON.parse(model.bodyContents[0].exampleValue!);
    expect(parsed).toHaveProperty('name');
    expect(parsed).toHaveProperty('age');
  });

  test('uses an OAS3 media type examples.value object before the schema example', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/pictures': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      pictureUrl: { type: 'string' },
                      title: { type: 'string' },
                    },
                  },
                  examples: {
                    emptyPictureUrl: {
                      value: { pictureUrl: '', title: 'cover' },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/pictures',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    const exampleValue = model.bodyContents[0].exampleValue;
    expect(exampleValue).toBeDefined();
    const parsed = JSON.parse(exampleValue!);
    expect(parsed.pictureUrl).toBe('');
    expect(parsed.title).toBe('cover');
    expect(exampleValue).not.toContain('"pictureUrl":"string"');
  });

  test('serializes OAS3 JSON string examples by their declared value type', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/names': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: { type: 'string' },
                  example: '{"kind":"literal"}',
                },
                'application/problem+json': {
                  schema: { type: 'string' },
                  example: 'null',
                },
                'text/plain': {
                  schema: { type: 'string' },
                  example: 'abc',
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/names',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(3);
    const jsonBody = model.bodyContents.find((body) => body.mediaType === 'application/json');
    const problemJsonBody = model.bodyContents.find((body) => body.mediaType === 'application/problem+json');
    const textBody = model.bodyContents.find((body) => body.mediaType === 'text/plain');
    expect(JSON.parse(jsonBody!.exampleValue!)).toBe('{"kind":"literal"}');
    expect(JSON.parse(problemJsonBody!.exampleValue!)).toBe('null');
    expect(textBody?.exampleValue).toBe('abc');
  });

  test('parses OAS3 with $ref requestBody', () => {
    const docWithRef = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/pets': {
          post: {
            requestBody: {
              $ref: '#/components/requestBodies/PetBody',
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: {
        requestBodies: {
          PetBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
        },
        schemas: {
          User: {
            type: 'object',
            properties: { id: { type: 'integer' }, name: { type: 'string' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: docWithRef as any,
      path: '/pets',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].schema).toBeDefined();
    expect(model.bodyContents[0].schema!.type).toBe('object');
    expect(model.bodyRequired).toBe(true);
  });

  test('parses OAS3 multipart with file fields', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/upload': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      file: { type: 'string', format: 'binary' },
                      description: { type: 'string' },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/upload',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].category).toBe('multipart');
    expect(model.bodyContents[0].fileFields).toContain('file');
    expect(model.bodyContents[0].fileFields).not.toContain('description');
    // Single-binary (not array) must NOT appear in fileFieldsMultiple (issue #251).
    // Without this, the React UI renders <Upload multiple /> for single-file endpoints
    // and happily sends multiple parts that the server silently drops.
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).not.toContain('file');
  });

  test('normalizes OAS3 JSON body with binary field to multipart upload model', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/files': {
          post: {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      file: { type: 'string', format: 'binary', description: 'Upload file' },
                    },
                    required: ['file'],
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/files',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].mediaType).toBe('multipart/form-data');
    expect(model.bodyContents[0].category).toBe('multipart');
    expect(model.bodyContents[0].fileFields).toContain('file');
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).not.toContain('file');
    expect(model.bodyRequired).toBe(true);
  });

  test('keeps OAS3 JSON body with base64 field as JSON, not file upload', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/json-file-content': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      content: { type: 'string', format: 'base64' },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/json-file-content',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].mediaType).toBe('application/json');
    expect(model.bodyContents[0].category).toBe('json');
    expect(model.bodyContents[0].fileFields).toBeUndefined();
  });

  // WebFlux + springdoc: Flux<FilePart> generates {type:array, items:{type:string,format:binary}}
  // This test verifies extractFileFields() correctly identifies array-of-binary as a file field
  // (upstream xiaoymin/knife4j#733)
  test('parses OAS3 multipart with Flux<FilePart> — array-of-binary schema', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/upload/flux': {
          post: {
            requestBody: {
              required: true,
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      // Flux<FilePart> → springdoc generates array of binary
                      files: { type: 'array', items: { type: 'string', format: 'binary' } },
                      // FilePart (single) → string/binary
                      avatar: { type: 'string', format: 'binary' },
                      // plain text field — must NOT be treated as file
                      description: { type: 'string' },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/upload/flux',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].category).toBe('multipart');
    // array-of-binary (Flux<FilePart>) must be in fileFields
    expect(model.bodyContents[0].fileFields).toContain('files');
    // single binary (FilePart) must be in fileFields
    expect(model.bodyContents[0].fileFields).toContain('avatar');
    // plain string must NOT be in fileFields
    expect(model.bodyContents[0].fileFields).not.toContain('description');

    // issue #251: the array / non-array distinction must be preserved so the UI can
    // decide between <Upload multiple /> and <Upload /> (single). fileFields alone
    // cannot carry this (it is string[] consumed by existing callers).
    const multiple = model.bodyContents[0].fileFieldsMultiple ?? [];
    expect(multiple).toContain('files'); // Flux<FilePart> / MultipartFile[]
    expect(multiple).not.toContain('avatar'); // single FilePart / MultipartFile
    expect(multiple).not.toContain('description'); // not a file field at all
  });

  test('parses OAS3 multipart with array-of-base64 schema as file field', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/upload/b64': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      attachments: { type: 'array', items: { type: 'string', format: 'base64' } },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/upload/b64',
      method: 'post',
    });

    expect(model.bodyContents[0].fileFields).toContain('attachments');
    // base64 array should also be treated as a multi-file field (issue #251).
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).toContain('attachments');
  });

  // Regression guard for issue #251 live repro against knife4j-demo:
  //
  //   springdoc 2.x (OAS 3.1) emits `@ArraySchema(schema=@Schema(type="string",
  //   format="binary"))` as `{ items: { format: "binary", description: ... } }` —
  //   it DROPS `type:"string"` from items. Matching `items.type === 'string'`
  //   silently fails, the 'files' field falls out of both fileFields and
  //   fileFieldsMultiple, and the React UI renders a plain text input instead of
  //   a multi-file Upload widget.
  //
  //   This test uses the exact shape produced by `curl /v3/api-docs` against the
  //   knife4j-demo `POST /upload/files-with-meta` endpoint (UploadController).
  test('parses OAS3 multipart with items.type omitted (springdoc 2.x reality) — array-of-binary still detected', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/upload/files-with-meta': {
          post: {
            requestBody: {
              required: true,
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      // NOTE: no `type: 'string'` inside items — matches springdoc 2.x output.
                      files: {
                        type: 'array',
                        items: { format: 'binary', description: 'Files to upload' },
                        minItems: 1,
                      },
                      meta: { type: 'object', description: 'JSON meta' },
                    },
                    required: ['meta'],
                  },
                  encoding: { meta: { contentType: 'application/json' } },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/upload/files-with-meta',
      method: 'post',
    });

    expect(model.bodyContents[0].fileFields).toContain('files');
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).toContain('files');
    // meta is not a file field.
    expect(model.bodyContents[0].fileFields).not.toContain('meta');
  });

  // Negative case to make sure we don't over-trigger: a plain number[] array
  // must not be mistaken for a file just because the loosened items check no
  // longer requires type:"string".
  test('does not mistake non-binary array for file field', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/x': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      // Explicit non-string items — must stay out of fileFields.
                      ids: { type: 'array', items: { type: 'integer' } },
                      // No format — must stay out.
                      tags: { type: 'array', items: { type: 'string' } },
                    },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/x',
      method: 'post',
    });

    expect(model.bodyContents[0].fileFields ?? []).not.toContain('ids');
    expect(model.bodyContents[0].fileFields ?? []).not.toContain('tags');
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).not.toContain('ids');
    expect(model.bodyContents[0].fileFieldsMultiple ?? []).not.toContain('tags');
  });

  test('parses OAS3 with multiple content types in requestBody', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/data': {
          post: {
            requestBody: {
              content: {
                'application/json': { schema: { type: 'object', properties: { name: { type: 'string' } } } },
                'application/xml': { schema: { type: 'object', properties: { name: { type: 'string' } } } },
                'text/plain': { schema: { type: 'string' } },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/data',
      method: 'post',
    });

    expect(model.bodyContents).toHaveLength(3);
    expect(model.bodyContents[0].category).toBe('json');
    expect(model.bodyContents[1].category).toBe('raw');
    expect(model.bodyContents[2].category).toBe('raw');
  });

  test('returns empty model for non-existent path', () => {
    const model = buildOperationDebugModel({
      doc: oas3Doc as any,
      path: '/nonexistent',
      method: 'get',
    });

    expect(model.pathParams).toHaveLength(0);
    expect(model.bodyContents).toHaveLength(0);
  });

  test('returns empty model for non-existent method', () => {
    const model = buildOperationDebugModel({
      doc: oas3Doc as any,
      path: '/users/{id}',
      method: 'delete',
    });

    expect(model.pathParams).toHaveLength(0);
    expect(model.bodyContents).toHaveLength(0);
  });

  test('path-level parameters are merged with operation-level', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/items': {
          parameters: [{ name: 'X-Common', in: 'header', required: true, schema: { type: 'string' } }],
          get: {
            parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/items',
      method: 'get',
    });

    expect(model.headerParams).toHaveLength(1);
    expect(model.headerParams[0].name).toBe('X-Common');
    expect(model.queryParams).toHaveLength(1);
    expect(model.queryParams[0].name).toBe('page');
  });

  test('operation parameter overrides path-level with same name+in', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/items': {
          parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' }, description: 'path-level' }],
          get: {
            parameters: [{ name: 'page', in: 'query', schema: { type: 'string' }, description: 'op-level' }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/items',
      method: 'get',
    });

    expect(model.queryParams).toHaveLength(1);
    expect(model.queryParams[0].description).toBe('op-level');
  });

  // Regression test for upstream #964 / issue #287:
  // @ParameterObject flattens a Java POJO into individual query params.
  // springdoc may generate parameters with schema.$ref pointing to a component
  // schema that has no explicit `type` field (OAS3.1 permits omitting type).
  // In that case extractType must NOT blindly fall back to 'string' — it should
  // infer the type from enum values, properties, items, etc.
  test('@ParameterObject — field types preserved when schema.$ref resolves to typeless schema', () => {
    const doc = {
      openapi: '3.0.1',
      info: { title: 'T', version: '1' },
      paths: {
        '/api/query': {
          get: {
            parameters: [
              // inline schema with explicit type — must still work
              { name: 'keyword', in: 'query', schema: { type: 'string' } },
              // schema.$ref → resolves to integer type
              { name: 'page', in: 'query', schema: { $ref: '#/components/schemas/PageNum' } },
              // schema.$ref → resolves to schema with no type but integer enum values
              { name: 'status', in: 'query', schema: { $ref: '#/components/schemas/StatusCode' } },
              // schema.$ref → resolves to object (has properties)
              { name: 'filter', in: 'query', schema: { $ref: '#/components/schemas/FilterObj' } },
              // schema.$ref → resolves to array (has items)
              { name: 'tags', in: 'query', schema: { $ref: '#/components/schemas/TagList' } },
              // schema.$ref → boolean flag without explicit type
              { name: 'active', in: 'query', schema: { $ref: '#/components/schemas/BoolFlag' } },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: {
        schemas: {
          // explicit type field — normal case
          PageNum: { type: 'integer', format: 'int32' },
          // no type field but all enum values are integers
          StatusCode: { description: 'Status', enum: [1, 2, 3] },
          // no type field but has properties → should be 'object'
          FilterObj: { description: 'Filter', properties: { key: { type: 'string' } } },
          // no type field but has items → should be 'array'
          TagList: { description: 'Tags', items: { type: 'string' } },
          // no type field but all enum values are boolean
          BoolFlag: { description: 'Active flag', enum: [true, false] },
        },
      },
    };

    const model = buildOperationDebugModel({ doc: doc as any, path: '/api/query', method: 'get' });

    expect(model.queryParams).toHaveLength(6);

    const byName = Object.fromEntries(model.queryParams.map((p) => [p.name, p]));

    // inline schema — must work as before
    expect(byName['keyword'].type).toBe('string');
    // $ref resolves to schema with explicit type
    expect(byName['page'].type).toBe('integer');
    // $ref resolves to schema with integer enum values → must be 'integer', NOT 'string'
    expect(byName['status'].type).toBe('integer');
    // $ref resolves to schema with properties → must be 'object', NOT 'string'
    expect(byName['filter'].type).toBe('object');
    // $ref resolves to schema with items → must be 'array', NOT 'string'
    expect(byName['tags'].type).toBe('array');
    // $ref resolves to schema with boolean enum values → must be 'boolean', NOT 'string'
    expect(byName['active'].type).toBe('boolean');
  });

  test.each(['3.0.3', '3.1.0', '3.2.0'])(
    'OAS %s non-body parameters keep string + binary instead of inventing file type while multipart body keeps fileFields',
    (openapi) => {
      const doc = {
        openapi,
        info: { title: 'T', version: '1' },
        paths: {
          '/upload/{blobId}': {
            post: {
              parameters: [
                { name: 'blobId', in: 'path', required: true, schema: { type: 'string', format: 'binary' } },
                { name: 'file', in: 'query', schema: { type: 'string', format: 'binary' } },
                { name: 'x-raw', in: 'header', schema: { type: 'string', format: 'binary' } },
                { name: 'sid', in: 'cookie', schema: { type: 'string', format: 'binary' } },
              ],
              requestBody: {
                content: {
                  'multipart/form-data': {
                    schema: {
                      type: 'object',
                      properties: {
                        attachment: { type: 'string', format: 'binary' },
                      },
                    },
                  },
                },
              },
              responses: { '200': { description: 'OK' } },
            },
          },
        },
      };

      const model = buildOperationDebugModel({ doc: doc as any, path: '/upload/{blobId}', method: 'post' });

      expect(model.pathParams[0]).toMatchObject({ name: 'blobId', type: 'string', format: 'binary' });
      expect(model.queryParams[0]).toMatchObject({ name: 'file', type: 'string', format: 'binary' });
      expect(model.headerParams[0]).toMatchObject({ name: 'x-raw', type: 'string', format: 'binary' });
      expect(model.cookieParams[0]).toMatchObject({ name: 'sid', type: 'string', format: 'binary' });
      expect(model.bodyContents[0]?.fileFields).toEqual(['attachment']);
    },
  );

  test('normalizes nested allOf refs for structured form fields and multipart metadata', () => {
    const doc = {
      openapi: '3.0.3',
      info: { title: 'T', version: '1' },
      paths: {
        '/composed-form': {
          post: {
            requestBody: {
              required: true,
              content: {
                'multipart/form-data': {
                  schema: { $ref: '#/components/schemas/ComposedForm' },
                  encoding: {
                    metadata: { contentType: 'application/json' },
                  },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: {
        schemas: {
          BaseForm: {
            type: 'object',
            required: ['baseText'],
            properties: {
              baseText: { type: 'string' },
              readOnlyField: { type: 'string', readOnly: true },
            },
          },
          UploadFields: {
            type: 'object',
            required: ['avatar'],
            properties: {
              avatar: { type: 'string', format: 'binary' },
              attachments: { type: 'array', items: { type: 'string', format: 'binary' } },
              metadata: { type: 'object', properties: { enabled: { type: 'boolean' } } },
            },
          },
          ComposedForm: {
            allOf: [
              { $ref: '#/components/schemas/BaseForm' },
              {
                allOf: [
                  { $ref: '#/components/schemas/UploadFields' },
                  {
                    type: 'object',
                    required: ['inlineField'],
                    properties: { inlineField: { type: 'string' } },
                  },
                ],
              },
            ],
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc: doc as any, path: '/composed-form', method: 'post' });
    const bodyContent = model.bodyContents[0];
    const schema = bodyContent.schema as Record<string, any>;

    expect(schema.type).toBe('object');
    expect(Object.keys(schema.properties)).toEqual(
      expect.arrayContaining(['baseText', 'readOnlyField', 'avatar', 'attachments', 'metadata', 'inlineField']),
    );
    expect(schema.required).toEqual(expect.arrayContaining(['baseText', 'avatar', 'inlineField']));
    expect(bodyContent.fileFields).toEqual(expect.arrayContaining(['avatar', 'attachments']));
    expect(bodyContent.fileFieldsMultiple).toEqual(['attachments']);
    expect(bodyContent.jsonFields).toEqual(['metadata']);
  });

  test('detects an allOf binary field when normalizing JSON upload fallback', () => {
    const doc = {
      openapi: '3.0.3',
      info: { title: 'T', version: '1' },
      paths: {
        '/composed-upload': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ComposedUpload' },
                },
              },
            },
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: {
        schemas: {
          UploadBase: {
            type: 'object',
            properties: { file: { type: 'string', format: 'binary' } },
          },
          ComposedUpload: {
            allOf: [
              { $ref: '#/components/schemas/UploadBase' },
              { type: 'object', properties: { description: { type: 'string' } } },
            ],
          },
        },
      },
    };

    const bodyContent = buildOperationDebugModel({
      doc: doc as any,
      path: '/composed-upload',
      method: 'post',
    }).bodyContents[0];

    expect(bodyContent.mediaType).toBe('multipart/form-data');
    expect(bodyContent.category).toBe('multipart');
    expect(bodyContent.fileFields).toEqual(['file']);
    expect(bodyContent.schema?.properties).toHaveProperty('description');
  });
});

describe('buildOperationDebugModel — OAS 3.1 parameter contract', () => {
  function modelFor(parameters: any[], openapi = '3.1.1') {
    return buildOperationDebugModel({
      doc: {
        openapi,
        info: { title: 'Parameters', version: '1' },
        paths: {
          '/items/{id}': {
            get: { parameters },
          },
        },
      },
      path: '/items/{id}',
      method: 'get',
    });
  }

  test.each(['3.1.0', '3.1.1', '3.1.2'])('uses the same default styles for OAS %s', (openapi) => {
    const model = modelFor(
      [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'filter', in: 'query', schema: { type: 'object' } },
        { name: 'X-Trace', in: 'header', schema: { type: 'array' } },
        { name: 'session', in: 'cookie', schema: { type: 'string' } },
      ],
      openapi,
    );

    expect(model.pathParams[0].parameterSerialization).toEqual({
      kind: 'schema',
      style: 'simple',
      explode: false,
      allowReserved: false,
    });
    expect(model.queryParams[0].parameterSerialization).toEqual({
      kind: 'schema',
      style: 'form',
      explode: true,
      allowReserved: false,
    });
    expect(model.headerParams[0].parameterSerialization).toEqual({
      kind: 'schema',
      style: 'simple',
      explode: false,
      allowReserved: false,
    });
    expect(model.cookieParams[0].parameterSerialization).toEqual({
      kind: 'schema',
      style: 'form',
      explode: true,
      allowReserved: false,
    });
  });

  test('models one JSON content entry without mixing style metadata', () => {
    const model = modelFor([
      {
        name: 'coordinates',
        in: 'query',
        content: {
          'application/json': {
            schema: false,
            example: { lat: 1, long: 2 },
          },
        },
      },
    ]);

    expect(model.queryParams[0]).toMatchObject({
      name: 'coordinates',
      schema: false,
      example: { lat: 1, long: 2 },
      parameterSerialization: { kind: 'content', mediaType: 'application/json' },
    });
    expect(model.parameterDiagnostics).toBeUndefined();
  });

  test('ignores the three reserved OAS 3.1 header Parameter names case-insensitively', () => {
    const model = modelFor([
      { name: 'Accept', in: 'header', schema: { type: 'string' } },
      { name: 'content-TYPE', in: 'header', schema: { type: 'string' } },
      { name: 'AUTHORIZATION', in: 'header', schema: { type: 'string' } },
      { name: 'X-Trace', in: 'header', schema: { type: 'string' } },
    ]);

    expect(model.headerParams.map((parameter) => parameter.name)).toEqual(['X-Trace']);
    expect(model.parameterDiagnostics).toBeUndefined();
  });

  test.each([
    {
      label: 'schema and content',
      parameter: {
        name: 'value',
        in: 'query',
        schema: { type: 'string' },
        content: { 'text/plain': { schema: { type: 'string' } } },
      },
      code: 'SCHEMA_CONTENT_CONFLICT',
    },
    {
      label: 'missing schema and content',
      parameter: { name: 'value', in: 'query' },
      code: 'PARAMETER_ENCODING_MISSING',
    },
    {
      label: 'multiple content entries',
      parameter: {
        name: 'value',
        in: 'query',
        content: { 'application/json': {}, 'text/plain': {} },
      },
      code: 'CONTENT_CARDINALITY',
    },
    {
      label: 'content mixed with style',
      parameter: {
        name: 'value',
        in: 'query',
        style: 'form',
        content: { 'application/json': {} },
      },
      code: 'CONTENT_STYLE_CONFLICT',
    },
    {
      label: 'undefined deepObject default explode',
      parameter: { name: 'value', in: 'query', style: 'deepObject', schema: { type: 'object' } },
      code: 'UNDEFINED_STYLE_COMBINATION',
    },
    {
      label: 'style at the wrong location',
      parameter: { name: 'value', in: 'header', style: 'form', schema: { type: 'string' } },
      code: 'UNSUPPORTED_STYLE',
    },
    {
      label: 'unsupported content media type',
      parameter: { name: 'value', in: 'query', content: { 'application/cbor': {} } },
      code: 'UNSUPPORTED_CONTENT_TYPE',
    },
  ])('reports $label as a document diagnostic', ({ parameter, code }) => {
    const model = modelFor([parameter]);
    expect(model.parameterDiagnostics).toEqual([expect.objectContaining({ key: `${parameter.in}:value`, code })]);
    expect(
      model.queryParams[0]?.parameterSerialization ?? model.headerParams[0]?.parameterSerialization,
    ).toBeUndefined();
  });

  test('keeps OAS 3.0 parameters on the legacy path', () => {
    const model = modelFor([{ name: 'filter', in: 'query', style: 'deepObject', schema: { type: 'object' } }], '3.0.4');
    expect(model.queryParams[0].parameterSerialization).toBeUndefined();
    expect(model.parameterDiagnostics).toBeUndefined();
  });

  test('does not change the legacy OAS 3.0 header model', () => {
    const model = modelFor([{ name: 'Authorization', in: 'header', schema: { type: 'string' } }], '3.0.4');
    expect(model.headerParams).toHaveLength(1);
    expect(model.headerParams[0].name).toBe('Authorization');
    expect(model.headerParams[0].parameterSerialization).toBeUndefined();
  });
});

describe('buildOperationDebugModel — OAS2', () => {
  const oas2Doc = {
    swagger: '2.0',
    info: { title: 'Test', version: '1.0' },
    basePath: '/api',
    paths: {
      '/users/{id}': {
        get: {
          operationId: 'getUser',
          parameters: [
            { name: 'id', in: 'path', required: true, type: 'integer', format: 'int64' },
            { name: 'verbose', in: 'query', type: 'boolean' },
            { name: 'X-Token', in: 'header', type: 'string' },
          ],
          responses: { '200': { description: 'OK' } },
        },
        post: {
          operationId: 'createUser',
          parameters: [
            { name: 'id', in: 'path', required: true, type: 'integer' },
            {
              name: 'body',
              in: 'body',
              required: true,
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  age: { type: 'integer' },
                },
              },
            },
          ],
          responses: { '200': { description: 'OK' } },
        },
      },
      '/upload': {
        post: {
          operationId: 'uploadFile',
          consumes: ['multipart/form-data'],
          parameters: [
            { name: 'file', in: 'formData', type: 'file', description: 'Upload file' },
            { name: 'description', in: 'formData', type: 'string', required: true },
          ],
          responses: { '200': { description: 'OK' } },
        },
      },
    },
    definitions: {
      User: {
        type: 'object',
        properties: { id: { type: 'integer' }, name: { type: 'string' } },
      },
    },
  };

  test('parses OAS2 GET with path + query + header params', () => {
    const model = buildOperationDebugModel({
      doc: oas2Doc as any,
      path: '/users/{id}',
      method: 'get',
      isOAS2: true,
    });

    expect(model.pathParams).toHaveLength(1);
    expect(model.pathParams[0].name).toBe('id');
    expect(model.pathParams[0].type).toBe('integer');
    expect(model.pathParams[0].required).toBe(true);

    expect(model.queryParams).toHaveLength(1);
    expect(model.queryParams[0].name).toBe('verbose');

    expect(model.headerParams).toHaveLength(1);
    expect(model.headerParams[0].name).toBe('X-Token');
  });

  test('parses OAS2 POST with in=body parameter', () => {
    const model = buildOperationDebugModel({
      doc: oas2Doc as any,
      path: '/users/{id}',
      method: 'post',
      isOAS2: true,
    });

    expect(model.pathParams).toHaveLength(1);
    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].category).toBe('json');
    expect(model.bodyRequired).toBe(true);
  });

  test('parses OAS2 formData parameters into bodyContents', () => {
    const model = buildOperationDebugModel({
      doc: oas2Doc as any,
      path: '/upload',
      method: 'post',
      isOAS2: true,
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].category).toBe('multipart');
    expect(model.bodyContents[0].mediaType).toBe('multipart/form-data');
    expect(model.bodyContents[0].fileFields).toContain('file');

    // schema.properties 应包含 formData 字段
    const props = model.bodyContents[0].schema!.properties as Record<string, any>;
    expect(props).toHaveProperty('description');
    expect(props).toHaveProperty('file');
  });

  test('OAS2 formData with urlencoded consumes', () => {
    const doc = {
      swagger: '2.0',
      info: { title: 'T', version: '1' },
      paths: {
        '/login': {
          post: {
            consumes: ['application/x-www-form-urlencoded'],
            parameters: [
              { name: 'username', in: 'formData', type: 'string', required: true },
              { name: 'password', in: 'formData', type: 'string', required: true },
            ],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/login',
      method: 'post',
      isOAS2: true,
    });

    expect(model.bodyContents).toHaveLength(1);
    expect(model.bodyContents[0].category).toBe('urlencoded');
    expect(model.bodyContents[0].mediaType).toBe('application/x-www-form-urlencoded');
  });

  test('OAS2 $ref parameter is resolved', () => {
    const doc = {
      swagger: '2.0',
      info: { title: 'T', version: '1' },
      paths: {
        '/items': {
          get: {
            parameters: [{ $ref: '#/parameters/PageParam' }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      parameters: {
        PageParam: { name: 'page', in: 'query', type: 'integer', description: 'Page number' },
      },
    };

    const model = buildOperationDebugModel({
      doc: doc as any,
      path: '/items',
      method: 'get',
      isOAS2: true,
    });

    expect(model.queryParams).toHaveLength(1);
    expect(model.queryParams[0].name).toBe('page');
    expect(model.queryParams[0].type).toBe('integer');
  });
});

describe('buildOperationDebugModel — OAS 3.1 parameter semantics', () => {
  test('resolves a local Path Item $ref before building the debug model', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/pets': { $ref: '#/components/pathItems/Pets' },
      },
      components: {
        pathItems: {
          Pets: {
            get: {
              parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }],
            },
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/pets', method: 'get' });
    expect(model.queryParams[0]).toMatchObject({ name: 'limit', type: 'integer' });
  });

  test('normalizes nullable type arrays for debug controls', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/search': {
          get: {
            parameters: [{ name: 'query', in: 'query', schema: { type: ['string', 'null'] } }],
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/search', method: 'get' });
    expect(model.queryParams[0].type).toBe('string');
  });

  test('keeps Schema Object $ref siblings on operation parameters', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/search': {
          get: {
            parameters: [
              {
                name: 'query',
                in: 'query',
                schema: { $ref: '#/components/schemas/BaseQuery', maxLength: 20 },
              },
            ],
          },
        },
      },
      components: {
        schemas: {
          BaseQuery: { type: 'string', minLength: 1 },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/search', method: 'get' });
    expect(model.queryParams[0]).toMatchObject({
      type: 'string',
      schema: { type: 'string', minLength: 1, maxLength: 20 },
    });
  });

  test('uses Reference Object summary and description siblings in 3.1', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/search': {
          get: {
            parameters: [
              {
                $ref: '#/components/parameters/Query',
                description: 'Use-site query description',
              },
            ],
          },
        },
      },
      components: {
        parameters: {
          Query: { name: 'query', in: 'query', description: 'Base query description', schema: { type: 'string' } },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/search', method: 'get' });
    expect(model.queryParams[0]).toMatchObject({ name: 'query', description: 'Use-site query description' });
  });

  test('ignores Reference Object summary and description siblings in 3.0', () => {
    const doc = {
      openapi: '3.0.3',
      paths: {
        '/search': {
          get: {
            parameters: [
              {
                $ref: '#/components/parameters/Query',
                description: 'Ignored use-site description',
              },
            ],
          },
        },
      },
      components: {
        parameters: {
          Query: { name: 'query', in: 'query', description: 'Base query description', schema: { type: 'string' } },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/search', method: 'get' });
    expect(model.queryParams[0].description).toBe('Base query description');
  });

  test('keeps Schema Object $ref siblings in a structured request body', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/records': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/BaseRecord',
                    properties: { label: { type: 'string', const: 'new' } },
                    required: ['label'],
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          BaseRecord: {
            type: 'object',
            properties: { id: { type: 'integer', const: 1 } },
            required: ['id'],
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/records', method: 'post' });
    expect(Object.keys(model.bodyContents[0].schema?.properties as object)).toEqual(['id', 'label']);
    expect(model.bodyContents[0].exampleValue).toBe('{\n  "id": 1,\n  "label": "new"\n}');
  });

  test('recognizes an unencoded OAS 3.1 binary request body', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/avatar': {
          put: {
            requestBody: {
              required: true,
              content: {
                'image/png': { schema: { contentMediaType: 'image/png' } },
                'text/plain': { schema: { type: 'string', contentEncoding: 'base64' } },
              },
            },
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/avatar', method: 'put' });
    expect(model.bodyContents[0]).toMatchObject({ mediaType: 'image/png', category: 'raw', binary: true });
    expect(model.bodyContents[0].exampleValue).toBeUndefined();
    expect(model.bodyContents[1].binary).toBeUndefined();
  });

  test('lets the Media Type Object override conflicting contentMediaType annotations', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/payload': {
          post: {
            requestBody: {
              content: {
                'text/plain': { schema: { contentMediaType: 'image/png' } },
                'application/*': { schema: { contentMediaType: 'application/pdf' } },
              },
            },
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/payload', method: 'post' });
    expect(model.bodyContents[0].binary).toBeUndefined();
    expect(model.bodyContents[1].binary).toBe(true);
  });

  test('keeps OAS 3.0 format binary request bodies as file uploads', () => {
    const doc = {
      openapi: '3.0.3',
      paths: {
        '/archive': {
          put: {
            requestBody: {
              content: {
                'application/octet-stream': { schema: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
      },
    };

    expect(buildOperationDebugModel({ doc, path: '/archive', method: 'put' }).bodyContents[0].binary).toBe(true);
  });

  test('keeps encoded OAS 3.1 strings in their declared text body', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/encoded': {
          post: {
            requestBody: {
              content: {
                'application/json': {
                  schema: {
                    properties: {
                      payload: { type: 'string', format: 'binary', contentEncoding: 'base64' },
                    },
                  },
                },
                'text/plain': {
                  schema: { type: 'string', format: 'binary', contentEncoding: 'base64' },
                },
              },
            },
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/encoded', method: 'post' });
    expect(model.bodyContents[0]).toMatchObject({ mediaType: 'application/json', category: 'json' });
    expect(model.bodyContents[0].fileFields).toBeUndefined();
    expect(model.bodyContents[1].binary).toBeUndefined();
  });

  test('recognizes the official typeless-root multipart multiple-file shape', () => {
    const doc = {
      openapi: '3.1.1',
      paths: {
        '/files': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    properties: {
                      files: { type: 'array', items: {} },
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    const body = buildOperationDebugModel({ doc, path: '/files', method: 'post' }).bodyContents[0];
    expect(body.fileFields).toEqual(['files']);
    expect(body.fileFieldsMultiple).toEqual(['files']);
  });

  test('recognizes OAS 3.1 raw binary multipart fields and arrays', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/attachments': {
          post: {
            requestBody: {
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      avatar: {},
                      rawDefault: {},
                      attachments: { type: 'array', items: { contentMediaType: 'application/pdf' } },
                      encodedIcon: { type: 'string', contentEncoding: 'base64' },
                      encodedLegacy: { type: 'string', format: 'base64', contentEncoding: 'base64' },
                      metadata: { $ref: '#/components/schemas/Metadata' },
                      referencedImage: { $ref: '#/components/schemas/BinaryImage' },
                      declaredString: { type: 'string', contentMediaType: 'image/png' },
                      encodingWins: { contentMediaType: 'image/png' },
                    },
                  },
                  encoding: {
                    avatar: { contentType: 'image/png' },
                    encodingWins: { contentType: 'text/plain' },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          Metadata: { type: 'object', properties: { title: { type: 'string' } } },
          BinaryImage: { contentMediaType: 'image/png' },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/attachments', method: 'post' });
    expect(model.bodyContents[0].fileFields).toEqual(['avatar', 'rawDefault', 'attachments', 'referencedImage']);
    expect(model.bodyContents[0].fileFieldsMultiple).toEqual(['attachments']);
  });

  test('uses the safe Path Item projection for inherited and overridden parameters', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/pets/{id}': {
          $ref: '#/components/pathItems/PetById',
          post: {
            parameters: [{ $ref: '#/components/parameters/Id', description: 'Operation-specific id' }],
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
            parameters: [{ $ref: '#/components/parameters/Id' }, { $ref: '#/components/parameters/Locale' }],
            get: {},
          },
        },
      },
    };

    const model = buildOperationDebugModel({ doc, path: '/pets/{id}', method: 'post' });
    expect(model.pathParams).toEqual([
      expect.objectContaining({ name: 'id', description: 'Operation-specific id', required: true }),
    ]);
    expect(model.queryParams).toEqual([expect.objectContaining({ name: 'locale' })]);
  });

  test('OAS 3.2 debug params keep inline schema defaults and owner-document $ref defaults', () => {
    const inline = {
      openapi: '3.2.0',
      info: { title: 'T', version: '1' },
      paths: {
        '/q': {
          get: {
            parameters: [{ name: 'variant', in: 'query', schema: { type: 'string', default: 'upper' } }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
    };
    expect(buildOperationDebugModel({ doc: inline as any, path: '/q', method: 'get' }).queryParams[0].default).toBe(
      'upper',
    );

    const library = {
      openapi: '3.2.0',
      info: { title: 'Lib', version: '1' },
      components: { schemas: { Shared: { type: 'string', default: 'library-value' } } },
    };
    const entry = {
      openapi: '3.2.0',
      info: { title: 'Entry', version: '1' },
      paths: {
        '/mount': {
          get: {
            parameters: [{ name: 'id', in: 'query', schema: { $ref: '#/components/schemas/Shared' } }],
            responses: { '200': { description: 'OK' } },
          },
        },
      },
      components: { schemas: { Shared: { type: 'integer', default: 42 } } },
    };
    expect(buildOperationDebugModel({ doc: entry as any, path: '/mount', method: 'get' }).queryParams[0].default).toBe(
      undefined,
    );
    expect(
      buildOperationDebugModel({
        doc: entry as any,
        path: '/mount',
        method: 'get',
        operationDocuments: {
          operation: entry as any,
          parameters: new Map([['query:id', library as any]]),
          requestBody: entry as any,
          responses: new Map(),
        },
      }).queryParams[0],
    ).toMatchObject({ type: 'string', default: 'library-value' });
  });

  test('does not guess an operation when Path Item reference fields overlap', () => {
    const doc = {
      openapi: '3.1.2',
      paths: {
        '/ambiguous': {
          $ref: '#/components/pathItems/Base',
          get: { parameters: [{ name: 'local', in: 'query' }] },
        },
      },
      components: {
        pathItems: {
          Base: { get: { parameters: [{ name: 'referenced', in: 'query' }] } },
        },
      },
    };

    expect(buildOperationDebugModel({ doc, path: '/ambiguous', method: 'get' })).toMatchObject({
      pathParams: [],
      queryParams: [],
      bodyContents: [],
    });
  });
});
