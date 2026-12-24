---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6 Windows x64 客户端架构：.NET 11 WinUI 3（Chirp.exe）+ Go 协议子进程（Chirp.Protocol.exe）+ RoomSecurityV1 隔离存储 + 默认软件 AEC3/AGC2/RNNoise + 精简自包含安装器。
---

# Windows 客户端

Chirp for Windows V6（版本 `2026.12.21.2`）是面向 **`x64`** 架构的原生桌面客户端，构建目标 `net11.0-windows10.0.26100.0`，支持 **Windows 10 1809（内部版本 `17763`）**（含 Enterprise LTSC 2019）及 **Windows 11**。

## 双进程与多原生库架构

Windows 端采用 **UI 与协议解耦的双进程设计**：界面层 `Chirp.exe` 通过继承的标准输入输出流与同目录下的 Go 协议引擎 `Chirp.Protocol.exe` 通信（凭据与媒体帧绝不经命令行传递）：

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11 · WinUI 3<br/>界面 · Hello · WASAPI · 托盘"] <-->|"继承标准流<br/>有界 JSON 控制 + 快速音频通道"| GO["Chirp.Protocol.exe<br/>Go 协议进程<br/>隧道 · RoomSecurityV1 · 房间 · 信令"]
    UI --> AUD["chirp_windows_audio.dll<br/>默认软件 Sonora AEC3 + AGC2"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>共享 Rust 核心（ABI 1–76）"]
    GO --> LK["私有 LiveKit Go 覆盖层<br/>单 PeerConnection · UDP 7882"]
```

| 组件 | 核心职责与最新变化 |
| --- | --- |
| **`Chirp.exe`** | 单实例 WinUI 3 桌面壳：房间安全等级横幅、房内 PQ-SAS、Windows Hello 认证、扫码、任务栏悬停隐私遮罩、WASAPI 采集/播放、托盘以及「关于 Chirp」与第三方许可浏览 |
| **`Chirp.Protocol.exe`** | Go 协议引擎：强制首包锁定 `chirp-room-security-v1`、流式校验 `/status/targets`、处理 26B/42B/35B 加密核验报告与同名单 60 秒无感换轮 |
| **`chirp_mls_native.dll`** | 由 `Client/apple/MLS/native` 编译的共享 Rust 后量子核心（含 Ops `70–76` 与 `chirp_voice_valid_source`） |
| **私有 LiveKit Go 覆盖层** | 由 `Client/windows/scripts/Prepare-LiveKit.py` 构建于 `.build/winui-native`，将单 PeerConnection 绑定至 `/room/signal`，关闭外部验证与自主重连 |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | **默认启用软件处理预设**：内置 **Sonora AEC3** 回声消除 + **AGC2** 自适应增益（`0～50 dB`，1 dB 步进；设为 `0 dB` 关闭自动放大但保留 AEC3 与限幅）+ **RNNoise** 降噪，另可按需切回系统通信处理并调节手动输入增益 |

## 独立 `RoomSecurityV1` 身份存储与隐私防护

- **与旧版完全隔离的存储空间**：为避免与旧协议身份混淆，本版将本地私钥、站点信任与三份防回退历史通过当前 Windows 用户 **DPAPI**（及可选 Windows Hello）加密保存在 **`%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`**（密钥容器 `identities.room-security-v1`），普通偏好存于 **`HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`**。协议进程持有独占锁文件，阻止跨会话并发写库。
- **三源并行 NTP 校时**：并发向 `time.windows.com`、`ntp.aliyun.com`、`time.cloudflare.com`（`UDP 123`）校时，偏差超 2 秒或无有效样本时阻止登录与配对。
- **克制的启动自动登录**：默认关闭；即便开启也仅附带 `only_if_idle` 尝试一次空闲续登，绝不挤掉其他在线设备，也不自动重进房间或开麦。
- **锁屏休眠防护与任务栏悬停遮罩**：检测到 Windows 锁屏、切换会话或系统休眠时立即遮盖界面并中断会话；当鼠标悬停在任务栏图标上时，缩略图预览会替换为隐私占位内容（「已隐藏窗口内容」），防止旁人透过预览窗窥见房内聊天或核验短码。

## 界面精简、交互与快捷键规范

- **界面收敛**：配合 `chirp-room-security-v1`，Windows 端已**移除独立的好友搜索与成员目录页面**；好友核验全部收敛到房间内，同时在账户与设置中提供本地移除信任、管理未核验设备、只读黑名单、以及离线可读的「关于 Chirp」与第三方开源许可清单。
- **窗口与托盘**：首次打开在工作区居中，目标尺寸 `1184 × 780 DIP`；关闭窗口默认**保护性静音并收起到系统托盘**（可在设置改为直接退出），最小化不改变麦克风状态。
- **键盘快捷键收敛**：为避免与系统快捷键或输入法热键冲突，Windows 客户端**移除了所有应用级全局 `Ctrl+...` 组合快捷键**，目前仅保留最基础的上下文键盘操作：

| 快捷键 | 作用域与行为 |
| --- | --- |
| `←` / `→` / `Home` / `End` | 在导航标签或列表焦点项之间移动 |
| `Enter` / `Shift+Enter` | 聊天输入框内发送消息 / 插入换行（输入法组字期间优先交给输入法） |
| `Alt+Space` / `Alt+F4` | 标准 Windows 窗口系统菜单 / 关闭窗口（遵循托盘关闭设置） |

## 精简自包含安装程序（Inno Setup 7）与安全卸载

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) 生成精简后的自包含安装程序 `.build/releases/Chirp-Windows-<版本>-x64-Setup.exe`（经 [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py) 校验 PE 架构、MSVC x64 CRT 及全部 DLL 导出），默认安装到 `%LOCALAPPDATA%\Programs\Chirp`（无需管理员权限）。
- 升级覆盖安装时会校验清单 `retired-sdk.sha256`，安全清理旧版遗留且已退役的 Windows App SDK 运行时文件，保持安装目录干净紧凑。
- 仅在当前用户下注册 `chirp:` URI 协议及 `.chirpkey` / `.chirplog` 文件图标。
- 卸载时会等待应用退出、独占锁定并清理 Windows Hello 密钥与 `RoomSecurityV1` 本地身份库（显式跳过符号链接）；你另存到外部文件夹的 `.chirpkey`、恢复密码文本、导出附件与日志不受影响。

---

**参考源码**：[`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/engine/main_windows.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/main_windows.go) · [`Client/windows/audio/src/lib.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) · [`Client/windows/scripts/Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py)
