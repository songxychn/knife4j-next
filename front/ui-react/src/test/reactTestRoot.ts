import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { vi } from 'vitest';

export function createReactTestRoot() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);

  return {
    container,
    async render(element: ReactNode) {
      await act(async () => root.render(element));
    },
    async unmount() {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

const emptyStylesByDocument = new WeakMap<Document, CSSStyleDeclaration>();

function fallbackStyleDeclaration(ownerDocument: Document | null | undefined): CSSStyleDeclaration {
  const doc = ownerDocument ?? document;
  let style = emptyStylesByDocument.get(doc);
  if (!style) {
    style = doc.createElement('div').style;
    emptyStylesByDocument.set(doc, style);
  }
  return style;
}

const COMPUTED_STYLE_DEFAULTS: Record<string, string> = {
  boxSizing: 'border-box',
  lineHeight: '20px',
  paddingTop: '0px',
  paddingBottom: '0px',
  borderTopWidth: '0px',
  borderBottomWidth: '0px',
};

const CSS_PROP_DEFAULTS: Record<string, string> = {
  'box-sizing': 'border-box',
  'line-height': '20px',
  'padding-top': '0px',
  'padding-bottom': '0px',
  'border-top-width': '0px',
  'border-bottom-width': '0px',
};

/**
 * jsdom has no layout engine and runs an O(N_rules * N_nodes) CSS selector
 * cascade on every `getComputedStyle` call (e.g. Ant Design autoSize TextArea
 * / rc-motion / rc-overflow style probes against injected cssinjs sheets).
 * Proxy inline `element.style` directly with safe box-model defaults.
 */
export function stubComputedStyle() {
  return vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
    const style = element instanceof HTMLElement ? element.style : fallbackStyleDeclaration(element?.ownerDocument);
    return new Proxy(style, {
      get(target, prop, receiver) {
        if (prop === 'getPropertyValue') {
          return (name: string) => target.getPropertyValue(name) || CSS_PROP_DEFAULTS[name] || '';
        }
        const value = Reflect.get(target, prop, receiver) as unknown;
        if (typeof value === 'function') {
          return (value as (...args: unknown[]) => unknown).bind(target);
        }
        if (typeof value === 'string' && value !== '') {
          return value;
        }
        if (typeof prop === 'string' && prop in COMPUTED_STYLE_DEFAULTS) {
          return COMPUTED_STYLE_DEFAULTS[prop];
        }
        return value;
      },
    });
  });
}

export function stubLayoutApis() {
  // jsdom has no viewport measurement or pseudo-element layout.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', (media: string) => ({
    matches: false,
    media,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  stubComputedStyle();
}
