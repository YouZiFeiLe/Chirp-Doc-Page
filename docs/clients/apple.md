---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 Apple（macOS 2026.12.29 / iOS 2026.12.28）原生客户端架构：DTLS 1.3 X25519MLKEM768、5 份 LiveKit Swift 补丁与 FFI 0.20.0、ChirpVoiceReceiver C++ 桥、双端自助删号与界面精修。
---

# Apple 客户端（macOS / iOS）

Apple 端是 Chirp V6 的参考实现（当前源码版本 **macOS `2026.12.29` 构建 `33`**、**iOS / iPadOS `2026.12.28` 构建 `6`**）。单一 Xcode 工程同时构建 **iOS / iPadOS 27.0+** 与 **macOS 27.0+（Apple Silicon）**，采用 Swift 6 严格并发、SwiftUI + AppKit/UIKit 混合架构，并直接嵌入共享 Rust `1.101.0` 核心 `ChirpMLSNative.xcframework`、升级后的 SwiftNIO 网络栈（`swift-nio 2.106.1`、`swift-nio-http2 1.47.0`、`swift-collections 1.7.8`、`swift-system 1.9.1`）以及定制的 LiveKit Swift `2.21.0` + FFI `0.20.0`。

<figure class="compact-figure">
  <img src="/images/mac-connect-dark.png" alt="macOS 深色模式下的 Chirp V6 连接服务器页面，展示海盐深海蓝配色、海鸥插画与右上角设置入口" />
  <figcaption>macOS 深色模式下的连接页：采用 Mac 专属海盐深色色板（#131A22 画布 / #96CBFF 强调色）与统一迎宾海鸥原画</figcaption>
</figure>

## 核心模块分层

| 层次 | 关键文件 | 核心职责 |
| --- | --- | --- |
| **网络、隧道与媒体标记** | `ServerConnection.swift`、`APIClient.swift`、`NetworkClock.swift`、`HTTP2.swift` | 连接码解析、NTP 2 秒校时门禁、拒绝发现重定向、承载 `WSS → Rust PQ TLS 1.3 → /session/profile → HTTP/2` 隧道、在 `/room/signal` 发送 `Chirp-Media-SDK: swift` 启用 DTLS 1.3 `X25519MLKEM768` |
| **身份、信任库 v1 与双端删号** | `DeviceIdentityStore.swift`、`IdentitySetup.swift`、`StatusDirectory.swift`、`TrustBook.swift`、`SocialIdentity.swift` | 管理非同步钥匙串、有界 CBOR-seq 授权目录、信任库 v1（48B `root_hash` + 账号备注 + 未核验清理）、自动生成 20 位恢复密码与 `.chirpkey` 回读、**macOS 与 iOS 双端自助删除站点账号** |
| **会话、安全等级与无感换轮** | `ApplicationSession.swift`、`SmoothRoomJoin.swift`、`GroupSession.swift`、`RoomSecurity.swift`、`RoomReports.swift`、`RoomRotation.swift`、`RoomPresenceSounds.swift` | 协调 10 名额资格自动入房、26B/42B/35B 加密核验报告、双语降级语音警告与 300 ms 上行暂挡、同名单 60 秒无感换轮（ABI `74–76`） |
| **媒体与原生帧桥** | `LiveKitCallMedia.swift`、`VoiceSession.swift`、`VoiceAdapter.swift`、`ChirpVoiceReceiver.mm` | 单 PeerConnection 信令代理、强制首帧加密、`chirp_voice_valid_source` 源轮校验、40 ms 采集回看、RNNoise `0.2` 降噪、iOS 来电退房与媒体混播 |
| **空间管理、许可与诊断** | `NativeAdministration.swift`、`LicenseNotices.swift`、`LicenseView.swift`、`ChirpLogStore.swift` | 应用内 428 二次确认（高风险操作叠加本机生物识别）、30 天证书提醒、离线可筛选第三方许可与隐私链接、12 表 24 小时 `.chirplog` 导出 |

## 定制 LiveKit Swift `2.21.0` 的五份补丁

