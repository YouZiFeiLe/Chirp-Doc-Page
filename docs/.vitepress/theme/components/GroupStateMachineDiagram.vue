<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Smooth Waiting Room & Admission State Machine' : 'Chirp V6 候场核验、平滑增员与减员重建状态机'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Smooth Waiting Room, One-at-a-Time Admission & Leave Rebuild' : 'V6 候场核验、逐一增员建组与减员即时重建' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 278" class="topology-svg" role="img" :aria-label="isEn ? 'V6 room waiting and group state machine' : 'V6 房间候场与建组状态机'">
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
          {{ isEn ? 'Active Members Keep Talking, Chatting, Transferring Files & Rotating Keys Uninterrupted While Newcomers Wait!' : '新人候场与补验期间，房内正式成员保持原有活动轮继续通话、聊天、传文件与例行换钥（绝不中断）' }}
        </text>
        <text x="380" y="53" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Room capacity = 10 slots total (admitted + waiting combined). Waiting devices receive zero media, chat, or file keys.' : '每间房最多 10 个名额（含候场者）；候场设备在正式转正与切换前无任何语音、聊天或附件权限。' }}
        </text>

        <!-- Waiting & Admission pipeline -->
        <rect x="20" y="84" width="132" height="72" rx="8" class="diag-node" />
        <text x="86" y="106" text-anchor="middle" class="diag-node-title">1. checking</text>
        <text x="86" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? '/room/reserve slot' : '预留占 1 名额' }}</text>
        <text x="86" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? '2s heartbeat (6s TTL)' : '2s 心跳 · 5m 无进展限' }}</text>

        <path d="M 152 120 L 176 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="178" y="84" width="144" height="72" rx="8" class="diag-amber-box" />
        <text x="250" y="106" text-anchor="middle" class="diag-time-amber">2. verification</text>
        <text x="250" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Missing pair runs' : '缺失设备对补做' }}</text>
        <text x="250" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'PQ-SAS (10m) + report' : 'PQ-SAS（10m）并回报' }}</text>

        <path d="M 322 120 L 346 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="348" y="84" width="114" height="72" rx="8" class="diag-node" />
        <text x="405" y="106" text-anchor="middle" class="diag-node-title">3. queued</text>
        <text x="405" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'All pairs trusted' : '全对双向达标' }}</text>
        <text x="405" y="140" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'FIFO · 1 add/time' : '按序逐一调度' }}</text>

        <path d="M 462 120 L 486 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="488" y="84" width="132" height="72" rx="8" class="diag-node diag-node-accent" />
        <text x="554" y="106" text-anchor="middle" class="diag-node-title">4. preparing</text>
        <text x="554" y="124" text-anchor="middle" class="diag-node-sub">pqKK → offer →</text>
        <text x="554" y="140" text-anchor="middle" class="diag-node-sub">publish → ready</text>

        <path d="M 620 120 L 644 120" class="diag-line-brand" marker-end="url(#gs-arrow)" />

        <rect x="646" y="84" width="94" height="72" rx="8" class="diag-slot-1" />
        <text x="693" y="106" text-anchor="middle" class="diag-badge-title">5. active</text>
        <text x="693" y="124" text-anchor="middle" class="diag-node-sub">accept →</text>
        <text x="693" y="140" text-anchor="middle" class="diag-node-sub">switch → 3s</text>

        <!-- Scheduler rules & Leave rebuild -->
        <rect x="20" y="176" width="352" height="84" rx="7" class="diag-note-box" />
        <text x="36" y="197" class="diag-node-title">{{ isEn ? 'Scheduler Fairness (Max 2 Adds / Round)' : '调度礼让规则（每活动轮最多增员 2 次）' }}</text>
        <text x="36" y="216" class="diag-node-sub">{{ isEn ? '• Starts add only if >8s remain before next rotation T.' : '• 距下一次换轮时刻 T 超过 8 秒才启动增员，最多至 T−4s 让位。' }}</text>
        <text x="36" y="234" class="diag-node-sub">{{ isEn ? '• 8s stall yields back to scheduled same-roster rotation.' : '• 若连续 8 秒无握手/建组进展，则优先完成原名单换钥。' }}</text>
        <text x="36" y="251" class="diag-node-sub">{{ isEn ? '• Add fails/aborts → original call continues intact.' : '• 增员失败或撤回时，原成员通话不受影响。' }}</text>

        <rect x="388" y="176" width="352" height="84" rx="7" class="diag-warn-box" />
        <text x="404" y="197" class="diag-time-warn">{{ isEn ? 'Leave, Kick, Untrust or Revocation → Immediate Rebuild' : '离房、移出、移除信任或撤权 → 立即停用旧轮重建' }}</text>
        <text x="404" y="216" class="diag-node-sub">{{ isEn ? '• Zero late-voice grace (0 ms) for departed/revoked peer.' : '• 减员或撤权无任何 1 秒接收宽限，受影响旧轮立刻停用。' }}</text>
        <text x="404" y="234" class="diag-node-sub">{{ isEn ? '• DB trigger queues LiveKit participant cleanup atomically.' : '• SQLite 触发器同事务记入 session_cleanup 清理媒体别名。' }}</text>
        <text x="404" y="251" class="diag-node-sub">{{ isEn ? '• Remaining members build fresh OpenMLS 0x0022 group.' : '• 剩余成员独立按新名单重新建组，原成员看不到后续消息。' }}</text>
      </svg>
    </div>
  </figure>
</template>
