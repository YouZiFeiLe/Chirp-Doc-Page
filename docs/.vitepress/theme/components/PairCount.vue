<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const size = ref(2)
const mode = ref(0)
const total = computed(() => size.value * (size.value - 1) / 2)
const pending = computed(() => mode.value ? size.value - 1 : total.value)
const people = computed(() => Array.from({ length: size.value }, (_, i) => {
  const angle = Math.PI * (2 * i / size.value - 0.5)
  return { x: 135 + Math.round(107 * Math.cos(angle)), y: 135 + Math.round(107 * Math.sin(angle)) }
}))
const pairs = computed(() => people.value.flatMap((a, i) => people.value.slice(i + 1).map(b => ({
  a, b, known: mode.value === 1 && i > 0,
}))))
const note = computed(() => {
  const left = pending.value
  const n = size.value
  if (n === 2 && mode.value) return en.value
    ? 'With only two devices in the room, there is just one pair to verify either way.'
    : '房里只有两台设备时，无论哪种情况都只需核对这一对。'
  if (en.value) return mode.value
    ? 'Device 1 only needs to verify ' + left + ' new pairs, since the other devices already trust each other.'
    : 'Each device pairs with ' + (n - 1) + (n === 2 ? ' other device, ' : ' other devices, ') + 'counting every pair once.'
  return mode.value
    ? '新加入的 1 号只需与其余 ' + left + ' 台设备逐一核对，其他设备之间已有的核验记录可直接沿用。'
    : '每台设备都要与其余 ' + (n - 1) + ' 台设备核对，同一对只计一次。'
})
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'How many comparisons are left?' : '还要核对多少对设备？'"
    :choices="en ? ['All new', 'One newcomer'] : ['全是初次见面', '只有一位新人']">
    <template #note>
      {{ note }}
      <span v-if="mode === 0" class="equation">{{ size }} × {{ size - 1 }} ÷ 2 = {{ total }}</span>
    </template>
    <label>
      <b>{{ en ? 'Devices in the room' : '房间内的设备' }}</b>
      <input :aria-label="en ? 'Devices in the room' : '房间内的设备'" v-model.number="size" type="range" min="2" max="10" step="1" />
      <span>{{ size }}</span>
    </label>
    <div class="model">
      <svg viewBox="0 0 270 270" aria-hidden="true">
        <line v-for="({ a, b, known }, i) in pairs" :key="i" :x1="a.x" :x2="b.x" :y1="a.y" :y2="b.y" :class="{ known }" />
        <g v-for="({ x, y }, i) in people" :key="i" :class="{ known: i !== 0 && size > 2 && mode === 1 }">
          <circle :cx="x" :cy="y" r="17" />
          <text :x="x" :y="y + 5" text-anchor="middle">{{ i + 1 }}</text>
        </g>
      </svg>
      <dl>
        <div><dt><span class="sample" aria-hidden="true" />{{ en ? 'To verify' : '待核验' }}</dt><dd>{{ pending }}</dd></div>
        <div class="known"><dt><span class="sample" aria-hidden="true" />{{ en ? 'Verified' : '已核验' }}</dt><dd>{{ total - pending }}</dd></div>
        <div><dt>{{ en ? 'Total pairs' : '总对数' }}</dt><dd>{{ total }}</dd></div>
      </dl>
    </div>
  </DiagramPanel>
</template>

<style scoped>
label { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; }
label span { font-weight: 650; color: var(--vp-c-brand-1); text-align: end; width: 20px; }
input { min-width: 100px; height: 38px; flex: 1; accent-color: var(--vp-c-brand-1); cursor: pointer; }
.model { display: grid; align-items: center; justify-content: space-evenly; grid-template-columns: minmax(0, 265px) minmax(128px, 34%); gap: 10px; }
svg { color: var(--vp-c-brand-1); width: 100%; display: block; }
line { stroke: currentColor; stroke-width: 1.7; stroke-dasharray: 4 3; opacity: .82; }
line.known { stroke-width: 1.5; stroke-dasharray: none; opacity: .54; }
g circle { fill: var(--doc-selected); stroke: currentColor; stroke-width: 2; }
g.known circle { fill: var(--vp-c-bg); stroke: var(--vp-c-text-2); }
g.known text { fill: var(--vp-c-text-1); }
text { fill: currentColor; font: 650 15px var(--vp-font-family-base); }
dl { margin: 0; }
.equation { display: block; margin-top: 4px; font-weight: 650; font-variant-numeric: tabular-nums; }
.sample { display: inline-block; width: 1rem; margin-inline-end: .4em; border-top: 2px dashed currentColor; vertical-align: middle; }
.known .sample { border-top-style: solid; }
dl div { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 9px 0; font-size: 14px; }
dl div:first-child { color: var(--vp-c-brand-1); }
dl div:last-child { border-top: 1px solid var(--doc-border); }
dd { margin: 0; font-size: 21px; font-variant-numeric: tabular-nums; font-weight: 650; }
.known { color: var(--doc-success); }
@container (max-width: 430px) {
  label { justify-content: space-between; }
  input { order: 3; flex-basis: 100%; margin-inline: 0; }
  .model { grid-template-columns: minmax(0, 255px); gap: 6px; }
  dl { display: grid; grid-template-columns: repeat(3, 1fr); }
  dl div { flex-direction: column-reverse; align-items: center; padding: 0; gap: 1px; font-size: 13px; }
  dl div:last-child { border: 0; }
  .sample { width: .8rem; margin-inline-end: .3em; }
}
</style>
