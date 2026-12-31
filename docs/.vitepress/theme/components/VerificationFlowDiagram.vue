<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Laptop, Smartphone } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const step = ref(0)
const rows = computed(() => en.value ? [
  ['Commitment', 'The phone sends the exchange ID, both fingerprints, a temporary public key, a commitment to its random value and a digest of the first encapsulation.'],
  ['Reply', 'The laptop sends its random value and a digest of the fourth message. It has already prepared both of its encapsulations.'],
  ['Reveal', 'The phone reveals its random value and encapsulation and repeats the temporary public key. The laptop checks them against the first message.'],
  ['Check', 'The laptop sends the two encapsulations. The phone checks the message against the digest from step 2. The two people can now compare all three groups of digits.'],
] : [
  ['先承诺', '手机发送交换编号、双方指纹、临时公钥、对自己随机数的承诺，以及第一份封装密文的摘要。'],
  ['给摘要', '电脑发回自己的随机数和第四包的摘要。发往手机临时公钥和互认公钥的两份封装，这时就已选定。'],
  ['揭晓', '手机公开自己的随机数和第一份封装密文，再发一次临时公钥。电脑对照第一包检查这三项。'],
  ['查验', '电脑把两份封装一起发出。手机用第二包里的摘要核对整包。现在，两个人可以逐组核对屏幕上的数字了。'],
])
</script>

<template>
  <DiagramPanel v-model="step" :title="en ? 'How two friends get their short code' : '两位朋友要核对的数字从哪儿来？'"
    :choices="rows.map(([label], i) => (i + 1) + ' · ' + label)" :note="rows[step][1]">
    <div class="exchange" aria-hidden="true">
      <div class="endpoint"><Smartphone :size="24" />{{ en ? 'Phone' : '手机' }}</div>
      <div class="messages">
        <div v-for="([title], i) in rows" :key="i" :class="{ back: i % 2, active: i === step }">
          <span>{{ title }}</span>
          <svg viewBox="0 0 14 16" focusable="false"><path d="M3 2L10 8L3 14" /></svg>
        </div>
      </div>
      <div class="endpoint"><Laptop :size="24" />{{ en ? 'Laptop' : '电脑' }}</div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.exchange { display: grid; grid-template-columns: auto 1fr auto; align-items: stretch; padding-top: 3px; }
.endpoint {
  display: grid;
  place-content: center; justify-items: center;
  gap: 5px; padding: 0 clamp(6px, 2.5cqw, 18px);
  border-radius: 10px;
  background: var(--doc-selected);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
.endpoint:last-child { background: var(--doc-success-bg); color: var(--doc-success); }
.messages { display: grid; gap: 6px; }
.messages div { color: var(--vp-c-text-2); display: grid; place-items: center; min-height: 34px; position: relative; }
.messages div::before { content: ''; height: 1px; background: currentColor; width: calc(100% - 8px); position: absolute; }
.messages svg { position: absolute; right: 1px; top: calc(50% - 8px); width: 14px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; }
.messages .back svg { transform: rotate(180deg); left: 1px; }
.messages span { background: var(--vp-c-bg-alt); padding: 2px 7px; z-index: 1; border-radius: 5px; }
.messages .active { color: var(--vp-c-brand-1); font-weight: 650; }
.messages .active span { background: var(--doc-selected); }
.messages .back.active { color: var(--doc-success); }
.messages .back.active span { background: var(--doc-success-bg); }
.messages .active::before { height: 2px; }
.messages .active svg { stroke-width: 2.4; }
@container (max-width: 340px) {
  .exchange { font-size: 13px; }
  .messages span { padding-inline: 3px; }
  .endpoint { padding-inline: 4px; }
}
</style>
