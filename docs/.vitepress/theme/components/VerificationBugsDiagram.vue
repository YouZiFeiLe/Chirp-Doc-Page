<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowRight } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const bug = ref(0)

const choices = computed(() => en.value
  ? [
      'Bug 1 · Renewal & mid-flight shortening (Phase 4 + review)',
      'Bug 2 · Rejected short permit mutating audio (Phase 2 review)',
      'Bug 3 · Final-sample commit (Phase 3)',
    ]
  : [
      '缺陷一 · 续租与中途缩短回执（阶段 4 + 复核）',
      '缺陷二 · 短许可拒绝提前提交进度（阶段 2 复核）',
      '缺陷三 · 最终采样提前消费语音帧（阶段 3）',
    ])

const notes = computed(() => en.value ? [
  'Negative control & review hardening: mutating the expected remaining time in handoff-traces.json from 150 ms to 151 ms fails both TLC (HandoffReplay) and Rust (shared_handoff_matrix). On top of freezing the active deadline at issue, 6 afterShorten cases, cut-then-renew, Kani harness a2_receipt_history and a 512 × 615 native history replay confirm that shortening then renewing can never restore lost time.',
  'Review regression (rejected_short_permit_does_not_apply_audio): keeping an old permit alive to 3,000 ms while a 300 ms permit requested at 100 ms hits 400 ms on its final clock read rejects the renewal without advancing the receive tree (next stays 1, frame 0 keeps its 600 ms deadline) or mutating display/send receipts; the claimed ticket is still consumed.',
  'Isolated A/B replay on baseline commit 5b5503b1 / 221189b6: 74 of 86 cases passed and 12 failed before the fix. Adding only Receipt::check_receive_commit brought all 86 cases to green while keeping the original voice tree and permit logic intact.',
] : [
  '反向对照与复核加固：仅将 handoff-traces.json 中的预期余量从 150 ms 改成 151 ms，TLC（HandoffReplay）与 Rust（shared_handoff_matrix）即同步报错。在签发时冻结截止的基础上，新增 6 项 afterShorten 用例、cut-then-renew 轨迹、Kani 入口 a2_receipt_history 与 512 组 × 615 次原生回放，验证先缩短再续租同样无法恢复被截去的时间。',
  '复核回归（rejected_short_permit_does_not_apply_audio）：保留截止 3,000 ms 的旧许可，100 ms 申请 300 ms 短许可且最后一次采样恰到 400 ms 时，拒绝新许可后接收树 next 保持为 1、帧 0 截止保持 600 ms，原显示与发送回执不被改写，但已认领票据仍被正常消费。',
  '隔离对照复现（基线提交 5b5503b1 / 221189b6）：修复前 86 个共享用例中 74 项通过、12 项失败；仅补入 Receipt::check_receive_commit 复查后，86 项全部通过，同时完整保留原有语音树与许可逻辑。',
])

const permitSteps = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    { step: '1', label: t('旧许可有效至 3,000 ms', 'Old permit live to 3,000 ms'), state: 'normal' },
    { step: '2', label: t('100 ms 申请 300 ms 短许可', '100 ms asks for 300 ms permit'), state: 'normal' },
    { step: '3', label: t('认证音频状态与进度包', 'Authenticate audio status'), state: 'normal' },
    { step: '4', label: t('最终读钟恰到 400 ms 到期', 'Final sample hits 400 ms'), state: 'alert' },
    { step: '5', label: t('拒绝并保持音频与树不变', 'Reject without mutating tree'), state: 'guard' },
  ]
})

const checkpoints = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    { step: '1–3', label: t('试算与选轮', 'Trial & match'), state: 'normal' },
    { step: '4', label: t('复查通过', 'Recheck OK'), state: 'normal' },
    { step: '5', label: t('最终读钟：解绑或当前轮到期', 'Final sample: unbind or active ends'), state: 'alert' },
    { step: '6', label: t('Tree::commit 推进接收树', 'Tree::commit mutates tree'), state: 'guard' },
    { step: '7', label: t('交付明文', 'Deliver plaintext'), state: 'muted' },
  ]
})
</script>

