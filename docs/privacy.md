---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "Chirp 客户端什么时候使用麦克风、联系时间服务和下载站？了解站点能看到什么、如何清理设备和删除账号，以及向谁提出数据请求。"
---

# 隐私与分发

**你的账号在邀请你加入的站点上。** Chirp 没有预设的公共聊天服务器，项目开发者也不集中保管各站点的账号、密钥和聊天记录。加入前，先问邀请人三个问题。谁在维护这个站点？日志和备份留多久？需要帮忙时怎么联系？

[删除账号或清空本机](#delete) · [谁看得见](#visibility) · [麦克风和文件](#permissions) · [校时与版本检查](#updates) · [联系和反馈](#contact) · [商店分发](#distribution)

本页依据 [2026 年 12 月 31 日的隐私政策](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)和客户端界面整理，适用于项目维护的 macOS、iOS、iPadOS、Windows 和 Android 客户端及项目反馈。别人改过的版本，数据处理方式可能不同。[查阅政策修订记录](https://github.com/YouZiFeiLe/Chirp/commits/main/PRIVACY.md)

## 退出、清空、删除，选哪一个？ {#delete}

**如果只是换手机，先[把新手机配好](/guide/devices#pair)，试着登录一次。** 准备把旧手机转手，再从新设备[停用旧设备](/guide/devices#revoke)，清理旧手机上的数据。

| 你想做什么 | 在哪里操作 | 操作后还留下什么 |
| --- | --- | --- |
| 暂时不用 | 退出登录 | 本机身份和站点账号都保留 |
| 清理这台设备 | 在登录页设置中[清空所有账号](#local) | 保留站点账号和各设备登记。另存的文件、诊断日志需要单独清理 |
| 永久离开一个站点 | 登录后选[「删除账号」](#account) | 这个账号的所有设备失去访问权。其他站点的账号不受影响 |

### 清空这台设备上的所有账号 {#local}

**申请还在等审批？先别清空。** 本机的申请记录也会被删除。等管理员批准，回到申请设备[完成激活](/guide/first-call#activate)，再清理。普通成员需要另一台能登录的设备，或一套能用的[恢复材料](/reference/chirpkey#find)和管理员审批。

::: warning 你是站点唯一的管理员？
清空前先[配对一台备用设备](/guide/devices#pair)，实际登录并确认能管理站点。恢复申请需要管理员批准。只剩备份文件和密码，可能再也没人能批准你的申请。
:::

**清空会同时移除本机所有站点的身份、连接和信任记录、暂存申请、配对记录和附件缓存。**

确认每个账号都能重新登录或[申请恢复](/guide/devices#recover)，再从登录页打开设置。

- **Mac、iPhone 和 iPad**　选「清空本机所有账号数据」。在 Mac 上勾选确认框，在 iPhone 或 iPad 上打开确认开关，再点「确认清空」。
- **Android**　选「清空本机账号数据」，打开「每个账号都有其他登录或恢复方式」，点「解锁并清空」，按系统提示验证。
- **Windows**　选「清空本机所有账号」，按原样输入 `Chirp`，再点「永久清空」。

**提示清空失败？** 有些数据可能已经移除。先不要把设备交给别人。回到登录页设置，再试一次，确认清空成功后再转手。
### 永久删除当前站点的账号 {#account}

如果正在通话，先另存需要的文件。手机和平板在「我的」，Mac 在「账号设置」，Windows 在「我的账号」或「系统设置」里选「删除账号」。**先核对站点和账号编号。** 即使有备份，账号也无法恢复。读完提示，在 iPhone、iPad 上打开确认开关，在其他平台勾选确认框。选「永久删除账号」，再按提示验证身份。这项操作需要服务端支持。站点必须保留至少一个可用的管理员账号。[分步操作与结果提示](/guide/devices#delete-account)

<ClientShot screen="mac-delete" alt="Mac 删除账号确认窗，列出站点、账号编号、删除范围和要另行清理的文件" caption="这是登录后的永久删除。想保留账号换台电脑，请取消，改用设备配对。" />

- **站点确认删除成功**后，客户端才会清理本机这份身份。站点会删除账号资料、设备登记、申请、头像、同步数据、本人上传的附件和接收记录。正在使用的加密附件会在文件关闭后由站点清理。为防旧身份被重复使用，站点长期保留账号编号、设备编号和公钥各自的摘要，不附带个人资料。[服务端删除流程](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go)
- **站点已删除，本机清理未完成**时，检查这台设备上残留的身份和记录。不要为了清理一个账号而误删其他账号。
- **没有收到确认**时，本机保留身份并关闭自动登录。**保留备份，先私下找站点管理员核实。**

确认本站账号已经删除，再手动清理恢复文件、明文密码、云盘副本和其他设备上的身份。另存的文件和别人保留的副本不受影响。

## 谁能看到什么？ {#visibility}

| 信息 | 谁能接触到 |
| --- | --- |
| 注册申请、账号和设备标识、公钥、设备证书 | 站点用它们审批申请、验证登录和管理设备。昵称、头像和部分设备资料可供同站成员查看 |
| 好友核验记录、私人备注 | 通过站点加密同步到自己的设备。通话中谁和谁已完成核验，另见[房间可见范围](/reference/security#visibility) |
| 文字、语音主体、文件内容和描述 | 端到端加密。获准接收的正式成员可以读取，即使还没手动核验。接收者可以截图、另存或录音 |
| 连接和投递信息 | 站点、反向代理和 LiveKit 媒体服务各自处理所需的 IP 地址、在线状态、房间名单、音轨、时间、大小和投递状态。语音帧首个 Opus 字节也可见 |

站点运营者管理申请、安全记录、运行日志和备份。还存在的账号，标准服务端会保留设备撤销与账号封禁记录，防止旧权限重新生效。具体保存期限和删除方式请向运营者确认。

::: details 本机身份和系统验证
设备保存连接信息、登录偏好、语言和声音设置。Apple 设备用系统钥匙串保护设备私钥、同步密钥和暂存身份。Windows 用当前用户的数据保护 API（DPAPI），还可开启 Windows Hello 登录保护。Android 用 Android Keystore 里的密钥加密本机身份和暂存申请，解锁时由系统验证生物特征或锁屏凭据。Chirp 使用系统返回的结果，不读取指纹或面容模板。
:::

## 麦克风、照片和文件 {#permissions}

- **想让房间里的人听不到你，先静音。** 主动加入房间后默认尝试开麦，拒绝权限仍可收听。手机锁屏、输入音量为零或语音激活正在等你说话时，仍可能采集声音。[本机试音](/guide/audio-and-profile#test)只在内存里保留最近最多 3 秒供试听。
- **扫码在本机完成。** 也可以导入二维码图片或手动输入连接码。头像会传给站点。选中聊天附件就会开始加密发送，选图前先看房间里有谁。
- **注册备份由两个文件组成。** Windows 自动写到「文档」，Apple 设备把两份文件写到你选的同一个目录，Android 分两次选位置。等 Chirp 校验通过，再把 `.chirpkey` 和明文密码 `.txt` 分开保管，留意同步盘里的副本。[各端保存步骤](/guide/first-call#backup)
- **连接局域网站点**时，可能要开放本地网络权限。在 Apple 系统的「隐私与安全性」或 Android 17 起的应用权限里管理。撤回后，依赖该权限的连接会受影响。[Android 客户端说明](/clients/android#permissions) · [Android 本地网络权限](https://developer.android.com/privacy-and-security/local-network-permission)

### 离房后，文件和日志会留多久？ {#retention}

离房会清空本次聊天和草稿，停止传输并释放文件密钥。从标准服务端第一次为这个文件预留空间算起，上传和下载合计最多 **15 分钟**，结束后安排清理。清空加密缓存不会收回别人或自己另存的文件。[各平台的附件缓存入口](/guide/chat#save)

[诊断日志](/reference/chirplog)默认关闭。开启后在本机记录时间、版本、错误码和通话性能等，按最近 24 小时清理，不自动上传。日志不含账号标识、正文、音频或密钥。可在「日志管理」（Android 上叫「诊断日志」）停止、清除或导出。**导出的 `.chirplog` 没有加密**，用完请另行删除。

## 还没连上站点，为什么已经有网络请求？ {#updates}

**校时**可能早于第一次连接。客户端通过 UDP 123 联系 `time.windows.com`、`ntp.aliyun.com` 和 `time.cloudflare.com`。时间服务能看到来源 IP 和请求时间，请求里没有账号、连接码或消息。

| 客户端 | 什么时候校时 | 启动时查询下载站 |
| --- | --- | --- |
| iPhone、iPad、Mac App Store 构建 | 登录或设备配对界面在前台时 | 不查询 |
| 官网下载的 Mac 版 | 登录或设备配对界面在前台时 | 自动查询，失败后最多重试 3 次 |
| Windows | 启动时和运行期间定期检查 | 自动查询，失败后最多重试 2 次 |
| Android | 进入前台时和在前台期间定期检查 | 自动查询，失败后最多重试 2 次 |

**检查更新**时，客户端从 `getchirp.youzifeile.com/api/releases` 取回公开的版本清单，在本机比较。下载站和网络服务商 Cloudflare 能看到来源 IP 和时间。请求不带本机版本号、账号、连接码或聊天内容。Windows、Android 和官网版 Mac 可以在设置里手动检查。官网版 Mac 还可用 Chirp 菜单。点「前往下载页」才会打开浏览器。

[Mac 版检查逻辑](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MacReleaseChecker.swift) · [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ReleaseChecker.cs) · [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)

## 联系谁，哪些信息可以发？ {#contact}

- **账号、数据查询、更正和删除**　通过收到邀请的渠道私下找站点管理员。项目开发者无法代你读取、更改或删除独立站点的数据。
- **客户端问题或一般隐私疑问**　[GitHub Issues](https://github.com/YouZiFeiLe/Chirp/issues) 公开可见。用虚构示例，写清客户端版本、系统版本和复现步骤即可。
- **疑似软件漏洞**　按[安全政策](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)提交 [GitHub 私密报告](https://github.com/YouZiFeiLe/Chirp/security/advisories/new)。涉及自建站点，也请私下联系运营者。

不要提交真实连接码、配对码、恢复文件、密码、私钥、原始日志或他人的通信内容。打开项目链接会访问 GitHub。维护者能看到你的 GitHub 用户名和主动提交的内容，用于回复与处理问题。记录可能留在项目历史中。你可以编辑或删除自己的评论，也可以找维护者协助。[GitHub 隐私声明](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)

[项目隐私政策](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)说明，客户端不展示广告，不出售个人信息，也不使用跨应用跟踪或第三方广告分析工具。第三方组件仅可按政策所述目的处理数据，受托服务商须提供同等或更高的保护。

## Apple 商店分发和开源许可 {#distribution}

项目计划在 Mac App Store 和 App Store 免费提供官方客户端。上架情况请在所在地区的商店确认。你也可以查看[其他安装渠道](/guide/clients)。[官方分发说明](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)只涉及开发者提交且拥有相应权利的 Apple 构建，包含测试、签名、托管、分发和更新。商店版适用该版本的最终用户许可协议。未提供自定协议时，适用 [Apple 标准协议](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/)。

公开仓库原创代码的 [AGPL-3.0-only 许可](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE)维持不变。另有标识的文件和第三方组件遵循各自许可。提交贡献不表示同意额外授权，其他发布者也不会自动取得这项商店授权。[合规与使用说明](/compliance)

查找采用 MPL 2.0 的 Rust 组件时，Apple 设备打开「许可声明 → ChirpMLS · Rust」，按组件名找对应版本的 `Source`。Windows 的分组在「许可声明 → Rust · OpenMLS」，Android 在「第三方许可 → Rust · OpenMLS」。
