---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "换机、找回账号和站点换证需要不同的备份。对照 .chirpkey 与 .chirproot 的用途、保管方式、文件结构及互操作测试。"
---

# 恢复文件和站点根备份

换手机时，还有设备能登录就先用它配对。原设备都不能用了，**普通账号要已激活、仍可用**，才能凭 `.chirpkey` 和恢复密码申请恢复。给服务器换在线证书才用 `.chirproot`。两份文件各有自己的密码，管理员也要把个人账号和站点的备份分开保管。

[我在换设备](#compare) · [找文件](#find) · [文件打不开](#trouble) · [文件格式](#format)

## 有设备还能登录？先用它配对 {#compare}

假设你在自己的 Mac 上还能登录，想把账号放到刚买的手机上。用 Mac 授权手机就好。就算暂时找不到备份，也可以完成这次换机。

| 现在的情况 | 怎么办 | 能带回什么 |
| --- | --- | --- |
| 还有一台能登录的设备 | [在新机上发起配对](/guide/devices#pair)，两边核对数字 | 新机获得自己的设备身份和好友同步密钥。不会复制账号根种子，也不会补发恢复文件 |
| 账号已激活且可用，但设备都不能用了 | 用 `.chirpkey` 和恢复密码[向原站申请恢复](/guide/devices#recover) | 在本机给新设备签发证书，管理员批准后才能用它登录。可用同步密钥取回站点上保存的好友记录 |
| 注册获批，还没激活 | [回申请设备完成首次登录](/guide/first-call#activate) | 普通账号要先激活，才能申请恢复。丢了申请设备时，请管理员核对原申请，商量如何重新注册。仅凭文件不能补做激活 |
| 在线证书快到期 | 站点负责人用 `.chirproot` 和配套口令[换证](/hosting/renewal) | 可以签发新的在线委托。它不能替成员登录或审批恢复 |

换机后，好友需要核验的是**这台新设备**。旧机上的消息、通话和临时附件不会跟着你过来。新设备登录会结束旧机上的活动登录，遗失的设备还要[单独撤销](/guide/devices#revoke)。

::: warning 如果你是唯一的管理员
趁原设备还能用，配好一台保管妥当的备用设备，实际登录一次。恢复申请需要有人审批。就算保存了站点根备份，也不能用它批准自己的申请。
:::

## 去哪里找这两份文件？ {#find}

**个人账号**注册时生成一份加密的 `.chirpkey` 和一个 20 位随机恢复密码。密码以明文写入 `.txt`。保存前确认文件夹没有与他人共享，留意系统是否会同步到云盘。核对成功后把两样东西分开保管。

| 设备 | 第一次保存的位置 |
| --- | --- |
| Mac、iPhone 和 iPad | 你选的文件夹，应用写好后自动回读。同名时，两份文件会带上相同的序号 |
| Windows | 系统的「文档」。遇到同名文件，两份新文件会加上相同的序号。应用会回读两份文件，核对成功才能提交 |
| Android | 保存时先后选的两个位置。应用会尝试回读，无法读取时按提示重新选择 |

先搜 `.chirpkey`。根据保存日期、注册时的昵称和文件名末尾的序号，找同名的 `.txt` 密码文件。后来改过昵称，也查一下旧名字。在 Android 上，应用建议的文件名可以改，请以实际保存的名称为准。

[核对和提交注册的具体步骤](/guide/first-call#backup)里列出了各端按钮。核对通过后，等 5 秒倒计时结束再提交。文件名可能包含昵称。日常登录用的设备身份里没有账号根种子，登录后无法重新导出原备份。

**站点根备份**在默认的一键部署中会暂存在 `/data/chirp/root-backup/`。其中 `server-root.chirproot` 已加密，`root-password.txt` 是明文口令。[取回、核对并分开保管](/hosting/#backup)后，别把两份临时文件留在服务器上。手动运行 `chirp init` 时，去 `--root` 指定的位置找。省略这个参数，程序会把 `server-root.chirproot` 写到运行命令时的工作目录。手动初始化由你提供口令，不会另写 `root-password.txt`。

## 文件打不开，先查哪一项？ {#trouble}

- **同一域名，上周还能用。** 请管理员核对站点编号。换机部署时若重新初始化，域名可以相同，站点已经不同。原站按正常流程换在线证书，不需要重新导出个人备份。
- **同一天注册过几次。** 应用提示修改昵称时，在原申请中改名就能沿用备份。从头新建注册会生成另一份身份。先找与获批申请配套的文件和密码。
- **能选中文件，还是读不出来。** 先让云盘把文件完整下载到本机，检查文件权限。按原文输入恢复密码，别带入行尾换行。不要把文件或密码发给管理员代查。
- **密码或文件丢了。** [先保护还能登录的设备](/guide/devices#missing)。无法配对且备份不全时，管理员不能替你重建这份身份。若要恢复的是整座站点，还需要[数据库和签发记录](/hosting/maintenance#three-histories)。

## 文件格式与互操作 {#format}

<ChirpKeyLayoutDiagram />

切换文件类型，按同一比例比较最后一个字段的长度。文件头也占空间，实际大小还会随站点地址变化。解锁后，图中每一块代表 32 字节，按从左到右或从上到下的顺序拼接。

```text
header = [2, kind, sid, origin, salt, nonce]
file   = CBOR([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

文件是一个含七项的[确定性 CBOR 数组](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2)。文件头是前六项组成的数组。版本是整数，`kind` 和 `origin` 是文本，其余是字节串。

| 项目 | 格式版本 2 的取值 |
| --- | --- |
| 用途及站点 | `kind` 为 `chirpkey` 或 `chirproot`。`sid` 是 32 字节站点编号。`origin` 是签发时的 HTTPS 地址。两项都必须与原站匹配，文件头不含独立可信的根指纹 |
| 密码与派生 | 编解码器接受 16 到 1024 字节的口令。每份文件随机生成 16 字节盐。[Argon2id](https://www.rfc-editor.org/rfc/rfc9106.html#section-4) 使用 64 MiB、3 轮、并行度 4，输出 32 字节 |
| 加密 | AES-256-GCM 使用随机的 12 字节 `nonce`。附加认证数据是单独编码的 `CBOR(header)`。最后一个字段含密文和 16 字节标签，账号共 112 字节，站点根共 48 字节 |
| 客户端读取 | 个人恢复文件必须非空，最多 4096 字节。[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) 检查常规文件，[Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Enrollment.cs) 和 [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalDocuments.kt) 也会限制读取大小 |

要确认 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) 和 [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) 能互读，在项目根目录用[构建工具链](/development/building#tests)运行下面的[测试](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)。两种文件各测两个方向，只用项目自带的测试数据。

```sh
sh scripts/go.sh test -v -count=1 \
  -run '^TestNativeInterop$/^RecoveryBothDirections$' \
  ./scripts/identity-vectors
```

确认输出里有 `--- PASS: TestNativeInterop/RecoveryBothDirections`。
