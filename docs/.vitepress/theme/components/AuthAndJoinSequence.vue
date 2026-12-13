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
          name: 'PQ TLS Tunnel',
          actor: 'Client rustls ↔ Go crypto/tls',
          route: 'WSS /v6/tunnel → Inner HTTP/2 (h2)',
          credential: 'ML-KEM-1024 + ML-DSA-87 + 48B TLS Exporter',
          detail:
            'Over a binary WebSocket carrier, both sides run strict TLS 1.3 (0x1302, ML-KEM-1024, server ML-DSA-87, no resumption/0-RTT) and export a 48-byte connection binding value.',
        },
        {
          step: '03',
          name: 'Device Login',
          actor: 'Local Key Vault ↔ Go Store',
          route: 'POST /login/challenge → /login → /me → /status',
          credential: 'ML-KEM-1024 Decaps + HMAC-SHA384 (60s TTL)',
          detail:
            'After passing NTP clock check (±2s), the device decapsulates Go’s ML-KEM-1024 login challenge and returns a 48-byte HMAC bound to sid, account, device, and the TLS exporter—replacing any previous login.',
        },
        {
          step: '04',
          name: 'Waiting & PQ-SAS',
          actor: 'Peer ↔ Peer (via Go Relay)',
          route: '/room/preflight → /room/reserve → /sas/* → /room/group/report',
          credential: '4-Packet ML-KEM-1024 PQ-SAS (3 × 4-Digit Code)',
          detail:
            'Newcomers reserve a slot (≤10 including waiting) while active members keep talking. Any unverified pair runs 4-packet commitment PQ-SAS, compares 3 groups of 4 digits (0000–8191), saves to the encrypted friend table, and reports trusted.',
        },
        {
          step: '05',
          name: 'pqKK & OpenMLS 0x0022',
          actor: 'Candidate Devices ↔ Go Hub ↔ LiveKit',
          route: '/room/group/{pair,offer,consent,publish,ready,accept} → switch → permit',
          credential: 'OpenMLS 0x0022 + 3s Permit + Per-Frame Voice Tree',
          detail:
            'Verified pairs establish reusable pqKK secrets and build a fresh OpenMLS 0x0022 group with ephemeral ML-DSA-87 leaf keys. Upon receiving ordered switch and a 3s media permit, devices start per-frame voice ratcheting and MAC-tagged chat.',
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
          name: '后量子隧道',
          actor: '客户端 rustls ↔ Go crypto/tls',
          route: 'WSS /v6/tunnel → 内层 HTTP/2（h2）',
          credential: 'ML-KEM-1024 + ML-DSA-87 + 48B 连接绑定值',
          detail:
            '在二进制 WebSocket 载体内部完成纯后量子 TLS 1.3 握手（仅允许 0x1302、ML-KEM-1024、服务端 ML-DSA-87，禁用恢复与 0-RTT），并导出 48 字节 EXPORTER-Chirp-v6-binding。',
        },
        {
          step: '03',
          name: '设备登录',
          actor: '本机密钥库 ↔ Go 网关',
          route: 'POST /login/challenge → /login → /me → /status',
          credential: 'ML-KEM-1024 解封装 + HMAC-SHA384（60 秒挑战）',
          detail:
            '先通过 ±2 秒网络校时，再用设备登录私钥解封装 Go 的 ML-KEM-1024 挑战，回传绑定站点、账号、设备与当前 TLS 连接的 48 字节 HMAC（无长期登录签名），单账号仅留一处活动登录。',
        },
        {
          step: '04',
          name: '候场与短码核验',
          actor: '成员设备 ↔ 对端设备（经 Go 中继）',
          route: '/room/preflight → /room/reserve → /sas/* → /room/group/report',
          credential: '四包承诺 ML-KEM-1024 PQ-SAS（3 组 4 位数字）',
          detail:
            '新人先预留位置（含候场最多 10 人），原成员继续通话。尚未互认的设备对完成四包 PQ-SAS，当面或经可信渠道比对三组四位数字（含前导零），写入加密好友表后回报 trusted。',
        },
        {
          step: '05',
          name: 'pqKK 与 0x0022 建组',
          actor: '候选设备 ↔ Go 协调器 ↔ LiveKit',
          route: '/room/group/{pair,offer,consent,publish,ready,accept} → switch → permit',
          credential: 'OpenMLS 0x0022 + 3 秒许可 + 逐帧语音密钥树',
          detail:
            '两两补齐可复用 pqKK 通道，以本轮临时 ML-DSA-87 叶密钥独立建立 OpenMLS 0x0022 群组；收齐确认并收到有序 switch 与 3 秒媒体许可后，启用逐帧语音树与逐人认证聊天。',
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
