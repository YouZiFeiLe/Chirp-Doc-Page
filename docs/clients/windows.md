---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "关闭窗口、关麦和退出有何不同，怎样保住本机身份、更新或卸载，以及 Windows 两个进程如何处理语音。"
---

<script setup>
import DeviceAudioPath from '../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Windows 客户端

**点右上角的 ×，朋友可能还听得见你。** 默认情况下，Chirp 会收进系统托盘，正在进行的通话和麦克风状态都保留。要安静一会儿，点通话底栏的「关麦」。想结束通话，先另存需要的附件，再离开房间。

[安装与核对文件](/guide/clients#windows) · [首次登录](/guide/first-call) · [保护这台电脑上的账号](#hello) · [构建 Windows 版](/development/clients#windows)

## 从系统托盘回到通话 {#tray}

在任务栏时钟附近找 Chirp 图标。找不到时，展开隐藏的图标。右键打开菜单。

| 想做什么 | 选哪一项 |
| --- | --- |
| 已经在候场 | 查看入房进度 |
| 已经在通话中 | 返回通话。菜单里还会显示麦克风状态 |
| 只想打开窗口 | 打开 Chirp |
| 完全退出，准备更新 | 退出 Chirp |

如果关窗时 Chirp 还在检查入房条件，这次申请可能会取消。菜单里没有进度时，选「打开 Chirp」，回房间列表确认。候场时不会收音。窗口在前台时，主动进房接通后默认会尝试开麦。[只想听，怎样避免传出声音？](/guide/audio-and-profile) 如果在托盘里接通了，回到窗口后先看麦克风状态，需要说话再开麦。

如果希望关窗就退出，在「系统设置」中关掉「关闭窗口时收起到托盘」。最小化窗口也会保留开麦状态。**锁屏、断开远程桌面会话或电脑休眠会中断登录和通话**，回来后检查登录状态，重新进房。

任务栏缩略图会隐藏窗口内容。要向别人演示屏幕，仍要先收好聊天、账号资料和配对码。

## 在这台电脑上登录 {#hello}

如果只看到「继续登录」，点「切换服务器或账号」。如果已到了账号选择页，点站点地址旁的「切换」。回到服务器连接页，就能找到「设置」和「从图片导入」。

- **收到二维码图片**　选「从图片导入」，一张图留一个码。深色背景上的浅色码也能识别。核对完整连接码，确认站点后再继续。[站点根指纹怎么比对](/guide/first-call#connect)
- **用手机给电脑授权**　先在电脑上连接同一站点，在账号选择页点「配对这台电脑」。如果只看见已保存的账号，展开「添加其他账号」。只在自己的手机上打开「我的 → 授权新设备」，扫描电脑显示的码。[对照两边的数字](/guide/devices#pair)
- **手机上还在通话**　启动时的自动登录会避开已经在线的账号。手动点「继续登录」可能把账号切回电脑，结束手机上的通话。新身份默认勾选「下次自动登录」。
- **几个人共用电脑**　请各用自己的 Windows 用户。取消「下次自动登录」后，能使用同一个 Windows 用户的人仍可能点「继续登录」进入账号。临时借用别人的电脑，别在上面保存身份。
- **想多一道本机验证**　在设置中启用「Windows Hello 登录保护」。它保护这位 Windows 用户保存的所有 Chirp 账号。重置 Windows Hello 前，先确认还有备用设备或[可用的恢复途径](/guide/devices#recover)。删除站点账号时，无论是否启用了登录保护，都要通过系统验证。

## 在聊天框粘贴图片可能立即发送 {#paste}

先看清房间里有谁，尤其是刚从别的窗口切回来时。

| 按键 | 在聊天框里的效果 |
| --- | --- |
| Enter | 发送文字。输入法正在组字时先完成选字 |
| Shift + Enter | 换行 |
| Ctrl + V 或 Shift + Insert | 有文字就粘贴文字。没有文字时，单张支持的图片可能直接发送 |

粘贴图片需要能预览，且不超过 20 MiB、6000 万像素。更大的图片请用回形针点「选择文件」，按原件发送，单个文件最多 100 MiB。

**收到文件想留一份？** 若显示「立即下载」或「继续下载」，先点它。等文件下载完成，再点「另存 → 选择文件夹」。[查看传输进度和回执](/guide/chat#transfer)

## 从哪儿调声音？ {#audio}

进房前打开「系统设置 → 声音与麦克风 → 设备与试音」。通话中这个标签改叫「设备与音量」。在这里调「麦克风音量」，要调「Chirp 播放音量」请切到「播放与提示音」。**把麦克风音量拉到零，设备仍在采集声音。要停止收音，请点「关麦」。**

切换设备会关麦，想说话时再点「开麦」。重启 Chirp 后会使用系统默认设备，麦克风和播放音量会保留。

「声音处理」默认选「回声消除与自动音量（推荐）」。只有这种模式会显示「轻声最多放大多少」。如果一小声咳嗽都被放得很响，试着调低这个值。范围是 0 到 50 dB。调到 0 会关掉自动放大，回声消除和降噪仍在工作。只觉得某位朋友太响，右键点他的成员卡片，调[我听到的对方音量](/guide/audio-and-profile#one)就好。

## 更新应用，别先卸载 {#update}

启动时会自动检查。手动检查在[登录前的「设置」](#hello)或登录后的「系统设置」里，找到「关于 Chirp」，点版本号旁的「检查更新」。有新版时，点「前往下载页」，[先核对安装程序](/guide/clients#windows)，再从托盘退出，用新版覆盖安装。

**卸载会清理本机身份、Chirp 的 Windows Hello 密钥、设置和缓存。** 尚未激活的注册要先回本机完成。已激活的账号最好先配对备用设备，确认能登录。另存到外部目录的文件和日志要自己处理。卸载不会[删除站点账号](/guide/devices#delete-account)。

## 任务管理器里为什么有两个进程？ {#processes}

`Chirp.exe` 管窗口、声音设备和麦克风。它启动同目录下的 `Chirp.Protocol.exe`，由后者处理站点连接、房间和媒体传输。看到它们一起运行是正常的。只结束第二个进程，界面就失去了通话所需的连接。

<DeviceAudioPath platform="windows" />

::: details 给开发者的源码路线
[WinUI 3 工程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj)面向 x64，自带 .NET 11 和 Windows App SDK。[窗口布局](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopState.cs)以 1184 × 780 DIP 为目标，最小尺寸 1120 × 700，都会按屏幕工作区收小。

- [音频设备和编码](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/AudioService.cs)在桌面进程。默认方案用 [Sonora](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) 做回声消除、增益和限幅，再接 RNNoise。
- [进程通信](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ProtocolClient.cs)借用子进程的标准输入输出，按行传 UTF-8 JSON。音频不等待界面绘制。[Go 引擎](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice.go)调用[共享 Rust 动态库](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go)保护语音帧。[构建脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py)为 Windows 单独准备 LiveKit Go 2.20.1、Pion WebRTC 4.2.30 和 DTLS 4.0.4。
- [本机目录](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopStorage.cs)位于 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`。[身份库](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/vault.go)使用 Windows 用户的[数据保护接口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/protect_windows.go)。请用配对或恢复换机，别直接复制目录。
:::

[窗口和托盘](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/MainWindow.xaml.cs) · [Windows Hello](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/LocalProtection.cs) · [安装与卸载脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
