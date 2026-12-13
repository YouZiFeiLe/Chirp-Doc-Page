<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Cross-Platform Client Architecture & Shared PQC Core' : 'Chirp V6 四端客户端架构与共享后量子密码内核'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Cross-Platform Native Clients & Shared Post-Quantum Rust Core' : 'V6 原生客户端平台层分工与共享后量子 Rust 核心' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 338" class="topology-svg" role="img" :aria-label="isEn ? 'V6 cross-platform client architecture' : 'V6 跨平台客户端架构'">
        <text x="20" y="22" class="diag-section-label">
          {{ isEn ? '1. Platform-Native UI, OS Key Vault & Media Integration (Salt v1.0.1 Visual Identity)' : '1. 平台原生界面、本地密钥库与音频集成（统一采用海盐 Salt v1.0.1 视觉规范）' }}
        </text>

        <rect x="20" y="34" width="228" height="106" rx="8" class="diag-node diag-node-accent" />
        <text x="134" y="55" text-anchor="middle" class="diag-node-title">Apple (iOS / macOS 27+)</text>
        <text x="134" y="73" text-anchor="middle" class="diag-node-sub">Swift 6 · SwiftUI · Salt Theme</text>
        <text x="134" y="89" text-anchor="middle" class="diag-node-sub">Non-Sync Keychain (userPresence)</text>
        <text x="134" y="105" text-anchor="middle" class="diag-node-sub">LiveKit Swift 2.21.0 (5 patches)</text>
        <text x="134" y="121" text-anchor="middle" class="diag-node-sub">ChirpVoiceReceiver.mm · RNNoise 0.2</text>
        <text x="134" y="135" text-anchor="middle" class="diag-time-success">{{ isEn ? 'V6 Primary Reference' : 'V6 基准参考实现' }}</text>

        <rect x="266" y="34" width="228" height="106" rx="8" class="diag-node diag-node-accent" />
        <text x="380" y="55" text-anchor="middle" class="diag-node-title">Android (15+ / API 35–37)</text>
        <text x="380" y="73" text-anchor="middle" class="diag-node-sub">Kotlin · Jetpack Compose M3</text>
        <text x="380" y="89" text-anchor="middle" class="diag-node-sub">Android Keystore (IdentityVault)</text>
        <text x="380" y="105" text-anchor="middle" class="diag-node-sub">Core-Telecom · LiveKit 2.31.0 patch</text>
        <text x="380" y="121" text-anchor="middle" class="diag-node-sub">libchirp_mls.so (JNI) + libchirp_audio</text>
        <text x="380" y="135" text-anchor="middle" class="diag-time">{{ isEn ? 'V6 Integrated (Device QA)' : '已接入 V6（实机复测中）' }}</text>

        <rect x="512" y="34" width="228" height="106" rx="8" class="diag-node diag-node-accent" />
        <text x="626" y="55" text-anchor="middle" class="diag-node-title">Windows (10 1809+ / Win11 x64)</text>
        <text x="626" y="73" text-anchor="middle" class="diag-node-sub">.NET 11 · WinUI 3 (Chirp.exe)</text>
        <text x="626" y="89" text-anchor="middle" class="diag-node-sub">DPAPI + Optional Windows Hello</text>
        <text x="626" y="105" text-anchor="middle" class="diag-node-sub">Go IPC Child (Chirp.Protocol.exe)</text>
        <text x="626" y="121" text-anchor="middle" class="diag-node-sub">WASAPI · Sonora AEC3 + RNNoise</text>
        <text x="626" y="135" text-anchor="middle" class="diag-time">{{ isEn ? 'V6 Integrated (Native QA)' : '已接入 V6（原生复测中）' }}</text>

        <path d="M 134 140 L 134 168" class="diag-line-brand" />
        <path d="M 380 140 L 380 168" class="diag-line-brand" />
        <path d="M 626 140 L 626 168" class="diag-line-brand" />

        <rect x="20" y="168" width="720" height="92" rx="8" class="diag-group" />
        <text x="380" y="189" text-anchor="middle" class="diag-group-title">
          {{ isEn ? '2. Single-Source-of-Truth Rust PQC Core (Client/apple/MLS/native · CHIRP_FRAME_ABI = 2)' : '2. 四端共用单一真相源：Rust 后量子核心（Client/apple/MLS/native · CHIRP_FRAME_ABI = 2）' }}
        </text>

        <rect x="34" y="200" width="166" height="48" rx="6" class="diag-slot-1" />
        <text x="117" y="218" text-anchor="middle" class="diag-badge-title">OpenMLS 0x0022</text>
        <text x="117" y="233" text-anchor="middle" class="diag-node-sub">ML-KEM-1024 · ML-DSA-87</text>
        <text x="117" y="244" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'pqKK · PQ-SAS · Zeroize' : 'pqKK · PQ-SAS · 零化清理' }}</text>

        <rect x="210" y="200" width="166" height="48" rx="6" class="diag-node" />
        <text x="293" y="218" text-anchor="middle" class="diag-node-title">rustls PQ TLS 1.3</text>
        <text x="293" y="233" text-anchor="middle" class="diag-node-sub">0x1302 · 0x0202 · 0x0906</text>
        <text x="293" y="244" text-anchor="middle" class="diag-node-sub">48B Exporter · CBOR/COSE</text>

        <rect x="386" y="200" width="166" height="48" rx="6" class="diag-node" />
        <text x="469" y="218" text-anchor="middle" class="diag-node-title">chirp-voice-tree-v1</text>
        <text x="469" y="233" text-anchor="middle" class="diag-node-sub">{{ isEn ? '16-level binary key tree' : '16 层语音二叉密钥树' }}</text>
        <text x="469" y="244" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Sleep-aware clock · FFI' : '计入休眠连续时钟 · C ABI' }}</text>

        <rect x="562" y="200" width="164" height="48" rx="6" class="diag-amber-box" />
        <text x="644" y="218" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Shared Brand & Copy' : '共享视觉与本地化' }}</text>
        <text x="644" y="233" text-anchor="middle" class="diag-node-sub">ChirpTidePanorama (2172×724)</text>
        <text x="644" y="244" text-anchor="middle" class="diag-node-sub">Errors.strings · Vectors</text>

        <path d="M 380 260 L 380 280" class="diag-line-muted" />
        <rect x="20" y="280" width="720" height="44" rx="7" class="diag-storage" />
        <text x="380" y="300" text-anchor="middle" class="diag-node-title">
          {{ isEn ? 'Unified V6 Go 1.27.5 Gateway (Schema 101) + LiveKit v1.13.11 SFU' : '统一对接 Chirp V6 Go 1.27.5 网关（SQLite Schema 101）与 LiveKit v1.13.11 SFU' }}
        </text>
        <text x="380" y="316" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Shared cross-language vectors: v6.cbor · nist.cbor · attachment.cbor · voice-frame-ratchet/state JSON · smooth-join JSON' : '全端共用跨语言二进制向量：v6.cbor · nist.cbor · attachment.cbor · 语音帧/状态 JSON · 平滑入房样例' }}
        </text>
      </svg>
    </div>
  </figure>
</template>
