/**
 * 调试模型统一类型定义
 *
 * 设计原则：
 * - 兼容 OAS2（parameters[].in=body/formData + type/format）和 OAS3（requestBody + schema）
 * - 调用方不感知规范差异
 * - 纯数据，无框架依赖、无浏览器 API
 */

import type { Oas32ParameterCollection, Oas32ParameterInput, Oas32ParameterPlan } from './oas32ParameterTypes';

// ─── 参数模型 ─────────────────────────────────────────

/** 参数位置（统一 OAS2 + OAS3） */
export type ParamIn = 'path' | 'query' | 'header' | 'cookie';

/** JSON value produced from an OAS 3.1 parameter editor before schema evaluation. */
export type ParameterInstance =
  null | string | number | boolean | ParameterInstance[] | { [key: string]: ParameterInstance };

/** OAS 3.1 Parameter Object serialization selected by the document. */
export type Oas31ParameterSerialization =
  | {
      readonly kind: 'schema';
      readonly style: string;
      readonly explode: boolean;
      readonly allowReserved: boolean;
    }
  | {
      readonly kind: 'content';
      readonly mediaType: string;
    };

/** A document-level Parameter Object error that prevents safe request construction. */
export interface ParameterDocumentDiagnostic {
  readonly key: string;
  readonly name: string;
  readonly in: ParamIn;
  readonly code:
    | 'SCHEMA_CONTENT_CONFLICT'
    | 'PARAMETER_ENCODING_MISSING'
    | 'CONTENT_CARDINALITY'
    | 'CONTENT_STYLE_CONFLICT'
    | 'UNSUPPORTED_CONTENT_TYPE'
    | 'UNSUPPORTED_STYLE'
    | 'UNDEFINED_STYLE_COMBINATION';
  readonly message: string;
}

/** 调试参数 — 从 OpenAPI 参数解析后的统一结构 */
export interface DebugParam {
  /** 参数名 */
  name: string;
  /** 参数位置 */
  in: ParamIn;
  /** 是否必填 */
  required: boolean;
  /** 参数描述 */
  description?: string;
  /** 参数类型（string / integer / number / boolean / array / object / file / binary） */
  type: string;
  /** 格式修饰（date-time / int64 / double / binary …） */
  format?: string;
  /** 默认值 */
  default?: unknown;
  /** 示例值 */
  example?: unknown;
  /** 可选枚举值 */
  enum?: unknown[];
  /** 是否已废弃 */
  deprecated?: boolean;
  /** 是否只读（写回时不发） */
  readOnly?: boolean;
  /** 原始 schema 引用（可用于深层字段树展开） */
  schema?: SchemaValue;
  /** 查询参数序列化样式（OAS3 Parameter Object style）。 */
  style?: string;
  /** 查询参数是否展开数组/对象值。 */
  explode?: boolean;
  /** Whether reserved query characters may pass through value expansion. */
  allowReserved?: boolean;
  /** Present only for the OAS 3.1 parameter path; OAS 3.0 and OAS2 stay legacy. */
  parameterSerialization?: Oas31ParameterSerialization;
}

// ─── RequestBody 模型 ─────────────────────────────────

/** requestBody 内容分类 */
export type BodyContentType = 'json' | 'urlencoded' | 'multipart' | 'raw';

/** A document or editor diagnostic produced while planning an OAS 3.1 form body. */
export interface FormBodyDiagnostic {
  readonly code:
    | 'FORM_SCHEMA_NOT_OBJECT'
    | 'ENCODING_PROPERTY_UNKNOWN'
    | 'ENCODING_INVALID'
    | 'UNSUPPORTED_STYLE'
    | 'UNDEFINED_STYLE_COMBINATION'
    | 'CONTENT_TYPE_INVALID'
    | 'CONTENT_TYPE_AMBIGUOUS'
    | 'UNSUPPORTED_CONTENT_TYPE'
    | 'CONTENT_ENCODING_HEADER_CONFLICT'
    | 'HEADER_INVALID'
    | 'HEADER_REQUIRED'
    | 'HEADER_INPUT_INVALID'
    | 'FORM_INPUT_INVALID_JSON'
    | 'FORM_UNSAFE_NUMBER'
    | 'FORM_BODY_REQUIRED'
    | 'FORM_DEPENDENT_REQUIRED'
    | 'FORM_BUDGET_EXCEEDED'
    | 'FILE_REQUIRED'
    | 'FILE_CARDINALITY'
    | 'FILE_MEDIA_TYPE'
    | 'ENCODING_CONFLICT'
    | 'ENCODING_IGNORED'
    | 'POSITIONAL_SCHEMA_REQUIRED'
    | 'HEADER_NOT_ALLOWED'
    | 'NESTING_UNSUPPORTED'
    | 'STREAMING_UNSUPPORTED'
    | 'CONTENT_TYPE_CHOICE_REQUIRED'
    | 'AUTHORED_BOUNDARY_MISMATCH'
    | 'BOUNDARY_INJECTION'
    | 'FORM_DEPTH_EXCEEDED'
    | 'FORMDATA_UNREPRESENTABLE';
  readonly message: string;
  readonly fieldName?: string;
  readonly headerName?: string;
}

