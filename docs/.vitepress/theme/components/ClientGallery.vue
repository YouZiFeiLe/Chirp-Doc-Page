<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowRight, AudioLines, LayoutList, MessagesSquare, Monitor, ShieldCheck, Smartphone } from '@lucide/vue'
import ClientShot from './ClientShot.vue'

const { lang, isDark } = useData()
const en = computed(() => lang.value.startsWith('en'))
const selected = ref(0)
const compact = ref('ios')
const scenes = computed(() => [
  {
    id: 'rooms', icon: LayoutList,
    title: en.value ? 'Rooms' : '房间列表',
    body: en.value ? 'See who’s already in the room and whether there’s space. A lock on the room cover means you’ll need a password to join.' : '先看看谁在，还有几个空位。房间封面带锁，就私下向管理员要房间密码。',
    mac: en.value ? 'The sidebar lists rooms. Beach House is selected, with three of ten places taken and a Join room button.' : 'Mac 侧栏选中了海边小屋。右侧显示已有三人、共十个位置，以及加入房间按钮。',
    ios: en.value ? 'An iPhone room list with Beach House at the top and a locked Sunset Cinema underneath.' : 'iPhone 房间列表把海边小屋放在最上面，下方的落日放映室带有密码锁。',
    link: 'first-call#call', action: en.value ? 'Already signed in? Join a room' : '已经登录，怎样进房间？',
  },
  {
    id: 'call', icon: AudioLines,
    title: en.value ? 'Voice' : '语音通话',
    body: en.value ? 'The blue outline shows who’s speaking. Your mic is normally on when you connect. It’s muted in these examples. Select Unmute to speak.' : '蓝框标出正在说话的人。接通后默认开麦，图中已静音，点底栏的「开麦」即可恢复。',
    mac: en.value ? 'A Mac call with three participants. Pip is speaking. Controls for the mic, listening, chat and leaving run along the bottom.' : 'Mac 三人通话，小满正在发言。底栏可以开麦、暂停收听、收起聊天或离开。',
    ios: en.value ? 'Four people in an iPhone call. The bottom buttons control the mic, output, chat and leaving.' : 'iPhone 四人通话，底栏依次是开麦、输出、聊天和离开。',
    link: 'audio-and-profile', action: en.value ? 'Check your audio' : '调整声音和麦克风',
  },
  {
    id: 'chat', icon: MessagesSquare,
    title: en.value ? 'Chat' : '房间聊天',
    body: en.value ? 'Messages go to everyone in the room when you send them. People waiting or joining later miss them. Chat sits beside the call on Mac. On iPhone, the back arrow returns to the call.' : '即使只有两个人在聊周末的安排，发送时已进房的人都能看到。候场和后来加入的人收不到这条消息。Mac 在通话右侧显示聊天，iPhone 点左上角返回就能回到通话。',
    mac: en.value ? 'Six member cards on Mac beside a conversation about meeting at the pier.' : 'Mac 在成员卡片旁展开聊天，大家正在约定周六去码头见面。',
    ios: en.value ? 'An iPhone conversation about a sunset walk to the lighthouse, with an attachment button next to the message field.' : 'iPhone 聊天里正在约去灯塔看日落，输入框左边是附件按钮。',
    link: 'chat', action: en.value ? 'Who can see your messages and files?' : '谁能看到消息和文件',
  },
  {
    id: 'compare', icon: ShieldCheck,
    title: en.value ? 'Verification' : '好友核验',
    body: en.value ? 'Compare the three groups of digits with your friend in person or over another channel you trust. Use the numbers on your own screens, including any leading zeros. The numbers here are examples.' : '和朋友当面或通过另一条可信渠道逐组核对，开头的零也要读。图里的数字只是示例，请看各自设备当时显示的数字。',
    mac: en.value ? 'Friend verification on Mac. Three groups of digits appear above a private note and the match and mismatch buttons.' : 'Mac 好友核验面板展示三组数字、私人备注和两种确认选项。',
    ios: en.value ? 'Friend verification on iPhone with a countdown, device details and a choice to confirm or reject the match.' : 'iPhone 好友核验页显示倒计时、设备信息和核对结果按钮。',
    link: 'rooms-and-friends#verify', action: en.value ? 'Verify a friend’s device' : '核验朋友的设备',
  },
])
const scene = computed(() => scenes.value[selected.value])
const file = computed(() => scene.value.id + (isDark.value ? '-dark' : ''))
const guide = computed(() => withBase((en.value ? '/en/guide/' : '/guide/') + scene.value.link))
</script>

