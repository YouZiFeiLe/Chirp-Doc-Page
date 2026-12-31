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
      [AudioLines, t('核对媒体和收件人', 'Check media and delivery'), t('测试音、成员变化与文件续传', 'Test tones, roster changes, and resumable transfers')],
    ],
    [
      [Laptop, t('自己的设备', 'Your devices'), t('实际使用的客户端和网络', 'Your own builds and network')],
      [Headphones, t('真实的声音', 'Real audio'), t('麦克风、耳机或扬声器', 'Microphone, headset or speakers')],
      [Users, t('两个人轮流说话', 'Take turns speaking'), t('听句首、句尾、回声和换设备时的停顿', 'Check for clipped syllables, echo, and device-switch pauses')],
    ],
  ][stage.value] as [typeof Laptop, string, string][]
})
const notes = computed(() => en.value ? [
  'Executed on a single Mac, with the Windows and Android peers running as protocol engines—no physical microphone or speaker was in the loop.',
  'Executed with test accounts inside an isolated setup. Decoding the test tone confirms that the media path works end to end here, though it cannot predict live call quality on your own network.',
  'A recommended listening check for your own deployment—this audit did not run a live two-person call on physical hardware.',
] : [
  '该项测试在一台 Mac 上完成，Windows 与 Android 端以协议引擎方式参与，全程未经过实体麦克风或扬声器。',
  '该项测试在隔离环境中以测试账号完成。接收端成功解出测试音，说明此环境下的媒体链路已经跑通，但实际网络中的通话听感仍需实地验证。',
  '这是建议你在正式部署后补做的试听环节；本次复核未包含双人真机实测通话。',
])
</script>

<template>
  <DiagramPanel v-model="stage" :title="en ? 'What did the audio pass through?' : '这三种检查，声音实际走到了哪一步？'"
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
