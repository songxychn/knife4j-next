import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  operationHttpMethod,
  type OpenApiDocumentDiagnostic as Oas31DocumentDiagnostic,
  type OperationEnumerationDiagnostic,
} from 'knife4j-core';
import { useLocation } from 'react-router';
import {
  getSchemas,
  normalizeOperationsSorter,
  normalizeTagsSorter,
  parseMenuTags,
  type OperationsSorter,
  type TagsSorter,
} from '../api/knife4jClient';
import { readKnife4xBootstrap } from '../config/knife4xConfig';
import { fetchSwaggerDocForMode, loadInitialGroups } from '../config/knife4xStartup';
import type { MenuTag, SchemaObject, SwaggerDoc, SwaggerGroup, SwaggerUiConfig } from '../types/swagger';
import type { LocalizedMessage } from '../types/i18n';
import { extractKnife4jSettings, extractMarkdownFiles } from '../utils/knife4jSettings';
import {
  groupNameFromPathname,
  isRouteGroupReady,
  resolveActiveRouteGroup,
  selectInitialGroupName,
} from '../utils/groupRoute';
import { useSettings } from './SettingsContext';
import type { ResourceGraphSnapshot } from '../schema/externalResourceGraph';
import { oas32MetadataDiagnostics } from '../schema/oas32MetadataDiagnostics';
import { schemaDocumentRetrievalUri } from '../schema/schemaDocumentSession';

// ---- 兼容旧接口的 ApiItem / ApiGroup 类型 ----

export interface ApiItem {
  key: string;
  method: string;
  path: string;
  summary: string;
  tag: string;
  operationId?: string;
  deprecated?: boolean;
}

export interface ApiGroup {
  value: string;
  label: string;
  apis: ApiItem[];
}

export interface MarkdownDocItem {
  key: string;
  title: string;
  content: string;
  groupName?: string;
  folderName?: string;
}

// ---- mock fallback（真实接口不可用时降级） ----

// ---- context 类型 ----

interface GroupContextValue {
  // group 列表（兼容旧接口）
  groups: ApiGroup[];
  activeGroup: ApiGroup;
  setActiveGroupValue: (value: string) => void;

  // 真实数据
  activeSwaggerGroup: SwaggerGroup | null;
  swaggerDoc: SwaggerDoc | null;
  swaggerUiConfig: SwaggerUiConfig | null;
  menuTags: MenuTag[];
  operationRetrievalUri?: string;
  operationEnumerationLimit?: OperationEnumerationDiagnostic;
  markdownDocs: MarkdownDocItem[];
  schemas: Record<string, SchemaObject>;
  loading: boolean;
  /** 路由中的 group 已与当前激活 group 对齐，避免切组首帧读取上一组数据。 */
  routeGroupReady: boolean;
  usingMock: boolean;
  /** 当前激活 group 的加载错误信息，null 表示无错误 */
  groupError: LocalizedMessage | null;
  /** 对原始 OAS 3.1 文档执行的结构与兼容性诊断。 */
  documentDiagnostics: Oas31DocumentDiagnostic[];
  setOperationResourceSnapshot?: (document: SwaggerDoc, snapshot: ResourceGraphSnapshot) => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const initialPathnameRef = useRef(location.pathname);
  const { settings, userSettings, setServerSettings } = useSettings();
  const knife4xBootstrap = useMemo(() => readKnife4xBootstrap(), []);
  const hostLanguage = knife4xBootstrap.mode === 'embed' ? knife4xBootstrap.config.settings?.language : undefined;
  const initialLanguageRef = useRef(userSettings.language ?? hostLanguage);
  const [rawGroups, setRawGroups] = useState<SwaggerGroup[]>([]);
  const [swaggerUiConfig, setSwaggerUiConfig] = useState<SwaggerUiConfig | null>(null);
  const [activeGroupValue, setActiveGroupValue] = useState<string>('');
  const [swaggerDoc, setSwaggerDoc] = useState<SwaggerDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [groupError, setGroupError] = useState<LocalizedMessage | null>(null);
  const [documentDiagnostics, setDocumentDiagnostics] = useState<Oas31DocumentDiagnostic[]>([]);
  const [operationResources, setOperationResources] = useState<{
    document: SwaggerDoc;
    snapshot: ResourceGraphSnapshot;
  } | null>(null);
  const setOperationResourceSnapshot = useCallback((document: SwaggerDoc, snapshot: ResourceGraphSnapshot) => {
    setOperationResources({ document, snapshot });
  }, []);
  const activeSwaggerGroup = rawGroups.find((g) => g.name === activeGroupValue) ?? null;
  const operationRetrievalUri = schemaDocumentRetrievalUri(activeSwaggerGroup?.url ?? '', activeGroupValue);
  const operationSnapshot = operationResources?.document === swaggerDoc ? operationResources.snapshot : undefined;

