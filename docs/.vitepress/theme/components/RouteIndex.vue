<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ChevronRight, Search, X, ArrowUpRight } from '@lucide/vue'
import upstream from '../../../../upstream.json'
import { useLookup } from '../lookup'
import groups from '../../data/routes.json'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const source = 'https://github.com/' + upstream.repository + '/blob/' + upstream.revision + '/'
const field = ref<HTMLInputElement>()
const query = ref('')
useLookup('api', value => {
  if (groups.some(group => group.items.some(row => row.path.startsWith(value)))) query.value = value
})
const total = groups.reduce((n, g) => n + g.items.length, 0)
const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase()
const term = computed(() => norm(query.value).replace(/^post\s+/, ''))
const results = computed(() => {
  const tokens = term.value.split(/\s+/)
  return groups.map(group => ({
    ...group,
    items: group.items.filter(item => {
      if (term.value.startsWith('/') && tokens.length === 1) return item.path.startsWith(term.value)
      const haystack = norm([item.path, item.fields, item.zh, item.en, group.zh, group.en].join(' '))
      return tokens.every(token => haystack.includes(token))
    }).sort((a, b) => Number(b.path === term.value) - Number(a.path === term.value)),
  })).filter(group => group.items.length).sort((a, b) =>
    Number(b.items[0].path === term.value) - Number(a.items[0].path === term.value))
})
const count = computed(() => results.value.reduce((n, g) => n + g.items.length, 0))
function clear() {
  query.value = ''
  field.value?.focus()
}
function limit(path: string, bytes: number) {
  if (path === '/session/profile') return en.value ? 'Exactly 32 B' : '固定 32 B'
  if (path === '/room/signal') return en.value ? 'Up to 256 KiB per frame' : '每帧 ≤ 256 KiB'
  return '≤ ' + (bytes >= 1024 ? bytes / 1024 + ' KiB' : bytes + ' B')
}
</script>

<template>
  <div class="route-index">
    <div class="route-input">
      <Search aria-hidden="true" :size="19" />
      <input ref="field" v-model="query" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"
        :aria-label="en ? 'Search inner routes, fields and actions' : '搜索隧道内的路径、字段或用途'"
        :placeholder="en ? 'Try avatar, entry_id or /files/' : '试试「头像」、entry_id 或 /files/'"
        @keydown.esc="clear" />
      <button v-if="query" :aria-label="en ? 'Clear search' : '清空搜索'" type="button" @click="clear"><X aria-hidden="true" :size="19" /></button>
    </div>
    <div class="match-count" role="status">
      {{ en ? count + ' of ' + total + ' routes' : '显示 ' + count + ' / ' + total + ' 条路径' }}
    </div>
    <div v-if="!count" class="no-results">
      <template v-if="en">Try a shorter path or check the <a href="#public">public routes</a>.</template>
      <template v-else>试试短一点的路径，也可以查上方的<a href="#public">公网接口</a>。</template>
    </div>
    <details v-for="(group, i) in results" :key="group.en + term" :open="!!term || i === 0">
      <summary>
        <ChevronRight :size="17" aria-hidden="true" /><span>{{ en ? group.en : group.zh }}</span>
        <span class="amount">{{ group.items.length }}</span>
      </summary>
      <dl>
        <div v-for="item in group.items" :key="item.path" class="endpoint">
          <dt>
            <code>{{ item.path }}</code><span>{{ limit(item.path, item.limit) }}</span>
          </dt>
          <dd>{{ en ? item.en : item.zh }}</dd>
          <dd class="fields">
            <span>{{ item.path === '/room/signal' ? (en ? 'Headers' : '请求头') : (en ? 'Body' : '正文') }}</span>
            <code>{{ item.fields }}</code>
            <a :href="source + item.source" target="_blank" rel="noopener noreferrer" :aria-label="(en ? 'Go source for ' : '查看源码 ') + item.path">
              {{ en ? 'Source' : '源码' }}<ArrowUpRight :size="14" aria-hidden="true" />
            </a>
          </dd>
        </div>
      </dl>
    </details>
  </div>
</template>

<style scoped>
.route-index { scroll-margin-top: 120px; container-type: inline-size; margin: 18px 0 28px; color: var(--vp-c-text-1); font-size: 14px; line-height: 1.65; overflow-wrap: anywhere; }
.route-input { scroll-margin-top: 125px; display: flex; align-items: center; gap: 10px; padding-inline: 14px 3px; border-radius: 10px; border: 1px solid var(--doc-border); background: var(--vp-c-bg); color: var(--vp-c-text-2); }
.route-input:focus-within { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.route-input input { flex: 1; min-width: 0; padding: 10px 0; height: 48px; font-size: 16px; color: var(--vp-c-text-1); outline: none; text-overflow: ellipsis; }
.route-input button { width: 44px; height: 44px; display: grid; place-items: center; }
.match-count { margin: 10px 2px; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }
.no-results { padding: 14px; background: var(--vp-c-bg-alt); border-radius: 10px; }
.route-index details { margin: 0; padding: 0; border: 1px solid var(--doc-border); background: var(--vp-c-bg); border-radius: 11px; }
.route-index details + details { margin-top: 7px; }
.route-index summary { margin: 0; display: flex; cursor: pointer; align-items: center; min-height: 48px; gap: 6px; padding: 10px 16px 10px 12px; font-weight: 620; font-size: 15px; list-style: none; border-radius: 10px; }
summary::-webkit-details-marker { display: none; }
summary:hover { background: var(--doc-hover); }
summary svg { flex: none; color: var(--vp-c-text-2); }
details[open] summary { background: var(--vp-c-bg-alt); border-radius: 10px 10px 0 0; }
details[open] summary svg { transform: rotate(90deg); color: var(--vp-c-brand-1); }
.amount { white-space: nowrap; flex: none; font-variant-numeric: tabular-nums; color: var(--vp-c-text-2); font-weight: 500; margin-left: auto; }
dl, dd { margin: 0; }
.endpoint { padding: 13px 16px; border-top: 1px solid var(--doc-border); }
dt, .fields { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 12px; }
dt { justify-content: space-between; }
dt span, .fields { color: var(--vp-c-text-2); font-size: 13px; }
dd { margin-top: 6px; }
.endpoint code { background: transparent; padding: 0; white-space: normal; font-size: 13px; overflow-wrap: anywhere; word-break: normal; color: inherit; }
.endpoint dt code { color: var(--vp-c-brand-1); font-weight: 600; font-size: 14px; }
.fields { gap: 2px 9px; }
.fields code { flex: 1 1 140px; }
.fields a { display: inline-flex; align-items: center; min-height: 28px; gap: 2px; margin-left: auto; text-decoration: underline; }
@container (max-width: 410px) {
  .route-input { gap: 7px; padding-left: 10px; }
  .endpoint { padding: 12px; }
  .fields { display: grid; grid-template-columns: auto minmax(0,1fr); }
  .fields a { grid-column: 2; min-height: 34px; }
  .fields code { font-size: 12px; }
}
@media print {
  details::details-content { display: block; content-visibility: visible; }
  .route-input { display: none; }
  .endpoint { break-inside: avoid; }
}
</style>
