<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const tab = ref<'security' | 'rotation'>('security')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Room Security v1 & Seamless Same-Roster Rotation' : 'Chirp V6 房间安全等级与同名单无感换钥原理图'">
    <div class="diagram-header">
      <div class="diagram-title">
        {{ isEn ? 'Room Security (chirp-room-security-v1) & Seamless Rotation (chirp-voice-tree-v2)' : '房间安全等级（chirp-room-security-v1）与同名单无感换钥（chirp-voice-tree-v2）' }}
      </div>
      <div class="diagram-tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'security'" :class="['diagram-tab', { active: tab === 'security' }]" @click="tab = 'security'">
          {{ isEn ? 'TOFU Auto-Join & Security Levels' : '首次固定与房间安全等级' }}
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'rotation'" :class="['diagram-tab', { active: tab === 'rotation' }]" @click="tab = 'rotation'">
          {{ isEn ? 'Seamless Same-Roster Rotation' : '同名单无感换钥交接' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <svg v-if="tab === 'security'" viewBox="0 0 760 318" class="topology-svg" role="img" :aria-label="isEn ? 'TOFU auto-admission and in-room security levels' : '首次固定自动入房与房内安全等级流转'">
        <defs>
          <marker id="rs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="rs-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--doc-success)" />
          </marker>
          <marker id="rs-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--doc-warning)" />
          </marker>
        </defs>

        <text x="20" y="22" class="diag-section-label">
          {{ isEn ? '1. Auto-Admission by Eligibility (No Pre-Call Friend Add Required) & Trust-on-First-Build' : '1. 按双向通信资格自动入房（无需先加好友）与建组通过后首次固定（TOFU）' }}
        </text>

        <rect x="20" y="34" width="160" height="68" rx="8" class="diag-node" />
        <text x="100" y="54" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Check Eligibility' : '双向资格检查' }}</text>
        <text x="100" y="71" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Valid /status + no ban' : '有效授权 · 无封禁撤销' }}</text>
        <text x="100" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Report eligible' : '互报 eligible 即可排队' }}</text>

        <path d="M 180 68 L 208 68" class="diag-line-brand" marker-end="url(#rs-arrow)" />

        <rect x="210" y="34" width="174" height="68" rx="8" class="diag-node diag-node-accent" />
        <text x="297" y="54" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Pin After Local BUILD' : '本地建组通过后固定' }}</text>
        <text x="297" y="71" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Save 48B root_hash +' : '批量写入 48B 账号根摘要' }}</text>
        <text x="297" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'cert_hash (state: seen)' : '与设备指纹（状态：seen）' }}</text>

        <path d="M 384 68 L 412 68" class="diag-line-brand" marker-end="url(#rs-arrow)" />

        <rect x="414" y="34" width="154" height="68" rx="8" class="diag-amber-box" />
        <text x="491" y="54" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Restricted (0/1)' : '安全等级受限' }}</text>
        <text x="491" y="71" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'E2EE active · can talk' : '已端到端加密，可先通话' }}</text>
        <text x="491" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Mic ON default · check list' : '默认开麦 · 先核对名单' }}</text>

        <path d="M 568 58 L 598 58" stroke="var(--doc-success)" stroke-width="1.6" fill="none" marker-end="url(#rs-green)" />
        <text x="583" y="49" text-anchor="middle" class="diag-time-success">SAS</text>

        <rect x="600" y="34" width="140" height="68" rx="8" class="diag-success-box" />
        <text x="670" y="54" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Fully Verified' : '安全等级已就绪' }}</text>
        <text x="670" y="71" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'All N(N−1)/2 pairs' : '全房 N(N−1)/2 对互认' }}</text>
        <text x="670" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Recovery audio cue' : '播报一次恢复提示音' }}</text>

        <!-- Downgrade arrow back -->
        <path d="M 600 84 L 568 84" stroke="var(--doc-warning)" stroke-width="1.5" stroke-dasharray="4 3" fill="none" marker-end="url(#rs-amber)" />
        <text x="583" y="98" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Drop' : '降级' }}</text>

        <line x1="20" y1="120" x2="740" y2="120" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />

        <text x="20" y="142" class="diag-section-label">
          {{ isEn ? '2. Encrypted Per-Peer Verification Reports & Downgrade Uplink Protection' : '2. 逐对加密核验报告（服务端盲转）与安全降级 300 ms 语音保护' }}
        </text>

        <rect x="20" y="154" width="230" height="146" rx="8" class="diag-slot-1" />
        <text x="135" y="175" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'Three Encrypted Report Boxes' : '三类定长加密核验报告' }}</text>
        <text x="34" y="196" class="diag-node-sub">{{ isEn ? '• Candidate ready: 26B trust_boxes' : '• 候选 ready：每方向 26B 密文' }}</text>
        <text x="34" y="214" class="diag-node-sub">{{ isEn ? '  U64(row_rev) || U16(mask) + 16B tag' : '  明文 row_rev + 16位位图' }}</text>
        <text x="34" y="234" class="diag-node-sub">{{ isEn ? '• Active permit: 42B trust_boxes' : '• 活动 permit：每方向 42B 密文' }}</text>
        <text x="34" y="252" class="diag-node-sub">{{ isEn ? '  U64(seq) + rev + mask + echo + tag' : '  附单调序号与 echo 新鲜度校验' }}</text>
        <text x="34" y="272" class="diag-node-sub">{{ isEn ? '• Rotate accept: 35B rotate_boxes' : '• 同名单换钥：每方向 35B 补充包' }}</text>
        <text x="34" y="289" class="diag-node-sub">{{ isEn ? '  Go sees only fixed-length bytes' : '  Go 盲转密文，读不到核验位图' }}</text>

        <rect x="266" y="154" width="230" height="146" rx="8" class="diag-amber-box" />
        <text x="381" y="175" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Downgrade Warning & 300ms Hold' : '安全降级双语警告与 300 ms 暂挡' }}</text>
        <text x="280" y="196" class="diag-node-sub">{{ isEn ? '• Trigger: Green → Restricted when' : '• 触发：全面核验房有未核验设备' }}</text>
        <text x="280" y="214" class="diag-node-sub">{{ isEn ? '  an unverified device joins/untrusts' : '  加入，或本机/对端移除信任' }}</text>
        <text x="280" y="234" class="diag-node-sub">{{ isEn ? '• Plays WarningCN/EN (replaces join)' : '• 播报当前语言警告（替代加入音）' }}</text>
        <text x="280" y="252" class="diag-node-sub">{{ isEn ? '• Holds mic uplink up to 300 ms' : '• 暂挡上行音频至多 300 毫秒' }}</text>
        <text x="280" y="270" class="diag-node-sub">{{ isEn ? '  until first mixed audio receipt' : '  等起播回执/失败/超时后放行新帧' }}</text>
        <text x="280" y="289" class="diag-node-sub">{{ isEn ? '• Drops frames queued during hold' : '• 暂挡期间的实时帧直接丢弃' }}</text>

        <rect x="512" y="154" width="228" height="146" rx="8" class="diag-note-box" />
        <text x="626" y="175" text-anchor="middle" class="diag-node-title">{{ isEn ? 'In-Room SAS · Untrust · Blacklist' : '房内核验 · 本地移除 · 黑名单' }}</text>
        <text x="526" y="196" class="diag-node-sub">{{ isEn ? '• Friend SAS requires room_context' : '• 好友核验严格限定同房正式成员' }}</text>
        <text x="526" y="214" class="diag-node-sub">{{ isEn ? '  (removed out-of-room verify QR)' : '  （移除房外核验码与成员搜索）' }}</text>
        <text x="526" y="234" class="diag-node-sub">{{ isEn ? '• Remove Trust is local-only (no sync)' : '• 「移除信任」仅本机生效不写库' }}</text>
        <text x="526" y="252" class="diag-node-sub">{{ isEn ? '  Hides note; call stays connected' : '  隐藏备注、降进度，不中断通话' }}</text>
        <text x="526" y="272" class="diag-node-sub">{{ isEn ? '• Blacklist is read-only & server-signed' : '• 黑名单只读，仅列服务端签名' }}</text>
        <text x="526" y="289" class="diag-node-sub">{{ isEn ? '  (banned accounts / revoked devices)' : '  确认的封禁账号与撤销设备' }}</text>
      </svg>

      <svg v-else viewBox="0 0 760 318" class="topology-svg" role="img" :aria-label="isEn ? 'Seamless same-roster rotation protocol' : '同名单例行换钥无感切换协议流程'">
        <defs>
          <marker id="rot-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
        </defs>

        <text x="20" y="22" class="diag-section-label">
          {{ isEn ? '1. Seamless Same-Roster Rotation Pipeline (Zero Audio Gap & Zero UI Banner Flicker)' : '1. 同名单例行换钥四步接力（音频不中断、核验绿标与开麦图标不闪烁）' }}
        </text>

        <rect x="20" y="36" width="166" height="84" rx="8" class="diag-node" />
        <text x="103" y="56" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Step A · ~48s–60s' : '阶段 A · 48s～60s' }}</text>
        <text x="103" y="73" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Build fresh 0x0022 group' : '后台独立建 0x0022 新组' }}</text>
        <text x="103" y="89" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'verify_ready → Op 74' : '开放确认 → 调 ABI 74' }}</text>
        <text x="103" y="105" text-anchor="middle" class="diag-time">{{ isEn ? 'readies sends 32B Q' : 'readies 提交 32B 挑战 Q' }}</text>

        <path d="M 186 78 L 210 78" class="diag-line-brand" marker-end="url(#rot-arrow)" />

        <rect x="212" y="36" width="166" height="84" rx="8" class="diag-node diag-node-accent" />
        <text x="295" y="56" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Step B · Challenges Ready' : '阶段 B · 集齐挑战封装' }}</text>
        <text x="295" y="73" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'State pushes all [Q₀..Qₙ₋₁]' : '状态流下发有序挑战数组' }}</text>
        <text x="295" y="89" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Op 75 seals 35B boxes' : 'ABI 75 封装 35B 补充包' }}</text>
        <text x="295" y="105" text-anchor="middle" class="diag-time">{{ isEn ? 'accept + first permit req' : 'accept 附带首份许可申请' }}</text>

        <path d="M 378 78 L 402 78" class="diag-line-brand" marker-end="url(#rot-arrow)" />

        <rect x="404" y="36" width="166" height="84" rx="8" class="diag-success-box" />
        <text x="487" y="56" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Step C · Atomic Switch' : '阶段 C · 原子激活首装' }}</text>
        <text x="487" y="73" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'switch.rotate_init delivers' : 'switch 同包送达 35B 密文' }}</text>
        <text x="487" y="89" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'boxes + grant (>1000ms)' : '与首份许可（>1000 ms）' }}</text>
        <text x="487" y="105" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Op 76 installs all at once' : 'ABI 76 一次切换零空档' }}</text>

        <path d="M 570 78 L 594 78" class="diag-line-brand" marker-end="url(#rot-arrow)" />

        <rect x="596" y="36" width="144" height="84" rx="8" class="diag-slot-1" />
        <text x="668" y="56" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'Step D · Rapid Echo' : '阶段 D · 快速回声接续' }}</text>
        <text x="668" y="73" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Immediate permit + 3×' : '立即发常规许可并补 3 次' }}</text>
        <text x="668" y="89" text-anchor="middle" class="diag-node-sub">{{ isEn ? '≥100 / 200 / 300 ms' : '间隔 ≥100 / 200 / 300 ms' }}</text>
        <text x="668" y="105" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Then back to 1s cycle' : '随后恢复每秒续租节律' }}</text>

        <line x1="20" y1="138" x2="740" y2="138" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />

        <text x="20" y="160" class="diag-section-label">
          {{ isEn ? '2. Strict Cryptographic & Audio Continuity Guards (No Fake Continuity)' : '2. 严苛的安全与音频连续性守门规则（绝不以牺牲安全换流畅）' }}
        </text>

        <rect x="20" y="172" width="352" height="128" rx="8" class="diag-note-box" />
        <text x="36" y="193" class="diag-node-title">{{ isEn ? 'Three Independent Monotonic Deadlines' : '三套独立单调时钟截止（取最早值）' }}</text>
        <text x="36" y="213" class="diag-node-sub">{{ isEn ? '• First Permit: min(tA + ttl_ms, auth_cap, 120s hard cap)' : '• 首份许可：min(tA + ttl_ms, 本机授权, 新轮 120s 硬截止)' }}</text>
        <text x="36" y="232" class="diag-node-sub">{{ isEn ? '  Must have >1000 ms left at Op 76 commit, else fallback' : '  76 提交点须剩 >1000 ms 才首装，否则无许可激活' }}</text>
        <text x="36" y="251" class="diag-node-sub">{{ isEn ? '• Initial Proof: min(tQ + 5000 ms, tS + 1000 ms, permit)' : '• 初始证明：min(tQ + 5000 ms, tS + 1000 ms, 首份许可)' }}</text>
        <text x="36" y="270" class="diag-node-sub">{{ isEn ? '• Old Rx Grace: min(tS + old_receive_ms, old cap, 1000ms)' : '• 旧轮宽限：min(tS + old_receive_ms, 旧许可/硬截止)' }}</text>
        <text x="36" y="288" class="diag-node-sub">{{ isEn ? '• Recovery rounds always receive grant: null (no fast-path)' : '• 恢复轮一律 grant=null，绝不走快速首装通道' }}</text>

        <rect x="388" y="172" width="352" height="128" rx="8" class="diag-note-box" />
        <text x="404" y="193" class="diag-node-title">{{ isEn ? 'Per-Frame Source Verification (chirp_voice_valid_source)' : '逐帧来源核验与音频管线复用边界' }}</text>
        <text x="404" y="213" class="diag-node-sub">{{ isEn ? '• New C FFI returns exact source_round[32] & remaining_ms' : '• 新增 C ABI 返回真实 source_round[32] 与精确余量' }}</text>
        <text x="404" y="232" class="diag-node-sub">{{ isEn ? '• Old late frames stay capped by old-round deadline' : '• 旧轮迟到帧严守旧截止，新许可绝不延长旧音频缓冲' }}</text>
        <text x="404" y="251" class="diag-node-sub">{{ isEn ? '• Capture keeps AEC/AGC/RNNoise only if roster & auth match' : '• 仅在名单、别名、输入与许可全连续时保留降噪与编码器' }}</text>
        <text x="404" y="270" class="diag-node-sub">{{ isEn ? '• base_audio_seq prevents stale switch overriding newer mute' : '• 补充包携带 base_audio_seq，防止旧状态覆盖刚发生的静音' }}</text>
        <text x="404" y="288" class="diag-node-sub">{{ isEn ? '• Leave, kick, revoke, or identity change cuts off at 0 ms' : '• 减员、踢出或撤权仍保持 0 ms 立即截断与重建' }}</text>
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        <span v-if="tab === 'security'">
          <code>chirp-room-security-v1</code> decouples encrypted call connectivity from manual human verification: legitimate devices auto-join and pin on first build (TOFU), display exact pairwise progress via blind-relayed encrypted boxes, and let members complete PQ-SAS inside the room whenever ready.
        </span>
        <span v-else>
          <code>chirp-voice-tree-v2</code> embeds fresh per-peer rotation proofs and the initial media permit directly inside the ordered <code>switch</code> decision so routine 60-second rekeying stays imperceptible while strictly isolating every round’s cryptographic and audio deadlines.
        </span>
      </template>
      <template v-else>
        <span v-if="tab === 'security'">
          <code>chirp-room-security-v1</code> 将“具备通信资格”与“完成人工核验”清晰解耦：合法设备首次建组即自动固定身份（TOFU）并接入端到端加密通话，通过服务端盲转的定长加密报告实时呈现逐对进度，成员可在房内随时完成三组短码互认。
        </span>
        <span v-else>
          <code>chirp-voice-tree-v2</code> 在同名单例行换钥的最终确认阶段交换随机挑战与 35 字节补充报告，并随有序 <code>switch</code> 原子交付首份媒体许可，让每分钟自动换轮在保持严苛时限隔离的前提下实现音频与界面无感交接。
        </span>
      </template>
    </figcaption>
  </figure>
</template>
