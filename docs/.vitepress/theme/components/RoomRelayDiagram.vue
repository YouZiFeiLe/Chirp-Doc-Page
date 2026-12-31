<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowRight, AudioLines, Files, LockKeyhole, MessageCircle, RotateCw, Server } from '@lucide/vue'

const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const route = ref(0)
const take = ref(0)
const diagram = ref<HTMLElement>()
let reveal: IntersectionObserver | undefined
onMounted(() => {
  if (!diagram.value || !('IntersectionObserver' in window)) return
  reveal = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    if (!take.value) take.value++
    reveal?.disconnect()
  }, { threshold: .48 })
  reveal.observe(diagram.value)
})
onUnmounted(() => reveal?.disconnect())
const routes = computed(() => {
  const t = (zh: string, english: string) => en.value ? english : zh
  return [
    {
      title: t('语音通话', 'Voice'), icon: AudioLines, service: 'LiveKit', packet: t('加密语音帧', 'Encrypted audio'),
      detail: t('只传一份，全房收听', 'One upload, relayed to all listeners'),
      caption: t('话音一落，设备把 Opus 语音逐帧加密，只向服务器上传一份。LiveKit 作为盲转发节点把密文分发给正在收听的小满和海盐，两人的设备各自校验、解密后再播放。',
        'Your device encrypts each Opus voice frame and uploads a single stream. LiveKit blindly relays the ciphertext to Pip and Sal, whose devices independently verify and decrypt each frame before playback.'),
      number: '100 B → 130 B',
      fact: t('以 100 字节的 Opus 包为例：首字节 TOC 保持可见，其余 99 字节加密，再加上 16B 认证标签、2B 帧号和 12B 随机数，总共只多出 30 字节。',
        'For a 100-byte Opus packet, the 1-byte TOC stays visible while 99 bytes are encrypted; the 16B tag, 2B frame index, and 12B nonce add 30 bytes total.'),
      link: '/reference/e2ee-v6#per-frame-voice', next: t('拆开一帧语音看看', 'Inspect a voice frame'),
    },
    {
      title: t('房间聊天', 'Chat'), icon: MessageCircle, service: t('Go 服务', 'Go server'), packet: t('加密消息', 'Encrypted text'),
      detail: t('正文加密一次，认证码一人一份', 'Encrypted once, authenticated per recipient'),
      caption: t('发出一句文字时，正文只需加密一次，同时为小满和海盐各自附上一枚独立的对称认证码（MAC）。Go 服务把密文推送到两人的房间事件流，各自只验属于自己的那一枚。',
        'Your device encrypts the message body once and appends an individual symmetric MAC for Pip and for Sal. The Go server pushes the ciphertext over their room streams, and each device verifies its own tag automatically.'),
      number: '2 × 33 B',
      fact: t('每位收件人对应 1 字节名单槽位与 32 字节认证码，图里两位朋友合计多占 66 字节。',
        'Each recipient adds a 1-byte roster slot and a 32-byte MAC—66 bytes in total for the two friends shown.'),
      link: '/reference/e2ee-v6#chat', next: t('看消息怎样严守顺序', 'See how chat enforces order'),
    },
    {
      title: t('分享文件', 'Files'), icon: Files, service: t('文件服务', 'File service'), packet: t('加密文件块', 'Encrypted chunks'),
      detail: t('密钥走聊天，原件走独立车道', 'Key travels in chat, chunks take the freight lane'),
      caption: t('文件名、缩略图和随机密钥随加密群聊先行送达；百兆原件则切分成密文块走外层 HTTPS 上传，小满和海盐凭各自的单次票据下载。之后才进房的新成员领不到这份文件的票据。',
        'The filename, thumbnail, and random file key arrive first inside encrypted chat. The full file uploads as encrypted chunks over HTTPS, and Pip and Sal fetch it with single-use tickets—later arrivals cannot claim a ticket.'),
      number: t('最多 15 分钟', 'Up to 15 minutes'),
      fact: t('从站点首次预留空间起算，上传与下载共享这 15 分钟窗口，超时即清理。',
        'The 15-minute window starts at first reservation and covers both upload and download.'),
      link: '/reference/attachments#path', next: t('看附件传输全流程', 'Follow the full file transfer'),
    },
  ]
})
const active = computed(() => routes.value[route.value])
const connections = ['M110 100 H500', 'M500 100 C670 100 680 46 890 46', 'M500 100 C670 100 680 154 890 154']
const people = computed(() => [
  { id: 'robin', name: en.value ? 'You' : '你' },
  { id: 'pip', name: en.value ? 'Pip' : '小满' },
  { id: 'sal', name: en.value ? 'Sal' : '海盐' },
])
function choose(index: number) {
  route.value = index
  take.value++
}
</script>

