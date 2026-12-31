<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <div class="byline" :aria-label="en ? 'Editorial credits' : '文档编纂与润色署名'">
    <span class="hairline" aria-hidden="true"></span>
    <div class="credits">
      <div class="credit-item">
        <span class="mark blossom" aria-hidden="true">
          <img v-for="tone in ['black', 'white']" :key="tone" :class="tone" width="38" height="38" alt=""
               :src="withBase(`/images/openai-blossom-${tone}.svg`)" />
        </span>
        <p>
          <span class="role">{{ en ? 'Compiled from developer docs' : '原始文档整理与编纂' }}</span>
          <span class="dot" aria-hidden="true">·</span>
          <strong>ChatGPT 6.3 Astra</strong>
        </p>
      </div>
      <span class="sep" aria-hidden="true"></span>
      <div class="credit-item">
        <span class="mark gemini" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" focusable="false">
            <path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.58 3.81t-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.93a12.3 12.3 0 0 1 3.81 2.58 12.3 12.3 0 0 1 2.58 3.81z" />
          </svg>
        </span>
        <p>
          <span class="role">{{ en ? 'Copy polished' : '全站文案润色' }}</span>
          <span class="dot" aria-hidden="true">·</span>
          <strong>Gemini Neon</strong>
        </p>
      </div>
    </div>
    <span class="hairline" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.byline {
  container-type: inline-size;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  margin: 24px 0 18px;
}
.hairline {
  flex: 1 1 0;
  max-width: 110px;
  height: 1px;
  background: linear-gradient(to right, transparent, var(--doc-border));
}
.hairline:last-child {
  transform: scaleX(-1);
}
.credits {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 9px 18px;
  border-radius: 999px;
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--doc-border);
}
.credit-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.mark {
  flex: none;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--vp-c-text-1);
  opacity: .88;
}
.blossom {
  overflow: hidden;
}
.blossom img {
  display: block;
  width: 38px;
  height: 38px;
  max-width: none;
  border-radius: 0;
}
.blossom .white,
.dark .blossom .black {
  display: none;
}
.dark .blossom .white {
  display: block;
}
.gemini svg {
  display: block;
}
.sep {
  width: 1px;
  height: 15px;
  background: var(--doc-border);
  flex: none;
}
.credit-item p {
  margin: 0;
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px;
  font-size: .86rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}
.credit-item .role {
  color: var(--vp-c-text-2);
}
.credit-item .dot {
  color: var(--vp-c-text-3);
  user-select: none;
}
.credit-item strong {
  font-size: .89rem;
  font-weight: 630;
  letter-spacing: -.015em;
  color: var(--vp-c-text-1);
  white-space: nowrap;
}
@container (max-width: 860px) {
  .hairline {
    display: none;
  }
}
@container (max-width: 720px) {
  .credits {
    flex-direction: column;
    gap: 8px;
    padding: 12px 18px;
    border-radius: 14px;
    width: 100%;
  }
  .sep {
    display: none;
  }
}
@container (max-width: 420px) {
  .credit-item p {
    font-size: .83rem;
  }
  .credit-item strong {
    font-size: .85rem;
  }
}
@media (forced-colors: active), print {
  .hairline {
    display: none;
  }
  .mark {
    opacity: 1;
  }
}
@media print {
  .dark .blossom .black {
    display: block;
  }
  .dark .blossom .white {
    display: none;
  }
}
</style>
