<script setup lang="ts">
defineProps<{ title: string, choices?: string[], note?: string, modelValue?: number }>()
defineEmits<{ 'update:modelValue': [number] }>()
</script>

<template>
  <figure class="diagram-panel">
    <figcaption>{{ title }}</figcaption>
    <div v-if="choices?.length" class="options" :class="{ four: choices.length === 4 }" role="group" :aria-label="title">
      <button
        v-for="(label, i) in choices" :key="i" type="button" :aria-pressed="i === modelValue"
        @click="$emit('update:modelValue', i)"
      >{{ label }}</button>
    </div>
    <slot />
    <div v-if="note || $slots.note" class="explanation" aria-live="polite" aria-atomic="true">
      <slot name="note">{{ note }}</slot>
    </div>
  </figure>
</template>

<style scoped>
.diagram-panel {
  container-type: inline-size;
  margin: 22px 0 26px;
  padding: clamp(13px, 3vw, 22px);
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--doc-border);
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.diagram-panel figcaption {
  margin: 0 0 16px;
  font-size: 16px;
  line-height: 1.55;
  font-weight: 640;
  color: inherit;
  text-align: start;
  text-wrap: pretty;
}
.options { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 18px; }
.options button {
  flex: 1 0 auto;
  max-width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--doc-border);
  background: var(--vp-c-bg);
  font: inherit;
  font-weight: 550;
  line-height: 1.4;
  border-radius: 9px;
  text-wrap: balance;
}
.options button:hover { background: var(--doc-hover); }
.options button[aria-pressed="true"] {
  color: var(--vp-c-brand-1);
  background: var(--doc-selected);
  border-color: currentColor;
  box-shadow: inset 0 -2px currentColor;
}
.explanation {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--doc-border);
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.7;
  text-wrap: pretty;
}
@container (max-width: 460px) {
  .options.four { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); }
  .options.four button { padding-inline: 6px; }
}
@media print { .diagram-panel { break-inside: avoid; } }
</style>
