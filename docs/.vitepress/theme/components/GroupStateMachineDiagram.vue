<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Smooth Waiting Room & Admission State Machine' : 'Chirp V6 候场核验、平滑增员与减员重建状态机'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Eligibility Auto-Admission, One-at-a-Time Build & Leave Rebuild' : 'V6 资格自动排队、逐一增员建组与减员即时重建' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 278" class="topology-svg" role="img" :aria-label="isEn ? 'V6 room waiting and group state machine' : 'V6 房间排队与建组状态机'">
        <defs>
          <marker id="gs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="gs-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--doc-danger)" />
          </marker>
        </defs>

        <!-- Active room banner -->
        <rect x="20" y="18" width="720" height="44" rx="7" class="diag-success-box" />
        <text x="380" y="37" text-anchor="middle" class="diag-time-success">
          {{ isEn ? 'Active Members Keep Talking, Chatting & Transferring Uninterrupted While Newcomers Queue & Stage!' : '新人排队与后台预建期间，房内正式成员保持原有活动轮继续通话、聊天、传文件与换钥（绝不中断）' }}
        </text>
        <text x="380" y="53" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Capacity = 10 slots (admitted + waiting). No pre-call SAS gate: eligible devices auto-enter, then verify inside the room.' : '每间房最多 10 名额（含候场）；无需房外先核验，合法设备互报 eligible 即自动排队入房，房内可随时补做 PQ-SAS。' }}
        </text>

        <!-- Waiting & Admission pipeline (4 clean stages) -->
        <rect x="20" y="84" width="160" height="72" rx="8" class="diag-node" />
        <text x="100" y="106" text-anchor="middle" class="diag-node-title">1. checking</text>
        <text x="100" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? '/room/reserve slot' : '预留占 1 名额' }}</text>
        <text x="100" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Verify /status → eligible' : '校验资格并互报 eligible' }}</text>

        <path d="M 180 120 L 208 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="210" y="84" width="160" height="72" rx="8" class="diag-node" />
        <text x="290" y="106" text-anchor="middle" class="diag-node-title">2. queued</text>
        <text x="290" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'All pairs eligible' : '全对通信资格达标' }}</text>
        <text x="290" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'FIFO · 1 add at a time' : '按序逐一调度增员' }}</text>

        <path d="M 370 120 L 398 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="400" y="84" width="166" height="72" rx="8" class="diag-node diag-node-accent" />
        <text x="483" y="106" text-anchor="middle" class="diag-node-title">3. preparing</text>
        <text x="483" y="124" text-anchor="middle" class="diag-node-sub">pqKK → offer → BUILD</text>
        <text x="483" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Pin seen → ready (26B)' : '固定 seen → ready (26B)' }}</text>

        <path d="M 566 120 L 594 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="596" y="84" width="144" height="72" rx="8" class="diag-slot-1" />
        <text x="668" y="106" text-anchor="middle" class="diag-badge-title">4. active</text>
        <text x="668" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Restricted / Verified' : '受限 / 已就绪安全等级' }}</text>
        <text x="668" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Mic ON · In-room SAS' : '默认开麦 · 房内可补验' }}</text>

        <!-- Scheduler rules & Leave rebuild -->
        <rect x="20" y="176" width="352" height="84" rx="7" class="diag-note-box" />
        <text x="36" y="197" class="diag-node-title">{{ isEn ? 'Scheduler Fairness & Local Untrust Boundary' : '调度礼让规则与本地「移除信任」边界' }}</text>
        <text x="36" y="216" class="diag-node-sub">{{ isEn ? '• Max 2 adds/round; >8s before T to start, yields at T−4s.' : '• 每轮最多增员 2 次；距换轮 >8s 才启动，T−4s 让位。' }}</text>
        <text x="36" y="234" class="diag-node-sub">{{ isEn ? '• Blocked/changed identity fails with blocked (stops add).' : '• 仅封禁、撤销或身份冲突才报 blocked 阻断合入。' }}</text>
        <text x="36" y="251" class="diag-node-sub">{{ isEn ? '• Local Untrust lowers room security level without dropping call.' : '• 本地「移除信任」仅降为受限并藏备注，不拆组断麦。' }}</text>

        <rect x="388" y="176" width="352" height="84" rx="7" class="diag-warn-box" />
        <text x="404" y="197" class="diag-time-warn">{{ isEn ? 'Leave, Kick, Revocation or Ban → Immediate Rebuild' : '离房、移出、撤销设备或封禁 → 立即停用旧轮重建' }}</text>
        <text x="404" y="216" class="diag-node-sub">{{ isEn ? '• Zero late-voice grace (0 ms) for departed/revoked peer.' : '• 减员或撤权无任何 1 秒接收宽限，受影响旧轮立刻停用。' }}</text>
        <text x="404" y="234" class="diag-node-sub">{{ isEn ? '• DB trigger queues LiveKit participant cleanup atomically.' : '• SQLite 触发器同事务记入 session_cleanup 清理媒体别名。' }}</text>
        <text x="404" y="251" class="diag-node-sub">{{ isEn ? '• Remaining members build fresh OpenMLS 0x0022 group.' : '• 剩余成员独立按新名单重新建组，原成员看不到后续消息。' }}</text>
      </svg>
    </div>
  </figure>
</template>
