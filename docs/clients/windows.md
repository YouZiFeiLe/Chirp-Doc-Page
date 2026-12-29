---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 Windows x64（2026.12.27.4）客户端架构：.NET 11.0.1+ WinUI 3（Windows App SDK 2.7.2）+ Go 协议子进程 + Pion DTLS v4.0.4 X25519MLKEM768 + 自助删除账号 + 默认软件 AEC3/AGC2/RNNoise。
---

# Windows 客户端

Chirp for Windows V6（版本 **`2026.12.27.4`**）是面向 **`x64`** 架构的原生桌面客户端，构建目标 `net11.0-windows10.0.26100.0`（要求随包自包含 **`.NET 11.0.1+`** 正式版运行时与 **Windows App SDK `2.7.2`**），支持 **Windows 10 1809（内部版本 `17763`）**（含 Enterprise LTSC 2019）及 **Windows 11**。

## 双进程与多原生库架构

Windows 端采用 **UI 与协议解耦的双进程设计**：界面层 `Chirp.exe` 通过继承的标准输入输出流与同目录下的 Go 协议引擎 `Chirp.Protocol.exe` 通信（凭据与媒体帧绝不经命令行传递）：

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11.0.1+ · WinUI 3 (WASDK 2.7.2)<br/>界面 · Hello · WASAPI · 托盘"] <-->|"继承标准流<br/>有界 JSON 控制 + 快速音频通道"| GO["Chirp.Protocol.exe<br/>Go 协议进程<br/>隧道 · RoomSecurityV1 · 房间 · 信令"]
    UI --> AUD["chirp_windows_audio.dll<br/>默认软件 Sonora AEC3 + AGC2"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>共享 Rust 1.101.0 核心（ABI 1–76）"]
    GO --> LK["私有 LiveKit Go v2.20.1 覆盖层<br/>Pion WebRTC v4.2.30 + DTLS v4.0.4 (PQ)"]
```

| 组件 | 核心职责与最新变化 |
| --- | --- |
| **`Chirp.exe`** | 单实例 WinUI 3 桌面壳：整合侧栏房间列表、底部浮层通知、换钥环旁黄色核验信封、选定即发附件、自助删除站点账号、Windows Hello 认证、任务栏悬停隐私遮罩、WASAPI 音频、托盘「返回房间」及「关于 Chirp」隐私与第三方许可 |
| **`Chirp.Protocol.exe`** | Go 协议引擎：首包锁定 `chirp-room-security-v1`、流式校验 `/status/targets`、处理 26B/42B/35B 加密核验报告与同名单 60 秒无感换轮、发送 `Chirp-Media-SDK: windows`、处理 `/account/delete` 专用挑战与 CBOR `null` 回执（[`engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go)） |
| **`chirp_mls_native.dll`** | 由 `Client/apple/MLS/native` 编译的共享 Rust `1.101.0` 后量子核心（含 Ops `70–76` 与 `chirp_voice_valid_source`） |
| **私有 LiveKit Go + Pion DTLS v4 覆盖层** | 由 [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) 在 `.build/winui-native` 构建私有 `windows.mod` / `windows.sum`，将 LiveKit Go SDK `v2.20.1` 与 Pion WebRTC `v4.2.30` 接入 **Pion DTLS `v4.0.4`**（由 `dtls.sum` 锁定校验），优先协商 **`DTLS 1.3 + X25519MLKEM768`**（偏好顺序 `X25519MLKEM768 → X25519 → P-256 → P-384`；ICE/STUN 仍间接引用 DTLS v3，属预期行为） |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | **默认启用软件处理预设**：内置 **Sonora AEC3** 回声消除 + **AGC2** 自适应增益（`0～50 dB`，1 dB 步进；设为 `0 dB` 关闭自动放大但保留 AEC3 与限幅）+ **RNNoise** 降噪，另可按需切回系统通信处理并调节手动输入增益 |

