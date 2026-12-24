<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { ChevronRight } from '@lucide/vue'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const flows = computed(() =>
  isEn.value
    ? [
        {
          name: 'PQ TLS 1.3 Tunnel',
          stops: ['Client rustls', 'Nginx WSS /v6/tunnel', 'Go crypto/tls (ML-KEM-1024)', 'Inner HTTP/2 + SQLite 102'],
          detail:
            'After verifying /.well-known/chirp/v6 against the pinned root fingerprint, client and Go complete an inner ML-KEM-1024 + ML-DSA-87 TLS 1.3 handshake over WebSocket, pin chirp-room-security-v1 via POST /session/profile, and multiplex deterministic CBOR requests on HTTP/2.',
        },
        {
          name: 'Real-Time Voice',
          stops: ['Opus + Voice Tree Leaf Key', '7882/UDP Direct', 'LiveKit SFU', 'Receiver Frame Auth & Decode'],
          detail:
            'Voice signaling runs inside the PQ tunnel (/room/signal → internal livekit:7880), while actual Opus audio travels directly over 7882/UDP. Under chirp-voice-tree-v2, each frame consumes one leaf key from a 16-level HKDF-SHA384 tree (+30B overhead) and routine 60s rekeys hand over seamlessly.',
        },
        {
          name: 'Ephemeral Chat',
          stops: ['Sender Chat Chain + Pairwise MAC', 'Inner POST /room/group/chat', 'Go Event Stream', 'Recipient MAC + GCM Verify'],
          detail:
            'Each text or file descriptor encrypts once with a per-message symmetric key and carries a separate 32-byte HMAC-SHA384 tag per recipient derived from pairwise pqKK secrets—giving in-session authenticity without long-term author signatures.',
        },
        {
          name: 'Encrypted Files',
          stops: ['Random 32B Key + 256 KiB Records', 'Key in Chat Descriptor', '1 MiB HTTPS Chunks + Ticket', 'Receiver Verify & Save'],
          detail:
            'File keys and optional encrypted thumbnails (≤6 KiB) ride in a type-1 chat descriptor locked to the current admitted roster; ciphertext chunks transfer over outer HTTPS with single-use HMAC Bearer tickets within a 15-minute window.',
        },
      ]
    : [
        {
          name: '后量子 TLS 1.3 隧道',
          stops: ['客户端 rustls', 'Nginx WSS /v6/tunnel', 'Go crypto/tls (ML-KEM-1024)', '内层 HTTP/2 + SQLite 102'],
          detail:
            '客户端先核对 /.well-known/chirp/v6 与已锚定的站点根指纹，随后在 WebSocket 内完成 ML-KEM-1024 + ML-DSA-87 的 TLS 1.3 握手，首包经 POST /session/profile 锁定 chirp-room-security-v1 应用协议，再并发收发确定性 CBOR 请求与事件流。',
        },
        {
          name: '实时语音',
          stops: ['Opus + 语音密钥树叶密钥', '7882/UDP 直连', 'LiveKit SFU', '接收端逐帧验签与解码'],
          detail:
            '媒体信令经内层隧道 /room/signal 由 Go 转接内网 livekit:7880，实际语音直接走公网 7882/UDP。在 chirp-voice-tree-v2 下，每帧消耗 16 层 HKDF-SHA384 二叉树中的一把独立叶密钥（+30B），且同名单 60 秒换轮支持无感连续交接。',
        },
        {
          name: '临时文字聊天',
          stops: ['发送者消息链 + 逐人认证码', '内层 POST /room/group/chat', 'Go 房间事件流', '接收端验 MAC 与 GCM 解密'],
          detail:
            '文字与文件描述每条消耗一把对称密钥，仅为整组加密一次，再按两两 pqKK 秘密为每位接收者单独附加 32 字节 HMAC-SHA384 标签——接收者当场可信，事后无长期作者签名可向旁人证明。',
        },
        {
          name: '加密附件与图片',
          stops: ['随机 32B 密钥 + 256 KiB 记录', '密钥随聊天描述送达', '外层 HTTPS 1 MiB 凭票分块', '接收端全量校验并另存'],
          detail:
            '文件密钥与可选加密缩略图（≤6 KiB）随类型 1 聊天包发给预留时的正式成员名单；原件密文凭单次票据走外层 HTTPS 断点续传，自首次预留起限时 15 分钟。',
        },
      ],
)

const selected = ref(0)
</script>

<template>
  <figure class="architecture-map">
    <fieldset class="flow-controls">
      <legend class="visually-hidden">{{ isEn ? 'Select V6 data flow to inspect' : '选择要查看的 V6 数据流' }}</legend>
      <label v-for="(flow, index) in flows" :key="flow.name">
        <input v-model="selected" type="radio" name="chirp-data-flow" :value="index" />
        <span>{{ flow.name }}</span>
      </label>
    </fieldset>
    <div class="flow-body" aria-live="polite">
      <ol class="flow-stops">
        <li v-for="(stop, index) in flows[selected].stops" :key="stop">
          <ChevronRight v-if="index" aria-hidden="true" :size="15" />
          <span>{{ stop }}</span>
        </li>
      </ol>
      <p>{{ flows[selected].detail }}</p>
    </div>
  </figure>
</template>
