import { HighlightStyle, defaultHighlightStyle } from '@codemirror/language';

const COLOR_TO_CSS_VAR: Record<string, string> = {
  '#404740': 'var(--k4j-syn-meta)',
  '#708': 'var(--k4j-syn-keyword)',
  '#219': 'var(--k4j-syn-atom)',
  '#164': 'var(--k4j-syn-number)',
  '#a11': 'var(--k4j-syn-string)',
  '#e40': 'var(--k4j-syn-special)',
  '#00f': 'var(--k4j-syn-def)',
  '#30a': 'var(--k4j-syn-local)',
  '#085': 'var(--k4j-syn-type)',
  '#167': 'var(--k4j-syn-class)',
  '#256': 'var(--k4j-syn-property)',
  '#00c': 'var(--k4j-syn-key)',
  '#940': 'var(--k4j-syn-comment)',
  '#f00': 'var(--k4j-syn-invalid)',
};

/**
 * Re-maps CodeMirror's default highlight tags to CSS custom properties so
 * syntax colors adapt instantly between light and dark schemes without
 * remounting or losing fold state.
 */
export const knife4jHighlightStyle = HighlightStyle.define(
  defaultHighlightStyle.specs.map((spec) => {
    const mappedColor = typeof spec.color === 'string' ? COLOR_TO_CSS_VAR[spec.color] : undefined;
    return mappedColor ? { ...spec, color: mappedColor } : spec;
  }),
);
