<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Voice Capture, Processing & Per-Frame Ratchet Pipeline' : 'Chirp V6 客户端音频采集、处理与逐帧密钥树加密流水线'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Voice Capture, AEC/RNNoise, Opus & Per-Frame Binary Tree Pipeline' : 'V6 语音采集、回声降噪、Opus 与逐帧二叉密钥树流水线' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 206" class="topology-svg" role="img" :aria-label="isEn ? 'V6 audio pipeline' : 'V6 音频处理流水线'">
        <defs>
          <marker id="aud-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
        </defs>

        <rect x="14" y="24" width="118" height="96" rx="8" class="diag-node" />
        <text x="73" y="48" text-anchor="middle" class="diag-node-title">{{ isEn ? '1. Mic & Capture Ts' : '1. 采集与时间戳' }}</text>
        <text x="73" y="67" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Mic ON on join (+300ms hold)' : '入房默认开麦（降级暂挡）' }}</text>
        <text x="73" y="83" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Tracks earliest PCM' : '标记最早采集轮次' }}</text>
        <text x="73" y="99" text-anchor="middle" class="diag-node-sub">Apple / Android</text>
        <text x="73" y="113" text-anchor="middle" class="diag-node-sub">Windows WASAPI</text>

        <path d="M 132 72 L 148 72" class="diag-line-brand" marker-end="url(#aud-arrow)" />

        <rect x="150" y="24" width="142" height="96" rx="8" class="diag-node diag-node-accent" />
        <text x="221" y="48" text-anchor="middle" class="diag-node-title">{{ isEn ? '2. AEC + RNNoise' : '2. 回声消除与降噪' }}</text>
        <text x="221" y="67" text-anchor="middle" class="diag-node-sub">{{ isEn ? '3 selectable presets' : '3 档预设自由切换' }}</text>
        <text x="221" y="83" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'RNNoise 0.2 bundled' : '内置 RNNoise 0.2 模型' }}</text>
        <text x="221" y="99" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Win: Sonora AEC3+AGC2' : 'Win: Sonora AEC3+AGC2' }}</text>
        <text x="221" y="113" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'VAD off (−45 dBFS def)' : 'VAD 默认关闭（−45 dBFS）' }}</text>

        <path d="M 292 72 L 308 72" class="diag-line-brand" marker-end="url(#aud-arrow)" />

        <rect x="310" y="24" width="136" height="96" rx="8" class="diag-node diag-node-accent" />
        <text x="378" y="48" text-anchor="middle" class="diag-node-title">{{ isEn ? '3. Opus + Voice Tree' : '3. Opus + 逐帧树' }}</text>
        <text x="378" y="67" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Opus (ptime:10, no RED)' : '纯 Opus（禁用 RED）' }}</text>
        <text x="378" y="83" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1 leaf key / frame' : '每帧消耗 1 把叶密钥' }}</text>
        <text x="378" y="99" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'AES-256-GCM (+30B)' : 'AES-256-GCM（+30 字节）' }}</text>
        <text x="378" y="113" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Max 1100B wire frame' : '上行上限 1100 字节' }}</text>

        <path d="M 446 72 L 462 72" class="diag-line-brand" marker-end="url(#aud-arrow)" />

        <rect x="464" y="24" width="134" height="96" rx="8" class="diag-slot-1" />
        <text x="531" y="48" text-anchor="middle" class="diag-badge-title">{{ isEn ? '4. LiveKit 1.14.1' : '4. LiveKit 1.14.1' }}</text>
        <text x="531" y="67" text-anchor="middle" class="diag-node-sub">{{ isEn ? '7882/UDP · DTLS 1.3 PQ' : '7882/UDP · DTLS 1.3 后量子' }}</text>
        <text x="531" y="83" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'TOC visible & authed' : '首字节 TOC 公开但受认证' }}</text>
        <text x="531" y="99" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No SFU key access' : 'SFU 无房间解密密钥' }}</text>
        <text x="531" y="113" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Manual track subscribe' : '按名单手动订阅音轨' }}</text>

        <path d="M 598 72 L 614 72" class="diag-line-brand" marker-end="url(#aud-arrow)" />

        <rect x="616" y="24" width="130" height="96" rx="8" class="diag-success-box" />
        <text x="681" y="48" text-anchor="middle" class="diag-time-success">{{ isEn ? '5. Auth & Playback' : '5. 验帧与播放' }}</text>
        <text x="681" y="67" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Check track binding' : '核对音轨绑定与轮次' }}</text>
        <text x="681" y="83" text-anchor="middle" class="diag-node-sub">{{ isEn ? '32-slot / 500ms OOO' : '32 槽 / 500ms 乱序窗' }}</text>
        <text x="681" y="99" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'valid_source round check' : '逐帧核验源轮与许可' }}</text>
        <text x="681" y="113" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Per-peer vol 0–200%' : '成员音量 0%～200%' }}</text>

        <rect x="14" y="138" width="732" height="50" rx="6" class="diag-note-box" />
        <text x="380" y="159" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Wire layout: TOC (1B) || AES-256-GCM Ciphertext (N−1) || Tag (16B) || Frame Index U16 (2B) || Random Nonce (12B)' : '语音帧布局：Opus 首字节 TOC (1B) || AES-256-GCM 密文 (N−1) || 认证标签 (16B) || 帧号 U16 (2B) || 随机 Nonce (12B)' }}
        </text>
        <text x="380" y="177" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Forced frame encryption (sframeRequireFrameEncryption) prevents plaintext fallback; audio captured before a rotation is never re-encrypted under a new round.' : '强制帧保护（sframeRequireFrameEncryption）杜绝明文回退；换轮前采集的旧音频绝不会改用新轮密钥补发。' }}
        </text>
      </svg>
    </div>
  </figure>
</template>
