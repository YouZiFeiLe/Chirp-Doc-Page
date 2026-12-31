<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { Eye, LockKeyhole } from '@lucide/vue'
import DiagramPanel from './DiagramPanel.vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const role = ref(0)
const visible = computed(() => role.value === 0 || role.value === 3)
const views = computed(() => en.value ? [
  ['Your device', 'pier.jpg', 'The photo, filename, file key, and everyone currently in the room', 'If the original photo includes location metadata, recipients will receive it as well. Double-check both the photo and the room roster before you send it.'],
  ['HTTPS proxy', 'Encrypted chunks', 'Transfer ID, chunk number, download ticket, byte range, and timing', 'The filename and file key travel separately inside an encrypted chat message. Make sure authorization headers are excluded from proxy logs.'],
  ['Go server', 'Encrypted chunks', 'Sender, recipients, exact file size, timestamps, and receipt status', 'Go knows which room a transfer belongs to and routes the encrypted file description, without ever being able to read its contents.'],
  ['Pip’s device', 'pier.jpg', 'Receives the filename, file key, and any thumbnail first, then downloads and decrypts the original photo.', 'Pip can save a copy of the original photo. Leaving the room later will not remove copies already saved outside the app.'],
] : [
  ['你的设备', '栈桥.jpg', '原图、文件名、文件密钥，以及此刻房内其他正式成员的名单', '如果原图保留了拍摄位置等信息，收件人也会一并收到。发送前，记得先核对原图和房内名单。'],
  ['HTTPS 反向代理', '加密文件块', '传输号、块号、票据、字节区间与请求时间', '文件名和文件密钥随加密聊天消息单独传递，代理看不到内容；配置反代日志时，请避免记录携带票据的请求头。'],
  ['Go 服务端', '加密文件块', '发送者、收件人、准确文件大小、时间与回执状态', 'Go 知道这次传输属于哪个房间，也能照常转发加密的文件描述，但始终无法解开里面的照片和文件名。'],
  ['小满的设备', '栈桥.jpg', '先收到文件名、文件密钥与可能附带的缩略图；下载并解密原图后即可查看。', '小满可以将原图另存到本地；即便你之后离开房间，也无法撤回她保存在应用外的副本。'],
])
</script>

<template>
  <DiagramPanel v-model="role" :title="en ? 'Who can see the cat on the pier?' : '栈桥上的小猫，谁看得见？'"
    :choices="en ? ['Sender', 'Proxy', 'Go', 'Recipient'] : ['发送者', '反向代理', 'Go 服务端', '接收者']"
    :note="views[role][3]">
    <div class="view">
      <div class="preview">
        <svg v-if="visible" viewBox="0 0 180 126" aria-hidden="true">
          <path fill="#bce5f8" d="M0 0H180V126H0Z"/>
          <circle cx="131" cy="34" r="17" fill="#fff2b7"/>
          <path fill="#80bcb9" d="M0 70L0 35Q16 29 40 51T89 70Z M135 68Q171 39 180 44V71Z"/>
          <path fill="#3e94ae" d="M0 65H180V126H0Z"/>
          <path fill="none" stroke-width="2" stroke="#d7f4f5" stroke-linecap="round" d="M15 82h23m-28 6h14m106-16h22m-17 6h9m-2 14h11"/>
          <path fill="#b26c52" d="M8 126L54 89H119L163 126"/>
          <path stroke="#ffd8a8" stroke-width="6" d="M53 92H120M44 100H129M31 110H142M17 122H157"/>
          <path fill="none" stroke-width="8" stroke="#263e5e" stroke-linecap="round" d="M91 97Q110 107 115 96T127 95"/>
          <path fill="#263e5e" d="M69 97Q66 86 77 72Q65 66 69 56L67 43L79 50Q85 48 92 50L104 43L103 60Q106 66 95 72Q106 89 101 98Q88 102 69 97"/>
          <path fill="none" stroke-width="3" stroke="#ed8861" d="M76 73Q85 77 96 73"/>
          <path fill="none" stroke="#4a6a86" stroke-width="1.6" stroke-linejoin="round" d="M23 22q5-2 8 4 2-6 9-5m4 9q4-1 6 3 2-5 7-4"/>
        </svg>
        <div v-else class="sealed" aria-hidden="true"><LockKeyhole :size="32" /></div>
        <strong>{{ views[role][1] }}</strong>
      </div>
      <div class="fields">
        <b><Eye :size="18" aria-hidden="true" />{{ views[role][0] }}</b>
        <span>{{ views[role][2] }}</span>
      </div>
    </div>
  </DiagramPanel>
</template>

<style scoped>
.view { display: grid; grid-template-columns: minmax(100px, 35%) minmax(0,1fr); align-items: center; gap: 18px; padding: 15px; border-radius: 12px; background-color: var(--vp-c-bg); }
.preview { display: grid; gap: 6px; text-align: center; }
.preview > svg, .sealed { display: block; width: 100%; aspect-ratio: 10 / 7; border-radius: 10px; }
.sealed { display: grid; place-items: center; background: repeating-linear-gradient(135deg, var(--vp-c-bg-soft) 0 7px, var(--vp-c-bg-alt) 7px 11px); color: var(--vp-c-text-2); }
.sealed :deep(svg) { box-sizing: content-box; padding: 10px; border-radius: 12px; background: var(--vp-c-bg); }
strong { font-weight: 550; font-size: 13px; color: var(--vp-c-text-2); }
b { display: flex; align-items: center; gap: 7px; color: var(--vp-c-brand-1); font-size: 15px; }
b svg { flex-shrink: 0; }
.fields { display: grid; gap: 7px; }
@container (max-width: 365px) {
  .view { grid-template-columns: minmax(0,1fr); gap: 12px; }
  .preview { width: min(100%, 150px); justify-self: center; }
}
</style>
