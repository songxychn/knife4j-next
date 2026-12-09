<template>
  <a-layout-content class="knife4j-body-content" v-if="swaggerCurrentInstance">
    <a-row class="markdown-body editormd-preview-container" v-if="settings?.enableHomeCustom">
      <component :is="'MarkdownPreview'" :source="settings.homeCustomLocation || ''" />
    </a-row>
    <div class="home-page" v-else>
      <section class="home-hero">
        <img class="home-hero-mark" :src="knife4jMark" alt="" aria-hidden="true" />
        <div class="home-hero-tags">
          <span class="home-hero-pill home-hero-pill-primary">
            <CodeOutlined />
            <span>{{ specLabel }}</span>
          </span>
          <span class="home-hero-pill">
            <InfoCircleOutlined />
            <span>{{ versionLabel }}</span>
          </span>
        </div>
        <h1>{{ swaggerCurrentInstance.title || 'Knife4j' }}</h1>
        <div class="home-hero-description" v-if="swaggerCurrentInstance.description" v-html="swaggerCurrentInstance.description" />
      </section>

      <a-row :gutter="[16, 16]" class="home-stat-grid">
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card class="home-stat-card" size="small" :bordered="false">
            <div class="home-stat-card-inner">
              <div class="home-stat-icon home-stat-icon-primary">
                <ApiOutlined />
              </div>
              <div>
                <div class="home-stat-label">{{ $t('homePage.apiTotal') }}</div>
                <div class="home-stat-value">{{ apiTotal }}</div>
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card class="home-stat-card" size="small" :bordered="false">
            <div class="home-stat-card-inner">
              <div class="home-stat-icon home-stat-icon-success">
                <TagsOutlined />
              </div>
              <div>
                <div class="home-stat-label">{{ $t('homePage.groupName') }}</div>
                <div class="home-stat-value home-stat-text">{{ swaggerCurrentInstance.name || '-' }}</div>
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card class="home-stat-card" size="small" :bordered="false">
            <div class="home-stat-card-inner">
              <div class="home-stat-icon home-stat-icon-warning">
                <InfoCircleOutlined />
              </div>
              <div>
                <div class="home-stat-label">{{ $t('homePage.version') }}</div>
                <div class="home-stat-value home-stat-text">{{ versionLabel }}</div>
              </div>
            </div>
          </a-card>
        </a-col>
        <a-col :xs="24" :sm="12" :lg="6">
          <a-card class="home-stat-card" size="small" :bordered="false">
            <div class="home-stat-card-inner">
              <div class="home-stat-icon home-stat-icon-info">
                <CloudServerOutlined />
              </div>
              <div>
                <div class="home-stat-label">{{ $t('homePage.host') }}</div>
                <div class="home-stat-value home-stat-text">{{ hostLabel }}</div>
              </div>
            </div>
          </a-card>
        </a-col>
      </a-row>

      <a-row :gutter="[16, 16]" class="home-section-grid">
        <a-col :xs="24" :lg="14">
          <a-card class="home-card" size="small" :bordered="false">
            <template #title>
              <div class="home-card-title">
                <ApiOutlined />
                <span>{{ $t('homePage.methodDistribution') }}</span>
              </div>
            </template>
            <div class="method-grid" v-if="methodStats.length">
              <div class="method-item" v-for="method in methodStats" :key="method.method">
                <div class="method-item-header">
                  <http-method-badge :method="method.method" />
                  <span>{{ method.count }}</span>
                </div>
                <div class="method-progress">
                  <span :style="{ width: `${method.percent}%`, backgroundColor: method.color }"></span>
                </div>
                <div class="method-percent">{{ method.percent }}%</div>
              </div>
            </div>
            <a-empty v-else :description="$t('homePage.noApiData')" />
          </a-card>
        </a-col>

        <a-col :xs="24" :lg="10">
          <a-card class="home-card" size="small" :bordered="false">
            <template #title>
              <div class="home-card-title">
                <FileTextOutlined />
                <span>{{ $t('homePage.documentInfo') }}</span>
              </div>
            </template>
            <div class="meta-list">
              <div class="meta-row" v-for="item in metaRows" :key="item.key">
                <div class="meta-label">
                  <component :is="item.icon" />
                  <span>{{ $t(item.label) }}</span>
                </div>
                <div class="meta-value" v-html="item.value || '-'"></div>
              </div>
            </div>
          </a-card>
        </a-col>
      </a-row>
    </div>
  </a-layout-content>
