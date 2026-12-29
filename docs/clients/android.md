---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 Android（2026.12.27 构建 6）原生客户端架构：LiveKit 2.32.0 + WebRTC DTLS 1.3 X25519MLKEM768、Chirp OSF 发布签名证书、自助删除账号、libchirp_mls.so 与 Coast 界面动效。
---

# Android 客户端

Chirp Android V6（版本 **`2026.12.27` 构建 `6`**，`versionCode 1`）是面向 **Android 15+（API 35–37）** 的纯原生 Jetpack Compose 客户端（应用 ID `cn.youzifeile.chirp.android`），直接对接最新的 `schema 102` / `chirp-room-security-v1` / `chirp-voice-tree-v2` 服务端，**不包含任何 V5 协议入口或旧版身份迁移逻辑**。

::: info 构建架构、Chirp OSF 签名与真机验证边界
- **Release APK 仅包含 `arm64-v8a`**（面向真实 64 位 ARM 手机大幅精简包体积）；只有 Debug 构建会额外打包 `x86_64` 以支持桌面模拟器调试。两种包均通过 ZIP 与 ELF 16 KiB 页对齐校验。
- **统一采用 Chirp OSF 发布签名证书**：从 `2026.12.27` 起，官方 Release 签名证书切换为 `CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation`（SHA-256：`4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700`），`versionCode` 重置为 `1`。Gradle 在启用发布签名时会自动校验证书一致性；由于不附带旧开发证书的签名轮换证明，**无法直接覆盖安装早期签名版本**（卸载旧版前请先确认恢复备份有效）。
- 协议栈、有界授权目录、DTLS 1.3 混合握手、加密核验报告与同名单无感换轮已通过 Kotlin/JNI 与 API 35 / API 37 隔离模拟器验证；真机收音、扬声器回声消除与实体蓝牙/有线耳机热插拔仍须在实机上复测。
:::

## 核心模块与原生库架构

Android 客户端通过 **Gradle Wrapper `9.9.4`** + **Kotlin `2.5.0`** + **CMake `4.4.5`** + **NDK `30.0.16248370`** 将共享 Rust `1.101.0` 后量子核心（含 ABI Ops `70–76` 与 `chirp_voice_valid_source`）、JNI 桥和 WebRTC 编码帧回调静态编译进同一份 **`libchirp_mls.so`**，并将固定模型的 RNNoise 独立构建为 **`libchirp_audio.so`**：

| 关注领域 | 核心职责与实现亮点 |
| --- | --- |
| **隧道、协议锁定与媒体标记** | 严格确定性 CBOR、`WSS → rustls PQ TLS 1.3 → POST /session/profile → HTTP/2` 隧道（静态检查核对全部 **82 条**隧道路径）、2 秒 NTP 校时门禁；在 `/room/signal` 发送 `Chirp-Media-SDK: android` |
| **独立存储、获批直登与自助删号** | 身份存放在独立的 `LocalStorage` 命名空间与 Android Keystore 保护下；支持冷启动单次解锁自动登录、注册/恢复获批后「查看进度」直达登录确认页、登录前后隐私政策入口，以及完整的**自助删除站点账号**（`AccountDeletion.kt`，校验 CBOR `null` 回执并在不确定时保留本机身份与关闭自动登录） |
| **信任库 v1、房内核验与管理** | 仅保留 `chirp://connect` 与 `chirp://pair` 两种二维码（登录页扫码优先并支持反色二维码）；支持房内 PQ-SAS、48B `root_hash` 信任库 v1、好友页「释放空间」批量清理、本地移除信任、只读黑名单及应用内 428 空间管理 |
| **原生密码与帧桥** | `app/src/main/cpp/CMakeLists.txt`、`mls_jni.c`、`voice_receiver.cpp`：链接 `Client/apple/MLS/native`，暴露 JNI 接口及 WebRTC `150.7871.10` 底层编码帧加解密回调 |
| **媒体、无感换轮与系统通话** | 资格自动排队入房、26B/42B/35B 加密核验报告、双语安全降级警告与 `300 ms` 上行暂挡、同名单 60 秒无感换轮、AndroidX **Core-Telecom** 通话保活与定制 **LiveKit `2.32.0`** 补丁（FFI `0.20.0`） |
| **聊天与选定即发附件** | 按当前在场正式名单发送对称 MAC 聊天、**选定照片或文件后直接发送**（支持排队取消，名单变动自动要求重选）、1 MiB 分块暂停/续传、SAF 另存导出与离房自动清空缓存 |

