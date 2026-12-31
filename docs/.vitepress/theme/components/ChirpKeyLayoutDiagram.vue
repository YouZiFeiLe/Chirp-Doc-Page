<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Eye, Fingerprint, LockKeyhole, FileKey, KeyRound, Server, UserRound } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const selected = ref(0)
const root = computed(() => selected.value === 1)
const size = computed(() => root.value ? 32 : 96)
const blocks = computed(() => root.value
  ? [[Server, en.value ? 'Site root seed' : '站点根种子']]
  : [[KeyRound, en.value ? 'Account root seed' : '账号根种子'],
     [FileKey, en.value ? 'Friend sync key' : '好友同步密钥'],
     [UserRound, en.value ? 'Account ID' : '账号编号']])
const explanation = computed(() => {
  if (root.value) return en.value
    ? 'An operator uses the site root to sign a fresh online delegation key. Fully restoring a site also requires its database and operational records.'
    : '站点维护者可用根密钥签发新一代在线委托；若要完整恢复站点，仍需配合原站点数据库等运行数据。'
  return en.value
    ? 'The account owner can sign a recovery request for a new device and recover the key that unlocks the synced friends list, while the list itself stays outside this backup file.'
    : '账号持有人可用它为新设备发起恢复审批，并取回解密同步好友表的密钥；好友表数据本身并不存放在这份备份文件中。'
})
</script>

<template>
  <DiagramPanel v-model="selected" :title="en ? 'What can you open with each backup?' : '这份备份能帮你找回什么？'"
    :choices="en ? ['Account · .chirpkey', 'Site · .chirproot'] : ['个人账号 · .chirpkey', '站点 · .chirproot']"
    :note="explanation">
    <div class="file">
      <div class="label"><Eye :size="17" aria-hidden="true" />{{ en ? 'Visible header' : '未解锁即可读取的文件头' }}</div>
      <div class="chips">
        <code>2</code>
        <code>{{ root ? 'chirproot' : 'chirpkey' }}</code>
        <code>sid</code><code>origin</code><code>salt</code><code>nonce</code>
      </div>
      <div class="sealed">
        <div class="label"><LockKeyhole :size="17" aria-hidden="true" />
          {{ en ? 'Last field' : '最后一个字段' }} · {{ size + 16 }} B
        </div>
        <div class="meter" aria-hidden="true">
          <div :style="{ width: (size + 16) / 112 * 100 + '%' }">
            <span :style="{ flexGrow: size }">{{ size }}</span>
            <span class="tag">16</span>
          </div>
        </div>
        <div class="legend">
          <span>{{ size }} B {{ en ? 'ciphertext' : '密文' }}</span>
          <span>{{ en ? '16 B authentication tag' : '16 B 认证标签' }}</span>
        </div>
      </div>
    </div>
    <div class="unlock"><Fingerprint :size="18" aria-hidden="true" />
      {{ en ? 'After unlocking with the matching password' : '用对应的密码解锁后' }}
    </div>
    <div class="decoded" :class="{ account: !root }">
      <div v-for="[icon, name] in blocks" :key="String(name)" class="block">
        <component :is="icon" :size="18" aria-hidden="true" />
        <span>{{ name }}</span><b>32 B</b>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.file, .decoded { border: 1px solid var(--doc-border); border-radius: 12px; background: var(--vp-c-bg); }
.label, .chips, .legend, .unlock, .block { display: flex; align-items: center; gap: 7px; }
.label { font-weight: 600; margin: 14px 14px 10px; }
.label svg, .block svg { color: var(--vp-c-brand-1); flex-shrink: 0; }
.chips { margin: 0 14px 15px; flex-wrap: wrap; }
.chips code { padding: 3px 6px; font-size: 13px; color: var(--vp-c-text-1); background: var(--vp-c-bg-soft); }
.sealed { border-top: 1px dashed var(--doc-border); }
.meter { margin: 0 14px 9px; background: var(--vp-c-bg-soft); border-radius: 7px; }
.meter > div { display: flex; background: #0d5eaf; border-radius: 7px; color: #fff; font: 600 13px/36px var(--vp-font-family-mono); }
.meter span { flex-basis: 0; text-align: center; }
.tag { flex-grow: 16; border-radius: 0 7px 7px 0; background: repeating-linear-gradient(120deg, #086253 0 4px, #107561 4px 8px); }
.legend { margin: 0 14px 14px; flex-wrap: wrap; column-gap: 18px; color: var(--vp-c-text-2); font-size: 13px; }
.legend span { display: flex; gap: 6px; align-items: center; }
.legend span::before { content: ''; width: 10px; height: 10px; border-radius: 2px; background: #0d5eaf; }
.legend span:last-child::before { background: repeating-linear-gradient(120deg, #086253 0 2px, #107561 2px 4px); }
.unlock { margin: 12px 0; justify-content: center; text-align: center; color: var(--doc-success); font-size: 13px; }
.unlock::before, .unlock::after { content: ''; flex: 1; border-top: 1px dashed var(--doc-border); }
.decoded { display: grid; }
.decoded.account { grid-template-columns: repeat(3, 1fr); }
.block { min-width: 0; padding: 13px 8px; flex-direction: column; text-align: center; }
.block + .block { border-inline-start: 1px solid var(--doc-border); }
.block b { font-size: 12px; color: var(--vp-c-text-2); }
@container (max-width: 450px) {
  .decoded.account { grid-template-columns: 1fr; }
  .block { flex-direction: row; padding: 11px; gap: 9px; text-align: start; }
  .block + .block { border-inline-start: 0; border-top: 1px solid var(--doc-border); }
  .block b { flex-shrink: 0; margin-inline-start: auto; }
}
@media (prefers-reduced-motion: no-preference) { .meter > div { transition: width .28s ease; } }
</style>
