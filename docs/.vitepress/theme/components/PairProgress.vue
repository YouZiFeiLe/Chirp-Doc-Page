<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { Check, CircleDashed } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const names = computed(() => en.value ? ['You', 'Pip', 'Sal'] : ['你', '小满', '海盐'])
const participants = ['robin', 'pip', 'sal']
const edges = [
  { from: 0, to: 1, path: 'M172 43 L45 181', x: 106, y: 115 },
  { from: 0, to: 2, path: 'M172 43 L299 181', x: 238, y: 115 },
  { from: 1, to: 2, path: 'M45 181 H299', x: 172, y: 181 },
]
const picked = ref([true, true, false])
const done = computed(() => picked.value.filter(Boolean).length)
const label = computed(() => {
  if (done.value === 3) return en.value ? 'Everyone verified' : '安全等级已就绪'
  return en.value ? 'Verification incomplete' : '安全等级受限'
})
const note = computed(() => {
  if (done.value === 3) return en.value
    ? 'All three pairs have verified each other. Adding a fourth device introduces three new pairs, bringing the total to six.'
    : '三对设备都已完成双向核验。如果此时再加入第四台设备，会新增三对核验，总对数变为 6。'
  if (picked.value[0] && picked.value[1]) return en.value
    ? 'You’ve verified both friends, so only Pip and Sal still need to check each other. Toggle the last pair below to see the room reach full verification.'
    : '你已经和两位朋友完成了核验，现在只差小满和海盐互相确认。点一下最后一对按钮，看看状态会怎么变化。'
  const count = Number(!picked.value[0]) + Number(!picked.value[1])
  return en.value
    ? (count === 1 ? 'You still have one pair left to verify.' : 'You still have two pairs left to verify.') + ' A pair counts once both devices save the match and report their status.'
    : '你这边还有 ' + count + ' 对尚未核验。每一对都要等双方保存匹配结果并上报状态后，才会计入完成进度。'
})
</script>

<template>
  <DiagramPanel :title="en ? 'Who still needs to verify?' : '还差谁和谁核验？'" :note="note">
    <div class="pairing-model" aria-hidden="true">
      <svg viewBox="0 0 344 236">
        <g v-for="(edge, i) in edges" :key="edge.path" :class="{ done: picked[i] }">
          <path :d="edge.path" fill="none" class="link" />
          <circle :cx="edge.x" :cy="edge.y" r="11" class="seal" />
          <path v-if="picked[i]" :transform="'translate(' + edge.x + ',' + edge.y + ')'"
            d="M-4 0L-1 3L5 -4" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      </svg>
      <div v-for="(key, i) in participants" :key="key" class="person" :class="key">
        <img :src="withBase('/portraits/' + key + '.png')" alt="" width="56" height="56" loading="lazy" />
        <span>{{ names[i] }}</span>
      </div>
      <b class="score">{{ done }} / 3</b>
    </div>
    <p class="result" role="status" aria-atomic="true" :class="{ complete: done === 3 }">
      <span class="visually-hidden">{{ done }} / 3 · </span>{{ label }}
    </p>
    <p class="help">{{ en ? 'Toggle any pair below to explore how the progress changes.' : '点击下方任意一对组合，看看核验进度如何变化。' }}</p>
    <div class="toggles" role="group" :aria-label="en ? 'Mutually verified pairs in this example' : '示例中完成双向核验的设备对'">
      <button v-for="(edge, i) in edges" :key="i" :aria-pressed="picked[i]" type="button"
        @click="picked[i] = !picked[i]">
        <component :is="picked[i] ? Check : CircleDashed" aria-hidden="true" :size="17" :stroke-width="2.4" />
        {{ names[edge.from] }}{{ en ? ' + ' : '和' }}{{ names[edge.to] }}
      </button>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.pairing-model {
  width: min(100%, 380px);
  aspect-ratio: 344 / 236;
  position: relative;
  margin: 0 auto;
}
svg { width: 100%; height: 100%; }
g { stroke: var(--doc-warning-border); }
g.done { stroke: var(--doc-success); }
.link { stroke-width: 2.6; stroke-dasharray: 5 6; }
.done .link { stroke-dasharray: none; }
.seal { stroke-width: 2; fill: var(--doc-warning-bg); }
.done .seal { fill: var(--doc-success-bg); }
.person {
  position: absolute;
  display: grid;
  justify-items: center;
  gap: 2px;
  width: 27%;
  top: 76.7%;
  transform: translate(-50%, -39%);
  font-weight: 620;
}
.person img {
  border-radius: 50%;
  width: min(61%, 60px);
  height: auto;
  box-shadow: 0 0 0 4px var(--vp-c-bg), 0 2px 13px #12243b22;
}
.person span { padding: 0 7px; background: var(--vp-c-bg-alt); border-radius: 7px; }
.robin { left: 50%; top: 18.2%; }
.pip { left: 13.1%; }
.sal { left: 86.9%; }
.score {
  position: absolute;
  left: 50%;
  top: 55%;
  transform: translate(-50%, -50%);
  font-size: clamp(17px, 5.5cqi, 25px);
  font-variant-numeric: tabular-nums;
  letter-spacing: .02em;
}
.vp-doc .help, .vp-doc .result { margin: 6px 0 12px; text-align: center; line-height: 1.5; }
.vp-doc .result { color: var(--doc-warning); font-size: 16px; font-weight: 620; }
.vp-doc .complete { color: var(--doc-success); }
.help { color: var(--vp-c-text-2); }
.toggles { display: flex; flex-wrap: wrap; gap: 8px; }
.toggles button {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 46px;
  padding: 6px 12px;
  border: 1px solid var(--doc-border);
  border-radius: 10px;
  font-weight: 590;
  background: var(--vp-c-bg);
  transition: background-color .2s;
}
.toggles button[aria-pressed="true"] {
  color: var(--doc-success);
  border-color: var(--doc-success-border);
  background: var(--doc-success-bg);
}
.toggles button:hover { border-color: currentColor; }
.toggles svg { width: 17px; height: 17px; flex-shrink: 0; }
@container (max-width: 388px) {
  .toggles { display: grid; grid-template-columns: 1fr; }
}
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (prefers-reduced-motion: reduce) { .toggles button { transition: none; } }
</style>
