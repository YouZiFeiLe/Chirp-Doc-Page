<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowRight, BookHeart, ChevronDown, CloudCog, CodeXml, History, Laptop, MessageCircle, Network, Server } from '@lucide/vue'
import { zhSidebar, enSidebar } from '../../navigation'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const groups = computed(() => {
  const items = (en.value ? enSidebar : zhSidebar).slice(1)
  return [
    ...items.filter(item => item.items),
    { text: en.value ? 'About Chirp' : '关于 Chirp', items: items.filter(item => !item.items) },
  ]
})
const icons = [MessageCircle, Server, CloudCog, Laptop, Network, CodeXml, History, BookHeart]
</script>

<template>
  <nav class="directory" :aria-label="en ? 'All documentation' : '全部文档'">
    <details v-for="(group,i) in groups" :key="group.text">
      <summary>
        <component :is="icons[i]" :size="21" aria-hidden="true" />
        <span>{{ group.text }}</span>
        <ChevronDown :size="17" class="caret" aria-hidden="true" />
      </summary>
      <a v-for="item in group.items" :key="item.link" :href="withBase(item.link!)">
        {{ item.text }}
        <ArrowRight :size="15" aria-hidden="true" />
      </a>
    </details>
  </nav>
</template>

<style scoped>
.directory {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(100%,330px),1fr));
  gap: 0 clamp(24px,4vw,56px);
  align-items: start;
  margin: 16px 0 38px;
}
.directory details { border-top: 1px solid var(--doc-border); }
.directory summary, .vp-doc .directory a {
  display: flex;
  gap: 14px;
  align-items: center;
  line-height: 1.5;
  min-height: 60px;
  padding: 9px 4px;
}
.directory summary {
  list-style: none;
  color: var(--vp-c-text-1);
  font-weight: 610;
  cursor: pointer;
}
.directory summary::-webkit-details-marker { display: none; }
.directory summary:hover, .directory summary svg { color: var(--vp-c-brand-1); }
.directory .caret { color: var(--vp-c-text-2); margin-left: auto; }
.directory svg { flex-shrink: 0; }
.directory details[open] .caret { transform: rotate(180deg); }
.directory details[open] { padding-bottom: 14px; }
.vp-doc .directory a {
  min-height: 44px;
  margin-left: 26px;
  padding-inline: 12px;
  font-size: 15px;
  color: var(--vp-c-text-2);
  font-weight: 500;
  justify-content: space-between;
  text-decoration: none;
  border-radius: 9px;
}
.vp-doc .directory a:hover { background: var(--doc-hover); color: var(--vp-c-brand-1); }
</style>
