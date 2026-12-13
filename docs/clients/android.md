---
description: Chirp V6 Android 原生客户端架构：Android 15+ Jetpack Compose Material 3、libchirp_mls.so（Rust + JNI + WebRTC 帧桥）、LiveKit 2.31.0 补丁与 Core-Telecom。
---

# Android 客户端

Chirp Android V6 是面向 **Android 15+（API 35–37）** 的纯原生 Jetpack Compose / Material 3 客户端（应用 ID `cn.youzifeile.chirp.android`，支持 `arm64-v8a` 与 `x86_64`），直接对接 V6 Go 服务端（SQLite `schema 101`），**不包含任何 V5 协议入口、旧身份导入或自动降级逻辑**。

::: info 当前测试与验收进度
Android V6 已在 **API 35 与 API 37 模拟器**上完成安装与常规手机竖屏复核；Go 网关、Rust/JNI 与本地 LiveKit 联调已使用临时身份与合成音频通过自动化验证。**真机麦克风收音、听感及实体蓝牙/有线耳机动态切换仍待持续真机实测**（相关自动化用例见 [`Client/android/app/src/androidTest`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android/app/src/androidTest)）。
:::

## 核心模块与原生库架构

Android 客户端通过 CMake `4.1.2` + NDK `30.0.16248370` 将共享 Rust 核心、JNI 桥和 WebRTC 编码帧回调静态编译进同一份 **`libchirp_mls.so`**，并将固定模型的 RNNoise 独立构建为 **`libchirp_audio.so`**：

| 关注领域 | 核心源码位置 | 实现说明 |
| --- | --- | --- |
| **隧道与协议编码** | `Protocol.kt`、`Cbor.kt`、`ChirpHttp.kt` | 严格确定性 CBOR、`WSS → rustls PQ TLS 1.3 → HTTP/2` 隧道、2 秒 NTP 校时检查 |
| **身份保险库与认证** | `IdentityVault.kt`、`IdentitySetup.kt`、`ActiveAccount.kt`、`Authorization.kt` | 独立本机 V6 记录、站点根/代次/授权版本防回退、生物识别/系统锁屏验证、`.chirpkey` 回读校验 |
| **好友、配对与空间管理** | `DevicePairing.kt`、`Friends.kt`、`Administration.kt` | `chirp://connect` / `verify` / `pair` 码解析、三组四位数字 PQ-SAS、加密好友表同步与应用内 428 空间管理 |
| **原生密码与帧桥** | `app/src/main/cpp/CMakeLists.txt`、`mls_jni.c`、`voice_receiver.cpp` | 链接 `Client/apple/MLS/native`、暴露 JNI 业务接口及 WebRTC 底层编码帧加解密回调 |
| **媒体与系统通话** | `SmoothJoin.kt`、`SecureGroup.kt`、`CallService.kt`、`RoomMedia.kt` | 10 名额候场、有序事件流、AndroidX **Core-Telecom** 通话保活与路由切换、定制 LiveKit `2.31.0` 补丁 |
| **聊天与附件** | `RoomChat.kt`、`RoomAttachments.kt`、`AttachmentDocuments.kt`、`AttachmentTransport.kt` | 按当前在场名单发送对称 MAC 聊天、1 MiB 分块暂停/续传、SAF 另存导出与离房自动清空 |

## 定制 LiveKit `2.31.0` 与语音路径

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) 会先校验上游源码归档摘要，再精确应用 [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch)：

- 将房间信令定向到已准入的后量子隧道 `/room/signal`，阻断直连与未授权重连。
- 将编码音频帧直接接入 `libchirp_mls.so` 内的 `voice_receiver.cpp`（每次升级 WebRTC 时须复核原生 C++ 虚表布局以及 `arm64-v8a`、`x86_64` 两种 ABI）。
- 发言状态指示同时结合**认证后的接收时间戳**与**本机解码电平**，不被未认证的远端元数据欺骗。
- **播放设备快捷切换**（`RoomAudioOutputButton.kt`）：当内置听筒与扬声器均就绪时，轻按一键在「扬声器 / 听筒」之间切换，长按展开完整音频路由列表；连接蓝牙或有线耳机时轻按直接打开选择器，切换播放设备不影响当前的收听或开麦状态。

## 海盐 Material 3、壁纸动态色与自适应多形态

Android 界面遵循 [海盐视觉规范](/clients/shared-and-design)，并融入系统原生特性：

- **色彩与动态色**：浅色基础画布 `#F6FAFA` / 主强调 `#165F7A`，深色画布 `#0F1B22` / 强调 `#94D2ED`，支持 Android **壁纸动态色（Dynamic Color）** 与系统对比度档位；同时应用内品牌标识、启动画面、桌面图标（`mipmap-anydpi-v33`）和隐私遮罩始终以 `Image` 原色渲染海鸥蓝白金标志，不被动态主题错误染色（由 `BrandMarkTest.kt` 自动化回归校验）。
- **共享海鸥全景原画**：Gradle `prepareTide` 任务直接从 `Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset` 打包日间与夜间 `2172 × 724` 原画（无需复制图片或安装 Xcode），由 `TideArtwork.kt` 在当前主题生命周期内按需解码复用。
- **手机、平板与折叠屏自适应（`AdaptivePane.kt`）**：
  - 窄屏手机使用底栏（房间、好友、我的，管理员额外出现「管理」）；宽屏或横屏矮窗自动切换侧边导航栏。
  - 房间目录与详情、通话成员与聊天在展开态可并排显示，并感知折叠屏竖向铰链位置使两侧独立滚动，避免铰链遮挡提交与挂断按钮；大字号或水平折叠时自动回退单栏。
- **无障碍与细节打磨**：PQ-SAS 三组四位数字采用等宽字体与逐位读屏（如 `0042-0900-0007` 保留前导零）；候场倒计时读屏提示与跳动秒数解耦；输入法弹出时自动将表单与主操作按钮滚入视口；离开通话页后保留返回通话条，并按需在开麦、扫码、局域网连接时申请最小权限。

## 构建环境要求

Android 工程使用 Gradle Wrapper、`JDK 27`（字节码目标 Java `17`）、`compileSdk 37.2` / `targetSdk 37` / `minSdk 35`、`NDK 30.0.16248370`、`CMake 4.1.2`、Python 3、Git、`patch` 与 Rust（含 `aarch64-linux-android` 与 `x86_64-linux-android` 目标）。完整命令见 [各平台客户端构建](/development/clients)。

---

**参考源码**：[`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch) · [`Client/android/app/src/main/cpp/CMakeLists.txt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt)
