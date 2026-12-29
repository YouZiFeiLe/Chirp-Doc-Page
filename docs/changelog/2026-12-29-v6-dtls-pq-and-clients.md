---
createdAt: '2026-12-29T03:00:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6（2026.12.29.B1-alpha 源码快照 · 4dfd4ab）更新日志：全三端 WebRTC DTLS 1.3 X25519MLKEM768 与 LiveKit 1.14.1、全四端自助删除账号与 CBOR null 回执、统一直接发送附件、Android Chirp OSF 发布签名、全端体验细节与工具链升级。"
---

# 2026.12.29.B1-alpha · WebRTC DTLS 1.3 后量子传输与全四端体验完善

::: info 源码快照版本说明
本页记录 [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) 在 `main` 分支同步提交 **`4dfd4ab`**（`2026.12.29.B1-alpha` 源码快照，2026-12-29）相对于 [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) 的全部重要变更。GitHub 上最新已发布的 Release 标签仍为 `2026.12.24.B1-alpha`。
:::

这次更新把后量子防护从内层控制隧道与端到端房间内容，进一步延伸到了 **WebRTC `7882/UDP` 实时语音传输层**，并将自助删除账号、选定即发附件、审批后确认登录与多端音频体验统一打磨到全部四个原生平台。

## 1. WebRTC DTLS 1.3 混合后量子（`X25519MLKEM768`）与 LiveKit `1.14.1`

<MediaDtlsHybridDiagram />

- **新增可选 `/room/signal` 请求头 `Chirp-Media-SDK`**：三端客户端在建立媒体信令流时携带单值小写头 `swift`、`android` 或 `windows`。Go 网关（[`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)）将其严格映射为 LiveKit `ClientInfo.SDK` 枚举（`SWIFT`、`ANDROID` 与 `GO`），省略时回落为 `UNKNOWN`，空值、多值或未知值直接返回 `400`；该头既不原样转发，也不授予任何权限。
- **LiveKit Server 升级至 `v1.14.1`**：识别上述 SDK 后，LiveKit 在 `7882/UDP` 上以 DTLS Server 角色应答，优先协商 **[DTLS 1.3（RFC 9147）](https://www.rfc-editor.org/rfc/rfc9147.html)** 与 **[`X25519MLKEM768`（RFC 10024）](https://www.rfc-editor.org/rfc/rfc10024.html)**（`0x11ec`，`1120` 字节服务端混合公钥份额），同时在三端保留经典 `X25519` 回退。
- **Windows 端集成 Pion DTLS `v4.0.4`**：通过 [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) 构建私有 LiveKit Go 覆盖层，按 `X25519MLKEM768 → X25519 → P-256 → P-384` 顺序发起协商；Apple 与 Android 端依托 WebRTC `150.7871.10` + LiveKit FFI `0.20.0` 默认组完成协商。
- **与语音 E2EE 完全正交**：房间内每一帧语音仍然由独立的 OpenMLS `0x0022` 与 16 层二叉密钥树端到端加密，DTLS 组选择不会削弱端到端保护。详见[媒体传输与 DTLS 1.3 协商](/reference/architecture#media-dtls-pq)。

::: warning 升级顺序提醒：务必先升服务端，再发新版客户端
部署此版本时，请**先升级 Go 网关（`app`）与 `livekit/livekit-server:v1.14.1`**，再向成员分发 `2026.12.26+` 客户端：
1. 未升级的旧网关不识别 `/room/signal` 上的 `Chirp-Media-SDK` 请求头，会直接返回 `400` 导致语音无法建立。
2. 未升级的旧网关在 `200 /account/delete` 时返回空映射 `{}` 而非精确 CBOR `null` 回执，会触发客户端不确定回执保护。
:::

## 2. 全四端自助删除账号、CBOR `null` 回执与五平台隐私政策

- **覆盖全部四端**：继 macOS 之后，iOS / iPadOS、Windows（[`Client/windows/engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go)）与 Android（[`AccountDeletion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt)）全部上线应用内自助删除账号，均受 60 秒 TLS 绑定 ML-KEM-1024 挑战与 `409 LAST_ADMIN` 保护。
- **精确 1 字节 CBOR `null` 成功回执**：服务端 [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) 在 `200 /account/delete` 时显式返回 1 字节 CBOR `null`（`0xf6`）而非空映射 `{}`。客户端只有在收到精确 `null` 回执后才抹除本地钥匙串；遇中断或不确定回执（`CLIENT_ACCOUNT_DELETION_UNCERTAIN`）时保留本机身份并关闭自动登录，防止误清本地凭据。
- **静态路由核查增至 82 条**：仓库内层隧道路径静态校验已覆盖含 `/account/delete/challenge` 与 `/account/delete` 在内的 **82** 条路径。
- **隐私政策扩展至 5 平台**：[`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) 更新为 `2026-12-27` 版本，完整覆盖 macOS、iOS、iPadOS、Windows 与 Android 五个官方平台。
- **审批后明确确认登录**：注册或恢复申请通过后，点击「检查状态」会先展示清晰的「已批准」确认视图，再点「激活并登录」或「解锁并登录」进入大厅。

