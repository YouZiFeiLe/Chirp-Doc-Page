<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { Check, Minus, Server, FileLock2 } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const step = ref(0)
const active = computed(() => step.value < 2)
const people = computed(() => [
  { key: 'pip', name: en.value ? 'Pip' : '小满', eligible: active.value,
    status: active.value ? (en.value ? 'Original entry' : '一直在房里') : (en.value ? 'New entry' : '重新入房') },
  { key: 'sal', name: en.value ? 'Sal' : '海盐', eligible: false,
    status: step.value === 0 ? (en.value ? 'Waiting' : '还在候场') : (en.value ? 'Joined later' : '后来才加入') },
])
const note = computed(() => (en.value ? [
  'When you reserve the attachment and send its encrypted description, Pip is already in the room while Sal is still waiting—so only Pip’s entry is included in the recipient list.',
  'Sal has now joined and will receive any new messages, but the earlier attachment remains locked to the original recipient list—only Pip’s existing entry can fetch it.',
  'Pip leaves before downloading and rejoins under a new room entry. Neither active entry matches the original snapshot, so neither can fetch the file—check the current roster before sending another copy.',
] : [
  '预留文件并发出加密描述时，小满已在房内而海盐仍在候场，因此这份文件的收件名单只锁定了小满。',
  '海盐随后进房，此后发出的新消息两人都能收到；但先前那份文件仍沿用预留时的收件名单，依然只有小满的原入房记录能够下载。',
  '小满未及下载便离开房间，随后以新的入房号重新加入。此刻两人的入房号都不在原收件名单内，均无法领取该文件；如需补发，请先确认当前在房成员。',
])[step.value])
</script>

<template>
  <DiagramPanel v-model="step" :title="en ? 'Who can fetch the original file?' : '这次能领到文件的是谁？'"
    :choices="en ? ['Send', 'Sal joins', 'Pip rejoins'] : ['发出描述', '海盐进房', '小满重进']" :note="note">
    <div class="route" aria-hidden="true">
      <svg viewBox="0 0 330 160" preserveAspectRatio="none" focusable="false">
        <path d="M35 80 H149 Q170 80 170 60 V56 Q170 35 193 35 H295" class="base" />
        <path d="M35 80 H149 Q170 80 170 100 V104 Q170 125 193 125 H295" class="base" />
        <path v-if="active" d="M35 80 H149 Q170 80 170 60 V56 Q170 35 193 35 H295" class="link" />
        <path v-if="active" d="M232 29 L240 35 232 41" class="arrow" />
        <path v-if="!active" d="M227 30 l10 10 m0 -10 l-10 10" class="stop" />
        <path d="M227 120 l10 10 m0 -10 l-10 10" class="stop" />
      </svg>
      <div class="sender"><img :src="withBase('/portraits/robin.png')" alt="" width="48" height="48" /><b>{{ en ? 'You' : '你' }}</b></div>
      <div class="hub">
        <span><Server :size="24" /><FileLock2 :size="15" /></span>
        <b>{{ en ? 'Site' : '站点' }}</b>
      </div>
      <div v-for="person in people" :key="person.key" class="person" :class="person.key">
        <img :src="withBase('/portraits/' + person.key + '.png')" alt="" width="48" height="48" />
        <b>{{ person.name }}</b>
      </div>
    </div>
    <div class="roster">
      <div v-for="person in people" :key="person.key" :class="{ eligible: person.eligible }">
        <b>{{ person.name }}</b>
        <span>{{ person.status }}</span>
        <strong v-if="person.eligible"><Check :size="15" aria-hidden="true" />{{ en ? 'In scope' : '在收件范围内' }}</strong>
        <strong v-else><Minus :size="15" aria-hidden="true" />{{ en ? 'Out of scope' : '不在收件范围' }}</strong>
      </div>
    </div>
  </DiagramPanel>
</template>
<style scoped>
.route { position: relative; width: 100%; max-width: 420px; height: 180px; margin: 0 auto 12px; }
.route > svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; color: var(--vp-c-text-3); }
path { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2.2; vector-effect: non-scaling-stroke; }
.base { stroke-dasharray: 3 6; opacity: .56; }
.link, .arrow { stroke: var(--vp-c-brand-1); stroke-width: 3; }
.link { stroke-dasharray: 8 5; }
.stop { stroke-width: 3; }
.route > div { position: absolute; display: grid; justify-items: center; transform: translate(-50%, -50%); }
.route b { position: absolute; top: calc(100% + 2px); font-size: 13px; white-space: nowrap; }
.route img { border-radius: 50%; height: 48px; width: 48px; max-width: none; border: 2px solid var(--vp-c-bg); }
.sender { left: 10.6%; top: 50%; }
.hub { left: 39%; top: 50%; }
.hub span { position: relative; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 13px; background: var(--doc-selected); border: 1px solid var(--doc-border); color: var(--vp-c-brand-1); }
.hub svg + svg { position: absolute; right: 1px; bottom: 3px; background: var(--doc-selected); }
.person { left: 89.4%; }
.pip { top: 21.875%; }
.sal { top: 78.125%; }
.roster { overflow: hidden; border-radius: 10px; border: 1px solid var(--doc-border); background: var(--vp-c-bg); font-size: 13px; }
.roster > div { display: grid; grid-template-columns: minmax(52px, 15%) 1fr auto; align-items: center; padding: 10px 14px; gap: 4px 10px; }
.roster > div + div { border-top: 1px solid var(--doc-border); }
.roster strong { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: var(--vp-c-text-2); }
.eligible strong { color: var(--doc-success); }
@container (max-width: 360px) {
  .roster > div { padding: 9px 11px; grid-template-columns: 1fr auto; }
  .roster span { grid-column: 1 / 3; grid-row: 2; color: var(--vp-c-text-2); }
  .route img { width: 42px; height: 42px; }
}
@media (prefers-reduced-motion: no-preference) { .link { animation: file-path .95s linear 3; } }
@keyframes file-path { to { stroke-dashoffset: -26; } }
</style>
