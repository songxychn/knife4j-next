import { useNavigate } from 'react-router';
import { useGroup } from '../../context/GroupContext';
import { operationSchemaDocuments, operationResponseLinks, resolveOperationLink } from '../../schema/operationRegistry';
import { operationHttpMethod } from 'knife4j-core';
import { Alert, Badge, Button, Space, Spin, Table, Tabs, Tag, Typography, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { TFunction } from 'i18next';
import type { JsonValue } from 'knife4j-schema-engine';
import { buildSchemaFieldTree, dereferenceReferenceObject, resolveRefMeta, type SchemaFieldNode } from 'knife4j-core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  MenuOperation,
  OperationObject,
  ParameterObject,
  RequestBodyObject,
  ResponseHeaderObject,
  ResponseObject,
  SchemaObject,
  SwaggerDoc,
} from '../../types/swagger';
import { OperationModeLayout, useCurrentOperation } from './useCurrentOperation';
import DescriptionText from '../../components/DescriptionText';
import HttpMethodBadge from '../../components/HttpMethodBadge';
import Markdown from '../../components/Markdown';
import { copyToClipboard } from '../../utils/clipboard';
import { useDelayedBoolean } from '../../utils/useDelayedBoolean';
import SchemaFieldTable, { SchemaTypeLink } from '../../components/schema/SchemaFieldTable';
import SchemaValueDetails, { type SchemaValueDetailsProps } from '../../components/schema/SchemaValueDetails';
import { apiDocParameterValues } from './apiDocParameterValues';
import SchemaExampleNotice from '../../components/schema/SchemaExampleNotice';
import OperationExamplePicker from '../../components/schema/OperationExamplePicker';
import SchemaDiscriminatorPanel from '../../components/schema/SchemaDiscriminatorPanel';
import { isOas32ExampleDocument, locateOperationExampleCatalog } from '../../schema/operationExampleCatalog';
import { schemaNameFromRef } from '../../components/schema/schemaUtils';
import CodeBlock from './CodeBlock';
import CopyOperationMarkdown from './CopyOperationMarkdown';
import { operationAuthors } from './operationAuthor';
import { firstRequestMedia, requestBodyExample, responseExamples } from './apiDocExamples';
import { useSettings } from '../../context/SettingsContext';
import { useSchemaEngine } from '../../context/SchemaEngineContext';
import { isOas31SchemaDocument } from '../../schema/schemaDocumentSession';
import {
  attachDiscriminatorMappingFields,
  describeSchemaDiscriminator,
  discriminatorLocationFromOpenApi,
  preferredDiscriminatorSchemaLocation,
} from '../../schema/schemaDiscriminatorView';
import { createSchemaDisplayProjector } from '../../schema/schemaDisplayProjection';
import { locateOperationResponses, responseForDisplay } from '../../schema/registeredResponse';
import { resolveResponseOverviewVisibility } from './responseOverview';
import {
  prepareApiDocSchemaFields,
  projectApiDocSchemaRegions,
  REQUEST_BODY_REGION_KEY,
  responseSchemaRegionKey,
  type ApiDocSchemaProjectionTarget,
} from './apiDocSchemaProjection';
import {
  selectApiDocSchemaView,
  type ApiDocSchemaProjectionState,
  type ApiDocSchemaViewNotice,
} from './apiDocSchemaViewState';
import {
  formatSchemaExampleValue,
  generateOperationSchemaExamples,
  unavailableOperationSchemaExamples,
} from '../../schema/operationSchemaExamples';
import {
  currentApiDocExamples,
  sameApiDocExampleIdentity,
  type ApiDocExampleIdentity,
  type ApiDocExampleState,
} from './apiDocExampleState';

const { Title, Text } = Typography;

const IDLE_SCHEMA_PROJECTION_STATE: ApiDocSchemaProjectionState = Object.freeze({ status: 'idle' });
const IDLE_EXAMPLE_STATE: ApiDocExampleState = Object.freeze({ status: 'idle' });

type ApiDocSchemaValue = SchemaObject | boolean;

interface ParamRow extends SchemaValueDetailsProps {
  key: string;
  name: string;
  title?: string;
  in: string;
  type: string;
  required: boolean;
  description: string;
  refDescription?: string;
  refTitle?: string;
}

interface ResponseRow {
  summary?: string;
  unavailable?: boolean;
  key: string;
  statusCode: string;
  description: string;
  schema?: ApiDocSchemaValue;
  typeSchema?: ApiDocSchemaValue;
  schemaReference?: string;
  mediaType?: string;
  headers: Array<{
    key: string;
    name: string;
    type: string;
    required: boolean;
    description: string;
    example: string;
  }>;
}

