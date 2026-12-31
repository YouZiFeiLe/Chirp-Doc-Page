---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "厘清 Windows 端关窗、托盘、关麦与退出的区别，保护本机身份、安全更新与卸载，并拆解两个协作进程如何分工处理语音。"
---

<script setup>
import DeviceAudioPath from '../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Windows 客户端

**点下右上角的 ×，房里的朋友可能依然听得见你。** 默认设置下，Chirp 只是收进系统托盘，正在进行的通话和麦克风状态都会原封不动地保留下来。想暂时安静一会儿，请点通话底栏的「关麦」；想彻底结束通话，先另存需要的附件，再离开房间。

[安装与核对文件](/guide/clients#windows) · [首次登录](/guide/first-call) · [保护这台电脑上的账号](#hello) · [构建 Windows 版](/development/clients#windows)

## 从系统托盘回到通话 {#tray}

在任务栏右下角时钟附近找到 Chirp 图标（找不到时点一下展开隐藏图标），右键即可打开托盘菜单：

| 想做什么 | 选哪一项 |
| --- | --- |
| 已经在候场等待入房 | 查看入房进度 |
| 已经在通话中 | 返回通话（菜单旁还会直接标出当前麦克风状态） |
| 单纯把主窗口拉回前台 | 打开 Chirp |
| 彻底退出，准备安装更新 | 退出 Chirp |

如果在 Chirp 还在核验入房条件时关掉窗口，本次入房申请可能会被取消；托盘菜单里没看到进度项时，选「打开 Chirp」回房间列表看一眼就行。候场期间不会收音，而窗口在前台主动进房、接通后默认会尝试开麦。[只想听不想出声，怎样避免误传声音？](/guide/audio-and-profile) 如果通话是在托盘里接通的，回到窗口后记得先看一眼麦克风图标，需要发言再手动开麦。

更习惯「关窗即退出」的话，可以到「系统设置」里关闭「关闭窗口时收起到托盘」。最小化窗口同样会保留当前的开麦状态。不过要留意：**锁屏、断开远程桌面会话或电脑进入休眠，都会直接中断登录和通话**，回来后需要确认登录状态并重新进房。

虽然任务栏缩略图会自动隐藏窗口内容，但在向别人共享屏幕或投屏之前，依然要手动收起聊天记录、账号信息和配对码。

## 在这台电脑上登录 {#hello}

如果启动后只看到「继续登录」，点「切换服务器或账号」即可返回；已经进入账号选择页的话，点站点地址旁的「切换」就能回到服务器连接页，找到「设置」和「从图片导入」。

- **收到的是二维码图片**　点「从图片导入」，确保每张图片里只有一个二维码——深色背景上的浅色反色码也能正常识别。导入后仔细核对完整连接码，确认站点无误再继续。[如何比对站点根指纹](/guide/first-call#connect)
- **用手机给这台电脑授权**　先在电脑上连接同一个站点，在账号选择页点「配对这台电脑」（如果页面只列出已有账号，先展开「添加其他账号」）。接着在自己的手机上打开「我的 → 授权新设备」，扫描电脑屏幕上的二维码。[核对两边的三组数字](/guide/devices#pair)
- **手机上正好在通话**　启动时的自动登录会自动避开已经在线的账号，但手动点「继续登录」会把会话切回电脑，同时结束手机上的通话。新注册的身份默认勾选「下次自动登录」。
- **多人共用一台电脑**　务必各自使用独立的 Windows 用户账户。哪怕取消了「下次自动登录」，能登录同一个 Windows 用户的人依然可能直接点「继续登录」进入你的账号。临时借用别人的电脑时，切勿在上面保存身份。
- **想加一道本机验证**　到设置里开启「Windows Hello 登录保护」，它会一并保护这位 Windows 用户下保存的所有 Chirp 账号。重置系统的 Windows Hello 之前，先确认手里还有备用设备或[可用的恢复途径](/guide/devices#recover)。至于删除站点账号，无论是否开启了登录保护，都会强制触发系统身份验证。

## 在聊天框粘贴图片可能立即发送 {#paste}

往聊天框里粘贴之前，先确认一眼房间里有哪些成员，尤其是刚从别的窗口切回来的时候。

| 按键 | 在聊天框里的效果 |
| --- | --- |
| Enter | 发送文字（输入法正在组字时优先完成选字） |
| Shift + Enter | 换行 |
| Ctrl + V 或 Shift + Insert | 剪贴板有文字时粘贴文字；没有文字时，单张受支持的图片可能会直接发出 |

直接粘贴发送的图片必须支持预览，且不超过 20 MiB、6000 万像素。更大的图片请点回形针选「选择文件」按原件发送，单个文件上限为 100 MiB。

**收到文件想留在电脑上？** 如果卡片上写着「立即下载」或「继续下载」，先点它把文件拉完，等下载完成后再点「另存 → 选择文件夹」。[了解文件传输进度与回执](/guide/chat#transfer)

## 从哪儿调声音？ {#audio}

进房之前，打开「系统设置 → 声音与麦克风 → 设备与试音」；进房通话后，这个标签页会改名为「设备与音量」。「麦克风音量」就在这里调节，想改「Chirp 播放音量」则切到「播放与提示音」。特别提醒：**把麦克风音量拉到零并不会停止采集，想彻底停麦必须点「关麦」。**

通话途中切换音频设备会自动关麦，确认好设备后再点「开麦」继续说话。重启 Chirp 后会重新选用系统默认设备，但你调好的麦克风和播放音量会保留下来。

「声音处理」默认选用「回声消除与自动音量（推荐）」，只有这个模式会开放「轻声最多放大多少」滑块。如果觉得轻轻咳一声都被放得过响，把这项数值往下调就好（范围 0 到 50 dB）；拉到 0 会关闭自动增益放大，同时保留回声消除和降噪。如果只是某一位朋友太响，右键点他的成员卡片调[我听到的对方音量](/guide/audio-and-profile#one)即可。

## 更新应用，别先卸载 {#update}

Chirp 启动时会自动检查更新。要手动查一次，到[登录前的「设置」](#hello)或登录后的「系统设置」里找到「关于 Chirp」，点版本号旁的「检查更新」。看到新版本后点「前往下载页」，[先核对安装程序](/guide/clients#windows)，从系统托盘彻底退出旧版，再直接覆盖安装。

**卸载程序会一并清空本机身份、Chirp 的 Windows Hello 密钥、应用设置与缓存。** 还有未激活的注册申请时，请先回到这台电脑完成激活；已激活的账号则建议先配好备用设备并试登一次。你另存到外部目录的文件和日志需要自行整理。卸载本身不会[删除站点账号](/guide/devices#delete-account)。

## 任务管理器里为什么有两个进程？ {#processes}

打开任务管理器看到两个 Chirp 进程，不是程序多开，而是刻意设计的双进程隔离架构：`Chirp.exe` 坐镇前台，掌管 WinUI 界面、声卡设备与本地音频采集处理；启动时它会拉起同目录下的 `Chirp.Protocol.exe`，把网络信令、房间状态机、端到端加密与媒体传输全部卸载给这位后台搭档。两个进程缺一不可——如果你手动杀掉 `Chirp.Protocol.exe`，桌面窗口虽然还在，但整个通话链路和站点连接会瞬间中断。

<DeviceAudioPath platform="windows" />

这种拆分让桌面渲染与实时媒体各司其职：界面排版抖动不会卡住音频流，底层协议栈升级也不必和 UI 线程纠缠在同一份内存空间里。

::: details 给开发者的源码路线
[WinUI 3 工程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj)面向 x64，随包自带 .NET 11 运行时与 Windows App SDK。[窗口布局](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopState.cs)以 1184 × 780 DIP 为默认尺寸、1120 × 700 为最小尺寸，并会自动适配较小的屏幕工作区。

- [音频设备与编码管线](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/AudioService.cs)运行在桌面主进程中，默认方案先经由 [Sonora](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) 完成回声消除、自动增益与限幅，再接入 RNNoise 降噪。
- [跨进程通信桥](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ProtocolClient.cs)通过子进程的标准输入输出管道按行传递 UTF-8 JSON，音频管线独立调度、无需等待界面重绘。[Go 协议引擎](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice.go)调用[共享 Rust 动态库](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go)为每一帧语音加密护航；[构建脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py)为 Windows 单独准备了 LiveKit Go 2.20.1、Pion WebRTC 4.2.30 和 DTLS 4.0.4。
- [本机数据目录](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopStorage.cs)落在 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`，[身份库](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/vault.go)依托当前 Windows 用户的[数据保护接口（DPAPI）](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/protect_windows.go)加密。换电脑时请走设备配对或恢复流程，直接拷贝这个目录无法迁移身份。
:::

[窗口和托盘](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/MainWindow.xaml.cs) · [Windows Hello](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/LocalProtection.cs) · [安装与卸载脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
