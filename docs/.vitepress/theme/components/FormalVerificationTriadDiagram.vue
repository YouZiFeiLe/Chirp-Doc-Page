<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowDown, Boxes, CodeXml, FileCheck2, Network } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const view = ref(0)

const choices = computed(() => en.value
  ? ['Three-layer triad', 'Batch 1 · Phases 1–4', 'Batch 2 · Phase 5']
  : ['三层验证联动', '第一批 · 阶段 1–4', '第二批 · 阶段 5'])

const notes = computed(() => en.value ? [
  'Kani checks production Rust functions directly under #[cfg(kani)], TLC explores finite multi-step interleavings, and shared JSON traces keep model and code aligned step by step. Ordinary release builds exclude every proof, spec and replay file.',
  'All four Batch 1 phases passed locally on macOS arm64 (commit dbbf315, 2027-01-01 UTC) and caught two real timing defects before release; independent protocol-maintainer review is still pending.',
  'Batch 2 (Phase 5) breaks the rest of the shared core into 15 planned tasks across six tracks, adding ProVerif protocol models for pqKK/SAS and Miri memory checks for the C-FFI layer.',
] : [
  'Kani 通过 #[cfg(kani)] 直接检验生产 Rust 函数，TLC 穷举有限配置下的多步交错，共享 JSON 轨迹把模型和真实代码步步锁在一起。普通发布构建完全不编入任何证明、规格或回放文件。',
  '第一批次的四个阶段已于 2027-01-01 UTC 在 macOS arm64 上完成本机复验（对应提交 dbbf315），并真实拦下两处边界时序缺陷；协议规则仍待维护者独立复核。',
  '第二批次（第五阶段）将剩余共享核心拆为 6 条主线共 15 项待实施任务，计划引入 ProVerif 验证 pqKK/SAS 握手协议，并用 Miri 核对 C-FFI 边界内存安全。',
])

const triadLayers = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    {
      icon: CodeXml,
      role: t('代码层 · Kani 符号验证', 'Code layer · Kani symbolic proofs'),
      metric: t('40 / 40 入口 · 203 / 203 见证', '40 / 40 harnesses · 203 / 203 covers'),
      detail: t(
        '直接编译生产 Rust 函数，以 CaDiCaL 与 Z3 核对完整整数位宽、溢出与内存安全；12,608 / 12,708 项底层检查通过（余 100 项为已审查的库内不可达保护）。',
        'Verifies production Rust functions directly with CaDiCaL and Z3 across full integer widths, overflow and memory safety; 12,608 / 12,708 checks passed (100 reviewed library-internal unreachable guards).',
      ),
    },
    {
      icon: Network,
      role: t('时序层 · TLA+ / TLC 模型检测', 'Ordering layer · TLA+ / TLC model checking'),
      metric: t('11 / 11 配置 · 970,533 去重状态', '11 / 11 configs · 970,533 distinct states'),
      detail: t(
        '穷举延迟回包、并发回调、解绑、换轮、撤权与时钟跳变的交错顺序；所有队列清空，103 个路径见证齐全，并另用 -fp 1 复查指纹一致。',
        'Explores delayed replies, concurrent callbacks, unbinding, rotation, revocation and clock jumps; all queues emptied with 103 path witnesses and matching -fp 1 cross-checks.',
      ),
    },
    {
      icon: FileCheck2,
      role: t('对齐层 · 共享轨迹回放与自测', 'Alignment layer · Shared replay & self-tests'),
      metric: t('81 / 81 回放 · 12 / 12 验收自测', '81 / 81 replays · 12 / 12 harness self-tests'),
      detail: t(
        '同一份 JSON 轨迹同时驱动 TLC 模型与真实 Rust / C-FFI 代码，消除「模型对、代码偏」；全部库单测共 125 / 125 通过。',
        'Identical JSON traces drive both TLC and real Rust / C-FFI calls so model and code cannot drift; all 125 / 125 Rust library unit tests pass.',
      ),
    },
  ]
})

