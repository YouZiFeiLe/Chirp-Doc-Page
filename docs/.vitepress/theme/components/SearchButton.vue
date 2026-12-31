<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue'
import { useData } from 'vitepress'
import { Search } from '@lucide/vue'

const SearchDialog = defineAsyncComponent(() => import('./SearchDialog.vue'))
const { lang } = useData()
const label = computed(() => lang.value.startsWith('en') ? 'Search docs' : '搜索文档')
const modifier = ref('Ctrl')
const open = ref(false)
const button = ref<HTMLButtonElement>()
let previous: HTMLElement | null = null

function show() {
  if (open.value || document.querySelector('dialog[open]')) return
  previous = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
    ? document.activeElement : button.value ?? null
  open.value = true
}
function shortcut(e: KeyboardEvent) {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey) return
  const editing = e.target instanceof HTMLElement &&
    (e.target.isContentEditable || e.target.matches('input, textarea, select'))
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
      (!editing && e.key === '/' && !e.ctrlKey && !e.metaKey)) {
    e.preventDefault()
    show()
  }
}
function dismiss(cancelled: boolean) {
  open.value = false
  if (cancelled && previous?.isConnected) previous.focus({ preventScroll: true })
  previous = null
}
onMounted(() => {
  if (/Mac|iPhone|iPad/.test(navigator.platform)) modifier.value = '⌘'
  window.addEventListener('keydown', shortcut)
})
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>

<template>
  <div class="VPNavBarSearch">
    <div id="local-search">
      <button ref="button" type="button" class="doc-search" :aria-label="label + ' ' + modifier + ' K'"
        aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /" @click="show">
        <Search :size="18" aria-hidden="true" />
        <span>{{ label }}</span>
        <kbd aria-hidden="true">{{ modifier }} K</kbd>
      </button>
    </div>
    <SearchDialog v-if="open" @dismiss="dismiss" />
  </div>
</template>

<style scoped>
.VPNavBarSearch { display: flex; align-items: center; }
.doc-search {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  min-width: 44px;
  height: 44px;
  color: var(--vp-c-text-1);
  font-size: .9rem;
  font-weight: 540;
  line-height: 1.2;
}
span, kbd { display: none; }
@media (min-width: 768px) {
  .VPNavBarSearch { flex-grow: 1; }
}
@media (min-width: 960px) {
  .doc-search {
    width: 100%;
    min-width: 200px;
    padding: 0 12px;
    height: 36px;
    color: var(--vp-c-text-2);
    border: 1px solid var(--doc-border);
    background: var(--vp-c-bg);
    border-radius: 18px;
  }
  .doc-search:hover { border-color: var(--vp-c-brand-3); color: var(--vp-c-text-1); }
  span, kbd { display: block; }
  kbd { margin-left: auto; font: inherit; font-size: .8rem; }
}
</style>
