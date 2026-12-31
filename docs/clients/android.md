---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "安装 Android 版 Chirp，理清局域网与麦克风权限、输出切换、锁屏与来电中断，以及更新签名与底层音频启动管线。"
---

<script setup>
import DeviceAudioPath from '../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Android 客户端

[安装 APK](/guide/clients#android) · [注册登录](/guide/first-call) · [切换耳机](#output) · [锁屏与来电](#background) · [检查更新](#update) · [本地构建](/development/clients#android)

下载页提供的官方 APK 适用于 **Android 15 及以上的 64 位 ARM 设备**。收到朋友的站点邀请后，先确认手机已经开启安全锁屏——无论是提交注册申请还是解锁已保存的身份，Chirp 都会调用系统的锁屏验证。

## 连接站点时，哪些权限要开？ {#permissions}

- **相机**　只有当面扫码才需要。如果二维码已经存在手机相册里，直接从图片导入就行。在预览页展开「核对服务器根指纹」，与管理员确认站点地址和完整根指纹完全一致后，再点「确认并连接」。
- **文字邀请**　点「输入连接码」粘贴整行内容，接着[展开「核对服务器根指纹」](/guide/first-call#connect)，逐项与管理员核对地址和完整指纹，有任何一处对不上就立即停手。留意一点：**点「确认服务器」或按键盘上的完成键，都可能直接发起连接。**
- **局域网**　在 Android API 37 及以上连接家庭或办公内网站点时，按系统弹窗放行局域网访问。如果是通过域名连接且没弹出提示，可以到 Chirp 的「设置 → 局域网」主动申请；若此前误点拒绝且无法再次弹窗，长按桌面上的 Chirp 图标打开「应用信息」，到「权限」里手动放行。
- **麦克风**　如果只打算旁听，完全可以拒绝。只有在首次[本机试音](/guide/audio-and-profile#test)或进房发言时才需要开麦权限。遇到已经授权却录不到声音的情况，顺手检查一下系统隐私设置里的麦克风总开关。

注册时系统会让你分两次保存恢复文件和密码文件，保存完成后 Chirp 会自动回读校验。界面出现「备份已就绪」就能放心往下走；如果还没通过，请对照[备份步骤](/guide/first-call#backup)排查。**在完成首次激活之前，千万别删除这台手机上的申请记录。**

换到新手机后，在「已有账号？」下方选择「配对这台设备」或「恢复账号」；如果看到折叠起来的「其他登录方式」，先把它展开。[查看换机流程与配对中断处理](/guide/devices)

## 听筒、外放和耳机 {#output}

通话底栏紧挨着麦克风的是音频输出按钮。按钮上写着「切到外放」或「切到听筒」，指的都是**点下去即将切往的目标**。轻点即可快捷切换，长按则弹出「输出设备」列表查看当前通路；没有可用的快捷切换目标时，轻点同样会展开列表。

在横屏或系统字号较大时，按钮可能只剩一个图标。拿不准声音正从哪里出来时，长按看一眼最稳妥。如果手头有两副同名的蓝牙耳机，建议先去系统蓝牙设置里改个好分辨的名字再切换。

- 在听筒与扬声器之间正常切换时，麦克风状态一般保持不变，但刚换过输入设备或插拔过耳机后，最好再扫一眼底栏确认；如果已经自动闭麦，想说话时再点「开麦」。
- 外放状态下，Chirp 在前台时按手机音量键调的是媒体音量；切到听筒或耳机后，调节的则是通话音量。如果只觉得某一位朋友声音偏大或偏小，点开他的成员卡片调「本机收听音量」就行。
- 可以到「我的 → 声音设置」里试听[几档降噪模式](/guide/audio-and-profile#presets)，成员进出提示音也能单独关闭。另外，把手机调成铃声静音并不会顺带替你关麦。

## 锁屏前，先看麦克风 {#background}

**正常入房或切房时，只要音频接通，Chirp 默认会尝试自动开麦。** 等待期间随时可以取消加入；如果界面正显示「取消开麦」，点一下就能留在房里只听不说；已经开麦的话直接点「闭麦」。手机端聊天页单独占满整屏时，点左上角返回语音页，或者直接从系统通话通知栏里一键静音。

| 发生了什么 | 该怎么处理 |
| --- | --- |
| 锁屏、切去后台或打开照片选择器 | 已经接通的通话会继续收音，要保护隐私请先闭麦。首次开麦还没完成就切到后台时，这次开麦请求可能会被取消 |
| 提示「系统已静音」 | 先在系统通话控制面板里取消静音，再回到房间点「开麦」 |
| 提示「系统暂停了录音」 | Chirp 已主动关麦，等麦克风恢复可用后重新点「开麦」即可 |
| 提示「收听已中断」 | 点「恢复收听」接回音频；恢复后麦克风仍保持关闭，要发言再手动开麦 |
| 系统来电或其他应用接管录音 | Chirp 会自动离开房间，等占用结束后重新加入。普通播放音乐不会触发这条机制 |

退回房间列表并不等于挂断，通话可能仍在后台运转。想彻底结束，请在房内选择离开并确认，或直接从系统通话通知里挂断。**离开房间前，记得先[另存需要的附件](/guide/chat#save)。**

## 更新、签名和清理本机 {#update}

Chirp 启动时会在后台自动检查更新。想手动查一次，登录前去「设置」、登录后去「我的」，找到「关于 Chirp」里「Chirp 版本」那一行的「检查更新」，有新版时点「前往下载页」。

本版 `2027.1.1` 构建 `1` 对应的内部 `versionCode` 是 `7`。如果安装新包时被系统拦截，通常只有两种原因：手机里装过内部版本号更高的测试包，或者两个包的签名证书不一致。动手前先[核对实际 APK](/guide/clients#android)——自己从源码编译出来的 APK 往往用的是另一把签名密钥。

**千万别为了解决升级冲突就随手卸载或清空账号。** 本机身份受 [Android Keystore](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/IdentityVault.kt) 硬件级保护，一删即失。准备换手机前，务必先把新手机配对好并实测登录；如果你是站点唯一的管理员，还要专门确认备用设备能顺利打开「空间管理」。

如果确实需要[清空本机账号数据](/guide/devices#sign-out)，请先逐一确认每个账号都能在其他设备上登录或恢复。**这一步会清除这台手机上全部的 Chirp 账号。**

1. 在登录前打开「设置」，在「常规设置」下方点「清空本机账号数据」。
2. 仔细读完风险提示，打开「每个账号都有其他登录或恢复方式」开关。
3. 点「解锁并清空」，按系统提示完成身份验证。

清空会移除本机保存的所有账号、信任记录、待办申请和附件缓存，但你已导出的备份、应用偏好设置和诊断日志不受影响。如果要永久注销站点上的账号，请另走[删除账号](/guide/devices#delete-account)流程。

## 系统已经显示通话中，为什么还在等开麦？ {#pipeline}

Android 通知栏亮起「正在通话」，并不意味着麦克风已经可以安全推流。一条语音在真正离开手机之前，必须同时拿到两张通行证：一张来自操作系统，确认音频硬件路由已经安定、录音线程开始吐出有效采样；另一张来自房间协议层，确认当前成员名单下的发送许可仍然有效。比如你刚插上耳机的一两秒内，系统仍在后台重连麦克风硬件，界面虽然已经挂上通话状态，但底层的录音读取线程还没从新麦里读到第一帧真实声音。

<DeviceAudioPath platform="android" />

架构上，[系统通话服务](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallService.kt)借助 AndroidX Core-Telecom 把 Chirp 注册进系统的标准通话控制体系，而[音频启动流程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt)则充当严格的发车调度员：它会一直等到录音读取线程真正运转起来，再逐项校验新鲜输入、降噪处理模式和房间发送许可；只要这几道条件在交接瞬间有任何一项落空，就立即中止本次开麦，绝不把半成品或旧通路的音频送上线。这套与硬件路由深度耦合的状态机，必须在真机上覆盖听筒、外放、蓝牙与有线耳机全套场景才能彻底验明正身。

::: details 给开发者的源码路线
- [应用构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts)要求最低 API 35、目标 API 37。Release 仅打包 `arm64-v8a`，Debug 额外包含 `x86_64`。公开源码不包含发布签名目录；只有在同时提供签名配置且存在参考证书时，构建才会对照该证书校验。
- [LiveKit Android 构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts)先校验 SDK 2.32.0 源码包摘要再打入补丁；[依赖清单](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml)锁定 WebRTC 150.7871.10 与 LiveKit FFI 0.20.0。
- [原生库配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt)将 JNI 桥、WebRTC 帧处理与共享 Rust 库链接成 `libchirp_mls.so`，另由独立的 `libchirp_audio.so` 提供 RNNoise 降噪。
- [最近任务预览](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/TaskPreview.kt)会在切换应用时自动遮挡界面内容，但本人截图、录屏或外部拍摄仍需自行留意。
:::

[局域网权限](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalAccess.kt) · [输出设备按钮](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/RoomAudioOutputButton.kt) · [中断与恢复](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallController.kt) · [检查更新](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)
