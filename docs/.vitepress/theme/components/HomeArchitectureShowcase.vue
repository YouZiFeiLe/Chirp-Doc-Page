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
      title: t('说句话', 'Voice'), icon: AudioLines, service: 'LiveKit', packet: t('加密语音帧', 'Encrypted audio'),
      detail: t('一份声音，两个人听', 'One upload, two listeners'),
      caption: t('你说「周六见」。设备把声音一帧一帧加密，只上传一份。LiveKit 把加密音频转给正在收听的小满和海盐。朋友的设备各自检查、解密，再播放。',
        'You say “See you Saturday.” Your device encrypts the audio frame by frame and uploads one copy. LiveKit forwards it to Pip and Sal, who are both listening. Each device checks and decrypts the audio before playback.'),
      number: '100 B → 130 B',
      fact: t('以一个 100 字节的 Opus 包为例。首字节可见，后面 99 字节加密。认证标签、帧号和随机数合计多 30 字节。', 'Take a 100-byte Opus packet. The first byte stays visible and 99 bytes are encrypted. The tag, frame number and nonce add 30 bytes.'),
      link: '/reference/e2ee-v6#per-frame-voice', next: t('拆开一帧语音看看', 'Look inside one frame'),
    },
    {
      title: t('发消息', 'Chat'), icon: MessageCircle, service: t('Go 服务', 'Go server'), packet: t('加密消息', 'Encrypted text'),
      detail: t('同一句话，分别核对', 'One message, separate checks'),
      caption: t('你在聊天里打出「周六见」。正文只加密一次，设备再为小满和海盐分别加上一份认证码。站点把消息送到两人的房间事件流里。两人的设备会自动核对各自的认证码。',
        'You type “See you Saturday.” Your device encrypts the text once and adds a separate authentication code for Pip and for Sal. The site delivers the packet over their room streams. Each friend’s device checks its own code automatically.'),
      number: '2 × 33 B',
      fact: t('每位收件人对应 1 字节的名单位置和 32 字节的认证码。图中两个人，这一项共占 66 字节。', 'Each recipient gets a one-byte roster position and a 32-byte code. These fields take 66 bytes for the two friends shown.'),
      link: '/reference/e2ee-v6#chat', next: t('看看消息怎样按顺序到达', 'Follow the message sequence'),
    },
    {
      title: t('传文件', 'Files'), icon: Files, service: t('文件服务', 'File service'), packet: t('加密照片块', 'Encrypted photo chunks'),
      detail: t('一张照片，两条路', 'Two paths for one photo'),
      caption: t('文件名和密钥随加密的聊天消息送达，有缩略图时也会一起发。图里走的是照片原件。你的设备分块加密上传，小满和海盐各自凭票下载。后来才进房的人领不到这张照片的票据。',
        'The file name, key and any thumbnail travel in encrypted chat. The diagram shows how the full photo travels in encrypted chunks. Pip and Sal download with their own tickets. A later arrival can’t get a ticket for this photo.'),
      number: t('最多 15 分钟', 'Up to 15 minutes'),
      fact: t('从站点首次预留空间算起，上传和下载共用这段时间。箭头指向收到数据的一方。', 'The clock starts at the first reservation and covers both upload and download. Arrows show the direction the file chunks travel.'),
      link: '/reference/attachments#path', next: t('从选照片到收到回执', 'Follow the file transfer'),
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
  <section class="relay" :aria-label="en ? 'Three ways to send something' : '看看三种内容怎么传'">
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
