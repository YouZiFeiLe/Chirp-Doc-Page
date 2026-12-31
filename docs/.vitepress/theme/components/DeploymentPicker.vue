<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { FileCheck2, ClipboardCopy, Check, LockKeyhole } from '@lucide/vue'
import existing from '../../snippets/existing-nginx.env?raw'
import http from '../../snippets/http-01.env?raw'
import dns from '../../snippets/dns-01.env?raw'

const props = withDefaults(defineProps<{ mode?: 'http' | 'dns' | 'existing' }>(), { mode: 'http' })
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const domain = ref('')
const ip = ref('')
const email = ref('')
const status = ref<'idle' | 'copied' | 'manual'>('idle')
const host = computed(() => domain.value.trim().toLowerCase())
const needsEmail = computed(() => props.mode !== 'existing')
const preview = ref<HTMLPreElement>()

function validDomain(name: string) {
  return name.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i.test(name) &&
    !/(^|\.)(example\.(org|com|net)|localhost|local|invalid|example|test)$/i.test(name)
}

function validIPv4(value: string) {
  const parts = value.split('.')
  if (parts.length !== 4 || parts.some(p => !/^(0|[1-9][0-9]{0,2})$/.test(p) || +p > 255)) return false
  const [a, b, c] = parts.map(Number)
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && b === 168) &&
    !(a === 192 && b === 0 && (c === 0 || c === 2)) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113)
}
const hostOK = computed(() => validDomain(host.value))
const ipOK = computed(() => validIPv4(ip.value.trim()))
const emailOK = computed(() => {
  if (!needsEmail.value) return true
  const address = email.value.trim()
  const [local, mailHost] = address.split('@')
  return address.length <= 254 && /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@[a-z0-9.-]+$/i.test(address)
    && local.length <= 64 && validDomain(mailHost)
})
const valid = computed(() => hostOK.value && ipOK.value && emailOK.value)
const env = computed(() => {
  const values: Record<string, string | undefined> = {
    CHIRP_DOMAIN: hostOK.value ? host.value : undefined,
    CHIRP_PUBLIC_ORIGIN: hostOK.value ? 'https://' + host.value : undefined,
    CHIRP_ACME_EMAIL: needsEmail.value && emailOK.value ? email.value.trim() : undefined,
    CHIRP_RTC_NODE_IP: ipOK.value ? ip.value.trim() : undefined,
  }
  return ({ http, dns, existing })[props.mode].trim().split('\n').map(line => {
    const key = line.split('=', 1)[0]
    return values[key] ? key + '=' + values[key] : line
  }).join('\n')
})
let request = 0
watch([domain, ip, email], () => {
  request++
  status.value = 'idle'
}, { flush: 'sync' })
async function copy() {
  if (!valid.value) return
  const value = env.value
  const id = ++request
  const current = () => request === id && valid.value && value === env.value
  try {
    await navigator.clipboard.writeText(value + '\n')
    if (current()) status.value = 'copied'
  } catch {
    if (!current()) return
    if (preview.value) {
      const selection = window.getSelection()
      const range = document.createRange()
      range.selectNodeContents(preview.value)
      selection?.removeAllRanges()
      selection?.addRange(range)
    }
    status.value = 'manual'
  }
}
</script>

