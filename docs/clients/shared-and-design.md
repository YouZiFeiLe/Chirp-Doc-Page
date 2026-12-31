---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "对比四个平台的海盐配色与日夜原画，深入拆解各端如何接入同一份 Rust 共享核心，并厘清共享逻辑与原生平台行为的分界。"
---

<script setup>
import SaltPalette from '../.vitepress/theme/components/SaltPalette.vue'
</script>

# 共享核心与界面设计

一台 Mac、一部 Android 手机和一台 Windows 电脑进入同一间房，三台设备一共组成几对关系？无论从哪一端看，算出来的都是[三对设备](/guide/rooms-and-friends#pairs)。但如果两位电脑用户同时点下关闭按钮，两端的表现立刻分道扬镳：Mac 会自动静音，Windows 默认把应用收进托盘，而**先前开着的麦克风依然处于收音状态**。

这种「内核一致、外壳顺应系统」的分工贯穿整个客户端架构。共享核心负责把身份、成员名单和核验报告算明白，确保各端对着同一份房间名单得出完全一致的已核验对数；而窗口生命周期、音频路由、耳机插拔与麦克风权限，则交回给每个操作系统最熟悉的原生层去调度。[查看锁屏和关窗的具体差别](/guide/audio-and-profile#background)

## 同一只海鸥，四套底色 {#salt}

「海盐」视觉语言里的海鸥与浪花，源自[同一对日夜原画](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset)。你可以在下面切换不同平台对比：画面里的浪花始终如一，但画布底色、卡片层级与海蓝强调色都按各平台的视觉习惯做了微调。如果想看这套配色落在真实通话与聊天里的观感，可以移步[客户端图集](/guide/gallery)。

<SaltPalette />

上面的色样按各平台的基础色值测算了卡片上正文的对比度。在真实设备上，Android 开启壁纸动态取色或调整系统对比度后会动态偏移色板，Windows 在高对比度模式下则会直接切换为系统配色。

- **Mac 和 iPhone**　在[同一个主题文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift)里分开维护两套色板。为了在大窗里自然拉开层次，Mac 还给成员列表、聊天区和房间详情各自留出了独立的底色。
- **Android**　由[基础资源文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/colors.xml)提供画布与强调色，再交给 [Compose 主题](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpTheme.kt)解析卡片与文字层级，上方的卡片色值对应 `surfaceContainerLow`。
- **Windows**　在 [WinUI 资源字典](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/App.xaml)中将画布、卡片、正文和海蓝分别定义为 `ChirpPaperBrush`、`ChirpSurfaceBrush`、`ChirpInkBrush` 和 `ChirpSeaBrush`，供各套控件统一复用。

### 如果分不清颜色怎么办？ {#status}

状态传达不能只靠色块。在 Apple 客户端里，「正在确认核验状态」旁边配有清晰的时钟图标；如果房间名单刚刚发生变动、核验回执尚未集齐，带感叹号的盾牌旁会直接标出「名单已变，正在确认」。无论看到哪一种提示，**都请先暂停私密话题**，等状态尘埃落定后再扫一眼成员列表——毕竟在大家商量惊喜派对的节骨眼上，刚推门进房的说不定正是寿星本人。[了解如何读懂房间提示](/guide/rooms-and-friends#status)

在自动化校验方面，运行 [Apple 主题测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift)时会逐项核对这两种状态的中文标题键与图标映射，同时检查指定文字与背景组合的对比度（通常要求不低于 4.5∶1）。当然，色板测试只覆盖了固定组合，发版前仍然需要在真机上逐屏实测。

## 一段语音怎样走到同一份代码？ {#core}

可以把 Chirp 客户端想象成一座「多国语言的大使馆，配一台统一的加密核心」。当你点下开麦键，各端先在自己的原生领地里搞定系统权限、声卡路由与 PCM 采集；等音频帧真正踏入端到端加密与成员鉴权边界时，四端都会把数据递进[同一份 Rust 共享核心](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)。尽管源码目录位于 `Client/apple` 下，Android 与 Windows 在构建时同样直接依赖并链接它。

| 从哪里读起 | 如何桥接到共享核心 |
| --- | --- |
| [Apple](/clients/apple#capture) | Swift 通过 [ChirpMLS](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Package.swift) 直接封装并调用 `ChirpMLSNative.xcframework` |
| [Android](/clients/android#pipeline) | [CMake](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) 将 Rust 静态库、JNI 桥接层与 C++ 语音接收代码整体链接进 `libchirp_mls.so` |
| [Windows](/clients/windows#processes) | WinUI 专注桌面界面，由独立的 [Go 协议进程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go)动态加载 `chirp_mls_native.dll` |

为了避免高频音频流与低频控制指令互相拖累，[原生 C 接口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)明确拆出了一条「控制面」和一条「数据面」：`chirp_mls_call` 负责处理身份初始化、建组与状态推进等控制命令，而每 20 毫秒就汹涌而来的语音帧则走专用的 `chirp_voice_*` 热路径。当前语音帧 ABI 版本号为 `2`——这个数字只标识接口契约本身，跨版本升级时务必使用[同一份源码提交构建各端](/development/clients)。

把加密协议、身份校验、房间成员状态与[定时换钥](/reference/e2ee-v6#rotation)收敛到同一份 Rust 实现，从根源上消除了「四端各写一套状态机导致边界行为漂移」的风险。不过，核心代码管不到现实世界里的硬件意外：蓝牙耳机突然断连、系统来电半路抢占录音通道，或者后台进程被操作系统挂起，仍然要靠各平台客户端第一时间察觉并安全收尾。正因如此，每次发版验收都离不开两套功课——既要跑通[跨端自动化互通测试](/development/testing)，也要拿起真机实实在在试一次来电打断与耳机热插拔。