/** One Header Object declared under a multipart Encoding Object. */
export interface Oas31FormPartHeader {
  readonly name: string;
  readonly required: boolean;
  readonly description?: string;
  readonly type: string;
  readonly schema?: SchemaValue;
  readonly serialization?: Oas31ParameterSerialization;
  readonly default?: unknown;
  readonly example?: unknown;
}

/** Encoding Object semantics attached to one request-body property. */
export interface Oas31FormFieldEncoding {
  readonly kind: 'content' | 'style';
  readonly contentTypes: readonly string[];
  readonly contentTypeExplicit: boolean;
  readonly style?: string;
  readonly explode?: boolean;
  readonly allowReserved?: boolean;
  readonly headers: readonly Oas31FormPartHeader[];
}

/** OAS 3.1 form editor/serializer model for one Schema property. */
export interface Oas31FormField {
  readonly name: string;
  readonly schema: SchemaValue;
  readonly type: string;
  readonly format?: string;
  readonly required: boolean;
  readonly readOnly: boolean;
  readonly file: boolean;
  readonly multiple: boolean;
  readonly minFiles?: number;
  readonly maxFiles?: number;
  readonly encoding: Oas31FormFieldEncoding;
}

/** OAS 3.2 named or positional multipart/urlencoded editor field. */
export interface Oas32FormField extends Oas31FormField {
  readonly partId: string;
  readonly layout: 'named' | 'positional';
  readonly depth: number;
  readonly itemSchema?: SchemaValue;
  readonly nestedFields?: readonly Oas32FormField[];
  readonly nestedMediaType?: string;
  readonly contentTypeRequiresChoice?: boolean;
  readonly extraItem?: boolean;
}

export interface Oas32FormBodyModel {
  readonly layout: 'named' | 'positional';
  readonly mediaType: string;
  readonly fields: readonly Oas32FormField[];
  readonly extraItemTemplate?: Oas32FormField;
  readonly streaming: boolean;
  readonly schemaAppliesTo: 'complete' | 'items' | 'both';
  readonly diagnostics: readonly FormBodyDiagnostic[];
}

/** OAS 3.1-only analysis kept beside the legacy BodyContent shape. */
export interface Oas31FormBodyModel {
  readonly fields: readonly Oas31FormField[];
  readonly diagnostics: readonly FormBodyDiagnostic[];
}

