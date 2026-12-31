<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowRight, Home } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const link = (path: string) => withBase((en.value ? '/en' : '') + path)
const tasks = [
  { title: ['第一次通话', 'First call'], path: '/guide/first-call' },
  { title: ['搭建站点', 'Host a site'], path: '/hosting/' },
  { title: ['更新日志', 'Changelog'], path: '/changelog/' },
  { title: ['查询错误码', 'Error lookup'], path: '/reference/error-codes' },
]
</script>

<template>
  <main class="missing" tabindex="-1">
    <div aria-hidden="true" class="gull"></div>
    <div class="where">404</div>
    <h1>{{ en ? 'We couldn’t find that page' : '找不到这篇文档' }}</h1>
    <p>{{ en ? 'The link may have changed. Try searching for a topic at the top of the page, or start here.' : '链接可能已经变了。试试在页面顶部搜一个关键词，或从下面的入口继续。' }}</p>
    <a class="home" :href="link('/')"><Home :size="18" aria-hidden="true" />{{ en ? 'Documentation home' : '回到知识库首页' }}</a>
    <nav :aria-label="en ? 'Useful pages' : '常用页面'">
      <a v-for="item in tasks" :key="item.path" :href="link(item.path)">
        {{ item.title[en ? 1 : 0] }}<ArrowRight :size="16" aria-hidden="true" />
      </a>
    </nav>
  </main>
</template>

<style scoped>
.missing { width: min(100%,600px); margin: 0 auto; padding: clamp(24px,5vh,62px) 22px 55px; text-align: center; }
.gull {
  width: clamp(114px, 21vh, 186px);
  aspect-ratio: 1;
  margin: 0 auto clamp(10px,2.1vh,22px);
  background: url('/images/gulls.png') left top / 200% auto no-repeat;
}
.where { font-size: 17px; font-weight: 680; color: var(--vp-c-brand-1); letter-spacing: .12em; }
h1 { font-size: clamp(26px,4vw,37px); font-weight: 690; line-height: 1.24; margin: 9px auto 16px; text-wrap: balance; }
p { max-width: 420px; margin-inline: auto; line-height: 1.7; text-wrap: balance; color: var(--vp-c-text-2); }
a { display: inline-flex; gap: 10px; align-items: center; justify-content: center; color: var(--vp-c-brand-1); font-size: 15px; font-weight: 550; line-height: 1.5; min-height: 46px; border-radius: 10px; }
.home { color: var(--vp-c-bg); background: var(--vp-c-brand-1); padding: 10px 21px; margin: 24px 0; }
.home:hover { background: var(--vp-c-brand-2); }
nav { border-top: 1px solid var(--doc-border); padding-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
nav a { padding: 4px 8px; }
nav a:hover { background: var(--doc-hover); }
nav a svg { flex-shrink: 0; }
@media (max-width: 374px) { nav a { font-size: 14px; gap: 5px; padding-inline: 0; } }
</style>
