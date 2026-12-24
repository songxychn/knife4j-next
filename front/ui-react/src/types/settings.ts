export const SUPPORTED_LANGS = ['zh-CN', 'en-US', 'ja-JP'] as const;

export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export const THEME_MODES = ['system', 'light', 'dark'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

export const THEME_COLORS = ['blue', 'teal', 'green', 'purple', 'orange'] as const;

export type ThemeColor = (typeof THEME_COLORS)[number];

export type TagsSorterOverride = 'auto' | 'alpha' | 'preserve';

export type OperationsSorterOverride = 'auto' | 'alpha' | 'method' | 'preserve';

export interface AppSettings {
  /** Backend-provided or user-selected UI language. Undefined keeps i18next detection. */
  language?: SupportedLang;
  /** Color scheme preference: follow system, light, or dark. */
  themeMode: ThemeMode;
  /** Curated accent color preset for light and dark themes. */
  themeColor: ThemeColor;
  /** Whether the sidebar search box is shown. */
  enableSearch: boolean;
  /** Whether the debug tab is shown. This is a UI toggle, not a security boundary. */
  enableDebug: boolean;
  /** Whether the OpenAPI raw-structure tab is shown. */
  enableOpenApi: boolean;
  /** Whether per-operation API additions and semantic changes are tracked locally. */
  enableVersion: boolean;
  /** Whether response status code, description, schema, and media type summaries are shown. */
  enableResponseCode: boolean;
  /** Whether the home page should use backend-provided custom Markdown. */
  enableHomeCustom: boolean;
  /** Backend-provided custom home Markdown content. */
  homeCustomLocation: string;
  /** Whether the schema/model entry is shown in the sidebar. */
  enableSwaggerModels: boolean;
  /** Sidebar label for the schema/model entry. */
  swaggerModelName: string;
  /** Whether the document-management drawer entry is shown. */
  enableDocumentManage: boolean;
  /** Whether the group dropdown is shown. */
  enableGroup: boolean;
  /** Whether the default footer is shown. */
  enableFooter: boolean;
  /** Whether non-empty custom Markdown footer content is shown. */
  enableFooterCustom: boolean;
  /** Backend-provided custom footer Markdown content. */
  footerCustomContent: string;
  /** Whether Host override is enabled. */
  enableHost: boolean;
  /** Host override text (used when enableHost=true). */
  enableHostText: string;
  /** Whether the debug panel restores the last filled request parameters for each operation. */
  enableRequestCache: boolean;
  /** Whether declarative post-response variable extraction is shown and executed in ApiDebug. */
  enableAfterScript: boolean;
  /**
   * Whether the debug panel records per-operation send history (localStorage).
   * Independent of enableRequestCache.
   */
  enableRequestHistory: boolean;
  /** Whether undeclared text fields can be added to urlencoded and multipart form request bodies. */
  enableDynamicParameter: boolean;
  /** Whether same-path multi-method RequestMapping APIs are collapsed to one configured method. */
  enableFilterMultipartApis: boolean;
  /** Preferred HTTP method kept when same-path multi-method APIs are filtered. */
  enableFilterMultipartApiMethodType: string;
  /** tag sorting override (default 'auto': follow springdoc.swagger-ui.tags-sorter). */
  tagsSorter: TagsSorterOverride;
  /** operation sorting override (default 'auto': follow springdoc.swagger-ui.operations-sorter). */
  operationsSorter: OperationsSorterOverride;
  /**
   * Reserved hook for SwaggerBootstrapUi enhancement mode.
   * Current React UI does not wire it.
   */
  enableSwaggerBootstrapUi: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  themeColor: 'blue',
  enableSearch: true,
  enableDebug: true,
  enableOpenApi: true,
  enableVersion: false,
  enableResponseCode: true,
  enableHomeCustom: false,
  homeCustomLocation: '',
  enableSwaggerModels: true,
  swaggerModelName: 'Swagger Models',
  enableDocumentManage: true,
  enableGroup: true,
  enableFooter: true,
  enableFooterCustom: false,
  footerCustomContent: '',
  enableHost: false,
  enableHostText: '',
  enableRequestCache: true,
  enableAfterScript: true,
  enableRequestHistory: true,
  enableDynamicParameter: false,
  enableFilterMultipartApis: false,
  enableFilterMultipartApiMethodType: 'POST',
  tagsSorter: 'auto',
  operationsSorter: 'auto',
  enableSwaggerBootstrapUi: false,
};
