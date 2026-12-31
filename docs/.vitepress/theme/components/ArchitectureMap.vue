<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { GlobeLock, LockKeyhole, MessageCircle, Server } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const point = ref(0)
const position = computed(() => [10, 36, 64, 90][point.value])
const endpoint = computed(() => point.value === 0 || point.value === 3)
const names = computed(() => en.value ? ['You', 'Proxy', 'Go', 'Pip'] : ['你', '反代', 'Go', '小满'])
const descriptions = computed(() => en.value ? [
  'You can read your draft in plain text. When you send it, your device encrypts the message for the active group before placing the packet inside its tunnel to the site.',
  'Nginx terminates the outer HTTPS connection. It can observe the tunnel path and traffic volume, while every request inside the tunnel remains encrypted.',
  'Go decrypts the inner tunnel request, verifies your room entry and active round, and queues the encrypted chat packet onto each recipient’s room stream over their own tunnel.',
  'Pip’s device receives the event through its own tunnel, verifies the sender, round, sequence number, and authentication tag, and displays the message. Every other active recipient does the same.',
] : [
  '草稿在你眼前是明文。点击发送后，设备会先面向当前在房成员加密正文，再把密文聊天包送入发往站点的专属隧道。',
  '外层 HTTPS 连接在 Nginx 终止。它能看到隧道入口和大致流量，但隧道内部封装的是什么请求、携带了什么内容，一律不可见。',
  'Go 解开隧道内的请求，核验你的入房号与当前轮次，随后将加密聊天包投递到各收件人的房间事件流中——每台设备各自走独立的隧道。',
  '小满的设备经由自己的隧道收到事件，依次校验发送方、轮次、序号与认证标签后，才会解密并显示正文；房内其他在场设备同样如此。',
])
const visible = computed(() => en.value
  ? ['Your draft', 'On connection · GET /v6/tunnel', 'POST /room/group/chat', 'Pip’s chat']
  : ['你的草稿', '建连时 · GET /v6/tunnel', 'POST /room/group/chat', '小满的聊天窗口'])
</script>

<template>
  <DiagramPanel v-model="point" :title="en ? 'Who can read this message?' : '这句话，谁能看懂？'"
    :choices="en ? ['Sender', 'Nginx', 'Go server', 'Recipient'] : ['发送端', 'Nginx', 'Go 服务', '收件端']"
    :note="descriptions[point]">
    <div class="journey" aria-hidden="true">
      <svg viewBox="0 0 500 84" preserveAspectRatio="none" focusable="false">
        <path d="M50 36 H450" class="track" />
        <path d="M50 36 H450" class="trail" pathLength="100" :style="{ strokeDasharray: ((position-10)*1.25) + ' 101' }" />
        <path d="M110 31l6 5-6 5m136-10 6 5-6 5m136-10 6 5-6 5" class="heads" />
      </svg>
      <div v-for="(node,i) of names" :key="node" class="node" :class="{ current: i === point }" :style="{ left: [10,36,64,90][i] + '%' }">
        <div>
          <img v-if="i === 0 || i === 3" alt="" :src="withBase('/portraits/' + (i === 0 ? 'robin' : 'pip') + '.png')" loading="lazy" width="46" height="46" />
          <GlobeLock v-else-if="i === 1" :size="23" />
          <Server v-else :size="22" />
        </div>
        <b>{{ node }}</b>
      </div>
    </div>
    <div class="envelope" :class="{ open: endpoint }">
      <strong>{{ visible[point] }}</strong>
      <div v-if="endpoint" class="bubble">
        <MessageCircle :size="21" aria-hidden="true" />
        {{ en ? 'Meet you at the door.' : '门口见。' }}
      </div>
      <div v-else class="opaque">
        <div><LockKeyhole :size="18" aria-hidden="true" />
          {{ point === 1 ? (en ? 'Encrypted tunnel request' : '隧道内的请求已加密') : (en ? 'Encrypted chat packet' : '聊天包里的正文已加密') }}
        </div>
        <svg viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <g v-for="(dash, i) in [5,3,7,4,6,4,7,4,3,5,6,4,6,3,7,5]" :key="i">
            <rect :x="i*20" width="16" height="7" rx="2" :opacity="(i * 3 + point) % 5 * .16 + .18" />
            <rect :x="i*20" y="13" :width="dash*2+2" height="7" rx="2" :opacity="(i + point) % 4 * .19 + .21" />
          </g>
        </svg>
      </div>
    </div>
  </DiagramPanel>
</template>
<style scoped>
.journey { position: relative; height: 98px; max-width: 510px; margin: 0 auto 16px; }
.journey > svg { width: 100%; position: absolute; inset: 0; height: 84px; fill: none; }
path { vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-width: 2px; }
.track { stroke: var(--vp-c-text-3); opacity: .48; stroke-dasharray: 3 4; }
.trail { stroke: var(--vp-c-brand-1); stroke-width: 2.5px; }
.heads { stroke: var(--vp-c-brand-1); stroke-linecap: round; }
.node { display: grid; justify-items: center; position: absolute; top: 13px; transform: translateX(-50%); gap: 10px; color: var(--vp-c-text-2); }
.node > div { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: var(--vp-c-bg); box-shadow: inset 0 0 0 1px var(--doc-border); }
.node img { border-radius: inherit; display: block; width: 100%; }
.node b { font-size: 13px; font-weight: 520; white-space: nowrap; }
.current { color: var(--vp-c-brand-1); }
.current > div { outline: 2px solid currentColor; outline-offset: 3px; background: var(--doc-selected); }
.current b { font-weight: 700; }
.envelope { border: 1px solid var(--doc-border); border-radius: 12px; padding: 13px 16px 16px; background: var(--vp-c-bg); }
.envelope strong { color: var(--vp-c-text-2); font-size: 13px; font-weight: 550; }
.opaque, .bubble { margin-top: 7px; min-height: 86px; background: var(--doc-selected); color: var(--vp-c-brand-1); border-radius: 9px; padding: 12px 16px; display: grid; align-content: center; font-weight: 590; }
.opaque > div, .bubble { display: flex; align-items: center; gap: 9px; }
.bubble { font-size: 17px; background: var(--doc-success-bg); color: var(--doc-success); }
.opaque > svg { margin-top: 10px; fill: currentColor; width: 100%; max-width: 360px; height: 22px; }
.opaque div svg, .bubble svg { flex: none; }
@container (max-width: 349px) {
  .node { top: 17px; }
  .node > div { width: 38px; height: 38px; }
  .envelope { padding: 11px; }
  .bubble, .opaque { font-size: 14px; padding: 11px; }
}
@media (prefers-reduced-motion: no-preference) { .trail { transition: stroke-dasharray .32s ease; } }
</style>