- **Windows 媒体标记与 DTLS 角色**：[`Client/windows/engine/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/signal.go) 在 `/room/signal` 请求中发送 `Chirp-Media-SDK: windows`，Go 网关将其映射为 `ClientInfo.GO`，从而让 LiveKit Server `1.14.1` 担任 DTLS 服务端、Windows 作为 DTLS 客户端发起 `DTLS 1.3 + X25519MLKEM768` 握手，同时兼容仅支持 `X25519` 的经典对端。**发布新版 Windows 客户端前须先升级 Go 网关与 LiveKit `1.14.1`。**

## 独立 `RoomSecurityV1` 身份存储、自助删号与隐私防护

- **与旧版完全隔离的存储空间**：本地私钥、站点信任与三份防回退历史通过当前 Windows 用户 [DPAPI](https://zh.wikipedia.org/wiki/%E6%95%B0%E6%8D%AE%E4%BF%9D%E6%8A%A4API)（及可选 Windows Hello）加密保存在 **`%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`**（密钥容器 `identities.room-security-v1`），普通偏好存于 **`HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`**。协议进程持有独占锁文件，阻止跨会话并发写库。
- **自助删除站点账号**：可在「我的账号」或「系统设置」底部发起删除；核对站点、昵称与账号编号并勾选不可恢复提醒，通过 Windows 身份验证后由协议进程核对当前会话与专用挑战提交，**仅在收到服务端精确的 CBOR `null` 回执后才清理该账号的本机身份**（若结果不确定则保留身份并关闭自动登录）。
- **三源并行 NTP 校时**：启动时与运行期间定期并发向 `time.windows.com`、`ntp.aliyun.com`、`time.cloudflare.com`（`UDP 123`）校时，偏差超 2 秒或无有效样本时阻止登录与配对。
- **克制的启动自动登录**：默认关闭；即便开启也仅附带 `only_if_idle` 尝试一次空闲续登，绝不挤掉其他在线设备，也不自动重进房间或开麦。
- **锁屏休眠防护与任务栏悬停遮罩**：检测到 Windows 锁屏、切换会话或系统休眠时立即遮盖界面并中断会话；当鼠标悬停在任务栏图标上时，缩略图预览会替换为隐私占位内容（「已隐藏窗口内容」）。

## 界面演进、交互与快捷键规范

- **整合侧栏房间列表与响应式布局**：窗口宽度达到 `760 DIP` 时，导航与全部房间列表合并在同一侧栏（按服务器顺序直接展示，移除冗余搜索/筛选框）；宽窗下系统设置分为两栏，成员与聊天并排（聊天区约占 `43.5%`）。
- **核验信封与底部浮层通知**：收到房内核验邀请时，换钥圆环旁会出现轻闪三次后常亮的黄色信封「接受邀请」（收起核验后原位显示倒计时）；全局通知改为悬浮在内容区底部（避开通话控件与消息输入框），开合时不造成页面跳动。
- **选定即发附件与统一海岸插画**：房内有其他正式成员时，在系统文件选择器点「发送」或双击文件即直接加密发送（选择期间名单变更自动拦截）；登录、获批确认、核验、好友、房间封面与设置页统一采用共享海鸥与海岸水彩插画，普通确认按钮采用薄荷绿底配深色字，危险操作保留红色警示且默认聚焦取消。
- **窗口与托盘**：首次打开在工作区居中，目标尺寸 `1184 × 780 DIP`；关闭窗口默认**保护性静音并收起到系统托盘**（可在设置改为直接退出），最小化不改变麦克风状态；通话或候场期间可直接从托盘菜单选择 **「返回房间」**（保持麦克风原状态）。
- **键盘快捷键收敛**：为避免与系统快捷键或输入法热键冲突，Windows 客户端移除了应用级全局 `Ctrl+...` 组合快捷键，保留基础上下文操作：

| 快捷键 | 作用域与行为 |
| --- | --- |
| `←` / `→` / `Home` / `End` | 在导航标签或列表焦点项之间移动 |
| `Enter` / `Shift+Enter` | 聊天输入框内主键盘和小键盘回车均可发送 / `Shift+Enter` 换行（组字期间优先交给输入法） |
| `Alt+Space` / `Alt+F4` | 标准 Windows 窗口系统菜单 / 关闭窗口（遵循托盘关闭设置） |

## 自包含安装程序（Inno Setup 7）与安全卸载

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) 生成自包含安装程序 `.build/releases/Chirp-Windows-<版本>-x64-Setup.exe`（经 [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py) 校验 PE 架构、MSVC x64 CRT、全部 DLL 导出、四份许可摘要以及 `Chirp.runtimeconfig.json` / `Chirp.deps.json` 一致的 `.NET 11.0.1+` 正式版运行时），默认安装到 `%LOCALAPPDATA%\Programs\Chirp`（无需管理员权限）。
- **开发包覆盖安装说明**：安装程序已移除旧开发包的遗留 SDK 文件清理清单，开发测试请使用干净安装目录。
- 仅在当前用户下注册 `chirp:` URI 协议及 `.chirpkey` / `.chirplog` 文件图标。
- 卸载时会等待应用退出、独占锁定并清理 Windows Hello 密钥与 `RoomSecurityV1` 本地身份库（显式跳过符号链接）；你另存到外部文件夹的 `.chirpkey`、恢复密码文本、导出附件与日志不受影响。

---

**参考源码**：[`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/Directory.Packages.props`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Directory.Packages.props) · [`Client/windows/engine/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/signal.go) · [`Client/windows/engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go) · [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) · [`Client/windows/scripts/Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py)
