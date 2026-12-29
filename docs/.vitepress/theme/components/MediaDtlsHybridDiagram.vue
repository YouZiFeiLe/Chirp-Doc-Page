<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const platform = ref<'apple' | 'android' | 'windows'>('apple')

const info = computed(() => {
  if (platform.value === 'apple') {
    return isEn.value
      ? {
          sdkTitle: 'Apple Client (macOS / iOS)',
          sdkLine1: 'LiveKit Swift 2.21.0 · FFI 0.20.0',
          sdkLine2: 'WebRTC 150.7871.10 (default groups)',
          sdkLine3: 'Prefers X25519MLKEM768; allows X25519',
          header: 'Chirp-Media-SDK: swift',
          lkEnum: 'ClientInfo.SWIFT · Proto 16',
          caption:
            'Apple (HTTP2.swift) attaches Chirp-Media-SDK: swift on /room/signal inside the PQ tunnel. Go maps it to ClientInfo.SWIFT (stripping the raw header), so LiveKit 1.14.1 answers as DTLS server and negotiates DTLS 1.3 (0xFEFC) + X25519MLKEM768 (0x11ec), with X25519 fallback.',
        }
      : {
          sdkTitle: 'Apple 客户端（macOS / iOS）',
          sdkLine1: 'LiveKit Swift 2.21.0 · FFI 0.20.0',
          sdkLine2: 'WebRTC 150.7871.10（默认选组）',
          sdkLine3: '优先 X25519MLKEM768 · 兼容 X25519',
          header: 'Chirp-Media-SDK: swift',
          lkEnum: 'ClientInfo.SWIFT · 协议 16',
          caption:
            'Apple 端（HTTP2.swift）在隧道内 /room/signal 携带 Chirp-Media-SDK: swift。Go 网关校验后映射为 ClientInfo.SWIFT（不转发原始头），让 LiveKit 1.14.1 担任 DTLS 服务端，优先协商 DTLS 1.3（0xFEFC）+ X25519MLKEM768（0x11ec），同时保留 X25519 兼容。',
        }
  }
  if (platform.value === 'android') {
    return isEn.value
      ? {
          sdkTitle: 'Android Client (API 35–37)',
          sdkLine1: 'LiveKit Android 2.32.0 · FFI 0.20.0',
          sdkLine2: 'WebRTC 150.7871.10 (hybrid default)',
          sdkLine3: 'Prefers X25519MLKEM768; allows X25519',
          header: 'Chirp-Media-SDK: android',
          lkEnum: 'ClientInfo.ANDROID · Proto 16',
          caption:
            'Android (ChirpHttp.kt) attaches Chirp-Media-SDK: android on /room/signal. Go maps it to ClientInfo.ANDROID with Protocol 16 (with or without initial offer), enabling LiveKit 1.14.1 as DTLS server to select DTLS 1.3 + X25519MLKEM768 (1120B server share).',
        }
      : {
          sdkTitle: 'Android 客户端（API 35–37）',
          sdkLine1: 'LiveKit Android 2.32.0 · FFI 0.20.0',
          sdkLine2: 'WebRTC 150.7871.10（默认混合组）',
          sdkLine3: '优先 X25519MLKEM768 · 兼容 X25519',
          header: 'Chirp-Media-SDK: android',
          lkEnum: 'ClientInfo.ANDROID · 协议 16',
          caption:
            'Android 端（ChirpHttp.kt）在 /room/signal 携带 Chirp-Media-SDK: android。无论首帧是否带 offer，Go 网关均映射为 ClientInfo.ANDROID 与协议 16，LiveKit 1.14.1 作为 DTLS 服务端优先选中 DTLS 1.3 + X25519MLKEM768（1120 字节服务端份额）。',
        }
  }
  return isEn.value
    ? {
        sdkTitle: 'Windows Protocol Process (x64)',
        sdkLine1: 'Private LiveKit Go v2.20.1 · WebRTC v4.2.30',
        sdkLine2: 'Pion DTLS v4.0.4 (dtls.sum pinned)',
        sdkLine3: 'Order: X25519MLKEM768 → X25519 → P-256/384',
        header: 'Chirp-Media-SDK: windows',
        lkEnum: 'ClientInfo.GO · Proto 16',
        caption:
          'Windows (engine/signal.go) attaches Chirp-Media-SDK: windows, mapped by Go to ClientInfo.GO. Its private Pion DTLS v4.0.4 build initiates DTLS 1.3 against LiveKit 1.14.1, preferring X25519MLKEM768 while preserving classical X25519 peer interoperability.',
      }
    : {
        sdkTitle: 'Windows 协议进程（x64）',
        sdkLine1: '私有 LiveKit Go v2.20.1 · WebRTC v4.2.30',
        sdkLine2: '接入 Pion DTLS v4.0.4（dtls.sum 锁定）',
        sdkLine3: '偏好：X25519MLKEM768 → X25519 → P-256/384',
        header: 'Chirp-Media-SDK: windows',
        lkEnum: 'ClientInfo.GO · 协议 16',
        caption:
          'Windows 协议进程（engine/signal.go）发送 Chirp-Media-SDK: windows，由网关映射为 ClientInfo.GO。私有构建接入 Pion DTLS v4.0.4，主动向 LiveKit 1.14.1 发起 DTLS 1.3 握手并优先协商 X25519MLKEM768，同时兼容仅支持 X25519 的对端。',
      }
})
</script>

