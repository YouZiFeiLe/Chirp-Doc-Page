---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:03:42+08:00'
description: "在 Linux 上用预构建镜像建站。下载三个文件，生成配置，拉取并启动服务，再保存站点根备份、生成邀请和开通首位管理员。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 在自己的服务器上搭建 Chirp

[生成邀请](/hosting/verification#invite)　[批准首位管理员](/hosting/verification#bootstrap)　[每年换证](/hosting/renewal)　[更新已有站点](/hosting/maintenance)

第一次建站，最省事的办法是用 GitHub 仓库里的三个文件和 Docker Hub 上的成品镜像。填好域名、邮箱和公网 IP，运行一次 `sh deploy/start.sh`，脚本就会在服务器上建库、生成站点密钥并启动服务。

这条路线适合**你信任的空服务器**。如果已经有站点，哪怕刚换了硬盘，也请先看[迁机与恢复](/hosting/maintenance#restore)。想让站点根密钥从一开始就留在自己的电脑上，可以选[安全建议方案](/hosting/manual#offline)。

## 1. 选好域名和入口 {#prepare}

准备一台 Linux x86_64 主机。默认只用一台服务器。把一个长期使用的域名指向它的公网 IPv4，确认数据盘已挂载，服务器和客户端都能校时。建站后，站点会记住完整的 HTTPS 地址。

- **空服务器**　放行 TCP 80、443 和 UDP 7882。下文用内置 Nginx 自动申请 HTTPS 证书。[了解 HTTP-01](/hosting/http-01)
- **公网不能开 80**　放行 TCP 443 和 UDP 7882。完成第 2 步后按 [DNS-01](/hosting/dns-01) 配置。
- **已有 Nginx 和证书**　Chirp 默认需要 TCP 443 和 UDP 7882。原证书靠 HTTP-01 续期时，请保留 TCP 80。完成第 2 步后接入[现有 Nginx](/hosting/existing-nginx)。

TCP 443 负责登录和建立连接，UDP 7882 单独传送语音。若主机在路由器后，转发这两个端口。选 HTTP-01 时，把 TCP 80 转发给处理证书验证的 Nginx，之后续期还要用。如果反代和媒体服务分开部署，域名指向反代，UDP 7882 指向媒体主机。`18115` 和 `7880` 只供内部使用。

## 2. 从 GitHub 取三个文件 {#files}

先安装 [Docker Engine](https://docs.docker.com/engine/install/) 和 [Compose 插件](https://docs.docker.com/compose/install/linux/)。用支持[内嵌配置](https://docs.docker.com/reference/compose-file/configs/)的新版 Compose（至少 2.23.1），在服务器的 root 终端中检查环境。除第 5 步取回备份外，都在服务器上操作。手机上可以横滑查看长命令，点「复制」会复制整段。

```sh
uname -m
docker context inspect -f '{{.Endpoints.docker.Host}}'
env | sed -nE 's/^((DOCKER|COMPOSE|CHIRP)_[[:alnum:]_]+)=.*/\1/p'
```

确认架构是 `x86_64`，Docker 指向本机（通常是 `unix:///var/run/docker.sock`）。如果列出了环境变量名，先检查它们是否会改变目标主机、项目或站点地址。用干净的 root 终端检查版本和工具。

```sh
docker info >/dev/null && docker compose version
for tool in python3 flock curl sha256sum sha384sum openssl; do
  command -v "$tool" || echo "缺少 $tool"
done
```

确认 Docker 可用、Compose 版本符合要求、工具都有路径。

下一段命令会新建 `/data/chirp`，下载[本版编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)、[启动脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh)和[初始化脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)。目录已存在时会停下。

<<< @/.vitepress/snippets/get-site.sh

**三项校验都通过才继续。** 下载中断后，先检查目录。只有确认里面全是这次没下完的文件、还没初始化过，才能把目录改名留存，再从头下载。有 `data`、`root-backup` 或 `.initializing` 时，先看[初始化中断怎么办](/hosting/maintenance#interrupted)。

运行 `cd /data/chirp`。从其他部署页来的读者可以回到原页继续。需要 [DNS 验证](/hosting/dns-01)或[已有 Nginx](/hosting/existing-nginx) 时，从这里转到对应页面。DNS 示例要能调用服务商 API，且本机回环端口 8080 需空闲。

## 3. 填好 .env {#config}

下面用内置 HTTPS。首次启动时，脚本会生成站点根密钥和随机备份口令。你只需要准备配置文件。用熟悉的文本编辑器就好，下面以 `vi` 为例。

1. 在服务器运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 填好下方表单，点「复制 .env」，回到编辑器粘贴。
3. 按 Esc，输入 `:wq` 并回车保存。

<DeploymentPicker />

域名只写主机名，例如 `voice.example.org`，站点地址会自动拼成 `https://voice.example.org`。语音 IP 填朋友从外网能访问的地址。核对解析、云安全组与防火墙后再启动。

## 4. 拉镜像，然后一键启动 {#start}

这一步会拉取启用的服务，并核对 Chirp 镜像摘要。使用本页配置时应当看到 `app` 对应的版本、LiveKit `v1.14.1` 和内置 HTTPS 用的 SWAG 镜像。根目录的编排默认使用 `latest`，这里特意把版本固定下来。

<<< @/.vitepress/snippets/pull.sh

**看到最后一行版本信息再启动。** 应包含 `2027.1.1.B1-beta`、`"protocol":6`、`"schema":102` 和 `chirp-room-security-v1`。

没有版本信息？先停下来。核对 `.env`、[镜像标签和摘要](https://hub.docker.com/r/youzifeile/chirp-server/tags)以及 [GitHub 发版记录](https://github.com/YouZiFeiLe/Chirp/releases)。镜像和 Release 可能不在同一天上线。拉不到这一版或摘要不符时，别换成 `latest`，也别跳过校验。

<<< @/.vitepress/snippets/start.sh

等待 `app`、`livekit` 和 `nginx` 显示 `healthy`。Compose 在最后一步会等服务就绪，最长 600 秒。**看到「请立即备份」就先做第 5 步。** 启动失败或超时也可能已经建好站，先检查备份，再看[启动排错](/hosting/troubleshooting#startup)。

## 5. 先取走根备份 {#backup}

站点根密钥用来签发在线证书，明年换证还要用到它。新站的两个文件暂时在同一台主机上。谁同时拿到它们，谁就能用这把钥匙。先在**服务器**上记下两行校验值。看到 `.initializing` 就先按[初始化中断](/hosting/maintenance#interrupted)处理。

```sh
(
  set -eu
  cd /data/chirp
  if [ -e .initializing ] || [ -L .initializing ]; then
    echo 'STOP · .initializing'
    exit 1
  fi
  cd root-backup
  sha256sum server-root.chirproot root-password.txt
)
```

通过已有的安全管理通道，把 `/data/chirp/root-backup/` 下的 `server-root.chirproot` 和 `root-password.txt` 取回可信电脑。目录只允许 root 访问，普通账号直接用 SFTP 看不到是正常的。

::: details 平时用普通账号登录，再用 sudo，怎么取回备份？
如果你已核实 SSH 主机指纹，而且该账号**已有权限**用 `sudo -n` 读取这两个文件，可以在**自己电脑**的 macOS 或 Linux 终端运行下面一段。把 `admin@voice.example.org` 换成平时登录用的账号和主机，或 SSH 别名。确认自己的主目录没有自动同步到云盘。

<<< @/.vitepress/snippets/fetch-backup.sh

文件会落在本机新建的 `~/chirp-handoff/`，仅本人可读。目录已存在时命令会停止。如果上次传输失败，先保留服务器原件。确认本机目录只含那次的临时文件后，在原处给目录改名，保持私有，再重试。验证成功后，一并清理失败时留下的副本。

如果 sudo 需要交互输入密码，请用已有的、支持管理员权限的文件传输工具。不要开放远程 root 登录、放宽文件权限或把口令粘到命令里。
:::
1. **逐行核对。** 两个文件的 SHA-256 都要和服务器上一致。上例会显示结果。手动检查时，Linux 用 `sha256sum`，macOS 用 `shasum -a 256`。传输失败或校验值不同，保留服务器原件，查明原因后再取。
2. **分开保管。** 把加密的根备份放在离线介质，把口令存入另一处密码保管库，确认日后能单独取回两者。
3. **核对成功后**，手动移除服务器上这两个临时文件和空的 `root-backup` 目录，并处理电脑上的临时副本。保留 `data/keys`。如果主机有快照，检查快照里是否也保留了这两个文件。

回到**服务器的 root 终端**。记录本次签发的代次、到期日和委托摘要，单独保存在服务器之外。新站从第 1 代开始。建议在到期前一个月设置日历提醒。

```sh
cd /data/chirp && openssl x509 -inform DER -in data/keys/1/online.der -noout -dates
cd /data/chirp && sha384sum data/keys/1/delegation.cose
```

**先确认入口可用，再发邀请。** 如果用的是自己的 Nginx，回到[检查两个服务](/hosting/existing-nginx#ready)，接好代理。内置 HTTPS 还没就绪，按选用的方式检查 [HTTP-01](/hosting/http-01#renew) 或 [DNS-01](/hosting/dns-01#ready)。三项都已健康，可以继续第 6 步。

## 6. 拿到邀请，开通管理员 {#next}

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

第一行是连接码，下面是二维码。先留给自己用，另存一份作为站点身份记录。接下来[从外网检查入口、注册并批准第一个账号](/hosting/verification)。能用管理员账号登录后，再把同一份邀请发给朋友。

::: tip 为什么还要每年换证？
自动续期的是域名的 HTTPS 证书。Chirp 自己另有一张在线证书，用来让设备认出你的站点。它要用上面那份根备份来签发。[收藏每年换证的命令](/hosting/renewal)
:::

想看部署细节，可以继续读[网络与命令速查](/hosting/operations)或[从源码构建](/hosting/manual#build)。
