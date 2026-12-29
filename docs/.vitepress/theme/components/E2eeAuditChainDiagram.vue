<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Six-Layer Post-Quantum Defense Chain' : 'Chirp V6 六道后量子端到端加密与可否认防线全景图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Six-Layer Post-Quantum Security & Deniability Defense Chain' : 'V6 六道后量子安全与可否认性防线全景' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 286" class="topology-svg" role="img" :aria-label="isEn ? 'Six-layer V6 PQC security chain' : 'V6 六道后量子安全防线'">
        <rect x="18" y="20" width="228" height="112" rx="8" class="diag-node diag-node-accent" />
        <text x="132" y="42" text-anchor="middle" class="diag-node-title">{{ isEn ? '1. PQ TLS 1.3 Tunnel & Pinning' : '第 1 道：后量子隧道与站点锚定' }}</text>
        <text x="132" y="61" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ ML-KEM-1024 + ML-DSA-87' : '✓ 内层 ML-KEM-1024 + ML-DSA-87' }}</text>
        <text x="132" y="78" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ No resumption / 0-RTT / redirects' : '✓ 禁用会话恢复、0-RTT 与重定向' }}</text>
        <text x="132" y="95" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Pin chirp-room-security-v1 first' : '✓ 首包锁定 chirp-room-security-v1' }}</text>
        <text x="132" y="112" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Root bind + DTLS 1.3 X25519MLKEM768' : '✓ 根绑定 + 媒体 DTLS 1.3 混合后量子' }}</text>

        <rect x="266" y="20" width="228" height="112" rx="8" class="diag-node diag-node-accent" />
        <text x="380" y="42" text-anchor="middle" class="diag-node-title">{{ isEn ? '2. Site PKI & 3-Role Devices' : '第 2 道：离线根与三角色设备链' }}</text>
        <text x="380" y="61" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Offline .chirproot → 1y online' : '✓ 离线根签发 1 年期在线委托' }}</text>
        <text x="380" y="78" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Separate Sign/Login/Peer keys' : '✓ 签发 / 登录 / 互认三钥隔离' }}</text>
        <text x="380" y="95" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ 60s challenged /status + sleep clk' : '✓ 60s 挑战状态快照 + 休眠时钟' }}</text>
        <text x="380" y="112" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ 3 local anti-rollback stores' : '✓ 三项本机独立防回滚历史' }}</text>

        <rect x="514" y="20" width="228" height="112" rx="8" class="diag-slot-1" />
        <text x="628" y="42" text-anchor="middle" class="diag-badge-title">{{ isEn ? '3. TOFU, In-Room SAS & Reports' : '第 3 道：首次固定、房内核验与报告' }}</text>
        <text x="628" y="61" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Pin on first BUILD (48B root_hash)' : '✓ 本地建组通过后首次固定身份' }}</text>
        <text x="628" y="78" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ In-room 3×4-digit PQ-SAS' : '✓ 房内三组四位数字 PQ-SAS 互认' }}</text>
        <text x="628" y="95" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Blind 26B/42B/35B trust boxes' : '✓ 盲转 26B/42B/35B 加密核验报告' }}</text>
        <text x="628" y="112" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Downgrade audio cue + 300ms hold' : '✓ 降级双语警告与 300ms 语音暂挡' }}</text>

        <rect x="18" y="152" width="228" height="112" rx="8" class="diag-success-box" />
        <text x="132" y="174" text-anchor="middle" class="diag-time-success">{{ isEn ? '4. OpenMLS 0x0022 & Voice Tree v2' : '第 4 道：0x0022 与无感语音树 v2' }}</text>
        <text x="132" y="193" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Pure PQ OpenMLS 0x0022/round' : '✓ 每轮独立建纯后量子 0x0022 组' }}</text>
        <text x="132" y="210" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Seamless 60s rotate · 120s cap' : '✓ 60s 无感换轮 · 120s 硬截止' }}</text>
        <text x="132" y="227" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ 16-level HKDF voice tree (65536)' : '✓ 16 层语音树逐帧销毁（65536）' }}</text>
        <text x="132" y="244" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ chirp_voice_valid_source check' : '✓ 逐帧核验源轮与 3s 媒体许可' }}</text>

        <rect x="266" y="152" width="228" height="112" rx="8" class="diag-amber-box" />
        <text x="380" y="174" text-anchor="middle" class="diag-time-amber">{{ isEn ? '5. Deniable Chat & Attachments' : '第 5 道：可否认聊天与附件密文' }}</text>
        <text x="380" y="193" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Per-msg chain + 32B peer MAC' : '✓ 每条消息换钥 + 逐人 32B HMAC' }}</text>
        <text x="380" y="210" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Ephemeral leaf key (no author sig)' : '✓ 临时叶密钥，无长期作者签名' }}</text>
        <text x="380" y="227" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ Random 32B file key + 256K rec' : '✓ 独立随机文件钥 + 256K 记录 AAD' }}</text>
        <text x="380" y="244" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ 1-use ticket · 64K auth recheck' : '✓ 单次分块票据 · 每 64K 复查准入' }}</text>

        <rect x="514" y="152" width="228" height="112" rx="8" class="diag-storage" />
        <text x="628" y="174" text-anchor="middle" class="diag-node-title">{{ isEn ? '6. Backups & Host Hardening' : '第 6 道：离线备份与容器硬化' }}</text>
        <text x="628" y="193" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ v2 CBOR Argon2id 64MiB + GCM' : '✓ v2 CBOR Argon2id 64MiB + GCM' }}</text>
        <text x="628" y="210" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ scratch RO · UID 65532 · drop ALL' : '✓ scratch 只读 · 65532 · drop ALL' }}</text>
        <text x="628" y="227" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ data/keys RO · log driver none' : '✓ 密钥只读挂载 · 关闭容器日志' }}</text>
        <text x="628" y="244" text-anchor="middle" class="diag-node-sub">{{ isEn ? '✓ .chirplog 12-table allowlist' : '✓ .chirplog 12 表白名单脱敏' }}</text>
      </svg>
    </div>
  </figure>
</template>