<template>
  <figure
    class="diagram-card"
    :aria-label="isEn ? 'Chirp V6 WebRTC DTLS 1.3 Hybrid Post-Quantum Handshake Diagram' : 'Chirp V6 WebRTC DTLS 1.3 混合后量子密钥交换原理图'"
  >
    <div class="diagram-header">
      <div class="diagram-title">
        {{ isEn ? 'WebRTC Media Transport: DTLS 1.3 Hybrid PQ (X25519MLKEM768) & E2EE Layering' : 'WebRTC 媒体传输：DTLS 1.3 混合后量子协商（X25519MLKEM768）与端到端分层' }}
      </div>
      <div class="diagram-tabs" role="tablist" :aria-label="isEn ? 'Select client platform' : '选择客户端平台'">
        <button type="button" role="tab" :aria-selected="platform === 'apple'" :class="['diagram-tab', { active: platform === 'apple' }]" @click="platform = 'apple'">
          Apple · swift
        </button>
        <button type="button" role="tab" :aria-selected="platform === 'android'" :class="['diagram-tab', { active: platform === 'android' }]" @click="platform = 'android'">
          Android · android
        </button>
        <button type="button" role="tab" :aria-selected="platform === 'windows'" :class="['diagram-tab', { active: platform === 'windows' }]" @click="platform = 'windows'">
          Windows · windows
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <svg
        viewBox="0 0 760 284"
        class="topology-svg"
        role="img"
        :aria-label="isEn ? 'Three-platform DTLS 1.3 X25519MLKEM768 media handshake flow' : '三端 DTLS 1.3 X25519MLKEM768 媒体握手流程'"
      >
        <defs>
          <marker id="dtls-arrow-brand" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="dtls-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-2)" />
          </marker>
        </defs>

        <!-- Layer 1: Signaling hint through PQ Tunnel -->
        <text x="20" y="20" class="diag-section-label">
          {{ isEn ? '1. Control Plane: Media SDK Hint inside Inner ML-KEM-1024 PQ Tunnel (Signaling Only, Never Grants Access)' : '1. 控制面：内层 ML-KEM-1024 后量子隧道透传媒体标记（仅用于协商角色，不参与鉴权）' }}
        </text>

        <rect x="20" y="32" width="222" height="92" rx="8" class="diag-node diag-node-accent" />
        <text x="131" y="53" text-anchor="middle" class="diag-node-title">{{ info.sdkTitle }}</text>
        <text x="131" y="71" text-anchor="middle" class="diag-node-sub">{{ info.sdkLine1 }}</text>
        <text x="131" y="87" text-anchor="middle" class="diag-node-sub">{{ info.sdkLine2 }}</text>
        <text x="131" y="103" text-anchor="middle" class="diag-node-sub">{{ info.sdkLine3 }}</text>
        <text x="131" y="118" text-anchor="middle" class="diag-time">{{ isEn ? 'DTLS Role: Client' : 'DTLS 角色：客户端' }}</text>

        <path d="M 242 66 L 288 66" class="diag-line-brand" marker-end="url(#dtls-arrow-brand)" />
        <text x="265" y="54" text-anchor="middle" class="diag-edge-label">/room/signal</text>

        <rect x="290" y="32" width="206" height="92" rx="8" class="diag-node" />
        <text x="393" y="53" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Go Gateway (signal.go)' : 'Go 网关（signal.go）' }}</text>
        <text x="393" y="71" text-anchor="middle" class="diag-edge-label-strong">{{ info.header }}</text>
        <text x="393" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1 lowercase value; invalid → 400' : '仅收单个小写值，非法返回 400' }}</text>
        <text x="393" y="103" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Strips raw header · maps JoinReq' : '剥离原头 · 映射入房 ClientInfo' }}</text>
        <text x="393" y="118" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Omitted → ClientInfo.UNKNOWN' : '省略时保留 ClientInfo.UNKNOWN' }}</text>

        <path d="M 496 66 L 542 66" class="diag-line-brand" marker-end="url(#dtls-arrow-brand)" />
        <text x="519" y="54" text-anchor="middle" class="diag-edge-label">7880 /rtc/v1</text>

        <rect x="544" y="32" width="196" height="92" rx="8" class="diag-slot-1" />
        <text x="642" y="53" text-anchor="middle" class="diag-badge-title">LiveKit Server 1.14.1</text>
        <text x="642" y="71" text-anchor="middle" class="diag-node-sub">{{ info.lkEnum }}</text>
        <text x="642" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Recognizes SDK → DTLS Server' : '识别 SDK → 担任 DTLS 服务端' }}</text>
        <text x="642" y="103" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Prefers X25519MLKEM768' : '优先选择 X25519MLKEM768' }}</text>
        <text x="642" y="118" text-anchor="middle" class="diag-time-success">{{ isEn ? 'DTLS Role: Server' : 'DTLS 角色：服务端' }}</text>

        <!-- Layer 2: Direct UDP 7882 DTLS 1.3 handshake -->
        <text x="20" y="148" class="diag-section-label">
          {{ isEn ? '2. Direct Media Hop (7882/UDP): DTLS 1.3 Hybrid PQ Key Exchange (RFC 9147 + RFC 10024)' : '2. 直连媒体通道（7882/UDP）：DTLS 1.3 混合后量子握手（RFC 9147 + RFC 10024）' }}
        </text>

        <rect x="20" y="158" width="720" height="52" rx="8" class="diag-success-box" />
        <text x="380" y="179" text-anchor="middle" class="diag-time-success">
          {{ isEn ? 'Client ⇄ LiveKit 1.14.1 · DTLS 1.3 (0xFEFC) · Group X25519MLKEM768 (0x11ec · 1120B Server Share) → SRTP' : '客户端 ⇄ LiveKit 1.14.1 · DTLS 1.3（0xFEFC）· 协商组 X25519MLKEM768（0x11ec · 1120 字节服务端份额）→ SRTP' }}
        </text>
        <text x="380" y="198" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Protects the Client ⇄ SFU transport hop against harvest-now-decrypt-later; retains classical X25519 fallback for legacy peers' : '保护 客户端 ⇄ SFU 传输段抵御「先截获后解密」，同时保留普通 X25519 兼容旧对端' }}
        </text>

        <!-- Layer 3: Independent E2EE Voice Layer -->
        <rect x="20" y="222" width="720" height="48" rx="8" class="diag-amber-box" />
        <text x="380" y="242" text-anchor="middle" class="diag-time-amber">
          {{ isEn ? '3. Independent End-to-End Voice Layer Above DTLS-SRTP: OpenMLS 0x0022 + 16-Layer Binary Voice Tree (AES-256-GCM)' : '3. 独立于 DTLS-SRTP 之上的端到端加密层：OpenMLS 0x0022 + 16 层逐帧语音树（AES-256-GCM）' }}
        </text>
        <text x="380" y="260" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Audio frame encryption is enforced regardless of negotiated DTLS group — LiveKit SFU still holds zero room audio keys' : '音频帧加密与 DTLS 选组完全解耦——无论协商何种传输组，LiveKit SFU 始终不持有任何房间语音密钥' }}
        </text>
      </svg>
    </div>

    <figcaption class="diagram-caption">
      {{ info.caption }}
    </figcaption>
  </figure>
</template>
