---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:04+08:00'
description: "对比四个平台的海盐配色与日夜原画，看看客户端如何统计核验进度、控制麦克风和调用共享核心。"
---

<script setup>
import SaltPalette from '../.vitepress/theme/components/SaltPalette.vue'
</script>

# 共享核心与界面设计

一台 Mac、一部 Android 手机和一台 Windows 电脑进了同一间房。三台设备一共能组成几对？每个客户端看到的都是[三对设备](/guide/rooms-and-friends#pairs)。但如果两位电脑用户都点了关窗，Mac 会关麦，Windows 默认收进托盘，**原来开着的麦克风仍然开着**。

共享核心提供核验报告。各端对着同一份房间名单，分别算出有多少对设备已互相核验。窗口、耳机和麦克风的变化则由各平台自己处理。[查看锁屏和关窗的差别](/guide/audio-and-profile#background)

## 同一只海鸥，四套底色 {#salt}

「海盐」里的海鸥和浪花来自[同一对日夜原画](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset)。试着切换下面的平台。浪花不动，正文、卡片和蓝色却略有不同。想看这些颜色落在真正的通话和聊天里是什么样，可以打开[客户端图集](/guide/gallery)。

<SaltPalette />

图中用各平台的基础色值计算卡片上正文的对比度。Android 开启壁纸动态取色或调整系统对比度后，颜色可能变化。Windows 的高对比度模式会使用系统颜色。

- **Mac 和 iPhone**　[同一个主题文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift)分开定义两组颜色。Mac 还给成员列表、聊天区和房间详情各留了一种底色，方便在同一扇窗口里分清区域。
- **Android**　[基础资源](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/colors.xml)提供画布和强调色，[Compose 主题](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpTheme.kt)再决定卡片和文字的颜色。图中的卡片对应 `surfaceContainerLow`。
- **Windows**　[WinUI 资源字典](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/App.xaml)把画布、卡片、正文和海蓝分别命名为 `ChirpPaperBrush`、`ChirpSurfaceBrush`、`ChirpInkBrush` 和 `ChirpSeaBrush`，方便不同控件复用。

### 如果我分不清颜色呢？ {#status}

在 Apple 客户端里，「正在确认核验状态」旁边是时钟。如果名单刚有变化，核验结果还没到齐，带感叹号的盾牌旁会写着「名单已变，正在确认」。**看到这两种提示，先别聊私事。** 等状态明确，再看一遍名单。你们正商量惊喜派对，刚进房的也许就是那位寿星。[怎样读房间提示](/guide/rooms-and-friends#status)

运行 [Apple 主题测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift)时，测试会对照这两种提示的中文标题键和图标，也会检查指定文字与背景的对比度，通常要求至少 4.5∶1。上面的色样只算了其中一种组合，无法代替在真机上逐屏检查。

## 一段语音怎样走到同一份代码？ {#core}

你点开麦时，客户端先处理系统权限、音频设备和声音采集。轮到保护语音帧时，各端都会调用[同一份 Rust 核心](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)。它放在 `Client/apple` 下，Android 和 Windows 构建时也会用到它。

| 从哪里读起 | 怎样接到共享核心 |
| --- | --- |
| [Apple](/clients/apple#capture) | Swift 通过 [ChirpMLS](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Package.swift) 使用 `ChirpMLSNative.xcframework` |
| [Android](/clients/android#pipeline) | [CMake](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) 把 Rust 静态库、JNI 接口和 C++ 语音接收代码链接进 `libchirp_mls.so` |
| [Windows](/clients/windows#processes) | WinUI 负责界面。独立的 [Go 协议进程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go)加载 `chirp_mls_native.dll` |

[原生接口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)分两条路。`chirp_mls_call` 处理身份、建组等命令。频繁进出的语音帧走 `chirp_voice_*` 接口，当前帧接口版本是 `2`。这个数字只标记接口约定，升级时请用[同一份源码构建各端](/development/clients)。

共用核心让各端能按相同的规则处理身份、房间成员和[定时换钥](/reference/e2ee-v6#rotation)。至于蓝牙耳机突然断开、来电抢占录音，或后台进程被系统挂起，仍得靠客户端及时停下或恢复相应的工作。因此，检查版本时既要做[跨端互通测试](/development/testing)，也要拿真机试一次来电和换耳机。
