---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "区分设备配对、账号恢复与站点换证三类场景，掌握 .chirpkey 与 .chirproot 的保管策略、排障方法、Format v2 加密布局及 Go/Rust 互操作测试。"
---

# 恢复文件和站点根备份

更换设备时，只要手头还有任意一台能正常登录的旧设备，直接用它配对新机往往是最省心的路径。只有当原设备全部失联时，才需要动用恢复文件，且要求**普通账号已处于激活且可用状态**才能凭 `.chirpkey` 与恢复密码发起恢复申请。至于 `.chirproot`，它专用于为服务器签发新的在线证书。两份备份各自对应独立密码，即便身为站点管理员，也请务必把个人账号备份与站点根备份分开妥善保管。

[我在换设备](#compare) · [找文件](#find) · [文件打不开](#trouble) · [文件格式](#format)

## 有设备还能登录？先用它配对 {#compare}

举个常见场景：你的 Mac 还能正常登录 Chirp，现在想把账号迁移到刚换的新手机上。此时直接用 Mac 授权手机即可，哪怕一时找不到 `.chirpkey` 备份文件，也完全不影响完成这次换机。

| 当前处境 | 推荐操作 | 能够恢复或获得的内容 |
| --- | --- | --- |
| 还有一台能登录的设备 | [在新机上发起配对](/guide/devices#pair)，双端核对短码数字 | 新机获得独立的设备身份以及好友同步密钥；配对过程不会复制账号根种子，也不会重新签发恢复文件 |
| 账号已激活且可用，但旧设备全部不可用 | 携带 `.chirpkey` 与恢复密码[向原站申请恢复](/guide/devices#recover) | 应用在本机为新设备签发证书，待管理员批准后即可登录；随后可凭同步密钥取回站点上保存的好友记录 |
| 注册已获批，但尚未完成首次激活 | [回到原申请设备完成首次登录](/guide/first-call#activate) | 普通账号必须先完成激活才能走恢复流程。若申请设备已遗失，请联系管理员核对原申请并协商重新注册，仅凭备份文件无法补做激活 |
| 服务器在线证书临近到期 | 站点负责人使用 `.chirproot` 与配套口令[执行换证](/hosting/renewal) | 签发新的在线委托证书；站点根密钥既不能替成员登录，也不能用于审批恢复申请 |

换机完成后，好友需要重新核验的是**这台新设备**的指纹；旧机上的历史消息、通话记录与临时附件不会随账号迁移。新设备成功登录会自动结束旧机上的活动会话，若旧设备已经遗失，请记得将其[单独撤销](/guide/devices#revoke)。

::: warning 如果你是唯一的管理员
趁现有设备仍能登录，尽早配对一台妥善保管的备用设备并实际登录一次。任何账号恢复申请都必须由另一台已登录的管理员设备审批；即便你手握站点根备份 `.chirproot`，也无法用它来批准自己的恢复请求。
:::

## 去哪里找这两份文件？ {#find}

**个人账号备份**会在注册阶段一并生成：一份经过加密的 `.chirpkey` 文件，以及一串 20 位随机恢复密码（以明文保存在同批生成的 `.txt` 文件中）。保存前请先确认目标文件夹未向他人共享，并留意是否会被系统自动同步到公有云盘；应用核对通过后，建议立即把文件与密码拆分到不同位置保管。

| 设备平台 | 首次保存时的默认或常见位置 |
| --- | --- |
| Mac、iPhone 和 iPad | 你亲手选定的文件夹。应用写盘后会自动回读校验；若目录下已有同名文件，两份文件会自动附上相同的数字序号 |
| Windows | 系统默认的「文档」目录。遇到重名时，两份新文件同样会追加一致的序号；应用须回读并核验两份文件全部通过，才允许提交注册 |
| Android | 保存时先后选定的两个位置。应用随后会尝试回读，若系统权限限制导致无法读取，按界面提示重新选取即可 |

回溯旧备份时，建议先按后缀搜索 `.chirpkey`，再结合保存日期、注册当时使用的昵称以及文件名末尾的序号，定位成对的 `.txt` 密码文件。如果后来改过昵称，也别忘了用旧昵称搜一遍。在 Android 上，系统允许用户在保存时修改默认建议的文件名，请以实际落盘的名称为准。

各端按钮与交互细节可参阅[核对与提交注册的步骤](/guide/first-call#backup)。核验通过后，等待 5 秒倒计时结束即可提交申请。需要留意，文件名本身可能带有昵称信息；而日常登录所使用的设备身份并不包含账号根种子，因此登录成功后无法再次导出原始恢复文件。

**站点根备份**在默认一键部署模式下会暂存于 `/data/chirp/root-backup/`，包含加密的 `server-root.chirproot` 与明文口令文件 `root-password.txt`。按指南[取回、核对并分开保管](/hosting/#backup)后，请务必及时清除服务器上的临时副本。若你是通过手动执行 `chirp init` 完成初始化的，文件位于 `--root` 参数指定的路径；省略该参数时，程序会将 `server-root.chirproot` 写入当前工作目录。手动初始化的口令由操作者直接提供，不会额外生成 `root-password.txt`。

## 文件打不开，先查哪一项？ {#trouble}

- **域名没变，上周明明还能用**　请联系管理员核对站点编号（`sid`）。如果服务器在迁移时执行了重新初始化，即便沿用了同一个域名，底层也已经是一座全新的站点。原站按常规流程续签在线证书，并不会影响个人恢复文件的可用性。
- **同一天尝试注册过多次**　当应用提示昵称冲突时，直接在原申请中改名会沿用同一份备份；但若退回起点新建注册，则会派生出一套全新的身份。请核对并选用与最终获批申请相匹配的那组文件与密码。
- **文件选得中，却提示读不出来**　先确认云盘已将文件完整下载至本地而非仅留占位符，再检查读写权限。输入恢复密码时请严格照原文键入，留意不要误带入行尾换行符。无论排查多急，都不要把 `.chirpkey` 或密码发给管理员代查。
- **文件或密码缺了一样**　请优先[保护目前仍能登录的设备](/guide/devices#missing)。一旦既无可用设备可配对、备份又残缺不全，管理员也无法替你重建原身份。至于整站灾难恢复，除了站点根备份外，还必须配齐[数据库与签发记录](/hosting/maintenance#three-histories)。

## 文件格式与互操作 {#format}

<ChirpKeyLayoutDiagram />

点击切换文件类型，即可在同一比例尺下对比末尾密文字段的长度差异。文件头同样占用额外空间，且整体体积会随站点 HTTPS 地址的长短而浮动。解密还原后，图中每一个色块对应 32 字节数据，按从左到右或从上到下的顺序首尾拼接。

```text
header = [2, kind, sid, origin, salt, nonce]
file   = CBOR([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

Format v2 备份文件整体是一个包含 7 个元素的[确定性 CBOR 数组](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2)，其中前 6 项单独构成文件头 `header`。版本号编码为整数 `2`，`kind` 与 `origin` 为文本串，其余各项均为字节串。这种结构让文件头里的站点绑定信息与加密参数全部纳入认证范围，任何篡改都会在解密阶段被直接识破。

| 组成项 | Format v2 规范约束 |
| --- | --- |
| 用途与站点绑定 | `kind` 取值为 `chirpkey` 或 `chirproot`；`sid` 为 32 字节站点编号，`origin` 为签发时的 HTTPS 站点地址。恢复时两项都必须与目标原站严格匹配，文件头本身不含可独立信任的根指纹 |
| 口令与密钥派生 | 编解码器接受 16 至 1024 字节长度的口令。每份文件独立生成 16 字节随机盐，经 [Argon2id](https://www.rfc-editor.org/rfc/rfc9106.html#section-4)（内存 64 MiB、迭代 3 轮、并行度 4）派生出 32 字节对称密钥 |
| 认证加密 | 采用 AES-256-GCM 与随机 12 字节 `nonce`，并以独立编码的 `CBOR(header)` 作为附加认证数据（AAD）。末尾字段合并存放密文与 16 字节认证标签，个人账号备份固定为 112 字节，站点根备份固定为 48 字节 |
| 客户端读取边界 | 个人恢复文件必须非空且不超过 4096 字节。[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) 端会额外校验其为常规文件，[Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Enrollment.cs) 与 [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalDocuments.kt) 端同样实施读取体积上限 |

若需验证 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) 与 [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) 两套实现之间可以双向无损互读，可在仓库根目录借助[构建工具链](/development/building#tests)执行下方的[互操作测试](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)。该测试仅使用项目内置的测试向量，会双向覆盖两种备份格式：

```sh
sh scripts/go.sh test -v -count=1 \
  -run '^TestNativeInterop$/^RecoveryBothDirections$' \
  ./scripts/identity-vectors
```

看到输出中出现 `--- PASS: TestNativeInterop/RecoveryBothDirections`，即表明双端编解码完全一致。
