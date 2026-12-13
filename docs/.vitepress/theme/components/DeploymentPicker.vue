<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { ChevronDown } from '@lucide/vue'
import existing from '../../snippets/existing-nginx.env?raw'
import http from '../../snippets/http-01.env?raw'
import dns from '../../snippets/dns-01.env?raw'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const routes = computed(() => {
  const prefix = isEn.value ? '/en/hosting/' : '/hosting/'
  return isEn.value
    ? [
        {
          slug: 'existing-nginx',
          path: `${prefix}existing-nginx`,
          name: 'Use Existing Nginx & Certificates',
          when: 'Your domain already has an HTTPS server block. Nginx terminates 443/TCP and forwards only V6 routes to app:18115.',
          ports: '443/TCP to existing Nginx, 7882/UDP directly to LiveKit. No public /rtc or /admin exposure.',
          env: existing,
        },
        {
          slug: 'http-01',
          path: `${prefix}http-01`,
          name: 'Bundled Nginx · HTTP-01',
          when: 'Your domain points directly to this Linux x86_64 host and port 80/TCP is open for ACME verification.',
          ports: '80/TCP (ACME HTTP-01), 443/TCP (HTTPS & /v6/tunnel WSS), 7882/UDP (direct voice media).',
          env: http,
        },
        {
          slug: 'dns-01',
          path: `${prefix}dns-01`,
          name: 'Bundled Nginx · DNS-01',
          when: 'Port 80 cannot be opened publicly; SWAG issues and renews certificates via DNS provider API.',
          ports: 'Public 443/TCP and 7882/UDP only. DNS API credentials stay under ./secrets/swag.',
          env: dns,
        },
      ]
    : [
        {
          slug: 'existing-nginx',
          path: `${prefix}existing-nginx`,
          name: '使用已有 Nginx 和证书',
          when: '域名已有可用的 HTTPS 站点，由原 Nginx 终止 443/TCP 并仅转发 V6 必需入口至 18115。',
          ports: '443/TCP 到原 Nginx，7882/UDP 直达 LiveKit 宿主机；公网不再暴露 /rtc 或 /admin。',
          env: existing,
        },
        {
          slug: 'http-01',
          path: `${prefix}http-01`,
          name: '内置 Nginx · HTTP-01',
          when: '域名直接指向这台 Linux x86_64 主机，且可开放公网 80/TCP 端口完成自动签发。',
          ports: '80/TCP 用于 ACME 签发续期，443/TCP 用于 HTTPS 与 /v6/tunnel，7882/UDP 用于语音直连。',
          env: http,
        },
        {
          slug: 'dns-01',
          path: `${prefix}dns-01`,
          name: '内置 Nginx · DNS-01',
          when: '无法开放公网 80 端口，由内置 SWAG 通过 DNS 服务商 API 写入 TXT 记录自动续期。',
          ports: '公网仅需开放 443/TCP 与 7882/UDP；DNS 插件凭据保存在 ./secrets/swag 目录。',
          env: dns,
        },
      ]
})
</script>

<template>
  <div class="deployment-picker">
    <details v-for="route in routes" :key="route.slug" name="https-entry">
      <summary>
        <span>{{ route.name }}</span>
        <ChevronDown aria-hidden="true" :size="16" />
      </summary>
      <div class="method-body">
        <p>{{ route.when }}</p>
        <p><strong>{{ isEn ? 'Inbound Ports' : '入站端口' }}</strong>　{{ route.ports }}</p>
        <div class="language-dotenv vp-adaptive-theme">
          <button
            type="button"
            :title="isEn ? 'Copy .env example' : '复制环境变量示例'"
            :aria-label="isEn ? 'Copy .env example' : '复制环境变量示例'"
            class="copy"
          ></button>
          <span class="lang">.env</span>
          <pre><code>{{ route.env.trimEnd() }}</code></pre>
        </div>
        <a :href="withBase(route.path)">
          {{ isEn ? `Open "${route.name}" Setup Guide` : `打开「${route.name}」配置步骤` }}
        </a>
      </div>
    </details>
  </div>
</template>
