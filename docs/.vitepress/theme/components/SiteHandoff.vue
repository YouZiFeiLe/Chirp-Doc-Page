<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { Database, KeyRound, Laptop, Server, Usb } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="handoff">
    <figcaption>{{ en ? 'Where the files go after initialization' : '初始化完成后，各文件该放到哪里' }}</figcaption>
    <div class="map">
      <div class="machine">
        <Laptop aria-hidden="true" :size="34" />
        <strong>{{ en ? 'Trusted computer' : '可信电脑' }}</strong>
        <span>chirp init</span>
      </div>
      <div class="route">
        <div class="source">
          <Usb aria-hidden="true" :size="22" />
          <span>server-root.chirproot</span>
        </div>
        <svg width="38" height="20" viewBox="0 0 38 20" aria-hidden="true"><path d="M2 10H35M28 3l7 7-7 7"/></svg>
        <div class="target">
          <KeyRound aria-hidden="true" :size="22" />
          <strong>{{ en ? 'Keep offline' : '离线保存' }}</strong>
          <small>{{ en ? 'Store the password separately' : '口令分开保管' }}</small>
        </div>
      </div>
      <div class="route transfer">
        <div class="source">
          <Database aria-hidden="true" :size="22" />
          <span>data/</span>
        </div>
        <svg width="38" height="20" viewBox="0 0 38 20" aria-hidden="true"><path d="M2 10H35M28 3l7 7-7 7"/></svg>
        <div class="target">
          <Server aria-hidden="true" :size="22" />
          <strong>{{ en ? 'Send to server' : '上传至服务器' }}</strong>
          <small>{{ en ? 'Private, authenticated transfer' : '经加密且验证身份的通道' }}</small>
        </div>
      </div>
    </div>
  </figure>
</template>

<style scoped>
.handoff { container-type: inline-size; margin: 22px 0 26px; border: 1px solid var(--doc-border); padding: clamp(12px,3vw,22px); border-radius: 16px; }
.handoff figcaption { font-size: 16px; font-weight: 650; text-align: start; margin: 0 0 14px; }
.map { display: grid; grid-template-columns: 24% 1fr; gap: 10px; font-size: 14px; text-align: center; line-height: 1.55; }
.machine, .route { display: grid; align-content: center; padding: 14px 9px; background: var(--vp-c-bg-alt); border-radius: 12px; }
.machine { grid-row: 1/3; justify-items: center; gap: 6px; color: var(--vp-c-text-1); }
.route { grid-template-columns: 1fr 32px 1fr; gap: 7px; align-items: center; color: var(--doc-warning); background: var(--doc-warning-bg); }
.source, .target { display: grid; justify-items: center; gap: 3px; min-width: 0; }
.route > svg { stroke: currentColor; stroke-width: 2; fill: none; stroke-linecap: round; width: 100%; }
.handoff span { font-family: var(--vp-font-family-mono); font-size: 13px; overflow-wrap: anywhere; }
.handoff small { font-size: 13px; }
.transfer { color: var(--vp-c-brand-2); background: var(--doc-tag); }
@container (max-width: 545px) {
  .map { grid-template-columns: 1fr; }
  .machine { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px; padding: 10px; }
  .machine svg { width: 22px; height: 22px; }
}
@container (max-width: 380px) {
  .route { grid-template-columns: 1fr; }
  .route > svg { width: 32px; transform: rotate(90deg); justify-self: center; margin: 3px 0; }
  .machine span { width: 100%; }
}
</style>
