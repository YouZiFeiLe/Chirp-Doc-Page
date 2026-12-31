<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowUpRight, Check, ChevronDown, Copy, ShieldCheck } from '@lucide/vue'
import { promptFor } from '../../assistant'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const prompt = computed(() => promptFor(en.value))
const expanded = ref(false)
const block = ref<HTMLElement>()
const state = ref<'idle' | 'copied' | 'manual'>('idle')
const label = computed(() => {
  if (state.value === 'copied') return en.value ? 'Copied' : '已复制'
  if (state.value === 'manual') return en.value ? 'Try again' : '重新复制'
  return en.value ? 'Copy prompt' : '复制提示词'
})
let timer: ReturnType<typeof setTimeout>

function reset() {
  clearTimeout(timer)
  state.value = 'idle'
}
async function reveal() {
  await nextTick()
  if (!block.value || !expanded.value) return
  if (block.value.getBoundingClientRect().top > window.innerHeight - 150) {
    block.value.closest('.ask')?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}
function toggle() {
  expanded.value = !expanded.value
  if (state.value === 'manual') reset()
  if (expanded.value) reveal()
}
async function copy() {
  reset()
  const value = prompt.value
  try {
    await navigator.clipboard.writeText(value)
    if (value !== prompt.value) return
    state.value = 'copied'
    timer = setTimeout(reset, 3500)
  } catch {
    if (value !== prompt.value) return
    expanded.value = true
    state.value = 'manual'
    await reveal()
    if (!block.value) return
    const range = document.createRange()
    range.selectNodeContents(block.value)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }
}
watch(lang, reset)
onBeforeUnmount(reset)
</script>

<template>
  <section class="ask" aria-labelledby="ask-ai">
    <div class="paper">
      <div class="intro">
        <svg class="mark" viewBox="0 0 64 64" aria-hidden="true" fill="none">
          <path d="M5 32C5 14 21 3 40 7c13 3 21 15 19 30-2 13-16 22-31 21S5 48 5 32Z" fill="var(--doc-selected)" />
          <g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 21q11-4 21 3 10-7 21-3v24q-11-4-21 3-10-7-21-3Z" fill="var(--vp-c-bg)" />
            <path d="M32 24v24M16 28q5-1 11 2M16 34q5-1 11 2M37 30l4-1" />
            <path d="m48 9 2.6 6.6L57 18l-6.4 2.5L48 27l-2.6-6.5L39 18l6.4-2.4Z" fill="var(--doc-amber)" />
          </g>
          <path d="M10 41q10-5 22 0t22-1v5q-12-3-22 4-10-6-22-3Z" fill="currentColor" opacity=".22" />
        </svg>
        <div class="words">
          <h2 id="ask-ai" tabindex="-1">{{ en ? 'Ask your AI about Chirp' : '让 AI 帮我查' }}</h2>
          <p>{{ en
            ? 'Copy this prompt into any web-enabled AI assistant, add your question below it, and let it pull directly from these docs and the Chirp source repo.'
            : '复制这段提示词发给支持联网的 AI（ChatGPT、Gemini、Claude 等），再附上你的问题，它会直接检索本知识库与源码仓库为你作答。' }}</p>
        </div>
      </div>
      <div class="controls">
        <button type="button" class="preview" aria-controls="chirp-prompt" :aria-expanded="expanded" @click="toggle">
          {{ en ? (expanded ? 'Hide prompt' : 'Preview') : (expanded ? '收起全文' : '查看全文') }}
          <ChevronDown :size="16" aria-hidden="true" />
        </button>
        <button type="button" class="primary" aria-describedby="ask-privacy" :class="{ done: state === 'copied' }" @click="copy">
          <Check v-if="state === 'copied'" :size="17" aria-hidden="true" />
          <Copy v-else :size="17" aria-hidden="true" />
          <span role="status" aria-atomic="true">{{ label }}</span>
        </button>
      </div>
    </div>
    <p id="ask-privacy">
      <ShieldCheck :size="16" aria-hidden="true" />
      {{ en ? 'Leave out passwords, private keys, invite links, recovery files and raw logs.'
        : '请勿发送密码、私钥、邀请链接、恢复文件或原始日志。' }}
    </p>
    <div id="chirp-prompt" v-show="expanded">
      <p v-if="state === 'manual'" class="notice" role="alert">{{ en
        ? 'Couldn’t copy automatically. Copy the selected text below and paste it into your AI.'
        : '浏览器未能自动复制。请手动复制下方选中的文字，再粘贴给你的 AI。' }}</p>
      <pre ref="block" tabindex="0" :aria-label="en ? 'Prompt for your AI' : '给 AI 的提示词'">{{ prompt }}</pre>
      <div class="aside">
        <span>{{ en ? 'Copying only puts the text on your clipboard.' : '复制只会把文字放进剪贴板。' }}</span>
        <a :href="withBase(en ? '/en/llms.txt' : '/llms.txt')" target="_blank" rel="noopener">
          {{ en ? 'Plain-text index' : '纯文本目录' }}<ArrowUpRight :size="15" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ask {
  scroll-margin-top: 112px;
  container-type: inline-size;
  margin: 0 0 16px;
  background: linear-gradient(115deg,var(--doc-callout),var(--vp-c-bg-alt) 88%);
  border: 1px solid var(--doc-border);
  border-radius: 16px;
}
.paper, .intro, .controls, .controls button, .aside, .aside a {
  display: flex;
  align-items: center;
}
.paper, .aside { justify-content: space-between; gap: 16px; }
.paper { padding: 17px 20px 11px; }
.ask #ask-privacy {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin: 0 20px;
  padding: 11px 0 14px;
  border-top: 1px solid var(--doc-border);
  color: var(--vp-c-text-2);
  font-size: .875rem;
  line-height: 1.6;
  text-wrap: pretty;
}
#ask-privacy svg { flex-shrink: 0; margin-top: 3px; color: var(--vp-c-brand-1); }
.intro { gap: 15px; }
.mark { width: 58px; flex-shrink: 0; color: var(--vp-c-brand-1); }
.ask .words h2 {
  padding: 0;
  border: 0;
  margin: 0;
  font-size: 1.18rem;
  font-weight: 675;
  line-height: 1.4;
  letter-spacing: -.02em;
}
.ask .words p, .ask .notice {
  margin: 4px 0 0;
  font-size: .94rem;
  line-height: 1.6;
  text-wrap: pretty;
  color: var(--vp-c-text-2);
}
.controls { gap: 10px; flex-shrink: 0; }
.controls button {
  min-height: 44px;
  padding: 9px 14px;
  justify-content: center;
  gap: 7px;
  font-size: .92rem;
  font-weight: 590;
  line-height: 1.35;
  border-radius: 11px;
}
.controls .primary {
  min-width: 8.8em;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-bg);
}
.controls .primary:hover { background: var(--vp-c-brand-2); }
.controls .done, .controls .done:hover { background: var(--doc-success); }
.controls .preview { color: var(--vp-c-brand-1); }
.preview:hover { background: var(--doc-hover); }
.preview[aria-expanded="true"] svg { transform: rotate(180deg); }
#chirp-prompt { padding: 0 20px 10px; }
.ask .notice { color: var(--doc-warning); margin: 0 0 10px; }
.ask pre {
  margin: 0;
  padding: 18px 20px;
  border: 1px solid var(--doc-border);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: .94rem/1.74 var(--vp-font-family-base);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  text-wrap: pretty;
  border-radius: 11px;
  cursor: text;
  user-select: text;
}
.aside { font-size: .88rem; color: var(--vp-c-text-2); line-height: 1.55; margin-top: 6px; }
.aside a { min-height: 44px; gap: 3px; flex-shrink: 0; }
@media (scripting: none) {
  .controls { display: none; }
  #chirp-prompt { display: block !important; }
}
@container (max-width: 720px) {
  .paper { flex-wrap: wrap; gap: 12px; padding: 16px 16px 10px; }
  .ask #ask-privacy { margin-inline: 16px; }
  .intro { gap: 10px; }
  .mark { width: 46px; }
  .controls { margin-left: auto; }
  #chirp-prompt { padding: 0 15px 10px; }
}
@container (max-width: 310px) {
  .paper { gap: 8px; padding: 13px; }
  .ask .intro { gap: 6px; }
  .intro .mark { width: 35px; }
}
@container (max-width: 470px) {
  .intro { align-items: flex-start; }
  .mark { width: 40px; }
  .ask .words h2 { font-size: 1.09rem; }
  .ask .words p { font-size: .9rem; }
  .controls { width: 100%; gap: 6px; }
  .controls button { padding-inline: 7px; flex: 1 1 auto; }
  .controls .primary { min-width: 0; }
  .aside { flex-wrap: wrap; gap: 0; margin-top: 12px; }
  .ask pre { padding: 14px clamp(8px, 3cqw, 14px); }
}
</style>
