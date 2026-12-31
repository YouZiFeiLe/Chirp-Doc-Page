<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ClipboardCopy, RotateCcw } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const cases = [
  ['首次激活', '各用一个测试账号。核对申请编号和完整设备指纹。在服务器上批准首位管理员，让管理员回原设备激活，再批准其余两人。', 'First activation', 'Use three test accounts. Check request IDs and full device fingerprints. Approve the first admin on the server, then activate on the original device and approve the others.'],
  ['两人先通话', '前两个人进房，未核验时先互说一句话。随后通过另一条可信渠道核对三组数字，等双方确认，检查进度是否变成 1/1。', 'Start with two', 'Talk before verification. Compare all three groups of digits over a separate trusted channel and confirm on both devices. Wait for 1/1.'],
  ['加入第三人', '让从未核验过的第三人进房。先检查接收范围，等报告到齐，依次补完两对核验。进度应从 1/3 经过 2/3 到 3/3。', 'Add a third person', 'Have a third person join on a device neither of you has verified. Check the recipients and let reports arrive. Complete the remaining pairs one at a time, from 1/3 to 2/3 to 3/3.'],
  ['跨两次换钥', '保持三人不变。对照换钥详情，等到两次定时更新都完成。轮流读一段话，记下吞字、停顿或音量变化的时间。', 'Stay for two rotations', 'Keep the same three devices in the room. Watch two scheduled changes complete. Take turns reading aloud and note the time of any gaps or changes in level.'],
  ['关麦和换耳机', '先关麦，请另两人确认听不到你。按设备分别测试锁屏、关窗和换耳机。每次先记下麦克风是开是关。检查麦克风图标，也听听对端实际收到了什么。', 'Mic and headset', 'Mute, then ask both listeners to confirm silence. Note the mic state before each test. Try locking, closing the window and switching headsets where applicable. Compare the icon with what the others hear.'],
  ['草稿和收件人', '写好草稿，等一人离开，再看发送提示。核对范围后再发。让对方回来，确认看不到离房期间的消息。', 'Draft recipients', 'Prepare a draft. Let someone leave, review the recipients and send. When they rejoin, check that messages from their absence are missing.'],
  ['带走一份文件', '发送一份无隐私的样本。接收方下载后另存，离房再打开副本。重新进房，检查上一次的消息和临时附件已清空。', 'Save a file', 'Send a harmless sample. Save a copy after download and open it after leaving. Rejoin and check that the earlier chat and temporary attachments are gone.'],
  ['换机后再登录', '把测试账号配对到新设备，核对授权数字，手动登录。检查原设备的会话结束，好友能分辨新设备仍需单独核验。', 'Switch devices', 'Pair a new device, compare the authorization digits and sign in manually. Check the old session ends and friends can see the new device still needs verification.']
] as const
const checked = ref<boolean[]>(cases.map(() => false))
const done = computed(() => checked.value.filter(Boolean).length)
const exported = ref('')
const caption = computed(() => en.value ? 'Three-person call checklist' : '三人试通话清单')
const active = computed(() => cases.map(row => en.value ? [row[2], row[3]] : [row[0], row[1]]))
function summary() {
  const header = en.value
    ? ['Commit and builds', 'Devices and OS', 'Audio output and network', 'Observed behavior and time']
    : ['提交和构建号', '设备和系统', '声音输出与网络', '现象和时间']
  return [caption.value, '', ...header.map(t => '- ' + t + '  ______'), '',
    ...active.value.map(([title, note], i) => '- [' + (checked.value[i] ? 'x' : ' ') + '] ' + title + ' — ' + note)].join('\n')
}
const showSummary = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(summary())
    exported.value = en.value ? 'Copied' : '已复制'
    showSummary.value = false
  } catch {
    exported.value = en.value ? 'Select the text below to copy.' : '请选中下方文字复制。'
    showSummary.value = true
  }
}
function clear() {
  checked.value = cases.map(() => false)
  exported.value = ''
  showSummary.value = false
}
</script>

<template>
  <section class="test-run" :aria-label="caption">
    <div class="counter">
      <strong>{{ caption }}</strong>
      <span aria-live="polite">{{ done }} / {{ cases.length }}</span>
    </div>
    <progress :aria-label="caption" :max="cases.length" :value="done"></progress>
    <label v-for="([title, note], index) in active" :key="index" :class="{ done: checked[index] }">
      <input v-model="checked[index]" type="checkbox" @change="exported = ''; showSummary = false">
      <span><b>{{ title }}</b>{{ note }}</span>
    </label>
    <div class="controls">
      <button type="button" @click="copy"><ClipboardCopy :size="16" aria-hidden="true"/>{{ en ? 'Copy test notes' : '复制测试记录' }}</button>
      <button type="button" :disabled="!done" @click="clear"><RotateCcw :size="15" aria-hidden="true"/>{{ en ? 'Reset' : '重新勾选' }}</button>
      <span role="status">{{ exported }}</span>
    </div>
    <textarea v-if="showSummary" :aria-label="caption" readonly rows="8" :value="summary()" @focus="($event.target as HTMLTextAreaElement).select()"></textarea>
  </section>
</template>

<style scoped>
.test-run {
  margin: 22px 0; padding: clamp(14px, 3vw, 21px); border-radius: 16px;
  border: 1px solid var(--doc-border); background: var(--vp-c-bg-alt); font-size: 14px;
  line-height: 1.65; color: var(--vp-c-text-2);
}
.counter, .controls { display: flex; gap: 12px; align-items: center; }
.counter { justify-content: space-between; color: var(--vp-c-text-1); font-size: 16px; }
.counter span { white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--vp-c-brand-1); }
progress { width: 100%; height: 6px; margin: 14px 0 5px; accent-color: var(--vp-c-brand-1); border-radius: 4px; display: block; }
progress::-webkit-progress-bar { background: var(--doc-border); border-radius: 3px; }
progress::-webkit-progress-value { background: var(--vp-c-brand-1); border-radius: 3px; }
label { display: flex; align-items: flex-start; gap: 13px; padding: 15px 0; cursor: pointer; }
label + label { border-top: 1px solid var(--doc-border); }
label b { font-weight: 630; color: var(--vp-c-text-1); display: block; margin: 0 0 3px; font-size: 15px; }
label:hover b { color: var(--vp-c-brand-1); }
label.done b { color: var(--doc-success); }
input[type="checkbox"] {
  appearance: auto; -webkit-appearance: checkbox; accent-color: var(--vp-c-brand-1); flex: none;
  width: 19px; height: 19px; margin: 3px 0 0; cursor: pointer;
}
button, input, textarea { font: inherit; }
button:focus-visible, input:focus-visible, textarea:focus-visible { outline: 3px solid var(--vp-c-brand-1); outline-offset: 3px; }
.controls { margin-top: 8px; flex-wrap: wrap; gap: 10px; }
button {
  display: inline-flex; gap: 7px; align-items: center; min-height: 44px; padding: 8px 12px;
  font-weight: 560; border: 1px solid var(--doc-border); background: var(--vp-c-bg); border-radius: 9px;
}
button:first-child { background: var(--doc-selected); color: var(--vp-c-brand-1); }
button:hover:enabled { border-color: currentColor; }
button:disabled { opacity: .6; cursor: default; }
textarea { margin-top: 12px; width: 100%; resize: vertical; background: var(--vp-c-bg); border-radius: 7px; padding: 10px; }
@media print { .controls, progress { display: none; } label { break-inside: avoid; } }
</style>
