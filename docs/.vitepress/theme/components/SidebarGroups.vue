<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useData, withBase, type DefaultTheme } from 'vitepress'
import { ChevronRight, X } from '@lucide/vue'
import { cycleMenu } from '../menuFocus'

const props = defineProps<{ items: DefaultTheme.SidebarItem[] }>()
const { page, lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const closeButton = ref<HTMLButtonElement>()
const isDrawer = ref(false)
const current = computed(() => '/' + page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, ''))
const expanded = reactive<Record<string, boolean>>({})
const contains = (group: DefaultTheme.SidebarItem) => group.items?.some(link => link.link === current.value)
const open = (group: DefaultTheme.SidebarItem) =>
  !group.text || (expanded[group.text] ?? (!group.collapsed || contains(group)))

// Keep the current link visible inside a long sidebar, without moving the article.
function revealCurrent() {
  const element = document.querySelector<HTMLElement>('#VPSidebarNav a[aria-current="page"]')
  const pane = element?.closest<HTMLElement>('.VPSidebar')
  if (!element || !pane) return
  const link = element.getBoundingClientRect()
  const box = pane.getBoundingClientRect()
  const style = getComputedStyle(pane)
  const start = box.top + Math.max(parseFloat(style.paddingTop) || 0, parseFloat(style.scrollPaddingTop) || 0)
  if (link.top < start || link.bottom > box.bottom) {
    pane.scrollTop += link.top - (start + box.bottom - link.height) / 2
  }
}
// VitePress owns the backdrop and page scroll lock. Keep focus within
// its mobile drawer and close it even when the active URL doesn't change.
let pane: HTMLElement | null = null
let observer: MutationObserver
let mobile: MediaQueryList
function closeDrawer(restore = false) {
  document.querySelector<HTMLElement>('.VPBackdrop')?.click()
  if (restore) nextTick(() => document.querySelector<HTMLElement>('.VPLocalNav .menu')?.focus({ preventScroll: true }))
}
function tab(e: KeyboardEvent) {
  if (pane && isDrawer.value) cycleMenu(pane, e)
}
function choose(e: MouseEvent) {
  if (!mobile.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  closeDrawer((e.currentTarget as HTMLElement).hasAttribute('aria-current'))
}
function drawerChanged() {
  if (!pane) return
  if (!mobile.matches && pane.classList.contains('open')) closeDrawer()
  isDrawer.value = mobile.matches && pane.classList.contains('open')
  if (isDrawer.value) {
    closeButton.value?.focus({ preventScroll: true })
    revealCurrent()
  }
}
onMounted(() => {
  pane = closeButton.value?.closest('.VPSidebar') ?? null
  if (!pane) return
  const label = pane.querySelector('#sidebar-aria-label')
  if (label) label.textContent = en.value ? 'Docs menu' : '文档目录'
  mobile = matchMedia('(max-width: 959px)')
  mobile.addEventListener('change', drawerChanged)
  observer = new MutationObserver(drawerChanged)
  observer.observe(pane, { attributes: true, attributeFilter: ['class'] })
  pane.addEventListener('keydown', tab)
  revealCurrent()
})
onBeforeUnmount(() => {
  mobile?.removeEventListener('change', drawerChanged)
  pane?.removeEventListener('keydown', tab)
  observer?.disconnect()
})
watch(current, async () => {
  const group = props.items.find(contains)
  if (group?.text) expanded[group.text] = true
  await nextTick()
  revealCurrent()
})
</script>

<template>
  <div :role="isDrawer ? 'dialog' : undefined" :aria-modal="isDrawer || undefined"
    :aria-labelledby="isDrawer ? 'sidebar-aria-label' : undefined">
    <button ref="closeButton" class="close-drawer" type="button" @click="closeDrawer(true)">
      {{ en ? 'Close docs menu' : '关闭目录' }}<X :size="18" aria-hidden="true" />
    </button>
    <div v-for="(group, i) in items" :key="group.text || i" class="doc-section">
      <h2 v-if="group.text">
        <button type="button" :aria-expanded="open(group)" :aria-controls="'doc-links-' + i"
          @click="expanded[group.text] = !open(group)">
          <ChevronRight :size="15" aria-hidden="true" />
          {{ group.text }}
        </button>
      </h2>
      <ul v-show="open(group)" :id="'doc-links-' + i" :class="{ indent: group.text }">
        <li v-for="item in group.items" :key="item.link">
          <a :href="withBase(item.link!)" @click="choose" :aria-current="item.link === current ? 'page' : undefined">
            {{ item.text }}
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.close-drawer { display: none; }
@media (max-width: 959px) {
  .close-drawer {
    display: flex;
    position: sticky;
    top: 0;
    z-index: 1;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 52px;
    margin-bottom: 5px;
    border-bottom: 1px solid var(--doc-border);
    padding-inline: 10px;
    font-size: .9rem;
    font-weight: 580;
    color: var(--vp-c-brand-1);
    background: var(--vp-sidebar-bg-color);
  }
  .close-drawer:focus-visible { outline-offset: -3px; }
}
.doc-section { font-size: .9rem; line-height: 1.5; padding-bottom: 4px; }
.doc-section button, .doc-section a {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  text-align: left;
  border-radius: 6px;
  min-height: 32px;
  padding: 4px 10px;
  color: var(--vp-c-text-1);
}
.doc-section button {
  padding-left: 6px;
  font-weight: 630;
  font-size: inherit;
  line-height: inherit;
}
.doc-section button svg { flex-shrink: 0; transition: transform .15s; }
.doc-section button[aria-expanded="true"] svg { transform: rotate(90deg); }
.indent { padding-left: 14px; }
.indent a { color: var(--vp-c-text-2); font-weight: 500; }
.doc-section a:hover, .doc-section button:hover { background: var(--doc-hover); color: var(--vp-c-text-1); }
.doc-section a[aria-current] {
  background: var(--doc-selected);
  color: var(--vp-c-brand-1);
  font-weight: 650;
}
.doc-section :focus-visible { outline-offset: -2px; }
@media (max-width: 959px), (pointer: coarse) {
  .doc-section button, .doc-section a { min-height: 44px; }
}
</style>
