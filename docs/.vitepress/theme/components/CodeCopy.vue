<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData } from 'vitepress'
import { Check, Copy } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const state = ref<'idle' | 'copied' | 'manual'>('idle')
const message = computed(() => {
  if (state.value === 'manual') return en.value ? 'Copy manually' : '请手动复制'
  if (state.value === 'copied') return en.value ? 'Copied' : '已复制'
  return en.value ? 'Copy' : '复制'
})
let timer: ReturnType<typeof setTimeout>

async function copy(e: MouseEvent) {
  const button = e.currentTarget as HTMLButtonElement
  const code = button.parentElement?.querySelector('pre code')
  if (!code) return
  const clone = code.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.vp-copy-ignore, .diff.remove').forEach(n => n.remove())
  // Never paste an extra Return into a terminal.
  const text = (clone.textContent ?? '').replace(/\n+$/, '')
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(text)
    state.value = 'copied'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    state.value = 'manual'
  }
  timer = setTimeout(() => { state.value = 'idle' }, state.value === 'manual' ? 7000 : 2400)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" class="copy-command" :class="state" :title="message" @click="copy">
    <Check v-if="state === 'copied'" :size="17" aria-hidden="true" />
    <Copy v-else :size="17" aria-hidden="true" />
    <span role="status" aria-atomic="true">{{ message }}</span>
  </button>
</template>

<style scoped>
.copy-command {
  position: absolute;
  z-index: 3;
  top: 1px;
  right: 4px;
  display: flex;
  gap: 7px;
  align-items: center;
  padding-inline: 12px;
  height: 44px;
  border-radius: 8px;
  color: var(--vp-c-text-2);
  font: 540 .88rem/1 var(--vp-font-family-base);
}
.copy-command:is(:focus-visible, :hover) {
  color: var(--vp-c-brand-1);
  background-color: var(--doc-hover);
  outline-offset: -3px;
}
.copy-command.copied { color: var(--doc-success); }
.copy-command.manual { color: var(--doc-warning); background-color: var(--doc-warning-bg); }
</style>
