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
    ? 'LiveKit relays only encrypted speech frames. Your device verifies both the track binding and each frame before decoding and playback; adjusting a friend’s volume locally changes only what you hear.'
    : 'LiveKit 仅转发加密语音帧；你的设备会先校验音轨归属与每一帧的有效性，再解码播放。本地调低某位朋友的音量，只影响你自己听到的声音。'
  return windows.value
    ? (en.value
      ? 'Audio moves between the two local processes as encoded Opus packets, and the protocol process invokes the Rust core to apply room encryption before any frame leaves the PC.'
      : '本机两个进程之间传递的是编码后的 Opus 音频包，随后由协议进程调用 Rust 核心完成房间加密，语音帧才会发出这台电脑。')
    : (en.value
      ? 'An active OS call session alone does not transmit audio: the room must also grant this device send permission, and fresh samples must arrive from the selected microphone.'
      : '系统显示通话进行中并不意味着语音已经发出：设备还必须获得房间的发送许可，并持续从当前选定的麦克风采集到新音频。')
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
    desc: talk ? (en.value ? 'Process and encode' : '处理并编码') : (en.value ? 'Decode and mix' : '解码并混音'),
  }
  const frame = {
    icon: talk ? LockKeyhole : ShieldCheck,
    name: pc ? 'Chirp.Protocol.exe' : 'libchirp_mls.so',
    desc: talk ? (en.value ? 'Check and encrypt' : '校验并加密') : (en.value ? 'Verify and decrypt' : '校验并解密'),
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
