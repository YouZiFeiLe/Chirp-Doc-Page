<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const mode = ref<'builtin' | 'existing'>('builtin')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Server Network & Component Topology' : 'Chirp V6 服务端网络与组件拓扑图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Service Network & Two-Path Topology' : 'V6 服务网络与双路径组件拓扑' }}</div>
      <div class="diagram-tabs" role="tablist" :aria-label="isEn ? 'Deployment topology mode' : '部署拓扑模式'">
        <button type="button" role="tab" :aria-selected="mode === 'builtin'" :class="['diagram-tab', { active: mode === 'builtin' }]" @click="mode = 'builtin'">
          {{ isEn ? 'Bundled SWAG / Nginx' : '内置 SWAG / Nginx' }}
        </button>
        <button type="button" role="tab" :aria-selected="mode === 'existing'" :class="['diagram-tab', { active: mode === 'existing' }]" @click="mode = 'existing'">
          {{ isEn ? 'Existing Nginx' : '接入已有 Nginx' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 344" class="topology-svg" role="img" :aria-label="isEn ? 'V6 network topology' : 'V6 网络与服务架构拓扑'">
        <defs>
          <marker id="net-arrow-brand" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="net-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-2)" />
          </marker>
        </defs>

        <!-- Clients -->
        <rect x="18" y="28" width="170" height="288" rx="10" class="diag-group" />
        <text x="103" y="52" text-anchor="middle" class="diag-group-title">{{ isEn ? 'Native Clients & Browser' : '原生客户端与浏览器' }}</text>

        <rect x="34" y="68" width="138" height="54" rx="7" class="diag-node" />
        <text x="103" y="90" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Browser (Overview Only)' : '浏览器（站点介绍页）' }}</text>
        <text x="103" y="108" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'GET / & /assets/ (Coast)' : '仅静态首页 /，无网页登录' }}</text>

        <rect x="34" y="136" width="138" height="88" rx="7" class="diag-node diag-node-accent" />
        <text x="103" y="158" text-anchor="middle" class="diag-node-title">{{ isEn ? 'V6 Native Clients' : 'V6 原生客户端' }}</text>
        <text x="103" y="176" text-anchor="middle" class="diag-node-sub">iOS / macOS 27+</text>
        <text x="103" y="192" text-anchor="middle" class="diag-node-sub">Android 15+ · Win x64</text>
        <text x="103" y="208" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Rust PQC + OpenMLS 0x0022' : 'Rust 后量子核 + 0x0022' }}</text>

        <rect x="34" y="238" width="138" height="62" rx="7" class="diag-badge-box" />
        <text x="103" y="259" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'E2EE Boundary' : '端到端加密边界' }}</text>
        <text x="103" y="276" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Voice Tree · Chat MAC' : '语音密钥树 · 逐人聊天 MAC' }}</text>
        <text x="103" y="291" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'File Keys & Thumbnails' : '文件密钥与缩略图密文' }}</text>

        <!-- Reverse Proxy -->
        <rect x="234" y="28" width="170" height="190" rx="10" class="diag-group" />
        <text x="319" y="52" text-anchor="middle" class="diag-group-title">
          {{ mode === 'builtin' ? (isEn ? 'Bundled SWAG / Nginx' : '内置 SWAG / Nginx') : (isEn ? 'Existing Nginx' : '已有 Nginx 反代') }}
        </text>

        <rect x="250" y="68" width="138" height="72" rx="7" class="diag-node" />
        <text x="319" y="90" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Outer HTTPS / WSS' : '外层 HTTPS / WSS' }}</text>
        <text x="319" y="108" text-anchor="middle" class="diag-node-sub">443/TCP · /.well-known/chirp/v6</text>
        <text x="319" y="124" text-anchor="middle" class="diag-node-sub">
          {{ mode === 'builtin' ? (isEn ? '80/TCP (HTTP-01 opt.)' : '80/TCP（HTTP-01 可选）') : (isEn ? 'Existing TLS certs' : '沿用已有域名证书') }}
        </text>

        <rect x="250" y="152" width="138" height="52" rx="6" class="diag-note-box" />
        <text x="319" y="170" text-anchor="middle" class="diag-node-sub">{{ isEn ? '/v6/tunnel · /v6/transfers/*' : '/v6/tunnel · /v6/transfers/*' }}</text>
        <text x="319" y="186" text-anchor="middle" class="diag-node-sub">{{ isEn ? '404 for /rtc & /admin' : '/rtc 与 /admin 均返回 404' }}</text>
        <text x="319" y="200" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Cannot read inner PQ TLS' : '无法解开内层后量子隧道' }}</text>

        <!-- Backend Services -->
        <rect x="450" y="18" width="292" height="308" rx="10" class="diag-group" />
        <text x="596" y="40" text-anchor="middle" class="diag-group-title">{{ isEn ? 'Single-Host Docker Compose Stack' : '单机 Docker Compose 后端与存储' }}</text>

        <rect x="466" y="54" width="260" height="96" rx="7" class="diag-node diag-node-accent" />
        <text x="596" y="76" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Chirp Go Gateway (app :18115/TCP)' : 'Chirp Go 网关（app :18115/TCP）' }}</text>
        <text x="596" y="94" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Inner TLS 1.3 (ML-KEM-1024 + ML-DSA-87)' : '内层 TLS 1.3（ML-KEM-1024 + ML-DSA-87）' }}</text>
        <text x="596" y="111" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'HTTP/2: Profile · Login · Admin · SAS · Group' : 'HTTP/2：协议核对 · 登录 · 管理 · 核验 · 建组' }}</text>
        <text x="596" y="128" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Outer HTTPS: Ticketed 1 MiB Chunk Relay' : '外层 HTTPS：凭一次性票据分块收发密文' }}</text>
        <text x="596" y="143" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'scratch RO container · UID 65532 · log none' : 'scratch 只读镜像 · UID 65532 · 关闭容器日志' }}</text>

        <rect x="466" y="168" width="260" height="72" rx="7" class="diag-node" />
        <text x="596" y="190" text-anchor="middle" class="diag-node-title">{{ isEn ? 'LiveKit v1.14.1 SFU (livekit :7880)' : 'LiveKit v1.14.1 SFU（livekit :7880 内网）' }}</text>
        <text x="596" y="208" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'DTLS 1.3 X25519MLKEM768 · 7882/UDP' : 'DTLS 1.3 X25519MLKEM768 · 7882/UDP' }}</text>
        <text x="596" y="225" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No public /rtc · No TURN / TCP / STUN' : '公网不开放 /rtc · 禁 TURN / TCP 回退' }}</text>

        <rect x="466" y="256" width="125" height="56" rx="6" class="diag-storage" />
        <text x="528" y="276" text-anchor="middle" class="diag-storage-title">data/ (Schema 102)</text>
        <text x="528" y="292" text-anchor="middle" class="diag-node-sub">chirp.db · keys/ (RO)</text>
        <text x="528" y="305" text-anchor="middle" class="diag-node-sub">attachments · log/</text>

        <rect x="601" y="256" width="125" height="56" rx="6" class="diag-amber-box" />
        <text x="663" y="276" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Offline Root' : '离线站点根备份' }}</text>
        <text x="663" y="292" text-anchor="middle" class="diag-node-sub">server-root.chirproot</text>
        <text x="663" y="305" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Never mounted on app' : '绝不挂载至常驻容器' }}</text>

        <!-- Arrows -->
        <path d="M 172 95 L 248 95" class="diag-line-muted" marker-end="url(#net-arrow-muted)" />
        <path d="M 172 162 L 214 162 L 214 114 L 248 114" class="diag-line-brand" marker-end="url(#net-arrow-brand)" />
        <text x="210" y="152" text-anchor="middle" class="diag-edge-label">443/TCP</text>

        <path d="M 388 102 L 464 102" class="diag-line-brand" marker-end="url(#net-arrow-brand)" />
        <text x="426" y="92" text-anchor="middle" class="diag-edge-label">18115/TCP</text>

        <path d="M 672 150 L 672 166" class="diag-line-brand" marker-end="url(#net-arrow-brand)" />
        <text x="706" y="162" text-anchor="middle" class="diag-edge-label">7880 /rtc/v1</text>

        <path d="M 172 204 L 218 204 L 218 232 L 434 232 L 434 204 L 464 204" class="diag-line-brand diag-line-dashed" marker-end="url(#net-arrow-brand)" />
        <text x="326" y="248" text-anchor="middle" class="diag-edge-label-strong">
          {{ isEn ? '7882/UDP Direct Voice (DTLS 1.3 X25519MLKEM768 + per-frame E2EE)' : '7882/UDP 语音直连（DTLS 1.3 X25519MLKEM768 + 逐帧端到端加密）' }}
        </text>

        <path d="M 528 150 L 528 254" class="diag-line-muted" />
        <path d="M 560 240 L 560 254" class="diag-line-muted" />
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        <span v-if="mode === 'builtin'">
          <strong>Bundled SWAG route:</strong> Compose runs <code>app</code>, <code>livekit</code>, and <code>nginx</code> (<code>COMPOSE_PROFILES=https</code>). All login, admin, SAS, chat, and LiveKit signaling travel inside the post-quantum TLS 1.3 tunnel at <code>/v6/tunnel</code>; LiveKit <code>7880</code> stays strictly internal.
        </span>
        <span v-else>
          <strong>Existing Nginx route:</strong> Compose runs only <code>app</code> and <code>livekit</code>. Your existing Nginx forwards only <code>/</code>, <code>/assets/</code>, <code>/livez</code>, <code>/healthz</code>, <code>/.well-known/chirp/v6</code>, <code>/v6/tunnel</code>, and <code>/v6/transfers/*</code> to <code>18115/TCP</code>; <code>/rtc</code> and <code>/admin</code> return 404.
        </span>
      </template>
      <template v-else>
        <span v-if="mode === 'builtin'">
          <strong>内置 SWAG 路线：</strong>启用 <code>COMPOSE_PROFILES=https</code> 同时运行 <code>app</code>、<code>livekit</code> 与 <code>nginx</code>。登录、空间管理、核验、聊天与媒体信令全部经 <code>/v6/tunnel</code> 内层后量子隧道传输，LiveKit 的 <code>7880</code> 端口仅限内网访问。
        </span>
        <span v-else>
          <strong>已有 Nginx 路线：</strong>Compose 仅启动 <code>app</code> 与 <code>livekit</code>，原 Nginx 只转发首页、健康检查、发现清单、<code>/v6/tunnel</code> 与分块传输路径至 <code>18115/TCP</code>，公网 <code>/rtc</code> 与 <code>/admin</code> 一律返回 404。
        </span>
      </template>
    </figcaption>
  </figure>
</template>
