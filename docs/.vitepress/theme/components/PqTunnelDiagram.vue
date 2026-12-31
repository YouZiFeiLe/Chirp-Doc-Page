<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { BadgeCheck, Binary, KeyRound, ListChecks } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const stage = ref(0)
const notes = computed(() => en.value ? [
  'The address, site ID, and root fingerprint come from your connection code. Before opening a tunnel, the client fetches the site’s published keys and verifies their signatures.',
  'Nginx proxies the upgrade request to Go. Once accepted, Nginx relays binary WebSocket frames in both directions as a continuous byte stream—frame boundaries do not delineate individual requests.',
  'Your device verifies the certificate Go presents inside this inner TLS 1.3 handshake; the certificate Nginx presented earlier covers only the outer HTTPS hop.',
  'Before signing in, your device verifies the exact profile response on the first HTTP/2 request. Afterward, the lobby and active room can multiplex their own event streams over this same tunnel.',
] : [
  '站点地址、站点编号与根指纹均来自连接码。客户端会先拉取站点公开资料，验明密钥与签名无误后，才会发起隧道连接。',
  'Nginx 将升级请求转发给 Go；握手成功后，Nginx 仅负责双向透传二进制帧。这些帧拼接起来是一条连续字节流，单个帧的边界并不对应具体的业务请求。',
  '此处校验的是 Go 在内层 TLS 1.3 握手中出示的证书；此前 Nginx 提供的证书仅用于验证外层 HTTPS 连接的身份。',
  '设备确认首条 HTTP/2 协议声明请求的精确回显后，才会发起登录。随后，大厅与房间各自保持独立的事件流，复用同一条连接。',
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
