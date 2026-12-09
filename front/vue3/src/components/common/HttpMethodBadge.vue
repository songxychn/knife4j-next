<template>
  <span
    v-if="normalizedText"
    class="knife4j-http-method-badge"
    :class="[
      `knife4j-http-method-${colorKey}`,
      compact ? 'knife4j-http-method-compact' : '',
    ]"
  >
    {{ normalizedText }}
  </span>
</template>

<script>
const KNOWN_METHODS = new Set([
  'get',
  'post',
  'put',
  'delete',
  'patch',
  'head',
  'options',
  'trace',
]);

export default {
  name: 'HttpMethodBadge',
  props: {
    method: {
      type: String,
      default: '',
    },
    compact: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    normalizedText() {
      return String(this.method || '').trim().toUpperCase();
    },
    colorKey() {
      const lower = this.normalizedText.toLowerCase();
      return KNOWN_METHODS.has(lower) ? lower : 'default';
    },
  },
};
</script>
