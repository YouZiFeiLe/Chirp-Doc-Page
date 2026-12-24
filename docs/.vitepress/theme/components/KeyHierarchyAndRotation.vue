<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const view = ref<'hierarchy' | 'ratchet'>('hierarchy')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Key Derivation & Two-Scale Ratchet' : 'Chirp V6 密钥派生与两层双尺度棘轮示意图'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Key Derivation & Two-Scale Ratcheting (60s Epoch × Per-Frame Tree)' : 'V6 密钥派生与两层双尺度棘轮（60 秒换轮 × 逐帧密钥树）' }}</div>
      <div class="diagram-tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="view === 'hierarchy'" :class="['diagram-tab', { active: view === 'hierarchy' }]" @click="view = 'hierarchy'">
          {{ isEn ? 'Key Derivation & Voice Tree' : '密钥派生与逐帧树' }}
        </button>
        <button type="button" role="tab" :aria-selected="view === 'ratchet'" :class="['diagram-tab', { active: view === 'ratchet' }]" @click="view = 'ratchet'">
          {{ isEn ? '60s Rotation & OOO Window' : '60 秒换轮与乱序窗口' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <svg v-if="view === 'hierarchy'" viewBox="0 0 760 356" class="topology-svg" role="img" :aria-label="isEn ? 'V6 key derivation hierarchy' : 'V6 密钥派生层级'">
        <defs>
          <marker id="kh-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
        </defs>

        <text x="20" y="24" class="diag-section-label">
          {{ isEn ? '1. Per-Round OpenMLS 0x0022 Group + Pairwise pqKK → Four Independent Key Domains' : '1. 每轮独立 OpenMLS 0x0022 群组 + 两两 pqKK 通道 → 分离的四类内容密钥' }}
        </text>

        <!-- Sources -->
        <rect x="20" y="40" width="176" height="72" rx="8" class="diag-node diag-node-accent" />
        <text x="108" y="61" text-anchor="middle" class="diag-node-title">OpenMLS 0x0022</text>
        <text x="108" y="78" text-anchor="middle" class="diag-node-sub">ML-KEM-1024 · ML-DSA-87</text>
        <text x="108" y="93" text-anchor="middle" class="diag-node-sub">AES-256-GCM · SHA-384</text>
        <text x="108" y="106" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Ephemeral leaf key/round' : '每轮临时叶密钥，用完即弃' }}</text>

        <rect x="20" y="128" width="176" height="58" rx="8" class="diag-slot-1" />
        <text x="108" y="149" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'Pairwise pqKK pair(s,r)' : '两两定向密钥 pair(s,r)' }}</text>
        <text x="108" y="166" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Only sender s & peer r hold' : '仅 s 与 r 两台设备持有' }}</text>
        <text x="108" y="180" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Reusable across same visit' : '同场次同身份换轮可复用' }}</text>

        <!-- 4 Outputs -->
        <rect x="236" y="38" width="246" height="54" rx="7" class="diag-node" />
        <text x="359" y="58" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Voice Tree Root root(s)' : '发言者语音树根 root(s)' }}</text>
        <text x="359" y="74" text-anchor="middle" class="diag-node-sub">MLS-Export("chirp-v6-voice-tree-v1")</text>
        <text x="359" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? '16-level tree · chirp-voice-tree-v2' : '16 层树 · chirp-voice-tree-v2 换轮' }}</text>

        <rect x="236" y="102" width="246" height="50" rx="7" class="diag-node" />
        <text x="359" y="122" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Chat Chain chain_0(s)' : '发言者聊天链 chain_0(s)' }}</text>
        <text x="359" y="139" text-anchor="middle" class="diag-node-sub">HKDF("chirp-v6-chat-step") → next || msgKey</text>

        <rect x="236" y="162" width="246" height="52" rx="7" class="diag-badge-box" />
        <text x="359" y="182" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'Chat MAC, Audio & Trust Reports' : '逐人聊天 MAC、音频与核验报告密钥' }}</text>
        <text x="359" y="198" text-anchor="middle" class="diag-node-sub">HKDF(pair(s,r), …) → 32B/37B/26B/42B/35B</text>

        <!-- Right column: Wire artifacts -->
        <rect x="520" y="38" width="220" height="54" rx="7" class="diag-success-box" />
        <text x="630" y="58" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Per-Frame Voice (+30B)' : '逐帧语音载荷（+30 字节）' }}</text>
        <text x="630" y="74" text-anchor="middle" class="diag-node-sub">TOC(1) || GCM || Tag(16) || Idx(2) || Nonce(12)</text>
        <text x="630" y="87" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Spent leaves wiped immediately' : '旧叶与父节点拆分后立即清除' }}</text>

        <rect x="520" y="102" width="220" height="60" rx="7" class="diag-node diag-node-accent" />
        <text x="630" y="122" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Chat / File Descriptor (≤16 KiB)' : '文字 / 文件描述包（≤16 KiB）' }}</text>
        <text x="630" y="138" text-anchor="middle" class="diag-node-sub">{{ isEn ? '1x AES-256-GCM + (N-1) × 32B MAC' : '加密 1 次 + 每位接收者独立 32B HMAC' }}</text>
        <text x="630" y="153" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No long-term author signature!' : '无长期设备签名 → 可否认性基础' }}</text>

        <rect x="520" y="172" width="220" height="50" rx="7" class="diag-amber-box" />
        <text x="630" y="191" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Per-File Random 32B Key' : '每文件独立随机 32B 文件密钥' }}</text>
        <text x="630" y="208" text-anchor="middle" class="diag-node-sub">{{ isEn ? '256 KiB records + HKDF thumb (≤6 KiB)' : '256 KiB 记录加密 + 独立派生缩略图密钥' }}</text>

        <path d="M 196 65 L 234 65" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 196 90 L 216 90 L 216 127 L 234 127" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 196 105 L 210 105 L 210 178 L 234 178" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 196 157 L 218 157 L 218 194 L 234 194" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 482 65 L 518 65" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 482 127 L 518 127" class="diag-line-brand" marker-end="url(#kh-arrow)" />
        <path d="M 482 184 L 502 184 L 502 144 L 518 144" class="diag-line-brand" marker-end="url(#kh-arrow)" />

        <line x1="20" y1="238" x2="740" y2="238" stroke="var(--vp-c-divider)" stroke-dasharray="4 4" />

        <!-- Binary Voice Tree Illustration -->
        <text x="20" y="260" class="diag-section-label">
          {{ isEn ? '2. 16-Level Binary Voice Tree (Example After Sending Frames 0, 1, 2: Only Unused Subtrees Remain)' : '2. 16 层二叉语音密钥树（以刚发完第 0、1、2 帧为例：已消耗节点与父节点均已清除）' }}
        </text>

        <rect x="24" y="274" width="128" height="44" rx="6" class="diag-storage" />
        <text x="88" y="293" text-anchor="middle" class="diag-node-sub">0..7 (Wiped)</text>
        <text x="88" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Split & zeroized' : '已拆分并清零' }}</text>

        <rect x="174" y="274" width="122" height="44" rx="6" class="diag-storage" />
        <text x="235" y="293" text-anchor="middle" class="diag-node-sub">0..1 / 2 (Spent)</text>
        <text x="235" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Never reused' : '用完永不回退' }}</text>

        <rect x="318" y="274" width="128" height="44" rx="6" class="diag-success-box" />
        <text x="382" y="293" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Leaf 3 (Next)' : '叶节点 3（下一帧）' }}</text>
        <text x="382" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Ready for frame #3' : '待分配给第 3 帧' }}</text>

        <rect x="468" y="274" width="126" height="44" rx="6" class="diag-slot-1" />
        <text x="531" y="293" text-anchor="middle" class="diag-badge-title">Subtree [4..7]</text>
        <text x="531" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Kept as 1 node' : '仅存 1 个子树节点' }}</text>

        <rect x="614" y="274" width="126" height="44" rx="6" class="diag-slot-1" />
        <text x="677" y="293" text-anchor="middle" class="diag-badge-title">[8..65535]</text>
        <text x="677" y="309" text-anchor="middle" class="diag-node-sub">{{ isEn ? '≤17 slots in RAM' : '内存最多 17 个槽位' }}</text>

        <text x="380" y="341" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Forward secrecy inside a single round: holding Leaf 3 or Subtree [4..7] cannot derive frames 0..2.' : '单轮内逐帧前向保密：即便后续获取叶 3 或子树 [4..7]，也无法反推已经消耗并清除的第 0～2 帧密钥。' }}
        </text>
      </svg>

      <svg v-else viewBox="0 0 760 300" class="topology-svg" role="img" :aria-label="isEn ? '60s rotation timeline and OOO window' : '60 秒换轮与乱序窗口时间线'">
        <text x="20" y="26" class="diag-section-label">
          {{ isEn ? 'Room Epoch Rotation Clock (Switch Clock vs. Creation Age Clock)' : '双时钟调度：上次切换时钟（48s / 60s）与轮次创建年龄时钟（90s / 120s）' }}
        </text>

        <line x1="36" y1="88" x2="724" y2="88" stroke="var(--vp-c-text-3)" stroke-width="2" />

        <circle cx="64" cy="88" r="5" fill="var(--vp-c-brand-1)" />
        <text x="64" y="72" text-anchor="middle" class="diag-time">t = 0s</text>
        <rect x="20" y="104" width="118" height="52" rx="6" class="diag-slot-0" />
        <text x="79" y="124" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Round N Active' : '第 N 轮激活' }}</text>
        <text x="79" y="141" text-anchor="middle" class="diag-node-sub">{{ isEn ? '3s lease · frame 0+' : '3s 续许可 · 帧号 0 起' }}</text>

        <circle cx="212" cy="88" r="5" fill="var(--vp-c-brand-1)" />
        <text x="212" y="72" text-anchor="middle" class="diag-time">t = 48s</text>
        <rect x="150" y="104" width="132" height="52" rx="6" class="diag-slot-1" />
        <text x="216" y="124" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Prepare N+1' : '提前 12s 准备 N+1' }}</text>
        <text x="216" y="141" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Fresh OpenMLS group' : '独立建新组，原轮不断' }}</text>

        <circle cx="372" cy="88" r="5" fill="var(--vp-c-brand-1)" />
        <text x="372" y="72" text-anchor="middle" class="diag-time">t = 60s</text>
        <rect x="296" y="104" width="152" height="52" rx="6" class="diag-success-box" />
        <text x="372" y="124" text-anchor="middle" class="diag-time-success">{{ isEn ? 'Q + 35B → switch' : 'Q + 35B → 无感 switch' }}</text>
        <text x="372" y="141" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Atomic first permit (Op 76)' : '同包首装许可（ABI 76）' }}</text>

        <circle cx="524" cy="88" r="5" fill="var(--doc-warning)" />
        <text x="524" y="72" text-anchor="middle" class="diag-time-amber">+1s Grace</text>
        <rect x="462" y="104" width="128" height="52" rx="6" class="diag-amber-box" />
        <text x="526" y="124" text-anchor="middle" class="diag-time-amber">{{ isEn ? 'Late Voice ≤1s' : '旧语音余量 ≤1s' }}</text>
        <text x="526" y="141" text-anchor="middle" class="diag-node-sub">{{ isEn ? '0s on leave/revoke!' : '减员/撤权立即归零！' }}</text>

        <circle cx="668" cy="88" r="5" fill="var(--doc-danger)" />
        <text x="668" y="72" text-anchor="middle" class="diag-time-warn">90s / 120s</text>
        <rect x="602" y="104" width="138" height="52" rx="6" class="diag-warn-box" />
        <text x="671" y="124" text-anchor="middle" class="diag-time-warn">{{ isEn ? 'Recovery / Hard Cap' : '90s 恢复 / 120s 截止' }}</text>
        <text x="671" y="141" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'From round creation' : '自本轮创建起算不延长' }}</text>

        <!-- OOO & Audio Boxes box -->
        <rect x="20" y="176" width="352" height="106" rx="8" class="diag-note-box" />
        <text x="36" y="199" class="diag-node-title">{{ isEn ? 'Out-of-Order Reception Window (Voice Tree)' : '语音乱序缺口保留窗口（单轮内）' }}</text>
        <text x="36" y="218" class="diag-node-sub">{{ isEn ? '• Keeps at most 32 skipped frame slots per peer.' : '• 每个发送方向最多暂存 32 个被跳过的帧位置。' }}</text>
        <text x="36" y="236" class="diag-node-sub">{{ isEn ? '• Each gap expires 500 ms after first skipped.' : '• 单个缺口自首次跳过起满 500 毫秒即销毁不可再用。' }}</text>
        <text x="36" y="254" class="diag-node-sub">{{ isEn ? '• Replayed or invalid-tag frames never advance tree.' : '• 重放包与认证失败包直接丢弃，绝不推进接收树。' }}</text>
        <text x="36" y="271" class="diag-node-sub">{{ isEn ? '• Separate from ≤1s cross-round grace (never summed).' : '• 与换轮 ≤1 秒旧接收余量独立生效，不可叠加。' }}</text>

        <rect x="388" y="176" width="352" height="106" rx="8" class="diag-note-box" />
        <text x="404" y="199" class="diag-node-title">{{ isEn ? 'Encrypted Audio (37B) & Trust (42B) Boxes' : '加密音频（37B）与核验（42B）定时报告' }}</text>
        <text x="404" y="218" class="diag-node-sub">{{ isEn ? '• Exchanged every 1s with /room/group/permit.' : '• 随每秒一次的 /room/group/permit 双向加密中继。' }}</text>
        <text x="404" y="236" class="diag-node-sub">{{ isEn ? '• 37B audio_boxes: mic/deafen, echo & sent_next.' : '• 37B audio_boxes：开麦/收听、echo 与 sent_next 进度。' }}</text>
        <text x="404" y="254" class="diag-node-sub">{{ isEn ? '• 42B trust_boxes: row_rev, pairwise mask & echo.' : '• 42B trust_boxes：本机版本、逐对核验位图与新鲜度 echo。' }}</text>
        <text x="404" y="271" class="diag-node-sub">{{ isEn ? '• Same-roster switch adds 35B rotate_boxes + 4× rapid echo.' : '• 同名单换轮另以 35B 补充包原子首装，并补 3 次快速回声。' }}</text>
      </svg>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        Chirp V6 combines <strong>room-level 60s fresh OpenMLS 0x0022 rekeying</strong> (breaking compromise chains across rounds) with <strong>per-frame 16-level binary voice tree ratcheting</strong> (limiting intra-round exposure). Unlike Signal’s Double Ratchet, this is purpose-built for 10-peer low-latency SFU voice rooms.
      </template>
      <template v-else>
        Chirp V6 将<strong>房间级约 60 秒独立重连 OpenMLS 0x0022 建组</strong>（阻断跨轮延续）与<strong>单轮内 16 层语音逐帧二叉密钥树</strong>（收紧单分钟内暴露窗口）结合，并配合每秒 37 字节加密状态包推动静默端清理旧叶。
      </template>
    </figcaption>
  </figure>
</template>
