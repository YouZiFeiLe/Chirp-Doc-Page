<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { AppWindow, GlobeLock, Server, AudioLines } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const route = ref(0)
const stops = computed(() => [
  [AppWindow, en.value ? 'Device' : '你的设备', 'Chirp'],
  [GlobeLock, 'Nginx', 'TCP 443'],
  [Server, en.value ? 'Go server' : 'Go 服务', 'TCP 18115'],
  [AudioLines, 'LiveKit', route.value === 2 ? 'UDP 7882' : 'TCP 7880'],
] as const)
const explanations = computed(() => en.value ? [
  'Room signaling travels through /v6/tunnel to the Go server, which relays it to LiveKit over the private network. Only the HTTPS port needs to face the public internet for this route.',
  'Encrypted file chunks travel over HTTPS through Nginx to /v6/transfers/…/chunks/… on the Go server, bypassing LiveKit altogether. Transfer reservations and chunk tickets still go through the tunnel.',
  'Once signaling completes, your device exchanges encrypted voice directly with LiveKit over UDP 7882. Because login uses HTTPS instead, you can still sign in even when a firewall blocks this UDP path.',
] : [
  '客户端经由 /v6/tunnel 连接 Go 服务，再由 Go 通过内网将入房信令转交 LiveKit。这条链路对外只需开放 HTTPS 端口。',
  '加密文件分块直接走 HTTPS，经 Nginx 发往 Go 服务的 /v6/transfers/…/chunks/…，全程绕开 LiveKit；传输预留与分块票据仍通过隧道申请。',
  '信令协商完成后，设备直接通过 UDP 7882 与 LiveKit 收发加密语音。即使所在网络拦截了这条 UDP 通道，登录等 HTTPS 流量仍可正常工作。',
])
</script>

<template>
  <DiagramPanel
    v-model="route"
    :title="en ? 'Which ports carry this traffic?' : '不同的内容走哪些端口？'"
    :choices="en ? ['Room signaling', 'File chunks', 'Voice'] : ['入房信令', '文件分块', '语音']"
    :note="explanations[route]"
  >
    <div class="routes" :class="{ audio: route === 2 }">
      <div class="row">
        <div
          v-for="([icon, name, detail], i) in stops" :key="i" class="station"
          :class="{ muted: route === 1 && i === 3 || route === 2 && (i === 1 || i === 2) }"
        >
          <component :is="icon" :size="24" aria-hidden="true" />
          <b>{{ name }}</b>
          <span>{{ detail }}</span>
        </div>
        <svg class="line" aria-hidden="true" viewBox="0 0 800 100" preserveAspectRatio="none">
          <path d="M100 50 H700" />
          <path v-if="route !== 2" :key="route" class="current" :d="route ? 'M100 50 H500' : 'M100 50 H700'" />
        </svg>
      </div>
      <div class="media">
        <svg aria-hidden="true" viewBox="0 0 800 60" preserveAspectRatio="none">
          <path d="M100 0 V34 Q100 50 116 50 H684 Q700 50 700 34 V0" />
          <path v-if="route === 2" class="current" d="M100 0 V34 Q100 50 116 50 H684 Q700 50 700 34 V0" />
        </svg>
        <strong>{{ route === 2 ? 'WebRTC' : 'UDP 7882' }}</strong>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.routes { color: var(--vp-c-brand-1); }
.row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); position: relative; }
.station {
  z-index: 1;
  width: 78%;
  display: flex;
  margin: 0 auto;
  padding: 12px 2px;
  flex-direction: column;
  gap: 5px;
  align-items: center;
  justify-content: center;
  text-align: center;
  border: 1px solid currentColor;
  border-radius: 12px;
  background: var(--vp-c-bg);
}
.station svg { margin-bottom: 3px; }
.station span, .media strong { font-size: 13px; font-variant-numeric: tabular-nums; }
.station.muted, .media { color: var(--vp-c-text-2); border-color: var(--doc-border); }
.row .line, .media svg { position: absolute; inset: 0; width: 100%; height: 100%; }
path { fill: none; stroke: var(--doc-border); stroke-width: 2.2; vector-effect: non-scaling-stroke; }
path.current { stroke: currentColor; stroke-width: 2.8; stroke-dasharray: 7 5; }
.media { position: relative; height: 56px; }
.media strong {
  position: absolute;
  left: 50%;
  top: 83.333%;
  padding: 2px 8px;
  transform: translate(-50%, -50%);
  background: var(--vp-c-bg-alt);
  white-space: nowrap;
}
.audio .media, .audio .station:not(.muted) { color: var(--doc-success); }
@media (prefers-reduced-motion: no-preference) {
  path.current { animation: network-flow 1.1s linear 3; }
  @keyframes network-flow { to { stroke-dashoffset: -36; } }
}
@container (max-width: 524px) {
  .routes { display: grid; grid-template-columns: 40px 1fr; }
  .row { grid-area: 1 / 2; grid-template-columns: 1fr; grid-template-rows: repeat(4, 1fr); }
  .station { flex-flow: row wrap; align-content: center; gap: 3px 8px; width: 100%; min-height: 54px; padding: 7px; margin: 10px 0; }
  .station svg { margin-bottom: 0; width: 20px; }
  .row .line { width: 100cqh; }
  .row, .media { container-type: size; }
  .row { height: 336px; }
  .media { grid-area: 1 / 1; height: auto; }
  .row .line, .media svg { inset: 50% auto auto 50%; width: 100cqh; height: 100cqw; transform: translate(-50%,-50%) rotate(90deg); }
  .media strong { top: 50%; left: 16.67%; transform: translate(-50%,-50%) rotate(-90deg); }
}
</style>