/** 单个 content-type 对应的 body 结构 */
export interface BodyContent {
  /** 原始 MIME 类型 */
  mediaType: string;
  /** 分类 */
  category: BodyContentType;
  /** 对应的 schema（可能含 $ref，需要 resolveRef 展开） */
  schema?: Record<string, unknown>;
  /** 初始示例值（JSON 字符串，由 schemaExample 生成） */
  exampleValue?: string;
  /** OAS 3.1 未编码的整段二进制请求体，应由调用方以 File/Blob 发送。 */
  binary?: boolean;
  /** multipart 场景中标记哪些字段是 file / binary */
  fileFields?: string[];
  /**
   * `fileFields` 中允许多文件（schema `type:"array"` + `items.format:"binary"`，对应
   * 后端 `MultipartFile[]` / `Flux<FilePart>`）的字段名子集。
   *
   * 之所以用旁路字段而不是把 `fileFields` 改成 `{name, multiple}[]`：`fileFields:
   * string[]` 已被 `requestBuilder.validateRequired` 等外部调用方消费，改变形状会引入
   * 连锁破坏。UI 层只需同时查两张表：字段在 `fileFields` 里即文件字段，在
   * `fileFieldsMultiple` 里即允许多选；否则为单文件（`<Upload multiple={false}>`，
   * FormData 组装时只追加一份）。
   *
   * 上游参考：xiaoymin/knife4j#733；本仓 issue #227、#251。
   */
  fileFieldsMultiple?: string[];
  /**
   * multipart 场景中标记哪些字段的 encoding.contentType = application/json，
   * 这些字段在 UI 中以 JSON 文本框形式提交，发送时作为独立 JSON part 附加。
   */
  jsonFields?: string[];
  /** Present only for OAS 3.1 urlencoded / declared multipart request bodies. */
  oas31Form?: Oas31FormBodyModel;
  /** Present only for OAS 3.2 urlencoded / declared multipart request bodies. */
  oas32Form?: Oas32FormBodyModel;
  /** OAS 3.2 Media Type itemSchema; applies to each sequential item, not the complete payload. */
  itemSchema?: SchemaValue;
}

// ─── OperationDebugModel ──────────────────────────────

/** 从一个 operation 解析出的调试模型 */
export interface OperationDebugModel {
  /** Explicit 3.2 path; the legacy four-location display arrays do not establish collection completeness. */
  oas32Parameters?: Oas32ParameterCollection;
  /** path 参数 */
  pathParams: DebugParam[];
  /** query 参数 */
  queryParams: DebugParam[];
  /** header 参数 */
  headerParams: DebugParam[];
  /** cookie 参数 */
  cookieParams: DebugParam[];
  /** requestBody 内容列表（可能含多种 content-type） */
  bodyContents: BodyContent[];
  /** requestBody 是否必填 */
  bodyRequired: boolean;
  /** Invalid or unsupported OAS 3.1 Parameter Object definitions. */
  parameterDiagnostics?: ParameterDocumentDiagnostic[];
}

// ─── RequestBuilder 输入/输出 ─────────────────────────

/** OAS3 query 对象参数的平铺标量键值映射；null 成员在序列化时按 RFC 6570 省略。 */
export type QueryParamObject = Readonly<Record<string, string | number | boolean | null>>;

/** query 参数值；数组与对象会按 OAS3 query 参数的 style / explode / allowReserved 规则序列化。 */
export type QueryParamValue = string | string[] | QueryParamObject;

/** OAS 3.2 author text, explicitly distinguished from logical editor values. */
export interface SerializedExampleParameter {
  readonly text: string;
  readonly layer: 'parameter' | 'media';
  readonly instance?: ParameterInstance;
}

/** requestBuilder 的用户填写输入 */
export interface DebugFormValues {
  oas32ParameterInputs?: Readonly<Record<string, Oas32ParameterInput>>;
  pathParams: Record<string, string>;
  queryParams: Record<string, QueryParamValue>;
  headerParams: Record<string, string>;
  cookieParams: Record<string, string>;
  /** Raw editor values for declared OAS 3.1 parameters, keyed by `${in}:${name}`. */
  oas31ParameterValues?: Record<string, string>;
  serializedExampleParameters?: Readonly<Record<string, SerializedExampleParameter>>;
  serializedExampleBody?: { readonly mediaType: string; readonly text: string };
  /** 当前选中的 content-type */
  selectedContentType?: string;
  /** body 文本（已序列化，用于 json/raw 模式） */
  body?: string;
  /** 整段二进制请求体所选文件名；二进制内容本身不进入纯数据模型。 */
  binaryBodyFileName?: string;
  /** urlencoded / multipart 字段表单值 { fieldName: value }（纯字符串值） */
  formFields?: Record<string, string>;
  /** 即使值为 `''` 也需要序列化的显式字段名；普通未填写字段仍保持省略。 */
  formFieldNamesToIncludeWhenEmpty?: readonly string[];
  /** multipart 文件字段 { fieldName: File[] } — 由 UI 层处理，不序列化进纯函数 */
  fileFields?: Record<string, unknown>;
  /**
   * multipart 场景中 encoding.contentType=application/json 的字段名列表。
   * 用于 buildCurl 输出 `-F 'field=...;type=application/json'`。
   */
  jsonFields?: string[];
  /** Raw values for Encoding Object Header Objects: field name -> header name -> editor value. */
  formPartHeaders?: Record<string, Record<string, string>>;
  /** Explicit per-part Content-Type chosen by the user; never inferred from filename. */
  formPartContentTypes?: Record<string, string>;
}

