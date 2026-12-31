<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Mic, Headphones, AudioLines, Server, LockKeyhole, ShieldCheck } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const props = defineProps<{ platform: 'windows' | 'android' }>()
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const windows = computed(() => props.platform === 'windows')
const mode = ref(0)
const receiving = computed(() => mode.value === 1)
const note = computed(() => {
  if (receiving.value) return en.value
    ? 'The relay passes along encrypted speech. Your device checks the track and the frame before playback. Turning down a friend here changes only what you hear.'
    : '服务器转发加密的语音。接收设备先检查音轨和语音帧，再播放。单独把朋友的音量调小，只影响你自己听到的声音。'
  return windows.value
    ? (en.value
      ? 'Between the two processes on this PC, the audio is Opus data. The protocol process calls Rust to encrypt it for the room before it leaves the PC.'
      : '在电脑里的两个进程之间传递的是 Opus 数据。协议进程调用 Rust 核心，为语音加上房间加密后才发出电脑。')
    : (en.value
      ? 'An active system call alone doesn’t allow the app to transmit. The room must also allow this device to send, and fresh input must come from the selected mic.'
      : '系统显示通话进行中，仍不代表对方能听到。设备还要拿到房间的发送许可，并从当前选定的麦克风读到新的声音。')
})
const rows = computed(() => {
  const talk = !receiving.value
  const pc = windows.value
  const relay = {
    icon: Server, name: 'LiveKit',
    desc: en.value ? 'Relay ciphertext' : '转发密文',
  }
  const device = {
    icon: talk ? Mic : Headphones,
    name: pc ? 'Windows' : 'Android',
    desc: talk ? (en.value ? 'Mic input' : '麦克风采集')
      : pc ? (en.value ? 'Speaker or headset' : '扬声器或耳机')
      : (en.value ? 'Selected output' : '所选输出设备'),
  }
  const audio = {
    icon: AudioLines, name: pc ? 'Chirp.exe' : 'WebRTC',
    desc: talk ? (en.value ? 'Process and encode' : '处理声音，编码') : (en.value ? 'Decode and mix' : '解码、混音'),
  }
  const frame = {
    icon: talk ? LockKeyhole : ShieldCheck,
    name: pc ? 'Chirp.Protocol.exe' : 'libchirp_mls.so',
    desc: talk ? (en.value ? 'Check and encrypt' : '检查许可，加密') : (en.value ? 'Verify and decrypt' : '验证、解密'),
  }
  return talk ? [device, audio, frame, relay] : [relay, frame, audio, device]
})
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'Follow a voice packet on ' + (windows ? 'Windows' : 'Android') : (windows ? 'Windows' : 'Android') + ' 怎样处理一句话？'"
    :choices="en ? ['When I speak', 'When I listen'] : ['我说话时', '我听朋友说话时']" :note="note">
    <div class="device-flow" role="list">
      <div v-for="(part, i) in rows" :key="part.name" class="hop" role="listitem">
        <div class="illustration" aria-hidden="true">
          <component :is="part.icon" :size="25" :stroke-width="1.75" />
        </div>
        <div class="labels">
          <b>{{ part.name }}</b>
          <span>{{ part.desc }}</span>
        </div>
        <svg v-if="i < rows.length - 1" class="arrow" viewBox="0 0 27 14" aria-hidden="true">
          <path d="M1 7H25M20 2L25 7L20 12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </svg>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.device-flow { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 5px; padding: 6px 0; }
.hop { display: flex; flex-direction: column; align-items: center; gap: 9px; text-align: center; position: relative; min-width: 0; }
.illustration {
  width: 54px; height: 54px; display: grid; place-items: center; color: var(--vp-c-brand-1); border-radius: 50%;
  background: var(--doc-selected); position: relative; flex: none;
}
.hop:nth-child(even) .illustration { background: var(--doc-success-bg); color: var(--doc-success); }
.labels { display: grid; gap: 3px; font-size: 13px; line-height: 1.45; color: var(--vp-c-text-2); }
.labels b { color: var(--vp-c-text-1); font-weight: 620; }
.arrow { position: absolute; color: var(--vp-c-text-2); width: 27px; right: -16px; top: 21px; }
@container (width < 550px) {
  .device-flow { grid-template-columns: 1fr; gap: 27px; padding: 0; }
  .hop { flex-direction: row; gap: 14px; text-align: start; }
  .illustration { width: 47px; height: 47px; }
  .arrow { left: 10px; top: calc(100% + 6px); transform: rotate(90deg); width: 26px; }
  .labels { font-size: 14px; }
}
</style>
