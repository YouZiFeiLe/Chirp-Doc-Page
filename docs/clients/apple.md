---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:01:42+08:00'
description: "在 Mac 菜单栏找回通话，在 iPhone 和 iPad 管理声音和账号。看懂官网版的更新入口、设备钥匙串和语音采集时间检查。"
---

<script setup>
import CaptureHistory from '../.vitepress/theme/components/CaptureHistory.vue'
</script>

# Mac、iPhone 和 iPad

在 Mac 上找不到通话窗口，先看屏幕右上角的海鸥。用 iPhone 时，**切走应用或锁屏仍可能在收音**。要私下说话，先在通话底栏点「静音」。

[安装要求和签名](/guide/clients#mac) · [第一次通话](/guide/first-call) · [换机](/guide/devices) · [看运行界面](/guide/gallery) · [从源码构建](/development/clients#apple)

## 关掉 Mac 主窗口，电话还在吗？ {#menu}

还在。点**主窗口**的红色关闭按钮，或在主窗口按 `⌘W`，Chirp 会静音。关掉「关于」等其他窗口不会关麦。要和身边的人说私事，先手动静音，点菜单栏的海鸥，确认显示「麦克风已静音」。

想回到房间，点「返回通话」。还在等进房时，选「查看入房进度」。想完全退出，按 `⌘Q`。

<ClientShot screen="mac-menu" alt="Mac 菜单栏海鸥面板显示正在海边小屋通话，麦克风已静音，下面可返回通话、打开设置或退出" caption="这时你还在海边小屋，但麦克风已静音。最小化或隐藏窗口会保留原来的开麦状态。" />

| 想做什么 | Mac 上的操作 |
| --- | --- |
| 从好友或设置页回到通话 | 菜单「通话 → 返回当前通话」 |
| 按房间名或成员找房 | `⇧⌘F`。右边还写着「此前选择」时，先在左侧点这次要去的房间 |
| 显示或收起聊天 | 通话页按 `⇧⌘M`，保留草稿 |
| 搜索管理列表 | 在支持搜索的审批、房间或成员列表按 `⌘F` |
| 打开设置 | `⌘,`。登录后会打开「账号设置」 |

## 在手机上，确认自己还在跟谁说话 {#mobile}

[加入房间](/guide/rooms-and-friends#join)后，可以在通话页查看安全等级。点成员卡片可以调这个人的音量或[核对设备](/guide/rooms-and-friends#verify)。点底栏「聊天」发消息。聊天单独打开时，点返回或从左边缘右滑就回到语音页。如果聊天和通话并排，点「收起聊天」。

<ClientShot screen="ios-call-dark" alt="iPhone 深色通话页显示四位成员和安全等级已就绪，本机麦克风已静音" caption="左下角写着「开麦」，说明你现在是静音的。图中顶部也能看到麦克风状态。空间不足时，收起键盘回到通话页，看左下角的按钮。" />

第一次用内置音频时，Chirp 默认选扬声器。已经连着耳机等外接设备，或切换失败时，会沿用当前输出。通话中可以在底栏切换输出。要找更多声音选项，从通话页点左上角返回，再打开「我的 → 声音设置」。这样离开页面仍会保持通话。系统报告来电时，**即使没接电话也会离房**。电话结束后再手动加入。[试麦和处理中断](/guide/audio-and-profile#background)

## 这份账号会跟着 iCloud 到新手机吗？ {#identity}

不会。每台设备都要单独取得授权。旧机还能登录，最简单的是[旧机扫新机的配对码](/guide/devices#pair)。新机登录会结束旧机上的会话和通话，旧机仍是已登记的设备。

<ClientShot screen="ios-devices" alt="iPhone 个人设备列表，一台已撤销的设备展开显示设备编号和完整指纹，下方可仅移除本机提醒" caption="在「我的 → 个人设备」核对登记。图里有一台已被永久撤销的设备。移除本机提醒不会恢复它的使用权。" />

**第一次注册**请在当前设备上走完这三步。

1. 点「选择文件夹并保存」，把 `.chirpkey` 和明文密码 `.txt` 存到私密文件夹。两份文件都通过校验后，分开保管。登录后无法再次导出同一份备份。
2. 等 5 秒倒计时结束，点「提交注册申请」。和管理员核对[申请编号和完整设备指纹](/guide/first-call#receipt)。**只保存文件却没有提交申请，无法用它们恢复账号。**
3. 回到这台设备。如果仍显示待审，点「查看进度」。确认获批后，点「激活并登录」。提交时断了网，也请[先查原申请](/guide/first-call#activate)。

新身份默认勾选「下次自动登录」。共用电脑上可以取消。启动时如果账号在别处在线，自动登录会停下来。若你主动确认切回这台设备，另一台设备上的登录和通话都会结束。

::: details 本机身份如何保存，断线后如何登录
[设备身份存储](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift)按站点和账号组织钥匙串条目，服务名是 `cn.youzifeile.chirp.identity.room-security-v1`。条目限本机、关闭同步，敏感条目另用 `userPresence` 要求系统验证本人。这个存储不接收房间通话密钥。

iPhone、iPad 短时断线后，[会话恢复](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ApplicationSession.swift)会按当前状态尝试恢复登录，必要时重新请求系统验证。Mac 的登录连接中断后要手动登录。恢复登录后，要自己再次选择房间。
:::

## 为什么我的设置里没有「检查更新」？ {#updates}

项目下载页的 Mac 版会在启动时后台检查。也可以在登录前的「设置」、登录后的「账号设置」里点版本号旁的「检查更新」，或用菜单「Chirp → 检查更新」。发现新版时按提示去下载页，退出应用后再替换。[更新前先检查备用登录方式](/guide/clients#platforms)

<ClientShot screen="mac-settings" alt="Mac 登录前的设置窗口，关于 Chirp 一行显示 2027.1.1 (1) 和检查更新按钮，底部是清空本机所有账号数据" caption="官网版的更新入口在版本号旁。底部红色按钮会清空各站点在本机的账号数据，不是更新步骤。" />

Mac App Store 构建和 iPhone、iPad 没有这个下载页检查入口。请回到自己的安装渠道。技术上，Mac 的[分发配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig)决定是否编入 `CHIRP_DIRECT_UPDATES`。[查看检查时会发送什么](/privacy#updates)

## 一小段旧声音，为什么也要检查？ {#capture}

想象你刚说完“生日礼物藏在柜子里”，寿星就进房了。麦克风已经采完这句话，编码器里可能还有几小段在排队。**只看发送时刻，分不清声音是为哪一批人录的。**

Apple 端发送语音包前，会检查这段声音是什么时候采集的。编码器可能用到上一包的声音来帮助纠错。遇到这种包，检查就要从更早的输入算起。下面用连续发包的例子，看看两种常见包长有什么区别。

<CaptureHistory />

这里的 40 毫秒是检查所需的历史长度，不能拿它当作实测延迟。成员未变、发送许可连续、麦克风持续开启，才有机会沿用上一轮的处理状态。名单变化或许可中断时，要重新检查输入。接收方向也要先确认音轨对应谁，才能把声音交给播放设备。

- [原生帧桥](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm)跟踪采集时间。只有确认不带纠错数据的特定单帧包，才另记当前包的采集时刻。其余包采用更早的时刻。
- [媒体许可](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MediaLease.swift)核对时间窗口。[语音适配器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/LiveKitAdapter/Sources/ChirpVoiceAdapter/VoiceAdapter.swift)把结果交给本轮处理。
- [LiveKit Swift 准备脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py)为 `2.21.0` 应用[五份补丁](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches)，分别处理音频设备、原生 FFI 依赖、nanopb 运行库、语音帧保护和入房信令。升级 SDK 时还要一起复核 WebRTC 帧接口。
