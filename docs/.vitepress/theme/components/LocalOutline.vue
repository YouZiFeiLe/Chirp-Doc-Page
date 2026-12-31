<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { onContentUpdated, useData } from 'vitepress'
import { ChevronRight, ArrowUp } from '@lucide/vue'

type Heading = { title: string, link: string, children?: Heading[] }
const props = defineProps<{ headers: Heading[], navHeight: number }>()
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const top = computed(() => en.value ? 'Back to top' : '回到顶部')
const label = computed(() => en.value ? 'On this page' : '本页目录')
const open = ref(false)
const panel = ref<HTMLElement>()
const button = ref<HTMLButtonElement>()
function collect(items: Heading[], depth = 0): (Heading & { depth: number })[] {
  return items.flatMap(h => [{ ...h, depth }, ...collect(h.children ?? [], depth + 1)])
}
const items = computed(() => collect(props.headers))
const current = ref('')
async function toggleOutline() {
  open.value = !open.value
  if (!open.value) return
  const offset = Math.max(140, (panel.value?.getBoundingClientRect().bottom ?? 0) + 16)
  current.value = items.value.filter(item => {
    const node = document.getElementById(decodeURIComponent(item.link.slice(1)))
    return node && node.getBoundingClientRect().top <= offset
  }).at(-1)?.link ?? ''
  await nextTick()
  const active = panel.value?.querySelector<HTMLElement>('[aria-current="location"]')
  const list = active?.parentElement
  if (list && active && active.offsetTop + active.offsetHeight > list.clientHeight) {
    list.scrollTop = active.offsetTop - list.clientHeight / 2
  }
}
function away(event: Event) {
  const target = event.target
  if (!(target instanceof Element) || target.closest('dialog[open]')) return
  if (!panel.value?.contains(target)) open.value = false
}
function cancel() {
  open.value = false
  button.value?.focus({ preventScroll: true })
}
function follow(e: MouseEvent, link: string) {
  if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
  const target = link === '#' ? document.querySelector<HTMLElement>('main h1')
    : document.getElementById(decodeURIComponent(link.slice(1)))
  if (target) {
    target.tabIndex = -1
    target.focus({ preventScroll: true })
  }
  open.value = false
}
onContentUpdated(() => { open.value = false })
onMounted(() => {
  document.addEventListener('pointerdown', away)
  document.addEventListener('focusin', away)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', away)
  document.removeEventListener('focusin', away)
})
</script>

<template>
  <div ref="panel" class="VPLocalNavOutlineDropdown" @keydown.esc.stop.prevent="cancel"
    :role="items.length ? undefined : 'navigation'" :aria-label="items.length ? undefined : label">
    <button v-if="items.length" ref="button" type="button" :aria-expanded="open"
      :aria-controls="open ? 'doc-outline-links' : undefined" @click="toggleOutline">
      <span class="menu-text">{{ label }}</span>
      <ChevronRight :size="16" aria-hidden="true" />
    </button>
    <a v-else href="#" class="back" @click="follow($event, '#')">{{ top }}</a>
    <nav v-if="open" id="doc-outline-links" class="items" :aria-label="label">
      <a class="top-link" href="#" @click="follow($event, '#')">{{ top }} <ArrowUp :size="15" aria-hidden="true" /></a>
      <a v-for="row in items" :key="row.link" class="outline-link" :href="row.link"
        :aria-current="current === row.link ? 'location' : undefined" :class="{ nested: row.depth > 0 }" @click="follow($event, row.link)">{{ row.title }}</a>
    </nav>
  </div>
</template>

<style scoped>
button, .back, .top-link {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 47px;
  padding: 8px 20px;
  line-height: 1.4;
  font-weight: 570;
  font-size: .88rem;
  color: var(--vp-c-text-2);
}
button:focus-visible, .back:focus-visible, .top-link:focus-visible { outline-offset: -3px; }
button[aria-expanded=true], button:hover, .top-link, .back:hover { color: var(--vp-c-brand-1); }
button[aria-expanded=true] svg { transform: rotate(90deg); }
.items {
  position: absolute;
  top: calc(100% - 3px);
  right: 14px;
  left: 14px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
  border-radius: 12px;
  max-height: calc(100dvh - var(--vp-nav-height) - 65px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 5px 6px;
  box-shadow: var(--vp-shadow-3);
}
.items a { min-height: 43px; padding-inline: 13px; font-size: .92rem; border-radius: 7px; }
.items a:hover { background-color: var(--doc-hover); color: var(--vp-c-brand-1); }
.top-link { border-bottom: 1px solid var(--doc-border); justify-content: space-between; }
.outline-link { display: flex; align-items: center; color: var(--vp-c-text-1); }
.outline-link.nested { padding-left: 28px; color: var(--vp-c-text-2); }
.items .outline-link[aria-current] { background: var(--doc-selected); color: var(--vp-c-brand-1); font-weight: 630; }
@media (min-width: 768px) {
  button, .back { padding-inline: 32px; }
  .items { width: 390px; left: auto; right: 24px; }
}
@media (min-width: 960px) {
  .items { right: auto; left: calc(var(--vp-sidebar-width) + 26px); }
}
</style>
