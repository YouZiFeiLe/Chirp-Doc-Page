---
description: Chirp V6 Windows x64 客户端架构：.NET 11 WinUI 3（Chirp.exe）+ Go 协议子进程（Chirp.Protocol.exe）+ 共享 Rust DLL + Sonora AEC3/AGC2 + DPAPI / Windows Hello + Inno Setup 7。
---

# Windows 客户端

Chirp for Windows V6 是面向 **`x64`** 架构的原生桌面客户端，构建目标 `net11.0-windows10.0.26100.0`，安装与运行下限为 **Windows 10 1809（内部版本 `17763`）**（涵盖 Enterprise LTSC 2019 与 Windows 11；旧版 2015/2016 LTSC 不在支持范围内）。

::: info 当前测试范围说明
独立安装包与 EXE 已在 Windows 11 完成编译及核心自动化检查（静态检查、`CoreChecks`、原生 DLL 与跨进程管道用例、`DesktopBehavior`）；Windows 10 LTSC 2019 真机、与 Apple 跨端联调及实体音频硬件回归仍需在目标硬件上持续实测（测试套件见 [`Client/windows/tests`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows/tests)）。
:::

## 双进程与多原生库架构

Windows 端采用 **UI 与协议解耦的双进程设计**：界面层 `Chirp.exe` 通过继承的标准输入输出流与同目录下的 Go 协议引擎 `Chirp.Protocol.exe` 通信（凭据与媒体帧绝不经命令行传递）：

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11 · WinUI 3<br/>界面 · Hello · WASAPI · 托盘"] <-->|"继承标准流<br/>有界 JSON 控制 + 快速音频通道"| GO["Chirp.Protocol.exe<br/>Go 协议进程<br/>隧道 · 身份库 · 房间 · 文件 · 信令"]
    UI --> AUD["chirp_windows_audio.dll<br/>Sonora AEC3 + AGC2 (0–50 dB)"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>共享 Rust 后量子核心"]
    GO --> LK["私有 LiveKit Go 覆盖层<br/>单 PeerConnection · UDP 7882"]
```

| 组件 | 核心职责 |
| --- | --- |
| **`Chirp.exe`** | 单实例 WinUI 3 桌面壳：界面交互、Windows Hello 认证、摄像头扫码、系统文件选择器、WASAPI 采集/播放、托盘与全局快捷键 |
| **`Chirp.Protocol.exe`** | Go 协议引擎：持有站点、登录、房间、候场与文件状态；生命周期命令可即时取消耗时操作，实时编码音频走独立快速通道 |
| **`chirp_mls_native.dll`** | 由 `Client/apple/MLS/native` 编译的共享 Rust 核心，负责内层后量子 TLS、COSE 证书链、`.chirpkey`、PQ-SAS、OpenMLS `0x0022`、群聊 MAC 与每帧语音棘轮 |
| **私有 LiveKit Go 覆盖层** | 由 `Client/windows/scripts/Prepare-LiveKit.py` 构造于 `.build/winui-native` 的私有模块副本，将单 PeerConnection 绑定到已准入的 `/room/signal`，关闭外部验证、区域发现与自主重连 |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | 软件音频处理管线：**Sonora AEC3** 消除扬声器回声 + **AGC2** 自适应人声增益（`0～50 dB`，步进 `1 dB`，默认上限 `50 dB`；设为 `0 dB` 时关闭自动放大但保留 AEC3、限幅与降噪）+ **RNNoise** 降噪，随后叠加可调手动输入增益倍率（默认 `100%`） |

## 身份存储、校时、启动登录与本地防护

- **DPAPI + 可选 Windows Hello（`vault.go`）**：所有本地私钥、站点信任与历史版本通过当前 Windows 用户的 **DPAPI** 加密保存至 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\V6`，普通偏好存于 `HKCU\Software\cn.youzifeile.Chirp\Windows\V6`。协议进程独占打开身份锁文件，跨 Windows 会话亦禁止并发写入同一身份库。
- **三源并行 NTP 校时（`network_time.go`）**：启动时并发向 `time.windows.com`、`ntp.aliyun.com`、`time.cloudflare.com`（`UDP 123`）校时（每轮最多 4 秒，成功后每 10 分钟刷新、失败每分钟重试，样本 15 分钟有效；两次手动检查间隔 ≥ 16 秒）。若本机时间偏差超过 **2 秒** 或无有效样本，阻止登录与设备授权。
- **克制的启动自动登录（`startup.go`）**：默认关闭；即便开启，也仅在有有效校时样本、应用处于前台解锁且未处理外部链接/手动输入时，附带 **`only_if_idle`** 尝试一次空闲续登（若该账号已在其他设备活动则自动停止，**绝不自动重入房间或开麦**）。手动退出登录会自动关闭启动登录。
- **锁屏与休眠防护（`LocalProtection.cs`）**：检测到 Windows 锁屏、切换会话或系统休眠时，立即遮盖界面并中断当前登录与通话；恢复后不会自动开麦或自动重进原房间。

## Fluent 界面、高对比度与键盘快捷键

- **视觉与离线插画**：连接页直接复用 Apple 端明暗两套海鸥全景原画；房间封面按房间 ID 确定性分配灯塔、帆船、月夜或海鸥四套离线插画（改名或重排不跳图）；完整支持浅色、深色与 Windows **系统高对比度主题**，关闭系统动效时直接呈现无动画状态。
- **窗口与托盘**：首次打开在工作区居中，目标尺寸 `1184 × 780 DIP`；内容区 `≥ 720 DIP` 时房间目录与详情并排，`≥ 760 DIP` 时通话成员与聊天并排；点击关闭默认**静音并收起至系统托盘**（可在设置更改为直接退出），最小化不改变麦克风状态。

| 快捷键 | 操作 |
| --- | --- |
| `Ctrl+1` / `2` / `3` / `4` | 切换「房间 / 当前通话 / 好友 / 我的账号」 |
| `Ctrl+,` | 打开设置（登录前显示登录选项） |
| `Ctrl+F` | 聚焦好友/管理搜索，其他页面返回房间搜索 |
| `Ctrl+Alt+I` / `Ctrl+Enter` | 查看所选房间详情 / 申请静音加入或切房 |
| `Ctrl+Shift+M` / `Ctrl+Shift+D` | 切换麦克风 / 切换收听 |
| `Ctrl+Shift+B` / `Ctrl+Shift+C` | 展开收起聊天 / 聚焦聊天输入框 |
| `Ctrl+Shift+L` | 离房或取消候场（正式成员二次确认） |
| `Enter` / `Shift+Enter` | 发送聊天 / 换行（尊重 IME 组字） |

## 独立安装程序（Inno Setup 7）与安全卸载

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) 生成自包含部署包 `.build/releases/Chirp-Windows-<版本>-x64-Setup.exe`（经 `Check-Payload.py` 校验 PE 架构、MSVC x64 CRT 及全部 DLL 导出符号），默认安装至 `%LOCALAPPDATA%\Programs\Chirp`（无需管理员权限）。
- 仅在当前用户下注册 `chirp:` URI 协议及 `.chirpkey` / `.chirplog` 文件图标（不劫持默认打开方式）。
- 卸载时等待应用退出，独立核对并独占身份锁以安全清理 Windows Hello 密钥与 `%LOCALAPPDATA%` 身份目录，且**显式跳过符号链接目标**；用户另存到外部文件夹的恢复文件、附件与日志会安全保留。

---

**参考源码**：[`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/engine/main_windows.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/main_windows.go) · [`Client/windows/audio/src/lib.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) · [`Client/windows/installer/Chirp.iss`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
