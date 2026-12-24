<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const tab = ref<'room' | 'layers'>('room')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Cryptographic Deniability Design' : 'Chirp V6 可否认性设计原理图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Cryptographic Deniability: In-Session Authenticity vs. Third-Party Non-Provability' : '可否认性设计：当场可核对来源 vs. 事后难凭记录向旁人举证' }}</div>
      <div class="diagram-tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'room'" :class="['diagram-tab', { active: tab === 'room' }]" @click="tab = 'room'">
          {{ isEn ? '3-Person Room Scenario' : '三人房实景拆解' }}
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'layers'" :class="['diagram-tab', { active: tab === 'layers' }]" @click="tab = 'layers'">
          {{ isEn ? '3-Layer Assertion Separation' : '三层证明材料分离' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <svg v-if="tab === 'room'" viewBox="0 0 760 284" class="topology-svg" role="img" :aria-label="isEn ? 'Three-person room deniability diagram' : '三人房可否认性示意图'">
        <defs>
          <marker id="den-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
          <marker id="den-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--doc-warning)" />
          </marker>
        </defs>

        <!-- Sender -->
        <rect x="20" y="92" width="166" height="92" rx="8" class="diag-node diag-node-accent" />
        <text x="103" y="114" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Alice’s Device' : '小林的设备' }}</text>
        <text x="103" y="133" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Encrypts "See you at 10"' : '加密「明天十点见」1 次' }}</text>
        <text x="103" y="149" text-anchor="middle" class="diag-node-sub">{{ isEn ? '+ MAC_B = HMAC(macKey_AB)' : '+ 给阿青的 32B MAC_B' }}</text>
        <text x="103" y="165" text-anchor="middle" class="diag-node-sub">{{ isEn ? '+ MAC_C = HMAC(macKey_AC)' : '+ 给小周的 32B MAC_C' }}</text>

        <path d="M 186 122 L 244 74" class="diag-line-brand" marker-end="url(#den-arrow)" />
        <path d="M 186 154 L 244 202" class="diag-line-brand" marker-end="url(#den-arrow)" />

        <!-- Bob -->
        <rect x="246" y="24" width="224" height="102" rx="8" class="diag-success-box" />
        <text x="358" y="46" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Bob (In-Session: Authentic!)' : '阿青（当场：可确认来源）' }}</text>
        <text x="358" y="65" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Verifies MAC_B with pair(Alice, Bob)' : '用 pair(小林, 阿青) 验证 MAC_B' }}</text>
        <text x="358" y="82" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Neither Carol nor Server holds macKey_AB' : '小周和服务器都不掌握 macKey_AB' }}</text>
        <text x="358" y="99" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Bob knows he didn’t craft it → Trusts Alice' : '阿青知道自己未伪造 → 信任来自小林' }}</text>
        <text x="358" y="115" text-anchor="middle" class="diag-node-sub">{{ isEn ? '(Cannot verify MAC_C for Carol)' : '（阿青无法替小周验证 MAC_C）' }}</text>

        <!-- Carol -->
        <rect x="246" y="156" width="224" height="92" rx="8" class="diag-success-box" />
        <text x="358" y="178" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Carol (Independent Check)' : '小周（独立验证自己的 MAC）' }}</text>
        <text x="358" y="197" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Verifies MAC_C with pair(Alice, Carol)' : '用 pair(小林, 小周) 验证 MAC_C' }}</text>
        <text x="358" y="214" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Bad MAC_C fails Carol without' : '仅 MAC_C 异常时阿青可收、小周拒收' }}</text>
        <text x="358" y="231" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'affecting Bob’s verification' : '且小周无法跳过该序号读后续消息' }}</text>

        <!-- Third party Eve -->
        <path d="M 470 75 L 522 118" fill="none" stroke="var(--doc-warning)" stroke-width="1.5" stroke-dasharray="5 3" marker-end="url(#den-amber)" />
        <text x="498" y="84" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Later leak' : '事后出示' }}</text>

        <rect x="524" y="62" width="216" height="156" rx="8" class="diag-amber-box" />
        <text x="632" y="85" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Eve (Absent 3rd Party)' : '小陈（事后不在场的第三人）' }}</text>
        <text x="632" y="106" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Even if Bob reveals macKey_AB' : '即便阿青交出聊天记录与密钥' }}</text>
        <text x="632" y="123" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'and Eve recomputes MAC_B:' : '小陈亲自重算出完全一致的 MAC_B：' }}</text>
        <text x="632" y="144" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Bob could compute MAC_B too!' : '阿青自己同样能算出 MAC_B！' }}</text>
        <text x="632" y="164" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No ML-DSA-87 author signature exists' : '消息不含小林的长期 ML-DSA-87 签名' }}</text>
        <text x="632" y="181" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'on chat, voice, or file payloads.' : '单凭协议认证码无法指认作者。' }}</text>
        <text x="632" y="201" text-anchor="middle" class="diag-node-sub">{{ isEn ? '(Non-crypto evidence still exists)' : '（注：仍受截屏/录音/旁证等制约）' }}</text>
      </svg>

      <svg v-else viewBox="0 0 760 274" class="topology-svg" role="img" :aria-label="isEn ? 'Three layers of cryptographic assertions in Chirp V6' : 'Chirp V6 三层密码证明材料分离'">
        <rect x="20" y="22" width="228" height="186" rx="8" class="diag-node" />
        <text x="134" y="45" text-anchor="middle" class="diag-node-title">{{ isEn ? '1. Long-Term ML-DSA-87' : '1. 长期 ML-DSA-87 签名' }}</text>
        <text x="134" y="64" text-anchor="middle" class="diag-time">{{ isEn ? 'Verifiable by 3rd parties' : '第三人可沿证书链验签' }}</text>
        <text x="134" y="88" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Site root delegation & manifest' : '• 站点根委托与在线清单' }}</text>
        <text x="134" y="106" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Server inner TLS handshake' : '• 服务端内层 TLS 握手签名' }}</text>
        <text x="134" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Device cert chains (≤8 levels)' : '• 账号根/上级签发的设备证书链' }}</text>
        <text x="134" y="142" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Self-revocation statements' : '• 本人签发的设备永久撤销声明' }}</text>
        <text x="134" y="166" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Never signs chat or voice!' : '绝不对聊天、语音或登录挑战签名' }}</text>
        <text x="134" y="184" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Proves cert issuance only.' : '仅证明签发关系，不证明某句发言' }}</text>

        <rect x="266" y="22" width="228" height="186" rx="8" class="diag-slot-1" />
        <text x="380" y="45" text-anchor="middle" class="diag-badge-title">{{ isEn ? '2. Ephemeral Round ML-DSA-87' : '2. 每轮临时 ML-DSA-87 叶密钥' }}</text>
        <text x="380" y="64" text-anchor="middle" class="diag-time">{{ isEn ? 'Fresh per round · Unsigned link' : '每轮新生成 · 无长期绑定证书' }}</text>
        <text x="380" y="88" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• OpenMLS KeyPackage & GroupInfo' : '• 仅签 OpenMLS KeyPackage 与 GroupInfo' }}</text>
        <text x="380" y="106" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• BasicCredential = entry_id' : '• 树中身份为本次入房号 entry_id' }}</text>
        <text x="380" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Not signed by device sign key' : '• 长期设备签发私钥不为其背书' }}</text>
        <text x="380" y="142" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Tied to roster via pairwise MAC' : '• 仅靠两两对称同意/就绪标签关联' }}</text>
        <text x="380" y="166" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Seed erased right after build.' : '建组导出后立即擦除临时签名种子' }}</text>
        <text x="380" y="184" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Not used on MLS app messages.' : '不采用带叶签名的 MLS 应用消息' }}</text>

        <rect x="512" y="22" width="228" height="186" rx="8" class="diag-success-box" />
        <text x="626" y="45" text-anchor="middle" class="diag-time-success">{{ isEn ? '3. Symmetric Auth (Deniable)' : '3. 对称认证（可否认层）' }}</text>
        <text x="626" y="64" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Verifier can also compute MAC' : '验证方同样具备计算能力' }}</text>
        <text x="626" y="88" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Login: ML-KEM + HMAC-SHA384' : '• 登录：ML-KEM 挑战 + HMAC 回复' }}</text>
        <text x="626" y="106" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• PQ-SAS: symmetric confirm tags' : '• PQ-SAS：双向对称确认标签' }}</text>
        <text x="626" y="124" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Chat: per-recipient 32B HMAC' : '• 聊天/文件描述：逐人 32B HMAC' }}</text>
        <text x="626" y="142" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Voice: shared-direction GCM' : '• 语音帧：同轮共享方向 AES-GCM' }}</text>
        <text x="626" y="166" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Audio/trust/rotate: 37B/26B/42B/35B' : '• 音频与核验报告：37B/26B/42B/35B 盒' }}</text>
        <text x="626" y="184" text-anchor="middle" class="diag-node-sub">{{ isEn ? '• Admin 428 / delete: no long-term sig' : '• 管理 428 与删号挑战：无长期签名' }}</text>

        <rect x="20" y="222" width="720" height="38" rx="6" class="diag-note-box" />
        <text x="380" y="245" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Design boundary: Chirp provides message-source deniability, not full participation anonymity—servers still observe login & room metadata.' : '工程诚实边界：Chirp 提供「消息来源可否认性」而非「参与匿名性」——站点仍知晓登录与入房元数据，且无法抵御录音或截屏。' }}
        </text>
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        Backed by automated boundary tests (<code>three_members_share_content_but_require_separate_activation_and_chat_tags</code>) and the 10-peer offline simulation (<code>TestRoomDeniabilitySimulation</code>, covering 45 pqKK pairs, MLS group, chat, 2-record attachment, and 26B/42B verification reports).
      </template>
      <template v-else>
        上述分离设计由 Rust 三人边界测试与 Go/Rust 十人离线可否认性模拟实验（<code>TestRoomDeniabilitySimulation</code>，覆盖 45 对 pqKK、MLS 建组、聊天、两段附件以及 26B/42B 加密核验报告）直接校验。
      </template>
    </figcaption>
  </figure>
</template>