<template>
  <section class="relay" :aria-label="en ? 'Three ways content travels in a room' : '看看房间里三种内容怎么传'">
    <div class="buttons" role="group" :aria-label="en ? 'Choose content' : '切换内容'">
      <button v-for="(item,index) in routes" :key="index" :aria-pressed="index === route"
        type="button" @click="choose(index)">
        <component :is="item.icon" :size="18" aria-hidden="true" />{{ item.title }}
      </button>
    </div>
    <div ref="diagram" class="diagram">
      <div class="scene" aria-hidden="true">
        <svg :key="take" viewBox="0 0 1000 200" preserveAspectRatio="none" focusable="false">
          <g v-for="(curve,i) in connections" :key="i">
            <path :d="curve" class="track" />
            <path v-if="take" :d="curve" class="packet" pathLength="100" :class="{ branch: i }" />
          </g>
          <path class="arrows" d="M369 95 l11 5 -11 5 M739 53 l12 4 -8 6 M739 147 l12 -4 -8 -6" />
        </svg>
        <div v-for="person in people" :key="person.id" class="person" :class="person.id">
          <img :src="withBase('/portraits/' + person.id + '.png')" width="68" height="68" loading="lazy" alt="" />
          <span>{{ person.name }}</span>
        </div>
        <div class="person service">
          <div class="box"><Server :size="26" /></div>
          <span>{{ active.service }}</span>
        </div>
        <span class="signal">
          <LockKeyhole :size="15" />{{ active.packet }}
        </span>
      </div>
      <button type="button" class="again" @click="take++">
        <RotateCw :size="15" aria-hidden="true" />{{ en ? 'Replay' : '再看一次' }}
      </button>
    </div>
    <div class="legend" aria-live="polite" aria-atomic="true">
      <div>
        <b>{{ active.detail }}</b>
        <p>{{ active.caption }}</p>
        <a :href="withBase((en ? '/en' : '') + active.link)">{{ active.next }}<ArrowRight :size="16" aria-hidden="true" /></a>
      </div>
      <div class="figures">
        <b>{{ active.number }}</b>
        <p>{{ active.fact }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.relay { container-type: inline-size; margin: 20px 0; }
.buttons { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 6px; background: var(--vp-c-bg-alt); border: 1px solid var(--doc-border); border-radius: 15px; }
.buttons button, .again { display: flex; justify-content: center; align-items: center; min-height: 46px; color: var(--vp-c-text-2); gap: 9px; font-weight: 600; font-size: 15px; line-height: 1.3; border-radius: 10px; }
.buttons button[aria-pressed=true] { color: var(--vp-c-bg); background: var(--vp-c-brand-1); }
.buttons button[aria-pressed=false]:hover, .again:hover { background: var(--doc-hover); }
.diagram {
  position: relative;
  background: radial-gradient(circle at 50% 47%, var(--doc-tag), transparent 62%), radial-gradient(var(--doc-border) .9px, transparent 1px) 0 0 / 16px 16px, var(--vp-c-bg-alt);
  border: 1px solid var(--doc-border);
  border-radius: 18px;
  margin: 18px 0 22px;
  padding: 15px clamp(4px, 2cqw, 20px) 32px;
}
.scene {
  position: relative;
  height: clamp(230px,32cqw,275px);
  --size: clamp(46px,8.4cqw,72px);
  color: var(--vp-c-brand-1);
}
.scene > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
path { fill: none; stroke: currentColor; stroke-width: 2.25; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.track { opacity: .37; }
.packet { stroke-dasharray: 6 96; stroke-width: 5; stroke-dashoffset: 8; animation: travel 1.2s linear 3; }
.packet.branch { animation-delay: .56s; }
@keyframes travel {
  0% { stroke-dashoffset: 8; }
  48%, 100% { stroke-dashoffset: -94; }
}
.person { width: var(--size); display: grid; align-items: center; justify-items: center; position: absolute; left: 11%; top: 50%; transform: translate(-50%,-50%); }
.person img, .box { width: var(--size); height: var(--size); border: 3px solid var(--vp-c-bg); box-shadow: 0 0 0 1px var(--doc-border), 0 7px 15px rgba(0,40,82,.1); }
.person img { border-radius: 50%; }
.person span { font-size: 15px; line-height: 1.4; color: var(--vp-c-text-1); font-weight: 620; white-space: nowrap; position: absolute; top: calc(100% + 7px); }
.person.pip { left: 89%; top: 23%; }
.person.sal { left: 89%; top: 77%; }
.service { left: 50%; }
.box { border-radius: 25%; display: grid; place-items: center; background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
.signal { display: flex; align-items: center; white-space: nowrap; gap: 6px; padding: 5px 9px; border-radius: 9px; position: absolute; top: 50%; left: 30%; transform: translate(-50%, -152%); background: var(--vp-c-bg); font-size: 14px; line-height: 1.45; font-weight: 600; }
.again { position: absolute; bottom: 6px; left: 9px; font-weight: 550; font-size: 14px; min-height: 44px; padding: 0 12px; color: var(--vp-c-brand-1); }
.legend { display: grid; grid-template-columns: 1.5fr 1fr; gap: 18px clamp(15px,4cqw,42px); }
.legend b { font-size: 19px; color: var(--vp-c-text-1); font-weight: 665; }
.vp-doc .legend p { margin: 6px 0 10px; line-height: 1.75; text-wrap: pretty; }
.legend a { display: inline-flex; align-items: center; gap: 6px; }
.figures { align-self: start; border-left: 1px solid var(--doc-border); padding-left: clamp(14px,3cqw,32px); }
.figures b { color: var(--vp-c-brand-1); font-variant-numeric: tabular-nums; }
.legend .figures p { font-size: 15px; margin-bottom: 0; color: var(--vp-c-text-2); }
@container (max-width: 610px) {
  .legend { grid-template-columns: minmax(0, 1fr); }
  .figures { padding: 14px 16px; border: 0; background: var(--vp-c-bg-alt); border-radius: 12px; }
  .buttons button { gap: 6px; font-size: 14px; }
  .person span { font-size: 14px; }
  .signal { top: 18%; left: 30%; transform: translate(-50%, -50%); font-size: 13px; }
  .arrows { stroke-width: 3.5; }
}
@container (max-width: 360px) {
  .buttons button { flex-direction: column; gap: 4px; padding-block: 8px; }
  .scene { --size: 42px; }
  .signal { left: 32%; }
}
@media (prefers-reduced-motion: reduce) {
  .packet, .again { display: none; }
}
</style>
