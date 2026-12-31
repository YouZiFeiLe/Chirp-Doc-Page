---
createdAt: '2026-12-31T19:01:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "在可信 Linux 电脑上离线初始化新站并只向服务器传输在线数据，或从指定 GitHub 提交自行构建镜像，涵盖文件交接、口令保管与启动流程。"
---

<script setup>
import SiteHandoff from '../.vitepress/theme/components/SiteHandoff.vue'
</script>

# 离线初始化与源码部署

如果只是想尽快拉起站点和朋友通话，按[快速部署](/hosting/)直接在服务器上初始化就足够了。本页介绍的两条进阶路线，各自针对不同的信任边界：

- [在可信电脑上初始化](#offline)，让站点根备份和口令从诞生那一刻起就不接触服务器。
- [自己构建镜像](#build)，确切掌握线上跑的程序来自哪一次源码提交。

两条路线都默认从**全新的空站**起步；已有站点需要升级或迁移，请看[维护与迁机](/hosting/maintenance)。

## 安全建议，在可信电脑上初始化 {#offline}

准备一台可信的 Linux x86_64 电脑、一块支持 Unix 权限且能可靠同步落盘的离线介质，以及目标部署服务器。下面示例假设两端都使用本机 Docker、标准用户映射和 root 终端。

<SiteHandoff />

**这套流程解决的是首次签发的隔离问题。** 服务器虽然只拿到在线数据，但运行期间仍需持有在线私钥和 LiveKit 凭据。到了明年换证时，你仍会用到站点根备份与口令；由于[换证工具](/hosting/renewal#rotate)必须在原部署主机上执行并检查已停止的 `app` 容器，只留有初始数据的离线电脑并不掌握站点的最新状态，不能拿来直接续期。

### 1. 服务器只准备配置和镜像 {#prepare}

在服务器上按[快速部署](/hosting/#files)下载三个文件，并根据入口方案保存好 `.env`。使用内置 HTTPS 时，先走完对应的 [HTTP-01](/hosting/http-01) 或 [DNS-01](/hosting/dns-01) 前置准备；接入[现有 Nginx](/hosting/existing-nginx#start) 则只需要两个服务。

**拉取并核对完镜像就停下，不要运行 `sh deploy/start.sh`。** 此时服务器上还没有你的站点数据，一旦执行脚本就会另建一个毫无关联的新站。顺手记下完整的公开地址（例如 `https://voice.example.org`，使用非标准端口时也一并带上）。

### 2. 在可信电脑上生成站点 {#create}

动手前先确认满足[电脑、介质与权限要求](#offline)，且两端都装有 GNU tar。断网之前，顺便确认可信电脑装有 Python 3，且其 SQLite 支持 STRICT 表和 WAL——万一中途出错，要用它来排查进度。在可信电脑上拉取并核对同版镜像，确认最后一行同时包含 `2027.1.1.B1-beta` 和 `"schema":102` 后，就可以断开网络。

<<< @/.vitepress/snippets/offline-image.sh

将私密离线介质挂载到 `/mnt/chirp-offline`。只修改下方 `origin=` 后面的地址，保留后面的示例地址防护检查；地址须与上一步记下的完整公开地址一致，不要带路径、查询串或末尾斜杠，同时确认两台机器的系统时钟准确。命令只会新建 `/root/chirp-first` 和介质上的 `site/`，只要任一目录已经存在就会主动中止。

<<< @/.vitepress/snippets/offline-init.sh

按提示两次输入同一个强口令。口令长度按 UTF-8 **字节**计算，范围在 16 至 1024 字节之间，输入时不会回显；切勿把口令放进 `.env`、启动参数或命令历史。

等初始化容器完全退出后先别急着拔介质，按输出结果处理：

- **看到 `Initialized` 和 `OK`**　核实介质上的 `site/server-root.chirproot` 已落盘，另存一份受保护的离线副本，并**将口令单独保管**。
- **中途报错**　先原样保留两处目录，对照下方说明查明进度再决定下一步。

::: details 失败时，怎么判断有没有建成站？
先核对挂载点和目录路径；查库时遇到报错本身，并不能证明站点为空。

1. 如果确认这是一个尚未使用的新站，而且进程在打开数据库之前就已退出（例如两次输入的口令不一致），请检查 `/root/chirp-first/data/` 和介质上的 `site/`。只有在两处都完全没有站点材料的情况下，才把这次新建的 `/root/chirp-first/` 和 `site/` 移到私密位置留存，然后从[第 2 步](#create)重新开始。
2. 只要已经生成数据库或进度不明，就绝不要再跑 `init`。在可信电脑上执行[只读数据库检查](/hosting/maintenance#readonly-db-check)（把命令中的 `cd /data/chirp` 换成 `cd /root/chirp-first`）。若已有第 1 代记录，逐一核对站点地址、根备份、在线材料和媒体凭据，确认完整后再继续；若没有实例记录，则参照[初始化中断](/hosting/maintenance#interrupted)核对本次生成的文件。离线流程没有自动建站那套暂存目录，两边的原始材料都要完整留好。
:::

确认没有任何进程仍在占用介质，退出介质所在目录，卸载成功后再拔出设备。务必确认站点已完整建成，再进入第 3 步。

```sh
umount /mnt/chirp-offline
```

### 3. 只把在线数据交给服务器 {#transfer}

在可信电脑上打包在线数据，并记下输出的 SHA-256 摘要，下一步要在服务器上逐字比对。

<<< @/.vitepress/snippets/offline-bundle.sh

通过已验证过对端身份的加密通道，将可信电脑上的 `/root/chirp-first/site-data.tar` 传到服务器的 `/root/site-data.tar`（目标路径已有同名文件时立刻停下排查）。整个过程不需要开放远程 root 登录。

::: details 普通 SSH 账号不能直接写 /root，怎么办？
1. 用平时使用的管理账号登录服务器，运行 `mkdir -m 700 "$HOME/chirp-transfer"`；若目录已存在，先确认用途，避免误覆盖。
2. 在可信电脑上通过已核验主机指纹的 SSH 通道将归档传进该目录（下方为示例，请替换为实际账号与主机名）：

```sh
scp -o StrictHostKeyChecking=yes /root/chirp-first/site-data.tar \
  admin@voice.example.org:chirp-transfer/site-data.tar
```

3. 回到服务器的普通账号终端，借助已有的 sudo 权限将归档安装到目标位置并计算摘要：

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

把结果与可信电脑上的摘要逐字比对。确认一致后，再清理普通账号下的暂存副本；只要出错或摘要对不上，先保留原件并查明原因。
:::

回到服务器的 root 终端，收紧文件权限并再次核对摘要：

```sh
chmod 600 /root/site-data.tar
sha256sum /root/site-data.tar
```

确认**归档来源可信、两端摘要完全一致且域名与端口与签发时分毫不差**后再在空的部署目录里解包。动手前确认服务器上没有同名项目、遗留容器或残留卷，暂停其他部署任务并确认 `flock` 可用。下面这段命令会从解包到启动全程持有部署锁，直接使用提前准备好的镜像，并在就绪后打印站点邀请和二维码。

<<< @/.vitepress/snippets/offline-up.sh

如果解包已经完成但启动阶段超时，请**不要再次解包或重新初始化**。先在 `/data/chirp` 运行 `docker compose ps -a`，并按[启动排错](/hosting/troubleshooting#startup)检查日志；确认没有并发部署和中断标记、数据完整且配置无误后，在原目录[仅启动服务](/hosting/maintenance#start-restored)，再[提取邀请](/hosting/verification#invite)。

把首次邀请中的 `sid`、`root` 和完整地址记到站外，并一并记录[第 1 代委托摘要与有效期](/hosting/renewal#dates)。离线签发生成的根备份由 UID 65532 写出；日后使用换证工具时，请按工具要求准备一份归属 root、权限 `0600` 的受控副本，把离线原件妥善留在原处。

接入已有 Nginx 的站点，接下来去[配置代理](/hosting/existing-nginx#proxy)；随后[检查外网入口并开通首位管理员](/hosting/verification#compare-discovery)。一切就绪后，给新站做一份[完整备份](/hosting/maintenance#backup-and-check)，并清点清理可信电脑与服务器上的临时副本——别忘了归档里同样包含私钥，须按敏感资料妥善处置。

## 从指定提交构建 {#build}

在一个干净的构建目录里准备好 Git、Docker 和 Buildx，并确保网络能够访问 GitHub、Go 依赖、基础镜像与 Alpine 软件源。站点数据、离线介质和口令都应留在构建上下文之外。

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-beta-src &&
  cd chirp-beta-src &&
  git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  git status --short &&
  docker buildx version
```

确认分支切换成功且 `git status --short` 没有任何输出。接下来的[构建文件](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)会自动运行 Go 短测试与 `go vet`，命令也会把仓库里的 `VERSION` 传给构建器；如果省略该构建参数，哪怕改了镜像标签，程序内部仍会报告 `0.14.0-dev`。

<<< @/.vitepress/snippets/build-app.sh

记下生成的镜像 ID 和源码提交号。如果是异机构建，用 `docker image save` 和 `docker image load` 把镜像送到部署机，并核对两端 ID 一致。自建镜像拥有独立的摘要，无法套用成品镜像的摘要检查。

### 想继续用快速部署的配置 {#local-image}

1. 在部署机上按[快速部署](/hosting/#files)准备好三个文件并照常生成 `.env`，然后把里面的 `CHIRP_IMAGE` **替换为** `CHIRP_IMAGE=chirp-local:2027.1.1.B1-beta`。
2. 在 `/data/chirp` 运行 `docker compose config --images`，确认本地镜像名、LiveKit 以及所选 HTTPS 服务都正确无误，再用 <code v-pre>docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta</code> 核对镜像 ID。
3. 跳过成品镜像的拉取命令；确认这是新站且自建镜像已经导入本机后，直接执行 `sh deploy/start.sh`。它只会补拉缺少的其他镜像并在服务器上完成初始化，完成后立刻[取走根备份](/hosting/#backup)。

### 仓库里为什么还有一份编排 {#source-compose}

[`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) 面向需要自定义构建、单独调整 LiveKit 配置以及外接反向代理的场景。它与根目录编排的默认项目名都叫 `chirp`，在同一台主机上只能二选一，以免互相覆盖。

::: details 使用 deploy 目录的源码配置
**这是另一套独立部署方案，已经走完上一种路线时请跳过。** 请在部署机上以 root 操作，准备好同一提交的完整干净源码，以及 Compose、Buildx、Python 3 和 `flock`。进入该服务器的仓库根目录——下面的脚本会在本机重新构建应用并在服务器上初始化，不会沿用上一步的镜像成品。如果配置文件已存在，先停下来核对。站点持久数据会存放在当前源码树的 `deploy/data/` 下，长期使用时务必将其纳入备份，切勿通过删除或重置工作树来升级。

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

确认以上命令全部成功且当前位于 `deploy/` 目录。把 `.env` 中的 `CHIRP_PUBLIC_ORIGIN` 设为长期使用的完整 HTTPS 地址。**切勿把媒体公网 IP 填进 `CHIRP_HTTP_PUBLISH_IP`。** 同机直接运行 Nginx 时保留 `127.0.0.1`；反代在另一台主机时，只绑定受保护的私网地址，并限制明文 TCP 18115 仅允许该反代访问（详见[按代理位置选择上游](/hosting/existing-nginx#upstream)）。

媒体主机的公网 IPv4 填进 `livekit.yaml` 的 `rtc.node_ip`，`bind_addresses` 保持 `0.0.0.0`，并确认外网可以通过 UDP 7882 抵达该主机。最后调整权限，确保文件对 UID 65532 可读并启动：

```sh
chown 65532:65532 livekit.yaml &&
  chmod 600 livekit.yaml .env &&
  docker compose config -q && sh start.sh
```

这条路径下的 `start.sh` 会执行 `docker compose build app` 并沿用 Dockerfile 的默认版本参数；此外它会额外挂载独立的 `attachments` 卷，且 LiveKit 不带快速部署那项健康检查。

**之后涉及的所有停机、交接、备份与检查命令（包括脚本里的 `cd /data/chirp`），都要替换成这台服务器上 `deploy/` 的实际绝对路径。**

按[根备份交接流程](/hosting/#backup)核对、分开保管并移除服务器上的交接文件及空目录（这里对应 `deploy/root-backup/`）。交接完成后回到这里，直接去配置[外接代理](/hosting/existing-nginx#proxy)，再[生成邀请](/hosting/verification#invite)。

日后备份时同样要进入这台机器的 `deploy/` 目录，并把[备份脚本](/hosting/maintenance#backup-and-check)里 `tar` 的文件列表改为 `.env compose.yaml start.sh site.sh livekit.yaml data`，同时另行留存镜像、代理配置和源码提交记录。
:::
