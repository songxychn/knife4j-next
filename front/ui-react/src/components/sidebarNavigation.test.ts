import type { MenuProps } from 'antd';
import { describe, expect, it, vi } from 'vitest';
import { findMenuAncestorKeys, mergeOpenKeys, scrollSelectedMenuItemIntoView } from './sidebarNavigation';

describe('sidebarNavigation', () => {
  const sampleItems: NonNullable<MenuProps['items']> = [
    { key: '/group/globalParam', label: 'Global Param' },
    {
      key: 'tag-用户管理',
      label: '用户管理',
      children: [
        { key: '/1.%20%E6%A0%B8%E5%BF%83/%E7%94%A8%E6%88%B7%E7%AE%A1%E7%90%86/pageUsers', label: '分页查询' },
        { key: '/1.%20%E6%A0%B8%E5%BF%83/%E7%94%A8%E6%88%B7%E7%AE%A1%E7%90%86/getUser', label: '获取详情' },
      ],
    },
    {
      key: 'tag-root',
      label: 'Root',
      children: [
        {
          key: 'tag-parent',
          label: 'Parent',
          children: [
            {
              key: 'tag-child',
              label: 'Child',
              children: [{ key: '/g/oas32:child/op1', label: 'Nested Op' }],
            },
          ],
        },
      ],
    },
    {
      key: 'markdown-group-g',
      label: 'Docs',
      children: [{ key: '/g/markdown/0/0', label: 'Intro' }],
    },
  ];

  it('finds the parent tag key for a flat OAS 3.0/3.1 operation', () => {
    expect(
      findMenuAncestorKeys(sampleItems, '/1.%20%E6%A0%B8%E5%BF%83/%E7%94%A8%E6%88%B7%E7%AE%A1%E7%90%86/getUser'),
    ).toEqual(['tag-用户管理']);
  });

  it('finds the full ancestor chain for nested OAS 3.2 tags', () => {
    expect(findMenuAncestorKeys(sampleItems, '/g/oas32:child/op1')).toEqual(['tag-root', 'tag-parent', 'tag-child']);
  });

  it('finds the parent markdown group key for markdown documents', () => {
    expect(findMenuAncestorKeys(sampleItems, '/g/markdown/0/0')).toEqual(['markdown-group-g']);
  });

  it('returns an empty list for top-level or unknown keys', () => {
    expect(findMenuAncestorKeys(sampleItems, '/group/globalParam')).toEqual([]);
    expect(findMenuAncestorKeys(sampleItems, '/group/home')).toEqual([]);
    expect(findMenuAncestorKeys(undefined, '/group/home')).toEqual([]);
  });

  it('merges missing openKeys without mutating or replacing when already present', () => {
    const existing = ['tag-用户管理', 'tag-订单管理'];
    expect(mergeOpenKeys(existing, ['tag-用户管理'])).toBe(existing);
    expect(mergeOpenKeys(existing, ['tag-系统监控'])).toEqual(['tag-用户管理', 'tag-订单管理', 'tag-系统监控']);
    expect(mergeOpenKeys(existing, [])).toBe(existing);
  });

  it('scrolls the sidebar menu only when the selected item is outside the visible area', () => {
    const scrollTo = vi.fn();
    let itemRect = { top: 200, bottom: 236, height: 36 };
    const selectedItem = {
      getBoundingClientRect: () => itemRect,
    } as unknown as HTMLElement;
    const menuEl = {
      scrollTop: 100,
      scrollTo,
      querySelector: (selector: string) => (selector === '.ant-menu-item-selected' ? selectedItem : null),
      getBoundingClientRect: () => ({ top: 100, bottom: 500, height: 400 }),
    } as unknown as HTMLElement;

    // Container viewport: y=100..500 (height=400). Sticky offset=44 -> visible y=144..492.
    // Already comfortably visible: y=200..236 -> no scroll.
    expect(scrollSelectedMenuItemIntoView(menuEl)).toBe(true);
    expect(scrollTo).not.toHaveBeenCalled();

    // Below viewport: y=620..656 -> scrolls to center item inside container.
    itemRect = { top: 620, bottom: 656, height: 36 };
    expect(scrollSelectedMenuItemIntoView(menuEl)).toBe(true);
    // itemOffsetTop = 620 - 100 + 100 = 620; desiredTopOffset = (400 - 36)/2 = 182; target = 438
    expect(scrollTo).toHaveBeenCalledWith({ top: 438, behavior: 'auto' });

    // Clipped behind sticky group header: y=110..146 (top < 144) -> scrolls up cleanly.
    scrollTo.mockClear();
    itemRect = { top: 110, bottom: 146, height: 36 };
    expect(scrollSelectedMenuItemIntoView(menuEl)).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });
});