/** File metadata consumed by the pure planner without reading file bytes. */
export interface FormFileMetadata {
  readonly name: string;
  readonly type?: string;
  readonly size?: number;
}

export interface FormBodyInputLimits {
  readonly maxFieldBytes?: number;
  readonly maxTotalBytes?: number;
  readonly maxParts?: number;
  readonly maxDepth?: number;
}

export interface SerializeOas31FormBodyInput {
  readonly formFields?: Readonly<Record<string, string>>;
  readonly formFieldNamesToIncludeWhenEmpty?: readonly string[];
  readonly fileFields?: Readonly<Record<string, readonly unknown[]>>;
  readonly partHeaders?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly partContentTypes?: Readonly<Record<string, string>>;
  readonly bodyRequired?: boolean;
  readonly limits?: FormBodyInputLimits;
}

export interface UrlencodedFormEntry {
  readonly sourceField: string;
  readonly name: string;
  readonly value: string;
  readonly encodedName: string;
  readonly encodedValue: string;
}

export interface MultipartTextPart {
  readonly kind: 'text';
  readonly sourceField: string;
  readonly name: string;
  readonly value: string;
  readonly contentType: string;
  readonly headers: Readonly<Record<string, string>>;
}

export interface MultipartFilePart {
  readonly kind: 'file';
  readonly sourceField: string;
  readonly name: string;
  readonly fileIndex: number;
  readonly fileName: string;
  readonly fileSize?: number;
  readonly contentType: string;
  readonly headers: Readonly<Record<string, string>>;
}

export interface MultipartNestedPart {
  readonly kind: 'nested';
  readonly sourceField: string;
  readonly name: string;
  readonly contentType: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly parts: readonly MultipartPart[];
}

export type MultipartPart = MultipartTextPart | MultipartFilePart | MultipartNestedPart;

export type FormBodyEncodingPlan =
  | {
      readonly kind: 'urlencoded';
      readonly body: string;
      readonly entries: readonly UrlencodedFormEntry[];
      readonly instance: Readonly<Record<string, ParameterInstance>>;
      readonly ignoredProperties: readonly string[];
      readonly diagnostics: readonly FormBodyDiagnostic[];
    }
  | {
      readonly kind: 'multipart';
      readonly mediaType: string;
      readonly parts: readonly MultipartPart[];
      readonly instance: Readonly<Record<string, ParameterInstance>>;
      readonly ignoredProperties: readonly string[];
      readonly diagnostics: readonly FormBodyDiagnostic[];
      readonly specFamily?: '3.2';
      readonly wire?: 'parts' | 'authored';
      readonly authoredBody?: string;
      readonly authoredContentType?: string;
    };

/** 全局参数来源 */
export interface GlobalParamValues {
  headers: Record<string, string>;
  queries: Record<string, string>;
}

/** 参数来源标签（用于请求预览中标记优先级） */
export type ParamSource = 'interface' | 'global' | 'auth' | 'application';

/** 请求参数来源映射 */
export interface BuiltRequestSourceMap {
  headers: Record<string, ParamSource>;
  query: Record<string, ParamSource>;
}

/**
 * 单个 securityScheme 的已填写值（按 scheme 类型区分）。
 *
 * - apiKey: `{ type: 'apiKey', in: 'header'|'query'|'cookie', name, value }`
 * - http-bearer: `{ type: 'http', scheme: 'bearer', token }`
 * - http-basic: `{ type: 'http', scheme: 'basic', username, password }`
 * - oauth2: `{ type: 'oauth2', accessToken, tokenType? }`（UI 侧拿到 token 后写回）
 */
export type SchemeValue =
  | {
      type: 'apiKey';
      in: 'header' | 'query' | 'cookie';
      name: string;
      value: string;
    }
  | {
      type: 'http';
      scheme: 'bearer';
      token: string;
    }
  | {
      type: 'http';
      scheme: 'basic';
      username: string;
      password: string;
    }
  | {
      type: 'oauth2';
      accessToken: string;
      tokenType?: string;
    };

