/**
 * Knife4j API Client
 * 负责拉取 group 列表和 api-docs 文档
 */

import {
  OPENAPI_HTTP_METHODS,
  getOpenApiSpecificationFeatures,
  collectOas31DocumentDiagnostics,
  collectOas32DocumentDiagnostics,
  isOpenApi31Version,
  resolveLocalJsonPointer,
  resolvePathItemOperation,
  type OpenApiDocumentDiagnostic as Oas31DocumentDiagnostic,
  type OpenApiHttpMethod,
  type OperationEnumerationLimits,
  type OperationEnumerationDiagnostic,
  isRecord,
} from 'knife4j-core';

import type {
  SwaggerDoc,
  SwaggerInfo,
  SwaggerGroup,
  MenuTag,
  MenuOperation,
  SwaggerUiConfig,
  Knife4jRuntimeConfig,
  OperationObject,
  PathItemObject,
} from '../types/swagger';
import type { LocalizedMessage } from '../types/i18n';
import { enumerateRegistryOperations } from '../schema/operationRegistry';
import type { ResourceGraphSnapshot } from '../schema/externalResourceGraph';
import { fetchWithAcceptLanguage } from './acceptLanguage';
import { buildRouteProxyHeaders } from './routeProxyHeader';

const KNIFE4J_ORDER_EXTENSION = 'x-order';
/** Java @ApiSupport.order() 默认未配置哨兵值（Integer.MAX_VALUE），视为未显式指定 x-order */
const JAVA_INT_MAX_ORDER_SENTINEL = 2147483647;
const DEFAULT_SWAGGER_INFO: SwaggerInfo = { title: 'API Docs', version: '' };

export interface SwaggerDocFetchResult {
  doc: SwaggerDoc | null;
  error: LocalizedMessage | null;
  diagnostics: Oas31DocumentDiagnostic[];
}

export interface LanguageAwareRequestOptions {
  preferredLanguage?: string;
}

export interface SwaggerDocRequestOptions extends LanguageAwareRequestOptions {
  routeHeader?: string;
}

/** HTTP method 在 swagger-ui 'method' sorter 下的固定顺序 */
const METHOD_ORDER: Record<string, number> = Object.fromEntries(
  OPENAPI_HTTP_METHODS.map((method, index) => [method, index]),
);

/** tag 排序策略 */
export type TagsSorter = 'alpha' | 'preserve';
/** operation 排序策略 */
export type OperationsSorter = 'alpha' | 'method' | 'preserve';

/**
 * 拉取 springdoc / swagger-ui 的聚合配置：`/v3/api-docs/swagger-config`。
 * 返回 `null` 表示端点不存在或返回异常（例如 springfox 场景）。
 *
 * 当用户自定义 `springdoc.api-docs.path` 时，默认 swagger-config 会移动到新路径；
 * 此时读取 Knife4j runtime config `/knife4j/config` 来发现实际 swagger-config URL。
 */
export async function fetchSwaggerUiConfig(options: LanguageAwareRequestOptions = {}): Promise<SwaggerUiConfig | null> {
  const defaultConfig = await fetchSwaggerUiConfigFrom('v3/api-docs/swagger-config', options);
  if (defaultConfig) {
    return defaultConfig;
  }

  try {
    const res = await fetchWithAcceptLanguage('knife4j/config', options.preferredLanguage);
    if (!res.ok) return null;
    const discovery = (await res.json()) as Knife4jRuntimeConfig;
    const swaggerConfigUrl = discovery.openapi?.swaggerConfigUrl;
    if (typeof swaggerConfigUrl !== 'string' || swaggerConfigUrl.length === 0) {
      return null;
    }
    return fetchSwaggerUiConfigFrom(swaggerConfigUrl, options);
  } catch (_) {
    return null;
  }
}

async function fetchSwaggerUiConfigFrom(
  url: string,
  options: LanguageAwareRequestOptions,
): Promise<SwaggerUiConfig | null> {
  try {
    const res = await fetchWithAcceptLanguage(url, options.preferredLanguage);
    if (!res.ok) return null;
    return (await res.json()) as SwaggerUiConfig;
  } catch (_) {
    return null;
  }
}

