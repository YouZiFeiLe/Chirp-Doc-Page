<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { Menu, X } from '@lucide/vue'
import { cycleMenu } from '../menuFocus'

const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{ click: [] }>()
const close = inject<() => void>('close-screen')
const toggle = ref<HTMLButtonElement>()
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const label = computed(() => props.active
  ? (en.value ? 'Close menu' : '关闭菜单')
  : (en.value ? 'Open menu' : '打开菜单'))

function handleKey(e: KeyboardEvent) {
  if (!props.active || e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') {
    e.preventDefault()
    close?.()
    toggle.value?.focus({ preventScroll: true })
    return
  }
  if (e.key !== 'Tab') return
  const nav = toggle.value?.closest('.VPNav')
  if (nav) cycleMenu(nav, e)
}
function follow(e: MouseEvent) {
  if (props.active && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey &&
    e.target instanceof Element && e.target.closest('.VPNav a')) close?.()
}
function resize() {
  if (props.active && window.innerWidth >= 768) close?.()
}
watch(() => props.active, async active => {
  if (!active) return
  await nextTick()
  toggle.value?.focus({ preventScroll: true })
})
onMounted(() => {
  window.addEventListener('keydown', handleKey)
  window.addEventListener('resize', resize)
  document.addEventListener('click', follow, true)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKey)
  window.removeEventListener('resize', resize)
  document.removeEventListener('click', follow, true)
})
</script>

<template>
  <button ref="toggle" type="button" class="VPNavBarHamburger"
    :aria-label="label" :aria-expanded="active" :aria-controls="active ? 'VPNavScreen' : undefined"
    @click="emit('click')">
    <X v-if="active" :size="21" aria-hidden="true" />
    <Menu v-else :size="20" aria-hidden="true" />
  </button>
</template>

<style scoped>
.VPNavBarHamburger {
  display: flex;
  align-items: center;
  justify-content: center;
  height: var(--vp-nav-height);
  width: 46px;
}
.VPNavBarHamburger:focus-visible { outline-offset: -5px; }
@media (min-width: 768px) {
  .VPNavBarHamburger { display: none; }
}
</style>
