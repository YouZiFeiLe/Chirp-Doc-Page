---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6「海盐 Salt v1.0.1」视觉与配色规范、日夜海鸥全景原画、WCAG 对比度复查以及 Apple、Android、Windows 三端共用的 Rust 后量子核心与交互契约。
---

# 海盐设计与共享内核

Chirp V6 在全部三个原生平台（Apple、Android、Windows）上统一了两大支柱：**「海盐（Salt v1.0.1）」品牌视觉系统**与**同一份共享 Rust 后量子核心（`Client/apple/MLS/native`）**。各平台只做最地道的原生系统界面、硬件音频与平台安全存储，密码学协议、状态机与风控校验则完全同源。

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
    <div class="swatch-chip" style="background:#1559AC;"></div>
    <div class="swatch-meta"><strong>Mac 浅色主强调</strong><code>#1559AC</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#165F7A;"></div>
    <div class="swatch-meta"><strong>Android 海盐强调</strong><code>#165F7A</code></div>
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
| 页面画布 (`canvas`) | `#F3F6FA` / `#0E151F` | `#F4F7FA` / `#131A22` | `#F6FAFA` / `#0F1B22` |
| 主表面卡片 (`surface`) | `#FFFFFF` / `#1A2533` | `#FFFFFF` / `#1E2834` | `#FFFFFF` / `#152B38` |
| 抬升浮层 (`raised`) | `#FFFFFF` / `#202E40` | `#FFFFFF` / `#222E3B` | Material 3 抬升层 |
| 正文 (`ink`) | `#12243B` / `#F2F6FF` | `#13263B` / `#EFF5FC` | `#182B34` / `#E4EFF3` |
| 说明文字 (`secondary`) | `#405570` / `#C2D1E4` | `#40566B` / `#C6D5E5` | M3 `onSurfaceVariant` |
| 主操作 (`accent`) | `#095EB5` / `#91CAFF` | `#1559AC` / `#96CBFF` | `#165F7A` / `#94D2ED`（支持壁纸动态色） |
| 主按钮文字 (`onAccent`) | `#FFFFFF` / `#082542` | `#FFFFFF` / `#082443` | M3 `onPrimary` |
| 聊天画布 (`chatCanvas`) | `#F1F5FA` / `#111C2A` | `#F0F5F9` / `#18212D` | 随画布语义 |

### 自动化 WCAG 对比度复查

[`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) 在每次构建中按实际 sRGB 解析值核验 9 类文字 × 10 项表面、渐变上 101 个采样点、发言光晕叠加与相机半透明衬边，确保普通正文对比度 **`≥ 4.5:1`**、图形/边界 **`≥ 3.0:1`**：

| 测试组合（iOS / iPadOS） | 浅色对比度 | 深色对比度 |
| --- | ---: | ---: |
| 正文 / 卡片表面 | `15.66 : 1` | `14.30 : 1` |
| 说明 / 页面画布 | `7.04 : 1` | `11.81 : 1` |
| 主按钮（默认 / 悬停 / 按下） | `6.40` / `8.10` / `9.96` | `8.94` / `10.93` / `7.18` |
| 房间标题 / 纯白浪花叠加衬底 | `6.02 : 1` | `7.73 : 1` |
| 发言实线 / 光晕叠加最低值 | `4.10 : 1` | `4.06 : 1` |
| 全量 9×10 矩阵最低值（文字 / 图形） | `5.09` / `3.16` | `5.32` / `3.61` |

### 跨端共享的海鸥与海岸水彩原画

Apple、Android（通过 Gradle `prepareTide` 任务）和 Windows 连接页共同引用同一套 `2172 × 724`（`3:1`）的日间与夜间全景原画 [`ChirpTidePanorama.imageset`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset)：日间为海盐蓝、暖白羽毛与微弱金色波光，夜间为深海蓝与银灰浪花。此外，Apple 端还新增了三组统一风格的海岸水彩插画——`ChirpAccountGulls`、`ChirpPreferences` 与 `ChirpSoundAndSafety`——用于账号页、偏好设置与声音安全说明，让 iOS 与 macOS 的视觉语言保持高度一致。各端按容器比例裁切并保留海鸥双翼，插画本身不表示安全状态。

<figure class="compact-figure">
  <img src="/images/tide-day.jpg" alt="Chirp 海盐日间海鸥潮汐全景原画（2172 × 724）" />
  <img src="/images/tide-night.jpg" alt="Chirp 海盐夜间海鸥潮汐全景原画（2172 × 724）" style="margin-top:0.55rem;" />
  <figcaption>三端共用的 ChirpTidePanorama 日间与夜间原画（2172 × 724）：用于连接页、房间封面与换钥明细头部</figcaption>
</figure>

## 共享 Rust 后量子核心（`CHIRP_FRAME_ABI = 2`）

位于 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)（Rust `1.100.1`）的同一套源码分别编译为：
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
- **网络校时门槛**：登录与设备授权前并发校验网络时间源（NTP `UDP 123`），本机时钟与网络时间偏差超过 **2 秒** 时锁定按钮，防止客户端在错误时钟下误接受或拒绝短期凭证。
- **入房默认开麦与保护性静音**：各平台点击「加入房间」或切房时默认请求开启麦克风（建组中可随时点「取消开麦」），同时在锁屏、系统静音、切换外部设备或关闭桌面主窗时自动保护性静音，远端信令绝不能替用户解除静音；绿标房降级为「受限」时额外暂挡上行音频至多 `300 ms`。
- **单账号单活动登录**：在新设备手动登录会接管并结束旧设备会话；退出登录保留本机钥匙串/保险库身份，清空本机账号才删除本地密钥与信任历史。
- **共享错误码与本地化（103 项）**：服务端与原生核心错误码统一维护在 [`Client/apple/Shared/ClientError.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift) 与 [`Errors.strings`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/zh-Hans.lproj/Errors.strings)，并经 [`scripts/sync-errors.mjs`](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/scripts/sync-errors.mjs) 同步到本文档站的[客户端错误码](/reference/error-codes)速查表。

---

**参考源码**：[`Client/apple/Shared/Views/ChirpTheme.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift) · [`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)
