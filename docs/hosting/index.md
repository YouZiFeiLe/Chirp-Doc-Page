---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "在 Linux 上用预构建镜像搭建 Chirp 站点：下载编排与脚本、生成配置、拉取并启动服务，再取回站点根备份、获取邀请并开通首位管理员。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 在自己的服务器上搭建 Chirp

[生成邀请](/hosting/verification#invite)　[批准首位管理员](/hosting/verification#bootstrap)　[每年换证](/hosting/renewal)　[更新已有站点](/hosting/maintenance)

第一次建站，最省心的做法是从 GitHub 仓库拉下三个文件，配合 Docker Hub 上的预构建镜像直接部署。只要填好域名、邮箱和公网 IP，运行一次 `sh deploy/start.sh`，脚本就会在服务器上完成建库、生成站点密钥并拉起整套服务。

这条路线适合**你完全信任的全新服务器**来执行。如果手上已经有旧站点——哪怕只是刚换了一块硬盘——请先看[迁机与恢复](/hosting/maintenance#restore)，别把它当新站初始化；如果你希望站点根密钥从第一天起就不碰服务器、全程留在自己的电脑上，可以改走[安全建议方案](/hosting/manual#offline)。

## 1. 选好域名和入口 {#prepare}

准备一台 Linux x86_64 服务器，默认单机即可跑起整套服务。挑一个打算长期使用的域名指向这台机器的公网 IPv4，确认数据盘已经挂好，并且服务器与客户端都能正常校时——建站完成后，站点会把完整的公开 HTTPS 地址写进自身记录里。

根据服务器的网络条件，选一种入口方式：

- **空服务器直接部署**　放行 TCP 80、443 和 UDP 7882，下文会用内置 Nginx 自动申请并续期 HTTPS 证书。[了解 HTTP-01](/hosting/http-01)
- **公网无法开放 80 端口**　放行 TCP 443 和 UDP 7882，完成第 2 步后转去按 [DNS-01](/hosting/dns-01) 指南配置证书。
- **本机已有 Nginx 和证书**　Chirp 默认需要 TCP 443 和 UDP 7882；如果原有证书依赖 HTTP-01 续期，也请继续保留 TCP 80。完成第 2 步后按[现有 Nginx](/hosting/existing-nginx) 指南接入即可。

之所以要同时放行两个协议，是因为登录和信令走 TCP 443，而实时语音流单独走 UDP 7882。如果主机位于路由器后方，记得把这两个端口都做转发；选用 HTTP-01 时，还要把 TCP 80 指向负责证书验证的 Nginx，以后自动续期仍会用到它。若反向代理和媒体服务分开部署，就让域名指向反代、UDP 7882 指向媒体主机。至于 `18115` 和 `7880`，只供内部通信使用，不需要暴露到公网。

## 2. 从 GitHub 取三个文件 {#files}

先在服务器上安装 [Docker Engine](https://docs.docker.com/engine/install/) 和 [Compose 插件](https://docs.docker.com/compose/install/linux/)，其中 Compose 需要支持[内嵌配置](https://docs.docker.com/reference/compose-file/configs/)的新版本（至少 2.23.1）。接下来除第 5 步取回备份要在自己电脑上配合操作外，其余步骤都在服务器的 root 终端中完成；手机上可以横滑查看长命令，点「复制」会复制整段。

动手下载前，先花十秒钟确认当前终端没有连错 Docker 上下文，也没有残留环境变量干扰，免得把配置发到别的机器上：

```sh
uname -m
docker context inspect -f '{{.Endpoints.docker.Host}}'
env | sed -nE 's/^((DOCKER|COMPOSE|CHIRP)_[[:alnum:]_]+)=.*/\1/p'
```

核对架构为 `x86_64`，Docker 指向本机（通常是 `unix:///var/run/docker.sock`）。如果最后一条命令列出了变量名，先检查它们会不会改写目标主机、项目名或站点地址，确认环境干净后再核对 Docker、Compose 版本以及脚本所需的系统工具：

```sh
docker info >/dev/null && docker compose version
for tool in python3 flock curl sha256sum sha384sum openssl; do
  command -v "$tool" || echo "缺少 $tool"
done
```

确认 Docker 正常运行、Compose 版本达标且每个工具都能找到路径后，运行下一段命令。它会在本机新建 `/data/chirp`，下载[本版编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)、[启动脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh)和[初始化脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)并逐一校验；为防止覆盖旧站，目录若已存在就会直接停下。

<<< @/.vitepress/snippets/get-site.sh

请务必确认**三项校验全部通过**后再继续，不要跳过任何一项。如果下载中途断开，先查看目录内容——只有确认里面全是这次没下完的文件、从未初始化过，才能把目录改名留存再从头下载；一旦看到 `data`、`root-backup` 或 `.initializing`，请先按[初始化中断怎么办](/hosting/maintenance#interrupted)排查。

接着运行 `cd /data/chirp`。如果是从其他部署指南跳过来准备文件的，现在可以回到原页继续；需要走 [DNS 验证](/hosting/dns-01)或接入[已有 Nginx](/hosting/existing-nginx) 时，也从这里切过去即可。留意一下，DNS 验证示例需要能够调用域名服务商 API，并且本机回环端口 8080 处于空闲状态。

## 3. 填好 .env {#config}

下文演示内置 HTTPS 路线。首次启动时，脚本会自动生成站点根密钥和随机备份口令，你现在只需要把基础配置文件准备好。用你顺手的文本编辑器都行，下面以 `vi` 为例：

1. 在服务器运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 填好下方表单，点「复制 .env」，切回编辑器粘贴进去。
3. 按 Esc，输入 `:wq` 并回车保存。

<DeploymentPicker />

域名一栏只填主机名即可，例如 `voice.example.org`，编排会自动拼成 `https://voice.example.org`；语音 IP 则填朋友从外网实际能连到的地址。启动前，顺手复查一遍域名解析、云安全组和主机防火墙是否都已经放行到位。

## 4. 拉镜像，然后一键启动 {#start}

这一步先拉取启用的服务镜像，并核对 Chirp 镜像摘要。按本页配置，拉下来的应当是对应版本的 `app`、LiveKit `v1.14.1`，以及内置 HTTPS 所用的 SWAG 镜像。虽然仓库根目录的编排默认指向 `latest`，但这里特意把版本号钉死了，避免上线时意外拉到未验证的构建。

<<< @/.vitepress/snippets/pull.sh

**看到最后一行版本信息再启动**——输出里应当包含 `2027.1.1.B1-beta`、`"protocol":6`、`"schema":102` 和 `chirp-room-security-v1`。

如果没看到版本信息，先停下来别硬跑。对照 `.env`、[镜像标签和摘要](https://hub.docker.com/r/youzifeile/chirp-server/tags)以及 [GitHub 发版记录](https://github.com/YouZiFeiLe/Chirp/releases)查明原因——镜像推送和 Release 页面有时不在同一天上线。拉不到这一版或摘要对不上时，千万别顺手改回 `latest`，也不要跳过摘要校验。

确认无误后，正式启动站点：

<<< @/.vitepress/snippets/start.sh

耐心等待 `app`、`livekit` 和 `nginx` 都变成 `healthy`，Compose 在最后一步最长会等 600 秒让服务就绪。只要终端出现「请立即备份」就**立刻转到第 5 步**去取走密钥。即便启动最终报错或超时，初始化也可能早已完成并写下了站点数据——先检查有没有生成备份，再去查[启动排错](/hosting/troubleshooting#startup)。

## 5. 先取走根备份 {#backup}

站点根密钥负责签发每年的在线证书，明年换证还要靠它。建站刚完成时，加密根文件和解锁口令暂时都躺在服务器上的同一个目录里——谁同时拿到这两份文件，谁就能以你的站点根身份签发证书。所以趁早把它们请出服务器，先在**服务器**上记下两行校验值；如果命令提示存在 `.initializing`，先按[初始化中断](/hosting/maintenance#interrupted)处理。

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

接下来，通过你平时信任的安全管理通道，把 `/data/chirp/root-backup/` 下的 `server-root.chirproot` 和 `root-password.txt` 取回可信电脑。这个目录刻意限制为仅 root 可读，普通账号直接用 SFTP 看不到属于正常现象。

::: details 平时用普通账号登录，再用 sudo，怎么取回备份？
如果你已经核实过 SSH 主机指纹，并且当前账号**已有权限**免密用 `sudo -n` 读取这两个文件，可以在**自己电脑**的 macOS 或 Linux 终端里运行下面一段。把 `admin@voice.example.org` 换成你平时用的账号和主机（或 SSH 别名），同时确认本机主目录没有开启云盘自动同步。

<<< @/.vitepress/snippets/fetch-backup.sh

文件会落在本机新建的 `~/chirp-handoff/` 中且仅本人可读；为防止覆盖，目录已存在时命令会直接停止。若上次传输中断，先留好服务器原件，确认本机目录里只装着那次失败的临时文件后，在原地给它改个私有目录名再重试；全部核对通过后，顺手把失败副本一并清理掉。

如果 `sudo` 需要交互输入密码，请改用已有的、支持管理员权限的文件传输工具——切勿为此开放远程 root 登录、放宽目录权限，也别把口令直接粘进命令行。
:::

取回本机后，按顺序做完三件事再继续：

1. **逐行核对校验值**——两个文件在本机算出来的 SHA-256 必须和服务器上完全一致。上方脚本会自动打印结果，手动核对时 Linux 用 `sha256sum`，macOS 用 `shasum -a 256`。只要传输失败或校验值对不上，就保留服务器原件，查明原因后再重取。
2. **把两份文件分开保管**——加密根备份存进离线介质，口令单独放进密码保管库，同时确认日后能各自顺利取回。
3. 务必在**核对通过**后再手动删除服务器上的这两个临时文件和空的 `root-backup` 目录，并清理电脑上的临时副本，但要保留 `data/keys`。如果云服务器做过磁盘快照，也顺手检查一下快照里有没有把这两个文件一起拍进去。

接着回到**服务器的 root 终端**里，把本次签发的代次、到期日和委托摘要记到服务器之外的地方。新站从第 1 代起步，建议现在就在日历里设一个到期前一个月的提醒。

```sh
cd /data/chirp && openssl x509 -inform DER -in data/keys/1/online.der -noout -dates
cd /data/chirp && sha384sum data/keys/1/delegation.cose
```

**先确认公网入口能通再发邀请**——如果你接入的是自己的 Nginx，现在回到[检查两个服务](/hosting/existing-nginx#ready)完成反代配置；如果内置 HTTPS 还没就绪，按所选验证方式检查 [HTTP-01](/hosting/http-01#renew) 或 [DNS-01](/hosting/dns-01#ready)。确认三项服务都已健康后，进入最后一步。

## 6. 拿到邀请，开通管理员 {#next}

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

输出的第一行是连接码，下方跟着对应的二维码。先把这份邀请留给自己用，顺手另存一份作为站点身份底档；接下来去[从外网检查入口、注册并批准第一个账号](/hosting/verification)。等你用管理员账号顺利登录后，再把同一份邀请发给朋友。

::: tip 为什么还要每年换证？
自动续期只管域名的 HTTPS 证书；Chirp 内部另有一张在线证书，专门用来让客户端认出并信任你的站点，而它需要用你刚收好的那份离线根备份来签发。[收藏每年换证的命令](/hosting/renewal)
:::

想进一步了解日常运维细节，可以继续看[网络与命令速查](/hosting/operations)或[从源码构建](/hosting/manual#build)。
