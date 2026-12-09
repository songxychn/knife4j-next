import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createReactTestRoot } from '../test/reactTestRoot';
import HttpMethodBadge, { getHttpMethodVisual } from './HttpMethodBadge';

describe('HttpMethodBadge', () => {
  let view: ReturnType<typeof createReactTestRoot>;

  beforeEach(() => {
    view = createReactTestRoot();
  });

  afterEach(async () => {
    await view.unmount();
  });

  it('normalizes method visuals case-insensitively across standard and OAS 3.2 methods', () => {
    expect(getHttpMethodVisual('get').antdColor).toBe('blue');
    expect(getHttpMethodVisual('POST').antdColor).toBe('green');
    expect(getHttpMethodVisual('Query').antdColor).toBe('blue');
    expect(getHttpMethodVisual('CUSTOM').antdColor).toBe('default');
  });

  it('uppercases by default and preserves case when preserveCase is enabled', async () => {
    await view.render(
      <div>
        <HttpMethodBadge method="post" />
        <HttpMethodBadge method="Copy" preserveCase size="sidebar" />
      </div>,
    );
    const badges = [...view.container.querySelectorAll('.knife4j-method-badge')];
    expect(badges.map((node) => node.textContent)).toEqual(['POST', 'Copy']);
    expect(badges[1]?.classList.contains('knife4j-method-badge-sidebar')).toBe(true);
  });
});
