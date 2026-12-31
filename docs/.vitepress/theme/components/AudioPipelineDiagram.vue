<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Mic, RadioTower, Headphones } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const speed = ref(0)
const count = ref(4)
const rate = computed(() => [50, 100][speed.value])
const mb = computed(() => rate.value * 30 * 3600 / 1e6)
const hops = computed(() => [
  [Mic, en.value ? 'Speaker uploads' : '发言人上传', 1],
  [RadioTower, en.value ? 'LiveKit sends' : 'LiveKit 转发', count.value],
  [Headphones, en.value ? 'Each listener receives' : '每位听众接收', 1],
] as const)
</script>

<template>
  <DiagramPanel v-model="speed" :title="en ? 'What do 30 extra bytes cost per hour?' : '每包多 30 字节，聊一小时多用多少流量？'"
    :choices="en ? ['50 packets/s', '100 packets/s'] : ['每秒 50 包', '每秒 100 包']">
    <label>
      <span>{{ en ? 'Subscribers to one speaker' : '订阅同一位发言人的听众' }} <strong>{{ count }}</strong></span>
      <input v-model.number="count" type="range" min="1" max="9" step="1" :aria-label="en ? 'Number of listeners' : '听众人数'" />
    </label>
    <dl>
      <div v-for="([icon, label, copies], i) in hops" :key="i">
        <dt><component :is="icon" :size="18" aria-hidden="true" />{{ label }}</dt>
        <dd>
          <span class="meter" aria-hidden="true">
            <i v-for="j in 9" :key="j" :class="{ filled: j <= copies }" />
          </span>
          {{ (mb * copies).toFixed(1) }} MB
        </dd>
      </div>
    </dl>
    <template #note>
      {{ en ? 'Each bar segment represents one copy. Under continuous transmission, LiveKit forwards an extra' : '每一格代表一份副本。假设该路语音持续发包，LiveKit 服务器下行将额外多出' }}
      {{ rate }} × 30 × 3,600 × {{ count }} ÷ 1,000,000 = <strong>{{ (mb * count).toFixed(1) }} MB</strong>{{ en ? ' downstream—excluding the encoded audio itself, transport headers, retransmissions, and signaling.' : '；原始音频数据、传输层头部、重传与信令开销另计。' }}
    </template>
  </DiagramPanel>
</template>

<style scoped>
label { display: grid; gap: 2px; }
label span { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
strong { color: var(--vp-c-brand-1); }
input { width: 100%; height: 36px; accent-color: var(--vp-c-brand-1); margin: 0; cursor: pointer; }
dl { display: grid; margin: 8px 0 0; gap: 12px; }
dl div { display: grid; grid-template-columns: minmax(124px, 36%) 1fr; align-items: center; column-gap: 10px; }
dt { display: flex; align-items: center; gap: 7px; }
dt svg { flex-shrink: 0; color: var(--vp-c-brand-1); }
dd { margin: 0; display: grid; grid-template-columns: 1fr 74px; text-align: end; font-weight: 550; font-variant-numeric: tabular-nums; align-items: center; }
.meter { display: flex; gap: 3px; height: 13px; }
i { background-color: var(--doc-border); border-radius: 3px; flex: 1; }
.filled { background-color: var(--vp-c-brand-1); }
dl div:nth-child(2) .filled { background-color: var(--doc-success); }
@container (max-width: 480px) {
  dl div { grid-template-columns: 1fr; gap: 3px; }
}
</style>