const batch1Phases = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    {
      num: '01',
      code: 'K1 · R1',
      title: t('报告序号、Nonce 与核验修订', 'Report counters, nonces & revisions'),
      stats: t('7 Kani 入口 · 34 见证 · 无函数替代', '7 Kani harnesses · 34 covers · no stubs'),
      badge: t('本机通过', 'Passed'),
      highlight: false,
    },
    {
      num: '02',
      code: 'P1',
      title: t('一次性票据、连续时钟与许可时限', 'One-shot tickets, clocks & permit bounds'),
      stats: t('6 Kani 入口 · 37 见证 · 3 TLC 配置 · 8 条轨迹（65 步）', '6 Kani harnesses · 37 covers · 3 TLC configs · 8 traces (65 steps)'),
      badge: t('本机通过', 'Passed'),
      highlight: false,
    },
    {
      num: '03',
      code: 'V1 · V2',
      title: t('16 层语音密钥树与提交前复查', '16-level voice key tree & pre-commit checks'),
      stats: t('21 Kani 入口 · 83 见证 · 86 个共用用例 · 捕获并修复提前消费缺陷', '21 Kani harnesses · 83 covers · 86 shared cases · fixed premature consumption'),
      badge: t('捕获缺陷 #1', 'Fixed bug #1'),
      highlight: true,
    },
    {
      num: '04',
      code: 'A1 · A2',
      title: t('原子换轮、交付回执与跨轮报告', 'Atomic rotation, delivery receipts & rollover'),
      stats: t('6 Kani 入口 · 49 见证 · 7 TLC 配置 · 1,560 名单 / 29 切换 / 120 交付', '6 Kani harnesses · 49 covers · 7 TLC configs · 1,560 rosters / 29 switches / 120 handoffs'),
      badge: t('捕获缺陷 #2', 'Fixed bug #2'),
      highlight: true,
    },
  ]
})

const batch2Tracks = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    {
      ids: '5.01',
      title: t('基线冻结与边界核对', 'Baseline freeze & boundaries'),
      detail: t('复核前四阶段输入摘要与前置条件分工', 'Lock Phase 1–4 digests and precondition ownership'),
    },
    {
      ids: '5.02–5.04',
      title: t('全量密钥用途与聊天链', 'Key inventory & chat chains'),
      detail: t('核对 RFC 9420 / 5116 导出与 16 KiB 群聊收发', 'Audit RFC 9420 / 5116 exports and 16 KiB chat send/receive'),
    },
    {
      ids: '5.05–5.06',
      title: t('报告与语音实际用钥', 'Reports & voice actual keying'),
      detail: t('跨方向/跨轮区分与帧号到 frame::seal 对应', 'Cross-direction/round separation and frame::seal mapping'),
    },
    {
      ids: '5.07–5.09',
      title: t('pqKK / SAS 与 ProVerif', 'pqKK / SAS & ProVerif'),
      detail: t('Rust 握手状态机 + ProVerif 独立协议保密证明', 'Rust handshake state machines + ProVerif secrecy proofs'),
    },
    {
      ids: '5.10–5.12',
      title: t('身份、隧道与恢复文件', 'Identity, tunnel & recovery'),
      detail: t('状态验真 vs 访问许可、登录绑定与 v2 双向恢复', 'Status vs access, tunnel login binding & v2 recovery interop'),
    },
    {
      ids: '5.13–5.15',
      title: t('CBOR / C-FFI、Miri 与签收', 'CBOR / C-FFI, Miri & sign-off'),
      detail: t('60 个控制操作、unsafe 义务表、Miri 内存检查与汇总', '60 control ops, unsafe audit, Miri checks & full rerun'),
    },
  ]
})
</script>

