<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { BadgeCheck, Binary, KeyRound, ListChecks } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const stage = ref(0)
const notes = computed(() => en.value ? [
  'The address, site ID and root fingerprint come from the connection code. The client checks the published keys and signatures before opening a tunnel.',
  'Nginx forwards the upgrade request to Go. Once Go accepts it, Nginx relays binary messages in both directions. Together the messages carry a stream of bytes. Their boundaries do not mark individual requests.',
  'The device checks the certificate Go presents inside this connection. The certificate Nginx showed earlier only covers the outer HTTPS connection.',
  'The device checks the exact response to the first request before signing in. Later, the lobby and room can each keep a stream open on that same connection.',
] : [
  '地址、站点编号和根指纹来自连接码。核对公开资料里的密钥和签名后，客户端才会打开隧道。',
  'Nginx 把升级请求转给 Go。Go 接受后，Nginx 双向转发二进制消息。把这些消息连起来才是一条字节流，不能按消息边界切分请求。',
  '这次要核对的是 Go 在隧道里出示的证书。之前 Nginx 出示的证书只能证明外层 HTTPS 连接的身份。',
  '设备核对第一条请求的回显，再发起登录。之后大厅和房间可以各自保持一条事件流，共用这条连接。',
])
const layers = computed(() => [
  [BadgeCheck, 'HTTPS', 'GET /.well-known/chirp/v6', en.value ? 'Public site data' : '获取站点资料'],
  [Binary, 'WSS', 'GET /v6/tunnel', en.value ? 'WebSocket upgrade' : '升级为 WebSocket'],
  [KeyRound, 'TLS 1.3', 'ML-KEM-1024 · ML-DSA-87', en.value ? 'Inner handshake' : '设备与 Go 握手'],
  [ListChecks, 'HTTP/2', 'POST /session/profile', en.value ? 'Application profile' : '确认应用协议'],
] as const)
</script>

<template>
  <DiagramPanel v-model="stage" :title="en ? 'Before you sign in' : '登录之前，连接经历了什么？'"
    :choices="en ? ['Discover', 'Upgrade', 'Handshake', 'Profile'] : ['发现站点', '升级连接', '内层握手', '协议声明']" :note="notes[stage]">
    <ol>
      <li v-for="([icon, label, example, title], i) in layers" :key="label" :aria-current="stage === i ? 'step' : undefined" :class="{ passed: stage > i }">
        <span class="rail" aria-hidden="true">
          <svg v-if="i < 3" viewBox="0 0 12 100" preserveAspectRatio="none" focusable="false">
            <path d="M6 0V100" vector-effect="non-scaling-stroke" />
          </svg>
          <component :is="icon" :size="19" />
        </span>
        <span class="copy"><span><b>{{ label }}</b>{{ title }}</span><samp>{{ example }}</samp></span>
      </li>
    </ol>
  </DiagramPanel>
</template>

<style scoped>
ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 7px; }
li { position: relative; display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 12px; align-items: center; margin: 0 !important; color: var(--vp-c-text-2); }
.copy { border: 1px solid var(--doc-border); background: var(--vp-c-bg); display: grid; padding: 9px 13px; border-radius: 10px; gap: 2px; }
.copy > span { display: flex; column-gap: 12px; row-gap: 1px; flex-wrap: wrap; }
b { min-width: 68px; color: var(--vp-c-text-1); }
samp { font: 13px/1.5 var(--vp-font-family-mono); overflow-wrap: anywhere; }
.rail { display: grid; place-items: center; }
.rail > svg:first-child:not(:last-child) { position: absolute; inset: 50% auto auto 10px; height: calc(100% + 7px); width: 12px; stroke: var(--doc-border); stroke-width: 2; stroke-dasharray: 3 3; }
.rail > svg:last-child { background-color: var(--vp-c-bg-alt); position: relative; box-sizing: content-box; padding: 7px; border-radius: 50%; }
[aria-current] .copy { border-color: currentColor; background-color: var(--doc-selected); }
[aria-current], [aria-current] b, .passed .rail { color: var(--vp-c-brand-1); }
[aria-current] .rail > svg:last-child { background-color: var(--doc-selected); outline: 1.5px solid; }
.passed .rail > svg:first-child:not(:last-child) { stroke: currentColor; stroke-dasharray: none; }
@container (max-width: 360px) {
  li { gap: 8px; }
  .copy { padding: 9px; }
  samp { font-size: 12px; }
}
</style>