Chirp 通过 [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) 校验 LiveKit Swift SDK `2.21.0`、WebRTC `150.7871.10`（`45da21b2`）与 Abseil `8fb4507d` 源码归档的 SHA-256，严格按 `patch --batch --forward -p1 --fuzz=0` 应用以下 **5 份补丁**，并将 `AdmittedSignal.swift`、`EncodedAudio.swift` 与 `ChirpVoiceReceiver.mm` 复制进 SDK 编译目标：

| 序号 | 补丁文件 | 解决的核心问题 |
| --- | --- | --- |
| **1** | `livekit-audio-devices.patch` | 独立音频采集、设备选择、iOS 只听路由、试麦停止采集后切回 `.default` 扬声器回放模式、房间与其他应用音频混播、录音冲突上报以及设置页无采集枚举输入设备 |
| **2** | `livekit-native-dependencies.patch` | 将上游 FFI 依赖从 `0.13.4` 升级对齐到 **`0.20.0`** |
| **3** | `livekit-nanopb-runtime.patch` | 将 SDK 内嵌 `nanopb` 运行时由 `0.4.9.2` 升级至 `0.4.9.3` |
| **4** | `livekit-voice-receiver.patch` | 新增原生 Objective-C++ 桥 `ChirpVoiceReceiver`，在挂载音轨前先装发送变换、接收轨在绑定前保持静默，并拒绝 RED 冗余编码 |
| **5** | `livekit-admitted-signal.patch` | 将房间信令接入一次性后量子隧道 `/room/signal`，沿用 SDK 状态机同时禁用直连公网、外部 ICE/STUN、跳转、SDK 自主重连与远端开麦 |

- **WebRTC DTLS 1.3 混合后量子协商**：[`Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift) 在 `/room/signal` 上发送 `Chirp-Media-SDK: swift`，Go 网关映射为 `ClientInfo.SWIFT`（不附带系统版本或设备型号），使 LiveKit Server `1.14.1` 担任 DTLS 服务端并与 WebRTC `150.7871.10` 优先协商 `DTLS 1.3 + X25519MLKEM768`（同时保留 `X25519` 兼容）。

## 为什么要在 WebRTC 原生层实现首帧保护与 40 ms 采集回看

```mermaid
flowchart TD
    A["创建或更新 WebRTC 传输"] --> B{"sframeRequireFrameEncryption<br/>已开启？"}
    B -->|否| X["直接拒绝建立或交付（绝不回退明文）"]
    B -->|是| C["发送端先静音，接收端先禁用<br/>安装并回读编码帧变换器"]
    C --> D{"音轨、媒体别名与轮次<br/>匹配当前有效绑定？"}
    D -->|否| X
    D -->|是| E["在有效许可内调用 Rust chirp_voice_* 加解密"]
    E --> F{"返回前二次复核<br/>绑定与许可均未失效？"}
    F -->|否| X
    F -->|是| G["送入网络发包或解码播放"]
```

- **杜绝首帧泄露**：从 WebRTC 建出接收通道到 Swift 异步拿到发布者事件存在竞态窗口。如果只在应用层回调里装解密器，早期帧会穿透或错配；Chirp 在原生 C++ 层 (`ChirpVoiceReceiver.mm`) 锁定 `LiveKitWebRTC 150.7871.10` 的 C++ ABI（含 Chromium `libc++` 的 `std::unique_ptr` 按值传参约定），在首个 Offer、JOIN 与重配阶段强制启用 `sframeRequireFrameEncryption`，未绑定或过期直接丢弃帧。
- **10 ms 打包偏好与 40 ms 采集回看**：当 SFU 应答允许本机发送 Opus 且未显式指定 `ptime` 时，`AdmittedSignal.swift` 优先写入 `a=ptime:10` 以压缩低延迟交互开销。由于音频采集、编码与封包跑在不同队列上，`ChirpVoiceReceiver.mm` 会把首个 PCM 块的采集时间跨队列传递至封包处，并沿同一来源回看至少两个有内容的前包（覆盖 ≥ 40 ms Opus RTP 时间：20 ms 包看 2 包，10 ms 包看 4 包；空 DTX 不推进历史），防止刚开麦或刚切轮时把开麦前的残留缓冲误当新许可帧发出去。
- **RNNoise `0.2` 独立降噪**：通过 [`scripts/prepare-rnnoise.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py) 拉取固定版本的 RNNoise，与系统通信处理可按需组合或独立测试。

