<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const stage = ref(0)
const count = computed(() => [
  { time: 0, title: en.value ? 'Go creates the candidate' : 'Go 创建本轮候选' },
  { time: 8, title: en.value ? 'This round becomes active' : '本轮正式生效' },
  { time: 56, title: en.value ? 'Prepare the next round' : '开始准备下一轮' },
  { time: 68, title: en.value ? 'Final checks can begin' : '满足例行确认时机' },
  { time: 90, title: en.value ? 'Start recovery if still active' : '仍未切换，启动恢复' },
  { time: 120, title: en.value ? 'This round must stop' : '本轮到达硬截止' },
])
const notes = computed(() => en.value ? [
  'Suppose the initial setup takes eight seconds. By the time the round becomes active, its lifetime clock has already been running for eight seconds.',
  'When room membership stays unchanged, preparation for the next round begins 48 seconds after activation, and final checks can start at 60 seconds after activation (68 s here) once every member is ready.',
  'If the original round is still active 90 seconds after creation, Go initiates recovery scheduling. At the 120-second hard cutoff, that round is retired even if its successor is still pending.',
] : [
  '假设本轮从创建到正式生效耗时 8 秒。当它切换为活动轮时，从创建起算的寿命时钟其实已经走过了 8 秒。',
  '只要房内名单没有变动，系统会在生效后第 48 秒开始准备下一轮；再过 12 秒，一旦全员就绪即可启动最终核对。',
  '如果原轮迟迟未能切换，Go 会在其创建满 90 秒时进入恢复调度；到达 120 秒硬截止时，即便下一轮尚未接续，原轮也必须停用。',
])
</script>

<template>
  <DiagramPanel v-model="stage" :title="en ? 'Two clocks in one call' : '同一场通话里，两只时钟各从何时起算？'"
    :choices="en ? ['Setup', 'Rotation', 'If delayed'] : ['建立本轮', '例行换轮', '切换延迟']" :note="notes[stage]">
    <ol>
      <li v-for="({ time, title }, i) in count" :key="time" :class="{ active: Math.floor(i / 2) === stage, late: i >= 4 }">
        <span class="time">{{ time }} {{ en ? 's' : '秒' }}</span>
        <svg viewBox="0 0 18 36" aria-hidden="true" preserveAspectRatio="none">
          <path v-if="i < 5" d="M9,18V36" :class="{ dashed: i >= 3 }" />
          <path v-if="i" d="M9,0V18" :class="{ dashed: i >= 4 }" />
        </svg>
        <span class="dot" aria-hidden="true" />
        <span class="label">{{ title }}<small v-if="i === 2 || i === 3">{{ i === 2 ? '8 + 48' : '8 + 60' }}</small></span>
      </li>
    </ol>
  </DiagramPanel>
</template>

<style scoped>
ol { margin: 0; padding: 0; list-style: none; font-size: 14px; }
li { display: grid; grid-template-columns: 50px 18px minmax(0,1fr); gap: 0 12px; align-items: center; color: var(--vp-c-text-2); margin: 0 !important; }
li svg, .dot { grid-area: 1 / 2; width: 18px; height: 100%; min-height: 0; }
li svg { stroke: currentColor; stroke-width: 1.5; display: block; position: absolute; inset: 0; }
li { position: relative; }
path { vector-effect: non-scaling-stroke; }
.dashed { stroke-dasharray: 3 3; }
.dot { z-index: 1; width: 10px; height: 10px; border-radius: 50%; justify-self: center; background: var(--vp-c-bg-alt); border: 2px solid; }
.time { font-variant-numeric: tabular-nums; text-align: end; font-size: 13px; white-space: nowrap; }
.label { display: flex; flex-wrap: wrap; gap: 0 12px; align-items: center; justify-content: space-between; margin: 2px 0; padding: 8px 11px; border-radius: 8px; }
small { font-size: 13px; font-weight: 500; white-space: nowrap; }
.active { color: var(--vp-c-brand-1); font-weight: 620; }
.active .dot { width: 12px; height: 12px; background: currentColor; }
.active .label { background: var(--doc-selected); }
.late.active { color: var(--doc-warning); }
.late.active .label { background: var(--doc-warning-bg); }
@container (max-width: 340px) {
  li { column-gap: 5px; grid-template-columns: 46px 18px minmax(0,1fr); }
  .label { padding-inline: 7px; }
}
</style>
