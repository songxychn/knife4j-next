import type { MenuProps } from 'antd';

type MenuItemEntry = NonNullable<MenuProps['items']>[number];

const STICKY_GROUP_HEADER_OFFSET = 44;
const BOTTOM_VIEWPORT_PADDING = 8;

function isSubMenuItem(item: MenuItemEntry): item is MenuItemEntry & { key: string; children: MenuItemEntry[] } {
  return (
    item !== null &&
    item !== undefined &&
    typeof item === 'object' &&
    'key' in item &&
    typeof item.key === 'string' &&
    'children' in item &&
    Array.isArray(item.children)
  );
}

function itemKey(item: MenuItemEntry): string | null {
  if (!item || typeof item !== 'object' || !('key' in item)) return null;
  return typeof item.key === 'string' ? item.key : null;
}

/**
 * Walk a rendered Ant Design menu item tree and return the ordered ancestor
 * submenu keys that must be expanded to reveal `targetKey`.
 */
export function findMenuAncestorKeys(items: MenuProps['items'] | undefined, targetKey: string): string[] {
  if (!items || !targetKey) return [];

  const path: string[] = [];
  const visit = (entries: NonNullable<MenuProps['items']>): boolean => {
    for (const entry of entries) {
      if (itemKey(entry) === targetKey) {
        return true;
      }
      if (isSubMenuItem(entry)) {
        path.push(entry.key);
        if (visit(entry.children)) {
          return true;
        }
        path.pop();
      }
    }
    return false;
  };

  return visit(items) ? path : [];
}

/**
 * Append any missing `requiredKeys` to `currentOpenKeys`, preserving array
 * identity when nothing needs to be added.
 */
export function mergeOpenKeys(currentOpenKeys: string[], requiredKeys: readonly string[]): string[] {
  if (requiredKeys.length === 0) return currentOpenKeys;
  const existing = new Set(currentOpenKeys);
  const missing = requiredKeys.filter((key) => !existing.has(key));
  return missing.length === 0 ? currentOpenKeys : [...currentOpenKeys, ...missing];
}

/**
 * Scroll the sidebar menu container so the currently selected item is visible
 * below sticky group headers, without disturbing scroll when it is already in view.
 */
export function scrollSelectedMenuItemIntoView(menuEl: HTMLElement | null): boolean {
  if (!menuEl) return false;
  const selectedItem = menuEl.querySelector<HTMLElement>('.ant-menu-item-selected');
  if (!selectedItem) return false;

  const containerRect = menuEl.getBoundingClientRect();
  const itemRect = selectedItem.getBoundingClientRect();
  if (containerRect.height <= 0 || itemRect.height <= 0) return false;

  const visibleTop = containerRect.top + STICKY_GROUP_HEADER_OFFSET;
  const visibleBottom = containerRect.bottom - BOTTOM_VIEWPORT_PADDING;
  if (itemRect.top >= visibleTop && itemRect.bottom <= visibleBottom) {
    return true;
  }

  const itemOffsetTop = itemRect.top - containerRect.top + menuEl.scrollTop;
  const desiredTopOffset = Math.max(STICKY_GROUP_HEADER_OFFSET, (containerRect.height - itemRect.height) / 2);
  const targetScrollTop = Math.max(0, itemOffsetTop - desiredTopOffset);

  if (typeof menuEl.scrollTo === 'function') {
    menuEl.scrollTo({ top: targetScrollTop, behavior: 'auto' });
  } else {
    menuEl.scrollTop = targetScrollTop;
  }
  return true;
}
