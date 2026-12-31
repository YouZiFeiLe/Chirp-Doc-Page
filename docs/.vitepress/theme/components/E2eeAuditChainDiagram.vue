<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowDown, AudioLines, Boxes, Cable, FileCheck2, Headphones, Laptop, Network, Smartphone, Users } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const stage = ref(0)
const layers = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    [
      [Boxes, t('三端进程', 'Three processes'), 'Swift · Go · Kotlin/JNI'],
      [Cable, t('临时网关和测试文件', 'Local gateway and test files'), t('聊天走房间，语音帧走临时文件', 'Chat uses the room. Test audio frames pass through temporary files.')],
      [FileCheck2, t('核对结果', 'Compare results'), t('3 对设备 · 6 个方向 · 100 次⁠换⁠钥', '3 pairs · 6 directions · 100 key rotations')],
    ],
    [
      [Smartphone, t('Apple 测试端', 'Apple test clients'), 'macOS · iOS Simulator'],
      [Network, t('容器里的临时站点', 'Isolated Docker site'), 'Nginx · Go · LiveKit'],
      [AudioLines, t('核对媒体和收件人', 'Check media and delivery'), t('测试音、成员变化与文件续传', 'Test tones, roster changes and file resume')],
    ],
    [
      [Laptop, t('自己的设备', 'Your devices'), t('实际使用的客户端和网络', 'Your own builds and network')],
      [Headphones, t('真实的声音', 'Real audio'), t('麦克风、耳机或扬声器', 'Microphone, headset or speakers')],
      [Users, t('两个人轮流说话', 'Take turns speaking'), t('听句首、句尾、回声和换设备时的停顿', 'Listen for clipped words, echo and pauses')],
    ],
  ][stage.value] as [typeof Laptop, string, string][]
})
const notes = computed(() => en.value ? [
  'Completed on one Mac. The Windows and Android participants were protocol engines. No physical microphone or speaker was involved.',
  'Completed with test accounts. A decoded test tone tells you about that path in this setup. It cannot predict call quality on your network.',
  'A suggested listening check for your installation. This review did not include a two-person listening test on physical devices.',
] : [
  '已在一台 Mac 上完成。Windows 和 Android 参与的是协议代码，全程没用实体麦克风或扬声器。',
  '已用测试账号完成。接收端能解出测试音，说明这套环境里的路径跑通了。换到你的网络上，听感还要再试。',
  '这是留给实际部署的试听建议。本次没有让两个人拿着真机互相试听。',
])
</script>

<template>
  <DiagramPanel v-model="stage" :title="en ? 'What did the audio pass through?' : '这几种检查，声音实际走到了哪一步？'"
    :choices="en ? ['Protocols', 'Apple media', 'Try it live'] : ['三端协议', 'Apple 媒体', '真机试听']"
    :note="notes[stage]">
    <div class="path">
      <template v-for="([icon, label, detail], i) in layers" :key="label">
        <ArrowDown v-if="i" :size="16" class="down" aria-hidden="true" />
        <div class="row">
          <component :is="icon" :size="20" aria-hidden="true" />
          <div><strong>{{ label }}</strong><span>{{ detail }}</span></div>
        </div>
      </template>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.path { display: grid; gap: 4px; }
.row { display: grid; grid-template-columns: 32px 1fr; align-items: center; gap: 12px; padding: 10px 14px; background: var(--vp-c-bg); border: 1px solid var(--doc-border); border-radius: 10px; }
.row div { display: flex; flex-wrap: wrap; gap: 0 14px; align-items: baseline; justify-content: space-between; }
span { color: var(--vp-c-text-2); }
.row > svg { padding: 7px; box-sizing: content-box; border-radius: 9px; color: var(--vp-c-brand-1); background: var(--doc-selected); }
.down { margin-left: 24px; color: var(--vp-c-text-2); }
@container (max-width: 420px) {
  .row { column-gap: 9px; padding-inline: 10px; }
  .row div { display: grid; }
  .down { margin-left: 19px; }
}
</style>
