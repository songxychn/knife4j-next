import React from 'react';

export interface HttpMethodVisual {
  accent: string;
  bg: string;
  border: string;
  text: string;
  antdColor: string;
}

const DEFAULT_METHOD_VISUAL: HttpMethodVisual = {
  accent: '#64748b',
  bg: '#f1f5f9',
  border: '#cbd5e1',
  text: '#334155',
  antdColor: 'default',
};

const METHOD_VISUALS: Record<string, HttpMethodVisual> = {
  GET: {
    accent: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    text: '#1d4ed8',
    antdColor: 'blue',
  },
  POST: {
    accent: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    text: '#047857',
    antdColor: 'green',
  },
  PUT: {
    accent: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
    text: '#b45309',
    antdColor: 'orange',
  },
  DELETE: {
    accent: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
    text: '#b91c1c',
    antdColor: 'red',
  },
  PATCH: {
    accent: '#0d9488',
    bg: '#f0fdfa',
    border: '#99f6e4',
    text: '#0f766e',
    antdColor: 'cyan',
  },
  HEAD: {
    accent: '#7c3aed',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    text: '#6d28d9',
    antdColor: 'purple',
  },
  OPTIONS: {
    accent: '#4f46e5',
    bg: '#eef2ff',
    border: '#c7d2fe',
    text: '#4338ca',
    antdColor: 'geekblue',
  },
  TRACE: {
    accent: '#db2777',
    bg: '#fdf2f8',
    border: '#fbcfe8',
    text: '#be185d',
    antdColor: 'magenta',
  },
  QUERY: {
    accent: '#0284c7',
    bg: '#f0f9ff',
    border: '#bae6fd',
    text: '#0369a1',
    antdColor: 'blue',
  },
};

// eslint-disable-next-line react-refresh/only-export-components
export function getHttpMethodVisual(method: string): HttpMethodVisual {
  return METHOD_VISUALS[method.toUpperCase()] ?? DEFAULT_METHOD_VISUAL;
}

export interface HttpMethodBadgeProps {
  method: string;
  size?: 'tab' | 'sidebar' | 'sm' | 'md';
  preserveCase?: boolean;
  style?: React.CSSProperties;
}

const KNOWN_METHOD_VARIANTS = new Set(['get', 'post', 'put', 'delete', 'patch', 'head', 'options', 'trace', 'query']);

const HttpMethodBadge: React.FC<HttpMethodBadgeProps> = ({ method, size = 'md', preserveCase = false, style }) => {
  const normalized = method.toLowerCase();
  const variant = KNOWN_METHOD_VARIANTS.has(normalized) ? normalized : 'default';
  const label = preserveCase ? method : method.toUpperCase();

  return (
    <span className={`knife4j-method-badge knife4j-method-badge-${size} knife4j-method-badge-${variant}`} style={style}>
      {label}
    </span>
  );
};

export default HttpMethodBadge;
