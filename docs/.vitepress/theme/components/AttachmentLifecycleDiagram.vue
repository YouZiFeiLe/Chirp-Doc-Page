<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Attachment Lifecycle & Dual-Layer Chunking' : 'Chirp V6 房间附件状态流转与双层分块加密图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Attachment Lifecycle (15-Min Total TTL) & Dual-Layer Encryption/Chunking' : 'V6 房间附件生命周期（总限时 15 分钟）与双层加密分块' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 330" class="topology-svg" role="img" :aria-label="isEn ? 'V6 attachment state machine and encryption chunks' : 'V6 附件状态机与加密分块'">
        <defs>
          <marker id="att-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="att-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-text-2)" />
          </marker>
        </defs>

        <text x="20" y="26" class="diag-section-label">
          {{ isEn ? '1. Server Transfer State Machine (Single 15-Minute TTL From /files/reserve)' : '1. 服务端传输状态机（自首次 /files/reserve 起总限时 15 分钟，续传/完成不延期）' }}
        </text>

        <rect x="20" y="44" width="112" height="46" rx="7" class="diag-node" />
        <text x="76" y="64" text-anchor="middle" class="diag-node-title">reserved</text>
        <text x="76" y="80" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Admitted roster fixed' : '锁定原正式名单' }}</text>

        <path d="M 132 67 L 170 67" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="172" y="44" width="124" height="46" rx="7" class="diag-node diag-node-accent" />
        <text x="234" y="64" text-anchor="middle" class="diag-node-title">uploading</text>
        <text x="234" y="80" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1 MiB PUT w/ ticket' : '凭票顺序 PUT 1 MiB' }}</text>

        <path d="M 234 90 L 234 114" class="diag-line-muted" marker-end="url(#att-arrow-muted)" />
        <rect x="172" y="116" width="124" height="42" rx="7" class="diag-storage" />
        <text x="234" y="135" text-anchor="middle" class="diag-node-title">paused</text>
        <text x="234" y="149" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Manual or ~30s idle' : '手动或约 30s 无更新' }}</text>

        <path d="M 296 67 L 344 67" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="346" y="44" width="134" height="46" rx="7" class="diag-node diag-node-accent" />
        <text x="413" y="64" text-anchor="middle" class="diag-node-title">completed</text>
        <text x="413" y="80" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'SHA-384 ok, GET open' : '校验完成，开放凭票下载' }}</text>

        <path d="M 480 67 L 528 67" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="530" y="44" width="210" height="46" rx="7" class="diag-slot-1" />
        <text x="635" y="64" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'delivered (Terminal)' : 'delivered（终态）' }}</text>
        <text x="635" y="80" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No pending left → wipe temp' : '无等待项 → 清理密文与票据' }}</text>

        <rect x="346" y="116" width="194" height="42" rx="7" class="diag-warn-box" />
        <text x="443" y="135" text-anchor="middle" class="diag-time-warn">cancelled / expired</text>
        <text x="443" y="149" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Cancel before complete or 15m TTL' : '完成前取消、发送者离房或到期' }}</text>

        <path d="M 296 137 L 344 137" class="diag-line-muted" marker-end="url(#att-arrow-muted)" />
        <path d="M 413 90 L 413 114" class="diag-line-muted" marker-end="url(#att-arrow-muted)" />

        <line x1="20" y1="176" x2="740" y2="176" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />

        <text x="20" y="200" class="diag-section-label">
          {{ isEn ? '2. Dual-Path Confidentiality: Key & Thumbnail in Chat Descriptor vs. Ciphertext Chunks Over Outer HTTPS' : '2. 双通道分离：文件密钥与缩略图随类型 1 聊天包送达，密文块凭单次票据走外层 HTTPS' }}
        </text>

        <rect x="20" y="216" width="150" height="92" rx="7" class="diag-node" />
        <text x="95" y="238" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Raw File (0–100 MiB)' : '原始文件（0～100 MiB）' }}</text>
        <text x="95" y="256" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Random 32B file key' : '每文件独立随机 32B 密钥' }}</text>
        <text x="95" y="272" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'HKDF thumb key (≤6 KiB)' : 'HKDF 派生缩略图密钥(≤6 KiB)' }}</text>
        <text x="95" y="288" text-anchor="middle" class="diag-node-sub">{{ isEn ? '≤20 MiB image preview' : '≤20 MiB 图片支持预览' }}</text>

        <path d="M 170 262 L 198 262" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="200" y="216" width="194" height="92" rx="7" class="diag-node diag-node-accent" />
        <text x="297" y="238" text-anchor="middle" class="diag-node-title">{{ isEn ? '256 KiB AES-256-GCM Records' : '256 KiB AES-256-GCM 记录' }}</text>
        <text x="297" y="256" text-anchor="middle" class="diag-node-sub">nonce = 0x00000000 || U64(i)</text>
        <text x="297" y="272" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'AAD binds sid, session, roster,' : 'AAD 绑定站点、场次、名单摘要、' }}</text>
        <text x="297" y="288" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'file_id, size & index (+16B tag)' : '文件 ID、明文总长与序号（+16B 标签）' }}</text>

        <path d="M 394 262 L 422 262" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="424" y="216" width="154" height="92" rx="7" class="diag-node" />
        <text x="501" y="238" text-anchor="middle" class="diag-node-title">{{ isEn ? '1 MiB HTTPS Chunks' : '1 MiB 外层 HTTPS 分块' }}</text>
        <text x="501" y="256" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1-use HMAC Bearer ticket' : '单次消耗 HMAC Bearer 票据' }}</text>
        <text x="501" y="272" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Range 206 resume (128/64K)' : '支持 Range 206 断点续传' }}</text>
        <text x="501" y="288" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Go rechecks every 64 KiB' : 'Go 每 64 KiB 复查原准入' }}</text>

        <path d="M 578 262 L 606 262" class="diag-line-brand" marker-end="url(#att-arrow)" />

        <rect x="608" y="216" width="132" height="92" rx="7" class="diag-success-box" />
        <text x="674" y="238" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Verify & Save' : '验算缓存与另存' }}</text>
        <text x="674" y="256" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Chunk & full SHA-384' : '核对分块与全量 SHA-384' }}</text>
        <text x="674" y="272" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Every record GCM tag' : '逐条校验 GCM 认证标签' }}</text>
        <text x="674" y="288" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'POST /files/received' : '离房前须点保存到文件夹' }}</text>
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        Example: a 1 MiB file produces 4 encrypted records (1,048,640 bytes total) split into 2 outer HTTPS chunks (1,048,576 B + 64 B). Ongoing transfers survive routine 60s room rotations without re-encrypting, while latecomers never receive the original key descriptor.
      </template>
      <template v-else>
        示例：正好 1 MiB 的原件经加密得到 4 条记录共 1,048,640 字节，外层网络分 2 块传输（1,048,576 B + 64 B）。跨过例行 60 秒换轮时原名单仍可续传，后续入房的新人不会拿到原文件密钥。
      </template>
    </figcaption>
  </figure>
</template>
