<script setup lang="ts">
import { computed } from 'vue'
import { quickLinks } from '../../shortcuts.mjs'
import { useData, withBase } from 'vitepress'
import { AudioLines, Server } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const to = (path: string) => withBase((en.value ? '/en' : '') + path)
</script>

<template>
  <div class="welcome">
    <header class="panorama">
      <h1 id="top" tabindex="-1">
        <span id="chirp-v6-知识库" class="old-bookmark" aria-hidden="true"></span>
        <span id="chirp-v6-documentation" class="old-bookmark" aria-hidden="true"></span>
        <span>{{ en ? 'Chirp V6 · Documentation' : 'Chirp V6 · 知识库' }}</span>
        {{ en ? 'Put a lock on your voice.' : '为你的声音加上一把锁。' }}
      </h1>
      <p v-if="en" class="hero-lines">
        <span class="hero-line">Joining an existing server? You’re just a few steps away.</span>
        <span class="hero-line">Want full control? Deploying your own server is just as easy.</span>
        <span class="hero-line">End-to-end post-quantum encryption for voice, chat, and files—complexity stays in Chirp, ease stays with you.</span>
      </p>
      <p v-else class="hero-lines">
        <span class="hero-line">想加入一个现成的服务器？几步就可以搞定。</span>
        <span class="hero-line">想自己掌控一切？也可以轻松部署一台服务器。</span>
        <span class="hero-line">语音、聊天与文件全程后量子端到端加密，复杂留给 Chirp，轻松留给你们。</span>
      </p>
      <div class="actions">
        <a :href="to(quickLinks[0].href)"><AudioLines :size="18" aria-hidden="true" />
          {{ en ? 'User guide' : '用户使用说明' }}</a>
        <a :href="to(quickLinks[1].href)"><Server :size="17" aria-hidden="true" />
          {{ en ? 'Deploy your own server' : '部署自己的服务器' }}</a>
      </div>
    </header>
  </div>
</template>

<style scoped>
.welcome { container-type: inline-size; margin-bottom: 18px; }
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
  max-width: min(35em, 64%);
  font-size: clamp(14.5px, 1.62cqw, 16.5px);
  line-height: 1.75;
  margin: 16px 0 25px;
  text-wrap: pretty;
}
.hero-line {
  display: block;
}
.actions { display: flex; gap: 12px; flex-wrap: wrap; }
.vp-doc .actions a {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  font-weight: 620;
  font-size: 15px;
  line-height: 1.38;
  text-decoration: none;
  min-height: 46px;
  padding: 10px 18px;
  background: #fff;
  color: #083d68;
  border: 1px solid #fff;
  border-radius: 11px;
}
.vp-doc .actions a + a { color: #fff; background: rgba(9,46,78,.72); border-color: #b6d9f5; }
.vp-doc .actions a:hover { background: #e2f1ff; color: #04335e; }
.actions a:focus-visible { outline: 3px solid #ffda81; outline-offset: 4px; }
@container (max-width: 640px) {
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
  .vp-doc .actions a { padding: 8px; flex: 1 1 auto; }
  .actions svg { display: none; }
}
</style>
