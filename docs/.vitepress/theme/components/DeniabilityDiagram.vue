<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { FileCheck2, MessageCircle, AudioLines } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const mode = ref(0)
const pictures = ['pip', 'sal']
const peers = computed(() => en.value ? ['Pip', 'Sal'] : ['小满', '海盐'])
const icons = [MessageCircle, AudioLines, FileCheck2]
const data = computed(() => en.value ? [
  ['“See you at ten.”', 'Device checks its tag', 'Pip and Sal receive the same encrypted message. Their devices automatically check their own tags. A and B are labels for this diagram. They don’t appear in message details. Neither device can check the other’s tag.'],
  ['One voice packet', 'Checks track and frame', 'Both listeners can derive the key for your voice packet. The app checks the track and the active round too. The frame carries no separate tag for each listener.'],
  ['One photo', 'Can send a receipt', 'A receipt tells the site which device reported receiving the file. It cannot tell you whether Pip or Sal opened the photo.'],
] : [
  ['「明天十点见。」', '设备自动检查', '小满和海盐收到的是同一份消息密文，设备自动核对各自的认证码，谁也无法替对方核对。A 和 B 是图里的标记，消息详情里看不到这两枚认证码。'],
  ['一帧语音', '检查音轨和语音帧', '两名听众都能派生这帧语音的密钥。应用还会检查音轨和当前生效的轮次。语音帧没有给每位听众另附一枚认证码。'],
  ['一张照片', '设备可以发回执', '站点可以知道哪台设备报告收到了文件。即使两台设备都发了回执，也不知道小满和海盐有没有点开照片。'],
])
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'What can each person check?' : '同一间房里，每个人能核对什么？'"
    :choices="en ? ['Chat', 'Voice', 'File'] : ['文字', '语音', '文件']" :note="data[mode][2]">
    <div class="sender">
      <img :src="withBase('/portraits/robin.png')" width="46" height="46" alt="" />
      <b>{{ en ? 'You' : '你' }}</b>
      <span><component :is="icons[mode]" :size="17" aria-hidden="true" />{{ data[mode][0] }}</span>
    </div>
    <svg class="route" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true">
      <path d="M150 0V10Q150 20 140 20H83Q73 20 73 30V43M150 10Q150 20 160 20H217Q227 20 227 30V43" />
      <path d="M68 38L73 44L78 38M222 38L227 44L232 38" />
    </svg>
    <div class="receivers">
      <div v-for="(name, i) in peers" :key="i">
        <img :src="withBase('/portraits/' + pictures[i] + '.png')" width="42" height="42" alt="" />
        <b>{{ name }}</b>
        <span>{{ data[mode][1] }}</span>
        <small v-if="mode === 0">{{ en ? 'Tag' : '认证码' }} {{ i === 0 ? 'A' : 'B' }}</small>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.sender, .sender span, .receivers > div { display: flex; justify-content: center; align-items: center; gap: 6px 9px; flex-wrap: wrap; text-align: center; }
.sender { width: fit-content; margin: auto; padding: 6px 13px 6px 8px; border-radius: 15px; background: var(--vp-c-bg); border: 1px solid var(--doc-border); }
.sender span { padding: 6px 10px; border-radius: 9px; background: var(--doc-selected); color: var(--vp-c-brand-1); }
img { border-radius: 50%; }
.route { display: block; width: 100%; height: 44px; stroke: var(--vp-c-brand-1); fill: none; stroke-linecap: round; stroke-linejoin: round; }
.route path { stroke-width: 1.7; vector-effect: non-scaling-stroke; }
.receivers { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; margin-top: 3px; }
.receivers > div { align-content: start; padding: 12px 6px; background: var(--vp-c-bg); border: 1px solid var(--doc-border); border-radius: 12px; }
.receivers span { width: 100%; color: var(--vp-c-text-2); text-wrap: balance; }
small { color: var(--vp-c-brand-1); background: var(--doc-selected); font: 600 13px/1.5 var(--vp-font-family-base); border-radius: 6px; padding: 2px 9px; }
@container (max-width: 355px) {
  .sender { padding: 9px; }
  .sender span { flex-basis: 100%; }
  .receivers > div { flex-direction: column; align-content: center; }
}
</style>
