<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Database, FolderKey, UsersRound } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const step = ref(2)
const stages = computed(() => en.value ? [
  ['Before', 'Generation 4 is currently serving the site. Take a consistent backup and confirm your offline issuance record before starting.'],
  ['Files written', 'The new key files are on disk, while the database still points to generation 4. Keep both directories intact until you verify how the issuance completed.'],
  ['Database committed', 'The database has switched to generation 5, and prior logins are cleared. Any leftover generation 4 private key will block startup and future signing, so confirm cleanup before restarting.'],
  ['Old key removed', 'Only generation 5 holds an online private key now. Double-check the key files, update your issuance log, and back up the new generation before starting the service.'],
] : [
  ['签发前', '当前由第 4 代在线服务。动手前请先做好一致性备份，并核对独立留存的签发记录。'],
  ['写入文件', '新密钥文件已落盘，但数据库仍指向第 4 代。请先完整保留两份目录，确认本次签发的执行情况。'],
  ['提交数据库', '数据库已切换至第 5 代，原有登录随之失效。只要第 4 代的旧私钥仍在磁盘上，服务启动与后续签发都会被拒绝，重启前务必核对清理结果。'],
  ['移除旧私钥', '现在磁盘上仅剩第 5 代持有在线私钥。逐项核对文件、登记签发记录并备份新一代数据后，即可启动服务。'],
])
</script>

<template>
  <figure class="renew-flow">
    <figcaption>{{ en ? 'A rotation from generation 4 to 5' : '从第 4 代换到第 5 代' }}</figcaption>
    <div class="switches" role="group" :aria-label="en ? 'Choose a stage' : '查看不同阶段'">
      <button v-for="([label], i) in stages" :key="i" type="button" :aria-pressed="step === i"
        @click="step = i"><b>{{ i + 1 }}</b>{{ label }}</button>
    </div>
    <div class="state" aria-live="polite" aria-atomic="true">
      <div class="chain">
        <div>
          <FolderKey :size="26" aria-hidden="true" />
          <small>{{ en ? 'Private keys on disk' : '磁盘上的在线私钥' }}</small>
          <strong>{{ ['4', '4 + 5', '4 + 5', '5'][step] }}</strong>
        </div>
        <svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 10H36m-7-7 7 7-7 7" /></svg>
        <div :class="{ changed: step >= 2 }">
          <Database :size="26" aria-hidden="true" />
          <small>{{ en ? 'DB generation' : '数据库记录的代次' }}</small>
          <strong>{{ step >= 2 ? '5' : '4' }}</strong>
        </div>
        <svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 10H36m-7-7 7 7-7 7" /></svg>
        <div>
          <UsersRound :size="26" aria-hidden="true" />
          <small>{{ en ? 'Previous logins' : '原有登录记录' }}</small>
          <strong>{{ step >= 2 ? (en ? 'Cleared' : '已清除') : (en ? 'Kept' : '保留') }}</strong>
        </div>
      </div>
      <p>{{ stages[step][1] }}</p>
    </div>
  </figure>
</template>

<style scoped>
.renew-flow { container-type: inline-size; border: 1px solid var(--doc-border); border-radius: 16px; background: var(--vp-c-bg-alt); margin: 20px 0; padding: clamp(14px, 3vw, 22px); }
.renew-flow figcaption { margin: 0 0 12px; font-size: 17px; text-align: left; color: var(--vp-c-text-1); font-weight: 650; }
.switches { display: grid; grid-template-columns: repeat(4,1fr); gap: 6px; }
.switches button { display: flex; gap: 5px; line-height: 1.35; font-size: 13px; padding: 8px 6px; min-height: 44px; align-items: center; justify-content: center; border-radius: 10px; color: var(--vp-c-text-2); border: 1px solid var(--doc-border); }
.switches button[aria-pressed="true"] { border-color: var(--vp-c-brand-1); background: var(--doc-selected); color: var(--vp-c-brand-1); font-weight: 650; }
.switches button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.chain { display: grid; grid-template-columns: 1fr 6% 1fr 6% 1fr; align-items: center; margin: 18px 0; }
.chain > div { display:flex; height:100%; flex-direction:column; justify-content:center; gap:5px; text-align:center; align-items:center; color:var(--vp-c-brand-1); background:var(--vp-c-bg); border-radius:12px; padding:16px 6px; line-height:1.4; }
.chain small { font-size: 13px; color: var(--vp-c-text-2); }
.chain .changed { color: var(--doc-success); box-shadow: inset 0 0 0 1px var(--doc-success-border); }
.chain > svg { width:100%; fill:none; stroke:var(--vp-c-text-3); stroke-width:2; }
.renew-flow .state p { margin: 0; line-height: 1.75; font-size: 15px; }
@container (max-width: 490px) {
  .switches { grid-template-columns: repeat(2,1fr); }
  .chain { grid-template-columns: 1fr; gap: 6px; }
  .chain > svg { display: none; }
  .chain > div { flex-direction: row; gap: 8px; text-align:left; padding: 11px 12px; }
  .chain strong { margin-inline-start:auto; white-space: nowrap; }
}
</style>
