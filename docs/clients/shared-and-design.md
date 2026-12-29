---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6「海盐 Salt v1.0.1」视觉与配色规范、日夜海鸥全景与海岸水彩原画、WCAG 对比度复查以及 Apple、Android、Windows 三端共用的 Rust 1.101.0 后量子核心与交互契约。
---

# 海盐设计与共享内核

Chirp V6 在全部三个原生平台（Apple、Android、Windows）上统一了两大支柱：**「海盐（Salt v1.0.1）」品牌视觉系统**与**同一份共享 Rust `1.101.0` 后量子核心（`Client/apple/MLS/native`）**。各平台只做最地道的原生系统界面、硬件音频与平台安全存储，密码学协议、状态机与风控校验则完全同源。

## 跨平台技术栈与共享边界

<CrossPlatformMatrixDiagram />

## 「海盐 Salt v1.0.1」品牌视觉与色板

Salt v1.0.1 以海鸥与潮汐为意象：大面积低饱和冷色调搭配清晰的平面轮廓与留白，正文始终落在纯色表面，渐变只用于欢迎页与封面插画；标志性的鸟喙金黄 `#F2B445` 则克制地留给插画高光与琥珀色核验提醒。

### 海鸥图标核心五色

<div class="swatch-grid">
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#CFE7EF;"></div>
    <div class="swatch-meta"><strong>海盐底色</strong><code>#CFE7EF</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#FCFCF7;"></div>
    <div class="swatch-meta"><strong>暖白羽毛</strong><code>#FCFCF7</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#6F8390;"></div>
    <div class="swatch-meta"><strong>灰蓝双翼</strong><code>#6F8390</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#23323A;"></div>
    <div class="swatch-meta"><strong>墨色双眸</strong><code>#23323A</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#F2B445;"></div>
    <div class="swatch-meta"><strong>金黄鸟喙</strong><code>#F2B445</code></div>
  </div>
</div>

### 三端界面浅色 / 深色语义色板

原始海盐蓝 `#CFE7EF` 与纯白的对比度仅约 `1.29:1`，因此只作标志底色与选中柔衬；界面主操作在浅色模式加深同系海蓝以承托白字，深色模式改为高明度亮海蓝配深墨字，从深海蓝底逐层抬升表面层级：

<div class="swatch-grid">
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#095EB5;"></div>
    <div class="swatch-meta"><strong>iOS 浅色主强调</strong><code>#095EB5</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#91CAFF;"></div>
    <div class="swatch-meta"><strong>iOS 深色主强调</strong><code>#91CAFF</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#0D5FB9;"></div>
    <div class="swatch-meta"><strong>Mac 浅色主强调</strong><code>#0D5FB9</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#155EB2;"></div>
    <div class="swatch-meta"><strong>Android 浅色主强调</strong><code>#155EB2</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#10634D;"></div>
    <div class="swatch-meta"><strong>已加密 / 成功</strong><code>#10634D / #80E3C1</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#7F480D;"></div>
    <div class="swatch-meta"><strong>候场 / 核验警告</strong><code>#7F480D / #FFCF83</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#B0233F;"></div>
    <div class="swatch-meta"><strong>撤销 / 危险操作</strong><code>#B0233F / #FFA9B5</code></div>
  </div>
</div>