function resolveRef(ref: string, doc: Pick<SwaggerDoc, 'components' | 'definitions'>): ApiDocSchemaValue | undefined {
  const match = ref.match(/^#\/components\/schemas\/(.+)$/) ?? ref.match(/^#\/definitions\/(.+)$/);
  if (!match) return undefined;
  return (doc.components?.schemas ?? doc.definitions ?? {})[match[1]] as ApiDocSchemaValue | undefined;
}

function schemaName(schema?: ApiDocSchemaValue): string {
  if (schema === undefined) return '';
  if (typeof schema === 'boolean') return schema ? 'unknown' : 'never';
  if (schema.$ref) return schema.$ref.split('/').pop() ?? '$ref';
  const declaredTypes = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  const type = declaredTypes.find((value) => value !== 'null') ?? declaredTypes[0];
  if (type === 'array')
    return `${schemaName(schema.items) || 'object'}[]${declaredTypes.includes('null') ? ' | null' : ''}`;
  // string+byte is the OAS representation of Java Byte — display as 'byte' for clarity
  if (type === 'string' && schema.format === 'byte') return 'byte';
  return [declaredTypes.join(' | '), schema.format].filter(Boolean).join(' / ') || 'object';
}

function parameterType(parameter: ParameterObject): string {
  return schemaName(parameter.schema) || [parameter.type, parameter.format].filter(Boolean).join(' / ') || '-';
}

function firstRequestSchema(
  requestBody: RequestBodyObject | undefined,
  parameters: ParameterObject[] | undefined,
): ApiDocSchemaValue | undefined {
  const bodyParameter = parameters?.find((parameter) => parameter.in === 'body')?.schema as
    ApiDocSchemaValue | undefined;
  const mediaEntry = firstRequestMedia(requestBody);
  if (!mediaEntry) return bodyParameter;
  return (mediaEntry.mediaObj.schema as ApiDocSchemaValue | undefined) ?? bodyParameter;
}

function responseSchema(response: ResponseObject): ApiDocSchemaValue | undefined {
  return (
    (response.content?.['application/json']?.schema as ApiDocSchemaValue | undefined) ??
    (response.schema as ApiDocSchemaValue | undefined) ??
    (Object.values(response.content ?? {})[0]?.schema as ApiDocSchemaValue | undefined)
  );
}

function responseMediaType(response: ResponseObject): string | undefined {
  if (response.content?.['application/json']) return 'application/json';
  return Object.keys(response.content ?? {})[0];
}

function exampleText(value: unknown): string {
  if (value === undefined) return '-';
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
}

function schemaToFieldNodes(schema: ApiDocSchemaValue, doc: SwaggerDoc): SchemaFieldNode[] {
  return buildSchemaFieldTree(schema as Record<string, unknown> | boolean, {
    doc: doc as unknown as Record<string, unknown>,
    maxDepth: 8,
  });
}

function schemaToTypeNode(schema: ApiDocSchemaValue | undefined): SchemaFieldNode {
  if (schema === undefined) return { name: '', type: 'unknown', required: false };
  if (typeof schema === 'boolean') {
    return { name: '', type: schema ? 'unknown' : 'never', required: false, booleanSchema: schema };
  }
  if (schema.$ref) {
    return {
      name: '',
      type: 'object',
      required: false,
      refName: schemaNameFromRef(schema.$ref),
    };
  }
  const declaredTypes = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  const type = declaredTypes.find((value) => value !== 'null') ?? declaredTypes[0];
  if (type === 'array') {
    return {
      name: '',
      type: 'array',
      types: declaredTypes.length > 1 ? declaredTypes : undefined,
      required: false,
      children: schema.items ? [schemaToTypeNode(schema.items)] : undefined,
    };
  }
  return {
    name: '',
    type: type ?? 'object',
    types: declaredTypes.length > 1 ? declaredTypes : undefined,
    format: schema.format,
    required: false,
  };
}

function collectSchemaRefs(
  schema: ApiDocSchemaValue | undefined,
  doc: Pick<SwaggerDoc, 'components' | 'definitions'>,
  refs: Set<string>,
  seenRefs = new Set<string>(),
  depth = 0,
) {
  if (schema === undefined || typeof schema === 'boolean' || depth > 12) return;
  if (schema.$ref) {
    const refName = schemaNameFromRef(schema.$ref);
    if (refName) refs.add(refName);
    if (seenRefs.has(schema.$ref)) return;
    const resolved = resolveRef(schema.$ref, doc);
    if (resolved) {
      collectSchemaRefs(resolved, doc, refs, new Set([...seenRefs, schema.$ref]), depth + 1);
    }
  }
  if (schema.items) collectSchemaRefs(schema.items, doc, refs, seenRefs, depth + 1);
  Object.values(schema.properties ?? {}).forEach((prop) => collectSchemaRefs(prop, doc, refs, seenRefs, depth + 1));

  const recordSchema = schema as Record<string, unknown>;
  const compositionKeys = ['allOf', 'oneOf', 'anyOf'] as const;
  compositionKeys.forEach((key) => {
    const parts = recordSchema[key];
    if (Array.isArray(parts)) {
      parts.forEach((part) => collectSchemaRefs(part as SchemaObject, doc, refs, seenRefs, depth + 1));
    }
  });

  const additionalProperties = recordSchema.additionalProperties;
  if (additionalProperties && typeof additionalProperties === 'object') {
    collectSchemaRefs(additionalProperties as SchemaObject, doc, refs, seenRefs, depth + 1);
  }
}

function resolveReferenceObject<T extends object>(value: T, swaggerDoc: SwaggerDoc): T {
  return '$ref' in value && typeof (value as { $ref?: unknown }).$ref === 'string'
    ? (dereferenceReferenceObject(
        value as Record<string, unknown>,
        swaggerDoc as unknown as Record<string, unknown>,
      ) as T)
    : value;
}

function resolveApiDocOperation(rawOperation: OperationObject, swaggerDoc: SwaggerDoc): OperationObject {
  return {
    ...rawOperation,
    parameters: (rawOperation.parameters ?? []).map((parameter) => resolveReferenceObject(parameter, swaggerDoc)),
    requestBody: rawOperation.requestBody ? resolveReferenceObject(rawOperation.requestBody, swaggerDoc) : undefined,
    responses: Object.fromEntries(
      Object.entries(rawOperation.responses ?? {}).map(([status, response]) => [
        status,
        resolveReferenceObject(response, swaggerDoc),
      ]),
    ),
  };
}

function projectionErrorMessage(error: unknown, family: '3.1' | '3.2'): string {
  return error instanceof Error ? error.message : `Unable to project OAS ${family} ApiDoc schemas.`;
}

function projectionRegionLabel(regionKey: string, t: TFunction): string {
  if (regionKey === REQUEST_BODY_REGION_KEY) return t('apiDoc.requestBody');
  if (regionKey.startsWith('response:')) return `${t('apiDoc.responseStructure')} ${regionKey.slice(9)}`;
  return regionKey;
}

function projectionNoticeContent(notice: ApiDocSchemaViewNotice, t: TFunction, family: '3.1' | '3.2') {
  const titleKey =
    family === '3.2' ? 'apiDoc.schemaProjection.loading.title32' : 'apiDoc.schemaProjection.loading.title';
  const degradedKey =
    family === '3.2' ? 'apiDoc.schemaProjection.degraded.title32' : 'apiDoc.schemaProjection.degraded.title';
  if (notice.kind === 'loading') {
    return {
      type: 'info' as const,
      title: t(titleKey),
      description: t('apiDoc.schemaProjection.loading.description'),
    };
  }
  if (notice.kind === 'fallback') {
    return {
      type: 'warning' as const,
      title: t(degradedKey),
      description: t(
        notice.reason === 'engine'
          ? 'apiDoc.schemaProjection.engineFallback.description'
          : 'apiDoc.schemaProjection.projectionFallback.description',
      ),
    };
  }
  const visibleRegions = notice.regions.slice(0, 5).map((region) => projectionRegionLabel(region, t));
  const regions = `${visibleRegions.join(', ')}${notice.regions.length > visibleRegions.length ? ', …' : ''}`;
  const visibleKeywords = notice.keywords.slice(0, 5);
  const keywords = `${visibleKeywords.join(', ')}${notice.keywords.length > visibleKeywords.length ? ', …' : ''}`;
  return {
    type: 'warning' as const,
    title: t(degradedKey),
    description: t('apiDoc.schemaProjection.degraded.description', {
      count: notice.issueCount,
      regionCount: notice.regionCount,
      regions,
      keywords,
    }),
  };
}

export default function ApiDoc() {
  const { t } = useTranslation();
  const { loading, swaggerDoc, operation } = useCurrentOperation();

  if (loading) {
    return (
      <OperationModeLayout activeKey="doc">
        <Spin style={{ display: 'block', margin: '80px auto' }} />
      </OperationModeLayout>
    );
  }

  if (!swaggerDoc || !operation) {
    return (
      <OperationModeLayout activeKey="doc">
        <Alert type="warning" showIcon title={t('apiDoc.notFound.title')} description={t('apiDoc.notFound.desc')} />
      </OperationModeLayout>
    );
  }

  return <ApiDocContent swaggerDoc={swaggerDoc} operation={operation} />;
}

function ApiDocContent({ swaggerDoc, operation }: { swaggerDoc: SwaggerDoc; operation: MenuOperation }) {
  const navigate = useNavigate();
  const { activeGroup, menuTags } = useGroup();
  const responseLinks = operationResponseLinks(operation).map((link) => ({
    ...link,
    target: resolveOperationLink(
      menuTags.flatMap((tag) => tag.operations),
      link.location,
      operation.resourceSnapshot,
    ),
  }));
  const { t } = useTranslation();
  const { settings } = useSettings();
  const schemaEngine = useSchemaEngine();
  const isOas32 = isOas32ExampleDocument(swaggerDoc);
  const exampleCatalog32 = useMemo(() => locateOperationExampleCatalog(swaggerDoc, operation), [swaggerDoc, operation]);
  const exampleGroups32 = [...new Set(exampleCatalog32.targets.map((target) => target.group))];
  const snapshot32 = operation.resourceSnapshot;
  const renderExample32 = (group: string) => (
    <OperationExamplePicker
      targets={exampleCatalog32.targets.filter((target) => target.group === group)}
      session={schemaEngine.status === 'ready' ? schemaEngine.session : undefined}
      snapshot={snapshot32}
      operationToken={operation.identity?.identity ?? operation.key}
    />
  );
  const schemaDocuments = useMemo(() => operationSchemaDocuments(swaggerDoc, operation), [swaggerDoc, operation]);
  const op = useMemo(
    () => resolveApiDocOperation(operation.operation, schemaDocuments.operation as unknown as SwaggerDoc),
    [operation.operation, schemaDocuments],
  );

  const method = operationHttpMethod(operation);

  const handleCopyUrl = () => {
    copyToClipboard(
      window.location.href,
      () => message.success(t('apiDoc.copy.url.success')),
      () => message.error(t('apiDoc.copy.failed')),
    );
  };

  const paramColumns: ColumnsType<ParamRow> = [
    {
      title: t('apiDoc.col.paramName'),
      dataIndex: 'name',
      width: 180,
      render: (name, record) => {
        const title = record.title?.trim();
        const parameterName = <Text code>{name}</Text>;
        if (!title) return parameterName;

        return (
          <>
            {parameterName}
            <Text type="secondary" style={{ display: 'block', fontSize: '0.875em', overflowWrap: 'anywhere' }}>
              {title}
            </Text>
          </>
        );
      },
    },
    {
      title: t('apiDoc.col.location'),
      dataIndex: 'in',
      width: 90,
      render: (value) => {
        const colorMap: Record<string, string> = {
          path: 'blue',
          query: 'cyan',
          header: 'purple',
          cookie: 'orange',
          body: 'geekblue',
          formData: 'lime',
        };
        return <Tag color={colorMap[value] ?? 'default'}>{value}</Tag>;
      },
    },
    { title: t('apiDoc.col.type'), dataIndex: 'type', width: 130 },
    {
      title: t('apiDoc.col.required'),
      dataIndex: 'required',
      width: 80,
      render: (value) =>
        value ? (
          <Badge status="error" text={t('schema.required.yes')} />
        ) : (
          <Badge status="default" text={t('schema.required.no')} />
        ),
    },
    {
      title: t('apiDoc.col.description'),
      dataIndex: 'description',
      render: (value: string, record: ParamRow) => (
        <Space size={4} orientation="vertical" style={{ width: '100%' }}>
          {value ? <DescriptionText>{value}</DescriptionText> : <Text type="secondary">-</Text>}
          {record.refDescription && record.refDescription !== value && (
            <DescriptionText type="secondary" style={{ fontSize: 12 }}>
              {record.refTitle ? `[${record.refTitle}] ` : ''}
              {record.refDescription}
            </DescriptionText>
          )}
          <SchemaValueDetails enum={record.enum} default={record.default} />
        </Space>
      ),
    },
  ];
  const responseHeaderColumns: ColumnsType<ResponseRow['headers'][number]> = [
    {
      title: t('apiDebug.col.header'),
      dataIndex: 'name',
      width: 220,
      render: (value) => <Text code>{value}</Text>,
    },
    { title: t('apiDoc.col.type'), dataIndex: 'type', width: 130 },
    {
      title: t('apiDoc.col.required'),
      dataIndex: 'required',
      width: 80,
      render: (value) =>
        value ? (
          <Badge status="error" text={t('schema.required.yes')} />
        ) : (
          <Badge status="default" text={t('schema.required.no')} />
        ),
    },
    { title: t('apiDoc.col.description'), dataIndex: 'description' },
    { title: t('apiDebug.col.headerValue'), dataIndex: 'example' },
  ];

  const parameters: ParamRow[] = (op.parameters ?? []).map((parameter, index) => {
    const ref =
      (parameter as ParameterObject & { $ref?: string }).$ref ??
      (typeof parameter.schema === 'object' ? parameter.schema.$ref : undefined);
    const { refDescription, refTitle } = ref
      ? resolveRefMeta(
          ref,
          schemaDocuments.parameters.get(`${parameter.in}:${parameter.name}`) ?? schemaDocuments.operation,
        )
      : {};
    return {
      key: `${parameter.in}-${parameter.name}-${index}`,
      name: parameter.name,
      in: parameter.in,
      type: parameterType(parameter),
      required: Boolean(parameter.required),
      description: parameter.description ?? '',
      refDescription: refDescription !== parameter.description ? refDescription : undefined,
      refTitle,
      ...apiDocParameterValues(
        parameter,
        schemaDocuments.parameters.get(`${parameter.in}:${parameter.name}`) ?? schemaDocuments.operation,
      ),
    };
  });
  const bodySchema = useMemo(() => firstRequestSchema(op.requestBody, op.parameters), [op.parameters, op.requestBody]);
  const registeredResponses = useMemo(() => {
    if (!isOas31SchemaDocument(swaggerDoc) && !isOas32) return null;
    const session =
      schemaEngine.status === 'ready' && schemaEngine.document === swaggerDoc ? schemaEngine.session : undefined;
    return locateOperationResponses(swaggerDoc, operation, session).map(({ statusCode, location }) => ({
      statusCode,
      unavailable: location === null,
      response: location ? responseForDisplay(location, session) : {},
      typeSchema: location ? responseSchema(location.value as ResponseObject) : undefined,
    }));
  }, [isOas32, operation, schemaEngine, swaggerDoc]);
  const responses: ResponseRow[] = useMemo(
    () =>
      (
        registeredResponses?.map(({ statusCode, response }) => [statusCode, response] as const) ??
        Object.entries(op.responses ?? {})
      ).map(([statusCode, response]) => {
        const registered = registeredResponses?.find((record) => record.statusCode === statusCode);
        const schema = responseSchema(response);
        const headers = Object.entries(response.headers ?? {}).map(([name, header]) => {
          const resolvedHeader = header.$ref
            ? (dereferenceReferenceObject(
                header as unknown as Record<string, unknown>,
                swaggerDoc as unknown as Record<string, unknown>,
              ) as ResponseHeaderObject)
            : header;
          return {
            key: name,
            name,
            type: schemaName(resolvedHeader.schema) || '-',
            required: Boolean(resolvedHeader.required),
            description: resolvedHeader.description ?? '',
            example: exampleText(resolvedHeader.example ?? resolvedHeader.schema?.example),
          };
        });
        return {
          key: statusCode,
          statusCode,
          summary: isOas32 && typeof response.summary === 'string' ? response.summary : undefined,
          unavailable: registered?.unavailable,
          description: response.description ?? '',
          schema,
          typeSchema: registered ? registered.typeSchema : schema,
          schemaReference: registered && typeof schema === 'object' ? schema.$ref : undefined,
          mediaType: responseMediaType(response),
          headers,
        };
      }),
    [isOas32, op.responses, registeredResponses, swaggerDoc],
  );
  const legacySchemaRegions = useMemo(() => {
    const regions: Array<{ key: string; fields: SchemaFieldNode[] }> = [];
    if (bodySchema !== undefined) {
      regions.push({
        key: REQUEST_BODY_REGION_KEY,
        fields: prepareApiDocSchemaFields(
          schemaToFieldNodes(bodySchema, schemaDocuments.requestBody as unknown as SwaggerDoc),
          'request',
          op,
        ),
      });
    }
    for (const response of responses) {
      if (response.schema === undefined) continue;
      regions.push({
        key: responseSchemaRegionKey(response.key),
        fields: prepareApiDocSchemaFields(
          schemaToFieldNodes(
            response.schema,
            (schemaDocuments.responses.get(response.key) ?? schemaDocuments.operation) as unknown as SwaggerDoc,
          ),
          'response',
        ),
      });
    }
    return regions;
  }, [bodySchema, op, responses, schemaDocuments]);
  const projectionTargets = useMemo<ApiDocSchemaProjectionTarget[]>(() => {
    const targets: ApiDocSchemaProjectionTarget[] = [];
    if (bodySchema !== undefined) {
      targets.push({
        key: REQUEST_BODY_REGION_KEY,
        schema: bodySchema as unknown as JsonValue,
        mode: 'request',
        operation: op,
      });
    }
    for (const response of responses) {
      if (response.schema === undefined) continue;
      targets.push({
        key: responseSchemaRegionKey(response.key),
        schema: response.schema as unknown as JsonValue,
        reference: response.schemaReference,
        mode: 'response',
      });
    }
    return targets;
  }, [bodySchema, op, responses]);
  const projectionIdentity = useMemo(
    () =>
      schemaEngine.status === 'ready' && projectionTargets.length > 0
        ? Object.freeze({
            retrievalUri: schemaEngine.retrievalUri,
            operationKey: operation.routeId ?? operation.key,
          })
        : null,
    [operation.key, operation.routeId, projectionTargets, schemaEngine],
  );
  const [projectionState, setProjectionState] = useState<ApiDocSchemaProjectionState>(IDLE_SCHEMA_PROJECTION_STATE);
  const isOas31 = isOas31SchemaDocument(swaggerDoc);
  const usesEngineSchemaProjection = isOas31 || isOas32;
  const exampleIdentity = useMemo<ApiDocExampleIdentity | null>(
    () =>
      isOas31 && schemaEngine.status === 'ready'
        ? {
            document: swaggerDoc,
            session: schemaEngine.session,
            retrievalUri: schemaEngine.retrievalUri,
            operationKey: operation.routeId ?? operation.key,
          }
        : null,
    [isOas31, operation.key, operation.routeId, schemaEngine, swaggerDoc],
  );
  const [exampleState, setExampleState] = useState<ApiDocExampleState>(IDLE_EXAMPLE_STATE);

  useEffect(() => {
    if (
      !usesEngineSchemaProjection ||
      projectionTargets.length === 0 ||
      schemaEngine.status !== 'ready' ||
      !projectionIdentity
    ) {
      setProjectionState(IDLE_SCHEMA_PROJECTION_STATE);
      return;
    }

    const controller = new AbortController();
    const projector = createSchemaDisplayProjector(schemaEngine.session);
    setProjectionState({ status: 'loading', identity: projectionIdentity });
    projectApiDocSchemaRegions(projectionTargets, projector, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setProjectionState({ status: 'ready', identity: projectionIdentity, result });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) return;
        setProjectionState({
          status: 'error',
          identity: projectionIdentity,
          message: projectionErrorMessage(error, isOas32 ? '3.2' : '3.1'),
        });
      });

    return () => controller.abort();
  }, [isOas32, projectionIdentity, projectionTargets, schemaEngine, usesEngineSchemaProjection]);

  useEffect(() => {
    if (!isOas31 || schemaEngine.status !== 'ready' || !exampleIdentity) {
      setExampleState(IDLE_EXAMPLE_STATE);
      return;
    }

    const controller = new AbortController();
    setExampleState({ status: 'loading', identity: exampleIdentity });
    generateOperationSchemaExamples(swaggerDoc, operation, schemaEngine.session, { signal: controller.signal })
      .then((examples) => {
        if (!controller.signal.aborted) setExampleState({ status: 'ready', identity: exampleIdentity, examples });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) return;
        setExampleState({
          status: 'error',
          identity: exampleIdentity,
          message: error instanceof Error ? error.message : 'Unable to generate OAS 3.1 examples.',
        });
      });
    return () => controller.abort();
  }, [exampleIdentity, isOas31, operation, schemaEngine, swaggerDoc]);

  const schemaView = useMemo(
    () =>
      selectApiDocSchemaView({
        isOas31: usesEngineSchemaProjection,
        hasTargets: projectionTargets.length > 0,
        engineStatus: schemaEngine.status,
        currentIdentity: projectionIdentity,
        projectionState,
        legacyFields: legacySchemaRegions,
      }),
    [
      legacySchemaRegions,
      projectionIdentity,
      projectionState,
      projectionTargets.length,
      schemaEngine.status,
      usesEngineSchemaProjection,
    ],
  );
  const bodyFields = schemaView.fieldsByRegion[REQUEST_BODY_REGION_KEY] ?? [];
  const showDelayedProjectionLoading = useDelayedBoolean(schemaView.notice?.kind === 'loading', 260);
  const projectionNotice =
    schemaView.notice && (schemaView.notice.kind !== 'loading' || showDelayedProjectionLoading)
      ? projectionNoticeContent(schemaView.notice, t, isOas32 ? '3.2' : '3.1')
      : null;
  const requestMediaType = firstRequestMedia(op.requestBody)?.mediaType;
  const bodyDiscriminator = useMemo(() => {
    if (!isOas32 || !snapshot32) return undefined;
    const location = preferredDiscriminatorSchemaLocation(exampleCatalog32.targets, {
      role: 'body',
      mediaType: requestMediaType,
    });
    const described = discriminatorLocationFromOpenApi(snapshot32, location);
    return described ? describeSchemaDiscriminator(snapshot32, described) : undefined;
  }, [exampleCatalog32.targets, isOas32, requestMediaType, snapshot32]);
  const bodyFieldsWithDiscriminator = bodyDiscriminator
    ? attachDiscriminatorMappingFields(bodyFields, bodyDiscriminator)
    : bodyFields;
  const responseDiscriminators = useMemo(() => {
    const map = new Map<string, ReturnType<typeof describeSchemaDiscriminator>>();
    if (!isOas32 || !snapshot32) return map;
    for (const row of responses) {
      const location = preferredDiscriminatorSchemaLocation(exampleCatalog32.targets, {
        role: 'response',
        statusCode: row.statusCode,
        mediaType: row.mediaType,
      });
      const described = discriminatorLocationFromOpenApi(snapshot32, location);
      if (described) map.set(row.key, describeSchemaDiscriminator(snapshot32, described));
    }
    return map;
  }, [exampleCatalog32.targets, isOas32, responses, snapshot32]);
  const relatedModelNames = (() => {
    const refs = new Set<string>();
    (op.parameters ?? []).forEach((parameter) => collectSchemaRefs(parameter.schema, swaggerDoc, refs));
    collectSchemaRefs(bodySchema, swaggerDoc, refs);
    Object.values(op.responses ?? {}).forEach((response) =>
      collectSchemaRefs(responseSchema(response), swaggerDoc, refs),
    );
    return Array.from(refs).filter((name) =>
      Boolean(swaggerDoc.components?.schemas?.[name] ?? swaggerDoc.definitions?.[name]),
    );
  })();

  const currentGeneratedExamples = currentApiDocExamples(exampleState, exampleIdentity);
  const currentExampleError =
    exampleState.status === 'error' && sameApiDocExampleIdentity(exampleState.identity, exampleIdentity)
      ? exampleState.message
      : schemaEngine.status === 'error'
        ? schemaEngine.error.message
        : undefined;
  const oas31Examples = isOas31
    ? (currentGeneratedExamples ??
      (currentExampleError === undefined
        ? null
        : unavailableOperationSchemaExamples(swaggerDoc, operation, currentExampleError)))
    : null;
  const exampleLoading =
    isOas31 &&
    oas31Examples === null &&
    (schemaEngine.status === 'loading' ||
      (exampleState.status === 'loading' && sameApiDocExampleIdentity(exampleState.identity, exampleIdentity)));
  const showDelayedExampleLoading = useDelayedBoolean(exampleLoading, 260);
  const requestExample =
    isOas31 || isOas32 ? null : requestBodyExample(op.requestBody, bodySchema as SchemaObject | undefined, swaggerDoc);
  const respExamples = isOas31 || isOas32 ? [] : responseExamples(op.responses, swaggerDoc);
  const oas31RequestExample = oas31Examples?.request;
  const renderOas31Example = (selection: NonNullable<typeof oas31RequestExample>) => {
    const code =
      selection.result.status === 'value'
        ? formatSchemaExampleValue(selection.result.value, selection.mediaType)
        : null;
    return (
      <Space orientation="vertical" size={8} style={{ width: '100%' }}>
        <SchemaExampleNotice result={selection.result} />
        {code !== null && (
          <CodeBlock
            code={code}
            onCopy={() =>
              copyToClipboard(
                code,
                () => message.success(t('apiDoc.example.copied')),
                () => message.error(t('apiDoc.copy.failed')),
              )
            }
          />
        )}
      </Space>
    );
  };
  const responseOverviewVisibility = resolveResponseOverviewVisibility(settings.enableResponseCode, responses.length);
  const authors = operationAuthors(op);
  const parameterExampleGroups32 = isOas32 ? exampleGroups32.filter((group) => group.startsWith('parameter:')) : [];
  const hasRequestParametersSection = parameters.length > 0 || parameterExampleGroups32.length > 0;
  const hasRequestBodyDetail =
    bodySchema !== undefined ||
    requestExample !== null ||
    oas31RequestExample !== undefined ||
    (Boolean(op.requestBody) && showDelayedExampleLoading) ||
    (isOas32 && exampleCatalog32.bodies.length > 0);
  const hasRequestBodySection = Boolean(op.requestBody) || hasRequestBodyDetail;

  return (
    <OperationModeLayout activeKey="doc">
      <div className="knife4j-operation-heading">
        <Title level={4} style={{ margin: 0 }}>
          {op.summary ?? operation.path}
        </Title>
        <Space wrap>
          <CopyOperationMarkdown document={swaggerDoc} operation={operation} />
          <Button size="small" icon={<CopyOutlined />} onClick={handleCopyUrl}>
            {t('apiDoc.copy.url')}
          </Button>
        </Space>
      </div>

      {(operation.source === 'callback' || operation.source === 'component') && (
        <Alert type="info" showIcon title={t('apiDoc.definition.readOnly')} style={{ marginBottom: 8 }} />
      )}
      {operation.source === 'link' && (
        <Alert
          type="info"
          showIcon
          title={t('apiDoc.link.readOnly')}
          description={`${operation.identity?.ownerRetrievalUri ?? ''}${operation.identity?.operationPointer ?? ''}`}
          style={{ marginBottom: 8 }}
        />
      )}
      {operation.source === 'webhook' && (
        <Alert type="info" showIcon title={t('apiDoc.webhook.readOnly')} style={{ marginBottom: 8 }} />
      )}

      {responseLinks.length > 0 && (
        <Space wrap style={{ marginBottom: 8 }}>
          <Text>Links:</Text>
          {responseLinks.map((link) =>
            link.target.status === 'resolved' ? (
              <Button
                key={link.name}
                size="small"
                onClick={() => {
                  if (link.target.status === 'resolved')
                    navigate(`/${encodeURIComponent(activeGroup.value)}/${link.target.operation.key}/doc`);
                }}
              >
                {link.name}: {operationHttpMethod(link.target.operation)} {link.target.operation.path}
              </Button>
            ) : (
              <Text key={link.name} type="secondary">
                {link.name}: {t('apiDoc.link.unavailable', { status: link.target.status })}
              </Text>
            ),
          )}
        </Space>
      )}
      {registeredResponses?.some((response) => response.unavailable) && (
        <Alert
          type="warning"
          showIcon
          title={t('apiDebug.responseSchemaValidation.referenceUnavailable')}
          style={{ marginBottom: 8 }}
        />
      )}

      <div className="knife4j-endpoint-bar">
        <HttpMethodBadge method={method} size="md" preserveCase />
        {operation.source === 'webhook' && <Tag color="purple">WEBHOOK</Tag>}
        <code className="knife4j-endpoint-path">{operation.path}</code>
        {op.deprecated && <Tag color="red">{t('apiDoc.deprecated')}</Tag>}
        {authors.length > 0 && (
          <Space size={4} wrap style={{ minWidth: 0, marginLeft: 'auto' }}>
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              {t('apiDoc.author')}
            </Text>
            {authors.map((author, index) => (
              <Tag
                key={`${author}-${index}`}
                color="geekblue"
                style={{
                  marginInlineEnd: 0,
                  maxWidth: 280,
                  overflowWrap: 'anywhere',
                  whiteSpace: 'normal',
                }}
                title={author}
              >
                {author}
              </Tag>
            ))}
          </Space>
        )}
      </div>
      {op.description && (
        <div className="knife4j-operation-description">
          <Markdown source={op.description} preserveLineBreaks />
        </div>
      )}

      {relatedModelNames.length > 0 && (
        <Space size={6} wrap style={{ marginTop: 4, marginBottom: 8 }}>
          <Text type="secondary">{t('apiDoc.relatedModels')}</Text>
          {relatedModelNames.map((name) => (
            <SchemaTypeLink
              key={name}
              node={{
                name: '',
                type: 'object',
                required: false,
                refName: name,
              }}
            />
          ))}
        </Space>
      )}

      {projectionNotice && (
        <Alert
          showIcon
          type={projectionNotice.type}
          title={projectionNotice.title}
          description={projectionNotice.description}
          style={{ marginTop: 8, marginBottom: 8 }}
        />
      )}

      {hasRequestParametersSection && (
        <>
          <Title level={5} className="knife4j-operation-section-title">
            {t('apiDoc.requestParams')}
          </Title>
          <Table<ParamRow>
            columns={paramColumns}
            dataSource={parameters}
            pagination={false}
            size="small"
            bordered
            locale={{ emptyText: t('apiDoc.noParams') }}
          />

          {parameterExampleGroups32.length > 0 && (
            <Tabs
              size="small"
              items={parameterExampleGroups32.map((group) => ({
                key: group,
                label: group.slice(10),
                children: renderExample32(group),
              }))}
            />
          )}
        </>
      )}

      {hasRequestBodySection && (
        <>
          <Title level={5} className="knife4j-operation-section-title">
            {t('apiDoc.requestBody')}
          </Title>
          {op.requestBody?.description && (
            <div className="knife4j-operation-description" style={{ marginBottom: 8 }}>
              <Markdown source={op.requestBody.description} preserveLineBreaks />
            </div>
          )}
          {hasRequestBodyDetail ? (
            <Tabs
              size="small"
              items={[
                {
                  key: 'schema',
                  label: t('apiDoc.tab.schema'),
                  children: (
                    <>
                      <SchemaDiscriminatorPanel
                        metadata={bodyDiscriminator}
                        snapshot={snapshot32}
                        session={schemaEngine.status === 'ready' ? schemaEngine.session : undefined}
                        operationToken={operation.identity?.identity ?? operation.key}
                      />
                      <SchemaFieldTable
                        fields={bodyFieldsWithDiscriminator}
                        emptyText={t('apiDoc.body.notExpandable')}
                      />
                    </>
                  ),
                },
                ...exampleGroups32
                  .filter((group) => group.startsWith('body:'))
                  .map((group) => ({
                    key: group,
                    label: `${t('apiDoc.tab.requestExample')} ${group.slice(5)}`,
                    children: renderExample32(group),
                  })),
                ...(isOas31 && oas31RequestExample
                  ? [
                      {
                        key: 'example',
                        label: t('apiDoc.tab.requestExample'),
                        children: renderOas31Example(oas31RequestExample),
                      },
                    ]
                  : isOas31 && showDelayedExampleLoading && op.requestBody
                    ? [
                        {
                          key: 'example',
                          label: t('apiDoc.tab.requestExample'),
                          children: (
                            <Alert
                              type="info"
                              showIcon
                              title={t('schema.example.loading.title')}
                              description={t('schema.example.loading.description')}
                            />
                          ),
                        },
                      ]
                    : requestExample !== null
                      ? [
                          {
                            key: 'example',
                            label: t('apiDoc.tab.requestExample'),
                            children: (
                              <CodeBlock
                                code={requestExample}
                                onCopy={() =>
                                  copyToClipboard(
                                    requestExample,
                                    () => message.success(t('apiDoc.example.copied')),
                                    () => message.error(t('apiDoc.copy.failed')),
                                  )
                                }
                              />
                            ),
                          },
                        ]
                      : []),
              ]}
            />
          ) : (
            <SchemaFieldTable fields={[]} emptyText={t('apiDoc.noBody')} />
          )}
        </>
      )}

      <Title level={5} className="knife4j-operation-section-title">
        {t('apiDoc.responseStructure')}
      </Title>
      <Tabs
        size="small"
        items={[
          {
            key: 'schema',
            label: t('apiDoc.tab.schema'),
            children: (
              <div>
                {responses.length === 0 ? (
                  <SchemaFieldTable fields={[]} emptyText={t('apiDoc.noResponse')} />
                ) : (
                  responses.map((row) => {
                    const color = row.statusCode.startsWith('2')
                      ? 'success'
                      : row.statusCode.startsWith('4')
                        ? 'warning'
                        : 'error';
                    const fields =
                      row.schema === undefined
                        ? []
                        : (schemaView.fieldsByRegion[responseSchemaRegionKey(row.key)] ?? []);
                    const metadata = responseDiscriminators.get(row.key);
                    const tableFields = metadata ? attachDiscriminatorMappingFields(fields, metadata) : fields;
                    return (
                      <div key={row.key} style={{ marginBottom: 16 }}>
                        {(responseOverviewVisibility.showStatusCode || responseOverviewVisibility.showDetails) && (
                          <Space size={8} wrap style={{ marginBottom: 6 }}>
                            {responseOverviewVisibility.showStatusCode && <Tag color={color}>{row.statusCode}</Tag>}
                            {responseOverviewVisibility.showDetails && (
                              <>
                                {row.summary && <Text strong>{row.summary}</Text>}
                                {row.description && (
                                  <DescriptionText type="secondary" style={{ fontSize: 13 }}>
                                    {row.description}
                                  </DescriptionText>
                                )}
                                {row.typeSchema !== undefined && (
                                  <SchemaTypeLink node={schemaToTypeNode(row.typeSchema)} />
                                )}
                                {row.mediaType && <Tag>{row.mediaType}</Tag>}
                              </>
                            )}
                          </Space>
                        )}
                        {row.unavailable ? (
                          <Alert
                            type="warning"
                            showIcon
                            title={t('oas32.responseUnavailable', { status: row.statusCode })}
                          />
                        ) : (
                          <>
                            <SchemaDiscriminatorPanel
                              metadata={metadata}
                              snapshot={snapshot32}
                              session={schemaEngine.status === 'ready' ? schemaEngine.session : undefined}
                              direction="response"
                              operationToken={`${operation.identity?.identity ?? operation.key}:${row.statusCode}`}
                            />
                            <SchemaFieldTable fields={tableFields} emptyText={t('apiDoc.response.notExpandable')} />
                          </>
                        )}
                        {row.headers.length > 0 && (
                          <div style={{ marginTop: 12 }}>
                            <Text strong>{t('apiDebug.response.headers')}</Text>
                            <Table
                              columns={responseHeaderColumns}
                              dataSource={row.headers}
                              pagination={false}
                              size="small"
                              bordered
                              style={{ marginTop: 6 }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ),
          },
          ...exampleGroups32
            .filter((group) => group.startsWith('response:'))
            .map((group) => ({
              key: group,
              label: `${t('apiDoc.tab.responseExample')} ${group.slice(9)}`,
              children: renderExample32(group),
            })),
          ...(isOas31
            ? (oas31Examples?.responses ?? []).map((selection) => ({
                key: `resp-${selection.statusCode}`,
                label: `${t('apiDoc.tab.responseExample')} ${selection.statusCode}`,
                children: renderOas31Example(selection),
              }))
            : respExamples.map(({ statusCode, example }) => ({
                key: `resp-${statusCode}`,
                label: `${t('apiDoc.tab.responseExample')} ${statusCode}`,
                children: (
                  <CodeBlock
                    code={example}
                    onCopy={() =>
                      copyToClipboard(
                        example,
                        () => message.success(t('apiDoc.example.copied')),
                        () => message.error(t('apiDoc.copy.failed')),
                      )
                    }
                  />
                ),
              }))),
        ]}
      />
    </OperationModeLayout>
  );
}
