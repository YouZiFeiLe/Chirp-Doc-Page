<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { Languages, ArrowRight } from '@lucide/vue'

const { page, lang, hash } = useData()
const english = computed(() => lang.value.startsWith('en'))
const href = computed(() => {
  const path = page.value.isNotFound ? '' : page.value.relativePath
    .replace(/^en\//, '').replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
  return withBase((english.value ? '/' : '/en/') + path + (page.value.isNotFound ? '' : hash.value))
})
</script>

<template>
  <div class="VPNavScreenTranslations">
    <a :href="href" :hreflang="english ? 'zh-Hans' : 'en'" :lang="english ? 'zh-Hans' : 'en'">
      <Languages :size="17" aria-hidden="true" />
      {{ english ? '简体中文' : 'English' }}
      <ArrowRight :size="16" aria-hidden="true" />
    </a>
  </div>
</template>

<style scoped>
a { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 1rem; font-weight: 540; }
a svg:last-child { margin-left: auto; }
a:hover { color: var(--vp-c-brand-1); }
</style>
