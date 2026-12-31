<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const step = ref(1)
const sent = [1, 3, 4, 8]
const notes = computed(() => en.value ? [
  'Frame 0 used its key. The sender keeps the key for 1 and the seeds for 2–3 and 4–7. Later ranges lie outside this view.',
  'After sending 0, 1 and 2, the sender retains the key for 3 and one seed for 4–7. The parent of 2 and 3 has already been cleared.',
  'The first four leaves are gone. The sender needs only one seed to derive the next four keys.',
  'All eight positions in this slice are spent. The next frame will take key 8 from another part of the tree.',
] : [
  '第 0 帧已经用掉一把钥匙。发送端留下第 1 帧的密钥和覆盖 2～3、4～7 的两颗种子。更靠后的区间没有画出。',
  '发完 0、1、2 以后，这一小段只要留第 3 帧的密钥和覆盖 4～7 的一颗种子。2 和 3 共同的父节点已经清除。',
  '前四片叶子都用完了。剩下四把密钥只需要留一颗种子，用到时再拆开。',
  '图里的八个位置都用完了。下一帧编号为 8，密钥从树的另一部分取。',
])
const nodes = computed(() => Array.from({ length: 4 }, (_, i) => {
  const width = 8 >> i
  return Array.from({ length: 1 << i }, (_, j) => {
    const first = j * width, last = first + width - 1
    const parent = Math.floor(j / 2) * width * 2
    const held = first >= sent[step.value] && parent < sent[step.value]
    return { label: first === last ? String(first) : first + '–' + last, held, gone: first < sent[step.value] }
  })
}))
</script>

<template>
  <DiagramPanel v-model="step" :title="en ? 'Which keys does the sender keep?' : '发完这一帧，树上还剩什么？'"
    :choices="sent.map(n => en ? 'Frame ' + (n - 1) : '第 ' + (n - 1) + ' 帧')" :note="notes[step]">
    <div class="tree" aria-hidden="true">
      <template v-for="(row, level) in nodes" :key="level">
        <div v-if="level > 0" class="links">
          <svg v-for="(parent, i) in nodes[level-1]" :key="i" viewBox="0 0 100 28" preserveAspectRatio="none" :class="{ future: !parent.gone }">
            <path d="M50,0V10Q50,14 46,14H29Q25,14 25,18V28 M50,10Q50,14 54,14H71Q75,14 75,18V28" />
          </svg>
        </div>
        <div class="branches">
          <span v-for="n in row" :key="n.label">
            <b :class="{ held: n.held, gone: n.gone }">{{ n.label }}</b>
          </span>
        </div>
      </template>
    </div>
    <div class="legend">
      <span><i class="held" />{{ en ? 'Retained' : '保留' }}</span>
      <span><i class="gone" />{{ en ? 'Cleared' : '已清除' }}</span>
      <span><i />{{ en ? 'Not derived yet' : '还没拆出' }}</span>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.tree { background: var(--vp-c-bg); border-radius: 10px; padding: 13px 5px; }
.branches, .links { display: flex; align-items: stretch; }
.branches span, svg { flex: 1 1 0; min-width: 0; }
.branches span { display: grid; justify-items: center; }
.links svg { display: block; height: clamp(20px, 5cqw, 31px); }
path { stroke: var(--vp-c-text-3); stroke-width: 1.4; vector-effect: non-scaling-stroke; fill: none; }
.future path { stroke: var(--vp-c-text-3); stroke-dasharray: 3 3; }
b, i { display: inline-grid; place-items: center; border: 1px dashed; color: var(--vp-c-text-2); border-radius: 7px; }
b { width: min(90%, 58px); height: 31px; font: 550 14px/1 var(--vp-font-family-mono); }
.gone { background: var(--vp-c-bg-soft); border: 1px solid var(--doc-border); text-decoration: line-through; }
.held { background: var(--doc-success-bg); color: var(--doc-success); border: 2px solid; }
.legend { display: flex; gap: 5px 16px; justify-content: center; margin-top: 12px; flex-wrap: wrap; font-size: 13px; }
.legend span { display: inline-flex; align-items: center; gap: 6px; }
i { width: 13px; height: 13px; border-radius: 4px; }
</style>
