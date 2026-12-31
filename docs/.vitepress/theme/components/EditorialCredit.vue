<script setup lang="ts">
import { useData, withBase } from 'vitepress'

const { lang } = useData()
</script>

<template>
  <div class="byline">
    <span class="flourish" aria-hidden="true"></span>
    <div class="credits">
      <div class="signature">
        <span class="blossom" aria-hidden="true">
          <img v-for="tone in ['black', 'white']" :key="tone" :class="tone" width="54" height="54" alt=""
               :src="withBase(`/images/openai-blossom-${tone}.svg`)" />
        </span>
        <p v-if="lang.startsWith('en')" class="english"><strong>ChatGPT 6.3 <em>Astra</em></strong> <span>compiled this knowledge base from the original developer docs.</span></p>
        <p v-else>本知识库由 <strong>ChatGPT 6.3 <em>Astra</em></strong> <span>使用原始开发文档整理和编纂</span></p>
      </div>
      <div class="signature gemini">
        <span class="spark" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="26" height="26" fill="none" focusable="false">
            <defs>
              <linearGradient id="gemini-spark-grad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="var(--gemini-stop-1)" />
                <stop offset="52%" stop-color="var(--gemini-stop-2)" />
                <stop offset="100%" stop-color="var(--gemini-stop-3)" />
              </linearGradient>
            </defs>
            <path d="M24 4c1.9 10.6 9.4 18.1 20 20-10.6 1.9-18.1 9.4-20 20-1.9-10.6-9.4-18.1-20-20 10.6-1.9 18.1-9.4 20-20Z" fill="url(#gemini-spark-grad)" />
          </svg>
        </span>
        <p v-if="lang.startsWith('en')" class="english"><span>Copywriting polished by</span> <strong>Gemini <em>Neon</em></strong>.</p>
        <p v-else>知识库文案由 <strong>Gemini <em>Neon</em></strong> <span>润色</span></p>
      </div>
    </div>
    <span class="flourish" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.byline {
  --ink: #086863, #0c55a4 48%, #684298;
  --gemini-stop-1: #1a73e8;
  --gemini-stop-2: #6852d6;
  --gemini-stop-3: #0d9488;
  --gemini-ink: var(--gemini-stop-1), var(--gemini-stop-2) 52%, var(--gemini-stop-3);
  container-type: inline-size;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 26px 0 18px;
}
.dark .byline {
  --ink: #6ce1d0, #8ac8ff 48%, #d4adff;
  --gemini-stop-1: #7db8ff;
  --gemini-stop-2: #c4a5ff;
  --gemini-stop-3: #6ce1d0;
}
.credits {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.signature {
  display: flex;
  align-items: center;
  color: var(--vp-c-text-1);
}
.signature.gemini {
  gap: 8px;
}
.blossom, .spark { flex: none; display: inline-flex; align-items: center; justify-content: center; }
.blossom img { display: block; border-radius: 0; }
.blossom .white, .dark .blossom .black { display: none; }
.dark .blossom .white { display: block; }
.spark svg { display: block; }
.signature p {
  margin: 0;
  font-size: .96rem;
  line-height: 1.55;
  text-wrap: balance;
}
.signature strong {
  font-size: 1.1rem;
  letter-spacing: -.02em;
  white-space: nowrap;
  font-weight: 685;
  color: var(--vp-c-brand-1);
}
.signature em {
  font: italic 600 1.28em/1 Georgia, 'Times New Roman', serif;
  letter-spacing: -.035em;
  padding-inline: .04em .09em;
}
@supports (background-clip: text) {
  .signature strong {
    background-image: linear-gradient(110deg, var(--ink));
    background-clip: text;
    color: transparent;
  }
  .signature.gemini strong {
    background-image: linear-gradient(110deg, var(--gemini-ink));
  }
}
.flourish {
  display: flex;
  align-items: center;
  flex: 1 1 0;
  max-width: 125px;
  color: var(--vp-c-brand-1);
}
.flourish:last-child { margin-left: 14px; transform: scaleX(-1); }
.flourish::before {
  content: '';
  height: 1px;
  flex-grow: 1;
  background: linear-gradient(to right, transparent, currentColor);
  opacity: .52;
}
.flourish::after {
  content: '';
  margin-left: 5px;
  width: 11px;
  height: 11px;
  background: var(--doc-amber);
  clip-path: polygon(50% 0, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0 50%, 36% 36%);
}
@media (prefers-reduced-motion: no-preference) {
  .flourish::after { animation: glint 2.4s ease-in-out both; }
  .flourish:last-child::after { animation-delay: .36s; }
}
@keyframes glint {
  0%,100% { transform: scale(1); }
  36% { transform: scale(.7); opacity: .55; }
  58% { transform: scale(1.23); opacity: 1; }
}
@container (max-width: 840px) {
  .flourish { display: none; }
  .signature:not(.gemini) .english strong { display: block; }
}
@container (max-width: 555px) {
  .signature p { font-size: .9rem; text-wrap: pretty; }
  .signature:not(.gemini) p span { display: block; }
  .signature strong { font-size: 1.02rem; }
  .signature .english { text-wrap: pretty; }
  .blossom img { width: 48px; }
  .spark svg { width: 22px; height: 22px; }
}
@container (max-width: 310px) {
  .blossom img { width: 42px; }
  .spark svg { width: 20px; height: 20px; }
  .signature p { font-size: .875rem; }
  .signature strong { font-size: .95rem; }
}
@media (forced-colors: active), print {
  .signature strong { color: inherit; background: none; }
  .flourish { display: none; }
}
@media print {
  .dark .blossom .black { display: block; }
  .dark .blossom .white { display: none; }
}
</style>
