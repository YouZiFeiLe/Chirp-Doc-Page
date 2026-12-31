---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "为 Mac 应用审核搭建独立测试站点，生成三个预置演示账号，并明确哪些材料提交给审核员、哪些必须由站长离线保管。"
---

# 搭建独立审核站

应用审核员很可能在你休息的时候打开客户端测试。只要给他们一条连接码、三份演示账号恢复文件和对应的密码，他们就能在正式客户端里通过「恢复账号」自助登录，不必等你手动批准。日常自用请走[快速部署](/hosting/)，不要在生产站开启演示模式。

| 演示账号 | 交给谁做什么 | 恢复文件 |
| --- | --- | --- |
| Robin | 首个登录账号，用于体验管理员审批与房间管理 | `Robin.chirpkey` |
| Wren | 在第二台 Mac 上登录，与 Robin 测试通话和文件传输 | `Wren.chirpkey` |
| Finch | 专供审核员体验删号流程；一旦删除便无法恢复 | `Finch.chirpkey` |

**任何同时拿到恢复文件和密码的人都能以对应身份操作，包括 Robin 的管理员权限。** 这些凭据只应提供给指定审核人员，站内也只放演示数据；切勿邀请真实成员加入，更不要在审核结束后把它转成日常站点。

## 准备空主机，建站一次 {#setup}