| 语义角色 | iOS / iPadOS（浅 / 深） | macOS（浅 / 深） | Android 基础（浅 / 深） |
| --- | --- | --- | --- |
| 页面画布 (`canvas`) | `#F3F6FA` / `#0E151F` | `#F4F7FA` / `#131A22` | `#EEF2F7` / `#0C1520` |
| 主表面卡片 (`surface`) | `#FFFFFF` / `#1A2533` | `#FFFFFF` / `#1E2834` | `#FFFFFF` / `#152232` |
| 抬升浮层 (`raised`) | `#FFFFFF` / `#202E40` | `#FFFFFF` / `#222E3B` | Material 3 抬升层 |
| 正文 (`ink`) | `#12243B` / `#F2F6FF` | `#13263B` / `#EFF5FC` | `#122338` / `#ECF3FC` |
| 说明文字 (`secondary`) | `#405570` / `#C2D1E4` | `#40566B` / `#C6D5E5` | M3 `onSurfaceVariant` |
| 主操作 (`accent`) | `#095EB5` / `#91CAFF` | `#0D5FB9` / `#96CBFF` | `#155EB2` / `#8AC5FF`（支持壁纸动态色） |
| 主按钮文字 (`onAccent`) | `#FFFFFF` / `#082542` | `#FFFFFF` / `#082443` | M3 `onPrimary` |
| 普通控件填充 / 边框 | 系统语义表面 | `#FFFFFF` / `#2B3949`；边框 `#BCCBDB` / `#516780` | Material 3 控件语义 |
| 禁用态背景 / 文字 | 系统语义禁用态 | `#E9EDF2` / `#1C2632`；文字 `#5A687A` / `#ACBACA` | Material 3 禁用态 |
| 聊天画布 (`chatCanvas`) | `#F1F5FA` / `#111C2A` | `#F0F5F9` / `#18212D` | 随画布语义 |

### 自动化 WCAG 对比度复查

[`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) 在每次构建中按实际 sRGB 解析值核验 9 类文字在 iOS 10 种表面与 Mac 13 种表面上的组合，以及渐变 101 个采样点、发言光晕叠加与相机半透明衬边，确保普通正文对比度 **`≥ 4.5:1`**、图形/边界 **`≥ 3.0:1`**（Mac 主按钮浅色 `6.26:1`、深色 `9.14:1`；全量文字最低值 Mac `5.11` / `5.44`，iOS `5.09` / `5.32`）：

| 测试组合（iOS / iPadOS） | 浅色对比度 | 深色对比度 |
| --- | ---: | ---: |
| 正文 / 卡片表面 | `15.66 : 1` | `14.30 : 1` |
| 说明 / 页面画布 | `7.04 : 1` | `11.81 : 1` |
| 主按钮（默认 / 悬停 / 按下） | `6.40` / `8.10` / `9.96` | `8.94` / `10.93` / `7.18` |
| 房间标题 / 纯白浪花叠加衬底 | `6.02 : 1` | `7.73 : 1` |
| 发言实线 / 光晕叠加最低值 | `4.10 : 1` | `4.06 : 1` |
| 全量矩阵最低值（文字 / 图形） | `5.09` / `3.16` | `5.32` / `3.61` |

### 跨端共享的海鸥与海岸水彩原画

Apple、Android（通过 Gradle `prepareTide` 任务）和 Windows 共同引用同一套 `2172 × 724`（`3:1`）的日间与夜间全景原画 [`ChirpTidePanorama.imageset`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset)，以及统一风格的 **5 张四格海岸与海鸥水彩图集（共 20 个海鸥姿态）**——包括 Apple 侧的 `ChirpAccountGulls`、`ChirpPreferences`、`ChirpSoundAndSafety` 与 Windows 共用的 `Coast.jpg`、`Welcome.png`、`Gulls.png`、`SettingsGulls.png`。各端按容器比例裁切并保留海鸥双翼，插画本身不表示安全状态。

<figure class="compact-figure">
  <img src="/images/tide-day.jpg" alt="Chirp 海盐日间海鸥潮汐全景原画（2172 × 724）" />
  <img src="/images/tide-night.jpg" alt="Chirp 海盐夜间海鸥潮汐全景原画（2172 × 724）" style="margin-top:0.55rem;" />
  <figcaption>三端共用的 ChirpTidePanorama 日间与夜间原画（2172 × 724）：用于连接页、房间封面与换钥明细头部</figcaption>
</figure>

## 共享 Rust 后量子核心（`CHIRP_FRAME_ABI = 2`）

位于 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)（Rust **`1.101.0`**，OpenMLS 锁定提交 `a5570bdc`）的同一套源码分别编译为：
- **Apple**：`ChirpMLSNative.xcframework`（macOS / iOS / iOS Simulator 静态库）
- **Android**：`libchirp_mls.so`（合并 Rust 核心 + `mls_jni.c` + `voice_receiver.cpp`，Release 仅含 `arm64-v8a`，Debug 另附 `x86_64`）
- **Windows**：`chirp_mls_native.dll`（由 Go 协议进程 `Chirp.Protocol.exe` 与 C# 共享调用）

它通过 [`ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) 对外暴露统一的 `chirp_mls_call` CBOR 命令总线（含房间安全与无感换轮操作号 **`70–76`**）和零拷贝 `chirp_voice_*` 帧加解密接口（ABI 版本 `CHIRP_FRAME_ABI = 2`，含源轮核验 `chirp_voice_valid_source`）：