  // Knife4x 直接加载宿主注入的 spec；Java 模式保留现有 discovery 顺序。
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const preferredLanguage = initialLanguageRef.current;
      const result = await loadInitialGroups(knife4xBootstrap, preferredLanguage);
      if (cancelled) return;

      if (result.mode === 'error') {
        setGroupError(result.error);
        setLoading(false);
        return;
      }

      if (result.mode === 'ready') {
        setSwaggerUiConfig(result.swaggerUiConfig);
        setRawGroups(result.groups);
        setActiveGroupValue(selectInitialGroupName(result.groups, initialPathnameRef.current));
        return;
      }

      // 完全拿不到 → mock
      setUsingMock(true);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [knife4xBootstrap]);

  const routeGroupName = useMemo(() => groupNameFromPathname(location.pathname), [location.pathname]);

  useEffect(() => {
    if (!routeGroupName || !rawGroups.some((group) => group.name === routeGroupName)) return;
    if (activeGroupValue === routeGroupName) return;

    setGroupError(null);
    setDocumentDiagnostics([]);
    setLoading(true);
    setActiveGroupValue(routeGroupName);
  }, [activeGroupValue, rawGroups, routeGroupName]);

  // 切换 group 时拉取对应 api-docs
  useEffect(() => {
    if (usingMock || !activeGroupValue) return;
    const group = rawGroups.find((g) => g.name === activeGroupValue);
    if (!group) return;

    const preferredLanguage = userSettings.language ?? hostLanguage;
    let cancelled = false;
    setLoading(true);
    setGroupError(null);
    setDocumentDiagnostics([]);
    const mode = knife4xBootstrap.mode === 'embed' ? 'embed' : 'java';
    fetchSwaggerDocForMode(group.url, mode, { preferredLanguage, routeHeader: group.header }).then((result) => {
      if (cancelled) return;
      if (result.doc) {
        setSwaggerDoc(result.doc);
        setDocumentDiagnostics(result.diagnostics);
      } else {
        // 单个 provider 加载失败：保留其他 group 可用，仅标记当前 group 错误
        setSwaggerDoc(null);
        setDocumentDiagnostics([]);
        setGroupError(result.error ?? { key: 'error.apiDocs.load' });
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [activeGroupValue, hostLanguage, knife4xBootstrap.mode, rawGroups, userSettings.language, usingMock]);

  useEffect(() => {
    setServerSettings({
      ...(knife4xBootstrap.mode === 'embed' ? knife4xBootstrap.config.settings : {}),
      ...extractKnife4jSettings(swaggerDoc),
    });
  }, [knife4xBootstrap, setServerSettings, swaggerDoc]);

  // 计算最终生效的排序策略：用户显式覆盖优先，否则跟随后端 swagger-config
  const effectiveTagsSorter: TagsSorter = useMemo(() => {
    if (settings.tagsSorter === 'alpha') return 'alpha';
    if (settings.tagsSorter === 'preserve') return 'preserve';
    // 'auto' → 跟随后端
    return normalizeTagsSorter(swaggerUiConfig?.tagsSorter);
  }, [settings.tagsSorter, swaggerUiConfig]);

  const effectiveOperationsSorter: OperationsSorter = useMemo(() => {
    if (settings.operationsSorter === 'alpha') return 'alpha';
    if (settings.operationsSorter === 'method') return 'method';
    if (settings.operationsSorter === 'preserve') return 'preserve';
    // 'auto' → 跟随后端
    return normalizeOperationsSorter(swaggerUiConfig?.operationsSorter);
  }, [settings.operationsSorter, swaggerUiConfig]);

  const overrideTagOrder = settings.tagsSorter !== 'auto';
  const overrideOperationOrder = settings.operationsSorter !== 'auto';

  // 派生数据
  const { menuTags, operationEnumerationLimit } = useMemo(() => {
    let operationEnumerationLimit: OperationEnumerationDiagnostic | undefined;
    const menuTags = swaggerDoc
      ? parseMenuTags(swaggerDoc, {
          onOperationLimit: (diagnostic) => {
            operationEnumerationLimit = diagnostic;
          },
          retrievalUri: operationRetrievalUri,
          resourceSnapshot: operationSnapshot,
          tagsSorter: effectiveTagsSorter,
          operationsSorter: effectiveOperationsSorter,
          overrideTagOrder,
          overrideOperationOrder,
          filterMultipartApis: settings.enableFilterMultipartApis,
          filterMultipartApiMethodType: settings.enableFilterMultipartApiMethodType,
        })
      : [];
    return { menuTags, operationEnumerationLimit };
  }, [
    swaggerDoc,
    operationRetrievalUri,
    operationSnapshot,
    effectiveTagsSorter,
    effectiveOperationsSorter,
    overrideTagOrder,
    overrideOperationOrder,
    settings.enableFilterMultipartApis,
    settings.enableFilterMultipartApiMethodType,
  ]);
  const schemas: Record<string, SchemaObject> = useMemo(() => (swaggerDoc ? getSchemas(swaggerDoc) : {}), [swaggerDoc]);

  const markdownDocs: MarkdownDocItem[] = useMemo(() => {
    const markdownGroups = extractMarkdownFiles(swaggerDoc);
    const hostDocuments = knife4xBootstrap.mode === 'embed' ? knife4xBootstrap.config.documents : undefined;
    const allGroups = hostDocuments?.length
      ? [...markdownGroups, { name: 'Knife4x', children: hostDocuments }]
      : markdownGroups;
    return allGroups.flatMap((group, groupIndex) =>
      (group.children ?? []).map((item, itemIndex) => ({
        key: `/${activeGroupValue}/markdown/${groupIndex}/${itemIndex}`,
        title: item.title,
        content: item.content ?? '',
        groupName: group.group,
        folderName: group.name,
      })),
    );
  }, [activeGroupValue, knife4xBootstrap, swaggerDoc]);

  // 兼容旧接口：将真实数据转换为 ApiGroup[]
  // Keep the configured group selector available during loading and failures.
  const groups: ApiGroup[] = useMemo(
    () =>
      rawGroups.map((g) => {
        const isActive = g.name === activeGroupValue;
        const apis: ApiItem[] = isActive
          ? menuTags.flatMap((t) =>
              t.operations.map((op) => ({
                key: `/${encodeURIComponent(activeGroupValue)}/${op.key}`,
                method: operationHttpMethod(op),
                path: op.path,
                summary: op.summary,
                tag: t.tag,
                operationId: op.operationId,
                deprecated: op.deprecated,
              })),
            )
          : [];
        return { value: g.name, label: g.name, apis };
      }),
    [activeGroupValue, menuTags, rawGroups],
  );

  // spec 尚未加载或加载失败时，仍保留 rawGroups 中的当前分组身份。
  const activeGroup = useMemo(
    () =>
      resolveActiveRouteGroup(
        groups,
        rawGroups.map((group) => group.name),
        activeGroupValue,
      ),
    [activeGroupValue, groups, rawGroups],
  );
  const handleSetActiveGroup = useCallback(
    (value: string) => {
      setGroupError(null);
      if (value === activeGroupValue) return;
      setDocumentDiagnostics([]);
      setLoading(true);
      setActiveGroupValue(value);
    },
    [activeGroupValue],
  );
  const metadataDiagnostics = useMemo(() => oas32MetadataDiagnostics(swaggerDoc, menuTags), [swaggerDoc, menuTags]);
  const allDocumentDiagnostics = useMemo(
    () => [...documentDiagnostics, ...metadataDiagnostics],
    [documentDiagnostics, metadataDiagnostics],
  );
  const routeGroupReady = isRouteGroupReady(routeGroupName, activeGroupValue);

  const contextValue = useMemo<GroupContextValue>(
    () => ({
      groups,
      activeGroup,
      setActiveGroupValue: handleSetActiveGroup,
      activeSwaggerGroup,
      swaggerDoc,
      swaggerUiConfig,
      menuTags,
      operationRetrievalUri,
      operationEnumerationLimit,
      markdownDocs,
      schemas,
      loading,
      routeGroupReady,
      usingMock,
      groupError,
      documentDiagnostics: allDocumentDiagnostics,
      setOperationResourceSnapshot,
    }),
    [
      groups,
      activeGroup,
      handleSetActiveGroup,
      activeSwaggerGroup,
      swaggerDoc,
      swaggerUiConfig,
      menuTags,
      operationRetrievalUri,
      operationEnumerationLimit,
      markdownDocs,
      schemas,
      loading,
      routeGroupReady,
      usingMock,
      groupError,
      allDocumentDiagnostics,
      setOperationResourceSnapshot,
    ],
  );

  return <GroupContext.Provider value={contextValue}>{children}</GroupContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useGroup = (): GroupContextValue => {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroup must be used inside GroupProvider');
  return ctx;
};
