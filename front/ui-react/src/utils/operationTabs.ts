import { safeDecodeURIComponent } from 'knife4j-core';

const OPERATION_MODE_SUFFIXES = ['/doc', '/debug', '/openapi', '/script'] as const;

export type TabCloseSide = 'left' | 'right';

export interface OperationTabsState<T extends { key: string }> {
  items: T[];
  activeKey: string;
}

const isIndexOnSide = (index: number, anchorIndex: number, side: TabCloseSide) =>
  side === 'left' ? index < anchorIndex : index > anchorIndex;

/**
 * Canonicalize the leading group segment of an operation route or menu key so
 * percent-encoded URL pathnames match sidebar menu keys and legacy persisted
 * tabs (where non-ASCII or spaced group names were stored unencoded).
 */
export function normalizeOperationGroupSegment(key: string): string {
  if (!key.startsWith('/')) return key;
  const secondSlash = key.indexOf('/', 1);
  if (secondSlash <= 1) return key;
  const rawGroup = key.slice(1, secondSlash);
  const encodedGroup = encodeURIComponent(safeDecodeURIComponent(rawGroup));
  return encodedGroup === rawGroup ? key : `/${encodedGroup}${key.slice(secondSlash)}`;
}

/**
 * Strip the trailing operation mode segment from a route key to obtain the
 * corresponding sidebar menu key.
 */
export const routeKeyToMenuKey = (key: string) => {
  if (isOperationRouteKey(key)) {
    const normalized = normalizeOperationGroupSegment(key);
    return normalized.endsWith('/doc')
      ? normalized.slice(0, -4)
      : normalized.endsWith('/debug')
        ? normalized.slice(0, -6)
        : normalized.endsWith('/openapi')
          ? normalized.slice(0, -8)
          : normalized.slice(0, -7);
  }
  return key.includes('/schema') ? key.replace(/\/schema\/.*$/, '/schema') : key;
};

export function isOperationRouteKey(key: string): boolean {
  return OPERATION_MODE_SUFFIXES.some((suffix) => key.endsWith(suffix));
}

export function normalizeOperationRouteKey(key: string): string {
  return isOperationRouteKey(key) ? normalizeOperationGroupSegment(key) : key;
}

export function hasClosableTabsOnSide<T extends { key: string }>(
  items: readonly T[],
  anchorKey: string,
  side: TabCloseSide,
  isClosable: (item: T) => boolean,
): boolean {
  const anchorIndex = items.findIndex((item) => item.key === anchorKey);
  if (anchorIndex < 0) return false;

  return items.some((item, index) => isIndexOnSide(index, anchorIndex, side) && isClosable(item));
}

export function closeTabsOnSide<T extends { key: string }>(
  state: OperationTabsState<T>,
  anchorKey: string,
  side: TabCloseSide,
  isClosable: (item: T) => boolean,
): OperationTabsState<T> {
  const anchorIndex = state.items.findIndex((item) => item.key === anchorKey);
  if (anchorIndex < 0) return state;

  const items = state.items.filter((item, index) => !isIndexOnSide(index, anchorIndex, side) || !isClosable(item));

  return {
    items: items.length === state.items.length ? state.items : items,
    activeKey: anchorKey,
  };
}

export function findOperationRouteKey(items: Array<{ key: string }>, menuKey: string): string | null {
  const canonicalMenuKey = normalizeOperationGroupSegment(menuKey);
  const matched = items.find(
    (item) => isOperationRouteKey(item.key) && routeKeyToMenuKey(item.key) === canonicalMenuKey,
  );
  return matched ? normalizeOperationRouteKey(matched.key) : null;
}

export function upsertOperationRoutePane<T extends { key: string; label: string }>(
  items: T[],
  routeKey: string,
  label: string,
  createPane: (key: string, label: string) => T,
): T[] {
  const canonicalRouteKey = normalizeOperationRouteKey(routeKey);
  const existingRouteIndex = items.findIndex((item) => item.key === canonicalRouteKey);
  if (existingRouteIndex >= 0) {
    const existingRoutePane = items[existingRouteIndex];
    if (existingRoutePane.label === label) return items;
    return items.map((item, index) => (index === existingRouteIndex ? ({ ...item, label } as T) : item));
  }

  const menuKey = routeKeyToMenuKey(canonicalRouteKey);
  const operationRouteIndex = items.findIndex(
    (item) => isOperationRouteKey(item.key) && routeKeyToMenuKey(item.key) === menuKey,
  );

  if (operationRouteIndex >= 0) {
    return items.map((item, index) =>
      index === operationRouteIndex ? ({ ...item, key: canonicalRouteKey, label } as T) : item,
    );
  }

  return [...items, createPane(canonicalRouteKey, label)];
}