</template>
<script>
import { computed, defineAsyncComponent } from 'vue'
import { useGlobalsStore } from '@/store/modules/global.js'
import knife4jMark from '@/assets/logo/knife4j-next-mark.svg'
import HttpMethodBadge from '@/components/common/HttpMethodBadge.vue'
import {
  ApiOutlined,
  CloudServerOutlined,
  CodeOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
  TagsOutlined,
  UserOutlined
} from '@ant-design/icons-vue'

const METHOD_COLORS = {
  GET: '#2563eb',
  POST: '#16a34a',
  PUT: '#d97706',
  DELETE: '#dc2626',
  PATCH: '#0891b2',
  HEAD: '#7c3aed',
  OPTIONS: '#4f46e5'
}

export default {
  props: {
    data: {
      type: Object
    }
  },
  components: {
    "MarkdownPreview": defineAsyncComponent(() => import('@/components/Markdown/index.vue')),
    HttpMethodBadge,
    ApiOutlined,
    CloudServerOutlined,
    CodeOutlined,
    FileTextOutlined,
    InfoCircleOutlined,
    LinkOutlined,
    SafetyCertificateOutlined,
    TagsOutlined,
    UserOutlined
  },
  setup() {
    const globalsStore = useGlobalsStore()
    const swaggerCurrentInstance = computed(() => {
      return globalsStore.swaggerCurrentInstance
    })

    const settings = computed(() => {
      return globalsStore.settings
    })

    const methodStats = computed(() => {
      const pathArrs = swaggerCurrentInstance.value?.pathArrs || []
      const total = pathArrs.reduce((sum, item) => sum + Number(item.count || 0), 0)

      return pathArrs
        .map(item => {
          const method = String(item.method || '').toUpperCase()
          const count = Number(item.count || 0)
          return {
            method,
            count,
            color: METHOD_COLORS[method] || '#4c96e8',
            percent: total > 0 ? Math.round((count / total) * 100) : 0
          }
        })
        .filter(item => item.method && item.count > 0)
    })

    const apiTotal = computed(() => {
      return methodStats.value.reduce((sum, item) => sum + item.count, 0)
    })

    const specLabel = computed(() => {
      const current = swaggerCurrentInstance.value || {}
      return `Swagger ${current.openApiBaseInfo?.swagger || current.groupVersion || '2.0'}`
    })

    const versionLabel = computed(() => {
      return swaggerCurrentInstance.value?.version || '-'
    })

    const hostLabel = computed(() => {
      return swaggerCurrentInstance.value?.host || '-'
    })

    const serviceAddressLabel = computed(() => {
      const current = swaggerCurrentInstance.value || {}
      const host = current.host || ''
      const basePath = current.basePath || ''
      if (host && basePath && basePath !== '/') {
        return `${host}${basePath}`
      }
      return host || basePath || '-'
    })

    const metaRows = computed(() => {
      const current = swaggerCurrentInstance.value || {}
      return [
        {
          key: 'author',
          label: 'homePage.author',
          value: current.contact,
          icon: 'UserOutlined'
        },
        {
          key: 'basePath',
          label: 'homePage.basePath',
          value: current.basePath,
          icon: 'LinkOutlined'
        },
        {
          key: 'serviceAddress',
          label: 'homePage.serviceAddress',
          value: serviceAddressLabel.value,
          icon: 'CloudServerOutlined'
        },
        {
          key: 'serviceUrl',
          label: 'homePage.serviceUrl',
          value: current.termsOfService,
          icon: 'SafetyCertificateOutlined'
        },
        {
          key: 'groupUrl',
          label: 'homePage.groupUrl',
          value: current.url,
          icon: 'LinkOutlined'
        },
        {
          key: 'groupLocation',
          label: 'homePage.groupLocation',
          value: current.location,
          icon: 'CloudServerOutlined'
        }
      ]
    })

    return {
      swaggerCurrentInstance,
      settings,
      methodStats,
      apiTotal,
      specLabel,
      versionLabel,
      hostLabel,
      metaRows,
      knife4jMark,
      title: 'knife4j'
    }
  }
};
</script>
<style scoped>
.home-page {
  padding: 20px 24px 28px;
  background: var(--k4j-bg-canvas, #f8fafc);
  min-height: 100%;
}

.home-hero {
  position: relative;
  padding: 24px 28px;
  margin-bottom: 16px;
  overflow: hidden;
  color: var(--k4j-text-primary, #0f172a);
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 52%, #eff6ff 100%);
  border: 1px solid #dbeafe;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
}

.home-hero-mark {
  position: absolute;
  right: 16px;
  bottom: -24px;
  width: 170px;
  height: 170px;
  opacity: 0.06;
  pointer-events: none;
}

.home-hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.home-hero-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  font-family: var(--k4j-font-mono);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 18px;
  color: #475569;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
}

.home-hero-pill-primary {
  color: #1d4ed8;
  background: #eff6ff;
  border-color: #bfdbfe;
}

.home-hero h1 {
  position: relative;
  max-width: 900px;
  margin: 0;
  color: #0f172a;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.3;
  word-break: break-word;
}

.home-hero-description {
  position: relative;
  max-width: 900px;
  margin-top: 8px;
  color: #475569;
  font-size: 13.5px;
  line-height: 1.65;
  word-break: break-word;
}

.home-hero-description :deep(p) {
  margin: 0;
}

.home-hero-description :deep(a) {
  color: #2563eb;
  text-decoration: none;
}

.home-stat-grid {
  margin-bottom: 0;
}

.home-stat-card,
.home-card {
  height: 100%;
  background: #ffffff;
  border: 1px solid #e2e8f0 !important;
  border-radius: 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.home-stat-card :deep(.ant-card-body) {
  padding: 15px 16px;
}

.home-stat-card-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.home-stat-card-inner > div:last-child {
  min-width: 0;
}

.home-stat-icon {
  display: inline-flex;
  flex: 0 0 38px;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  font-size: 18px;
  border-radius: 8px;
}

.home-stat-icon-primary {
  color: #2563eb;
  background: #eff6ff;
}

.home-stat-icon-success {
  color: #16a34a;
  background: #f0fdf4;
}

.home-stat-icon-warning {
  color: #d97706;
  background: #fffbeb;
}

.home-stat-icon-info {
  color: #0891b2;
  background: #ecfeff;
}

.home-stat-label {
  margin-bottom: 2px;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.home-stat-value {
  color: #0f172a;
  font-size: 22px;
  font-weight: 700;
  line-height: 28px;
  font-variant-numeric: tabular-nums;
}

.home-stat-text {
  max-width: 180px;
  overflow: hidden;
  font-size: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-section-grid {
  margin-top: 16px;
}

.home-card :deep(.ant-card-head) {
  min-height: 44px;
  border-bottom-color: #edf2f7;
}

.home-card :deep(.ant-card-head-title) {
  padding: 10px 0;
}

.home-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #0f172a;
  font-size: 13.5px;
  font-weight: 600;
}

.method-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
  gap: 12px;
}

.method-item {
  padding: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.method-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  color: #0f172a;
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.method-progress {
  height: 5px;
  overflow: hidden;
  background: #e2e8f0;
  border-radius: 999px;
}

.method-progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.method-percent {
  margin-top: 6px;
  color: #64748b;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}

.meta-list {
  display: flex;
  flex-direction: column;
}

.meta-row {
  display: grid;
  grid-template-columns: minmax(110px, 34%) minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #edf2f7;
}

.meta-row:last-child {
  border-bottom: 0;
}

.meta-label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: #64748b;
  font-size: 12.5px;
}

.meta-value {
  min-width: 0;
  color: #0f172a;
  font-size: 12.5px;
  line-height: 20px;
  overflow-wrap: anywhere;
}

.meta-value :deep(p) {
  margin: 0;
}

@media (max-width: 768px) {
  .home-page {
    padding: 12px;
  }

  .home-hero {
    padding: 18px 16px;
  }

  .home-hero h1 {
    font-size: 20px;
  }

  .meta-row {
    grid-template-columns: 1fr;
    gap: 4px;
  }
}
</style>
