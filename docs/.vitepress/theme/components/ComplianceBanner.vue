<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowRight, Scale } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const to = (path: string) => withBase((en.value ? '/en' : '') + path)
</script>

<template>
  <section class="compliance-banner" :aria-label="en ? 'Compliance and legal notice' : '合规与法律声明'">
    <div class="compliance-banner-body">
      <div class="compliance-banner-icon" aria-hidden="true">
        <Scale :size="20" />
      </div>
      <div>
        <p class="compliance-banner-title">
          {{ en ? 'Compliance & Legal Notice · Read Before Use or Deployment' : '合规与法律声明 · 使用与部署前必读' }}
        </p>
        <p class="compliance-banner-desc">
          <template v-if="en">
            Chirp is an open-source, end-to-end encrypted project released strictly for technical sharing. The author operates no public servers, provides no ongoing commercial support, and receives no revenue from it. All legal and compliance responsibilities rest solely with the deployer and users—please read the full notice and <a :href="to('/privacy')">privacy &amp; distribution terms</a> before using, hosting, or distributing Chirp.
          </template>
          <template v-else>
            Chirp 是以技术分享为目的的开源端到端加密项目，作者不架设或运营任何公开通信服务、不承诺持续技术支持，也不从中获取收入或对价。自托管站点的运营身份与全部法律合规责任均由部署者自行承担——使用、部署、修改或分发前，请完整阅读合规声明与<a :href="to('/privacy')">隐私及分发说明</a>。
          </template>
        </p>
      </div>
    </div>
    <a class="compliance-banner-cta" :href="to('/compliance')">
      <span>{{ en ? 'Read full notice' : '阅读完整合规声明' }}</span>
      <ArrowRight :size="16" aria-hidden="true" />
    </a>
  </section>
</template>

<style scoped>
.compliance-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
  padding: 16px 20px;
  margin: 0 0 16px;
  border: 1px solid var(--doc-border);
  border-left: 4px solid var(--vp-c-brand-1);
  border-radius: 16px;
  background: var(--doc-tag);
}
.compliance-banner-body {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  flex: 1 1 380px;
  min-width: 0;
}
.compliance-banner-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
  color: var(--vp-c-brand-1);
  flex-shrink: 0;
  margin-top: 2px;
}
.vp-doc .compliance-banner-title {
  margin: 0 0 4px;
  font-size: 0.98rem;
  font-weight: 680;
  line-height: 1.45;
  color: var(--vp-c-text-1);
}
.vp-doc .compliance-banner-desc {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.68;
  color: var(--vp-c-text-2);
  text-wrap: pretty;
}
.vp-doc .compliance-banner-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 9px 16px;
  border-radius: 11px;
  border: 1px solid var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
  color: var(--vp-c-bg);
  font-size: 0.9rem;
  font-weight: 610;
  line-height: 1.3;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.vp-doc .compliance-banner-cta:hover {
  background: var(--vp-c-brand-2);
  border-color: var(--vp-c-brand-2);
  color: var(--vp-c-bg);
}
@media (max-width: 540px) {
  .compliance-banner {
    padding: 15px 16px;
  }
  .vp-doc .compliance-banner-cta {
    width: 100%;
  }
}
</style>
