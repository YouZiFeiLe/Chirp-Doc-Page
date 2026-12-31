<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const active = ref(0)
const clients = ['macOS', 'iOS / iPadOS', 'Android', 'Windows']
// Source roles: canvas, surface, ink, accent. Android uses surfaceContainerLow for cards.
// WinUI: ChirpPaperBrush, ChirpSurfaceBrush, ChirpInkBrush, ChirpSeaBrush. Values precede system overrides.
const colors = [
  [['F4F7FA', 'FFFFFF', '13263B', '0D5FB9'], ['131A22', '1E2834', 'EFF5FC', '96CBFF']],
  [['F3F6FA', 'FFFFFF', '12243B', '095EB5'], ['0E151F', '1A2533', 'F2F6FF', '91CAFF']],
  [['F3F6FB', 'FFFFFF', '10253D', '0962BB'], ['0B1521', '152435', 'F0F6FF', '91C9FF']],
  [['F4F7FC', 'FFFFFF', '142942', '195EB0'], ['101A29', '1A2739', 'EEF5FF', '98CAFF']]
]
const roles = computed(() => en.value ? ['Canvas', 'Card', 'Text', 'Accent'] : ['画布', '卡片', '正文', '强调'])
const art = computed(() => en.value
  ? ['A gull above a curling wake in turquoise water', 'A gull above a pale wake in deep blue water']
  : ['海鸥掠过碧蓝海面，身下是一弯白浪', '夜色里，海鸥与浪花映在深蓝海面上'])
function luminance(hex: string) {
  const [r, g, b] = [0, 2, 4].map(start => {
    const n = parseInt(hex.slice(start, start + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(palette: string[]) {
  const a = luminance(palette[1]), b = luminance(palette[2])
  return ((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)
}
const note = computed(() => {
  const [light, dark] = colors[active.value].map(contrast)
  const platform = clients[active.value]
  return en.value
    ? platform + ' · Text on a card has a contrast ratio of ' + light + '∶1 in light mode and ' + dark + '∶1 in dark mode.'
    : platform + ' 的卡片上，正文与底色的对比度在浅色模式下是 ' + light + '∶1，深色模式下是 ' + dark + '∶1。'
})
</script>

<template>
  <DiagramPanel v-model="active" :title="en ? 'Salt in daylight and after dark' : '海盐的日与夜'"
    :choices="clients" :note="note">
    <div class="pair">
      <div v-for="(row, i) in colors[active]" :key="i" class="sample"
        :style="{ background: '#' + row[0], color: '#' + row[2] }">
        <img :src="withBase(i ? '/images/tide-night.jpg' : '/images/tide-day.jpg')" loading="lazy"
          width="2172" height="724" :alt="art[i]">
        <div class="sheet" :style="{ background: '#' + row[1] }">
          <strong>{{ en ? ['Light', 'Dark'][i] : ['浅色', '深色'][i] }}</strong>
          <dl>
            <div v-for="(hex, j) in row" :key="j" class="chip">
              <dt><span :style="{ background: '#' + hex }"></span>{{ roles[j] }}</dt>
              <dd>#{{ hex }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.sample { border: 1px solid var(--doc-border); border-radius: 12px; overflow: hidden; }
.sample img { width: 100%; height: auto; margin: 0; }
.sheet { margin: 13px; padding: 12px 15px; border-radius: 9px; }
.sheet strong { color: inherit; font-size: 15px; }
.sheet dl { margin: 8px 0 0; display: grid; gap: 8px; }
.chip, .chip dt { display: flex; gap: 9px; align-items: center; }
.chip { justify-content: space-between; }
.chip dt, .chip dd { margin: 0; }
.chip dd { font: 13px/1.5 var(--vp-font-family-mono); }
.chip span { width: 19px; height: 19px; border-radius: 6px; border: 1px solid color-mix(in srgb, currentColor 30%, transparent); }
@container (width < 475px) {
  .pair { grid-template-columns: 1fr; }
  .sheet { margin: 10px; padding: 10px 12px; }
}
@media (forced-colors: active) {
  .chip span { forced-color-adjust: none; border-color: CanvasText; }
}
</style>