<template>
  <DiagramPanel
    v-model="bug"
    :title="en ? 'Real timing and commit-boundary bugs caught and fixed in Batch 1' : '第一批次形式化验证与复核真实拦下的边界缺陷'"
    :choices="choices"
    :note="notes[bug]"
  >
    <div v-if="bug === 0" class="bug-body">
      <div class="axis-card">
        <div class="axis-caption">
          {{ en
            ? 'Previous-round grace runs to 1,000 ms; active round starts at 250 ms (or starts at 3,000 ms and is shortened to 250 ms before op 65 renews at 100 ms)'
            : '上一轮接收宽限到 1,000 ms；当前轮初始短许可为 250 ms，或签发后先被缩短到 250 ms、再于 100 ms 经操作 65 续租至 3,100 ms' }}
        </div>
        <div
          class="axis"
          role="img"
          :aria-label="en
            ? 'Timeline: a receipt issued at 0 ms is bounded by a 250 ms active-round limit (at issue or via mid-flight shortening); at 100 ms op 65 renews the active round; the old receipt keeps 150 ms left and expires at 250 ms even though previous-round grace runs to 1000 ms.'
            : '时间轴：第 0 毫秒签发的回执受 250 毫秒当前轮上限约束（签发时已短或签发后中途缩短），第 100 毫秒操作 65 为当前轮续租，该回执仍只剩 150 毫秒并在第 250 毫秒拒绝交付，尽管旧轮宽限持续到 1000 毫秒。'"
        >
          <div class="rail">
            <div class="rail-seg passed" />
            <div class="rail-seg frozen" />
            <div class="rail-seg grace" />
          </div>
          <div class="tick t0"><span>0 ms</span><small>{{ en ? 'Issue (or cut → 250)' : '签发 / 中途缩至 250' }}</small></div>
          <div class="tick t100"><span>100 ms</span><small>{{ en ? 'Op 65 renew' : '65 续租当前轮' }}</small></div>
          <div class="tick t250 danger"><span>250 ms</span><small>{{ en ? 'Receipt ends' : '旧回执截止' }}</small></div>
          <div class="tick t1000"><span>1000 ms</span><small>{{ en ? 'Grace ends' : '旧宽限截止' }}</small></div>
        </div>
      </div>

      <div class="compare">
        <div class="box before">
          <span class="tag bad">{{ en ? 'Before fix · c3b46fce / a2edfab9' : '修复前 · c3b46fce / a2edfab9' }}</span>
          <strong>{{ en ? 'Renewal stretched in-flight receipt back to 900 ms' : '续租让已在途回执重新回到 900 ms' }}</strong>
          <p>
            {{ en
              ? 'c3b46fce read the renewed active deadline instead of freezing it at issue; a2edfab9 still missed a mid-flight shorten-then-renew (3,000 → 250 → 3,100 ms), reporting 900 ms left at 100 ms.'
              : 'c3b46fce 复查时直接读取续租后的新截止；a2edfab9 虽在签发时冻结了截止，但遇到签发后先缩短到 250 ms、再于 100 ms 续租到 3,100 ms 时，两个采样点仍漏掉中间缩短，依旧返回 900 ms。' }}
          </p>
        </div>
        <div class="box after">
          <span class="tag good">{{ en ? 'After fix · 4c52973' : '修复后 · 4c52973' }}</span>
          <strong>{{ en ? 'Frozen at issue + 32-slot shorten history: 150 ms left, denied at 250 ms' : '签发冻结 + 32 槽缩短历史：100 ms 仅剩 150 ms，250 ms 拒绝' }}</strong>
          <p>
            {{ en
              ? 'Receipt::for_delivery freezes the active deadline at issue, and each binding’s 32-slot ReceiptHistory records every op 65 shortening without changing the 2-u64 public Receipt or C ABI; evicted older receipts are rejected early.'
              : 'Receipt::for_delivery 在签发时冻结当前轮上限，每个绑定另用 32 槽 ReceiptHistory 记录历次操作 65 缩短（不改动公开双 u64 回执与 C ABI）；收发均受签发后历次缩短中的最早截止约束，淘汰的旧回执提前拒绝。' }}
          </p>
        </div>
      </div>
    </div>

    <div v-else-if="bug === 1" class="bug-body">
      <div class="flow-card">
        <div class="flow-row">
          <template v-for="(cp, i) in permitSteps" :key="cp.step">
            <ArrowRight v-if="i" :size="15" class="flow-arrow" aria-hidden="true" />
            <div class="cp" :class="cp.state">
              <span class="cp-num">{{ cp.step }}</span>
              <span class="cp-label">{{ cp.label }}</span>
            </div>
          </template>
        </div>
      </div>

      <div class="compare">
        <div class="box before">
          <span class="tag bad">{{ en ? 'Before fix · a2edfab9' : '修复前 · a2edfab9' }}</span>
          <strong>{{ en ? 'Permit rejected at 400 ms, yet audio sequence & tree already advanced' : '短许可在 400 ms 被拒，却已提前推进音频序号与接收树' }}</strong>
          <p>
            {{ en
              ? 'When the prior permit was still valid to 3,000 ms and a 300 ms permit expired right on the final clock sample (400 ms), op 65 rejected the permit but had already applied authenticated audio status—advancing report sequence 1 → 2 and mutating receive progress.'
              : '旧许可仍有效至 3,000 ms，100 ms 申请的 300 ms 短许可在最后一次读钟（400 ms）恰逢到期时，原实现虽拒绝安装新许可，却已在最终采样前应用了音频状态，把接收报告序号从 1 推到 2 并提前推进接收树。' }}
          </p>
        </div>
        <div class="box after">
          <span class="tag good">{{ en ? 'After fix · 4c52973' : '修复后 · 4c52973' }}</span>
          <strong>{{ en ? 'Staged metadata commits only after the final check passes' : '先暂存元数据，最终采样通过后在同一写锁内统一提交' }}</strong>
          <p>
            {{ en
              ? 'Session::finish_permit now stages only Fresh counters, display metadata and pending tree advancement (keeping Channel, Secret and Tree non-Clone), committing reports, shortenings, permit and tree together only after the final sample succeeds.'
              : 'Session::finish_permit 在最终采样前仅暂存 Fresh 计数、显示元数据与待推进帧号（Channel、Secret 与 Tree 保持不可 Clone），待最后一次检查通过后再在同一写锁内统一提交；失败时仍消费已认领票据并清理过期状态。' }}
          </p>
        </div>
      </div>
    </div>

    <div v-else class="bug-body">
      <div class="flow-card">
        <div class="flow-row">
          <template v-for="(cp, i) in checkpoints" :key="cp.step">
            <ArrowRight v-if="i" :size="15" class="flow-arrow" aria-hidden="true" />
            <div class="cp" :class="cp.state">
              <span class="cp-num">{{ cp.step }}</span>
              <span class="cp-label">{{ cp.label }}</span>
            </div>
          </template>
        </div>
      </div>

      <div class="compare">
        <div class="box before">
          <span class="tag bad">{{ en ? 'Before fix · 5b5503b1 / 8dcbd9f' : '修复前 · 5b5503b1 / 8dcbd9f' }}</span>
          <strong>{{ en ? 'Rejected output, yet already consumed the leaf (74 / 86)' : '虽拒绝输出明文，却已提前消费语音帧（74 / 86）' }}</strong>
          <p>
            {{ en
              ? 'When unbinding (rx, 1, sample) or active-round expiry (rx, 2, activeEnd) struck during the 5th clock read, Tree::commit still advanced next (0 → 1) or evicted a still-valid late frame.'
              : '在第 5 次最终读钟期间发生解绑（rx, 1, sample）或当前轮先到期（rx, 2, activeEnd）时，接口虽返回拒绝且不吐明文，却已调用 Tree::commit 把 next 从 0 推到 1 或误删有效迟到帧。' }}
          </p>
        </div>
        <div class="box after">
          <span class="tag good">{{ en ? 'After fix · 4c52973' : '修复后 · 4c52973' }}</span>
          <strong>{{ en ? 'Pre-commit gate preserves the leaf (86 / 86)' : '提交前复查拦截，完好保留未交付帧位（86 / 86）' }}</strong>
          <p>
            {{ en
              ? 'Receipt::check_receive_commit verifies frame admissibility, source/auth limits, active-round deadline and binding generation before Tree::commit, so rebinding can still decrypt frame 0.'
              : '在 Tree::commit 之前新增 Receipt::check_receive_commit，统一核对帧资格、来源与授权、当前轮截止及绑定代次；解绑后重新绑定仍可正常解开第 0 帧。' }}
          </p>
        </div>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.bug-body { display: grid; gap: 12px; }
