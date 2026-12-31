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
  ['“See you at ten.”', 'Verifies its own tag', 'Pip and Sal receive the same message ciphertext, and each device automatically verifies its own authentication tag without being able to verify the other’s. A and B are labels used in this diagram and do not appear in message details.'],
  ['One voice packet', 'Verifies track and frame', 'Both listeners derive the same media key for your voice packet while also checking the track binding and active round. Unlike chat messages, voice frames carry no per-listener tag.'],
  ['One photo', 'May report delivery', 'A delivery receipt only tells the site which device finished receiving the encrypted file—it never reveals whether Pip or Sal actually opened the photo.'],
] : [
  ['「明天十点见。」', '校验专属认证码', '小满和海盐收到的是同一份消息密文，各自设备会自动校验专属于自己的认证码，谁都无法替对方验证。图中的 A 和 B 仅作示意，不会出现在消息详情里。'],
  ['一帧语音', '校验音轨与语音帧', '两名听众都会派生同一把密钥来解开这帧语音，并同步校验音轨归属与当前生效轮次；语音帧不会为每位听众单独附带认证码。'],
  ['一张照片', '可上报接收回执', '回执只能让站点知道哪台设备已接收加密文件；即便两台设备都发回了回执，也无法判断小满或海盐是否点开看过照片。'],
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
