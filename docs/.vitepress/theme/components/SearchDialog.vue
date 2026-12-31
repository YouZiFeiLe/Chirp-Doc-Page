<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { ArrowUpRight, BookOpen, CornerDownLeft, List, Search, X } from '@lucide/vue'
import localIndexes from '@localSearchIndex'
import { createSearch } from '../../search-runtime.mjs'
import { menuLinks, quickLinks } from '../../shortcuts.mjs'
import { selectedLookup, type Lookup } from '../lookup'

type Result = { id: string, title: string, titles: string[], lookup?: Lookup, path?: string, method?: string, prefix?: boolean, summary?: string }
const emit = defineEmits<{ dismiss: [cancelled: boolean] }>()
const { lang, localeIndex, theme } = useData()
const router = useRouter()
const closeMenu = inject<() => void>('close-screen')
const en = computed(() => lang.value.startsWith('en'))
const dialog = ref<HTMLDialogElement>()
const field = ref<HTMLInputElement>()
const query = ref('')
const selected = ref(0)
const details = ref(false)
const failed = ref(false)
const find = shallowRef<(term: string) => Result[]>()
const searching = computed(() => Boolean(query.value.trim()))
const quick = computed<Result[]>(() => quickLinks.map(link => ({
  title: link.title[en.value ? 1 : 0], id: (en.value ? '/en' : '') + link.href, titles: [],
})))
const results = computed(() => searching.value ? find.value?.(query.value) ?? [] : quick.value)
const canSummarize = computed(() => results.value.some(item => item.summary && !item.lookup))
const keys = computed(() => ({
  close: en.value ? 'Close search' : '关闭搜索',
  label: en.value ? 'Search docs' : '搜索文档',
  reset: en.value ? 'Clear search' : '清空搜索',
  details: en.value ? 'Show summaries' : '显示摘要',
}))
const state = computed(() => {
  if (!searching.value) return en.value ? 'Common tasks' : '常用操作'
  if (failed.value) return en.value ? 'Couldn’t load search' : '无法载入搜索'
  if (!find.value) return en.value ? 'Loading search…' : '正在载入搜索…'
  if (!results.value.length) return en.value ? 'No results' : '没有找到相关内容'
  const count = results.value.length
  return en.value ? (count === 1 ? '1 result' : count + ' results') : count + ' 条结果'
})

async function load() {
  failed.value = false
  try {
    const data = await localIndexes[localeIndex.value]()
    find.value = createSearch(data.default, menuLinks(theme.value.sidebar, theme.value.nav, en.value))
  } catch {
    failed.value = true
  }
}