.axis-card, .flow-card {
  padding: 14px 16px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
  border-radius: 12px;
}
.axis-caption {
  font-size: 13px;
  color: var(--vp-c-text-2);
  margin-bottom: 14px;
}
.axis {
  position: relative;
  height: 76px;
  margin: 4px 10px 0;
}
.rail {
  position: absolute;
  left: 0;
  right: 0;
  top: 26px;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  display: grid;
  grid-template-columns: 18% 27% 55%;
}
.rail-seg.passed { background: var(--coast-front-stroke); }
.rail-seg.frozen { background: var(--coast-teal-stroke); }
.rail-seg.grace { background: var(--doc-border); }
.tick {
  position: absolute;
  top: 0;
  display: grid;
  justify-items: center;
  transform: translateX(-50%);
  text-align: center;
}
.tick::before {
  content: '';
  position: absolute;
  top: 23px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--vp-c-bg);
  border: 3px solid var(--vp-c-brand-1);
}
.tick.danger::before {
  border-color: var(--doc-danger);
  background: var(--doc-danger-bg);
}
.tick span {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.tick small {
  margin-top: 22px;
  font-size: 11.5px;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}
.tick.danger span, .tick.danger small { color: var(--doc-danger); font-weight: 640; }
.t0 { left: 0; transform: none; justify-items: start; }
.t0::before { left: 0; }
.t100 { left: 18%; }
.t250 { left: 45%; }
.t1000 { left: 100%; transform: translateX(-100%); justify-items: end; }
.t1000::before { right: 0; }

.flow-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.flow-arrow { color: var(--vp-c-text-2); flex-shrink: 0; }
.cp {
  flex: 1 1 112px;
  display: grid;
  gap: 3px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--doc-border);
  background: var(--vp-c-bg-alt);
}
.cp.alert {
  border-color: var(--doc-danger-border);
  background: var(--doc-danger-bg);
  color: var(--doc-danger);
}
.cp.guard {
  border-color: var(--coast-teal-stroke);
  background: var(--coast-teal-fill);
  color: var(--coast-teal-ink);
}
.cp.muted { opacity: 0.78; }
.cp-num {
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 700;
  opacity: 0.85;
}
.cp-label { font-size: 12.5px; font-weight: 600; line-height: 1.35; }

.compare {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.box {
  padding: 13px 14px;
  border-radius: 11px;
  background: var(--vp-c-bg);
  border: 1px solid var(--doc-border);
}
.box.before { border-color: var(--doc-danger-border); }
.box.after { border-color: var(--doc-success-border); }
.tag {
  display: inline-block;
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  margin-bottom: 7px;
}
.tag.bad { color: var(--doc-danger); background: var(--doc-danger-bg); }
.tag.good { color: var(--doc-success); background: var(--doc-success-bg); }
.box strong { display: block; font-size: 14px; line-height: 1.45; }
.box p { margin: 6px 0 0; font-size: 13.5px; line-height: 1.6; color: var(--vp-c-text-2); }

@container (max-width: 540px) {
  .compare { grid-template-columns: 1fr; }
  .axis { margin: 4px 2px 0; height: 84px; }
  .tick small { font-size: 10.5px; }
  .flow-arrow { display: none; }
}
</style>