## 定制 LiveKit `2.32.0`、DTLS 1.3 后量子与语音路由

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) 会先校验上游源码归档 SHA-256，再精确应用 [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch)（并单独锁定 `livekit-ffi-android 0.20.0`）：

- **WebRTC DTLS 1.3 `X25519MLKEM768`**：[`ChirpHttp.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt) 在 `/room/signal` 请求中携带 `Chirp-Media-SDK: android`，Go 网关映射为 `ClientInfo.ANDROID` 与协议号 `16`。配合 LiveKit Server `1.14.1` 与默认启用混合组的 WebRTC `150.7871.10`，Android 作为 DTLS 客户端优先协商 `DTLS 1.3 (0xFEFC)` 与 `X25519MLKEM768 (0x11ec)`（服务端份额 1120 字节），同时兼容普通 `X25519`。
- **单连接隔离与标准停轨**：将房间信令定向至已准入的后量子隧道 `/room/signal`，阻断直连与未授权重连；撤销发送音轨时改用 WebRTC 的 `stopStandard`，防止快速开关麦时提前回收 SDP 媒体段。
- **采集启动时序保护**：[`RoomMedia.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt) 在 3 秒时限内等待 WebRTC 录音读线程的新回调并复核设备与发言许可后才开启真实采集，消除录音初始化与启动之间切换输入源的竞态风险。
- **入房默认开麦与听筒/扬声器保活**：入房默认请求开麦（连接期间支持「取消开麦」）；通话中手动切换**听筒 ↔ 扬声器**保留当前开麦状态，切到外部蓝牙/有线音频、锁屏或系统电话接管时才需手动重开。轻按底栏输出键一键切换听筒与扬声器，长按展开完整路由列表。

## Coast 视觉、共享插画、动效与隐私遮罩

Android 客户端全面对齐更新后的 Coast / [海盐视觉规范](/clients/shared-and-design)（Compose BOM `2026.12.00`）：

- **海岸与海鸥共享插画**：Gradle `prepareTide` 直接从仓库打包 Apple 的两幅日夜全景原画、三组品牌水彩图集与 Windows 共用的海岸/海鸥原画（共 5 张四格图集、20 个姿态），由 `CoastalArtwork.kt` 按需加载。
- **统一页面动效与自适应图标**：[`ChirpMotion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpMotion.kt) 统一主页/好友标签滑动、详情侧进、房间底部弹入与折叠展开动效；普通和圆形桌面入口已合并为同一份自适应图标（`mipmap-anydpi/ic_chirp_launcher.xml`），保留单色层供系统主题图标使用。
- **浮动导航与隐私遮罩**：窄屏采用浮动底栏（为设置页滚动区域预留底部浮层空间避免遮挡），宽屏与折叠屏自动切至侧栏并避开竖向铰链；离开通话页时底部常驻返回通话条（安全受限时呈现琥珀色）。最近任务切换器叠加隐私遮罩，敏感编号不落入 `rememberSaveable` 或 `SavedStateHandle`。

## 构建与检查环境

Android 工程使用 **Gradle Wrapper `9.9.4`**、AGP `9.5.3`、**Kotlin `2.5.0`**、`JDK 27`（字节码目标 Java `17`）、`compileSdk 37.2` / `targetSdk 37` / `minSdk 35`、`NDK 30.0.16248370`、**`CMake 4.4.5`**、Python 3、Git、`patch` 与 **Rust `1.101.0`**（`aarch64-linux-android` 与 `x86_64-linux-android`）。完整构建与 `scripts/check-android.py` 自动化验证命令见[各平台客户端构建](/development/clients)。

---

**参考源码**：[`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt) · [`Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt) · [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) · [`scripts/check-android.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)