/**
 * 从已获取的 SwaggerUiConfig 解析 group 列表。
 * - 有 `urls` → 多文档场景
 * - 有 `url` → 单文档场景
 * - 否则 → 单文档，固定使用 `v3/api-docs`
 */
export function parseGroupsFromConfig(config: SwaggerUiConfig): SwaggerGroup[] {
  if (config.urls && Array.isArray(config.urls) && config.urls.length > 0) {
    return config.urls.map((u) => ({
      name: u.name,
      url: u.url,
      ...(u.location ? { location: u.location } : {}),
      ...(u.swaggerVersion ? { swaggerVersion: u.swaggerVersion } : {}),
      ...(typeof u.contextPath === 'string' ? { contextPath: u.contextPath } : {}),
      ...(typeof u.header === 'string' ? { header: u.header } : {}),
    }));
  }
  if (typeof config.url === 'string' && config.url.length > 0) {
    return [{ name: 'default', url: config.url }];
  }
  return [{ name: 'default', url: 'v3/api-docs' }];
}

export function isOpenApi3Document(doc: SwaggerDoc): boolean {
  return typeof doc.openapi === 'string' && /^3\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?$/.test(doc.openapi);
}

/** 拉取 group 列表（兼容 springfox / springdoc） */
export async function fetchGroups(options: LanguageAwareRequestOptions = {}): Promise<SwaggerGroup[]> {
  // 优先尝试 springdoc: v3/api-docs/swagger-config
  const config = await fetchSwaggerUiConfig(options);
  if (config) {
    return parseGroupsFromConfig(config);
  }

  // fallback: springfox swagger-resources
  try {
    const res = await fetchWithAcceptLanguage('swagger-resources', options.preferredLanguage);
    if (res.ok) {
      const data: Array<{ name: string; location: string; swaggerVersion?: string; header?: string }> =
        await res.json();
      return data.map((g) => ({
        name: g.name,
        url: g.location,
        location: g.location,
        swaggerVersion: g.swaggerVersion,
        ...(typeof g.header === 'string' ? { header: g.header } : {}),
      }));
    }
  } catch (_) {
    /* ignore */
  }

  return [];
}

/** 拉取指定 group 的 api-docs，并返回可展示的诊断信息 */
export async function fetchSwaggerDocResult(
  url: string,
  options: SwaggerDocRequestOptions = {},
): Promise<SwaggerDocFetchResult> {
  try {
    const res = await fetchWithAcceptLanguage(
      url,
      options.preferredLanguage,
      buildRouteProxyHeaders(options.routeHeader),
    );
    if (!res.ok) {
      return { doc: null, error: { key: 'error.apiDocs.http', values: { status: res.status } }, diagnostics: [] };
    }
    const text = await res.text();
    return normalizeSwaggerDocResponse(text);
  } catch (_) {
    return { doc: null, error: { key: 'error.apiDocs.load' }, diagnostics: [] };
  }
}

/** 拉取指定 group 的 api-docs */
export async function fetchSwaggerDoc(url: string, options: SwaggerDocRequestOptions = {}): Promise<SwaggerDoc | null> {
  const result = await fetchSwaggerDocResult(url, options);
  return result.doc;
}

function normalizeSwaggerDocResponse(text: string): SwaggerDocFetchResult {
  let payload: unknown;

  try {
    payload = JSON.parse(text);
  } catch (_) {
    if (isBase64EncodedJson(text)) {
      return { doc: null, error: base64ApiDocsError(), diagnostics: [] };
    }
    return { doc: null, error: { key: 'error.apiDocs.invalidJson' }, diagnostics: [] };
  }

  if (typeof payload === 'string') {
    if (isBase64EncodedJson(payload)) {
      return { doc: null, error: base64ApiDocsError(), diagnostics: [] };
    }
    return { doc: null, error: { key: 'error.apiDocs.stringPayload' }, diagnostics: [] };
  }

  if (!isSwaggerDocLike(payload)) {
    return { doc: null, error: { key: 'error.apiDocs.invalidObject' }, diagnostics: [] };
  }

  return {
    doc: normalizeSwaggerDoc(payload),
    error: null,
    diagnostics:
      getOpenApiSpecificationFeatures(payload.openapi)?.family === '3.2'
        ? collectOas32DocumentDiagnostics(payload)
        : collectOas31DocumentDiagnostics(payload),
  };
}