- **内层后量子 TLS 1.3 客户端**：基于 `rustls 0.23`，强制 `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87`，首包锁定 `chirp-room-security-v1` 应用协议，导出 48 字节通道绑定材料 `EXPORTER-Chirp-v6-binding`。
- **身份、信任库 v1 与备份**：COSE_Sign1 (`{1: -50}`) 站点委托、清单、设备证书链（≤8）、永久撤销声明、Format v2 `.chirpkey`（Argon2id + AES-256-GCM）、有限 CBOR-seq 授权目录校验、房内四包承诺 PQ-SAS 与加密信任库 v1（48B `root_hash` + 1～80 字符账号级私人备注）。
- **群组、加密核验报告与无感换轮**：OpenMLS 草案套件 `0x0022`（仅允许此套件，无经典算法降级）、`pqKK` 两两认证、26B/42B/35B 加密核验与换轮报告、`chirp-voice-tree-v2` 同名单无感换轮、65,536 槽二叉树每帧语音棘轮、32 槽 / 500 ms 乱序窗口、对称每接收人 MAC 群聊、以及附件 256 KiB AES-256-GCM 记录加密。
- **休眠感知时钟**：语音许可与乱序窗口全部基于**单调实时时钟**，系统休眠唤醒后不误判未过期许可。

## 跨平台统一交互与安全契约

除视觉与密码学外，三端还共同遵守以下安全与体验约束：
- **WebRTC DTLS 1.3 混合后量子协商**：三端均在 `/room/signal` 发送平台媒体标记（`swift` / `android` / `windows`），与 LiveKit Server `1.14.1` 优先协商 DTLS 1.3 + `X25519MLKEM768`（保留 `X25519` 兼容），且音频帧 E2EE 独立于 DTLS 选组。
- **网络校时门槛**：登录与设备授权前并发校验网络时间源（NTP `UDP 123`），本机时钟与网络时间偏差超过 **2 秒** 时锁定按钮，防止客户端在错误时钟下误接受或拒绝短期凭证。
- **入房默认开麦与平台音频边界**：各平台点击「加入房间」或切房时默认请求开启麦克风（建组中可随时点「取消开麦」），远端信令绝不能替用户解除静音；绿标房降级为「受限」时额外暂挡上行音频至多 `300 ms`。各平台锁屏与来电规则按系统能力清晰界定（iOS 锁屏保麦、来电自动离房并支持媒体混播；macOS 关主窗静音；Windows 锁屏断连、关窗至托盘静音；Android 听筒↔扬声器保麦）。
- **四端统一附件直发与自助删号**：系统选择器选定照片或文件后直接发送（名单变化自动拦截重选）；四端均提供「删除账号」自助注销与获批后直达登录确认页。
- **单账号单活动登录**：在新设备手动登录会接管并结束旧设备会话；退出登录保留本机钥匙串/保险库身份，清空本机账号才删除本地密钥与信任历史。
- **共享错误码与本地化（102 项）**：服务端与原生核心错误码统一维护在 [`Client/apple/Shared/ClientError.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift) 与 [`Errors.strings`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/zh-Hans.lproj/Errors.strings)，并经 [`scripts/sync-errors.mjs`](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/scripts/sync-errors.mjs) 同步到本文档站的[客户端错误码](/reference/error-codes)速查表。

---

**参考源码**：[`Client/apple/Shared/Views/ChirpTheme.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift) · [`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)
