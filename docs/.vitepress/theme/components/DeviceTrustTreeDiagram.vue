<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Site PKI, Device Cert Chain & Anti-Rollback' : 'Chirp V6 站点 PKI、设备证书链与三项本机防回滚记录'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Site PKI Generations, 3-Role ML-DSA/ML-KEM Device Chain & Anti-Rollback' : '站点离线根代次、三用途后量子设备链与三项独立防回滚历史' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 326" class="topology-svg" role="img" :aria-label="isEn ? 'Site PKI and device cert chain' : '站点 PKI 与设备证书链'">
        <defs>
          <marker id="dt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
        </defs>

        <!-- Row 1: Site PKI -->
        <text x="20" y="22" class="diag-section-label">{{ isEn ? '1. Site PKI (Offline Root → 1-Year Online Generations)' : '1. 站点身份体系（离线根签发 1 年期在线证书代次）' }}</text>

        <rect x="20" y="34" width="184" height="62" rx="7" class="diag-amber-box" />
        <text x="112" y="55" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Offline Site Root' : '站点离线根（ML-DSA-87）' }}</text>
        <text x="112" y="72" text-anchor="middle" class="diag-node-sub">server-root.chirproot</text>
        <text x="112" y="86" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Pinned via chirp://connect' : '连接码 root= 锚定指纹' }}</text>

        <path d="M 204 65 L 240 65" class="diag-line-brand" marker-end="url(#dt-arrow)" />

        <rect x="242" y="34" width="234" height="62" rx="7" class="diag-node diag-node-accent" />
        <text x="359" y="55" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Online Key · Generation G (1 Year)' : '在线签名密钥 · 第 G 代（有效期 1 年）' }}</text>
        <text x="359" y="72" text-anchor="middle" class="diag-node-sub">data/keys/G/{delegation,manifest}.cose</text>
        <text x="359" y="86" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Signs inner TLS & 60s /status' : '签内层 TLS 握手与 60s 设备状态快照' }}</text>

        <path d="M 476 65 L 512 65" class="diag-line-brand" marker-end="url(#dt-arrow)" />

        <rect x="514" y="34" width="226" height="62" rx="7" class="diag-slot-1" />
        <text x="627" y="55" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'chirp rotate-online-key' : '离线停机轮换（G → G+1）' }}</text>
        <text x="627" y="72" text-anchor="middle" class="diag-node-sub">{{ isEn ? '30d admin alert · 60s cutoff' : '到期前 30 天提醒 · 末 60 秒停签' }}</text>
        <text x="627" y="86" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Same chirp://connect link!' : '原站点连接码保持逐字不变' }}</text>

        <!-- Row 2: Account & Device Chain -->
        <line x1="20" y1="112" x2="740" y2="112" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />
        <text x="20" y="134" class="diag-section-label">{{ isEn ? '2. Account Root & COSE_Sign1 Device Certificate Chain (≤ 8 Levels, 3 Key Roles)' : '2. 账号根与 COSE_Sign1 设备证书链（最多 8 层，每台设备含三把专用后量子密钥）' }}</text>

        <rect x="20" y="146" width="166" height="78" rx="7" class="diag-node diag-node-accent" />
        <text x="103" y="167" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Account Root + Sync Key' : '账号根 + 同步密钥' }}</text>
        <text x="103" y="184" text-anchor="middle" class="diag-node-sub">ML-DSA-87 + 32B Sync</text>
        <text x="103" y="199" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Stored in .chirpkey v2' : '根种子仅存于 .chirpkey v2' }}</text>
        <text x="103" y="214" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Never sent in pairing' : '配对不传递账号根种子' }}</text>

        <path d="M 186 185 L 216 185" class="diag-line-brand" marker-end="url(#dt-arrow)" />

        <rect x="218" y="146" width="186" height="78" rx="7" class="diag-warn-box" />
        <text x="311" y="167" text-anchor="middle" class="diag-time-warn">{{ isEn ? 'Device A (Revoked Later)' : '设备 A（后续被撤销）' }}</text>
        <text x="311" y="184" text-anchor="middle" class="diag-node-sub">Sign: ML-DSA-87 · Login: KEM</text>
        <text x="311" y="199" text-anchor="middle" class="diag-node-sub">Peer: ML-KEM-1024</text>
        <text x="311" y="214" text-anchor="middle" class="diag-time-warn">{{ isEn ? 'Revocation is permanent' : '永久停用，无法恢复或解封' }}</text>

        <path d="M 404 185 L 434 185" class="diag-line-brand" marker-end="url(#dt-arrow)" />

        <rect x="436" y="146" width="174" height="78" rx="7" class="diag-success-box" />
        <text x="523" y="167" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Device B (Still Valid!)' : '设备 B（继续有效！）' }}</text>
        <text x="523" y="184" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Issued before A revoked' : 'A 撤销前已合法登记' }}</text>
        <text x="523" y="199" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Parent revoke does NOT' : '撤父设备不连带撤销子设备' }}</text>
        <text x="523" y="214" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'cascade to children' : '每台设备独立核查状态' }}</text>

        <path d="M 610 185 L 634 185" class="diag-line-muted" />

        <rect x="636" y="146" width="104" height="78" rx="7" class="diag-storage" />
        <text x="688" y="169" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Depth ≤ 8' : '链深 ≤ 8' }}</text>
        <text x="688" y="188" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Fingerprint =' : '设备指纹 =' }}</text>
        <text x="688" y="203" text-anchor="middle" class="diag-node-sub">SHA-384(COSE)</text>
        <text x="688" y="217" text-anchor="middle" class="diag-node-sub">(96 hex)</text>

        <!-- Row 3: 3 Independent Anti-Rollback Histories -->
        <line x1="20" y1="240" x2="740" y2="240" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />
        <text x="20" y="261" class="diag-section-label">{{ isEn ? '3. Three Independent Local Anti-Rollback Stores (Non-Syncing OS Key Vault)' : '3. 本机独立持久化的三项防回滚历史（非同步系统密钥库）' }}</text>

        <rect x="20" y="272" width="232" height="44" rx="6" class="diag-note-box" />
        <text x="136" y="290" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Host → sid + root + min Gen' : '主机端口 → 站点、根与最低代次' }}</text>
        <text x="136" y="306" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Blocks site swap & downgrade' : '拦截同址换站、改根或降代' }}</text>

        <rect x="264" y="272" width="232" height="44" rx="6" class="diag-note-box" />
        <text x="380" y="290" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Directory → max Rev + Blacklist' : '授权目录 → 最高版本与黑名单' }}</text>
        <text x="380" y="306" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Bounded CBOR-seq · bans never revert' : '有界 CBOR-seq · 已知封禁永不回退' }}</text>

        <rect x="508" y="272" width="232" height="44" rx="6" class="diag-note-box" />
        <text x="624" y="290" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Trust Store v1 → 48B root_hash' : '信任库 v1 → 48B 根摘要 + 密文摘要' }}</text>
        <text x="624" y="306" text-anchor="middle" class="diag-node-sub">{{ isEn ? '262 KiB cap · rejects rollback/swap' : '262 KiB 上限 · 拒降版及同版替换' }}</text>
      </svg>
    </div>
  </figure>
</template>
