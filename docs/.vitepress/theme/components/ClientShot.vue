<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { Expand, ExternalLink, Minus, Plus, X } from '@lucide/vue'

const props = defineProps<{
  screen: string
  alt: string
  caption?: string
  modalCaption?: string
  eager?: boolean
}>()
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const phone = computed(() => props.screen.startsWith('ios-'))
const menu = computed(() => props.screen === 'mac-menu')
const wide = computed(() => ['ios-compare', 'ios-compare-dark', 'ios-delete'].includes(props.screen))
const width = computed(() => wide.value ? 1320 : phone.value ? 1206 : menu.value ? 616 : 2260)
const height = computed(() => wide.value ? 2868 : phone.value ? 2622 : menu.value ? 480 : 1500)
const base = computed(() => withBase('/screens/' + (en.value ? 'en/' : 'zh/') + props.screen))
const source = computed(() => base.value + '.webp')
const thumb = computed(() => menu.value ? source.value : base.value + '-small.webp')
const popup = ref<HTMLDialogElement>()
const scroller = ref<HTMLDivElement>()
const trigger = ref<HTMLAnchorElement>()
const enlarged = ref(false)
const open = ref(false)

function show(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !popup.value?.showModal) return
  event.preventDefault()
  enlarged.value = false
  open.value = true
  popup.value.showModal()
  if (scroller.value) scroller.value.scrollTo(0, 0)
}

function close() {
  // close is queued. The browser may have restored focus already, and the
  // reader may even have opened the next screenshot before this callback.
  if (popup.value?.open) return
  open.value = false
  const active = document.activeElement
  if (!active || active === document.body || popup.value?.contains(active)) {
    trigger.value?.focus({ preventScroll: true })
  }
}

async function zoom() {
  const box = scroller.value
  if (!box) return
  const ratioX = (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth
  const ratioY = (box.scrollTop + box.clientHeight / 2) / box.scrollHeight
  enlarged.value = !enlarged.value
  await nextTick()
  box.scrollTo(ratioX * box.scrollWidth - box.clientWidth / 2, ratioY * box.scrollHeight - box.clientHeight / 2)
}
</script>

<template>
  <figure class="client-shot" :class="{ phone, menu }">
    <a ref="trigger" class="shot-trigger" :href="source" target="_blank" rel="noopener" aria-haspopup="dialog"
      :aria-label="(en ? 'Enlarge screenshot. ' : '放大截图。') + alt" @click="show">
      <img :src="thumb" :alt="alt" :width="width" :height="height"
        :loading="eager ? 'eager' : 'lazy'" decoding="async" />
      <span class="shot-hint" aria-hidden="true"><Expand :size="16" /></span>
    </a>
    <figcaption v-if="caption">{{ caption }}</figcaption>
    <dialog ref="popup" class="shot-modal" :aria-label="alt" @close="close" @click.self="popup?.close()">
      <div class="shot-bar">
        <span>{{ phone ? 'iPhone' : 'macOS' }}</span>
        <button type="button" :aria-label="enlarged ? (en ? 'Fit to window' : '适合窗口') : (en ? 'Actual size' : '原始大小')"
          :title="enlarged ? (en ? 'Fit to window' : '适合窗口') : (en ? 'Actual size' : '原始大小')" @click="zoom">
          <Minus v-if="enlarged" :size="20" /><Plus v-else :size="20" />
        </button>
        <a :href="source" target="_blank" rel="noopener" :aria-label="en ? 'Open original in a new tab' : '在新标签页打开原图'"
          :title="en ? 'Open original in a new tab' : '在新标签页打开原图'"><ExternalLink :size="19" /></a>
        <button type="button" autofocus :aria-label="en ? 'Close image' : '关闭图片'" @click="popup?.close()"><X :size="21" /></button>
      </div>
      <div ref="scroller" class="shot-scroller" :class="{ enlarged }" tabindex="0" :aria-label="alt" @click.self="popup?.close()">
        <img v-if="open" :src="source" :alt="alt" :width="width" :height="height" @click="zoom" />
      </div>
      <div class="shot-caption">{{ modalCaption || caption || alt }}</div>
    </dialog>
  </figure>
</template>

<style scoped>
.vp-doc .client-shot { width: 100%; margin: 24px auto; text-align: center; }
.vp-doc .client-shot.phone { max-width: 304px; }
.vp-doc .client-shot.menu { max-width: 308px; }
.vp-doc .shot-trigger {
  display: block; position: relative; box-shadow: 0 5px 22px #08255014, 0 0 0 1px var(--doc-border);
  border-radius: 12px; overflow: hidden; cursor: zoom-in; text-decoration: none;
}
.phone .shot-trigger { border-radius: 24px; }
.shot-trigger img { width: 100%; height: auto; display: block; }
.shot-hint {
  position: absolute; top: 9px; right: 9px; width: 32px; height: 32px; display: flex; justify-content: center; align-items: center;
  border-radius: 50%; background: #12243bdb; color: white; opacity: 0; transition: opacity .16s;
}
.shot-trigger:hover .shot-hint, .shot-trigger:focus-visible .shot-hint { opacity: 1; }
.vp-doc .client-shot figcaption { font-size: 14px; line-height: 1.65; color: var(--vp-c-text-2); margin-top: 12px; }
.shot-modal { background: #0b1525f5; border: 0; padding: 0; margin: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; color: #fff; }
.shot-modal[open] { display: grid; grid-template-rows: auto minmax(0,1fr) auto; }
.shot-modal::backdrop { background: #0b1525e6; }
.shot-bar { display: flex; align-items: center; padding: max(8px, env(safe-area-inset-top)) 16px 8px; gap: 8px; }
.shot-bar span { flex: 1; text-align: left; font-weight: 600; }
.vp-doc .shot-bar button, .vp-doc .shot-bar a {
  display: grid; place-items: center; width: 44px; height: 44px; color: white;
  border-radius: 50%; background: #ffffff1a; cursor: pointer; text-decoration: none;
}
.shot-bar :focus-visible, .shot-scroller:focus-visible { outline: 2px solid #90cdfd; outline-offset: -3px; }
.shot-scroller { display: flex; overflow: auto; overscroll-behavior: contain; align-items: start; }
.shot-scroller img { display: block; flex-shrink: 0; max-width: 100%; max-height: 100%; width: auto; height: auto; margin: auto; object-fit: contain; cursor: zoom-in; }
.shot-scroller.enlarged img { max-height: none; max-width: none; cursor: zoom-out; }
.shot-caption { font-size: 14px; line-height: 1.6; padding: 12px 18px max(14px, env(safe-area-inset-bottom)); max-height: 22dvh; overflow: auto; }
:global(html:has(.shot-modal[open])) { overflow: hidden; }
@media (prefers-reduced-motion: reduce) { .shot-hint { transition: none; } }
</style>
