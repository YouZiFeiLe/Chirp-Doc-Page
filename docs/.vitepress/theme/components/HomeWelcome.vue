<script setup lang="ts">
import { computed } from 'vue'
import { quickLinks } from '../../shortcuts.mjs'
import { useData, withBase } from 'vitepress'
import { ArrowUpRight, AudioLines, CalendarCheck, Download, KeyRound, QrCode, Server } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const to = (path: string) => withBase((en.value ? '/en' : '') + path)
const icons = [Download, QrCode, CalendarCheck, KeyRound]
const tasks = quickLinks.slice(2).map((item, index) => ({ ...item, icon: icons[index] }))
</script>

<template>
  <div class="welcome">
    <header class="panorama">
      <h1 id="top" tabindex="-1">
        <span id="chirp-v6-知识库" class="old-bookmark" aria-hidden="true"></span>
        <span id="chirp-v6-documentation" class="old-bookmark" aria-hidden="true"></span>
        <span>{{ en ? 'Chirp V6 · Documentation' : 'Chirp V6 · 知识库' }}</span>
        {{ en ? 'A room for friends.' : '和朋友，放心聊。' }}
      </h1>
      <p>{{ en
        ? 'Have an invite? Jump right into your first call—or self-host a private site of your own. Voice, chat, and files stay protected by post-quantum end-to-end encryption, keeping the heavy math out of your way.'
        : '收到朋友的邀请？几步就能打通第一通电话；想自己掌控一切，也可以亲手搭一座私密站点。语音、聊天与文件全程后量子端到端加密，复杂留给底层，轻松留给你们。' }}</p>
      <div class="actions">
        <a :href="to(quickLinks[0].href)"><AudioLines :size="18" aria-hidden="true" />
          {{ quickLinks[0].title[en ? 1 : 0] }}</a>
        <a :href="to(quickLinks[1].href)"><Server :size="17" aria-hidden="true" />
          {{ quickLinks[1].title[en ? 1 : 0] }}</a>
      </div>
    </header>
    <nav :aria-label="en ? 'Common tasks' : '常用操作'">
      <a v-for="task in tasks" :key="task.href" :href="to(task.href)">
        <component :is="task.icon" :size="19" aria-hidden="true" />
        <span>{{ task.title[en ? 1 : 0] }}</span>
        <ArrowUpRight :size="14" class="hint" aria-hidden="true" />
      </a>
    </nav>
  </div>
</template>

<style scoped>
.welcome { container-type: inline-size; }
.panorama {
  --sea: url('/images/tide-day.jpg');
  color: #fff;
  background-color: #103450;
  background-image: linear-gradient(92deg, rgba(4,32,53,.94), rgba(5,45,70,.77) 38%, rgba(8,48,78,.04) 77%), var(--sea);
  background-position: 70% 48%;
  background-size: cover;
  overflow: hidden;
  padding: clamp(28px, 5.2cqw, 54px);
  border-radius: 20px;
}
.dark .panorama { --sea: url('/images/tide-night.jpg'); }
.vp-doc .panorama h1 {
  color: inherit;
  margin: 0;
  font-size: clamp(32px, 5.3cqw, 51px);
  line-height: 1.18;
  text-wrap: balance;
  letter-spacing: -.034em;
  font-weight: 710;
}
.panorama h1 span:not(.old-bookmark) {
  display: block;
  font-size: 15px;
  letter-spacing: .045em;
  line-height: 1.5;
  color: #dfedff;
  margin-bottom: 14px;
  font-weight: 620;
}
.vp-doc .panorama p {
  color: #f4faff;
  max-width: min(25em, 53%);
  font-size: clamp(16px,1.84cqw,18px);
  line-height: 1.72;
  margin: 16px 0 25px;
  text-wrap: pretty;
}
.actions { display: flex; gap: 12px; flex-wrap: wrap; }
.vp-doc .actions a, .vp-doc .welcome nav a {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  font-weight: 620;
  font-size: 15px;
  line-height: 1.38;
  text-decoration: none;
  min-height: 46px;
}
.vp-doc .actions a {
  padding: 10px 18px;
  background: #fff;
  color: #083d68;
  border: 1px solid #fff;
  border-radius: 11px;
}
.vp-doc .actions a + a { color: #fff; background: rgba(9,46,78,.72); border-color: #b6d9f5; }
.vp-doc .actions a:hover { background: #e2f1ff; color: #04335e; }
.actions a:focus-visible { outline: 3px solid #ffda81; outline-offset: 4px; }
.welcome nav {
  margin-top: 10px;
  display: grid;
  gap: 0;
  grid-template-columns: repeat(4,minmax(0,1fr));
  padding-bottom: 1px;
}
.vp-doc .welcome nav a { min-height: 54px; color: var(--vp-c-text-1); border-radius: 10px; padding: 6px; }
.welcome nav svg { color: var(--vp-c-brand-1); flex-shrink: 0; }
.welcome nav .hint { color: var(--vp-c-text-3); }
.vp-doc .welcome nav a:hover { color: var(--vp-c-brand-1); background: var(--doc-hover); }
@container (max-width: 800px) {
  .welcome nav .hint { display: none; }
}
@container (max-width: 640px) {
  .welcome nav { grid-template-columns: 1fr 1fr; gap: 2px; margin-block: 7px; }
  .vp-doc .welcome nav a { min-height: 46px; text-align: left; justify-content: flex-start; padding: 6px 10px; }
  .panorama {
    --horizon: clamp(192px, 48cqw, 275px);
    background-image: linear-gradient(to bottom, rgba(6,36,58,.02) 8px, rgba(6,36,58,.27) calc(var(--horizon) * .43), #0a2a44 var(--horizon)), var(--sea);
    background-position: center, 80% 0;
    background-size: cover, auto var(--horizon);
    background-repeat: no-repeat;
    padding: calc(var(--horizon) * .63) clamp(18px, 5.5cqw, 30px) 24px;
    border-radius: 16px;
  }
  .vp-doc .panorama p { max-width: 29em; margin: 10px 0 19px; font-size: 15px; }
  .panorama h1 span:not(.old-bookmark) { font-size: 14px; margin-bottom: 6px; }
  .actions { gap: 8px; }
  .vp-doc .actions a { font-size: 14px; padding: 9px 12px; gap: 6px; }
}
@container (max-width: 385px) {
  .vp-doc .panorama h1 { font-size: clamp(1.66rem, 9.55cqw, 2rem); }
  .vp-doc .welcome nav a { font-size: 14px; padding-inline: 5px; gap: 7px; }
  .vp-doc .actions a { padding: 8px; flex: 1 1 auto; }
  .actions svg { display: none; }
}
</style>