<template>
  <div class="configurator" role="group" :aria-label="en ? 'Compose settings' : '填写建站配置'">
    <div class="config-title">
      <FileCheck2 :size="20" aria-hidden="true" />
      <strong>{{ en ? 'Create your .env file' : '填写 .env 配置' }}</strong>
      <small><LockKeyhole :size="13" aria-hidden="true" />{{ en ? 'Processed in this tab' : '只在本页处理' }}</small>
    </div>
    <div class="config-fields">
      <label>{{ en ? 'Public hostname' : '站点域名' }}
        <input v-model="domain" autocomplete="off" autocapitalize="none" spellcheck="false"
          placeholder="voice.example.org" :aria-invalid="!!domain && !hostOK" />
        <span v-if="domain && !hostOK">{{ en ? 'Enter a real hostname without https://, a path or port.' : '填写真实域名，省略 https://、路径和端口。' }}</span>
      </label>
      <label>{{ en ? 'Public media IPv4' : '语音服务器的公网 IPv4' }}
        <input v-model="ip" autocomplete="off" inputmode="decimal" spellcheck="false"
          placeholder="203.0.113.10" :aria-invalid="!!ip && !ipOK" />
        <span v-if="ip && !ipOK">{{ en ? 'Use your reachable public IPv4 address.' : '请填真实、可达的公网 IPv4 地址。' }}</span>
      </label>
      <label v-if="needsEmail" class="wide">{{ en ? 'Certificate contact email' : '申请 HTTPS 证书的联系邮箱' }}
        <input v-model="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false"
          placeholder="admin@example.org" :aria-invalid="!!email && !emailOK" />
        <span v-if="email && !emailOK">{{ en ? 'Use a real address, for example one with a simple ASCII name.' : '请填写真实邮箱，建议使用英文或数字组成的地址。' }}</span>
      </label>
    </div>
    <pre ref="preview" class="env-preview" tabindex="0" :aria-label="en ? 'Configuration preview' : '配置预览'">{{ env }}</pre>
    <div class="config-footer">
      <span role="status">
        <template v-if="status === 'manual'">{{ en ? 'Copy all the lines above manually. On a touchscreen, touch and hold to select them.' : '请手动复制上方全部配置。触屏上可以长按选取。' }}</template>
        <template v-else-if="status === 'copied'">{{ en ? 'Copied. Paste into .env on the server.' : '已复制，粘贴到服务器的 .env 文件。' }}</template>
        <template v-else-if="valid">{{ en ? 'Check DNS and ports separately.' : '请另行确认域名解析和端口可达。' }}</template>
        <template v-else>{{ en ? 'Example only. Fill in all fields to copy.' : '当前为示例。填好各项后即可复制。' }}</template>
      </span>
      <button type="button" :disabled="!valid" @click="copy">
        <component :is="status === 'copied' ? Check : ClipboardCopy" :size="16" aria-hidden="true" />
        {{ en ? 'Copy .env' : '复制 .env' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.configurator { border: 1px solid var(--doc-border); border-radius: 16px; margin: 20px 0; padding: clamp(14px, 3vw, 24px); background: var(--vp-c-bg-alt); }
.config-title, .config-footer, .config-title small, .config-footer button { display: flex; align-items: center; gap: 8px; }
.config-title, .config-footer { flex-wrap: wrap; }
.config-title > svg { color: var(--vp-c-brand-1); }
.config-title small { margin-inline-start: auto; font-size: 12px; color: var(--doc-success); }
.config-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 215px), 1fr)); gap: 14px; margin-top: 18px; }
.config-fields label { min-width: 0; font-size: 14px; font-weight: 600; line-height: 1.6; }
.config-fields label.wide { grid-column: 1/-1; }
.config-fields input { display: block; margin-top: 5px; padding: 9px 12px; width: 100%; color: var(--vp-c-text-1); font-size: 16px; font-weight: 400; border: 1px solid var(--vp-c-text-3); background: var(--vp-c-bg); border-radius: 9px; }
.config-fields input::placeholder { color: var(--vp-c-text-3); opacity: 1; }
.config-fields input[aria-invalid="true"] { border-color: var(--doc-danger); }
.config-fields span { display: block; margin-top: 5px; font-size: 13px; color: var(--doc-danger); font-weight: 500; }
.configurator :focus-visible { outline: 3px solid var(--vp-c-brand-1); outline-offset: 3px; }
.configurator .env-preview { padding: 14px 16px; font: 13px/1.75 var(--vp-font-family-mono); white-space: pre-wrap; overflow-wrap: anywhere; color: var(--vp-c-text-1); background: var(--vp-c-bg); border-radius: 10px; border: 1px solid var(--doc-border); margin: 18px 0; }
.config-footer { justify-content: space-between; color: var(--vp-c-text-2); font-size: 13px; line-height: 1.65; }
.config-footer button { min-height: 44px; padding: 9px 16px; justify-content: center; font-size: 14px; font-weight: 600; color: var(--vp-c-bg); background: var(--vp-c-brand-1); border-radius: 10px; }
.config-footer button:disabled { background: var(--vp-c-bg-soft); color: var(--vp-c-text-2); cursor: not-allowed; }
@media (max-width: 550px) {
  .config-footer button { width: 100%; }
  .config-title small { margin-inline-start: 0; }
}
</style>
