<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const stage = ref(0)
const count = computed(() => [
  { time: 0, title: en.value ? 'Go creates the candidate' : 'Go 创建这一轮候选' },
  { time: 8, title: en.value ? 'This round becomes active' : '这一轮转为活动轮' },
  { time: 56, title: en.value ? 'Prepare the next round' : '开始准备下一轮' },
  { time: 68, title: en.value ? 'Final checks can begin' : '达到例行确认的时间条件' },
  { time: 90, title: en.value ? 'Start recovery if still active' : '尚未切换，开始恢复' },
  { time: 120, title: en.value ? 'This round must stop' : '这一轮到达硬截止' },
])
const notes = computed(() => en.value ? [
  'Suppose the first setup takes eight seconds. The lifetime clock has already been running for eight seconds when the round goes live.',
  'With the same people still in the room, preparation starts 48 seconds after activation. Final checks can start 60 seconds after activation (68 s here), once everyone is ready.',
  'If the original round is still active at 90 seconds, Go starts recovery. At 120 seconds it stops using that round, even if the next one is still pending.',
] : [
  '假设从创建到切换花了 8 秒。切换成功时，这一轮的寿命已经用掉了 8 秒。',
  '名单不变时，从上次切换算，过 48 秒准备下一轮。又过 12 秒，若全员都就绪，就可以开始最后的核对。',
  '若一直没能切换，Go 在原轮创建后 90 秒进入恢复调度。到 120 秒，即使下一轮没接上，原轮也要停用。',
])
</script>

<template>
  <DiagramPanel v-model="stage" :title="en ? 'Two clocks in one call' : '同一场通话里，两只钟从哪一刻开始走？'"
    :choices="en ? ['Setup', 'Rotation', 'If delayed'] : ['准备本轮', '例行换轮', '迟迟没换成']" :note="notes[stage]">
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
