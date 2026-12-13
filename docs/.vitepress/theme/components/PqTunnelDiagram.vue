<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Self-Built Post-Quantum TLS 1.3 Tunnel' : 'Chirp V6 自建后量子 TLS 1.3 隧道结构图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Self-Built Post-Quantum TLS 1.3 Tunnel vs. Out-of-Tunnel Traffic' : '自建后量子 TLS 1.3 隧道与隧道外流量划分' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 332" class="topology-svg" role="img" :aria-label="isEn ? 'Post-quantum TLS 1.3 tunnel diagram' : '后量子 TLS 1.3 隧道架构图'">
        <defs>
          <marker id="pq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="pq-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-2)" />
          </marker>
        </defs>

        <!-- Top flow: Discovery -> WSS -->
        <rect x="20" y="18" width="194" height="54" rx="8" class="diag-node" />
        <text x="117" y="40" text-anchor="middle" class="diag-node-title">{{ isEn ? '1. Pin chirp://connect' : '1. 解析连接码并锚定站点' }}</text>
        <text x="117" y="57" text-anchor="middle" class="diag-node-sub">v=6 · origin · sid · root SHA-384</text>

        <path d="M 214 45 L 252 45" class="diag-line-brand" marker-end="url(#pq-arrow)" />

        <rect x="254" y="18" width="224" height="54" rx="8" class="diag-node" />
        <text x="366" y="40" text-anchor="middle" class="diag-node-title">{{ isEn ? '2. Discovery (Outer HTTPS)' : '2. 外层 HTTPS 站点发现' }}</text>
        <text x="366" y="57" text-anchor="middle" class="diag-node-sub">GET /.well-known/chirp/v6 (CBOR)</text>

        <path d="M 478 45 L 516 45" class="diag-line-brand" marker-end="url(#pq-arrow)" />

        <rect x="518" y="18" width="222" height="54" rx="8" class="diag-node diag-node-accent" />
        <text x="629" y="40" text-anchor="middle" class="diag-node-title">{{ isEn ? '3. Binary WebSocket Carrier' : '3. 打开外层 WSS 载体' }}</text>
        <text x="629" y="57" text-anchor="middle" class="diag-node-sub">WSS /v6/tunnel (via Nginx 443)</text>

        <!-- Inner PQ Tunnel Box -->
        <rect x="20" y="92" width="720" height="128" rx="10" class="diag-slot-1" />
        <text x="380" y="114" text-anchor="middle" class="diag-badge-title">
          {{ isEn ? '4. Inner Post-Quantum TLS 1.3 Tunnel (Client rustls ↔ Go crypto/tls · No Resumption / No 0-RTT)' : '4. 内层后量子 TLS 1.3 隧道（客户端 rustls ↔ Go crypto/tls · 禁会话恢复与 0-RTT）' }}
        </text>
        <text x="380" y="132" text-anchor="middle" class="diag-node-sub">
          TLS_AES_256_GCM_SHA384 (0x1302) · ML-KEM-1024 (0x0202) · ML-DSA-87 (0x0906) · ALPN h2 · 48B EXPORTER-Chirp-v6-binding
        </text>

        <rect x="36" y="146" width="220" height="60" rx="7" class="diag-node" />
        <text x="146" y="167" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Identity, SAS & Admin' : '身份、核验与空间管理' }}</text>
        <text x="146" y="184" text-anchor="middle" class="diag-node-sub">/register · /login · /status · /sync</text>
        <text x="146" y="198" text-anchor="middle" class="diag-node-sub">/sas/* · /pair · /admin/* (428 Intent)</text>

        <rect x="270" y="146" width="220" height="60" rx="7" class="diag-node" />
        <text x="380" y="167" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Rooms, Group & Chat' : '房间、建组、换钥与聊天' }}</text>
        <text x="380" y="184" text-anchor="middle" class="diag-node-sub">/state · /events · /room/events</text>
        <text x="380" y="198" text-anchor="middle" class="diag-node-sub">/room/group/* · /chat · /permit</text>

        <rect x="504" y="146" width="220" height="60" rx="7" class="diag-node" />
        <text x="614" y="167" text-anchor="middle" class="diag-node-title">{{ isEn ? 'File Control & Voice Signal' : '文件控制与语音信令流' }}</text>
        <text x="614" y="184" text-anchor="middle" class="diag-node-sub">/files/reserve · /ticket · /received</text>
        <text x="614" y="198" text-anchor="middle" class="diag-node-sub">/room/signal (4B len-prefixed protobuf)</text>

        <path d="M 629 72 L 629 90" class="diag-line-brand" marker-end="url(#pq-arrow)" />

        <!-- Out-of-tunnel connections -->
        <text x="24" y="244" class="diag-section-label">
          {{ isEn ? '5. Out-of-Tunnel Connections (Outside Inner TLS 1.3)' : '5. 隧道外独立连接（不经过内层 TLS 1.3）' }}
        </text>

        <rect x="20" y="256" width="232" height="62" rx="8" class="diag-success-box" />
        <text x="136" y="277" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Encrypted File Chunks (HTTPS)' : '附件密文分块（外层 HTTPS）' }}</text>
        <text x="136" y="294" text-anchor="middle" class="diag-node-sub">PUT/GET /v6/transfers/{id}/chunks/{i}</text>
        <text x="136" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1 MiB chunks · 1-use Bearer ticket' : '最大 1 MiB · 单次票据 · 无明文密钥' }}</text>

        <rect x="264" y="256" width="232" height="62" rx="8" class="diag-success-box" />
        <text x="380" y="277" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Voice Media (7882/UDP Direct)' : '实时语音（7882/UDP 直连）' }}</text>
        <text x="380" y="294" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Client ↔ LiveKit SFU (WebRTC)' : '客户端 ↔ LiveKit SFU（WebRTC）' }}</text>
        <text x="380" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Per-frame AES-256-GCM ratchet' : '逐帧 AES-256-GCM 密钥树保护' }}</text>

        <rect x="508" y="256" width="232" height="62" rx="8" class="diag-storage" />
        <text x="624" y="277" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Network Time Check (123/UDP)' : '网络校时（123/UDP 直连 NTP）' }}</text>
        <text x="624" y="294" text-anchor="middle" class="diag-node-sub">Windows / Aliyun / Cloudflare NTP</text>
        <text x="624" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Blocks login/pairing if drift > 2s' : '误差超 2 秒阻止登录与设备授权' }}</text>

        <path d="M 550 206 L 550 226 L 136 226 L 136 254" class="diag-line-muted diag-line-dashed" marker-end="url(#pq-muted)" />
        <path d="M 650 206 L 650 234 L 380 234 L 380 254" class="diag-line-muted diag-line-dashed" marker-end="url(#pq-muted)" />
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        Reverse proxies terminate only outer HTTPS/WSS and cannot inspect inner HTTP/2 requests. Go terminates the inner PQ TLS tunnel to coordinate accounts, rosters, and tickets, while room voice, chat, and file contents remain end-to-end encrypted between member devices.
      </template>
      <template v-else>
        反向代理只终止外层 HTTPS/WSS，看不到内层 HTTP/2 的登录、管理与房间业务请求；Go 在隧道终点处理账号、名单与票据，而房内语音、聊天与文件正文继续由成员设备端到端加密保护。
      </template>
    </figcaption>
  </figure>
</template>
