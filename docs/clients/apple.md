---
description: Chirp V6 Apple（iOS / iPadOS / macOS 27+）原生客户端架构：5 份 LiveKit Swift 补丁、ChirpVoiceReceiver C++ 桥、首帧保护、40ms 采集回看、RNNoise 与非同步钥匙串。
---

# Apple 客户端（macOS / iOS）

Apple 端是 Chirp V6 的参考实现，单一 Xcode 工程同时构建 **iOS / iPadOS 27.0+** 与 **macOS 27.0+（Apple Silicon）**，采用 Swift 6 严格并发、SwiftUI + AppKit/UIKit 混合架构，并直接嵌入共享 Rust 核心 `ChirpMLSNative.xcframework` 与定制的 LiveKit Swift `2.21.0`。

<figure class="compact-figure">
  <img src="/images/mac-connect-dark.png" alt="macOS 深色模式下的 Chirp V6 连接页面，展示海盐深海蓝配色与夜间海鸥全景原画" />
  <figcaption>macOS 深色模式下的连接页：采用 Mac 专属海盐深色色板（#131A22 画布 / #96CBFF 强调色）与夜间潮汐全景图</figcaption>
</figure>

## 核心模块分层

| 层次 | 关键文件 | 核心职责 |
| --- | --- | --- |
| **网络与隧道** | `ServerConnection.swift`、`APIClient.swift`、`NetworkClock.swift` | 连接码解析、NTP 2 秒校时门禁、拒绝发现重定向、承载 `WSS → Rust PQ TLS 1.3 → HTTP/2` 内层通道与外层 1 MiB 附件分块 |
| **身份与本机信任** | `DeviceIdentityStore.swift`、`IdentitySetup.swift`、`ClientLogin.swift`、`SocialIdentity.swift` | 管理非同步钥匙串、站点根/代次/授权版本/好友表密文防回退、注册回读 `.chirpkey` 与配对协议 |
| **会话与入房状态机** | `ApplicationSession.swift`、`SmoothRoomJoin.swift`、`GroupSession.swift`、`RoomPresenceSounds.swift` | 协调 10 名额候场、双向 PQ-SAS 提醒音（两组每组三声、5 秒复播）、60 秒周期换钥与 1 秒旧轮宽限 |
| **媒体与原生帧桥** | `LiveKitCallMedia.swift`、`VoiceSession.swift`、`VoiceAdapter.swift`、`ChirpVoiceReceiver.mm` | 单 PeerConnection 信令代理、强制首帧加密、40 ms 采集时间回看、独立 RNNoise `0.2` 降噪与音频设备枚举 |
| **空间管理与诊断** | `NativeAdministration.swift`、`NativeAdminView.swift`、`DiagnosticsLog.swift` | 应用内 428 二次意图确认、30 天证书到期提醒、以及 12 张固定白名单表的 24 小时 `.chirplog` 导出 |

## 定制 LiveKit Swift `2.21.0` 的五份补丁

Chirp 通过 [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) 校验 LiveKit Swift SDK `2.21.0`、WebRTC `45da21b2` 与 Abseil `8fb4507d` 源码归档的 SHA-256，严格按 `patch --batch --forward -p1 --fuzz=0` 应用以下 **5 份补丁**，并将 `AdmittedSignal.swift`、`EncodedAudio.swift` 与 `ChirpVoiceReceiver.mm` 复制进 SDK 编译目标：

| 序号 | 补丁文件 | 解决的核心问题 |
| --- | --- | --- |
| **1** | `livekit-audio-devices.patch` | 独立音频采集、设备选择、iOS 只听路由与设置页无采集枚举输入设备 |
| **2** | `livekit-native-dependencies.patch` | 将上游 FFI 依赖从 `0.13.4` 升级对齐到 `0.18.0` |
| **3** | `livekit-nanopb-runtime.patch` | 将 SDK 内嵌 `nanopb` 运行时由 `0.4.9.2` 升级至 `0.4.9.3` |
| **4** | `livekit-voice-receiver.patch` | 新增原生 Objective-C++ 桥 `ChirpVoiceReceiver`，在挂载音轨前先装发送变换、接收轨在绑定前保持静默，并拒绝 RED 冗余编码 |
| **5** | `livekit-admitted-signal.patch` | 将房间信令接入一次性后量子隧道 `/room/signal`，沿用 SDK 状态机同时禁用直连公网、外部 ICE/STUN、跳转、SDK 自主重连与远端开麦 |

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

## 非同步钥匙串、前台恢复与双端差异

- **本地钥匙串隔离**：设备私钥、证书链与 32 字节好友同步密钥存储在非 iCloud 同步钥匙串（Service：`cn.youzifeile.chirp.identity.v6`），访问级别 `AfterFirstUnlockThisDeviceOnly`；敏感密钥额外强制 `userPresence`（Face ID / Touch ID / 设备密码），同站点支持多本机账号隔离存放。
- **iOS 前台保护与静默恢复**：
  - 退入后台时叠加隐私遮罩，防止多任务快照泄露聊天或核验短码。
  - 若进程存活但隧道断线或授权过期，客户端先彻底结束旧会话与通话；回到前台时在 **8 秒** 内凭已解锁身份与内存登录连续性标记尝试一次静默恢复（传输失败可隔 `400 ms` 重试一次），若失败再触发一次生物识别并校验 `only_if_idle`。恢复成功后**绝不自动重新入房、开麦或重发旧操作**。
- **macOS 桌面行为**：
  - 断线或授权过期时直接结束会话并回到手动登录。
  - 单实例窗口管理，点击窗口关闭默认静音保护（可配置行为），原生支持系统侧栏高亮与键盘导航。
  - 无代码资源包签名：构建脚本对资源 Bundle 的签名策略进行了专门校验（`check-project.py`），确保 Apple Silicon 上运行与归档稳定。

<div class="phone-gallery">
  <figure class="compact-figure">
    <img src="/images/ios-call-dark.png" alt="iOS 深色模式通话界面，显示端到端加密已就绪、成员声纹光晕与静音控制" />
    <figcaption>iOS 深色模式房间通话页</figcaption>
  </figure>
  <figure class="compact-figure">
    <img src="/images/ios-sas.png" alt="iOS 设备三组四位数字 PQ-SAS 核验界面" />
    <figcaption>iOS 三组四位数字 PQ-SAS 核验</figcaption>
  </figure>
</div>

---

**参考源码**：[`Client/apple`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple) · [`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/apple/Patches`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) · [`Client/apple/Voice/ChirpVoiceReceiver.mm`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm) · [`Client/apple/Shared/DeviceIdentityStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift)
