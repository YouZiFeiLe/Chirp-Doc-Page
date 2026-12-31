---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:22:45+08:00'
description: "选择适合你设备的 Chirp 安装包。先看系统要求，再了解 iPhone 签名、Android 版本冲突、Windows 卸载和各端更新。"
---

# 下载与安装

[打开 Chirp 下载页](https://getchirp.youzifeile.com/#all)　·　[看界面](/guide/gallery)　·　[已安装，去连接](/guide/first-call)

朋友发来的 `chirp://connect` 邀请要用客户端打开。浏览器里没有通话入口，也不用在网页上输入连接码或恢复密码。

## 我的设备能用吗？ {#platforms}

| 设备 | 系统要求 | 选择哪个文件 |
| --- | --- | --- |
| [Mac](#mac) | macOS 27 或更高，Apple 芯片 | DMG |
| [iPhone、iPad](#ios) | iOS 或 iPadOS 27 或更高 | 先确认安装渠道。IPA 需要签名 |
| [Android](#android) | Android 15 或更高，64 位 ARM | APK |
| [Windows](#windows) | Windows 10 1809（17763）或更高，含 Windows 11，x64 | EXE |

本页对应 `2027.1.1.B1-beta`，客户端里显示 `2027.1.1`，构建号 `1`。下载页把两者合写成 `2027.1.1.1`。每个平台可下载的版本以[下载页](https://getchirp.youzifeile.com/)为准。[GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases) 有时只提供源码。

## 卸载前，先保住账号 {#before-uninstall}

::: warning 已经用过 Chirp？先确认还能登录
- **尚未完成首次激活**　请在提交注册申请的原设备上完成首次激活。在此之前，即使有备份也不能用它恢复账号。
- **已经激活**　优先[配对一台备用设备](/guide/devices#pair)。如果只有恢复文件，先确认配套密码也在，且有管理员能[批准恢复](/guide/devices#recover)。
- **你是唯一的管理员**　请先在另一台设备上登录，确认能打开「空间管理」（iPhone 和 iPad 上叫「管理」）。否则重装后可能没人能批你的申请。
:::

## Mac {#mac}

打开 DMG，把 Chirp 拖到「应用程序」，从那里启动。首次连接时，把朋友发的整行邀请粘贴进来。[核对站点再连接](/guide/first-call#connect)

<ClientShot screen="mac-login" alt="Mac 连接服务器窗口，右侧有粘贴、扫码和从图片导入入口" caption="手里只有一张二维码图片？选「从图片导入」就行。" />

## iPhone 与 iPad {#ios}

如果有适用于你的商店或测试邀请，直接按邀请安装。**从下载页拿到 IPA 后，点开文件不能直接安装。** 本次核对的 `2027.1.1.1` IPA 未签名。请先向分发者确认安装渠道。

使用 [Apple Ad Hoc 分发](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/)时，分发者要预先登记设备并为应用签名。自己用 Xcode 安装时，主应用和缩略图扩展要用同一开发团队签名。[查看构建步骤](/development/clients#apple)

## Android {#android}

下载 `arm64-v8a` 版 APK。先确认来源和版本，也可以按下面的方法核对签名。确认无误后再打开文件，按系统提示安装。注册前给手机设好锁屏 PIN 码、图案或密码，提交申请时会用到。

**系统提示版本过低或签名冲突？** 安卓系统用内部的 [`versionCode`](https://developer.android.com/studio/publish/versioning) 判断升级。本次下载包的值是 `7`。如果手机上已装的包高于这个值，即使文件名里的日期更新，系统也可能拒绝安装。自行签名的包也可能无法直接换成官方包。先看看能否从原渠道更新。如果确实需要卸载，请先[保住账号](#before-uninstall)。

::: details 核对 Android 安装包的签名
电脑上装了 Android SDK Build Tools 的话，打开终端，进入 APK 所在目录。用 [apksigner](https://developer.android.com/tools/apksigner) 检查下载的文件。

```sh
apksigner verify --verbose --print-certs Chirp-Android-2027.1.1.1-release.apk
```

确认输出有 `Verifies` 和 `Number of signers: 1`。找到含 `certificate SHA-256 digest` 的一行，别选 `public key`。工具版本不同，行首可能是 `Signer #1` 或 `V3.0 Signer`。本版下载包的 Chirp OSF 签名证书指纹如下。

```text
4a95315bcc32340741fa1e229002f484aac14c3dae1e799831d99f9de3cd0700
```

**验证失败，或这个版本的指纹对不上，请停止安装，向分发者核实。** 这是安装包签名证书的指纹。加入站点时，还要另外核对管理员给你的站点根指纹。
:::

## Windows {#windows}

从项目下载页获取 x64 安装程序。默认装到当前用户的 `%LOCALAPPDATA%\Programs\Chirp`，也可以自己选目录。运行所需的 .NET 和 Windows App SDK 已随包提供。

本次核对的 `2027.1.1.1` 安装程序没有内嵌数字签名。系统提示发布者未知时，先停下，确认下载来源和文件。无法确认就联系分发者。

::: details 核对本次 Windows 安装包的 SHA-256
在下载文件所在的文件夹里打开 PowerShell，运行 [Get-FileHash](https://learn.microsoft.com/zh-cn/powershell/module/microsoft.powershell.utility/get-filehash)。下面是 2026 年 12 月 31 日从项目下载页取得的这个文件的摘要。

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath '.\Chirp-Windows-2027.1.1.1-x64-Setup.exe').Hash
```

```text
43E45E4DEB7D0FB14D2C96D9122D1EE9E6190F1E1EA7DC04850B4C8B8F9AED7B
```

摘要相同表示文件与这份样本一致。摘要不能证明发布者身份。如果不同，先不要运行。请向分发者核实文件是否已更换。
:::

**卸载会清除这台电脑上的设备身份、Chirp 的 Windows Hello 密钥、设置和缓存。** 重装前请先[保住账号](#before-uninstall)。只想退出程序，可以从系统托盘操作。[了解关窗、关麦和退出的区别](/clients/windows#tray)

## 以后怎么更新？ {#updates}

Windows、Android 和直接下载的 Mac 版会在启动时检查更新。看到提示后，点「前往下载页」才会打开浏览器。[检查更新会发送什么？](/privacy#updates)

**更新前先另存聊天里的文件，再离开房间。一般不需要卸载。**

| 平台 | 在哪里手动检查 | 怎么安装新版 |
| --- | --- | --- |
| Windows | 系统设置 → 关于 Chirp → 检查更新 | 从系统托盘退出，运行新安装程序覆盖安装 |
| Android | 我的 → 关于 Chirp → 检查更新 | 从原渠道下载新版 APK，打开并选「更新」。装不上先看[版本和签名](#android) |
| Mac 直接下载版 | 打开 Chirp 菜单，选择检查更新 | 用 `⌘Q` 退出，用新 DMG 里的 Chirp 替换「应用程序」中的旧版 |

iPhone、iPad 和 Mac App Store 版不查这个接口。商店安装的版本通过商店更新，自行签名的版本请沿用原安装渠道。

如果你也负责维护站点，先看[服务端升级顺序](/hosting/maintenance#upgrade)。只想和朋友说话，现在就可以[加入第一次通话](/guide/first-call)。
