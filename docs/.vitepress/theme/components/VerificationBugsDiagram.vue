<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ArrowRight } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const bug = ref(0)

const choices = computed(() => en.value
  ? ['Bug 1 · Renewal & old receipt (Phase 4)', 'Bug 2 · Final-sample commit (Phase 3)']
  : ['缺陷一 · 续租延长旧回执（阶段 4）', '缺陷二 · 最终采样提前消费（阶段 3）'])

const notes = computed(() => en.value ? [
  'Negative control: mutating only the expected remaining time in handoff-traces.json from 150 ms to 151 ms caused both TLC (HandoffReplay) and Rust (shared_handoff_matrix) to reject—both observed exactly 150 ms. A separate new frame from the still-valid previous round at 250 ms can still authenticate and receive its own 750 ms receipt.',
  'Isolated A/B replay on baseline commit 5b5503b1 / 221189b6: 74 of 86 cases passed and 12 failed before the fix. Adding only Receipt::check_receive_commit brought all 86 cases to green while keeping the original voice tree and permit logic intact.',
] : [
  '反向对照验证：仅在临时副本里把 handoff-traces.json 中的预期剩余时间从 150 毫秒改成 151 毫秒，TLC（HandoffReplay）与 Rust（shared_handoff_matrix）同时报错，实际观测值均为 150 毫秒。若旧轮仍在宽限期内，第 250 毫秒新抵达的另一帧仍可重新认证并获得自己的 750 毫秒新回执。',
  '隔离对照复现（基线提交 5b5503b1 / 221189b6）：修复前 86 个共享用例中 74 项通过、12 项失败；仅补入 Receipt::check_receive_commit 复查后，86 项全部通过，同时完整保留原有语音树与许可逻辑。',
])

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
    :title="en ? 'Two real timing bugs caught during verification' : '形式化验证真实拦下的两处边界缺陷'"
    :choices="choices"
    :note="notes[bug]"
  >
    <div v-if="bug === 0" class="bug-body">
      <div class="axis-card">
        <div class="axis-caption">
          {{ en
            ? 'Previous-round grace runs to 1,000 ms; new active round starts with a 250 ms permit'
            : '上一轮接收宽限到 1,000 ms；当前新轮初始只持有一份 250 ms 短许可' }}
        </div>
        <div
          class="axis"
          role="img"
          :aria-label="en
            ? 'Timeline: at 0 ms a previous-round receipt is issued capped at 250 ms; at 100 ms op 65 renews the active round; the old receipt keeps 150 ms left and expires at 250 ms even though previous-round grace runs to 1000 ms.'
            : '时间轴：第 0 毫秒签发受 250 毫秒约束的旧帧回执，第 100 毫秒操作 65 为当前轮续租，旧回执仍只剩 150 毫秒并在第 250 毫秒拒绝交付，尽管旧轮宽限本身持续到 1000 毫秒。'"
        >
          <div class="rail">
            <div class="rail-seg passed" />
            <div class="rail-seg frozen" />
            <div class="rail-seg grace" />
          </div>
          <div class="tick t0"><span>0 ms</span><small>{{ en ? 'Issue receipt' : '签发回执' }}</small></div>
          <div class="tick t100"><span>100 ms</span><small>{{ en ? 'Op 65 renew' : '65 续租当前轮' }}</small></div>
          <div class="tick t250 danger"><span>250 ms</span><small>{{ en ? 'Old receipt ends' : '旧回执截止' }}</small></div>
          <div class="tick t1000"><span>1000 ms</span><small>{{ en ? 'Grace ends' : '旧宽限截止' }}</small></div>
        </div>
      </div>

      <div class="compare">
        <div class="box before">
          <span class="tag bad">{{ en ? 'Before fix · c3b46fce' : '修复前 · c3b46fce' }}</span>
          <strong>{{ en ? 'Renewal stretched in-flight receipt to 900 ms' : '续租后旧回执被意外拉长到 900 ms' }}</strong>
          <p>
            {{ en
              ? 'Rechecks read the newly renewed active-round deadline instead of the deadline frozen when the frame was accepted, letting an already-in-flight receipt outlive its original 250 ms cap.'
              : '复查阶段直接读取续租后的当前轮新截止，没有记住签发回执那一刻更早的 250 ms 上限，导致已在途的旧帧回执平白多出 750 ms 寿命。' }}
          </p>
        </div>
        <div class="box after">
          <span class="tag good">{{ en ? 'After fix · b9c79a5f / dbbf3152' : '修复后 · b9c79a5f / dbbf3152' }}</span>
          <strong>{{ en ? 'Frozen at issue: 150 ms left at 100 ms, denied at 250 ms' : '签发即冻结：100 ms 时仅剩 150 ms，250 ms 准点拒绝' }}</strong>
          <p>
            {{ en
              ? 'Receipt::for_delivery freezes min(receipt.until, active.deadline()) before releasing the read guard; rechecks take the earliest live limit so a receipt can only shorten, never extend.'
              : 'Receipt::for_delivery 在释放读锁前即固定 min(原上限, 签发时活动轮截止)；复查时再与当前授权及来源截止取最小，上限只能缩短、绝不延长。' }}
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
          <span class="tag good">{{ en ? 'After fix · c3b46fce / dbbf3152' : '修复后 · c3b46fce / dbbf3152' }}</span>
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
