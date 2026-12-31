<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { CircleCheck, CircleMinus, CircleUserRound, Headphones, Monitor, Smartphone } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const choice = ref(0)
const actions = computed(() => en.value
  ? ['Remove from room', 'Ban phone', 'Ban account']
  : ['移出房间', '封禁手机', '封禁账号'])
const results = computed(() => en.value ? [
  'Only this visit ends. Robin can request to join again, even on the same phone.',
  'That phone identity is permanently revoked. Robin can sign in on the registered Mac. Devices paired through the phone keep their own access.',
  'Robin loses access on every device and can no longer recover this account. There is no unban action.',
] : [
  '这次通话结束。林一仍能用同一台手机重新申请入房。',
  '这台手机的设备身份永久失效。林一仍能用已登记的 Mac 登录。曾通过手机配对的设备也保留各自的资格。',
  '林一在所有设备上都不能再用这个账号，也不能再申请恢复。目前没有解封入口。',
])
const nodes = computed(() => [
  { icon: CircleUserRound, label: en.value ? 'Account' : '账号', revoked: choice.value === 2 },
  { icon: Smartphone, label: en.value ? 'Phone' : '手机', revoked: choice.value >= 1 },
  { icon: Monitor, label: 'Mac', revoked: choice.value === 2 },
  { icon: Headphones, label: en.value ? 'Current call' : '本次通话', revoked: true, call: true },
])
</script>

<template>
  <figure class="admin-impact">
    <figcaption>{{ en ? 'Robin is on a call using a phone and also has a registered Mac.' : '林一正在用手机通话，账号下还登记了一台 Mac。' }}</figcaption>
    <div class="choices" role="group" :aria-label="en ? 'Preview the effect of an action' : '预览操作的影响'">
      <button v-for="(action, i) in actions" :key="action" type="button" :aria-pressed="i === choice" @click="choice = i">
        {{ action }}
      </button>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <div class="snapshot">
        <div v-for="node in nodes" :key="node.label" :class="{ ended: node.revoked }">
          <component :is="node.icon" :size="24" aria-hidden="true" />
          <span>{{ node.label }}</span>
          <strong>
            <component :is="node.revoked ? CircleMinus : CircleCheck" :size="15" aria-hidden="true" />
            {{ node.call ? (en ? 'Ended' : '结束') : node.revoked ? (en ? 'Blocked' : '停用') : (en ? 'Allowed' : '可用') }}
          </strong>
        </div>
      </div>
      <p>{{ results[choice] }}</p>
    </div>
  </figure>
</template>

<style scoped>
.admin-impact { container-type: inline-size; padding: clamp(12px, 3vw, 20px); margin: 20px 0 24px; background: var(--vp-c-bg-alt); border: 1px solid var(--doc-border); border-radius: 16px; }
.admin-impact figcaption { font-size: 16px; line-height: 1.6; font-weight: 600; text-align: left; }
.choices { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 6px; margin: 16px 0; }
.choices button { min-height: 44px; padding: 8px 6px; border: 1px solid var(--doc-border); border-radius: 9px; font-size: 14px; font-weight: 550; line-height: 1.35; }
.choices button[aria-pressed="true"] { color: var(--vp-c-brand-1); border-color: currentColor; background: var(--doc-selected); }
.snapshot { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 8px; }
.snapshot > div { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 14px 4px; text-align: center; font-size: 14px; line-height: 1.4; color: var(--doc-success); background: var(--doc-success-bg); border-radius: 10px; }
.snapshot strong { display: flex; align-items: center; gap: 4px; font-size: 14px; color: inherit; }
.snapshot .ended { color: var(--doc-danger); background: var(--doc-danger-bg); }
.vp-doc .admin-impact p { font-size: 15px; margin-bottom: 0; }
@container (max-width: 480px) {
  .snapshot { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .choices { grid-template-columns: 1fr; }
}
</style>
