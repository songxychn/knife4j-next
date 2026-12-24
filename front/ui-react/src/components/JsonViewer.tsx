import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Button, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { Compartment, EditorState } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  keymap,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import { foldGutter, foldKeymap, foldService, foldedRanges, syntaxHighlighting, unfoldAll } from '@codemirror/language';
import { knife4jHighlightStyle } from '../theme/codeMirrorTheme';
import { annotateJsonWithDescriptions } from '../utils/schemaDescription';
import { firstLevelFoldEffects, foldableJsonLanguage, type JsonDocument } from '../utils/jsonFolding';

class DescriptionWidget extends WidgetType {
  constructor(
    readonly description: string,
    readonly indentation: number,
  ) {
    super();
  }

  eq(other: DescriptionWidget) {
    return other.description === this.description && other.indentation === this.indentation;
  }

  toDOM() {
    const span = document.createElement('span');
    span.className = 'response-json-description';
    span.textContent = this.description;
    span.title = this.description;
    span.dataset.indentation = String(this.indentation);
    return span;
  }
}

function descriptionExtension(text: string, descMap: Map<string, string>) {
  let position = 0;
  const annotations = annotateJsonWithDescriptions(text, descMap).flatMap((line) => {
    position += line.code.length;
    const result = line.description
      ? [{ position, description: line.description, indentation: line.code.length - line.code.trimStart().length }]
      : [];
    position++;
    return result;
  });
  function decorate(view: EditorView) {
    const folds = new Map<number, number>();
    foldedRanges(view.state).between(0, view.state.doc.length, (from, to) => {
      folds.set(from, to);
    });
    return Decoration.set(
      annotations.map(({ position, description, indentation }) => {
        const foldedEnd = folds.get(position);
        // A folded container's description belongs after its closing bracket,
        // while an expanded container keeps the annotation on its opening line.
        const anchor = foldedEnd === undefined ? position : view.state.doc.lineAt(foldedEnd).to;
        return Decoration.widget({ widget: new DescriptionWidget(description, indentation), side: 1 }).range(anchor);
      }),
      true,
    );
  }
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = decorate(view);
        this.align(view);
      }
      update(update: ViewUpdate) {
        if (foldedRanges(update.state) !== foldedRanges(update.startState)) {
          this.decorations = decorate(update.view);
        }
        if (
          update.geometryChanged ||
          update.viewportChanged ||
          foldedRanges(update.state) !== foldedRanges(update.startState)
        ) {
          this.align(update.view);
        }
      }
      align(view: EditorView) {
        // Use actual rendered code width, including CJK text and folded nodes.
        // Short lines share a nearby tab stop that follows their indentation;
        // long lines retain a minimum gap instead of overlapping the annotation.
        view.requestMeasure({
          key: this,
          read: () =>
            Array.from(view.dom.querySelectorAll<HTMLElement>('.response-json-description')).map((note) => {
              const line = note.closest<HTMLElement>('.cm-line')!;
              const range = document.createRange();
              range.setStart(line, 0);
              range.setEndBefore(note);
              const codeEnd = range.getBoundingClientRect().right;
              const codeStart = line.getBoundingClientRect().left + parseFloat(getComputedStyle(line).paddingLeft);
              const column = codeStart + (28 + Number(note.dataset.indentation)) * view.defaultCharacterWidth;
              return { note, margin: Math.max(12, column - codeEnd) };
            }),
          write: (measurements) => {
            for (const { note, margin } of measurements) {
              if (Math.abs((parseFloat(note.style.marginLeft) || 0) - margin) > 0.5) {
                note.style.marginLeft = `${margin}px`;
              }
            }
          },
        });
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}

