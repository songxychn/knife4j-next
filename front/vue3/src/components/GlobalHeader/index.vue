<template>
  <div class="header" :class="headerClass">
    <div class="header-left">
      <button type="button" class="trigger-btn" @click="toggle" aria-label="Toggle sidebar">
        <menu-unfold-outlined v-if="collapsed" />
        <menu-fold-outlined v-else />
      </button>
      <span class="knife4j-header-title" :title="documentTitle">{{ documentTitle }}</span>
    </div>

    <div class="right">
      <HeaderSearch
        v-if="settings.enableSearch"
        class="action search"
        :placeholder="$t('searchHolderText')"
        :onSearch="(value) => onSearch(value)"
        :onPressEnter="(value) => onPressEnter(value)"
      />
      <a-dropdown v-if="currentUser.name">
        <template #overlay>
          <a-menu class="menu">
            <a-menu-item v-if="settings.enableDocumentManage">
              <router-link to="/documentManager/Settings">
                <setting-outlined /> <span v-html="$t('settingText')"></span>
              </router-link>
            </a-menu-item>
            <a-menu-item @click="clearLocalCache">
              <delete-outlined /> <span v-html="$t('cacheText')"></span>
            </a-menu-item>
            <a-menu-divider />
            <a-menu-item key="langZh" @click="changeLanguage('zh-CN')">
              <environment-outlined /> 简体中文
            </a-menu-item>
            <a-menu-item key="langEn" @click="changeLanguage('en-US')">
              <environment-outlined /> English
            </a-menu-item>
            <a-menu-item key="langJp" @click="changeLanguage('ja-JP')">
              <environment-outlined /> 日本語
            </a-menu-item>
          </a-menu>
        </template>
        <span class="action account">
          <span class="name" v-html="$t('langText')"></span>
        </span>
      </a-dropdown>
      <a-spin v-else size="small" style="margin-left: 8px" />
    </div>
  </div>
</template>
<script>
import HeaderSearch from "../HeaderSearch/index.vue";
import { useGlobalsStore } from "@/store/modules/global.js";
import localStore from "@/store/local.js";
import { computed } from "vue";
import { useRouter } from "vue-router";
import { message } from "ant-design-vue";
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons-vue";
import { useI18n } from "vue-i18n";

export default {
  name: "GlobalHeader",
  emits: ["searchKey", "searchClear", "languageChange"],
  components: {
    HeaderSearch,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    SettingOutlined,
    DeleteOutlined,
    EnvironmentOutlined,
  },
  props: {
    documentTitle: {
      type: String,
      default: "Knife4j Next",
    },
    headerClass: {
      type: String,
    },
    currentUser: {
      type: Object,
    },
    collapsed: {
      type: Boolean,
    },
    onCollapse: {
      type: Function,
    },
    onNoticeVisibleChange: {
      type: Function,
    },
    onNoticeClear: {
      type: Function,
    },
    fetchingNotices: {
      type: Boolean,
    },
    notices: {
      type: Array,
    },
    onMenuClick: {
      type: Function,
      default: () => {},
    },
  },
  setup(props, { emit }) {
    const globalsStore = useGlobalsStore();
    const router = useRouter();

    const { t } = useI18n();

    return {
      settings: computed(() => {
        return globalsStore.settings;
      }),
      changeLanguage(language) {
        emit("languageChange", language);
      },
      handleMenuClick: () => {},
      jumpSettings: () => {
        router.push({ path: "/documentManager/Settings" });
      },
      toggle() {
        props.onCollapse(!props.collapsed);
      },
      onSearch(value) {
        if (value == undefined || value == null || value == "") {
          emit("searchClear");
        }
      },
      onPressEnter(value) {
        emit("searchKey", value);
      },
      onItemClick(item, tabProps) {
        // console(item, tabProps);
      },
      clearLocalCache() {
        try {
          localStore.clear();
        } catch (error) {}
        message.info(t("app.cacheCleared"));
      },
    };
  },
  methods: {},
};
</script>

<style lang="less" scoped>
@import "./index.less";
</style>
<style lang="less">
.ant-layout {
  min-height: 100vh;
  overflow-x: hidden;
}

.menu {
  .anticon {
    margin-right: 8px;
  }

  .ant-dropdown-menu-item {
    width: 160px;
  }
}
</style>