1. 准备一台独立的 Linux x86_64 主机，配备 root 终端、本机 Docker 与 Compose，确保机器上不存在 `chirp` 或 `chirp-review` 项目的任何容器或卷。另备一个独立域名、可信 HTTPS 证书、同机 Nginx 以及媒体公网 IPv4，并放行 TCP 443 和 UDP 7882。
2. 按[从指定提交构建](/hosting/manual#build)完成 **Beta 镜像构建**步骤，做到记录镜像 ID 为止。核对源码提交与送审客户端一致后留在源码根目录，不要执行普通站的启动流程。
3. 将一块私有、可写且支持 Unix 权限的离线介质挂载到 `/mnt/chirp-offline`。确认主机上不存在 `/data/chirp-review`，介质上也不存在 `chirp-review/`，这两处目录都由初始化脚本负责创建。

运行脚本后，先按提示粘贴已记录的完整应用镜像 ID（含 `sha256:`），再输入实际的 `https://` 地址（不带路径和末尾斜杠）以及公网 IPv4——脚本会主动拒绝 `example.org`、`example.com` 下的示例子域名。最后输入两次独立的站点根备份口令（16 至 1024 字节），并另行妥善保管。

命令较长时可左右滑动查看，点击「复制」可取走整段。

<<< @/.vitepress/snippets/review-init.sh

[建站脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh)会在断网的一次性容器中生成整套材料。一旦遇到目标目录已存在或初始化中断，务必保留现场：客户端会记住首次确认的站点身份，清空目录后沿用同一域名重建只会导致客户端拒绝连接。如需另起一站，必须更换独立域名、空白环境与整套交接材料。只有脚本正常退出才算建站完成——即便磁盘上已经看到三份交接文件，账号登记也可能尚未结束；若中途中断，先确认进程已退出，保留主机与介质上的两处目录，切勿启动服务。

## 核对交接文件 {#handoff}

检查离线介质上的 `chirp-review/kit/`，里面三份文件的去向各不相同：

| 文件 | 交给谁 |
| --- | --- |
| `Chirp-Demo.zip` | 提交给审核员的唯一附件，内部仅包含上表三份加密后的账号文件 |
| `Chirp-App-Review.txt` | 载有连接码、站点根指纹、三个**明文**演示密码及英文操作说明；只在本机整理字段，原文件切勿公开或整包上传 |
| `server-root.chirproot` | 仅由站点维护者离线保管；**无论是这个文件还是它的解锁口令，都绝不能交给审核员** |

这批文件由容器内的 UID `65532` 写出。如果 Mac 账号因权限无法直接读取，请由获授权的维护者将 ZIP 和说明单独复制到另一块加密介质上，仅授予交接人只读权限，同时保持原件的私有权限不变。

核对并收好材料后，退出介质目录，执行 `umount /mnt/chirp-offline`，确认卸载成功再拔出设备——服务运行期间并不需要这些交接文件。随后在可信的 Mac 上读取介质、离线核对内容，只提取 ZIP 附件和审核所需字段，让根备份继续留在离线介质上。

## 启动并核对邀请 {#start}

确认列出的镜像为 `chirp-server:review` 和 LiveKit `v1.14.1`，按提示粘贴构建时记下的完整应用镜像 ID（包含 `sha256:`）。如果镜像不符，立即按 Ctrl+C 中止，先核对构建目录和配置。

<<< @/.vitepress/snippets/review-up.sh

::: details 启动等了 90 秒仍未就绪
先查看审核项目专属的容器状态，普通站的目录、项目名和启动命令在这里并不适用：

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml ps -a
```

接着排查 `/data/chirp-review/log/` 下的应用日志、主机时钟、文件权限与端口占用。修好问题后，只重试上面的启动命令即可，切勿重新执行 `init-demo.sh`。
:::

确认应用健康、LiveKit 正常运行，且末条命令输出的第一行与英文说明里的连接码逐字一致。注意 `invite` 只能重新打印邀请码，无法补发恢复文件或密码；由于 Robin 已经预置为管理员，这里**直接跳过 `admin bootstrap`**。

接下来直接从[配置 Nginx 域名](/hosting/existing-nginx#proxy)入手，反代上游指向 `127.0.0.1:18115`。完成后按[外网检查](/hosting/verification#compare-discovery)核对健康接口和发现清单，执行命令时记得改用本页的部署目录并带上 `-p chirp-review`。做到这里就够了，无需继续普通站的首次注册流程。

## 用送审包试一遍 {#test}

开始预演前，先复制一份英文 Notes，在私密副本里按英文版 Mac 客户端的界面文案微调下面几处，同时完整保留连接码、演示密码和其他说明：

- 第 1 步写作 “Unzip Chirp-Demo.zip. In Chirp, use Command-V to paste the entire line below into Server connection code, then click Next.”
- 第 2 步在核对根指纹之前加上 “If the fingerprint is hidden, expand Check the server root fingerprint.”
- 第 5 步首句写作 “Under Voice Rooms in the sidebar, select the default room and click Join room.”
- 第 6 步把 `Administration` 和 `Account & Settings` 分别改为 **Manage Space** 和 **Account Settings**。

预演前先确认两台测试 Mac 都能正常[校时](/guide/help#login)：客户端所在网络须允许向外发出 UDP 123 请求并接收回复，这不需要在审核服务器上开放对应的入站端口。

1. 切到一个干净的 macOS 用户，照着英文说明核对站点地址与根指纹，确认后建立连接。选择 **Recover account** 进入恢复流程（客户端界面里没有用户名输入框），先输入 Robin 的完整密码，点击 **Choose recovery file** 选中 `Robin.chirpkey`，再点 **Submit Recovery Request** 提交请求，并按系统提示完成本机身份验证。**三个预置账号的恢复都会自动获批。** 无需管理员干预；如有需要，点一下 **Check Status** 再点 **Sign In**。Robin 登录成功后，界面中应能看到 **Manage Space**。
2. 在另一台处于不同网络的 Mac 上用 Wren 登录。两人都进入房间后，双向说几句话、[核验设备](/guide/rooms-and-friends#verify)、互发消息并传一个测试文件（同一账号同一时刻只维持一个有效会话）。
3. 尝试注册一个普通账号，验证确实需要 Robin 手动审批。如果想顺带演练删号，用这个临时账号去试，把 Finch 完整留给审核员；动手前先确保 Robin 已登录，保证站上始终有一位持可用设备的管理员。
4. 用 Finch 验证一遍恢复与登录流程后直接退出，保留账号不动。接着用 Robin 拒绝无关申请，确认注册开关处于开启状态、默认房间可正常进入，且未开启维护窗口。最后在两台 Mac 的 **Account Settings** 里点击 **Sign out** 并确认。退出登录后，本机仍会保留账号痕迹，请妥善保护用于预演的 macOS 用户；其他普通用户的恢复流程见[恢复账号](/guide/devices#recover)。

### 在哪里填写审核资料 {#submission}

预演全部通过后，在 App Store Connect 的 [App Review Information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) 页面勾选 **Sign-in required** 选项，并在整个审核周期内保持站点在线、凭据有效。

| 字段 | 从交接资料取什么 |
| --- | --- |
| Username | `Robin` |
| Password | `Chirp-App-Review.txt` 开头对应 Robin 的第一条密码 |
| Notes | 修订后的英文步骤，包含连接码、根指纹以及 Wren 和 Finch 的凭据，总长度控制在 4,000 字节以内 |
| Attachment | 只上传 `Chirp-Demo.zip` |

**退出登录并不会让恢复材料失效，持有文件与密码的人随时还能重新登录。** 一旦凭据泄露，立刻隔离旧站。如果仍需继续送审，或预演时不慎删掉了 Finch 而仍需提供删号测试，请换用新域名和空主机重搭审核站，并整套替换提交的审核资料。

::: details 为什么只有三个人能直接恢复
[初始化程序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go)会把本站邀请与三个账号根公钥的 SHA-384 摘要写入签名清单 `data/keys/demo-recovery`。启动演示模式必须同时具备这份清单和 `serve --demo` 参数，两者缺一不可；审核站的 `compose.override.yaml` 已经内置了这个开关。

服务端会严格校验站点身份、清单签名和恢复证明，只有名单内符合条件的预置账号才能自动获批。单纯把昵称改成相同名字没有任何作用，封禁和删除状态也无法被绕过；新注册和其他合规恢复请求照样需要人工审批。

[集成测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)已经覆盖了换证后恢复、权限校验、删号、入房、消息和附件等环节，但公网语音能否稳定双向互通，仍需通过两台真实设备实测确认。
:::

### 审核结束后 {#retire}

确认不再需要复审后，先关闭该域名的反代入口，再到审核服务器上执行下面的命令。它会清理审核项目的容器与网络，但**主机上的数据目录、Docker 的 `attachments` 卷以及离线材料仍会保留**在原处，请按你的数据保留策略一并清点日志、快照和预演副本。

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml \
    down
```

最后再运行一次[启动检查里的 `ps -a`](#start)，确认审核项目下已经没有残留容器。以后如需重新搭建，必须从[空主机](#setup)开始——残留的卷和目录会让初始化脚本直接中止。
