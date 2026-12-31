<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Fan, MessagesSquare, AudioLines } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const threshold = ref(-45)
const examples = [
  { icon: Fan, name: '风扇声', label: 'Fan', level: -56 },
  { icon: MessagesSquare, name: '轻声说话', label: 'Quiet speech', level: -47 },
  { icon: AudioLines, name: '正常交谈', label: 'Conversation', level: -26 },
]
// The Apple level meter extends to 0 dBFS. Its adjustable threshold stops at −10.
const percent = (db: number) => (db + 80) / 80 * 100 + '%'
const number = (db: number) => String(db).replace('-', '−')
const result = computed(() => {
  const [fan, quiet, normal] = examples
  if (threshold.value <= fan.level) return en.value
    ? 'Even the fan can trigger the mic. Move right until the fan falls below the line.'
    : '连风扇声都能触发了。往右调一点，让风扇声够不到虚线。'
  if (threshold.value <= quiet.level) return en.value
    ? 'Here, soft speech reaches the line and the fan doesn’t. Actual levels depend on your mic, distance and noise reduction.'
    : '这个例子里，轻声说话就能触发，风扇声还差一点。换了麦克风、距离或降噪设置，合适的数值也会变。'
  if (threshold.value <= normal.level) return en.value
    ? 'Quiet speech falls short. Try moving the line to −50 dBFS to pick up the softer voice.'
    : '轻声说话还没到虚线。试着调到 −50 dBFS，看看能不能让小声说话的人也被听见。'
  return en.value
    ? 'Even a normal voice falls short in this example. Move left to make activation more sensitive.'
    : '连正常交谈都没能触发。往左调，让声音更容易传出去。'
})
</script>

<template>
  <DiagramPanel :title="en ? 'Which sounds would start transmission?' : '调一调阈值，哪些声音能传出去？'" :note="result">
    <div class="example-disclaimer">
      {{ en ? 'Sample levels only. This demo won’t use your mic or change your settings.' : '只用三个示例音量。拖动或重置都不会开麦，也不会改变应用设置。' }}
    </div>
    <label class="threshold">
      <span>{{ en ? 'Activation threshold' : '激活阈值' }} <strong>{{ number(threshold) }} dBFS</strong></span>
      <input v-model.number="threshold" type="range" min="-80" max="-10" step="1"
        :aria-label="en ? 'Activation threshold' : '激活阈值'" :aria-valuetext="number(threshold) + ' dBFS'">
    </label>
    <div class="ends" aria-hidden="true"><span>−80</span><span>−10</span></div>
    <div class="meter-key">
      {{ en ? 'Levels run from −80 to 0 dBFS. The dashed line marks your threshold.' : '电平表从 −80 到 0 dBFS，虚线标出你选的阈值。' }}
    </div>
    <div class="meter-stack" :style="{ '--threshold': percent(threshold) }">
      <div v-for="s in examples" :key="s.label" class="sound" :class="{ active: s.level >= threshold }">
        <div class="sound-label">
          <span><component :is="s.icon" :size="17" aria-hidden="true" />{{ en ? s.label : s.name }}</span>
          <span>{{ number(s.level) }} dBFS</span>
          <strong>{{ s.level >= threshold ? (en ? 'Triggers' : '能触发') : (en ? 'Below' : '未触发') }}</strong>
        </div>
        <div class="bar" aria-hidden="true"><i :style="{ width: percent(s.level) }" /></div>
      </div>
    </div>
    <button type="button" class="reset" @click="threshold = -45">
      {{ en ? 'Reset to −45 dBFS' : '重置为 −45 dBFS' }}
    </button>
  </DiagramPanel>
</template>

<style scoped>
.example-disclaimer { margin-block: -5px 16px; color: var(--vp-c-text-2); }
.threshold, .threshold > span { display: block; }
.threshold strong { color: var(--vp-c-brand-1); margin-inline-start: .3rem; }
.threshold input {
  width: 100%; height: 44px; margin: 0; padding: 0; appearance: auto;
  accent-color: var(--vp-c-brand-1); cursor: ew-resize; display: block; direction: ltr;
}
.ends, .sound-label, .sound-label > span:first-child { display: flex; align-items: center; }
.ends { justify-content: space-between; font-size: 13px; margin: -8px 0 12px; color: var(--vp-c-text-2); }
.meter-key { margin: 0 0 13px; font-size: .9rem; line-height: 1.6; color: var(--vp-c-text-2); }
.sound + .sound { margin-top: 16px; }
.sound-label { flex-wrap: wrap; gap: 3px 10px; margin-bottom: 7px; font-variant-numeric: tabular-nums; }
.sound-label > span:first-child { gap: 6px; flex: 1; }
.sound-label > span:nth-child(2) { color: var(--vp-c-text-2); }
.sound-label strong { min-width: 4.8em; text-align: end; color: var(--vp-c-text-2); }
.active strong { color: var(--doc-success); }
.bar { height: 12px; border-radius: 12px; background: var(--doc-border); position: relative; margin: 0 8px; }
.bar i { display: block; height: 100%; background: var(--vp-c-text-3); border-radius: inherit; }
.active .bar i { background: var(--doc-success-border); }
.bar::after {
  content: ''; position: absolute; top: -4px; bottom: -4px; left: var(--threshold);
  border-inline-start: 2px dashed var(--vp-c-text-1); background: var(--vp-c-bg-alt);
  box-shadow: 0 0 0 1px var(--vp-c-bg-alt); transform: translateX(-1px);
}
.reset { color: var(--vp-c-brand-1); font-weight: 580; min-height: 44px; margin: 8px 0 -12px; }
.reset:hover { text-decoration: underline; text-underline-offset: .2em; }
@container (width < 295px) {
  .sound-label > span:first-child { flex: 0 0 100%; }
  .sound-label strong { margin-left: auto; }
}
</style>
