<template>
  <div id="app">
    <a-config-provider :locale="antDesignLocale" :theme="knife4jTheme">
      <a-spin :spinning="showLoading" :tip="loadingTip">
        <router-view />
      </a-spin>
    </a-config-provider>
  </div>
</template>
<script setup>

import { useGlobalsStore } from '@/store/modules/global.js'
import { normalizeLanguage } from '@/lang/index.js'
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import enUS from 'ant-design-vue/es/locale/en_US'
import jaJP from 'ant-design-vue/es/locale/ja_JP'

const store = useGlobalsStore()
const { t } = useI18n()

const antDesignLocales = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ja-JP': jaJP,
}

const knife4jTheme = {
  token: {
    colorPrimary: '#2563eb',
    colorInfo: '#2563eb',
    colorTextBase: '#0f172a',
    colorBorder: '#e2e8f0',
    colorBorderSecondary: '#edf2f7',
    borderRadius: 6,
    fontSize: 13,
  },
  components: {
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemSelectedBg: '#eff6ff',
      itemSelectedColor: '#1d4ed8',
      itemHoverBg: '#f1f5f9',
      itemHeight: 34,
      itemBorderRadius: 6,
    },
    Table: {
      headerBg: '#f8fafc',
      headerColor: '#334155',
      borderColor: '#e2e8f0',
      rowHoverBg: '#f8fafc',
    },
    Tabs: {
      cardBg: '#f1f5f9',
    },
  },
}

const showLoading = computed(() => {
  return store.loading.show
})
const loadingTip = computed(() => {
  return store.loading.text || t('app.loading')
})
const antDesignLocale = computed(() => {
  return antDesignLocales[normalizeLanguage(store.language)]
})

watchEffect(() => {
  document.documentElement.lang = normalizeLanguage(store.language)
})
</script>

<style>
:root {
  --k4j-bg-canvas: #f8fafc;
  --k4j-bg-surface: #ffffff;
  --k4j-bg-subtle: #f8fafc;
  --k4j-bg-muted: #f1f5f9;
  --k4j-bg-sider: #f8fafc;
  --k4j-border: #e2e8f0;
  --k4j-border-subtle: #edf2f7;
  --k4j-text-primary: #0f172a;
  --k4j-text-secondary: #475569;
  --k4j-text-muted: #64748b;
  --k4j-accent: #2563eb;
  --k4j-accent-bg: #eff6ff;
  --k4j-accent-border: #bfdbfe;
  --k4j-radius-sm: 6px;
  --k4j-radius-md: 8px;
  --k4j-radius-lg: 12px;
  --k4j-header-height: 44px;
  --k4j-footer-height: 28px;
  --k4j-font-sans: -apple-system, BlinkMacSystemFont, 'Inter', 'PingFang SC', 'Source Han Sans CN', 'Hiragino Sans GB',
    'Microsoft YaHei', sans-serif;
  --k4j-font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono',
    monospace;
}

* {
  font-family: var(--k4j-font-sans);
}

/* Ace relies on monospace metrics to keep cursor and text positions aligned. */
.ace_editor,
.ace_editor * {
  font-family: Monaco, Menlo, Consolas, 'Liberation Mono', monospace !important;
  font-variant-ligatures: none;
  letter-spacing: 0 !important;
}

body {
  margin: 0;
  color: var(--k4j-text-primary);
  background: var(--k4j-bg-surface);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

html {
  overflow: hidden;
}

/* Apply subtle modern slate scrollbars to nested scrolling panes. */
* {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}

@supports not (scrollbar-color: auto) {
  ::-webkit-scrollbar {
    width: 6px;
    background-color: transparent;
  }

  ::-webkit-scrollbar:horizontal {
    height: 6px;
  }

  ::-webkit-scrollbar-track {
    background-color: transparent;
    border-radius: 10px;
  }

  ::-webkit-scrollbar-thumb {
    background-color: #cbd5e1;
    border-radius: 10px;
    transition: all 0.2s ease-in-out;
  }

  ::-webkit-scrollbar-thumb:hover {
    cursor: pointer;
    background-color: #94a3b8;
  }
}
</style>
