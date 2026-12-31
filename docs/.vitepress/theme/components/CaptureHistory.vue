<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const mode = ref(0)
const step = computed(() => mode.value === 0 ? 20 : 10)
const count = computed(() => 40 / step.value)
const samples = [4, 10, 5, 12, 7, 19, 14, 10, 16, 8, 10, 6, 3, 6, 14, 17, 4, 18, 23, 15, 8, 10, 6, 4]
const note = computed(() => en.value
  ? 'During continuous ' + step.value + ' ms capture, the preceding ' + count.value + ' packets supply 40 ms of look-back audio. Even with that history ready, the current packet still requires send permission before transmission.'
  : '连续采集每包 ' + step.value + ' 毫秒时，向前追溯 ' + count.value + ' 个语音包恰好覆盖 40 毫秒的音频历史；即便如此，当前包在真正发出前仍须通过发送许可校验。')
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'How much sound came before this packet?' : '发出一个语音包前，往回看多远？'"
    :choices="en ? ['20 ms packets', '10 ms packets'] : ['每包 20 毫秒', '每包 10 毫秒']" :note="note">
    <svg viewBox="0 0 336 130" aria-hidden="true" class="history">
      <path class="bracket" d="M5 30 V22 H73 M151 22 H219 V30" />
      <text x="112" y="27">40 ms</text>
      <g v-for="packet in count + 1" :key="packet" :transform="'translate(' + (4 + (packet - 1) * step * 5.4) + ' 40)'"
        :class="packet === count + 1 ? 'current' : 'earlier'">
        <rect :width="step * 5.4 - 5" height="59" rx="7" />
        <line v-for="i in step" :key="i" :x1="3 + i * 4.8" :x2="3 + i * 4.8"
          :y1="29 - samples[(packet * 7 + i) % samples.length]" :y2="29 + samples[(packet * 7 + i) % samples.length]" />
      </g>
      <text x="110" y="122">{{ en ? 'Earlier packets' : '先前的语音包' }}</text>
      <text :x="218 + step * 2.7" y="122">{{ en ? 'Now' : '当前包' }}</text>
    </svg>
  </DiagramPanel>
</template>

<style scoped>
.history { width: 100%; max-width: 490px; margin: 0 auto; display: block; overflow: visible; }
.history text { font: 600 14px var(--vp-font-family-base); fill: var(--vp-c-text-1); text-anchor: middle; }
.bracket { stroke: var(--vp-c-text-2); fill: none; stroke-width: 1.5; }
.history rect { fill: var(--doc-selected); stroke: var(--vp-c-brand-1); }
.history line { stroke: var(--vp-c-brand-1); stroke-width: 2.4; stroke-linecap: round; }
.current rect { fill: var(--vp-c-brand-1); stroke-width: 2; }
.current line { stroke: var(--vp-c-bg); }
</style>