## 非同步钥匙串、iOS 体验精修与 macOS 桌面特性

- **本地钥匙串隔离与默认设置**：设备私钥、证书链与 32 字节好友同步密钥存储在非 iCloud 同步钥匙串（Service：`cn.youzifeile.chirp.identity.v6`），访问级别 `AfterFirstUnlockThisDeviceOnly`；敏感密钥额外强制 `userPresence`（Face ID / Touch ID / 设备密码）。iOS 与 macOS 均默认跟随系统语言与外观，并已彻底清理旧版内嵌 JPEG 登录头像和旧站删号兼容特判。
- **iPhone / iPad 核心架构与交互升级**：
  - **单栏登录与无顶栏主视图**：移除旧版 iPad 专用登录布局（方形迎宾原画仅随 macOS 打包）；移除四个主标签页的顶部导航标题栏，使内容空间更充裕，并将管理与房间搜索内嵌页面。
  - **底栏聊天与半屏换钥**：通话页底栏等宽排列麦克风、输出、聊天与离开四个按钮；点「聊天」进入后可左边缘右滑返回语音页并保留草稿；点右上角钥匙默认以半屏面板打开换钥详情；连续消息气泡自动分组。
  - **锁屏保麦、来电退房与混播**：首次安装默认扬声器输出；息屏、锁屏或切后台不再误关已开启的麦克风（仅取消等待授权的开麦请求）；系统来电或录音抢占自动离房；支持房间语音与其他应用的视频/音乐混播；自动开麦结束后才起算本人入房提示音 3 秒有效期避免漏播。
  - **自助删除站点账号**：在「我的」底部完整复用 Mac 端的身份验证、CBOR `null` 回执校验、不确定回执保留策略与 `LAST_ADMIN` 保护。
  - **前台保护与静默恢复**：退入后台时叠加隐私遮罩；进程存活但短时断线时，回到前台 8 秒内凭 `continuity` 标记尝试一次静默恢复，失败再走一次生物识别 `only_if_idle`，绝不自动重进房间或开麦。
- **macOS 桌面与商店分发能力**：
  - **默认窗口与快捷键**：首次启动窗口默认 **`1130 × 750`**（保留系统记忆的用户自定义尺寸），最小内容区 `1040 × 608`，侧栏宽度 `212～248 pt`；支持 `⌘,` 打开设置、`⇧⌘F` 搜索房间/成员、`⌘F` 搜索管理列表、`⇧⌘M` 收起或展开聊天区；与 iOS 共享连续气泡分组并支持悬停查看消息详情。
  - **菜单栏常驻海鸥面板**：实时显示当前房间与静音状态，支持一键返回通话或退出；关闭主窗口自动静音并保持通话在线。
  - **Mac App Store 打包与无代码资源包签名**：支持 `./scripts/package-apple.sh macos-store`（调用 `scripts/package-macos-store.py`）生成商店提交包，并通过 `Client/apple/Scripts/prepare-macos-resource-bundles.py` 处理无代码资源 Bundle 的规范签名。

<figure class="compact-figure">
  <img src="/images/mac-menu-call.png" alt="macOS 菜单栏常驻海鸥通话面板，显示通话中、海边小屋、麦克风已静音与返回通话按钮" />
  <figcaption>macOS 菜单栏常驻海鸥面板：即使关闭主窗口，也可随时确认通话与静音状态并一键返回房间</figcaption>
</figure>

<div class="phone-gallery">
  <figure class="compact-figure">
    <img src="/images/ios-call-dark.png" alt="iPhone 深色模式通话界面，显示端到端加密已就绪、成员卡片与四等宽底栏" />
    <figcaption>iPhone 深色模式房间通话页</figcaption>
  </figure>
  <figure class="compact-figure">
    <img src="/images/ios-sas.png" alt="iPhone 三组四位数字 PQ-SAS 核验界面" />
    <figcaption>iPhone 三组四位数字 PQ-SAS 核验</figcaption>
  </figure>
</div>

---

**参考源码**：[`Client/apple`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple) · [`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/apple/Patches`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) · [`Client/apple/Voice/ChirpVoiceReceiver.mm`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm)
