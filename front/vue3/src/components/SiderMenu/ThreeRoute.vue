<template>
  <router-link
    class="knife4j-sidebar-route-link"
    :class="{
      'knife4j-menu-api-deprecated': item.deprecated,
      [item.menuClass]: Boolean(item.menuClass),
    }"
    :to="item.path"
  >
    <my-icon v-if="item.icon" :type="item.icon" class="knife4j-sidebar-route-icon"></my-icon>
    <a-badge v-if="enableVersion && item.hasNew" status="processing" title="新接口" style="margin-bottom:2px;" />
    <http-method-badge v-if="item.method" :method="item.method" compact />
    <span class="knife4j-sidebar-route-name" :title="item.name">{{ item.name }}</span>
  </router-link>
</template>

<script>
import { useGlobalsStore } from '@/store/modules/global.js'
import HttpMethodBadge from '@/components/common/HttpMethodBadge.vue'
import { computed } from 'vue'

export default {
  components: {
    HttpMethodBadge,
  },
  props: {
    item: Object
  },
  setup() {
    const appStore = useGlobalsStore()
    return {
      enableVersion: computed(() => {
        return appStore.enableVersion;
      })
    }
  }
};
</script>