function normalizeSwaggerDoc(doc: Record<string, unknown>): SwaggerDoc {
  return {
    ...doc,
    info: normalizeSwaggerInfo(doc.info),
    paths: isRecord(doc.paths) ? doc.paths : {},
  } as SwaggerDoc;
}

function normalizeSwaggerInfo(value: unknown): SwaggerInfo {
  if (!isRecord(value)) {
    return { ...DEFAULT_SWAGGER_INFO };
  }

  const title = typeof value.title === 'string' ? value.title : DEFAULT_SWAGGER_INFO.title;
  const version =
    typeof value.version === 'string' || typeof value.version === 'number'
      ? String(value.version)
      : DEFAULT_SWAGGER_INFO.version;

  return { ...value, title, version } as SwaggerInfo;
}

function isSwaggerDocLike(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && (typeof value.openapi === 'string' || typeof value.swagger === 'string');
}

function isBase64EncodedJson(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length % 4 === 1) return false;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed)) return false;

  try {
    const padded = trimmed.padEnd(trimmed.length + ((4 - (trimmed.length % 4)) % 4), '=');
    const decoded = atob(padded).trim();
    return decoded.startsWith('{') && (decoded.includes('"openapi"') || decoded.includes('"swagger"'));
  } catch (_) {
    return false;
  }
}

function base64ApiDocsError(): LocalizedMessage {
  return { key: 'error.apiDocs.base64' };
}

/** 将外部传入的字符串归一化为 TagsSorter；无法识别的值一律视为 'preserve'（保持原序） */
export function normalizeTagsSorter(value: unknown): TagsSorter {
  return value === 'alpha' ? 'alpha' : 'preserve';
}

/** 将外部传入的字符串归一化为 OperationsSorter */
export function normalizeOperationsSorter(value: unknown): OperationsSorter {
  if (value === 'alpha') return 'alpha';
  if (value === 'method') return 'method';
  return 'preserve';
}

/** 排序选项（供 parseMenuTags 使用） */
export interface MenuSortOptions {
  operationLimits?: Partial<OperationEnumerationLimits>;
  onOperationLimit?: (diagnostic: OperationEnumerationDiagnostic) => void;
  tagsSorter?: TagsSorter;
  operationsSorter?: OperationsSorter;
  /** 用户在个性化设置中显式选择分组排序（非 'auto'）时为 true，此时跳过 tag x-order */
  overrideTagOrder?: boolean;
  /** 用户在个性化设置中显式选择接口排序（非 'auto'）时为 true，此时跳过 operation x-order */
  overrideOperationOrder?: boolean;
  filterMultipartApis?: boolean;
  filterMultipartApiMethodType?: string;
  retrievalUri?: string;
  resourceSnapshot?: ResourceGraphSnapshot;
}

interface ParsedOperation {
  path: string;
  method: string;
  identity?: MenuOperation['identity'];
  enumerationLimited?: boolean;
  resourceSnapshot?: ResourceGraphSnapshot;
  operation: OperationObject;
  tags: string[];
  source: NonNullable<MenuOperation['source']>;
}

function resolveLegacyPathItem(document: SwaggerDoc, value: unknown): PathItemObject | null {
  if (!isRecord(value)) return null;
  let current = value as PathItemObject;
  const seenRefs = new Set<string>();

  for (let depth = 0; typeof current.$ref === 'string' && depth < 10; depth++) {
    if (seenRefs.has(current.$ref)) return null;
    seenRefs.add(current.$ref);
    const target = resolveLocalJsonPointer(document as unknown as Record<string, unknown>, current.$ref);
    if (!target.found || !isRecord(target.value)) return null;
    current = target.value as PathItemObject;
  }
  return typeof current.$ref === 'string' ? null : current;
}

