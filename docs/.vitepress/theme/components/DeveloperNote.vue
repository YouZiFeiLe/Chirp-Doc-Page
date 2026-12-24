<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <section id="developer-note" class="coast-note" :aria-label="isEn ? 'A note from the developer' : '开发者留言'">
    <div class="coast-note-grid">
      <div class="coast-note-byline">
        <h2 class="coast-note-title">{{ isEn ? 'A note from the developer' : '开发者留言' }}</h2>
        <p class="coast-note-author">
          <img :src="withBase('/chirp.png')" width="36" height="36" alt="" />
          <span>YouZiFeiLe</span>
        </p>
        <p class="coast-note-tag">
          {{ isEn ? 'Why Chirp V6 was built this way — and its honest boundaries' : '为什么这么做 Chirp V6，以及坦诚摊开的安全边界' }}
        </p>
      </div>

      <div v-if="isEn" class="coast-note-prose">
        <p class="lead">
          Getting friends who glaze over the moment someone says “public key” into a voice room—without cutting a single corner on security—nearly broke me while building Chirp V6.
        </p>
        <p>
          The original dream was simple enough: a genuine, end-to-end encrypted alternative to TeamSpeak that even the least tech-savvy friend could open and just use. In practice, usability and security sit on opposite ends of a very stubborn seesaw. For months, my routine was a loop of designing a scheme, writing it out, staring at it until I hated it, tearing it all down, and starting over again. Every screen, prompt, and button placement was tuned and retuned around one question: <em>would a friend pause here on their first try?</em>
        </p>
        <p>
          The good news is that all the headaches eventually got tucked neatly behind the curtain. On the surface you just click and talk; underneath, Chirp quietly runs per-frame voice encryption, a dual-scale ratchet, and a nested post-quantum TLS 1.3 tunnel. I already did the suffering so you don’t have to.
        </p>
        <p>
          I also pushed <strong>deniability</strong> as far as I reasonably could. What I still haven’t nailed is full privacy <em>from the server itself</em>—hiding metadata completely—and I plan to chip away at that as a long-term goal. To be completely honest, though, Chirp is built for tight-knit friend groups. Obsessing over total anonymity from the server inside a circle of buddies who talk every night has diminishing returns. In the real world, social engineering beats hackers every time—and no amount of cryptography can save you from the friend who uses your name as punctuation during a police interview. <em>(Kidding. Mostly.)</em>
        </p>
        <p>
          Which brings us to the <strong>security boundary</strong>. Every end-to-end encrypted voice tool rests on one hard assumption: <strong>every participant’s device must be trusted.</strong> Once an endpoint is compromised, the finest cryptography in the world is just a punchline. If an attacker is already inside your computer, they can tap your microphone and snap a photo with your webcam—they aren’t going to waste an afternoon fighting post-quantum math. That’s the boundary every secure messenger shares. For the exact same reason, Chirp also can’t stop your friend from setting a voice recorder next to their speakers.
        </p>
        <p>
          One last confession: <strong>Chirp has not undergone an independent third-party security audit.</strong> The reason is painfully simple—audits are very, very expensive. Knowing my own limits, I didn’t modify a single line of OpenMLS’s cryptographic core; I call the upstream crate directly to keep the odds of accidentally inventing a bug as low as possible, and I’ve kept the surrounding encryption glue as lean and boring as I could. Fewer moving parts, fewer places to trip. Down the road, if I find the time and it proves worthwhile, I’d love to try formally verifying the protocol flow. For now, the design holds up in theory and remains unfalsified—and while candor isn’t a substitute for an audit, I’m committed to maintaining it for the long haul.
        </p>
        <p>
          If it helps you and your friends talk freely a little later into the night, every single scrapped draft was worth it.
        </p>
      </div>

      <div v-else class="coast-note-prose">
        <p class="lead">
          把一群连“公钥”俩字都懒得听的朋友拉进语音房，顺便还不让安全性打半点折扣——做 Chirp V6 的这一路，差点没被这道题折磨疯。
        </p>
        <p>
          当初的念头其实挺单纯：我想做一款能替掉 TeamSpeak、对电脑小白极其友好、同时又货真价实的端到端加密（E2EE）语音软件。真动起手来才发现，“好用”和“安全”简直像跷跷板的两头，按下这头、翘起那头。很长一段时间里，我的日常就是一轮接一轮的循环：建立方案、吭哧吭哧写完、越看越不妥、狠心推翻重写，然后再建立、再编写、再修改。客户端的每一处交互我都认真精调过，小到一句提示的措辞、一个按钮的落点，都逼着自己换位去想：如果朋友第一次打开它，会不会愣一下？
        </p>
        <p>
          好在，所有烧脑又繁琐的活儿，最终都被我塞进了后台。表面上是点开即聊，底下其实悄悄垫上了语音逐帧加密、双尺度棘轮和 TLS 1.3 后量子加密隧道——苦是我吃完了，用起来就别再折腾打开软件的你们了。
        </p>
        <p>
          <strong>可否认性</strong>我也尽可能满足了，但必须老实承认，彻底的“对服务端隐身”（也就是元数据隐私）目前确实做得还不够好。它会作为我的远期目标，后面一点点慢慢往里啃。不过说句大实话，Chirp 的定位本来就是熟人小团体；在几个天天开黑吹水的朋友中间死磕对服务端的绝对隐私，说实话真没多大用。现实里，社会工程学永远比黑客手段管用——再硬的密码学，也扛不住哪个损友在录口供时，把兄弟们的名字当标点符号使……<em>（开个玩笑，各位兄弟高抬贵手。）</em>
        </p>
        <p>
          聊到这儿，也得把<strong>安全边界</strong>摊在台面上说清楚。像 Chirp 这类端到端加密语音软件，最核心的一条前提，就是<strong>必须假设参与通话的每一台端侧设备是可信的</strong>。设备一旦沦陷，再漂亮的 E2EE 也只是个笑话。举个例子，要是黑客已经钻进了你的电脑，他大可以直接窃听你的麦克风、顺手调摄像头给你抓拍一张照片，根本犯不着费劲去跟后量子密码学死磕。这是所有安全通讯工具共同的边界——当然，它也拦不住你的损友往音箱旁边悄悄放一支录音笔。
        </p>
        <p>
          最后还有一件必须坦白的事：<strong>Chirp 目前没有做过第三方安全测评。</strong>原因特别朴素，甚至有点扎心——太贵了。正因如此，我没有对 OpenMLS 的加密核心动过哪怕一行代码，纯粹直接调用上游实现，尽最大可能降低“自己手滑写出安全漏洞”的风险；我自己写的那一层加密核心流程也刻意削减得尽可能简洁，少一分花哨，就少一分出错的空子。以后要是有空、也确实派得上用场，或许会抽时间给这套加密流程做做形式化验证。至少眼下，这套设计在理论上站得住脚，安全能力也尚未被证伪；当然，坦白代替不了独立审计，我也会一直持续维护下去。
        </p>
        <p>
          如果某个深夜，它能让你们和朋友安安心心地多聊上几句，前面那些被我推翻重写的夜晚，就全都值了。
        </p>
      </div>
    </div>
  </section>
</template>