<template>
  <DiagramPanel
    v-model="view"
    :title="en ? 'How three verification layers reinforce each other' : '三种验证手段怎样互相兜底？'"
    :choices="choices"
    :note="notes[view]"
  >
    <div v-if="view === 0" class="triad">
      <template v-for="(layer, i) in triadLayers" :key="layer.role">
        <ArrowDown v-if="i" :size="16" class="down" aria-hidden="true" />
        <div class="layer-card">
          <div class="icon-wrap" aria-hidden="true">
            <component :is="layer.icon" :size="19" />
          </div>
          <div class="layer-body">
            <div class="layer-head">
              <strong>{{ layer.role }}</strong>
              <span class="pill">{{ layer.metric }}</span>
            </div>
            <p>{{ layer.detail }}</p>
          </div>
        </div>
      </template>
      <div class="isolation-bar">
        <Boxes :size="16" aria-hidden="true" />
        <span>
          {{ en
            ? 'Release build isolation: #[cfg(kani)] keeps all proofs, specs and traces out of macOS, iOS, Android and Windows release builds (18 C ABI symbols unchanged).'
            : '生产构建严格隔离：#[cfg(kani)] 确保 macOS、iOS、Android 与 Windows 正式构建均不编入证明、规格或回放数据（18 个 C ABI 导出符号保持不变）。' }}
        </span>
      </div>
    </div>

    <div v-else-if="view === 1" class="phase-grid">
      <div
        v-for="phase in batch1Phases"
        :key="phase.num"
        class="phase-card"
        :class="{ highlight: phase.highlight }"
      >
        <div class="phase-top">
          <span class="phase-code">{{ phase.num }} · {{ phase.code }}</span>
          <span class="status-pill" :class="{ catch: phase.highlight }">{{ phase.badge }}</span>
        </div>
        <strong>{{ phase.title }}</strong>
        <p>{{ phase.stats }}</p>
      </div>
    </div>

    <div v-else class="track-grid">
      <div v-for="track in batch2Tracks" :key="track.ids" class="track-card">
        <div class="phase-top">
          <span class="phase-code">{{ track.ids }}</span>
          <span class="status-pill planned">{{ en ? 'Planned' : '待实施' }}</span>
        </div>
        <strong>{{ track.title }}</strong>
        <p>{{ track.detail }}</p>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.triad { display: grid; gap: 5px; }
.layer-card {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  padding: 12px 14px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
  border-radius: 11px;
}
.icon-wrap {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  color: var(--vp-c-brand-1);
  background: var(--doc-selected);
}
.layer-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
}
.layer-body p, .phase-card p, .track-card p {
  margin: 5px 0 0;
  color: var(--vp-c-text-2);
  font-size: 13.5px;
  line-height: 1.55;
}
.pill {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 9px;
  border-radius: 999px;
  color: var(--vp-c-brand-1);
  background: var(--doc-selected);
}
.down { margin-left: 24px; color: var(--vp-c-text-2); }
.isolation-bar {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 8px;
  padding: 10px 13px;
  border-radius: 10px;
  background: var(--doc-success-bg);
  color: var(--doc-success);
  font-size: 13px;
  line-height: 1.55;
  font-weight: 520;
}
.isolation-bar svg { flex-shrink: 0; margin-top: 2px; }

.phase-grid, .track-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.phase-card, .track-card {
  padding: 12px 14px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
  border-radius: 11px;
}
.phase-card.highlight {
  border-color: var(--coast-teal-stroke);
  background: var(--vp-c-bg);
}
.phase-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.phase-code {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
}
.status-pill {
  font-size: 11.5px;
  font-weight: 640;
  padding: 2px 8px;
  border-radius: 999px;
  color: var(--doc-success);
  background: var(--doc-success-bg);
  white-space: nowrap;
}
.status-pill.catch {
  color: var(--coast-teal-ink);
  background: var(--coast-teal-fill);
}
.status-pill.planned {
  color: var(--doc-warning);
  background: var(--doc-warning-bg);
}
.phase-card strong, .track-card strong {
  display: block;
  font-size: 14.5px;
  line-height: 1.4;
}

@container (max-width: 520px) {
  .phase-grid, .track-grid { grid-template-columns: 1fr; }
  .layer-card { grid-template-columns: 32px minmax(0, 1fr); gap: 9px; padding: 10px 11px; }
  .icon-wrap { width: 32px; height: 32px; }
  .down { margin-left: 19px; }
}
</style>