function clear() {
  query.value = ''
  field.value?.focus()
}
function dismiss(cancelled = true) {
  dialog.value?.close()
  emit('dismiss', cancelled)
}
async function choose(result?: Result) {
  if (!result) return
  selectedLookup.value = undefined
  dismiss(false)
  closeMenu?.()
  if (document.querySelector('.VPSidebar.open')) document.querySelector<HTMLElement>('.VPBackdrop')?.click()
  await router.go(withBase(result.id))
  await nextTick()
  // The first navigation from a hydrated page can replace the page instance
  // even when only the hash changed. Apply the filter on the final instance.
  selectedLookup.value = result.lookup
  await nextTick()
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1))) ??
    document.querySelector<HTMLElement>('main h1')
  if (target) {
    target.tabIndex = -1
    target.focus({ preventScroll: true })
  }
}
function activate(event: MouseEvent, result: Result) {
  if (event.button !== 0 || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  choose(result)
}
function hover(e: MouseEvent, index: number) {
  if (e.movementX || e.movementY) selected.value = index
}
function move(e: KeyboardEvent) {
  if (e.isComposing || !results.value.length) return
  if (e.key === 'Enter') {
    e.preventDefault()
    choose(results.value[selected.value])
    return
  }
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
  e.preventDefault()
  const count = results.value.length
  selected.value = (selected.value + (e.key === 'ArrowUp' ? -1 : 1) + count) % count
  reveal()
}
function reveal() {
  nextTick(() => dialog.value?.querySelector('.result.selected')?.scrollIntoView({ block: 'nearest' }))
}
watch(results, () => {
  selected.value = 0
  nextTick(() => dialog.value?.querySelector('.list')?.scrollTo(0, 0))
})
watch(details, reveal)
onMounted(() => {
  dialog.value?.showModal()
  field.value?.focus({ preventScroll: true })
  load()
})
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="VPLocalSearchBox vp-raw" :aria-label="keys.label" @cancel.prevent="dismiss()"
      @click.self="dismiss()" @keydown.esc.stop.prevent @keyup.esc.stop.prevent="!$event.isComposing && dismiss()">
      <div class="shell">
        <div class="bar">
          <Search :size="20" class="glass" aria-hidden="true" />
          <input ref="field" id="localsearch-input" v-model="query" :aria-label="keys.label"
            :placeholder="en ? 'Search docs, codes, paths' : '搜索主题、错误码或接口路径'"
            type="text" role="combobox" aria-controls="search-results" aria-autocomplete="list" aria-expanded="true"
            :aria-activedescendant="results.length ? 'result-' + selected : undefined"
            maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" autofocus
            enterkeyhint="search" @keydown="move" />
          <button v-if="query" type="button" :aria-label="keys.reset" :title="keys.reset" @click="clear"><X :size="17" /></button>
          <button class="close" type="button" :aria-label="keys.close" @click="dismiss()">{{ en ? 'Close' : '关闭' }}</button>
        </div>
        <div class="meta">
          <span role="status">{{ state }}</span>
          <button type="button" :aria-pressed="details" :disabled="!canSummarize" @click="details = !details">
            <List v-if="details" :size="16" aria-hidden="true" /><BookOpen v-else :size="16" aria-hidden="true" />
            {{ keys.details }}
          </button>
        </div>
        <div class="list">
          <div id="search-results" role="listbox" :aria-label="state">
            <a v-for="(item, i) in results" :id="'result-' + i" :key="item.lookup?.value ?? item.id" :href="withBase(item.id)"
              class="result" :class="{ selected: selected === i }" role="option" :aria-selected="selected === i"
              tabindex="-1" @click="activate($event, item)" @mousemove="hover($event, i)">
              <span class="match">
                <span v-if="item.titles.length" class="trail">{{ item.titles.join(' › ') }}</span>
                <span class="name">
                  <code v-if="item.lookup || item.path">{{ item.method ? item.method + ' ' : '' }}{{ item.lookup?.value ?? item.path }}</code>
                  {{ item.prefix ? (en ? 'Filter routes by prefix' : '按前缀筛选接口') : item.title }}
                </span>
                <span v-if="details && item.summary && !item.lookup" class="summary">{{ item.summary }}</span>
              </span>
              <CornerDownLeft v-if="selected === i" :size="17" aria-hidden="true" />
              <ArrowUpRight v-else :size="16" aria-hidden="true" />
            </a>
          </div>
          <div v-if="searching && failed" class="empty">
            <button type="button" @click="load">{{ en ? 'Try again' : '重新载入' }}</button>
          </div>
          <div v-else-if="searching && find && !results.length" class="empty">
            <p>{{ en ? 'Try a shorter phrase, such as “invite” or “renew”.' : '试试短一点的词，比如「邀请」或「换证」。' }}</p>
            <button type="button" @click="clear">{{ en ? 'Show common tasks' : '查看常用操作' }}</button>
          </div>
        </div>
        <footer>
          <span><kbd>↑</kbd> <kbd>↓</kbd> {{ en ? 'Select' : '选择' }}</span>
          <span><kbd>Enter</kbd> {{ en ? 'Open' : '打开' }}</span>
          <span><kbd>Esc</kbd> {{ en ? 'Close' : '关闭' }}</span>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
:global(html:has(dialog.VPLocalSearchBox[open])) { overflow: hidden; }
dialog {
  position: fixed;
  inset: clamp(12px, 9dvh, 100px) 0 auto;
  margin: auto;
  padding: 0;
  width: min(calc(100% - 32px), 690px);
  max-width: none;
  max-height: none;
  border: 1px solid var(--doc-border);
  border-radius: 18px;
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  box-shadow: 0 16px 66px #02122b3d;
}
dialog::backdrop { background: #00172f73; }
.shell { display: flex; flex-direction: column; max-height: 80dvh; }
.bar, .meta, button, .result, footer, .name { display: flex; align-items: center; }
.bar { padding: 6px 12px 6px 20px; border-bottom: 1px solid var(--vp-c-divider); }
.bar:focus-within { border-color: var(--vp-c-brand-1); }
.glass, .result > svg { flex-shrink: 0; }
.glass { color: var(--vp-c-brand-1); }
input {
  width: 0;
  flex: 1;
  padding: 0 10px;
  min-height: 48px;
  font-size: 1rem;
  line-height: 1.45;
  outline: none;
  color: inherit;
}
input::placeholder { color: var(--vp-c-text-2); }
button {
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
  gap: 6px;
  padding: 0 8px;
  border-radius: 8px;
  font-size: .9rem;
  font-weight: 560;
}
button:hover:not(:disabled) { background: var(--doc-hover); }
button:disabled { visibility: hidden; }
.close, .empty button, button[aria-pressed=true] { color: var(--vp-c-brand-1); }
.meta { justify-content: space-between; padding: 1px 14px 1px 22px; color: var(--vp-c-text-2); font-size: .86rem; font-weight: 600; }
.meta button { font-size: inherit; }
.list { padding: 0 10px 10px; overflow: auto; overscroll-behavior: contain; min-height: 0; }
.result { border-radius: 10px; padding: 10px 13px; gap: 16px; min-height: 47px; line-height: 1.5; }
.result + .result { margin-top: 2px; }
.result.selected { background: var(--doc-selected); color: var(--vp-c-brand-1); }
.match { flex-grow: 1; display: grid; gap: 3px; min-width: 0; overflow-wrap: anywhere; }
.name { gap: 8px; flex-wrap: wrap; font-size: 1rem; font-weight: 590; text-wrap: pretty; }
.trail, .summary { color: var(--vp-c-text-2); font-size: .85rem; }
.summary { line-height: 1.6; }
code { font-size: .9rem; font-weight: 600; }
.empty { padding: 20px 14px; line-height: 1.6; }
.empty button { padding: 0; margin-top: 10px; }
footer { gap: 18px; padding: 12px 22px; border-top: 1px solid var(--vp-c-divider); font-size: .82rem; color: var(--vp-c-text-2); }
kbd { font: inherit; font-weight: 610; }
@media (max-width: 639px), (max-height: 520px) {
  dialog { inset: 8px 0 auto; width: calc(100% - 16px); border-radius: 14px; }
  .shell { max-height: calc(100dvh - 20px); }
  .bar { padding: 3px 5px 3px 14px; }
  .meta { padding: 0 7px 0 14px; }
  .list { padding: 0 5px 7px; }
  .result { padding: 10px; gap: 10px; }
  footer { display: none; }
}
@media (max-width: 380px) { .glass { display: none; } .bar { padding-left: 4px; } }
</style>
