---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6 Android 原生客户端架构：Android 15+ Jetpack Compose Coast 界面、ARM64-only Release APK、libchirp_mls.so（Rust + JNI + WebRTC 帧桥）、LocalStorage 隔离存储、扫码优先登录与 Core-Telecom。
---

# Android 客户端

Chirp Android V6（版本 `2026.12.22`，`versionCode 51`）是面向 **Android 15+（API 35–37）** 的纯原生 Jetpack Compose 客户端（应用 ID `cn.youzifeile.chirp.android`），直接对接最新的 `schema 102` / `chirp-room-security-v1` / `chirp-voice-tree-v2` 服务端，**不包含任何 V5 协议入口或旧版身份迁移逻辑**。

::: info 构建架构与当前测试边界
- **Release APK 仅包含 `arm64-v8a`**（面向真实 64 位 ARM 手机大幅精简包体积）；只有 Debug 构建会额外打包 `x86_64` 以支持桌面模拟器调试。
- 协议栈、有界授权目录、加密核验报告与同名单无感换轮（含 R08/R09 专项验证）已通过 Kotlin/JNI 与模拟器自动化检查；因为模拟器的 `AudioRecord` 无法完全替代实体硬件，真机收音、扬声器回声消除与实体蓝牙/有线耳机热插拔仍须在实机上持续复测。
:::

## 核心模块与原生库架构

Android 客户端通过 CMake `4.1.2` + NDK `30.0.16248370` 将共享 Rust 后量子核心（含 ABI Ops `70–76` 与 `chirp_voice_valid_source`）、JNI 桥和 WebRTC 编码帧回调静态编译进同一份 **`libchirp_mls.so`**，并将固定模型的 RNNoise 独立构建为 **`libchirp_audio.so`**：

| 关注领域 | 核心职责与实现亮点 |
| --- | --- |
| **隧道与协议锁定** | 严格确定性 CBOR、`WSS → rustls PQ TLS 1.3 → POST /session/profile → HTTP/2` 隧道、2 秒 NTP 校时门禁 |
| **独立存储与单次解锁自动登录** | 身份数据存放在独立的 `LocalStorage` 命名空间与 Android Keystore 保护下；修复了冷启动自动登录流程，支持单次生物识别/锁屏验证即可直接进入大厅 |
| **信任库 v1、房内核验与管理** | 仅保留 `chirp://connect` 与 `chirp://pair` 两种二维码（登录页扫码优先并支持反色二维码）；支持房内 PQ-SAS、48B `root_hash` 信任库 v1、本地移除信任、只读黑名单及应用内 428 空间管理 |
| **原生密码与帧桥** | `app/src/main/cpp/CMakeLists.txt`、`mls_jni.c`、`voice_receiver.cpp`：链接 `Client/apple/MLS/native`，暴露 JNI 接口及 WebRTC 底层编码帧加解密回调 |
| **媒体、无感换轮与系统通话** | 资格自动排队入房、26B/42B/35B 加密核验报告、双语安全降级警告与 `300 ms` 上行暂挡、同名单 60 秒无感换轮、AndroidX **Core-Telecom** 通话保活与定制 LiveKit `2.31.0` 补丁 |
| **聊天与附件** | 按当前在场正式名单发送对称 MAC 聊天、1 MiB 分块暂停/续传、SAF 另存导出与离房自动清空缓存 |

## 定制 LiveKit `2.31.0` 与语音路由细节

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) 会先校验上游源码归档摘要，再精确应用 [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch)：

- 将房间信令定向至已准入的后量子隧道 `/room/signal`，阻断直连与未授权重连。
- 将编码音频帧直接接入 `libchirp_mls.so` 中的 `voice_receiver.cpp`（每次升级 WebRTC 须复核原生 C++ 虚表布局及 `arm64-v8a` / `x86_64` ABI）。
- **入房默认开麦与听筒/扬声器保活**：入房默认请求开麦（连接期间支持「取消开麦」）；在通话中手动切换**听筒 ↔ 扬声器**或切换内置麦克风时，客户端会**保留当前开麦状态**而不会误静音，只有切到外部蓝牙/有线音频、锁屏或系统电话接管时才触发保护性静音。
- **播放设备快捷切换**：内置听筒与扬声器就绪时轻按一键切换，长按展开完整路由列表；连接蓝牙或有线耳机时轻按直接打开选择器。

## Coast 视觉、浮动导航与隐私遮罩

Android 客户端全面采用更新后的 Coast / [海盐视觉规范](/clients/shared-and-design)：

- **浮动底部导航与琥珀色返回通话条**：窄屏采用简洁浮动底栏，宽屏与折叠屏自动切至侧栏并避开竖向铰链；离开通话页浏览其他界面时，底部常驻返回通话条——当房间处于「安全等级受限」时，返回条同步呈现醒目的琥珀色提醒。
- **最近任务隐私遮罩**：修复了系统多任务切换器预览快照，切出应用时自动叠加品牌隐私遮罩，防止泄露聊天文字或安全短码。
- **动态色与原色标识**：支持系统壁纸动态色与对比度档位，同时启动页、桌面图标（`mipmap-anydpi-v33`）与海鸥标志始终保持原色渲染。Gradle `prepareTide` 直接复用 Apple 侧 `ChirpTidePanorama.imageset` 日夜原画。
- **无障碍细节**：PQ-SAS 三组四位数字采用等宽字体与逐位读屏（完整保留前导零），输入法弹出时自动滚动核心操作按钮进视口。

## 构建与检查环境

Android 工程使用 Gradle Wrapper、`JDK 27`（字节码目标 Java `17`）、`compileSdk 37.2` / `targetSdk 37` / `minSdk 35`、`NDK 30.0.16248370`、`CMake 4.1.2`、Python 3、Git、`patch` 与 Rust `1.100.1`（`aarch64-linux-android` 与 `x86_64-linux-android`）。完整构建与 `scripts/check-android.py` 自动化验证命令见[各平台客户端构建](/development/clients)。

---

**参考源码**：[`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch) · [`scripts/check-android.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)