function resolveMenuOperation(
  document: SwaggerDoc,
  pathItem: unknown,
  method: OpenApiHttpMethod,
): OperationObject | null {
  if (isOpenApi31Version(document.openapi)) {
    return (resolvePathItemOperation(pathItem, method, document as unknown as Record<string, unknown>)?.operation ??
      null) as OperationObject | null;
  }
  return resolveLegacyPathItem(document, pathItem)?.[method] ?? null;
}

function oas32RouteSegment(value: string): string {
  return `oas32:${Array.from(new TextEncoder().encode(value), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

function defaultOperationRouteId(operation: ParsedOperation): string {
  // Router handles percent/slash escapes before params; keep both 3.2 identity segments opaque.
  if (operation.identity) return oas32RouteSegment(operation.identity.identity);
  const { path, method, source } = operation;
  return source === 'webhook'
    ? `webhook:${operation.operation.operationId ?? `${method}:${path}`}`
    : (operation.operation.operationId ?? path);
}

function sortOperations(ops: MenuOperation[], sorter: OperationsSorter): MenuOperation[] {
  if (sorter === 'preserve') return ops;
  const sorted = [...ops];
  if (sorter === 'alpha') {
    sorted.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
  } else if (sorter === 'method') {
    sorted.sort((a, b) => {
      const ma =
        a.identity?.methodSource === 'additional'
          ? 99
          : (METHOD_ORDER[a.method.toLowerCase()] ?? (a.method === 'QUERY' ? 8 : 99));
      const mb =
        b.identity?.methodSource === 'additional'
          ? 99
          : (METHOD_ORDER[b.method.toLowerCase()] ?? (b.method === 'QUERY' ? 8 : 99));
      if (ma !== mb) return ma - mb;
      return a.path.localeCompare(b.path) || a.method.localeCompare(b.method);
    });
  }
  return sorted;
}

function parseKnife4jOrder(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value === JAVA_INT_MAX_ORDER_SENTINEL ? null : value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const order = Number(value);
    return Number.isFinite(order) && order !== JAVA_INT_MAX_ORDER_SENTINEL ? order : null;
  }
  return null;
}

function sortByKnife4jOrder<T>(items: T[], getOrder: (item: T) => unknown): T[] | null {
  const indexed = items.map((item, index) => ({
    item,
    index,
    order: parseKnife4jOrder(getOrder(item)),
  }));

  if (!indexed.some((entry) => entry.order !== null)) {
    return null;
  }

  return indexed
    .sort((a, b) => {
      if (a.order !== null && b.order !== null && a.order !== b.order) {
        return a.order - b.order;
      }
      if (a.order !== null && b.order === null) return -1;
      if (a.order === null && b.order !== null) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

function normalizeHttpMethod(value: unknown): OpenApiHttpMethod | null {
  if (typeof value !== 'string') return null;
  const method = value.trim().toLowerCase();
  return (OPENAPI_HTTP_METHODS as readonly string[]).includes(method) ? (method as OpenApiHttpMethod) : null;
}

function filterMultipartOperations(operations: ParsedOperation[], methodType: string | undefined): ParsedOperation[] {
  if (operations.some((operation) => operation.identity)) return operations;
  const preferredMethod = normalizeHttpMethod(methodType) ?? 'post';
  const operationsByPath = new Map<string, ParsedOperation[]>();

  operations.forEach((operation) => {
    const samePathOperations = operationsByPath.get(operation.path);
    if (samePathOperations) {
      samePathOperations.push(operation);
    } else {
      operationsByPath.set(operation.path, [operation]);
    }
  });

  return Array.from(operationsByPath.values()).flatMap((samePathOperations) => {
    if (samePathOperations.length <= 1) return samePathOperations;
    return [samePathOperations.find((operation) => operation.method === preferredMethod) ?? samePathOperations[0]];
  });
}

/** 将 SwaggerDoc 解析为侧边栏菜单结构 */
export function parseMenuTags(doc: SwaggerDoc, options: MenuSortOptions = {}): MenuTag[] {
  const tagsSorter = options.tagsSorter ?? 'preserve';
  const operationsSorter = options.operationsSorter ?? 'preserve';
  const overrideTagOrder = options.overrideTagOrder ?? false;
  const overrideOperationOrder = options.overrideOperationOrder ?? false;
  const filterMultipartApis = options.filterMultipartApis ?? false;

  const tagMap = new Map<string, MenuTag>();
  const tagOrders = new Map<string, unknown>();
  const parsedOperations: ParsedOperation[] = [];

  // 初始化 tag 列表（保持 doc.tags 原始顺序）
  const declaredTags = Array.isArray(doc.tags) ? doc.tags : [];
  declaredTags.forEach((t) => {
    if (!isRecord(t) || typeof t.name !== 'string') return;
    tagOrders.set(t.name, t[KNIFE4J_ORDER_EXTENSION]);
    tagMap.set(t.name, {
      tag: t.name,
      description: typeof t.description === 'string' ? t.description : undefined,
      operations: [],
    });
  });

  if (getOpenApiSpecificationFeatures(doc.openapi)?.family === '3.2') {
    let registry: ReturnType<typeof enumerateRegistryOperations>;
    try {
      registry = enumerateRegistryOperations(
        doc,
        options.retrievalUri,
        options.resourceSnapshot,
        options.operationLimits,
      );
    } catch {
      return Array.from(tagMap.values());
    }
    if (registry.diagnostic) options.onOperationLimit?.(registry.diagnostic);
    const mounted = new Set(
      registry.operations
        .filter((operation) => operation.source !== 'component' && operation.source !== 'link')
        .map((operation) => JSON.stringify([operation.ownerRetrievalUri, operation.operationPointer])),
    );
    for (const identity of registry.operations) {
      if (
        identity.source === 'component' &&
        mounted.has(JSON.stringify([identity.ownerRetrievalUri, identity.operationPointer]))
      )
        continue;
      const operation = identity.operation as OperationObject;
      parsedOperations.push({
        path: identity.path,
        method: identity.method,
        operation,
        tags: operation.tags?.length
          ? operation.tags
          : [identity.source === 'path' ? 'default' : `${identity.source}s`],
        source: identity.source,
        identity,
        enumerationLimited: Boolean(registry.diagnostic),
        resourceSnapshot: registry.snapshot,
      });
    }
  } else {
    Object.entries(isRecord(doc.paths) ? doc.paths : {}).forEach(([path, rawPathItem]) => {
      if (!path.startsWith('/')) return;
      OPENAPI_HTTP_METHODS.forEach((method) => {
        const op = resolveMenuOperation(doc, rawPathItem, method);
        if (!op) return;

        const tags = op.tags?.length ? op.tags : ['default'];
        parsedOperations.push({ path, method, operation: op, tags, source: 'path' });
      });
    });

    Object.entries(isRecord(doc.webhooks) ? doc.webhooks : {}).forEach(([name, rawPathItem]) => {
      OPENAPI_HTTP_METHODS.forEach((method) => {
        const op = resolveMenuOperation(doc, rawPathItem, method);
        if (!op) return;
        const tags = op.tags?.length ? op.tags : ['webhooks'];
        parsedOperations.push({ path: name, method, operation: op, tags, source: 'webhook' });
      });
    });
  }

  const visibleOperations = filterMultipartApis
    ? [
        ...filterMultipartOperations(
          parsedOperations.filter((operation) => operation.source === 'path'),
          options.filterMultipartApiMethodType,
        ),
        ...parsedOperations.filter((operation) => operation.source !== 'path'),
      ]
    : parsedOperations;

  const routeCandidateCounts = new Map<string, number>();
  visibleOperations.forEach((parsedOperation) => {
    const routeCandidate = defaultOperationRouteId(parsedOperation);
    const { tags } = parsedOperation;
    tags.forEach((tag) => {
      const key = `${tag}\u0000${routeCandidate}`;
      routeCandidateCounts.set(key, (routeCandidateCounts.get(key) ?? 0) + 1);
    });
  });

  const reservedUniqueRouteIds = new Map<string, Set<string>>();
  routeCandidateCounts.forEach((count, key) => {
    if (count !== 1) return;
    const separator = key.indexOf('\u0000');
    const tag = key.slice(0, separator);
    const routeId = key.slice(separator + 1);
    const reserved = reservedUniqueRouteIds.get(tag) ?? new Set<string>();
    reserved.add(routeId);
    reservedUniqueRouteIds.set(tag, reserved);
  });
  const usedRouteIds = new Map<string, Set<string>>();

  visibleOperations.forEach((parsedOperation) => {
    const { path, method, operation, tags, source } = parsedOperation;
    tags.forEach((tag) => {
      if (!tagMap.has(tag)) {
        tagMap.set(tag, { tag, operations: [] });
      }
      const routeCandidate = defaultOperationRouteId(parsedOperation);
      const used = usedRouteIds.get(tag) ?? new Set<string>();
      let routeId = routeCandidate;
      if ((routeCandidateCounts.get(`${tag}\u0000${routeCandidate}`) ?? 0) > 1 || used.has(routeCandidate)) {
        const fallback =
          source === 'path' && !operation.operationId ? `${method}:${path}` : `${source}:${method}:${path}`;
        const reserved = reservedUniqueRouteIds.get(tag);
        routeId = fallback;
        let suffix = 2;
        while (used.has(routeId) || reserved?.has(routeId)) {
          routeId = `${fallback}:${suffix++}`;
        }
      }
      used.add(routeId);
      usedRouteIds.set(tag, used);
      const routeTag = parsedOperation.identity ? oas32RouteSegment(tag) : tag;
      if (parsedOperation.identity) tagMap.get(tag)!.routeId = routeTag;
      const menuOp: MenuOperation = {
        key: `${encodeURIComponent(routeTag)}/${encodeURIComponent(routeId)}`,
        path,
        method,
        summary: operation.summary ?? path,
        operationId: operation.operationId,
        deprecated: operation.deprecated,
        operation,
        source,
        routeId,
        ...(parsedOperation.identity
          ? {
              identity: parsedOperation.identity,
              resourceSnapshot: parsedOperation.resourceSnapshot,
              enumerationLimited: parsedOperation.enumerationLimited,
            }
          : {}),
      };
      tagMap.get(tag)!.operations.push(menuOp);
    });
  });

  let tags = Array.from(tagMap.values());

  // 先按生效的 operationsSorter 建立基底顺序；未显式覆盖时再执行 x-order 稳定排序，
  // 使显式不同 x-order 仍优先，而同值平局（如继承自 @ApiSupport.order）及未标注项回落到 sorter。
  tags = tags.map((t) => {
    const baseOperations =
      operationsSorter !== 'preserve' ? sortOperations(t.operations, operationsSorter) : t.operations;
    if (!overrideOperationOrder) {
      const orderedOperations = sortByKnife4jOrder(baseOperations, (op) => op.operation[KNIFE4J_ORDER_EXTENSION]);
      if (orderedOperations) {
        return { ...t, operations: orderedOperations };
      }
    }
    return baseOperations === t.operations ? t : { ...t, operations: baseOperations };
  });

  // 先按生效的 tagsSorter 建立基底顺序；未显式覆盖时再执行 x-order 稳定排序。
  if (tagsSorter === 'alpha') {
    tags = [...tags].sort((a, b) => a.tag.localeCompare(b.tag));
  }
  if (!overrideTagOrder) {
    const orderedTags = sortByKnife4jOrder(tags, (t) => tagOrders.get(t.tag));
    if (orderedTags) {
      tags = orderedTags;
    }
  }

  return tags;
}

/** 获取 components.schemas（OAS3）或 definitions（OAS2） */
export function getSchemas(doc: SwaggerDoc): Record<string, import('../types/swagger').SchemaObject> {
  return doc.components?.schemas ?? doc.definitions ?? {};
}
