---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:24:51+08:00'
description: "生成邀请链接或二维码，核对部署，批准首位管理员。在两台设备上用两个账号检查登录、语音和附件。"
---

# 邀请与首位管理员

## 生成邀请链接和二维码 {#invite}

快速部署请回到服务器上建站用的 root 终端。普通 SSH 账号可能无权进入部署目录。使用源码编排时，将本页所有命令里的 `/data/chirp` 换成你的 `deploy/` 目录。第一次搭建时，先确保[站点根备份已取回](/hosting/#backup)。

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

**新站先用这条邀请注册自己，激活管理员后再分享。** 复制 `chirp://connect?` 开头的**一整行**发给朋友。面对面时，让对方用 Chirp 扫下方的二维码。终端太窄扫不出来，直接发第一行就行。

连接码带着站点地址、站点 ID（`sid`）和根公钥指纹（`root`）。它告诉客户端要找哪一台服务器。**拿到链接的人仍要通过注册审批**。这条命令可以重复运行，取到的仍是同一份站点邀请。请通过朋友能确认是你本人的方式发送。

- **已经能管理站点**　让朋友按[第一次通话](/guide/first-call)注册，你在[空间管理里审批](/hosting/admin-console#approval)。不需要回服务器为每个人跑命令。
- **第一次建站**　先做下面的入口检查，再用自己的设备申请第一个账号，回服务器[批准自己](#bootstrap)。

## 确认从外面能连进来 {#compare-discovery}

在**外网设备**上，按终端选下面一条命令。横滑可看完整命令，复制后把 `https://voice.example.org` 换成你的 HTTPS 地址（含非标准端口），保留末尾的 `/healthz`。应返回 `200`。

**Linux、macOS 或 WSL**

```sh
curl -q -sS --max-time 15 -o /dev/null -w '%{http_code}\n' https://voice.example.org/healthz
```

**Windows PowerShell**

```powershell
curl.exe -q -sS --max-time 15 -o NUL -w '%{http_code}\n' https://voice.example.org/healthz
```

若没有收到 `200`，先看[入口排错](/hosting/troubleshooting#https)。内置 HTTPS 的 `/` 返回 404 是正常的。有现成 Nginx 的站点按仓库模板配置后，`/` 会显示介绍页。两个入口都不能在浏览器里登录。

**来核对发现清单？** 展开下面的命令，检查公网入口有没有原样返回 Chirp 服务提供的站点信息。最后一行应为 `OK`。如果中途停了，记下最后一行输出，对照[入口排错](/hosting/troubleshooting#https)检查。

::: details 复制命令，比较上游和公网的发现清单
在**服务器**上操作。将 `origin` 换成建站时的完整 HTTPS 地址，末尾不加斜杠。在部署目录用 `docker compose port app 18115` 查看实际绑定地址。`upstream` 保留 `http://`，只替换后面的主机和端口。示例从服务器本机访问回环地址。不要绕过 HTTPS 证书校验。

<<< @/.vitepress/snippets/check-discovery.sh

末行 `OK` 表示上游和公网的清单都是非空的 `application/cbor`，内容逐字相同，健康端点返回 200，外层 `/admin` 和 `/rtc` 返回 404。服务器无法访问自己的公网域名时，可以分别计算两份清单的 SHA-384 摘要。

1. 在外网设备的 Linux、macOS 或 WSL 终端上，将 `base` 换成站点的 HTTPS 地址，运行下方命令。
2. 在服务器上，改用 `base=http://127.0.0.1:18115`（按实际绑定调整）再跑一遍。只有两次都有输出且摘要相同才算一致。这个方法只比较清单。

<<< @/.vitepress/snippets/manifest-hash.sh
:::

### 核对镜像和挂载 {#mounts}

::: details 上线、升级或迁机时建议检查
<<< @/.vitepress/snippets/check-mounts.sh

- 快速部署的 `app` 和 `livekit` 都应为 `healthy`。随源码附带的 `deploy/compose.yaml` 没给 LiveKit 配置同一项健康检查，应核对它在运行。
- `/data` 指向本站的 `data/`。`/data/keys` 和 `/etc/livekit.keys` 最后的可写标志应为 `false`。常驻容器不应挂载站点根备份。
- `/livez` 只说明进程有响应。`/healthz` 还会查在线证书和密钥代次。两者都不能代替真实登录、通话与文件传输。
:::

## 批准首位管理员 {#bootstrap}

**每个站点只能成功执行一次。** 请用你准备长期保留的设备提交申请。批准后必须回这台设备激活，在此之前不要卸载应用、删除申请或清理本机身份。

### 在客户端申请 {#apply}

1. [安装 Chirp](/guide/clients)，通过可信渠道核对完整 HTTPS 地址（含端口）和 `root=` 后的根指纹。[按平台连接站点](/guide/first-call#connect)。Android 手动输入时要先在弹窗里核对。Windows 点「连接」就会连站，之后可以在「服务器信息」里复查。
2. 先[查看各端的备份位置](/guide/first-call#backup)，Windows 请确认「文档」文件夹没有共享或自动同步。选「注册新账号」，用普通昵称，避开 `admin`、管理员等保留称谓。保存恢复文件和明文密码，核对后分开保管。
3. 提交注册申请。请勿分享恢复文件、密码或带完整编号的截图。

<!--@include: ../.vitepress/data/request-fields.inc.md-->

<ClientShot screen="mac-identity" alt="Mac 身份详情列出申请编号、设备指纹、账号编号和设备编号，每行均可复制" caption="Mac 演示数据，点图可放大。请从自己的设备复制「申请编号」和「设备指纹」。账号编号也是 64 位，别拿错。" />

### 回到服务器核对 {#verify-request}

**两个字段逐个复制、逐个粘贴。** 可以直接在申请设备上用 SSH 连接服务器，也可以通过可信的私密渠道，只把这两个字段转到操作终端的设备。

::: details 为什么换台设备就粘贴不了
Apple 的「复制」仅限本机，iPhone 和 iPad 上两分钟后失效。Windows 禁用这次复制的系统剪贴板历史与跨设备同步。Android 会在两分钟后尝试清除这次复制的内容，退到后台时可能无法清除。
:::

回到服务器的交互式终端。刚用 SSH 重新登录时，先用原来的管理权限进入部署环境。快速部署请使用建站时的 root 终端。把下面整段复制进去。出现 `Request ID:` 时，粘贴申请设备上的 **64 位小写十六进制申请编号**，按回车。用「复制」取得连续的字符串，别带分组空格。

<<< @/.vitepress/snippets/bootstrap.sh

终端会列出昵称、账号和证书指纹。在申请设备上逐项比对。`Account` 对应账号编号，Android 要关闭提交结果弹窗，在待审批的账号卡片上点「申请详情」才能看到。`Certificate SHA-384` 对应设备指纹。

**第二次只粘贴设备指纹。** 从申请设备复制完整的 96 位指纹，粘贴到终端并回车。别把终端显示的值抄回去，那样就没核实申请人。一处不同也不要回车，用 Ctrl+C 取消。

看到 `Approved.` 才说明批准成功。

### 回到申请设备激活 {#activate}

点「查看进度」，获批后在原设备上「激活并登录」。进入房间列表后，打开「空间管理」（iPhone 和 iPad 上叫「管理」）。**马上[配对一台备用设备](/guide/devices#pair)，实际切换登录并确认管理功能可用。** 切换账号所在的设备会让原设备下线。

当前没有第二次引导、把普通账号提为管理员或从命令行批准恢复的入口。只有恢复文件和密码时，仍需要一个能登录的管理员批准恢复申请。

| 遇到的情况 | 先做什么 |
| --- | --- |
| 没有申请编号 | 确认已点「提交注册申请」。断网后先在原设备查进度。确认服务器没收到，才补交原申请 |
| 提示 `Invalid request ID` 后退出 | 检查长度、大小写和空格。不要填账号编号或根指纹 |
| 还没输入指纹就出现 `not found` | 先核对站点和申请编号。确认用的是这台服务器收到的申请 |
| 输入指纹后出现 `not found` | 可能已经开通过首位管理员。先在原设备查进度，确认谁能管理站点。后续申请请[在客户端审批](/hosting/admin-console#approval) |
| `state changed or key already registered` | 核对申请类型和状态。只有待审批的注册申请能开通首位管理员。输错指纹不会用掉这次机会 |
| 终端断开，没看到结果 | 原设备查进度，尝试激活。不要换另一份申请再试 |
| 校时失败 | 设备开启自动时间，检查出站 UDP 123 和时钟偏差。偏差超过 2 秒会阻止需要校时的步骤 |

## 打第一通测试电话 {#first-room}

把邀请发给朋友，[批准对方的账号](/hosting/admin-console#approval)。测试通话需要两个账号，不能用同一个账号的两台设备。最好有一端用手机流量。新站的默认房间是「公开大厅」。从旧站升级回来，要先[结束维护](/hosting/admin-console#maintenance)。

1. 两人都进房。允许使用麦克风后，接通默认开麦。轮流说话，确认彼此听得清。没有声音就先查静音状态和权限，再查 [UDP 7882](/hosting/troubleshooting#media)。
2. 通过另一条可信渠道[核对三组数字](/guide/rooms-and-friends#verify)，确认两边的核验状态。
3. 互发一句话和一份略大于 1 MiB 的文件，在离房前收完。文件失败但文字正常时，[检查反向代理的分块路径](/hosting/troubleshooting#files)。

[连接码生成](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [首次批准命令](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [审批事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)
