<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ChevronRight } from '@lucide/vue'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const stages = computed(() =>
  isEn.value
    ? [
        {
          step: '01',
          name: 'Site Pinning',
          actor: 'Client → Outer HTTPS',
          route: 'chirp://connect → GET /.well-known/chirp/v6',
          credential: 'Root SHA-384 + Delegation + Min Generation',
          detail:
            'The client parses v=6, origin, sid, and root fingerprint, fetches CBOR discovery materials, and verifies the offline root delegation, online manifest, validity period, and monotonic generation floor.',
        },
        {
          step: '02',
          name: 'PQ Tunnel & Profile',
          actor: 'Client rustls ↔ Go crypto/tls',
          route: 'WSS /v6/tunnel → POST /session/profile → Inner h2',
          credential: 'ML-KEM-1024 + ML-DSA-87 + chirp-room-security-v1 + 48B Exporter',
          detail:
            'Over a binary WebSocket carrier, both sides run strict TLS 1.3 (0x1302, ML-KEM-1024, server ML-DSA-87, no resumption/0-RTT), lock chirp-room-security-v1 as the mandatory first request, and export a 48-byte connection binding value.',
        },
        {
          step: '03',
          name: 'Device Login & Directory',
          actor: 'Local Key Vault ↔ Go Store',
          route: 'POST /login/challenge → /login → /me → /status/targets',
          credential: 'ML-KEM-1024 Decaps + HMAC-SHA384 (60s TTL) + Finite CBOR-seq',
          detail:
            'After passing NTP clock check (±2s), the device decapsulates Go’s ML-KEM-1024 challenge and returns a 48-byte HMAC bound to the TLS exporter (replacing any prior login), then fetches the bounded authorization directory over finite CBOR-seq.',
        },
        {
          step: '04',
          name: 'Eligibility & Auto-Pin',
          actor: 'Eligible Devices ↔ Go Hub',
          route: '/room/preflight → /room/reserve → /room/group/report (eligible)',
          credential: 'TOFU Pinning on First Build + Blind Encrypted Trust Boxes',
          detail:
            'Legitimate devices reserve a slot (≤10 including waiting) and report eligible without prior out-of-room friend adds. First-encounter identities are pinned locally (state: seen) only after local BUILD passes; rooms open with mic ON by default.',
        },
        {
          step: '05',
          name: '0x0022, In-Room SAS & Seamless Rotate',
          actor: 'Admitted Members ↔ Go Hub ↔ LiveKit',
          route: '/room/group/* → switch (rotate_init) → permit · In-room /sas/*',
          credential: 'OpenMLS 0x0022 + chirp-voice-tree-v2 + 26B/42B/35B Reports',
          detail:
            'Members run pqKK and build a fresh OpenMLS 0x0022 group with ephemeral ML-DSA-87 leaves. Encrypted trust reports track Restricted vs. Fully Verified status, peers can run in-room PQ-SAS anytime, and routine 60s rotations switch seamlessly.',
        },
      ]
    : [
        {
          step: '01',
          name: '站点锚定',
          actor: '客户端 → 外层 HTTPS',
          route: 'chirp://connect → GET /.well-known/chirp/v6',
          credential: '根指纹 SHA-384 + 在线委托 + 最低代次下限',
          detail:
            '客户端解析 v=6、origin、sid 与根公钥指纹，拉取 CBOR 发现清单，校验离线根签发的在线委托、在线清单、证书有效期与单调递增代次下限，阻止同址替换或降代攻击。',
        },
        {
          step: '02',
          name: '后量子隧道与协议锁定',
          actor: '客户端 rustls ↔ Go crypto/tls',
          route: 'WSS /v6/tunnel → POST /session/profile → 内层 h2',
          credential: 'ML-KEM-1024 + ML-DSA-87 + chirp-room-security-v1 + 48B 导出值',
          detail:
            '在二进制 WebSocket 载体内部完成纯后量子 TLS 1.3 握手（仅允许 0x1302、ML-KEM-1024、服务端 ML-DSA-87，禁用恢复与 0-RTT），首包固定核对 chirp-room-security-v1 应用协议，并导出 48 字节连接绑定值。',
        },
        {
          step: '03',
          name: '设备登录与授权目录',
          actor: '本机密钥库 ↔ Go 网关',
          route: 'POST /login/challenge → /login → /me → /status/targets',
          credential: 'ML-KEM-1024 解封装 + HMAC-SHA384（60 秒挑战）+ 分块 CBOR-seq',
          detail:
            '通过 ±2 秒网络校时后，用设备登录私钥解封装 Go 的 ML-KEM-1024 挑战并回传绑定当前 TLS 连接的 48 字节 HMAC（单账号仅留一处活动登录），随后按有限 CBOR-seq 流式校验全站授权目录。',
        },
        {
          step: '04',
          name: '资格排队与首次固定',
          actor: '合法成员设备 ↔ Go 协调器',
          route: '/room/preflight → /room/reserve → /room/group/report (eligible)',
          credential: '建组通过后首次固定（TOFU）+ 盲转加密核验报告',
          detail:
            '合法设备无需提前在房外互加好友，预留名额（含候场最多 10 人）并互报 eligible 即可自动排入增员建组；首次接触的身份在本地 BUILD 通过后自动固定为 seen，入房默认开启麦克风。',
        },
        {
          step: '05',
          name: '0x0022、房内核验与无感换轮',
          actor: '正式成员 ↔ Go 协调器 ↔ LiveKit',
          route: '/room/group/* → switch (rotate_init) → permit · 房内 /sas/*',
          credential: 'OpenMLS 0x0022 + chirp-voice-tree-v2 + 26B/42B/35B 报告',
          detail:
            '成员经 pqKK 与临时 ML-DSA-87 叶密钥独立建组，凭加密核验报告实时区分「安全等级受限 / 已就绪」；房内随时可用三组 PQ-SAS 短码补做互认，同名单每 60 秒换轮支持无感连续交接。',
        },
      ],
)

const current = ref(0)
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Five-Stage Security Chain' : 'Chirp V6 从站点锚定到后量子通话的五步安全链路'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'From Connection Link to Voice: V6 Five-Stage Post-Quantum Chain' : '从连接码到通话：V6 五步全链路后量子流程' }}</div>
    </div>

    <div class="stage-strip" role="tablist" :aria-label="isEn ? 'Select stage' : '选择链路阶段'">
      <template v-for="(stage, idx) in stages" :key="stage.step">
        <button type="button" role="tab" :aria-selected="current === idx" :class="['stage-pill', { active: current === idx }]" @click="current = idx">
          <span class="stage-num">{{ stage.step }}</span>
          <span class="stage-name">{{ stage.name }}</span>
        </button>
        <ChevronRight v-if="idx < stages.length - 1" class="stage-arrow" :size="14" aria-hidden="true" />
      </template>
    </div>

    <div class="stage-detail" role="tabpanel">
      <div class="stage-meta-grid">
        <div>
          <span class="meta-label">{{ isEn ? 'Participants' : '参与方' }}</span>
          <code>{{ stages[current].actor }}</code>
        </div>
        <div>
          <span class="meta-label">{{ isEn ? 'Core Endpoints' : '核心路径' }}</span>
          <code>{{ stages[current].route }}</code>
        </div>
        <div>
          <span class="meta-label">{{ isEn ? 'Cryptographic Materials' : '关键密码材料与时限' }}</span>
          <span class="meta-text">{{ stages[current].credential }}</span>
        </div>
      </div>
      <p class="stage-desc">{{ stages[current].detail }}</p>
    </div>
  </figure>
</template>
