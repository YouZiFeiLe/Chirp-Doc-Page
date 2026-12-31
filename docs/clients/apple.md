---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "在 Mac 菜单栏快速找回通话，在 iPhone 和 iPad 管理声音、设备与钥匙串身份，并深入理解 Apple 端的 40 毫秒 Opus 采集时间回溯机制。"
---

<script setup>
import CaptureHistory from '../.vitepress/theme/components/CaptureHistory.vue'
</script>

# Mac、iPhone 和 iPad

在 Mac 上一时找不到通话窗口，先抬头看屏幕右上角菜单栏里的海鸥图标。用 iPhone 或 iPad 通话时则要多留个心眼：**切去别的应用或者直接锁屏，麦克风仍可能继续收音**。准备和身边人说私事之前，记得先在通话底栏点一下「静音」。

[安装要求和签名](/guide/clients#mac) · [第一次通话](/guide/first-call) · [换机](/guide/devices) · [看运行界面](/guide/gallery) · [从源码构建](/development/clients#apple)

## 关掉 Mac 主窗口，电话还在吗？ {#menu}

还在。点击**主窗口**左上角的红色关闭按钮，或在主窗口激活时按 `⌘W`，Chirp 会自动静音，但不会把你踢出房间。注意，关掉「关于」这类附属窗口并不会顺带关麦。要和身边人说私密内容时，最稳妥的做法是手动静音，再点开菜单栏里的海鸥确认写着「麦克风已静音」。

想回到通话界面，点菜单里的「返回通话」即可；如果还在等待入房审批，对应的入口是「查看入房进度」。想彻底退出应用并断开连接，按 `⌘Q`。

<ClientShot screen="mac-menu" alt="Mac 菜单栏海鸥面板显示正在海边小屋通话，麦克风已静音，下面可返回通话、打开设置或退出" caption="这时你还在海边小屋，但麦克风已静音。最小化或隐藏窗口会保留原来的开麦状态。" />

| 想做什么 | Mac 上的操作 |
| --- | --- |
| 从好友或设置页回到通话 | 菜单「通话 → 返回当前通话」 |
| 按房间名或成员找房 | 按 `⇧⌘F`。如果右侧还停在「此前选择」，先在左侧点一下这次要去的房间 |
| 显示或收起聊天 | 在通话页按 `⇧⌘M`，未发出的草稿会保留 |
| 搜索管理列表 | 在支持搜索的审批、房间或成员列表里按 `⌘F` |
| 打开设置 | 按 `⌘,`，登录后会直接打开「账号设置」 |

## 在手机上，确认自己还在跟谁说话 {#mobile}

[加入房间](/guide/rooms-and-friends#join)后，通话页顶部就能直接看到当前的安全核验等级。轻点某位成员的卡片，可以单独调节你听见他的音量，或发起[设备核对](/guide/rooms-and-friends#verify)。需要打字发图时点底栏的「聊天」：全屏模式下点左上角返回或从左边缘右滑即可切回语音页，分栏并排时点「收起聊天」。

<ClientShot screen="ios-call-dark" alt="iPhone 深色通话页显示四位成员和安全等级已就绪，本机麦克风已静音" caption="左下角写着「开麦」，说明你现在是静音的。图中顶部也能看到麦克风状态。空间不足时，收起键盘回到通话页，看左下角的按钮。" />

首次使用设备内置音频时，Chirp 默认选择扬声器；如果你已经连着耳机等外接设备，或系统切不过去，就会沿用当前输出。通话期间随时可以在底栏切换音频输出，想调更多声音参数，从通话页左上角返回并进入「我的 → 声音设置」即可，离开通话页并不会挂断语音。不过遇到系统报告来电时，**即使你没有接听，Chirp 也会自动离房**，等电话结束再手动进房即可。[查看试麦与中断处理](/guide/audio-and-profile#background)

## 这份账号会跟着 iCloud 到新手机吗？ {#identity}

不会。每台设备都有自己独立的加密身份，必须单独授权。如果旧手机还能正常登录，最省心的换机方式是[用旧机扫描新机的配对码](/guide/devices#pair)。新手机一经登录，旧机上的活跃会话和通话会立刻结束，但旧机本身仍会留在你的已登记设备列表里。

<ClientShot screen="ios-devices" alt="iPhone 个人设备列表，一台已撤销的设备展开显示设备编号和完整指纹，下方可仅移除本机提醒" caption="在「我的 → 个人设备」核对登记。图里有一台已被永久撤销的设备。移除本机提醒不会恢复它的使用权。" />

如果是**第一次注册**，请在同一台设备上完整走完下面三步：

1. 点「选择文件夹并保存」，挑一个私密文件夹存放 `.chirpkey` 恢复文件和明文密码 `.txt`。等应用读回并校验两份文件无误后，记得把它们分开保管——登录后无法再次导出同一份备份。
2. 等 5 秒倒计时结束，点「提交注册申请」，然后把[申请编号和完整设备指纹](/guide/first-call#receipt)交给管理员核对。**只把文件存下来却没有提交申请，以后无法拿它们恢复账号。**
3. 审核通过后回到这台申请设备。如果界面仍停在待审状态，点一下「查看进度」，确认获批后再点「激活并登录」。要是提交那一刻恰好断网，也请[先查原申请记录](/guide/first-call#activate)，别急着重来。

新身份默认开启「下次自动登录」，在多人共用的电脑上建议顺手取消。启动应用时如果检测到同一个账号正在另一台设备在线，自动登录会主动停下；只有当你手动确认切回当前设备时，另一端的登录和通话才会断开。

::: details 本机身份如何保存，断线后如何登录
[设备身份存储](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift)按站点与账号维度组织系统钥匙串条目，服务名为 `cn.youzifeile.chirp.identity.room-security-v1`。所有条目均限定在本机、关闭 iCloud 同步，其中的敏感条目还会附加 `userPresence` 约束以要求系统验证本人身份。该存储不保存房间通话密钥。

iPhone 和 iPad 遇到短时断网时，[会话恢复](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ApplicationSession.swift)会根据当前状态尝试自动续登，必要时重新触发系统验证；Mac 的登录连接断开后则需要手动重新登录。无论哪一端，恢复登录后都需要你自己重新进入房间。
:::

## 为什么我的设置里没有「检查更新」？ {#updates}

从项目下载页获取的官网 Mac 版会在启动时静默检查更新，你也可以在登录前的「设置」、登录后的「账号设置」版本号旁点击「检查更新」，或从菜单栏选「Chirp → 检查更新」。发现新版本后按提示前往下载页，先完全退出旧应用，再拖入替换。[更新前先确认好备用登录方式](/guide/clients#platforms)

<ClientShot screen="mac-settings" alt="Mac 登录前的设置窗口，关于 Chirp 一行显示 2027.1.1 (1) 和检查更新按钮，底部是清空本机所有账号数据" caption="官网版的更新入口在版本号旁。底部红色按钮会清空各站点在本机的账号数据，不是更新步骤。" />

Mac App Store 构建以及 iPhone、iPad 版都不带这套下载页更新入口，请直接通过各自的安装渠道获取更新。在构建配置层面，Mac 的[分发配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig)决定了是否编入 `CHIRP_DIRECT_UPDATES`。[查看更新检查会发出哪些网络请求](/privacy#updates)

## 一小段旧声音，为什么也要检查？ {#capture}

设想一个尴尬瞬间：你刚对着麦克风说完「生日礼物藏在柜子里」，寿星正好推门进房。虽然你的话已经落地，麦克风也采集完毕，但编码器缓冲队列里可能还排着最后几帧没发出去。**如果只盯着数据包发出的那一刻，客户端根本分辨不出这段音频当初究竟是录给哪一批听众的。**

更隐蔽的漏洞藏在编码器内部。Opus 为了对抗网络丢包，经常通过带内前向纠错（FEC）把前一帧的纠错尾巴塞进下一帧的载荷里。如果只检查当前帧的发送时刻，哪怕新成员刚进房，那句「礼物藏在柜子里」的半句余音仍可能搭着纠错信息的顺风车溜进他的耳朵。因此，Apple 端在放行每一个语音包之前，都会顺藤摸瓜核验它的真实采集起点——凡是可能夹带历史纠错信息的包，采集时间戳一律往前多瞄 40 毫秒，绝不给旧语音留下越界窗口。下面的互动图示对比了连续发包时两种常见包长的回溯范围：

<CaptureHistory />

这里的 40 毫秒是安全门控所需的采集历史窗口，并非实测通话延迟。只有当房间成员名单未变、发送许可连续有效、且麦克风一直保持开启时，音频管线才能安全沿用上一轮的处理状态；一旦名单发生变动或发送许可中断，就必须重新核验后续输入。同样地，在接收方向，客户端也会先核实每条音轨究竟归属哪位成员，确认无误后才把解码后的声音送给播放设备。

- [原生帧桥](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm)全程追踪采集时间戳：只有经过解析、确认不含纠错数据的特定单帧包，才允许单独记下当前帧的采集时刻；其余一切语音包统统按更早的保守时刻送检。
- [媒体许可](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MediaLease.swift)负责把关合法的时间窗口，再由[语音适配器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/LiveKitAdapter/Sources/ChirpVoiceAdapter/VoiceAdapter.swift)把校验结果交给本轮传输管线。
- [LiveKit Swift 准备脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py)面向锁定的 `2.21.0` 版本打上[五份补丁](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches)，分别接入音频设备管理、原生 FFI 依赖、nanopb 运行库、语音帧保护与入房信令。未来升级上游 SDK 时，必须同步复核 WebRTC 帧回调接口。
