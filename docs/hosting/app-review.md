---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "给 Mac 应用审核准备独立站点，生成三个演示账号，分清哪些材料发给审核员，哪些只能由站长保管。"
---

# 搭建独立审核站

审核员可能在你睡着时打开应用。给他们一份连接码、三份演示账号文件和对应的密码，就能在正式客户端用「恢复账号」登录，无需等你批准。日常站点请用[快速部署](/hosting/)，不要启用演示模式。

| 演示账号 | 交给谁做什么 | 恢复文件 |
| --- | --- | --- |
| Robin | 先登录，体验管理员审批和房间管理 | `Robin.chirpkey` |
| Wren | 在第二台 Mac 上登录，和 Robin 通话、发文件 | `Wren.chirpkey` |
| Finch | 留给审核员试删号。删除后无法再恢复 | `Finch.chirpkey` |

**持有文件和密码的人就能以对应身份操作，包括 Robin 的管理权限。** 只给指定审核人员，站上只放演示数据。不要邀请真实成员，也不要把审核站转成日常使用的站点。

## 准备空主机，建站一次 {#setup}

1. 准备一台独立的 Linux x86_64 主机，使用 root 终端、本机 Docker 和 Compose。不能已有 `chirp` 或 `chirp-review` 项目的容器或卷。另备一个独立域名、可信 HTTPS 证书、同机 Nginx 和媒体公网 IPv4。放通 TCP 443 和 UDP 7882。
2. 按[从指定提交构建](/hosting/manual#build)完成 **Beta 镜像构建**，到记录镜像 ID 为止。核对提交和送审客户端一致。留在源码根目录，不启动普通站。
3. 将私有、可写、支持 Unix 权限的离线介质挂载到 `/mnt/chirp-offline`。确认主机上没有 `/data/chirp-review`，介质上没有 `chirp-review/`。两处都由脚本创建。

先按提示粘贴已记录的完整应用镜像 ID（含 `sha256:`），再输入实际的 `https://` 地址（不带路径和末尾斜杠）和公网 IPv4。脚本会拒绝 `example.org`、`example.com` 下的示例子域名。再输入两次单独的站点根备份口令（16 至 1024 字节），另行保管。

长命令可横滑查看，点「复制」可取整段。

<<< @/.vitepress/snippets/review-init.sh

[建站脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh)在断网的一次性容器里生成材料。遇到已有目录或初始化中断，先保留现场。客户端会记住首次确认的站点身份，清空目录用同一域名重建会让它们拒绝连接。要另建一站，请换独立域名、空白环境和整套交接资料。只有脚本成功结束才能继续。三份文件写完时，账号可能还没登记完。若中断，先确认进程已退出，保留主机和介质上的两处目录，暂不启动。

## 核对交接文件 {#handoff}

打开离线介质上的 `chirp-review/kit/`。三份文件的去向不同。

| 文件 | 交给谁 |
| --- | --- |
| `Chirp-Demo.zip` | 给审核员的唯一附件，只装了上表三份加密的账号文件 |
| `Chirp-App-Review.txt` | 内有连接码、站点根指纹、三个**明文**演示密码和英文步骤。先在本机整理，原文件不要公开或整包上传 |
| `server-root.chirproot` | 仅由站点维护者离线保存。**这个文件和解锁口令都不能给审核员** |

材料由容器用户 `65532` 写入。若 Mac 账号无法读取，请由获授权的维护者将 ZIP 和说明单独复制到另一份加密介质，只给交接人读权限。保留原件的私有权限。

核对并妥善保管文件，退出介质目录，执行 `umount /mnt/chirp-offline`，确认卸载成功后再拔出。服务运行时不需要这些交接文件。在可信的 Mac 上读取介质，离线核对内容。只取 ZIP 和审核字段，把根备份留在离线介质上。

## 启动并核对邀请 {#start}

核对列出的镜像是 `chirp-server:review` 和 LiveKit `v1.14.1`。在提示后粘贴构建时记录的完整应用镜像 ID，包含 `sha256:`。镜像不符时按 Ctrl+C，先核对构建目录和配置。

<<< @/.vitepress/snippets/review-up.sh

::: details 启动等了 90 秒仍未就绪
先看审核项目的容器状态。普通站的目录、项目名和启动命令不适用。

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml ps -a
```

检查应用日志 `/data/chirp-review/log/`、主机时间、文件权限和端口。解决问题后只重试上面的启动步骤。不要重新执行 `init-demo.sh`。
:::

确认应用健康、LiveKit 正在运行，末条命令输出的第一行与英文说明中的连接码逐字一致。`invite` 只能重显邀请，不能补发恢复文件和密码。已经有 Robin，**跳过 `admin bootstrap`**。

从[配置 Nginx 域名](/hosting/existing-nginx#proxy)开始，反代上游为 `127.0.0.1:18115`。按[外网检查](/hosting/verification#compare-discovery)核对健康和发现清单，检查时用本页的部署目录与 `-p chirp-review`。到此即可，不要继续普通站的首次注册步骤。

## 用送审包试一遍 {#test}

预演前，复制一份英文 Notes。在私密副本里按英文 Mac 界面调整这几步，保留完整连接码、演示密码和其他说明。

- 第 1 步写作 “Unzip Chirp-Demo.zip. In Chirp, use Command-V to paste the entire line below into Server connection code, then click Next.”
- 第 2 步，在核对根指纹前加上 “If the fingerprint is hidden, expand Check the server root fingerprint.”
- 第 5 步，首句写作 “Under Voice Rooms in the sidebar, select the default room and click Join room.”
- 第 6 步，把 `Administration` 和 `Account & Settings` 分别改为 **Manage Space** 和 **Account Settings**。

先检查两台 Mac 都能[校时](/guide/help#login)。要能从客户端网络发出 UDP 123 请求并收到回复，无需在审核服务器上开放这个入站端口。

1. 换一个干净的 macOS 用户，照英文说明核对站点地址和根指纹，确认后连接。选 **Recover account**。应用里没有用户名框。先输入 Robin 的完整密码，再点 **Choose recovery file** 选择 `Robin.chirpkey`，点 **Submit Recovery Request**。按提示在 Mac 上验证身份。**三个预置账号的恢复会自动获批**，无需等管理员审批。如有需要先点 **Check Status**，再点 **Sign In**。Robin 登录后应该能看到 **Manage Space**。
2. 让另一台 Mac 从另一张网络用 Wren 登录。两人都进房以后，互相说句话、[核验设备](/guide/rooms-and-friends#verify)、发消息和测试文件。同一账号同时只能保持一处会话。
3. 试着注册普通账号，应当需要 Robin 审批。要预演删除，用临时账号，把 Finch 留给审核员。先让 Robin 登录过，确保还有一位持有可用设备的管理员。
4. 用 Finch 验证恢复和登录后退出，保留账号。让 Robin 先拒绝无关申请，确认注册开放、默认房间可加入、没有维护窗口。最后在两台 Mac 的 **Account Settings** 里点 **Sign out** 并确认。退出后本机账号仍会保留，请保护好预演用的 macOS 用户。其他用户请按[普通账号的恢复流程](/guide/devices#recover)操作。

### 在哪里填写审核资料 {#submission}

预演通过后，在 App Store Connect 的 [App Review Information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) 里勾选 **Sign-in required**。审核期间保留原站和可用凭据。

| 字段 | 从交接资料取什么 |
| --- | --- |
| Username | `Robin` |
| Password | `Chirp-App-Review.txt` 开头与 Robin 对应的第一项密码 |
| Notes | 修订后的英文步骤，含连接码、根指纹、Wren 和 Finch 的凭据。总长不超过 4,000 字节 |
| Attachment | 只传 `Chirp-Demo.zip` |

**退出登录后，持有恢复资料的人仍能再次登录。** 若凭据泄露，立即隔离旧站。若还要送审，或误删了 Finch 而还要让审核员试删号，请用新域名和空主机另建审核站，整套替换审核资料。

::: details 为什么只有三个人能直接恢复
[初始化程序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go)把本站邀请和三个账号根公钥的 SHA-384 摘要写进签名清单 `data/keys/demo-recovery`。单有清单或单有 `serve --demo` 都无法启动。审核站的 `compose.override.yaml` 带上了这个开关。

服务核对站点、签名和恢复证明，符合条件的预置账号才能自动获批。换成相同昵称没有用，封禁和删除也不会被绕过。新注册和其他符合条件的恢复仍要人工审批。

[集成测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)检查换证后恢复、权限、删除、入房、消息和附件。公网语音能否双向传输，仍需用两台设备实测。
:::

### 审核结束后 {#retire}

确认无需复审，再关闭该域名的反代入口。在审核服务器运行下面的命令。它会移除审核项目的容器和网络。**主机数据、Docker 的 `attachments` 卷和离线资料仍会保留。** 按保留期限一并清点日志、快照和预演副本。

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml \
    down
```

再运行[启动检查里的 `ps -a`](#start)，确认审核项目下没有剩余容器。如需重新建站，请用[空主机](#setup)。保留的卷和目录会让初始化脚本停下。
