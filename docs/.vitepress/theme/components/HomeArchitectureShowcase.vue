<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const activeTab = ref<'voice' | 'ratchet' | 'control'>('voice')

const captions = computed(() => {
  if (activeTab.value === 'voice') {
    return isEn.value
      ? [
          { title: 'Sender Rust core', desc: 'Draws a leaf key per frame and seals with AES‑256‑GCM' },
          { title: 'LiveKit SFU relay', desc: 'Forwards ciphertext and 1B TOC with zero room keys' },
          { title: 'Receiver Rust core', desc: 'Advances only after verification, then zeroizes in place' },
        ]
      : [
          { title: '发送端 Rust 核心', desc: '逐帧抽取叶密钥，AES‑256‑GCM 封装并绑定 AAD' },
          { title: 'LiveKit SFU 盲中继', desc: '仅转发密文与 1B 首字节，始终不持有房间密钥' },
          { title: '接收端 Rust 核心', desc: '验签通过才推进状态，解密后立即原地置零' },
        ]
  }
  if (activeTab.value === 'ratchet') {
    return isEn.value
      ? [
          { title: 'Outer epoch ratchet', desc: 'Rebuilds a fresh OpenMLS group every ~60s or on change' },
          { title: 'Inner binary key tree', desc: 'HKDF-SHA384 splits wipe parents and spent leaves' },
          { title: 'Strict memory bounds', desc: 'Up to 65,536 frames per round, ≤ 17 frontier slots in RAM' },
        ]
      : [
          { title: '外层轮次棘轮', desc: '约 60 秒或成员变更时独立重建 OpenMLS 组' },
          { title: '内层二叉密钥树', desc: 'HKDF-SHA384 逐层拆分，父节点用后即置零' },
          { title: '严格内存与界限', desc: '单轮至多 65,536 帧，内存仅留 ≤ 17 个前沿槽位' },
        ]
  }
  return isEn.value
    ? [
        { title: 'Nested PQ tunnel', desc: 'Inner TLS 1.3 over WSS traverses Nginx straight to Go' },
        { title: 'Zero-downgrade bind', desc: 'Singleton offer, no 0‑RTT, 48B exporter login binding' },
        { title: 'Three isolated planes', desc: 'Signaling, file chunks, and UDP voice stay separated' },
      ]
    : [
        { title: '嵌套后量子隧道', desc: 'WSS 承载内层 TLS 1.3，穿透 Nginx 直达 Go 网关' },
        { title: '零降级与通道绑定', desc: '仅接受单一套件与无 0‑RTT，48B Exporter 绑定登录' },
        { title: '三路隔离分流', desc: '信令、文件密文分块与 UDP 语音走各自独立通道' },
      ]
})

const layers = computed(() => {
  const prefix = isEn.value ? '/en' : ''
  return isEn.value
    ? [
        {
          id: 'tunnel',
          title: 'Nested PQ tunnel',
          spec: 'ML-KEM-1024 · ML-DSA-87 · TLS 1.3 · h2',
          href: `${prefix}/reference/architecture#pq-tunnel`,
          body: 'Sign-in and signaling ride a socket-free TLS 1.3 tunnel nested inside outer WSS (/v6/tunnel), crossing Nginx straight to the Go gateway. Clients pin the site’s offline root SHA-384 fingerprint rather than trusting public CAs, enforce a singleton-only offer with no resumption or 0-RTT, confirm chirp-room-security-v1 first, and bind login challenges to a 48-byte exporter.',
        },
        {
          id: 'ratchet',
          title: 'Dual-scale ratchet',
          spec: 'OpenMLS 0x0022 · ~60s · TreeKEM',
          href: `${prefix}/reference/e2ee-v6`,
          body: 'The shared Rust core calls unmodified upstream OpenMLS pinned to post-quantum suite 0x0022 (ML-KEM-1024, AES-256-GCM, SHA-384, ML-DSA-87). An outer ratchet rebuilds a fresh independent group every ~60s (pre-staged at ~48s, 120s hard cutoff) and on any membership change, with seamless same-roster handover and zero grace on removal—distinct from Signal’s Double Ratchet.',
        },
        {
          id: 'tree',
          title: '16-layer binary key tree',
          spec: 'HKDF-SHA384 · 65,536 leaves · zeroize',
          href: `${prefix}/reference/e2ee-v6`,
          body: 'Each speaker in each round owns an isolated 16-layer binary key tree spanning 65,536 (2¹⁶) one-time leaf keys. Every HKDF-SHA384 split immediately clears parents and spent leaves in place via zeroize without moving secrets, leaving at most 17 frontier subtree slots in memory (O(log N)). Receivers keep a 32-slot / 500 ms late window for UDP jitter; indices never wrap.',
        },
        {
          id: 'voice',
          title: 'Per-frame voice E2EE',
          spec: 'AES-256-GCM · Opus · AAD · +30B',
          href: `${prefix}/reference/e2ee-v6`,
          body: 'Before entering WebRTC (7882/UDP), every Opus frame is sealed with AES-256-GCM using a fresh 32-byte leaf key and random 12-byte nonce, adding just 30 bytes of overhead. The 1-byte Opus TOC stays visible for transport compatibility yet is authenticated in AAD alongside the round digest, sender entry ID, frame ID, and nonce. LiveKit SFU fans out blind ciphertext.',
        },
        {
          id: 'deniability',
          title: 'pqKK & deniability',
          spec: 'pqKK · HMAC-SHA384 · Ephemeral keys',
          href: `${prefix}/reference/deniability`,
          body: 'Before forming a group, each pair runs a 3-flight pqKK handshake for directional secrets used in consent tags, encrypted verification reports, and per-recipient 32-byte HMAC-SHA384 chat MACs. Routine voice, text, and file descriptors carry no long-term device signatures, OpenMLS uses ephemeral per-round ML-DSA-87 leaves, and login skips client certs—verifiable live, yet unprovable to third parties from MAC records alone.',
        },
        {
          id: 'files',
          title: 'Files & in-room verification',
          spec: 'SHA-384 · 256 KiB · 1 MiB · PQ-SAS',
          href: `${prefix}/reference/attachments`,
          body: 'Every file gets a fresh random 256-bit key, encrypted in 256 KiB AES-256-GCM records. Its key and full-ciphertext SHA-384 digest ride inside an encrypted chat descriptor locked to the recipient roster at reservation time, while 1 MiB ciphertext chunks travel over separate ticketed HTTPS. Inside any room, admitted members can verify peers anytime with three-group PQ-SAS short codes.',
        },
      ]
    : [
        {
          id: 'tunnel',
          title: '后量子嵌套隧道',
          spec: 'ML-KEM-1024 · ML-DSA-87 · TLS 1.3 · h2',
          href: `${prefix}/reference/architecture#pq-tunnel`,
          body: '登录与信令在外层 WSS（/v6/tunnel）内再嵌套一条无套接字 TLS 1.3 隧道，穿透 Nginx 直抵 Go 网关。客户端依据连接码固定离线根 SHA-384 指纹，不依赖公网 CA；网关仅接受单一套件 Offer、禁用会话恢复与 0-RTT，先核对 chirp-room-security-v1 应用协议再复用 HTTP/2，并以 48 字节 Exporter 将登录挑战绑定至当前握手。',
        },
        {
          id: 'ratchet',
          title: '双尺度棘轮架构',
          spec: 'OpenMLS 0x0022 · ~60s · TreeKEM',
          href: `${prefix}/reference/e2ee-v6`,
          body: '共享 Rust 核心直接调用未修改的上游 OpenMLS，锁定后量子套件 0x0022（ML-KEM-1024、AES-256-GCM、SHA-384、ML-DSA-87）。外层约每 60 秒（48 秒预建、120 秒硬截止）及任意成员变更时独立重建新组，同名单换钥支持无感连续交接，减员时旧轮零宽限停用；配合内层逐帧推进构成“双尺度棘轮”（不同于 Signal Double Ratchet）。',
        },
        {
          id: 'tree',
          title: '16 层二叉密钥树',
          spec: 'HKDF-SHA384 · 65,536 leaves · zeroize',
          href: `${prefix}/reference/e2ee-v6`,
          body: '每轮、每位发言者独享一棵 16 层二叉密钥树，覆盖 65,536（2¹⁶）把一次性叶密钥。每次经 HKDF-SHA384 向下拆分后，父节点与已用叶密钥即在原地 zeroize 置零且不随元数据迁移，内存中至多保留 17 个前沿子树槽位（O(log N)）。32 槽 / 500 ms 乱序窗应对 UDP 抖动，帧号永不回绕复用。',
        },
        {
          id: 'voice',
          title: '语音逐帧前向保密',
          spec: 'AES-256-GCM · Opus · AAD · +30B',
          href: `${prefix}/reference/e2ee-v6`,
          body: '每帧 Opus 音频进入 WebRTC（7882/UDP）前，均以独立 32 字节叶密钥与随机 12 字节 Nonce 执行 AES-256-GCM 加密，每帧仅增 30 字节开销。1 字节 Opus 首字节保持可见以兼容传输，并与本轮确认摘要、发送入房号、帧号及 Nonce 一同纳入 AAD 联合认证。LiveKit SFU 仅做盲密文扇出，接收端须先验签通过才推进接收树。',
        },
        {
          id: 'deniability',
          title: '两两 pqKK 与可否认性',
          spec: 'pqKK · HMAC-SHA384 · Ephemeral keys',
          href: `${prefix}/reference/deniability`,
          body: '建组前，每对设备先完成三包 pqKK 握手建立双向秘密，用于签发同意与就绪标签、加密核验报告以及聊天消息的逐接收者 32 字节 HMAC-SHA384。日常语音、文字与文件描述均不附带长期设备签名，OpenMLS 亦仅使用本轮临时 ML-DSA-87 叶密钥，登录采用无客户端证书的 KEM 挑战——当场可核验来源，事后却无法仅凭对称认证码向第三方举证。',
        },
        {
          id: 'files',
          title: '文件分段加密与房内核验',
          spec: 'SHA-384 · 256 KiB · 1 MiB · PQ-SAS',
          href: `${prefix}/reference/attachments`,
          body: '每个文件独享随机 256 位密钥，按 256 KiB 明文记录分段执行 AES-256-GCM，并将文件密钥与整份密文的 SHA-384 摘要封入加密聊天描述，锁定预留时的接收名单；1 MiB 密文分块另走独立 HTTPS 凭短期票据续传，后入房者无法取得旧密钥。房内正式成员还可随时通过三组数字 PQ-SAS 短码逐对核验设备身份。',
        },
      ]
})
</script>