/** 鉴权信息 */
export interface AuthValues {
  /**
   * @deprecated TASK-033 起建议使用 `bySecurityKey`；保留用于向后兼容。
   * bearer token（顶层 fallback）
   */
  bearerToken?: string;
  /**
   * @deprecated TASK-033 起建议使用 `bySecurityKey`；保留用于向后兼容。
   * basic auth: base64("user:pass")
   */
  basicCredentials?: string;
  /**
   * @deprecated TASK-033 起建议使用 `bySecurityKey`；保留用于向后兼容。
   * apiKey 头/查询值
   */
  apiKeys?: Record<string, string>;
  /**
   * 按 OpenAPI `components.securitySchemes` / `securityDefinitions` 的 key 组织的已填值。
   * 配合 buildRequest 的 `securityKeys` 选项筛选。
   */
  bySecurityKey?: Record<string, SchemeValue>;
}

/** requestBuilder 输出 */
export interface BuiltRequest {
  /** Final parameter result shared by preview, validation and dispatch. */
  oas32ParameterPlan?: Oas32ParameterPlan;
  /** Avoid cURL URI globbing and path normalization for the 3.2 final URL. */
  curlPreserveUrl?: boolean;
  /** 最终请求 URL（已替换 path 参数、已拼接 query） */
  url: string;
  /** HTTP 方法 */
  method: string;
  /** 合并后的 headers */
  headers: Record<string, string>;
  /** query 参数（解码后的最终请求键值，用于预览） */
  query: Record<string, string | string[]>;
  /** 请求体（原始字符串，或 FormData 引用 — 后者由 UI 层处理） */
  body?: string;
  /** Includes an explicitly authored empty body in cURL and Fetch. */
  explicitExampleBody?: boolean;
  /** 整段二进制请求体所选文件名，用于校验、预览和 cURL 占位。 */
  binaryBodyFileName?: string;
  /** Content-Type */
  contentType: string;
  /** 参数来源映射（仅在存在 auth / globalParams / applicationParams 时生成） */
  sourceMap?: BuiltRequestSourceMap;
  /**
   * multipart 场景中 encoding.contentType=application/json 的字段名列表。
   * buildCurl 用此输出 `-F 'field=...;type=application/json'`。
   */
  jsonFields?: string[];
  /** Parsed logical parameter instances used by the document-level Schema session. */
  parameterInstances?: BuiltParameterInstance[];
  /** Presence of edited OAS 3.1 parameters in the final serialized request. */
  parameterPresence?: Readonly<Record<string, boolean>>;
  /** Input syntax failures; the request contains a stable raw fallback for explicit override. */
  parameterInputDiagnostics?: ParameterInputDiagnostic[];
  /** OAS 3.1 cookie pairs were serialized into the forbidden browser `Cookie` request header. */
  hasExplicitCookieParameters?: boolean;
  /** Single OAS 3.1 form encoding plan shared by preview, cURL and browser dispatch. */
  formBodyPlan?: FormBodyEncodingPlan;
}

export interface BuiltParameterInstance {
  readonly key: string;
  readonly name: string;
  readonly in: ParamIn;
  readonly instance: ParameterInstance;
}

export interface ParameterInputDiagnostic {
  readonly key: string;
  readonly name: string;
  readonly in: ParamIn;
  readonly kind: 'invalid-json' | 'unsafe-number';
  readonly message: string;
}

/** required 校验结果 */
export interface ValidationError {
  /** 参数名 */
  name: string;
  /** 参数位置 */
  in: ParamIn | 'querystring' | 'body';
  /** 错误信息 */
  message: string;
  /**
   * 表单定位 key，统一格式 `${in}:${name}`；整个 body 缺失时为
   * `body:requestBody`，字段缺失时为 `body:${name}`。
   */
  key: string;
}

// ─── Schema 示例/字段树 ───────────────────────────────

/** schema 递归展开上下文 */
export interface SchemaResolveContext {
  /** 当前 OpenAPI 文档（OAS2 或 OAS3） */
  doc: Record<string, unknown>;
  /** 最大递归深度，默认 8 */
  maxDepth?: number;
}