const theme = EditorView.theme({
  '&': {
    fontSize: '13px',
    background: 'var(--k4j-code-bg)',
    color: 'var(--k4j-code-text)',
    borderRadius: '4px',
    height: 'var(--knife4j-json-viewer-height, auto)',
    '--response-description-width': '200px',
  },
  '@media (max-width: 600px)': {
    '&': { '--response-description-width': '140px' },
  },
  '.cm-scroller': {
    overflow: 'auto',
    height: 'var(--knife4j-json-viewer-height, auto)',
    maxHeight: 'var(--knife4j-json-viewer-max-height, 400px)',
    fontFamily: "Menlo, Monaco, Consolas, 'Courier New', monospace",
  },
  '.cm-content': { padding: '12px 0' },
  '.cm-selectionBackground': {
    backgroundColor: 'var(--k4j-code-selection-unfocused-bg)',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': {
    backgroundColor: 'var(--k4j-code-selection-bg)',
  },
  '.cm-content ::selection': {
    backgroundColor: 'var(--k4j-code-selection-bg)',
  },
  '.cm-line': { paddingRight: '16px' },
  '@media (hover: hover)': {
    '.cm-line:hover': { backgroundColor: 'var(--k4j-code-hover-bg)' },
    '.cm-line:hover .response-json-description': {
      color: 'var(--k4j-code-hover-accent)',
      borderLeftColor: 'var(--k4j-code-hover-border)',
      fontWeight: '600',
    },
  },
  '.cm-gutters': { background: 'var(--k4j-code-bg)', border: 'none', color: 'var(--k4j-code-gutter-text)' },
  '.cm-foldGutter .cm-gutterElement': { padding: '0 6px', cursor: 'pointer' },
  '.cm-foldPlaceholder': {
    backgroundColor: 'var(--k4j-bg-muted)',
    border: '1px solid var(--k4j-border)',
    color: 'var(--k4j-text-secondary)',
    borderRadius: '4px',
    padding: '0 5px',
  },
  '.response-json-description': {
    display: 'inline-block',
    verticalAlign: 'top',
    marginLeft: '12px',
    width: 'var(--response-description-width)',
    boxSizing: 'border-box',
    paddingLeft: '12px',
    borderLeft: '1px solid var(--k4j-border)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '12px',
    color: 'var(--k4j-text-tertiary)',
    userSelect: 'none',
  },
});

export default function JsonViewer({
  model,
  resetKey = model,
  descMap,
  showDescription = false,
  height,
  maxHeight = 400,
  ariaLabel,
  lineWrapping = true,
  wrapEditor,
}: {
  model: JsonDocument;
  resetKey?: unknown;
  descMap?: Map<string, string>;
  showDescription?: boolean;
  height?: number | string;
  maxHeight?: number | string;
  ariaLabel?: string;
  lineWrapping?: boolean;
  wrapEditor?: (editor: ReactNode) => ReactNode;
}) {
  const { t } = useTranslation();
  const resolvedAriaLabel = ariaLabel ?? t('json.viewer');
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const descriptions = useMemo(() => new Compartment(), []);
  const annotations = useMemo(
    () => (model.valid && showDescription && descMap ? descriptionExtension(model.text, descMap) : []),
    [model, descMap, showDescription],
  );

  useEffect(() => {
    if (!containerRef.current || !model.valid) return;
    const foldByLine = new Map<number, (typeof model.folds)[number]>();
    for (const range of model.folds) {
      if (!foldByLine.has(range.lineStart)) foldByLine.set(range.lineStart, range);
    }
    let state = EditorState.create({
      doc: model.text,
      extensions: [
        EditorState.readOnly.of(true),
        EditorState.lineSeparator.of('\n'),
        EditorView.editable.of(false),
        EditorView.contentAttributes.of({ tabindex: '0', 'aria-label': resolvedAriaLabel }),
        foldableJsonLanguage,
        syntaxHighlighting(knife4jHighlightStyle),
        foldService.of((_state, from) => foldByLine.get(from) ?? null),
        foldGutter(),
        keymap.of(foldKeymap),
        descriptions.of([]),
        theme,
        ...(lineWrapping ? [EditorView.lineWrapping] : []),
      ],
    });
    state = state.update({ effects: firstLevelFoldEffects(state, model.folds) }).state;
    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // A new response resets folds even when its text is unchanged; other viewers reset when their model changes.
  }, [resetKey, model, descriptions, resolvedAriaLabel, lineWrapping]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: descriptions.reconfigure(annotations) });
  }, [annotations, descriptions, resetKey, model, resolvedAriaLabel, lineWrapping]);

  const resolvedHeight = height !== undefined ? (typeof height === 'number' ? `${height}px` : height) : 'auto';
  const resolvedMaxHeight =
    height !== undefined ? 'none' : typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;
  const editorContainerStyle = {
    '--knife4j-json-viewer-height': resolvedHeight,
    '--knife4j-json-viewer-max-height': resolvedMaxHeight,
    ...(height !== undefined ? { height: resolvedHeight } : {}),
  } as CSSProperties;
  const editor = <div ref={containerRef} style={editorContainerStyle} />;

  return (
    <div data-json-viewer>
      {model.folds.length > 0 && (
        <Space style={{ marginBottom: 6 }}>
          <Button size="small" onClick={() => viewRef.current && unfoldAll(viewRef.current)}>
            {t('json.expandAll')}
          </Button>
          <Button
            size="small"
            onClick={() => {
              const view = viewRef.current;
              if (view) view.dispatch({ effects: firstLevelFoldEffects(view.state, model.folds) });
            }}
          >
            {t('json.collapseToFirstLevel')}
          </Button>
        </Space>
      )}
      {wrapEditor ? wrapEditor(editor) : editor}
    </div>
  );
}