<template>
  <section class="coast-arch" :aria-label="isEn ? 'Chirp V6 interactive architecture showcase' : 'Chirp V6 技术架构交互原理图'">
    <div class="coast-arch-head">
      <div>
        <h2 class="coast-arch-title">{{ isEn ? 'Architecture at a Glance' : '技术架构一图读懂' }}</h2>
        <p class="coast-arch-sub">
          {{ isEn ? 'Blind media relay · Dual-scale ratchet · Nested post-quantum suite' : '盲中继媒体转发 · 双尺度棘轮 · 嵌套后量子密码套件' }}
        </p>
      </div>
      <div class="coast-paths" role="tablist" :aria-label="isEn ? 'Choose an architecture diagram' : '切换原理图'">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'voice'"
          :class="['coast-path-btn', { active: activeTab === 'voice' }]"
          @click="activeTab = 'voice'"
        >
          <svg class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 10v4m4-8v12m4-16v20m4-14v8m4-12v16m4-10v4" />
          </svg>
          {{ isEn ? 'Voice' : '语音加密' }}
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'ratchet'"
          :class="['coast-path-btn', { active: activeTab === 'ratchet' }]"
          @click="activeTab = 'ratchet'"
        >
          <svg class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="2.2" />
            <circle cx="6" cy="18" r="2.2" />
            <circle cx="18" cy="18" r="2.2" />
            <path d="M12 7.2V12l-6 3.8M12 12l6 3.8" />
          </svg>
          {{ isEn ? 'Key tree' : '密钥树' }}
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'control'"
          :class="['coast-path-btn', { active: activeTab === 'control' }]"
          @click="activeTab = 'control'"
        >
          <svg class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3c3 1.8 5.5 2.7 8 3.2V11c0 4.8-3.4 8-8 10-4.6-2-8-5.2-8-10V6.2C6.5 5.7 9 4.8 12 3Z" />
            <path d="m8.8 11.8 2.2 2.2 4.2-4.6" />
          </svg>
          {{ isEn ? 'PQ tunnel' : '后量子隧道' }}
        </button>
      </div>
    </div>

    <figure class="coast-figure">
      <div class="coast-canvas">
        <svg
          role="img"
          :aria-label="isEn ? 'Chirp V6 security and transport architecture diagram' : 'Chirp V6 安全与通信架构原理图'"
          viewBox="0 0 1040 374"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="coast-blue" x2=".8" y2="1">
              <stop stop-color="#4eabff" />
              <stop offset="1" stop-color="#125fe1" />
            </linearGradient>
            <linearGradient id="coast-pipe" x2="1" y2="0">
              <stop stop-color="#196fe6" />
              <stop offset=".5" stop-color="#1059cc" />
              <stop offset="1" stop-color="#196fe6" />
            </linearGradient>
            <linearGradient id="coast-glass" x2=".3" y2="1">
              <stop stop-color="#f7fcff" />
              <stop offset="1" stop-color="#badfff" />
            </linearGradient>
            <linearGradient id="coast-side">
              <stop stop-color="#1a67dd" />
              <stop offset="1" stop-color="#409bf9" />
            </linearGradient>
            <pattern id="coast-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" class="coast-svg-dot" />
            </pattern>
            <clipPath id="coast-board-clip">
              <rect x="2" y="2" width="1036" height="370" rx="19" />
            </clipPath>
            <g id="coast-mini-rack" stroke-linejoin="round" stroke-width="1.2">
              <g transform="translate(0 12)">
                <path d="M-22-4 0-10 22-4v7L0 9-22 3Z" fill="url(#coast-blue)" stroke="#2876e1" />
                <path d="M0 2 22-4v7L0 9Z" fill="url(#coast-side)" />
                <path d="M-22-4 0-10 22-4 0 2Z" fill="url(#coast-glass)" stroke="#75b8ff" />
                <circle cx="-5" cy="4.2" r="1.3" fill="#97fbdf" />
              </g>
              <g transform="translate(0 0)">
                <path d="M-22-4 0-10 22-4v7L0 9-22 3Z" fill="url(#coast-blue)" stroke="#2876e1" />
                <path d="M0 2 22-4v7L0 9Z" fill="url(#coast-side)" />
                <path d="M-22-4 0-10 22-4 0 2Z" fill="url(#coast-glass)" stroke="#75b8ff" />
                <circle cx="-5" cy="4.2" r="1.3" fill="#97fbdf" />
              </g>
              <g transform="translate(0 -12)">
                <path d="M-22-4 0-10 22-4v7L0 9-22 3Z" fill="url(#coast-blue)" stroke="#2876e1" />
                <path d="M0 2 22-4v7L0 9Z" fill="url(#coast-side)" />
                <path d="M-22-4 0-10 22-4 0 2Z" fill="url(#coast-glass)" stroke="#75b8ff" />
                <circle cx="-5" cy="4.2" r="1.3" fill="#97fbdf" />
                <path d="m-8-4 8-2.3L8-4 0-1.7Z" fill="#fff" />
              </g>
            </g>
            <g id="coast-mini-lock">
              <circle r="13" class="coast-lock-bg" />
              <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M-3.5-1.5v-2.2a3.5 3.5 0 0 1 7 0v2.2" />
                <rect x="-6" y="-1.8" width="12" height="9" rx="2.4" fill="currentColor" />
                <path d="M0 1.6v2" stroke="#fff" stroke-width="1.8" />
              </g>
            </g>
          </defs>

          <rect x="1" y="1" width="1038" height="372" rx="20" class="coast-svg-canvas" stroke-width="1.5" />
          <rect x="2" y="2" width="1036" height="370" fill="url(#coast-dots)" clip-path="url(#coast-board-clip)" />

          <!-- 1. Voice E2EE & per-frame pipeline -->
          <g v-if="activeTab === 'voice'">
            <path d="M180 62V35h104M756 35h104v27" fill="none" class="coast-svg-accent-stroke" stroke-width="1.4" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="284" y="21" width="472" height="28" rx="14" class="coast-svg-badge coast-svg-accent-stroke" stroke-width="1.2" />
            <text x="520" y="39" text-anchor="middle" font-size="12" font-weight="650" class="coast-svg-badge-ink">
              {{ isEn ? 'E2EE Trust Boundary · Member-only keys (OpenMLS 0x0022)' : '端到端加密信任边界 · 仅成员持有密钥（OpenMLS 0x0022）' }}
            </text>

            <!-- Sender -->
            <rect x="36" y="64" width="288" height="194" rx="14" class="coast-svg-card-active" stroke-width="1.5" />
            <circle cx="60" cy="86" r="13" fill="url(#coast-blue)" />
            <g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <rect x="57" y="79" width="6" height="9" rx="3" fill="#fff" />
              <path d="M54.5 86a5.5 5.5 0 0 0 11 0M60 91.5v2.2" />
            </g>
            <text x="81" y="84" font-size="13.5" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Sender · Rust Core' : '发送端 · Rust 核心' }}</text>
            <text x="81" y="99" font-size="10.8" class="coast-svg-muted">{{ isEn ? 'Your device' : '你的设备' }}</text>
            <rect x="244" y="75" width="66" height="20" rx="10" class="coast-svg-badge" />
            <text x="277" y="88.5" text-anchor="middle" font-size="9.2" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">CLIENT A</text>
            <line x1="50" y1="108" x2="310" y2="108" class="coast-svg-wire-muted" stroke-width="1" stroke-opacity=".55" />

            <rect x="50" y="116" width="260" height="36" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="62" y="131.5" font-size="11.5" font-weight="650" class="coast-svg-ink">{{ isEn ? '1. Opus Encoded Frame' : '1. Opus 音频编码帧' }}</text>
            <text x="62" y="145" font-size="10" class="coast-svg-muted">{{ isEn ? '1B TOC + raw audio payload' : '1B 首字节 + 原始音频载荷' }}</text>
            <path d="M180 153v7m-3-3 3 3 3-3" fill="none" class="coast-svg-wire" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />

            <rect x="50" y="162" width="260" height="36" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="62" y="177.5" font-size="11.5" font-weight="650" class="coast-svg-ink">
              {{ isEn ? '2. Binary Tree → Leaf Key K' : '2. 二叉树派生叶密钥 K' }}<tspan dy="2" font-size="8.5">i</tspan><tspan dy="-2" />
            </text>
            <text x="62" y="191" font-size="10" class="coast-svg-muted">{{ isEn ? 'HKDF-SHA384 · zeroized after use' : 'HKDF-SHA384 · 消费后原地置零' }}</text>
            <path d="M180 199v7m-3-3 3 3 3-3" fill="none" class="coast-svg-wire" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />

            <rect x="50" y="208" width="260" height="38" rx="8" class="coast-svg-step-hi" stroke-width="1.1" />
            <text x="62" y="224" font-size="11.5" font-weight="700" class="coast-svg-ink">{{ isEn ? '3. AES-256-GCM Seal' : '3. AES-256-GCM 逐帧封装' }}</text>
            <text x="62" y="238" font-size="10" class="coast-svg-badge-ink">{{ isEn ? 'Random 12B nonce · bound AAD' : '随机 12B Nonce · 绑定 AAD' }}</text>

            <!-- Left wire -->
            <path class="coast-stream" d="M324 161h72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 6" stroke-linecap="round" />
            <path d="m392 156 7 5-7 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            <use href="#coast-mini-lock" x="362" y="161" />
            <text x="362" y="139" text-anchor="middle" font-size="10" font-weight="700" class="coast-svg-mono coast-svg-accent">7882/UDP</text>
            <text x="362" y="188" text-anchor="middle" font-size="10" class="coast-svg-muted">WebRTC</text>

            <!-- LiveKit SFU -->
            <rect x="402" y="80" width="236" height="162" rx="14" class="coast-svg-card-blind" stroke-width="1.5" stroke-dasharray="6 4" />
            <rect x="442" y="68" width="156" height="22" rx="11" class="coast-svg-amber-bg" stroke-width="1" />
            <text x="520" y="82.5" text-anchor="middle" font-size="10" font-weight="700" class="coast-svg-amber">{{ isEn ? 'BLIND · NO ROOM KEYS' : '盲转发 · 无房间密钥' }}</text>
            <use href="#coast-mini-rack" x="520" y="118" />
            <text x="520" y="156" text-anchor="middle" font-size="14" font-weight="700" class="coast-svg-ink">LiveKit SFU</text>
            <rect x="418" y="168" width="204" height="26" rx="7" class="coast-svg-step" stroke-width="1" />
            <text x="520" y="184.5" text-anchor="middle" font-size="10.4" class="coast-svg-muted">{{ isEn ? '✓ Sees TOC · seq · ciphertext' : '✓ 仅见首字节 · 帧号 · 密文' }}</text>
            <rect x="418" y="200" width="204" height="26" rx="7" class="coast-svg-step" stroke-width="1" />
            <text x="520" y="216.5" text-anchor="middle" font-size="10.4" class="coast-svg-muted">{{ isEn ? '✕ Blind to audio & all keys' : '✕ 无法解开语音与密钥' }}</text>
            <text x="520" y="257" text-anchor="middle" font-size="10.4" class="coast-svg-muted">{{ isEn ? 'Single uplink → fan-out (≤ 10 peers)' : '单路上传 → 按订阅扇出（≤ 10 人）' }}</text>

            <!-- Right wire -->
            <path class="coast-stream" d="M638 161h72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 6" stroke-linecap="round" />
            <path d="m706 156 7 5-7 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            <use href="#coast-mini-lock" x="676" y="161" />
            <text x="676" y="139" text-anchor="middle" font-size="10" font-weight="700" class="coast-svg-accent">{{ isEn ? 'Fan-out' : '密文扇出' }}</text>
            <text x="676" y="188" text-anchor="middle" font-size="10" class="coast-svg-muted">{{ isEn ? 'No decrypt' : '不解密' }}</text>

            <!-- Receiver -->
            <rect x="716" y="64" width="288" height="194" rx="14" class="coast-svg-card-active" stroke-width="1.5" />
            <circle cx="740" cy="86" r="13" fill="url(#coast-blue)" />
            <g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M733.5 87v-1.8a6.5 6.5 0 0 1 13 0V87" />
              <rect x="732.5" y="86.2" width="3.5" height="6" rx="1.5" fill="#fff" />
              <rect x="744" y="86.2" width="3.5" height="6" rx="1.5" fill="#fff" />
            </g>
            <text x="761" y="84" font-size="13.5" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Receiver · Rust Core' : '接收端 · Rust 核心' }}</text>
            <text x="761" y="99" font-size="10.8" class="coast-svg-muted">{{ isEn ? 'Friend’s device' : '朋友的设备' }}</text>
            <rect x="924" y="75" width="66" height="20" rx="10" class="coast-svg-badge" />
            <text x="957" y="88.5" text-anchor="middle" font-size="9.2" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">CLIENT B</text>
            <line x1="730" y1="108" x2="990" y2="108" class="coast-svg-wire-muted" stroke-width="1" stroke-opacity=".55" />

            <rect x="730" y="116" width="260" height="36" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="742" y="131.5" font-size="11.5" font-weight="650" class="coast-svg-ink">{{ isEn ? '1. Check Track · Round · Permit' : '1. 核对音轨 · 轮次 · 许可' }}</text>
            <text x="742" y="145" font-size="10" class="coast-svg-muted">{{ isEn ? 'Match sender entry & active round' : '按入房号匹配活动或宽限轮' }}</text>
            <path d="M860 153v7m-3-3 3 3 3-3" fill="none" class="coast-svg-wire" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />

            <rect x="730" y="162" width="260" height="36" rx="8" class="coast-svg-step-hi" stroke-width="1.1" />
            <text x="742" y="177.5" font-size="11.5" font-weight="700" class="coast-svg-ink">{{ isEn ? '2. Verify AAD & GCM Tag' : '2. AAD 与 GCM 标签验签' }}</text>
            <text x="742" y="191" font-size="10" class="coast-svg-badge-ink">{{ isEn ? 'Commit on pass · 32-slot late window' : '通过后才推进 · 32 槽乱序窗' }}</text>
            <path d="M860 199v7m-3-3 3 3 3-3" fill="none" class="coast-svg-wire" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />

            <rect x="730" y="208" width="260" height="38" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="742" y="224" font-size="11.5" font-weight="650" class="coast-svg-ink">
              {{ isEn ? '3. Decrypt & Zeroize K' : '3. 解密播放并置零 K' }}<tspan dy="2" font-size="8.5">i</tspan><tspan dy="-2" />
            </text>
            <text x="742" y="238" font-size="10" class="coast-svg-muted">{{ isEn ? 'Deliver to Opus · never rolled back' : '交付 Opus 解码 · 帧号永不回退' }}</text>

            <!-- Wire layout -->
            <rect x="36" y="274" width="968" height="82" rx="12" class="coast-svg-card" stroke-width="1.2" />
            <text x="52" y="293" font-size="11.5" font-weight="700" class="coast-svg-ink">{{ isEn ? 'On-Wire Voice Frame Layout' : '线上语音帧封装格式' }}</text>
            <text x="988" y="293" text-anchor="end" font-size="10.4" class="coast-svg-muted">{{ isEn ? '+30 bytes overhead per frame (excl. transport headers)' : '每帧仅增加 30 字节开销（不含网络头）' }}</text>

            <rect x="52" y="301" width="156" height="30" rx="6" class="coast-svg-amber-bg" stroke-width="1" />
            <text x="130" y="320" text-anchor="middle" font-size="10.6" font-weight="700" class="coast-svg-amber">{{ isEn ? 'Opus TOC · 1B' : 'Opus 首字节 · 1B' }}</text>

            <rect x="212" y="301" width="318" height="30" rx="6" fill="url(#coast-blue)" />
            <text x="371" y="320" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">{{ isEn ? 'AES-256-GCM Ciphertext · N B' : 'AES-256-GCM 密文载荷 · N B' }}</text>

            <rect x="534" y="301" width="164" height="30" rx="6" fill="#0f4eb8" />
            <text x="616" y="320" text-anchor="middle" font-size="10.6" font-weight="700" fill="#fff">{{ isEn ? 'GCM Tag · 16B' : 'GCM 标签 · 16B' }}</text>

            <rect x="702" y="301" width="134" height="30" rx="6" class="coast-svg-front-bg" stroke-width="1" />
            <text x="769" y="320" text-anchor="middle" font-size="10.6" font-weight="700" class="coast-svg-badge-ink">{{ isEn ? 'Frame ID i · 2B' : '帧号 i · 2B' }}</text>

            <rect x="840" y="301" width="148" height="30" rx="6" class="coast-svg-front-bg" stroke-width="1" />
            <text x="914" y="320" text-anchor="middle" font-size="10.6" font-weight="700" class="coast-svg-badge-ink">Nonce · 12B</text>

            <text x="520" y="347" text-anchor="middle" font-size="10.3" class="coast-svg-muted">
              {{ isEn ? 'AAD-authenticated: Opus TOC (visible) + round digest + sender entry ID + frame ID + nonce — any 1-bit flip drops the frame' : 'AAD 联合认证：Opus 首字节（明文可见） + 本轮确认摘要 + 发送入房号 + 帧号 + Nonce — 任意 1 bit 篡改即丢弃' }}
            </text>
          </g>

          <!-- 2. Dual-scale ratchet & 16-layer binary key tree -->
          <g v-else-if="activeTab === 'ratchet'">
            <rect x="36" y="16" width="968" height="88" rx="14" class="coast-svg-card" stroke-width="1.2" />
            <text x="52" y="36" font-size="11.8" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Outer Ratchet · Independent Epoch Rotation (OpenMLS 0x0022)' : '外层棘轮 · 房间轮次独立重演（OpenMLS 0x0022）' }}</text>
            <text x="988" y="36" text-anchor="end" font-size="10.4" class="coast-svg-muted">{{ isEn ? 'Fresh group per round (not chained) · zero removal grace' : '新轮不沿旧内容密钥派生 · 减员零宽限' }}</text>

            <rect x="52" y="48" width="194" height="44" rx="10" class="coast-svg-spent-bg" stroke-width="1.2" stroke-dasharray="4 3" />
            <text x="149" y="66.5" text-anchor="middle" font-size="11.5" font-weight="700" class="coast-svg-mono coast-svg-spent-ink">Round n − 1</text>
            <text x="149" y="81.5" text-anchor="middle" font-size="10" class="coast-svg-spent-ink">{{ isEn ? 'Retired · tree zeroized' : '已废弃 · 旧树清空' }}</text>

            <path d="M250 70h118m-6-4.5 6 4.5-6 4.5" fill="none" class="coast-svg-wire" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            <text x="309" y="62.5" text-anchor="middle" font-size="9.6" class="coast-svg-muted">{{ isEn ? '~60s / change' : '~60s / 成员变更' }}</text>
            <text x="309" y="84" text-anchor="middle" font-size="9.2" class="coast-svg-muted">{{ isEn ? 'pre-staged ~48s' : '~48s 提前预建' }}</text>

            <rect x="372" y="48" width="296" height="44" rx="10" class="coast-svg-step-hi" stroke-width="1.6" />
            <text x="520" y="66.5" text-anchor="middle" font-size="11.8" font-weight="700" class="coast-svg-mono coast-svg-accent">{{ isEn ? 'Round n · ACTIVE' : 'Round n · 当前活动' }}</text>
            <text x="520" y="81.5" text-anchor="middle" font-size="10" class="coast-svg-ink">{{ isEn ? 'Fresh OpenMLS group · ephemeral ML-DSA-87' : '独立 OpenMLS 组 · 临时 ML-DSA-87 叶密钥' }}</text>

            <path d="M672 70h118m-6-4.5 6 4.5-6 4.5" fill="none" class="coast-svg-wire" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            <text x="731" y="62.5" text-anchor="middle" font-size="9.6" class="coast-svg-muted">{{ isEn ? 'all accept → switch' : '全员 accept → switch' }}</text>
            <text x="731" y="84" text-anchor="middle" font-size="9.2" class="coast-svg-muted">{{ isEn ? '120s hard cutoff' : '120s 硬截止' }}</text>

            <rect x="794" y="48" width="194" height="44" rx="10" class="coast-svg-card-soft" stroke-width="1.2" stroke-dasharray="4 3" />
            <text x="891" y="66.5" text-anchor="middle" font-size="11.5" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">Round n + 1</text>
            <text x="891" y="81.5" text-anchor="middle" font-size="10" class="coast-svg-muted">{{ isEn ? 'Next candidate · staging' : '下一轮候选组 · 待切换' }}</text>

            <path d="M520 104v12H369v10m-4-4 4 4 4-4" fill="none" class="coast-svg-accent-stroke" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="394" y="106.5" width="102" height="19" rx="9.5" class="coast-svg-badge" />
            <text x="445" y="119" text-anchor="middle" font-size="9.2" font-weight="650" class="coast-svg-badge-ink">{{ isEn ? 'Export tree root' : '导出语音树根' }}</text>

            <rect x="36" y="128" width="666" height="226" rx="14" class="coast-svg-card" stroke-width="1.2" />
            <text x="52" y="148" font-size="11.5" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Inner Ratchet · 16-Layer Binary Key Tree (frames 0–7)' : '内层棘轮 · 16 层二叉密钥树（局部：帧 0–7）' }}</text>

            <rect x="450" y="139" width="10" height="10" rx="2.5" class="coast-svg-spent-bg" stroke-width="1" stroke-dasharray="2 1.5" />
            <text x="464" y="147.5" font-size="9.6" class="coast-svg-muted">{{ isEn ? 'Zeroized' : '已置零' }}</text>
            <rect x="526" y="139" width="10" height="10" rx="2.5" class="coast-svg-front-bg" stroke-width="1" />
            <text x="540" y="147.5" font-size="9.6" class="coast-svg-muted">{{ isEn ? 'Frontier' : '保留子树' }}</text>
            <rect x="602" y="139" width="10" height="10" rx="2.5" fill="url(#coast-blue)" />
            <text x="616" y="147.5" font-size="9.6" class="coast-svg-muted">{{ isEn ? 'Next key' : '下一帧' }}</text>

            <g fill="none" stroke-linecap="round">
              <path d="M294 196 196 214" class="coast-svg-wire-muted" stroke-width="1.4" stroke-dasharray="3 3" />
              <path d="M366 196 462 214" class="coast-svg-accent-stroke" stroke-width="1.6" />
              <path d="M168 240 130 258M224 240 262 258" class="coast-svg-wire-muted" stroke-width="1.4" stroke-dasharray="3 3" />
              <path d="M438 240 406 258M486 240 518 258" class="coast-svg-wire" stroke-width="1.2" stroke-dasharray="3 3" />
              <path d="M114 282 95 300M146 282 162 300M246 282 229 300" class="coast-svg-wire-muted" stroke-width="1.3" stroke-dasharray="3 3" />
              <path d="M278 282 299 300" class="coast-svg-accent-stroke" stroke-width="1.6" />
            </g>

            <text x="52" y="185" font-size="9.2" class="coast-svg-mono coast-svg-spent-ink">h=3</text>
            <text x="52" y="230" font-size="9.2" class="coast-svg-mono coast-svg-spent-ink">h=2</text>
            <text x="52" y="273" font-size="9.2" class="coast-svg-mono coast-svg-spent-ink">h=1</text>
            <text x="52" y="316" font-size="9.2" class="coast-svg-mono coast-svg-spent-ink">h=0</text>

            <rect x="252" y="168" width="156" height="28" rx="8" class="coast-svg-spent-bg" stroke-width="1.2" stroke-dasharray="4 3" />
            <text x="330" y="185.5" text-anchor="middle" font-size="10.4" font-weight="650" class="coast-svg-spent-ink">{{ isEn ? '0 .. 7 · split & wiped' : '0 .. 7 · 已拆分置零' }}</text>

            <rect x="290" y="200" width="80" height="15" rx="7.5" class="coast-svg-card-soft" stroke-width=".9" />
            <text x="330" y="210.5" text-anchor="middle" font-size="8.2" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">HKDF-SHA384</text>

            <rect x="134" y="214" width="124" height="26" rx="7" class="coast-svg-spent-bg" stroke-width="1.1" stroke-dasharray="4 3" />
            <text x="196" y="230.5" text-anchor="middle" font-size="10" font-weight="650" class="coast-svg-spent-ink">{{ isEn ? '0 .. 3 · split' : '0 .. 3 · 已拆分' }}</text>

            <rect x="392" y="214" width="140" height="26" rx="7" class="coast-svg-front-bg" stroke-width="1.4" />
            <text x="462" y="230.5" text-anchor="middle" font-size="10.2" font-weight="700" class="coast-svg-badge-ink">{{ isEn ? '4 .. 7 · kept whole' : '4 .. 7 · 保留整段' }}</text>

            <rect x="78" y="258" width="104" height="24" rx="6" class="coast-svg-spent-bg" stroke-width="1" stroke-dasharray="3 2.5" />
            <text x="130" y="273.5" text-anchor="middle" font-size="9.6" class="coast-svg-spent-ink">{{ isEn ? '0 .. 1 · spent' : '0 .. 1 · 已用' }}</text>

            <rect x="210" y="258" width="104" height="24" rx="6" class="coast-svg-spent-bg" stroke-width="1" stroke-dasharray="3 2.5" />
            <text x="262" y="273.5" text-anchor="middle" font-size="9.6" class="coast-svg-spent-ink">{{ isEn ? '2 .. 3 · split' : '2 .. 3 · 已拆' }}</text>

            <rect x="364" y="258" width="84" height="24" rx="6" class="coast-svg-card-soft" stroke-width="1" stroke-dasharray="3 2.5" />
            <text x="406" y="273.5" text-anchor="middle" font-size="9.6" class="coast-svg-mono coast-svg-muted">4 .. 5</text>

            <rect x="476" y="258" width="84" height="24" rx="6" class="coast-svg-card-soft" stroke-width="1" stroke-dasharray="3 2.5" />
            <text x="518" y="273.5" text-anchor="middle" font-size="9.6" class="coast-svg-mono coast-svg-muted">6 .. 7</text>
            <text x="462" y="299" text-anchor="middle" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Unreached · lazy split on demand' : '尚未触达 · 按需向下派生' }}</text>

            <rect x="68" y="300" width="54" height="26" rx="6" class="coast-svg-spent-bg" stroke-width="1" stroke-dasharray="3 2" />
            <text x="95" y="317" text-anchor="middle" font-size="10.6" font-weight="650" class="coast-svg-mono coast-svg-spent-ink">K<tspan dy="2" font-size="8">0</tspan><tspan dy="-2" /></text>
            <text x="95" y="339" text-anchor="middle" font-size="8.8" class="coast-svg-spent-ink">{{ isEn ? 'wiped' : '已毁' }}</text>

            <rect x="135" y="300" width="54" height="26" rx="6" class="coast-svg-spent-bg" stroke-width="1" stroke-dasharray="3 2" />
            <text x="162" y="317" text-anchor="middle" font-size="10.6" font-weight="650" class="coast-svg-mono coast-svg-spent-ink">K<tspan dy="2" font-size="8">1</tspan><tspan dy="-2" /></text>
            <text x="162" y="339" text-anchor="middle" font-size="8.8" class="coast-svg-spent-ink">{{ isEn ? 'wiped' : '已毁' }}</text>

            <rect x="202" y="300" width="54" height="26" rx="6" class="coast-svg-amber-bg" stroke-width="1.1" stroke-dasharray="3 2" />
            <text x="229" y="317" text-anchor="middle" font-size="10.6" font-weight="700" class="coast-svg-mono coast-svg-amber">K<tspan dy="2" font-size="8">2</tspan><tspan dy="-2" /></text>
            <text x="229" y="339" text-anchor="middle" font-size="8.8" class="coast-svg-amber">{{ isEn ? 'just spent' : '刚销毁' }}</text>

            <rect x="269" y="300" width="60" height="26" rx="6" fill="url(#coast-blue)" />
            <text x="299" y="317" text-anchor="middle" font-size="11" font-weight="700" class="coast-svg-mono" fill="#fff">K<tspan dy="2" font-size="8">3</tspan><tspan dy="-2" /></text>
            <text x="299" y="339" text-anchor="middle" font-size="8.8" font-weight="700" class="coast-svg-accent">{{ isEn ? 'next' : '下一帧' }}</text>

            <rect x="578" y="168" width="108" height="170" rx="10" class="coast-svg-card-soft" stroke-width="1" stroke-dasharray="4 3" />
            <text x="632" y="186" text-anchor="middle" font-size="9.4" font-weight="700" class="coast-svg-muted">{{ isEn ? 'Other frontiers' : '其余保留前沿' }}</text>
            <rect x="590" y="196" width="84" height="20" rx="5" class="coast-svg-front-bg" stroke-width="1" />
            <text x="632" y="209.5" text-anchor="middle" font-size="9.4" font-weight="650" class="coast-svg-mono coast-svg-badge-ink">8 .. 15</text>
            <rect x="590" y="222" width="84" height="20" rx="5" class="coast-svg-front-bg" stroke-width="1" />
            <text x="632" y="235.5" text-anchor="middle" font-size="9.4" font-weight="650" class="coast-svg-mono coast-svg-badge-ink">16 .. 31</text>
            <rect x="590" y="248" width="84" height="20" rx="5" class="coast-svg-front-bg" stroke-width="1" />
            <text x="632" y="261.5" text-anchor="middle" font-size="9.4" font-weight="650" class="coast-svg-mono coast-svg-badge-ink">32 .. 63</text>
            <text x="632" y="281" text-anchor="middle" font-size="11" font-weight="700" class="coast-svg-muted">⋮</text>
            <rect x="588" y="288" width="88" height="20" rx="5" class="coast-svg-front-bg" stroke-width="1" />
            <text x="632" y="301.5" text-anchor="middle" font-size="8.4" font-weight="650" class="coast-svg-mono coast-svg-badge-ink">32768..65535</text>
            <text x="632" y="326" text-anchor="middle" font-size="8.8" font-weight="650" class="coast-svg-badge-ink">{{ isEn ? 'no 0–2 ancestor' : '不含 0–2 父密钥' }}</text>

            <rect x="720" y="128" width="284" height="49" rx="11" class="coast-svg-card" stroke-width="1.2" />
            <text x="735" y="158" font-size="16.5" font-weight="750" class="coast-svg-mono coast-svg-accent">65,536</text>
            <text x="828" y="148" font-size="11" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Leaf keys / round' : '单轮叶密钥上限' }}</text>
            <text x="828" y="163" font-size="9.5" class="coast-svg-muted">{{ isEn ? '2¹⁶ frames · never wraps' : '2¹⁶ 帧 · 绝不回绕复用' }}</text>

            <rect x="720" y="187" width="284" height="49" rx="11" class="coast-svg-card" stroke-width="1.2" />
            <text x="735" y="217" font-size="16.5" font-weight="750" class="coast-svg-mono coast-svg-accent">≤ 17</text>
            <text x="828" y="207" font-size="11" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Frontier slots' : '内存前沿槽位' }}</text>
            <text x="828" y="222" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'O(log N) · in-place zeroize' : 'O(log N) · 原地 zeroize' }}</text>

            <rect x="720" y="246" width="284" height="49" rx="11" class="coast-svg-card" stroke-width="1.2" />
            <text x="735" y="275.5" font-size="13.5" font-weight="750" class="coast-svg-mono coast-svg-accent">32 / 0.5s</text>
            <text x="828" y="266" font-size="11" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Late-frame window' : '乱序容错窗口' }}</text>
            <text x="828" y="281" font-size="9.5" class="coast-svg-muted">{{ isEn ? '32 slots · 500 ms cap' : '32 槽 · 500 ms 超时清除' }}</text>

            <rect x="720" y="305" width="284" height="49" rx="11" class="coast-svg-card" stroke-width="1.2" />
            <text x="735" y="335" font-size="16.5" font-weight="750" class="coast-svg-mono coast-svg-teal">0 ms</text>
            <text x="828" y="325" font-size="11" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Removal grace' : '减员旧轮宽限' }}</text>
            <text x="828" y="340" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Immediate cutoff on leave' : '离房即停用 · 无延迟接收' }}</text>
          </g>

          <!-- 3. Nested post-quantum TLS 1.3 tunnel & signaling -->
          <g v-else>
            <path d="M139 54V31h101M800 31h102v23" fill="none" class="coast-svg-teal-stroke" stroke-width="1.4" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="240" y="18" width="560" height="26" rx="13" class="coast-svg-teal-bg" stroke-width="1.1" />
            <text x="520" y="34.5" text-anchor="middle" font-size="10.8" font-weight="700" class="coast-svg-teal">
              {{ isEn ? 'E2EE relayed: pqKK (ML-KEM-1024) · OpenMLS Welcome · chat & per-peer HMAC' : '端到端中继：pqKK (ML-KEM-1024) · OpenMLS Welcome · 密文聊天与逐人 HMAC' }}
            </text>

            <rect x="234" y="70" width="286" height="148" class="coast-svg-outer-sheath" stroke-width="1.3" stroke-dasharray="5 4" />
            <rect x="234" y="160" width="286" height="46" fill="url(#coast-pipe)" />
            <rect x="718" y="160" width="90" height="46" fill="url(#coast-pipe)" />

            <rect x="36" y="56" width="206" height="188" rx="14" class="coast-svg-card-active" stroke-width="1.5" />
            <text x="52" y="80" font-size="13" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Your Client' : '你的客户端' }}</text>
            <rect x="174" y="67" width="54" height="18" rx="9" class="coast-svg-badge" />
            <text x="201" y="79.5" text-anchor="middle" font-size="9" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">rustls</text>
            <line x1="50" y1="92" x2="228" y2="92" class="coast-svg-wire-muted" stroke-width="1" stroke-opacity=".55" />

            <rect x="50" y="101" width="178" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="60" y="117" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'Pinned Root Key' : '离线根指纹固定' }}</text>
            <text x="60" y="131" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'SHA-384 · no public CA' : 'SHA-384 · 不依赖公网 CA' }}</text>

            <rect x="50" y="147" width="178" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="60" y="163" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'Signed Manifest' : '连接码核验清单' }}</text>
            <text x="60" y="177" font-size="9.5" class="coast-svg-mono coast-svg-muted">chirp://connect</text>

            <rect x="50" y="193" width="178" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="60" y="209" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'No TLS Client Cert' : '无客户端证书签名' }}</text>
            <text x="60" y="223" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Preserves login deniability' : '保留登录可否认性' }}</text>

            <text x="273" y="99" text-anchor="middle" font-size="9" font-weight="700" class="coast-svg-mono coast-svg-muted">WSS</text>
            <text x="273" y="111" text-anchor="middle" font-size="8.4" class="coast-svg-mono coast-svg-muted">443/TCP</text>
            <text x="481" y="99" text-anchor="middle" font-size="9" font-weight="700" class="coast-svg-mono coast-svg-muted">WS</text>
            <text x="481" y="111" text-anchor="middle" font-size="8.4" class="coast-svg-muted">{{ isEn ? 'internal' : '内网转发' }}</text>

            <rect x="304" y="80" width="146" height="50" rx="10" class="coast-svg-card-blind" stroke-width="1.3" stroke-dasharray="5 3" />
            <text x="377" y="101" text-anchor="middle" font-size="12" font-weight="700" class="coast-svg-ink">Nginx</text>
            <text x="377" y="117" text-anchor="middle" font-size="9.4" class="coast-svg-muted">{{ isEn ? 'Outer WSS · blind hop' : '终止外层 WSS · 盲转帧' }}</text>
            <line x1="377" y1="130" x2="377" y2="158" class="coast-svg-wire-muted" stroke-width="1.2" stroke-dasharray="2.5 2.5" />
            <rect x="328" y="136.5" width="98" height="17" rx="8.5" class="coast-svg-amber-bg" stroke-width=".9" />
            <text x="377" y="148" text-anchor="middle" font-size="8.6" font-weight="700" class="coast-svg-amber">{{ isEn ? '✕ cannot inspect' : '✕ 无法窥视内层' }}</text>

            <path d="m256 178-5 5 5 5M498 178l5 5-5 5" fill="none" stroke="#b9deff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            <text x="377" y="179.5" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">{{ isEn ? 'Inner TLS 1.3 PQ Tunnel' : '内层 TLS 1.3 后量子隧道' }}</text>
            <text x="377" y="195.5" text-anchor="middle" font-size="9.2" font-weight="600" class="coast-svg-mono" fill="#d7ecff">ML-KEM-1024 · ML-DSA-87 · h2</text>

            <text x="377" y="236" text-anchor="middle" font-size="9.8" font-weight="650" class="coast-svg-accent">{{ isEn ? '48B exporter channel-bound login' : '48B Exporter 通道绑定登录挑战' }}</text>

            <rect x="512" y="56" width="214" height="188" rx="14" class="coast-svg-card-active" stroke-width="1.5" />
            <text x="528" y="80" font-size="13" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Go + SQLite' : 'Go 网关 + SQLite' }}</text>
            <rect x="656" y="67" width="56" height="18" rx="9" class="coast-svg-badge" />
            <text x="684" y="79.5" text-anchor="middle" font-size="8.6" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">GATEWAY</text>
            <line x1="526" y1="92" x2="712" y2="92" class="coast-svg-wire-muted" stroke-width="1" stroke-opacity=".55" />

            <rect x="526" y="101" width="186" height="39" rx="8" class="coast-svg-step-hi" stroke-width="1" />
            <text x="536" y="117" font-size="10.8" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Singleton-Only Offer' : '单一套件零降级' }}</text>
            <text x="536" y="131" font-size="9" class="coast-svg-mono coast-svg-badge-ink">AES-256-GCM-SHA384</text>

            <rect x="526" y="147" width="186" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="536" y="163" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'No Resume / 0-RTT' : '禁用恢复与 0-RTT' }}</text>
            <text x="536" y="177" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Fresh handshake only' : '每条连接独立握手' }}</text>

            <rect x="526" y="193" width="186" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="536" y="209" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'Auth & Room Hub' : '鉴权与房间协调' }}</text>
            <text x="536" y="223" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Zero chat history stored' : '无聊天历史落盘' }}</text>

            <text x="763" y="149" text-anchor="middle" font-size="9.8" font-weight="700" class="coast-svg-accent">{{ isEn ? 'Separate' : '独立隧道' }}</text>
            <text x="763" y="180" text-anchor="middle" font-size="9.6" font-weight="700" class="coast-svg-mono" fill="#fff">TLS 1.3</text>
            <text x="763" y="194" text-anchor="middle" font-size="8.6" class="coast-svg-mono" fill="#d7ecff">PQ · h2</text>
            <text x="763" y="222" text-anchor="middle" font-size="9.2" class="coast-svg-muted">{{ isEn ? 'Isolated' : '不共用连接' }}</text>

            <rect x="800" y="56" width="204" height="188" rx="14" class="coast-svg-card-active" stroke-width="1.5" />
            <text x="816" y="80" font-size="13" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Friend’s Device' : '朋友的设备' }}</text>
            <rect x="936" y="67" width="54" height="18" rx="9" class="coast-svg-badge" />
            <text x="963" y="79.5" text-anchor="middle" font-size="9" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">rustls</text>
            <line x1="814" y1="92" x2="990" y2="92" class="coast-svg-wire-muted" stroke-width="1" stroke-opacity=".55" />

            <rect x="814" y="101" width="176" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="824" y="117" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'Own PQ Tunnel' : '独立后量子连接' }}</text>
            <text x="824" y="131" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Pins the same site root' : '各自固定同一站点根' }}</text>

            <rect x="814" y="147" width="176" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="824" y="163" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'Pairwise pqKK' : '两两 pqKK 协商' }}</text>
            <text x="824" y="177" font-size="9.5" class="coast-svg-muted">{{ isEn ? 'Directional MAC keys' : '派生方向认证密钥' }}</text>

            <rect x="814" y="193" width="176" height="39" rx="8" class="coast-svg-step" stroke-width="1" />
            <text x="824" y="209" font-size="10.8" font-weight="650" class="coast-svg-ink">{{ isEn ? 'In-Room SAS' : '房内 SAS 核验' }}</text>
            <text x="824" y="223" font-size="9.5" class="coast-svg-muted">{{ isEn ? '3-group short code' : '3 组短码随时比对' }}</text>

            <rect x="36" y="264" width="310" height="88" rx="12" class="coast-svg-step-hi" stroke-width="1.2" />
            <rect x="52" y="278" width="136" height="20" rx="10" class="coast-svg-badge" />
            <text x="120" y="291.5" text-anchor="middle" font-size="9.2" font-weight="700" class="coast-svg-mono coast-svg-badge-ink">{{ isEn ? 'INNER · HTTP/2' : '内层隧道 · HTTP/2' }}</text>
            <text x="52" y="317" font-size="11.2" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Login · approvals · event streams' : '登录挑战 · 审批 · 事件流' }}</text>
            <text x="52" y="335" font-size="10" class="coast-svg-muted">{{ isEn ? 'MLS setup · chat · media signaling' : '建组握手 · 密文聊天 · 媒体信令' }}</text>

            <rect x="365" y="264" width="310" height="88" rx="12" class="coast-svg-card" stroke-width="1.2" />
            <rect x="381" y="278" width="144" height="20" rx="10" class="coast-svg-teal-bg" stroke-width=".9" />
            <text x="453" y="291.5" text-anchor="middle" font-size="9.2" font-weight="700" class="coast-svg-mono coast-svg-teal">{{ isEn ? 'OUTSIDE · HTTPS' : '隧道外 · 独立 HTTPS' }}</text>
            <text x="381" y="317" font-size="11.2" font-weight="700" class="coast-svg-ink">{{ isEn ? '1 MiB encrypted file chunks' : '大文件 1 MiB 密文分块' }}</text>
            <text x="381" y="335" font-size="10" class="coast-svg-muted">{{ isEn ? 'Ticketed resume · key in chat desc' : '短期票据续传 · 密钥随描述交付' }}</text>

            <rect x="694" y="264" width="310" height="88" rx="12" class="coast-svg-card" stroke-width="1.2" />
            <rect x="710" y="278" width="136" height="20" rx="10" class="coast-svg-amber-bg" stroke-width=".9" />
            <text x="778" y="291.5" text-anchor="middle" font-size="9.2" font-weight="700" class="coast-svg-mono coast-svg-amber">{{ isEn ? 'OUTSIDE · 7882/UDP' : '隧道外 · 7882/UDP' }}</text>
            <text x="710" y="317" font-size="11.2" font-weight="700" class="coast-svg-ink">{{ isEn ? 'Direct audio to LiveKit SFU' : '直连 LiveKit SFU 语音媒体' }}</text>
            <text x="710" y="335" font-size="10" class="coast-svg-muted">{{ isEn ? 'Bypasses Nginx & Go · frame-E2EE' : '不经 Nginx 与 Go · 逐帧加密' }}</text>
          </g>
        </svg>
      </div>

      <figcaption class="coast-captions" aria-live="polite">
        <div v-for="item in captions" :key="item.title">
          <strong>{{ item.title }}</strong>
          <span>{{ item.desc }}</span>
        </div>
      </figcaption>
    </figure>

    <div class="coast-layers">
      <a v-for="layer in layers" :key="layer.id" :href="withBase(layer.href)" class="coast-layer-card">
        <h3>
          <svg v-if="layer.id === 'tunnel'" class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2c3 2 6 3 9 3.5V11c0 5.5-4 9-9 11-5-2-9-5.5-9-11V5.5C6 5 9 4 12 2Z" />
            <path d="m8 12 3 3 5-6" />
          </svg>
          <svg v-else-if="layer.id === 'ratchet'" class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8m0-4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4" />
          </svg>
          <svg v-else-if="layer.id === 'tree'" class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="2.5" />
            <circle cx="6" cy="18" r="2.5" />
            <circle cx="18" cy="18" r="2.5" />
            <path d="M12 7.5V12l-6 3.5M12 12l6 3.5" />
          </svg>
          <svg v-else-if="layer.id === 'voice'" class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 10v4m4-8v12m4-16v20m4-14v8m4-12v16m4-10v4" />
          </svg>
          <svg v-else-if="layer.id === 'deniability'" class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="16" cy="8" r="5.5" />
            <path d="m12 12-8.5 8.5M6 18l2.5 2.5m0-5 2 2" />
          </svg>
          <svg v-else class="coast-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v5h5" />
            <rect x="8.5" y="13.5" width="7" height="5" rx="1.2" />
            <path d="M10 13.5v-1.7a2 2 0 0 1 4 0v1.7" />
          </svg>
          <span>{{ layer.title }}</span>
        </h3>
        <p class="coast-spec">{{ layer.spec }}</p>
        <p class="coast-body">{{ layer.body }}</p>
      </a>
    </div>
  </section>
</template>