/** OAS 3.1 Schema Object，包含 JSON Schema 允许的 boolean schema。 */
export type SchemaValue = Record<string, unknown> | boolean;

export type SchemaFieldTruncationReason =
  'circular-reference' | 'max-depth' | 'projection-loss' | 'reference-unavailable';

/** Schema XML Object 的展示投影；只来自 Schema 位置，不解释 opaque 数据同名字段。 */
export interface SchemaFieldXml {
  nodeType?: string;
  name?: string;
  namespace?: string;
  prefix?: string;
  attribute?: boolean;
  wrapped?: boolean;
}

/** 字段树节点（用于文档展示） */
export interface SchemaFieldNode {
  /** 字段名；根节点及合法的空字符串属性名均可能为空字符串。 */
  name: string;
  /** 表示整个 Schema 的匿名根节点，供展示层与空字符串属性名区分。 */
  isRoot?: boolean;
  /** 归一化后的类型：string / integer / number / boolean / array / object / unknown */
  type: string;
  /** OAS 3.1 type 数组的完整声明，例如 `['string', 'null']`。 */
  types?: string[];
  /** 格式修饰（如 int64 / date-time / binary） */
  format?: string;
  /** 是否必填（由父 schema 的 required 列表决定） */
  required: boolean;
  /** 当前 Schema 自身声明的标题。 */
  title?: string;
  /** 描述 */
  description?: string;
  /** 默认值 */
  default?: unknown;
  /** 显式 example */
  example?: unknown;
  /** 枚举值 */
  enum?: unknown[];
  /** 字符串最小长度 */
  minLength?: number;
  /** 字符串最大长度 */
  maxLength?: number;
  /** 数值最小值 */
  minimum?: number;
  /** 数值最大值 */
  maximum?: number;
  /** OAS 3.1 数值型排他下界。 */
  exclusiveMinimum?: number;
  /** OAS 3.1 数值型排他上界。 */
  exclusiveMaximum?: number;
  /** OAS 3.1 JSON Schema 媒体类型注解。 */
  contentMediaType?: string;
  /** OAS 3.1 JSON Schema 内容编码注解。 */
  contentEncoding?: string;
  /** 字符串正则模式 */
  pattern?: string;
  /** 是否只读 */
  readOnly?: boolean;
  /** 是否只写 */
  writeOnly?: boolean;
  /** 是否已废弃 */
  deprecated?: boolean;
  /** const 约束值。 */
  constValue?: unknown;
  /** OAS XML Object（3.2 nodeType 与旧 attribute/wrapped），仅 Schema 声明。 */
  xml?: SchemaFieldXml;
  /** boolean schema 原值；false 表示没有实例可满足该 schema。 */
  booleanSchema?: boolean;
  /** 当 type 为 $ref 指向的具名类型时，保留类型名便于 UI 提示 */
  refName?: string;
  /** $ref 目标 schema 的 description（不覆盖字段自身 description，用于二级展示） */
  refDescription?: string;
  /** $ref 目标 schema 的 title（不覆盖字段自身 description，用于二级展示） */
  refTitle?: string;
  /** 字段投影未完整展开时标记。 */
  truncated?: boolean;
  /** 区分循环、深度上限和 OAS 3.1 语义降级，供导出层选择准确标记。 */
  truncationReason?: SchemaFieldTruncationReason;
  /** 子字段（object.properties 或 array.items） */
  children?: SchemaFieldNode[];
}

/**
 * 根据 schema 生成 JSON 示例值（纯数据）。
 *
 * 支持：$ref / object / array / enum / example / default / allOf（浅合并） /
 * oneOf / anyOf（示例值取第一个可解析分支） / 循环引用截断 / maxDepth 保护。
 */
export type BuildSchemaExampleFn = (schema: SchemaValue | undefined, ctx: SchemaResolveContext) => unknown;

/**
 * 根据 schema 生成字段树（用于文档展示）。
 *
 * 返回值为 SchemaFieldNode 数组：object 展开 properties，array 以伪节点暴露 items，
 * oneOf / anyOf 以组合节点展示全部分支。
 * 循环引用以 `truncated=true` 截断，不会死循环。
 */
export type BuildSchemaFieldTreeFn = (schema: SchemaValue | undefined, ctx: SchemaResolveContext) => SchemaFieldNode[];
