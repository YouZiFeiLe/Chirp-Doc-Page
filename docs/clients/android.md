---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:04+08:00'
description: "安装 Android 版 Chirp、授权局域网和麦克风、选择耳机，分清锁屏、录音中断与系统来电。了解更新签名和通话实现。"
---

<script setup>
import DeviceAudioPath from '../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Android 客户端

[安装 APK](/guide/clients#android) · [注册登录](/guide/first-call) · [切换耳机](#output) · [锁屏与来电](#background) · [检查更新](#update) · [本地构建](/development/clients#android)

下载页提供的 APK 适用于 **Android 15 及以上的 64 位 ARM 设备**。收到朋友的站点邀请后，先给手机设置安全锁屏。Chirp 提交注册申请或使用已保存的身份时需要你解锁。

## 连接站点时，哪些权限要开？ {#permissions}

- **相机**　当面扫码才需要。二维码在手机上，可以直接从图片导入。在预览里展开「核对服务器根指纹」，先和管理员核对站点地址和完整的根指纹，确认相同再点「确认并连接」。
- **收到的是文字邀请**　点「输入连接码」，粘贴整行。[展开「核对服务器根指纹」](/guide/first-call#connect)，和管理员核对地址和完整指纹。有一处不同就停下。**「确认服务器」和键盘完成键都可能直接连接。**
- **局域网**　Android API 37 及以上连接内网站点时，按提示允许访问局域网。用域名连接、没看到弹窗时，在 Chirp 的「设置 → 局域网」里申请。已拒绝且无法重新申请时，长按 Chirp 图标打开「应用信息」，到「权限」里检查。
- **麦克风**　只听可以拒绝。第一次[本机试音](/guide/audio-and-profile#test)或入房开麦时会用到。已经授权却没声音，再看系统隐私设置里的麦克风总开关。

注册时，分别保存恢复文件和密码。Chirp 会尝试打开并核对刚保存的两份文件。看到「备份已就绪」就可以继续，还没就绪时按[备份步骤](/guide/first-call#backup)核对。**首次激活前请保留这台手机上的申请记录。**

换到新手机后，在「已有账号？」下选「配对这台设备」或「恢复账号」。如果看到收起的「其他登录方式」，先展开。[换机步骤和配对中断处理](/guide/devices)

## 听筒、外放和耳机 {#output}

通话底栏里，麦克风旁边是输出按钮。「切到外放」或「切到听筒」说的是**点下去要切到哪里**。短按切换，长按打开「输出设备」看当前选项。没有快捷切换目标时，点一下也会打开列表。

横屏或字号较大时，按钮可能只显示图标。拿不准声音会从哪里出来，先长按看一眼。两副耳机同名时，可以先到系统设置里改名或切换。

- 正常切换听筒和扬声器时，麦克风状态通常不变。切换后看一眼底栏，特别是刚换过输入设备或插拔过耳机时。如果已关，想说话时再点「开麦」。
- 外放时，在应用前台用手机音量键调媒体音量。使用听筒或耳机时看通话音量。只想调某位朋友的声音，点其成员卡片，调「本机收听音量」。
- 在「我的 → 声音设置」试一试[不同的降噪模式](/guide/audio-and-profile#presets)。成员进出提示可以单独关闭。手机铃声静音不会替你关麦。

## 锁屏前，先看麦克风 {#background}

**正常加入或换房时，接通后默认会尝试开麦。** 等待时可以取消加入。看到「取消开麦」时点它，就能留在房里听。已经开麦，点「闭麦」。手机上的聊天单独占一页时，点左上角返回语音页，或从系统通话通知静音。

| 发生了什么 | 要怎么做 |
| --- | --- |
| 锁屏、切后台、打开照片选择器 | 已经建立的通话可以继续收音。想保留隐私，先闭麦。首次开麦尚未完成就退到后台，请求可能取消 |
| 「系统已静音」 | 先在系统通话控制中取消静音，再回房间点「开麦」 |
| 「系统暂停了录音」 | Chirp 已关麦。等麦克风可用后，再点「开麦」 |
| 「收听已中断」 | 点「恢复收听」。恢复后麦克风仍关闭，想发言再开麦 |
| 系统通话或其他应用接管录音 | Chirp 会离房。结束占用后，重新加入。普通音乐播放本身不会触发这条规则 |

返回房间列表时，通话可能还在继续。要结束通话，请在房内离开并确认，或从系统通话通知挂断。**离房前先[另存附件](/guide/chat#save)。**

## 更新、签名和清理本机 {#update}

启动时会在后台检查更新。手动检查在登录前的「设置」或登录后的「我的」里。找到「关于 Chirp」，点「Chirp 版本」一行的「检查更新」。发现新版时，点「前往下载页」。

本次 `2027.1.1` 构建 `1` 的内部 `versionCode` 是 `7`。安装失败时，先看是不是装过内部版本更高的包，或与现在的包签名不同。请[核对实际 APK](/guide/clients#android)，再决定下一步。自行编译的 APK 可能使用另一把签名密钥。

**别靠卸载或清空账号解决升级问题。** 本机身份受 [Android Keystore](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/IdentityVault.kt) 保护。要换手机，先配对并试登。唯一管理员还要检查备用设备能否打开「空间管理」。

确实要[清空本机账号数据](/guide/devices#sign-out)时，先逐个确认每个账号都能在其他设备上登录或恢复。**清空会影响这台手机上的所有 Chirp 账号。**

1. 登录前打开「设置」，在「常规设置」下方点「清空本机账号数据」。
2. 读完提示，打开「每个账号都有其他登录或恢复方式」开关。
3. 点「解锁并清空」，按系统提示验证。

这会移除本机保存的账号、信任记录、待办和附件缓存。已导出的备份、应用设置和诊断日志会保留。要永久删除站点账号，另看[删除账号](/guide/devices#delete-account)。

## 系统已经显示通话中，为什么还在等开麦？ {#pipeline}

手机要先把音频设备交给 Chirp，房间还要允许这台设备发送语音。比如你刚插了一副耳机，系统可能正在切换麦克风。这时候，界面已经进入通话，录音线程却还没从新设备读到声音。

<DeviceAudioPath platform="android" />

[系统通话服务](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallService.kt)通过 AndroidX Core-Telecom 接入系统通话控制。[音频启动流程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt)会等待读取线程工作，再检查新输入、处理模式和发送许可。条件不再满足，就停止这次开麦。这个过程需要通过真机的听筒、外放、蓝牙和有线耳机测试来检验。

::: details 给开发者的源码路线
- [应用构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts)最低 API 35，目标 API 37。Release 只打包 `arm64-v8a`，Debug 另有 `x86_64`。公开源码不带发布签名目录。只在提供签名配置且存在参考证书时，构建才会对照那张证书。
- [LiveKit Android 构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts)校验 SDK 2.32.0 的源码包后再打补丁。[依赖清单](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml)固定 WebRTC 150.7871.10 和 LiveKit FFI 0.20.0。
- [原生库配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt)把 JNI 桥、WebRTC 帧处理和共享 Rust 库链接进 `libchirp_mls.so`。`libchirp_audio.so` 单独提供 RNNoise 降噪。
- [最近任务预览](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/TaskPreview.kt)会在应用切换时遮住内容。本人截图、录屏或外部拍摄仍要自己留意。
:::

[局域网权限](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalAccess.kt) · [输出设备按钮](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/RoomAudioOutputButton.kt) · [中断与恢复](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallController.kt) · [检查更新](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)
