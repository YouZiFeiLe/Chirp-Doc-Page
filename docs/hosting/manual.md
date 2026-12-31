---
createdAt: '2026-12-31T19:01:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "新站可以在自己的 Linux 电脑上初始化，只把在线数据交给服务器。也可以从指定的 GitHub 提交构建镜像。两种方式的文件、口令、挂载和启动步骤。"
---

<script setup>
import SiteHandoff from '../.vitepress/theme/components/SiteHandoff.vue'
</script>

# 离线初始化与源码部署

如果只想尽快和朋友通话，按[快速部署](/hosting/)在服务器上初始化就好。下面两个选择解决不同的问题。

- [在可信电脑上初始化](#offline)，让站点根备份和口令从一开始就由自己保管。
- [自己构建镜像](#build)，知道跑的程序具体来自哪一次提交。

以下两条路线都从**空的新站**开始。已有站点请看[升级或迁机](/hosting/maintenance)。

## 安全建议，在可信电脑上初始化 {#offline}

准备一台可信的 Linux x86_64 电脑、一块能保留 Unix 权限并支持同步写入的离线介质，以及部署用的服务器。示例假设两端都用本机 Docker、标准用户映射和 root 终端。

<SiteHandoff />

**这里解决的是首次签发。** 服务器只接收在线数据，仍会持有在线私钥和 LiveKit 凭据。明年换证要使用站点根备份和口令。[换证工具](/hosting/renewal#rotate)要求在原部署主机上运行，并检查已经停止的 `app` 容器。仅保留初始数据的电脑没有站点的最新状态，不能拿来直接续期。

### 1. 服务器只准备配置和镜像 {#prepare}

按[快速部署](/hosting/#files)下载三个文件，根据自己的入口保存 `.env`。用内置 HTTPS 时还要完成对应的 [HTTP-01](/hosting/http-01) 或 [DNS-01](/hosting/dns-01) 准备。用[现有 Nginx](/hosting/existing-nginx#start) 时只需两个服务。

**做到拉取、检查镜像这一步就停。** 别跑 `sh deploy/start.sh`。此时服务器上还没有你的站点数据，运行它会建另一个新站。记下完整的公开地址，例如 `https://voice.example.org`，非标准端口也要写上。

### 2. 在可信电脑上生成站点 {#create}

请先核对[电脑、介质和权限要求](#offline)，两端都要有 GNU tar。在断网前确认可信电脑有 Python 3，配套的 SQLite 支持 STRICT 表和 WAL，万一中断可以检查进度。在可信电脑上拉取并核对同版镜像。确认最后一行含 `2027.1.1.B1-beta` 和 `"schema":102`，然后可以断开网络。

<<< @/.vitepress/snippets/offline-image.sh

将私密介质挂到 `/mnt/chirp-offline`。只改下方 `origin=` 后的值，保留后面的示例地址检查。请填上一步记下的完整地址，不带路径、查询串或末尾斜杠。确认两台机器的时钟准确。命令只新建 `/root/chirp-first` 和介质上的 `site/`，任一目录已存在就停下。

<<< @/.vitepress/snippets/offline-init.sh

在提示处两次输入同一个强口令。长度按 UTF-8 **字节**计算，允许 16 至 1024 字节。输入时不会回显。不要把口令放进 `.env`、启动参数或命令历史。

先确认初始化容器已经退出，**介质先别拔**。

- **看到 `Initialized` 和 `OK`**　确认介质上的 `site/server-root.chirproot` 已保存，另存一份受保护的离线副本，**口令单独保管**。
- **中途报错**　先保留两处目录，按下方说明核对，查清进度再继续。

::: details 失败时，怎么判断有没有建成站？
先检查挂载和路径。查库报错本身不能证明站点为空。

1. 若是从未使用的新站，且确认在开库前就停止了（例如两次口令不一致），检查 `/root/chirp-first/data/` 和介质上的 `site/`。只有两处都没有任何站点材料，才能把本次新建的 `/root/chirp-first/` 和 `site/` 移到私密位置保留，再从[第 2 步](#create)重来。
2. 如果有数据库或进度不明，别再执行 `init`。在可信电脑上[只读检查数据库](/hosting/maintenance#readonly-db-check)，把 `cd /data/chirp` 改为 `cd /root/chirp-first`。已有第 1 代记录，核对站点地址、根备份、在线材料和媒体凭据，确认完整再继续。没有实例记录，请按[初始化中断](/hosting/maintenance#interrupted)核对这一次的文件。这里没有自动建站的暂存目录，两边的材料都要留好。
:::

确认没有任务还在使用介质，退出介质目录，卸载成功后才拔出。只有确认站点已建成，才继续第 3 步。

```sh
umount /mnt/chirp-offline
```

### 3. 只把在线数据交给服务器 {#transfer}

在可信电脑上打包。记下输出的 SHA-256，下一步要在服务器上比对。

<<< @/.vitepress/snippets/offline-bundle.sh

通过已验证对端身份的加密通道，把可信电脑的 `/root/chirp-first/site-data.tar` 送到服务器。目标是 `/root/site-data.tar`，已有同名文件时停下检查。无需开放远程 root 登录。

::: details 普通 SSH 账号不能直接写 /root，怎么办？
1. 用已有管理账号登录服务器，运行 `mkdir -m 700 "$HOME/chirp-transfer"`。如已存在，先查清用途，避免覆盖。
2. 在可信电脑上用已核实主机身份的 SSH 通道把归档送进刚建的目录。下面是示例，请替换账号和主机名。

```sh
scp -o StrictHostKeyChecking=yes /root/chirp-first/site-data.tar \
  admin@voice.example.org:chirp-transfer/site-data.tar
```

3. 回到服务器的普通账号终端，使用已有的 sudo 权限，把归档放到目标位置。

```sh
(
  set -eu
  cd "$HOME/chirp-transfer"
  test -f site-data.tar && test ! -L site-data.tar || exit 1
  test -s site-data.tar
  sudo test ! -e /root/site-data.tar
  sudo test ! -L /root/site-data.tar
  sudo install -o root -g root -m 0600 site-data.tar /root/site-data.tar
  sudo sha256sum /root/site-data.tar
)
```

和可信电脑上的摘要逐字比对。匹配后，清理该账号下的暂存副本。失败或对不上，保留原件，先查明原因。
:::

回到服务器 root 终端，限制读取权限并再次核对。

```sh
chmod 600 /root/site-data.tar
sha256sum /root/site-data.tar
```

**只有来源可信、两边摘要相同、域名和端口与签发时一致**，才在空部署目录里解包。确认没有同名项目、遗留容器或数据卷。暂停其他部署任务，确认 `flock` 可用。下面从解包到启动都持有部署锁，直接使用准备好的镜像，启动后会显示邀请和二维码。

<<< @/.vitepress/snippets/offline-up.sh

如果已经解包但启动超时，**不要再次解包或初始化**。先在 `/data/chirp` 查看 `docker compose ps -a`，按[启动排错](/hosting/troubleshooting#startup)检查日志。确认没有并行部署和中断标记、数据完整、配置正确后，再在原目录[只启动服务](/hosting/maintenance#start-restored)，然后[取邀请](/hosting/verification#invite)。

把首次邀请中的 `sid`、`root` 和完整地址记到站外，并记录[第 1 代委托摘要和有效期](/hosting/renewal#dates)。这份根备份由 UID 65532 写出。以后用换证工具时，请按工具要求使用 root 持有、权限为 `0600` 的受控副本，保留离线原件。

已有 Nginx 的站点接着[配置代理](/hosting/existing-nginx#proxy)。随后[检查外部入口并开通管理员](/hosting/verification#compare-discovery)。做一份[完整备份](/hosting/maintenance#backup-and-check)，清点电脑和服务器上的临时副本。归档里也有私钥，请按敏感资料处理。

## 从指定提交构建 {#build}

在干净的构建目录使用 Git、Docker 和 Buildx。需要能访问 GitHub、Go 依赖、基础镜像和 Alpine 软件源。数据、离线介质和口令都留在构建目录之外。

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-beta-src &&
  cd chirp-beta-src &&
  git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  git status --short &&
  docker buildx version
```

确认切换成功，`git status --short` 没有输出。下方的[构建文件](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)会运行 Go 短测试和 `go vet`。命令把仓库中的 `VERSION` 传给构建器。省略该参数时，程序会报告 `0.14.0-dev`，只改镜像标签不会改变程序版本。

<<< @/.vitepress/snippets/build-app.sh

记录镜像 ID 和提交号。异机构建时，用 `docker image save` 和 `docker image load` 把镜像送到部署机，核对两端 ID 相同。自建镜像有自己的摘要，不能套用上面成品镜像的摘要检查。

### 想继续用快速部署的配置 {#local-image}

1. 在部署机按[快速部署](/hosting/#files)准备三个文件。照常生成 `.env`，把其中 `CHIRP_IMAGE` **替换为** `CHIRP_IMAGE=chirp-local:2027.1.1.B1-beta`。
2. 在 `/data/chirp` 运行 `docker compose config --images`，确认本地镜像名、LiveKit 和选用的 HTTPS 服务正确。用 <code v-pre>docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta</code> 核对镜像 ID。
3. 跳过成品镜像的拉取命令。确认是新站且构建的镜像已在本机，再执行 `sh deploy/start.sh`。它只拉缺少的镜像，并在服务器上初始化。随后立即[取走根备份](/hosting/#backup)。

### 仓库里为什么还有一份编排 {#source-compose}

[`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) 面向需要自定义构建、单独配置 LiveKit 和外接代理的部署。它与根目录编排默认都叫 `chirp`。请选择其中一份，避免在同一主机上互相覆盖。

::: details 使用 deploy 目录的源码配置
**这是另一种部署方案，完成上一种后请跳过。** 在部署机上用 root 操作，准备同一提交的完整干净源码、Compose、Buildx、Python 3 和 `flock`。进入这台服务器的仓库根目录。下面的脚本会在本机重新构建应用并在服务器上初始化，不会沿用上一步的成品。配置文件已存在时先停下核对。数据会放在当前源码树的 `deploy/data/`。长期使用时须将持久数据纳入备份，不能通过删除或重置工作树来升级。

```sh
test "$(git rev-parse HEAD)" = 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  changes=$(git status --porcelain) && test -z "$changes" &&
  test -f deploy/compose.yaml &&
  test ! -e deploy/.env && test ! -L deploy/.env &&
  test ! -e deploy/livekit.yaml && test ! -L deploy/livekit.yaml &&
  cd deploy &&
  cp -n .env.example .env &&
  cp -n livekit.yaml.example livekit.yaml
```

确认上一步全部成功，当前目录是 `deploy/`。把 `.env` 的 `CHIRP_PUBLIC_ORIGIN` 设为长期使用的完整 HTTPS 地址。**不要把媒体公网 IP 填进 `CHIRP_HTTP_PUBLISH_IP`。** 同机直接运行 Nginx，保留 `127.0.0.1`。反代在另一台主机时，只绑定受保护的私网地址，明文 TCP 18115 仅允许反代访问。[按代理位置选择上游](/hosting/existing-nginx#upstream)

媒体主机的公网 IPv4 填在 `livekit.yaml` 的 `rtc.node_ip`，`bind_addresses` 保持 `0.0.0.0`。确认外网能通过 UDP 7882 访问。文件须让 UID 65532 可读。

```sh
chown 65532:65532 livekit.yaml &&
  chmod 600 livekit.yaml .env &&
  docker compose config -q && sh start.sh
```

这条路径的 `start.sh` 会执行 `docker compose build app`，采用 Dockerfile 的默认版本参数。它额外挂载独立的 `attachments` 卷，LiveKit 没有快速部署那项健康检查。

**下面所有停机、交接、备份和检查命令，包括脚本里面的 `cd /data/chirp`，都要改用服务器上 `deploy/` 的实际绝对路径。**

按[根备份交接流程](/hosting/#backup)核对、分开保管并移除服务器上的交接文件和空目录。这里对应 `deploy/root-backup/`。交接后回到这里，直接配置[外接代理](/hosting/existing-nginx#proxy)，然后[生成邀请](/hosting/verification#invite)。

备份时也要进入这台机器的 `deploy/`。把[备份脚本](/hosting/maintenance#backup-and-check)里 `tar` 的文件列表改成 `.env compose.yaml start.sh site.sh livekit.yaml data`。另存镜像、代理设置和源码提交。
:::