## 3. 全四端附件体验统一、客户端打磨与 Android Chirp OSF 发布签名

- **全四端选定即发附件**：iOS / iPadOS、Android、macOS 与 Windows 现已统一为在系统文件或相册选择器确认后**立即开始加密上传**，移除了旧版中间接收人预览确认单（若选文件期间正式成员名单变动，会中止发送并提示重新选择）。
- **iOS / iPadOS 音频与界面细节修正**：
  - 锁屏、熄屏或切换应用**不再**自动静音正在通话的麦克风；接打蜂窝/系统通话或麦克风被其他应用抢占时自动离开当前房间（同步更新 `CLIENT_AUDIO_TAKEN_OVER` 提示语）。
  - 支持房间语音与其他媒体 App 同时播放混音；默认走扬声器输出，语言默认跟随系统。
  - 新增入房安全受限、房内附件选发、无缝换钥明细与自助删号完整界面打磨（版本号推进至 `2026.12.28` build `6`）。
- **macOS 端完善（`2026.12.29` build `33`）**：完善入房前声音设置、菜单栏快速通话控制面板、空间管理 `⌘F` 搜索聚焦与审批后激活确认页。
- **Android 端正式发布签名与版本号重置（`2026.12.27` build `6`，`versionCode 1`）**：
  - 启用 **Chirp Open Source Foundation** 独立发布证书（`CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation`，有效期 `2026-12-27` 至 `2054-05-14` UTC，SHA-256 `4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700`），`versionCode` 重置为 `1` 且不含旧测试密钥的 v3 lineage 证明——此前安装过旧签名包的用户须先导出备份并卸载旧包再安装新包。
  - 构建系统升级至 Gradle Wrapper `9.9.4`（修复 GHSA-882j-w269-vr32）、AGP `9.5.3`、Kotlin `2.5.0`、Compose BOM `2026.12.00`、CMake `4.4.5`、LiveKit Android `2.32.0`（[`livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch)）与 FFI `0.20.0`。
- **Windows 端升级（`2026.12.27.4`）**：升级至 `.NET 11 SDK 11.0.101+`（`global.json` + `Use-DevTools.ps1`）、自包含 `.NET 11.0.1+` 运行时（由 `Check-Payload.py` 校验）、Windows App SDK `2.7.2`、WebView2 `1.0.4443.33`、NAudio.Wasapi `3.4.0` 与 QRCoder `1.10.0`，并彻底移除旧版退役 SDK 清理清单。

## 4. 共享内核、依赖升级与错误码精简

- **共享 Rust 内核与服务端依赖**：Rust 工具链升级至 **`1.101.0`**，上游未修改 OpenMLS 推进至 `a5570bdc`；Go 服务端保持 Go `1.27.5`，升级 `pion/ice/v4 v4.4.11`，并保持 `modernc.org/libc v1.80.1` 与 `modernc.org/sqlite v1.64.0`（SQLite `3.54.1`）精准配对；Apple 端同步更新 SwiftNIO `2.106.1`、`swift-nio-http2 1.47.0`、`swift-collections 1.7.8`、`swift-system 1.9.1`、`nanopb 0.4.9.3` 与 FFI `0.20.0`。
- **客户端错误码精简为 102 项**：随着全四端上线自助删号，移除已不再使用的 `CLIENT_ACCOUNT_DELETION_UNAVAILABLE`，全量错误码由 103 项更新为 **102 项**（见[客户端错误码](/reference/error-codes)）。

---

**核心参考提交与源码**：[`4dfd4ab`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) · [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) · [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)
