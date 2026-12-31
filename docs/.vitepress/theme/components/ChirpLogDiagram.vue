<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Activity, Minus, X } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const mode = ref(0)
const trace = computed(() => mode.value === 0 ? [
  [1, 'settings', 'recordingEnabled', en.value ? 'Recording on' : '开始记录', 'info'],
  [2, 'network', 'connect', 'started', 'begin'],
  [3, 'network', 'connect', 'failed · CLIENT_INVALID_SERVER_ADDRESS', 'fail'],
  [4, 'account', 'login', 'started', 'begin'],
  [5, 'account', 'login', 'failed · DEVICE_IDENTITY_REQUIRED', 'fail'],
] : [
  [2, 'crypto', 'voiceDecrypt', 'frames 2 · total_ns 100 · max_ns 70', 'info'],
  [3, 'crypto', 'voicePayloadTooLarge', 'count 3', 'info'],
  [4, 'audio', 'captureInitialized', '48 000 Hz · 1 ch · rnnoise 1', 'info'],
  [5, 'audio', 'captureFailed', en.value ? 'No outcome field value' : '没有填写 outcome', 'fail'],
  [6, 'audio', 'renderFailed', en.value ? 'No outcome field value' : '没有填写 outcome', 'fail'],
  [7, 'attachment', 'prepareExport', en.value ? 'Preparing to choose a folder' : '准备选择文件夹', 'begin'],
])
const text = computed(() => mode.value === 0
  ? en.value
    ? 'The first failure is at step 3. Check the address and invitation before diagnosing sign-in. Step 5 alone tells you nothing about approval.'
    : '先从第 3 行查起。地址这一关没过，先核对邀请。只看第 5 行，判断不了管理员是否批准过申请。'
  : en.value
    ? 'Events 5 and 6 have no outcome or error code. A query for failed alone misses both. At sequence 7 the app was about to open the folder picker. Check exportAttachment for the save result.'
    : '序号 5 和 6 的结果和错误码都是空的，只搜 failed 会漏掉两条。序号 7 只说明准备选目录。要确认是否保存成功，请查 exportAttachment。')
</script>

<template>
  <DiagramPanel v-model="mode" :title="en ? 'Which row explains the problem?' : '哪一行能解释刚才的问题？'"
    :choices="en ? ['Apple · Sign-in', 'Windows · Audio'] : ['Apple · 登录', 'Windows · 声音']" :note="text">
    <div class="trace">
      <div v-for="[seq, table, event, value, state] in trace" :key="table + '-' + seq" class="step" :class="state">
        <span class="number">{{ seq }}</span>
        <div class="row">
          <div class="event"><b>{{ table }}</b><code>{{ event }}</code></div>
          <div class="value">
            <X v-if="state === 'fail'" aria-hidden="true" :size="15" />
            <Activity v-else-if="state === 'info'" aria-hidden="true" :size="15" />
            <Minus v-else aria-hidden="true" :size="15" />
            <span>{{ value }}</span>
          </div>
        </div>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.trace { padding: 5px 15px; border: 1px solid var(--doc-border); background: var(--vp-c-bg); border-radius: 12px; }
.step { position: relative; display: grid; grid-template-columns: 28px 1fr; align-items: start; gap: 12px; }
.step:not(:last-child)::before { content: ''; position: absolute; inset: 35px auto -14px 13px; border-left: 2px solid var(--doc-border); }
.row { min-width: 0; padding: 13px 0; }
.step + .step .row { border-top: 1px solid var(--vp-c-divider); }
.number { display: grid; place-items: center; z-index: 1; margin-top: 14px; border-radius: 50%; height: 28px; font-size: 13px; font-weight: 640; color: var(--vp-c-brand-1); background: var(--doc-selected); }
.fail .number { color: var(--doc-danger); background: var(--doc-danger-bg); }
.event, .value { display: flex; align-items: baseline; gap: 5px 10px; flex-wrap: wrap; }
.event b { font-size: 12px; font-weight: 550; color: var(--vp-c-text-2); }
.event code { color: inherit; background: none; padding: 0; font-size: 13px; font-weight: 650; white-space: normal; }
.value { flex-wrap: nowrap; align-items: flex-start; gap: 5px; margin-top: 3px; color: var(--vp-c-text-2); font-size: 13px; }
.fail .value { color: var(--doc-danger); }
.value svg { flex-shrink: 0; margin-top: 3px; }
@container (max-width: 420px) {
  .trace { padding: 4px 10px; }
  .step { gap: 9px; }
  .event { align-items: start; flex-direction: column; gap: 1px; }
}
</style>
