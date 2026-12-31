<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const block = 1024 ** 2
const max = 100 * block
const examples = [0, block / 4, block - 64, block, max]
const raw = ref(String(block))
const size = computed(() => /^\d+$/.test(raw.value) && Number(raw.value) <= max ? Number(raw.value) : -1)
const selected = computed(() => examples.indexOf(size.value))
const records = computed(() => Math.max(1, Math.ceil(size.value / (block / 4))))
const bytes = computed(() => size.value + records.value * 16)
const chunks = computed(() => Math.ceil(bytes.value / block))
const last = computed(() => bytes.value - (chunks.value - 1) * block)
const readable = (n: number) => n.toLocaleString('en-US') + ' B'
const facts = computed(() => [
  [en.value ? 'Records' : '加密记录数', records.value],
  [en.value ? 'Tags add' : '标签占用', readable(records.value * 16)],
  [en.value ? 'Ciphertext' : '密文字节数', readable(bytes.value)],
  [en.value ? 'Network chunks' : '网络块数', chunks.value],
])
const note = computed(() => {
  if (size.value < 0) return en.value ? 'Enter a whole number from 0 to 104,857,600.' : '请填写 0 到 104,857,600 之间的整数。'
  if (!size.value) return en.value ? 'Even an empty file produces a single encrypted record, with its 16-byte authentication tag making up the entire payload.' : '即使是空文件也需生成一条加密记录，传输的 16 字节全部用于携带认证标签。'
  if (last.value === block) return en.value ? 'The ciphertext and tags align cleanly to the chunk boundary; adding even one byte to the file pushes the transfer into another network chunk.' : '加上认证标签后恰好填满块边界；原文件哪怕再多 1 字节，都会新增一个网络块。'
  return en.value
    ? 'The final network chunk carries ' + readable(last.value) + '. This total covers file ciphertext only—HTTP headers, the encrypted chat message, and any retries are separate.'
    : '最后一个网络块包含 ' + readable(last.value) + '。以上仅统计文件密文本身，不含 HTTP 头部、加密聊天消息及重传开销。'
})
</script>
<template>
  <DiagramPanel :model-value="selected" :title="en ? 'How many chunks cross the network?' : '这份文件要传几个网络块？'"
    :choices="['0 B','256 KiB','1 MiB − 64 B','1 MiB','100 MiB']"
    @update:model-value="raw = String(examples[$event])">
    <label>
      <span>{{ en ? 'Original file in bytes' : '原文件字节数' }}</span>
      <input v-model.trim="raw" type="text" inputmode="numeric" :aria-invalid="size < 0" aria-describedby="chunk-note" />
    </label>
    <div aria-live="polite" aria-atomic="true">
      <dl v-if="size >= 0">
        <div v-for="[name, value] in facts" :key="name">
          <dt>{{ name }}</dt><dd>{{ value }}</dd>
        </div>
      </dl>
    </div>
    <template #note><span id="chunk-note">{{ note }}</span></template>
  </DiagramPanel>
</template>
<style scoped>
label { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 7px 16px; font-weight: 550; }
input { font: inherit; width: 11em; max-width: 100%; padding: 8px 12px; border: 1px solid var(--doc-border); background: var(--vp-c-bg); border-radius: 8px; min-height: 44px; font-size: 16px; font-variant-numeric: tabular-nums; }
input:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
input[aria-invalid="true"] { border-color: var(--vp-c-danger-1); }
dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; border: 1px solid var(--doc-border); border-radius: 12px; overflow: hidden; background: var(--doc-border); margin: 16px 0 0; }
dl > div { background: var(--vp-c-bg); padding: 12px 16px; }
dt { font-size: 13px; color: var(--vp-c-text-2); }
dd { margin: 3px 0 0; font-size: 18px; font-variant-numeric: tabular-nums; font-weight: 620; }
dl > div:last-child { background: var(--doc-selected); color: var(--vp-c-brand-1); }
@container (max-width: 365px) {
  dl { grid-template-columns: 1fr; }
  dl > div { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; padding: 9px 12px; gap: 1px 8px; }
  dd { margin: 0; font-size: 16px; }
  input { width: 100%; }
}
</style>