<template>
  <section class="client-gallery" :aria-label="en ? 'App screenshots' : '客户端截图'">
    <div class="gallery-tabs" role="group" :aria-label="en ? 'Choose an activity' : '选择场景'">
      <button v-for="(item, index) in scenes" :key="item.id" type="button"
        :aria-pressed="selected === index" @click="selected = index">
        <component :is="item.icon" :size="19" aria-hidden="true" />
        {{ item.title }}
      </button>
    </div>
    <div class="platform" role="group" :aria-label="en ? 'Choose a device' : '选择设备'">
      <button type="button" :aria-pressed="compact === 'ios'" @click="compact = 'ios'">
        <Smartphone :size="16" aria-hidden="true" />iPhone
      </button>
      <button type="button" :aria-pressed="compact === 'mac'" @click="compact = 'mac'">
        <Monitor :size="16" aria-hidden="true" />macOS
      </button>
    </div>
    <div class="gallery-text" role="status">
      <p>{{ scene.body }}</p>
      <a :href="guide">{{ scene.action }}<ArrowRight :size="15" aria-hidden="true" /></a>
    </div>
    <div class="screens" :data-compact="compact">
      <ClientShot :key="'mac-' + file" :screen="'mac-' + file" :alt="scene.mac" caption="macOS" :modal-caption="scene.mac" eager />
      <ClientShot :key="'ios-' + file" :screen="'ios-' + file" :alt="scene.ios" caption="iPhone" :modal-caption="scene.ios" eager />
    </div>
  </section>
</template>

<style scoped>
:global(.Layout.gallery-page .VPDoc .content-container) { max-width: 1080px; }
.client-gallery { container-type: inline-size; margin: 24px 0 20px; }
.gallery-tabs, .platform { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 6px; border-radius: 15px; padding: 6px; border: 1px solid var(--doc-border); background: var(--vp-c-bg-alt); }
.platform { display: none; }
.client-gallery button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 8px 5px; font-size: 15px; font-weight: 600; line-height: 1.3; color: var(--vp-c-text-2); border-radius: 10px; }
.client-gallery button[aria-pressed="true"] { color: var(--vp-c-bg); background: var(--vp-c-brand-1); }
.client-gallery button[aria-pressed="false"]:hover { background: var(--doc-hover); }
.client-gallery button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.gallery-text { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 20px; margin: 20px 0; }
.vp-doc .gallery-text p { margin: 0; font-size: 16px; line-height: 1.75; flex: 1 1 480px; }
.vp-doc .gallery-text a { display: inline-flex; align-items: center; gap: 6px; font-size: 15px; line-height: 1.7; }
.screens { display: grid; grid-template-columns: minmax(0,3.275fr) minmax(0,1fr); gap: clamp(14px,2.4vw,28px); justify-content: center; padding: clamp(16px,3vw,30px); background: linear-gradient(148deg,var(--doc-tag), var(--vp-c-bg-alt) 63%,var(--vp-c-bg-soft)); border: 1px solid var(--doc-border); border-radius: 20px; }
.screens :deep(figure.client-shot) { margin: 0 auto; min-width: 0; }
.screens :deep(figcaption) { font-weight: 600; margin-top: 14px; }
@container (max-width: 680px) {
  .gallery-tabs { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .platform { display: grid; grid-template-columns: 1fr 1fr; margin: 12px auto; width: min(100%,310px); background: transparent; border: 0; padding: 0; }
  .platform button { min-height: 44px; font-size: 14px; }
  .platform button[aria-pressed="true"] { background: var(--doc-tag); color: var(--vp-c-brand-1); box-shadow: inset 0 0 0 1px var(--vp-c-brand-1); }
  .screens { grid-template-columns: minmax(0,1fr); padding: 12px; }
  .screens[data-compact="ios"] :deep(figure:not(.phone)),
  .screens[data-compact="mac"] :deep(figure.phone),
  .screens :deep(figcaption) { display: none; }
  .screens[data-compact="ios"] :deep(figure.phone) { width: min(100%, 28vh); min-width: min(100%, 235px); }
  .gallery-text { margin: 12px 0 16px; }
}
</style>
