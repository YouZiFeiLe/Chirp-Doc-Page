<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { ArrowLeft, ArrowRight, Search } from '@lucide/vue'
import { useLookup } from '../lookup'
import catalog from '../../data/errors.json'

type Platform = 'apple' | 'android' | 'windows'
type Filter = 'all' | Platform
type Row = { code: string } & Partial<Record<Platform, string[]>>
type Message = { text: string[], labels: string[] }
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const options = computed(() => [
  ['all', en.value ? 'All' : '全部'], ['apple', 'Apple'], ['android', 'Android'], ['windows', 'Windows'],
] as const)
const query = ref('')
const scope = ref<Filter>('all')
const bilingual = ref(false)
const page = ref(0)
const root = ref<HTMLElement>()
const field = ref<HTMLInputElement>()
const size = 6
const first = ['PROFILE_MISMATCH', 'LAST_ADMIN', 'CLIENT_AUDIO_TAKEN_OVER', 'BACKUP_PASSWORD_LOST',
  'PICKUP_PENDING', 'CLIENT_VERIFICATION_MISMATCH']
const priority = (code: string) => first.includes(code) ? first.indexOf(code) : first.length
const rows: Row[] = [...catalog].sort((a, b) => priority(a.code) - priority(b.code))
const byCode = new Map(rows.map(row => [row.code, row]))
useLookup('error-codes', value => {
  if (!byCode.has(value)) return
  scope.value = 'all'
  query.value = value
  page.value = 0
})
const topics: [RegExp, string, string, string][] = [
  [/^CLIENT_ACCOUNT_DELETION_UNCERTAIN$/, '/guide/devices#delete-account', '保留本机身份，核对账号删除结果', 'Keep your identity and check the deletion result'],
  [/^LAST_ADMIN$/, '/guide/devices#delete-account', '最后一个管理员账号不能删除。如何核对？', 'Why the last admin account can’t be deleted'],
  [/^PROFILE_(REQUIRED|MISMATCH)$/, '#profile', '核对站点与协议版本', 'Check the site and protocol'],
  [/^(?:(?:CLIENT_)?ADMIN_RESULT_UNCERTAIN|ADMIN_UNKNOWN)$/, '/hosting/admin-console#confirm', '刷新列表，查明这次操作是否生效', 'Check whether the change went through'],
  [/^(CLIENT_)?SERVER_CONFIGURATION_CHANGED$/, '/guide/help#connect', '先核对站点身份，保留本机记录', 'Verify the site and keep the saved record'],
  [/^BACKUP_INVALID$/, '/reference/chirpkey#trouble', '核对原站点、备份和恢复密码', 'Check the original site, backup and password'],
  [/^(CLIENT_)?BACKUP_/, '/guide/first-call#backup', '检查备份和密码文件', 'Check the two backup files'],
  [/^CLIENT_PICKUP_EXPIRED$/, '/guide/devices#interrupted', '先核对设备登记，再决定是否重配', 'Check the device list before pairing again'],
  [/^(CLIENT_)?PICKUP_PENDING$/, '/guide/devices#interrupted', '核对上次配对的进度', 'Check the previous pairing status'],
  [/^(CLIENT_)?ATTACHMENT_(CACHE_|MISSED_)/, '/guide/chat#save', '先另存要保留的文件，再检查缓存', 'Save important files before clearing storage'],
  [/^ATTACHMENT_(LIMIT|TOO_LARGE)$/, '/guide/chat#send', '检查文件数量和大小', 'Check file count and size'],
  [/^ATTACHMENT_PREVIEW_FAILED$/, '/guide/chat#send', '检查图片格式和大小', 'Check the image format and size'],
  [/^(CLIENT_)?ATTACHMENT_/, '/guide/chat#transfer', '检查附件的传输状态', 'Check the file transfer'],
  [/^(CLIENT_)?RECIPIENTS_CHANGED$/, '/guide/chat#open', '重新确认收件人', 'Recheck the recipients'],
  [/^(CLIENT_)?GROUP_STATE_CHANGED$/, '/guide/rooms-and-friends#join', '核对房间和入房状态', 'Check the room and your entry status'],
  [/^(CLIENT_AUDIO_TAKEN_OVER|CLIENT_VOICE_DISCONNECTED)$/, '/guide/help#dropped', '排查突然离房的原因', 'Find out why the call ended'],
  [/^(CLIENT_)?(AUDIO_ENCRYPTION_|MICROPHONE_ENCRYPTOR_)/, '/guide/rooms-and-friends#status', '检查房间安全状态', 'Check the security status of the room'],
  [/^(CLIENT_)?AUDIO_(PRESET_|PROCESSING_)/, '/guide/audio-and-profile#presets', '检查语音处理预设', 'Check the voice processing preset'],
  [/^(CLIENT_)?(AUDIO_(DECODE|DEVICE|INPUT|OUTPUT|ROUTE)_|MICROPHONE_|VOICE_CONNECTION_FAILED)/, '/guide/help#sound', '按声音方向排查', 'Check audio in each direction'],
  [/^(?:CLIENT_VERIFICATION_MISMATCH|SAS_MISMATCH)$/, '/guide/rooms-and-friends#verify', '停止核验，用另一条渠道联系对方', 'Stop verification and contact them separately'],
]
function help(code: string) {
  const topic = topics.find(([pattern]) => pattern.test(code))
  if (!topic) return []
  const [, href, zh, english] = topic
  return [{ href: en.value && href.startsWith('/') ? '/en' + href : href, label: en.value ? english : zh }]
}
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/['’‘]/g, "'").replace(/[\s_–-]+/g, ' ').trim()
}
function messages(row: Row) {
  const groups: Message[] = []
  function add(text: string[] | undefined, label: string) {
    if (!text) return
    const same = groups.find(m => m.text[0] === text[0] && m.text[1] === text[1])
    if (same) same.labels.push(label)
    else groups.push({ text, labels: [label] })
  }
  if (scope.value === 'all' || scope.value === 'apple') add(row.apple, 'Apple')
  if (scope.value === 'all' || scope.value === 'android') add(row.android, 'Android')
  if (scope.value === 'all' || scope.value === 'windows') {
    if (row.windows) add(row.windows, 'Windows')
    else if (row.apple) add(row.apple, en.value ? 'Windows fallback' : 'Windows 共用')
  }
  return groups
}
const term = computed(() => normalize(query.value))
const hits = computed(() => {
  const parts = term.value.split(' ')
  // Windows SharedCopy also tries CLIENT_<code>. Resolve it only for an exact lookup.
  const raw = query.value.trim().toUpperCase()
  const direct = byCode.get(raw)
  const alias = scope.value === 'windows' && !direct?.windows && !direct?.apple
    ? byCode.get('CLIENT_' + raw) : undefined
  return rows.flatMap(row => {
    const entries = messages(row).filter(m => {
      const haystack = normalize([row.code, ...m.text].join(' '))
      return parts.every(t => haystack.includes(t))
    })
    if (!entries.length) return []
    return [{ code: row.code, entries, exact: direct === row || alias === row }]
  }).sort((a, b) => Number(b.exact) - Number(a.exact))
})
const count = computed(() => hits.value.length)
const pages = computed(() => Math.ceil(count.value / size))
const shown = computed(() => hits.value.slice(page.value * size, page.value * size + size))
const primary = computed(() => en.value ? 1 : 0)
function showOther(text: string[], code: string) {
  if (bilingual.value) return true
  if (!term.value || normalize(code).includes(term.value)) return false
  const a = normalize(text[primary.value]), b = normalize(text[1 - primary.value])
  return term.value.split(' ').some(t => !a.includes(t) && b.includes(t))
}
watch([term, scope], () => { page.value = 0 }, { flush: 'sync' })
function reset() {
  query.value = ''
  scope.value = 'all'
  field.value?.focus()
}
async function move(delta: number) {
  page.value = Math.max(0, Math.min(pages.value - 1, page.value + delta))
  await nextTick()
  root.value?.focus({ preventScroll: true })
  root.value?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <section ref="root" class="catalog" tabindex="-1" :aria-label="en ? 'Error message lookup' : '查询客户端提示'">
    <div class="tools">
      <label class="field">
        <Search :size="18" aria-hidden="true" />
        <span class="visually-hidden">{{ en ? 'Search codes and messages' : '查询错误码和提示文字' }}</span>
        <input ref="field" v-model="query" type="search" autocomplete="off" :spellcheck="false"
          :placeholder="en ? 'Code or part of a message' : '错误码，或提示中的几个字'" />
      </label>
      <div class="tabs" role="group" :aria-label="en ? 'Platform' : '平台'">
        <button v-for="[id, label] of options" :key="id" type="button" :aria-pressed="scope === id"
          @click="scope = id">{{ label }}</button>
      </div>
      <div class="line">
        <span aria-live="polite" aria-atomic="true" role="status">
          {{ en ? (count === 1 ? '1 code' : count + ' codes') : '共 ' + count + ' 项' }}
          <template v-if="pages > 1"> · {{ page + 1 }} / {{ pages }} {{ en ? 'pages' : '页' }}</template>
        </span>
        <label><input v-model="bilingual" type="checkbox" />{{ en ? 'Show Chinese' : '中英对照' }}</label>
      </div>
    </div>
    <div v-if="!count" class="empty">
      {{ en ? 'No match. Try a shorter phrase or search all platforms.' : '没有找到。试试更短的词，或查所有平台。' }}
      <button type="button" @click="reset">{{ en ? 'Clear filters' : '清除筛选' }}</button>
    </div>
    <dl v-else>
      <div v-for="hit in shown" :key="hit.code" class="result">
        <dt><code>{{ hit.code }}</code></dt>
        <dd v-if="hit.code === 'LAST_ADMIN' && (scope === 'android' || scope === 'all')" class="clarify">
          {{ en ? 'The apps currently have no way to promote a member to admin.' : '目前客户端没有把普通成员提升为管理员的入口。' }}
        </dd>
        <dd v-if="hit.code === 'CLIENT_PICKUP_EXPIRED'" class="clarify">
          {{ en ? 'Keep the pickup record for now. Note the new device ID and check whether the new device has already saved its identity. If it hasn’t, check registration on the original device. Discarding a local record won’t revoke a device.' : '先别点「放弃领取」。记下新设备编号，先看新机有没有保存这次配对的身份。没保存成功，再用原设备核对登记。放弃领取不会撤销设备。' }}
        </dd>
        <dd v-if="hit.code === 'PICKUP_PENDING' || hit.code === 'CLIENT_PICKUP_PENDING'" class="clarify">
          {{ en ? 'Try to finish pairing on the new device first. Keep the pending record until you’ve checked both the device and the site registration. Clearing a reminder won’t revoke a device.' : '先在新机上尝试继续配对。核对本机身份和站点登记之前，保留待领取记录。清除提醒不会撤销已经登记的设备。' }}
        </dd>
        <dd v-for="msg in hit.entries" :key="msg.labels.join()">
          <b>{{ msg.labels.join(' · ') }}</b>
          <div>
            <span>{{ msg.text[primary] }}</span>
            <span v-if="showOther(msg.text, hit.code)" class="translation" :lang="en ? 'zh-Hans' : 'en'">{{ msg.text[1-primary] }}</span>
          </div>
        </dd>
        <dd v-for="topic of help(hit.code)" :key="topic.href" class="topic">
          <a :href="topic.href">{{ topic.label }}<ArrowRight :size="14" aria-hidden="true" /></a>
        </dd>
      </div>
    </dl>
    <div v-if="pages > 1" class="pager">
      <button type="button" :disabled="page === 0" @click="move(-1)">
        <ArrowLeft :size="15" aria-hidden="true" />{{ en ? 'Previous' : '上一页' }}
      </button>
      <span>{{ page + 1 }} / {{ pages }}</span>
      <button type="button" :disabled="page === pages - 1" @click="move(1)">
        {{ en ? 'Next' : '下一页' }}<ArrowRight :size="15" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.catalog {
  container-type: inline-size;
  margin: 22px 0 28px;
  overflow-wrap: anywhere;
  scroll-margin-top: calc(var(--vp-nav-height) + 62px);
  border: 1px solid var(--doc-border);
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--vp-c-text-1);
}
.catalog:focus-visible, .catalog button:focus-visible, .field:focus-within {
  outline: 2px solid var(--vp-c-brand-3);
  outline-offset: 2px;
}
.tools, .pager { background: var(--vp-c-bg-alt); padding: 16px 18px; }
.tools { border-radius: 16px 16px 0 0; }
.field, .tabs, .line, .pager, .line label, button { display: flex; align-items: center; gap: 8px; }
.field { padding: 10px 12px; border: 1px solid var(--doc-border); border-radius: 10px; background: var(--vp-c-bg); }
.field svg { color: var(--vp-c-text-2); flex-shrink: 0; }
.field input { width: 100%; min-width: 0; font-size: 16px; line-height: 1.45; }
.field input:focus-visible { outline: none; }
.tabs { flex-wrap: wrap; gap: 6px; margin: 12px 0; }
button { font-size: 14px; font-weight: 550; background: var(--vp-c-bg); border: 1px solid var(--doc-border); color: var(--vp-c-text-1); min-height: 38px; padding: 5px 12px; border-radius: 9px; justify-content: center; }
.tabs button { flex: 1 0 auto; }
button[aria-pressed="true"] { color: var(--vp-c-brand-1); background: var(--doc-selected); border-color: var(--vp-c-brand-3); }
button:enabled:hover { background: var(--doc-hover); }
button:disabled { color: var(--vp-c-text-3); cursor: default; opacity: .62; }
.line, .pager { justify-content: space-between; flex-wrap: wrap; color: var(--vp-c-text-2); font-size: 13px; }
.line label { min-height: 30px; cursor: pointer; }
.line input { width: 16px; height: 16px; accent-color: var(--vp-c-brand-3); }
.catalog dl, .catalog dt, .catalog dd { margin: 0; padding: 0; }
.result, .empty { padding: 15px 18px 17px; border-top: 1px solid var(--doc-border); }
.result code { font-size: 13px; font-weight: 650; color: var(--vp-c-brand-1); padding: 0; background: none; white-space: normal; }
.catalog dd { display: grid; grid-template-columns: minmax(92px, 23%) 1fr; gap: 5px 14px; margin-top: 10px; line-height: 1.65; white-space: pre-line; }
dd b { font-weight: 550; font-size: 13px; color: var(--vp-c-text-2); }
.catalog dd.clarify { display: block; background: var(--doc-warning-bg); color: var(--doc-warning); border-radius: 6px; padding: 7px 10px; font-size: 13px; }
.catalog dd.topic { display: block; font-size: 13px; }
.topic svg { display: inline; margin-inline-start: 4px; vertical-align: -2px; }
.translation { display: block; color: var(--vp-c-text-2); margin-top: 4px; }
.empty button { margin-top: 8px; }
.pager { border-radius: 0 0 16px 16px; border-top: 1px solid var(--doc-border); }
@container (max-width: 440px) {
  .tools, .result, .empty, .pager { padding: 12px; }
  .catalog dd { grid-template-columns: 1fr; gap: 1px; }
  button { min-height: 42px; padding: 5px 9px; }
  .tabs { display: grid; grid-template-columns: 1fr 1fr; }
  .pager button { font-size: 13px; gap: 4px; }
}
</style>
