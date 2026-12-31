<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { FileBadge, KeyRound, Laptop, Server, Smartphone } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const mode = ref(0)
const route = computed(() => {
  const text = (zh: string, english: string) => en.value ? english : zh
  const account = [KeyRound, text('账号根', 'Account root'), '.chirpkey']
  const phone = [Smartphone, text('新手机', 'New phone'), text('新设备证书', 'New certificate')]
  return [
    [
      [KeyRound, text('站点根', 'Site root'), '.chirproot'],
      [Server, text('在线密钥', 'Online key'), text('新一代委托', 'New delegation')],
      [FileBadge, text('设备状态', 'Device status'), text('签名快照', 'Signed snapshot')],
    ],
    [account, [Laptop, text('已登录的电脑', 'Signed-in laptop'), text('已有设备证书', 'Existing certificate')], phone],
    [account, phone],
  ][mode.value] as [typeof KeyRound, string, string][]
})
const notes = computed(() => en.value ? [
  'The offline site root delegates signing authority to an online key, which then issues fresh device status snapshots. Neither site key can recreate or unlock your account backup.',
  'Suppose your laptop was registered first: it signs the new phone’s device certificate directly. The phone receives the encrypted friend sync key and a two-certificate chain, while the account root seed stays out of the transfer.',
  'When recovering from backup, the app unlocks your .chirpkey file and uses the account root to sign the new phone’s certificate directly. An administrator still needs to approve the recovery before sign-in completes.',
] : [
  '离线的站点根将签发权委托给在线密钥，再由在线密钥签署设备的最新授权快照。这两把站点密钥都无法替你重建账号备份。',
  '假设这台电脑是最早登记的设备，它会直接为新手机签发设备证书。手机只拿到一条两级证书链和加密的同步密钥，账号根种子不会离开备份。',
  '恢复备份时，应用解开备份文件，由账号根直接为新手机签发单级设备证书；随后仍需等待管理员批准恢复，新手机才能正式登录。',
])
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'Who signs for whom?' : '每一次授权，由谁签发？'"
    :choices="en ? ['Site renewal', 'Pair a phone', 'Recovery'] : ['站点换证', '电脑配对手机', '备份恢复']"
    :note="notes[mode]">
    <div class="path" :class="{ member: mode > 0 }">
      <template v-for="([icon, name, detail], i) in route" :key="name">
        <div v-if="i" class="arrow">
          <svg viewBox="0 0 26 16" aria-hidden="true"><path d="M0 8H24M18 2L24 8L18 14" /></svg>
          <small>{{ en ? 'signs' : '签发' }}</small>
        </div>
        <div class="certificate">
          <component :is="icon" :size="24" aria-hidden="true" />
          <div><strong>{{ name }}</strong><span>{{ detail }}</span></div>
        </div>
      </template>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.path { --ink: var(--vp-c-brand-1); --tint: var(--doc-selected); display: flex; gap: 6px; }
.member { --ink: var(--doc-success); --tint: var(--doc-success-bg); }
.certificate {
  flex: 1 1 0;
  padding: 16px 8px;
  background: var(--vp-c-bg);
  display: grid; align-content: start;
  justify-items: center;
  gap: 9px; text-align: center;
  border-radius: 10px;
  border: 1px solid var(--doc-border);
}
.certificate:first-child { background: var(--tint); border-color: var(--ink); }
.certificate svg { color: var(--ink); }
.certificate strong, .certificate span { display: block; }
.certificate span { font-size: 13px; color: var(--vp-c-text-2); }
.arrow { display: grid; place-content: center; justify-items: center; gap: 2px; color: var(--ink); }
.arrow svg { width: 26px; height: 16px; stroke-width: 1.7; stroke: currentColor; fill: none; }
.arrow small { font-size: 13px; }
@container (max-width: 495px) {
  .path { flex-direction: column; gap: 3px; }
  .certificate { grid-template-columns: 28px 1fr; align-items: center; justify-items: start; text-align: start; padding: 10px 14px; }
  .arrow { display: flex; align-items: center; justify-content: start; padding-inline-start: 15px; gap: 12px; min-height: 32px; }
  .arrow svg { transform: rotate(90deg); }
}
</style>
