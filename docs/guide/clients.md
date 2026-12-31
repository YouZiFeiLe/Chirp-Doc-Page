---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "按设备挑选 Chirp 安装包，先核对系统要求，再了解 iPhone 签名、Android 版本冲突、Windows 卸载注意事项与各端更新方法。"
---

# 下载与安装

[打开 Chirp 下载页](https://getchirp.youzifeile.com/#all)　·　[看界面](/guide/gallery)　·　[已安装，去连接](/guide/first-call)

朋友发来的 `chirp://connect` 邀请需要在客户端里打开。Chirp 没有网页版通话入口，平时也不会让你在浏览器里填连接码或恢复密码。

## 我的设备能用吗？ {#platforms}

| 设备 | 系统要求 | 选择哪个文件 |
| --- | --- | --- |
| [Mac](#mac) | macOS 27 或更高，Apple 芯片 | DMG |
| [iPhone、iPad](#ios) | iOS 或 iPadOS 27 或更高 | 先确认安装渠道；IPA 需要签名 |
| [Android](#android) | Android 15 或更高，64 位 ARM | APK |
| [Windows](#windows) | Windows 10 1809（17763）或更高，含 Windows 11，x64 | EXE |

本页对应 `2027.1.1.B1-beta`：客户端里显示版本 `2027.1.1`、构建号 `1`，下载页则合写成 `2027.1.1.1`。各平台当前能下到哪个版本，以[下载页](https://getchirp.youzifeile.com/)为准——[GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases) 有时只放源码。

## 卸载前，先保住账号 {#before-uninstall}

::: warning 已经用过 Chirp？先确认还能登录
- **尚未完成首次激活**　请留在提交注册申请的原设备上等首次激活完成；在这之前，哪怕手里有离线备份也没法用来恢复账号。
- **已经激活**　条件允许的话，优先[配对一台备用设备](/guide/devices#pair)。如果只能靠恢复文件，请先确认配套密码也在手边，而且联系得到能帮你[批准恢复](/guide/devices#recover)的管理员。
- **你是唯一的管理员**　务必先在另一台设备上登录，亲眼确认能打开「空间管理」（iPhone 和 iPad 上叫「管理」），否则重装之后可能真就没人能批你的申请了。
:::

## Mac {#mac}

打开 DMG，把 Chirp 拖进「应用程序」，以后从这里启动就行。首次连接站点时，把朋友发来的整行邀请粘贴进去，[核对站点再连接](/guide/first-call#connect)。

<ClientShot screen="mac-login" alt="Mac 连接服务器窗口，右侧有粘贴、扫码和从图片导入入口" caption="手里只有一张二维码图片？选「从图片导入」就行。" />

## iPhone 与 iPad {#ios}

如果你手里有商店链接或测试邀请，直接按邀请里的指引安装就好。需要提醒一句：**从下载页拿到的 IPA 不能直接点开安装**——本次核对的 `2027.1.1.1` IPA 并未签名，动手前先向分发者确认一下安装渠道。

如果走的是 [Apple Ad Hoc 分发](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/)，分发者需要提前登记你的设备并为应用签名；如果是自己用 Xcode 构建安装，主应用和缩略图扩展记得用同一个开发团队签名。[查看构建步骤](/development/clients#apple)

## Android {#android}

下载 `arm64-v8a` 版 APK。先确认好来源和版本号（也可以按下面展开的方法核对签名），心里有底再打开文件、跟着系统提示装完。注册之前，记得先给手机设好锁屏 PIN 码、图案或密码，提交申请时会用到系统解锁。

**系统提示版本过低或签名冲突怎么办？** Android 内部靠 [`versionCode`](https://developer.android.com/studio/publish/versioning) 判断高低，本次下载包的值是 `7`。如果手机里已装的包 `versionCode` 更高，哪怕新包文件名里的日期更近，系统也会拒绝覆盖；自己签名的包同样无法直接换成官方包。先看看能不能从原渠道更新，实在要卸载重装的话，务必先[保住账号](#before-uninstall)。

::: details 核对 Android 安装包的签名
如果电脑上装了 Android SDK Build Tools，可以在终端切到 APK 所在目录，用 [apksigner](https://developer.android.com/tools/apksigner) 检查刚下好的文件：

```sh
apksigner verify --verbose --print-certs Chirp-Android-2027.1.1.1-release.apk
```

先确认输出里有 `Verifies` 和 `Number of signers: 1`，再找到包含 `certificate SHA-256 digest` 的那一行（别看错成 `public key`）。不同工具版本的行首可能写着 `Signer #1` 或 `V3.0 Signer`。本版下载包的 Chirp OSF 签名证书指纹如下：

```text
4a95315bcc32340741fa1e229002f484aac14c3dae1e799831d99f9de3cd0700
```

**要是验证没过，或者这个版本的指纹对不上，请立刻停下安装，先找分发者核实。** 另外，这里核的是安装包签名证书的指纹，加入站点时还得单独核对管理员给你的站点根指纹。
:::

## Windows {#windows}

从项目下载页获取 x64 安装程序。默认会装进当前用户的 `%LOCALAPPDATA%\Programs\Chirp`，也可以自己挑别的目录；运行所需的 .NET 和 Windows App SDK 都已经随包带好了，不用额外折腾运行库。

本次核对的 `2027.1.1.1` 安装程序没有内嵌数字签名。系统弹出「未知发布者」提示时别急着一路点下一步，先停下来确认下载来源和文件本身，拿不准就直接问分发者。

::: details 核对本次 Windows 安装包的 SHA-256
在安装包所在文件夹打开 PowerShell，运行 [Get-FileHash](https://learn.microsoft.com/zh-cn/powershell/module/microsoft.powershell.utility/get-filehash)。下面这份摘要，对应的是 2026 年 12 月 31 日从项目下载页取到的文件：

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath '.\Chirp-Windows-2027.1.1.1-x64-Setup.exe').Hash
```

```text
43E45E4DEB7D0FB14D2C96D9122D1EE9E6190F1E1EA7DC04850B4C8B8F9AED7B
```

摘要一致，说明你手里的文件和这份样本完全相同，但它本身不能证明发布者身份。如果对不上，先别运行，向分发者确认一下文件是不是已经更新过。
:::

**卸载会一并清掉这台电脑上的设备身份、Chirp 的 Windows Hello 密钥、设置和缓存。** 准备重装前，一定先[保住账号](#before-uninstall)。要是只想暂时退出程序，从系统托盘操作就好。[了解关窗、关麦和退出的区别](/clients/windows#tray)

## 以后怎么更新？ {#updates}

Windows、Android 和直接下载的 Mac 版都会在启动时悄悄检查一次更新；就算弹出新版提示，也只有你主动点了「前往下载页」才会打开浏览器。[检查更新会发送什么？](/privacy#updates)

**更新前先把聊天里需要的文件另存下来，再离开房间。正常升级一般不需要卸载旧版。**

| 平台 | 在哪里手动检查 | 怎么安装新版 |
| --- | --- | --- |
| Windows | 系统设置 → 关于 Chirp → 检查更新 | 从系统托盘退出，直接运行新安装程序覆盖安装 |
| Android | 我的 → 关于 Chirp → 检查更新 | 从原渠道下载新版 APK，打开后点「更新」；装不上时先看[版本和签名](#android) |
| Mac 直接下载版 | 打开 Chirp 菜单，选择检查更新 | 按 `⌘Q` 彻底退出，把新 DMG 里的 Chirp 拖进「应用程序」替换旧版 |

iPhone、iPad 和 Mac App Store 版不会去查这个接口：商店装的直接走商店更新，自行签名的就继续沿用原来的分发方式。

如果你同时也管着站点，动手前先扫一眼[服务端升级顺序](/hosting/maintenance#upgrade)；如果只是急着跟朋友开麦聊天，现在就可以去[加入第一次通话](/guide/first-call)了。
