---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:27:24+08:00'
description: "已有 Chirp 站点怎样升级到 Beta，如何停机备份、检查 SQLite、判断初始化中断，以及迁机前怎样核对签发、撤销和好友记录。"
---

# 升级、备份与迁机

[从 12 月 24 日版升级](#upgrade) · [只做备份](#backup-and-check) · [初始化中断](#interrupted) · [迁机或恢复](#restore)

**如果是突然断电、找不到数据盘，或者邀请链接变了，先别重启。** 隔离外部访问，暂停自动发布，停止 `app` 和其他写入进程。保留整个站点目录，包括数据库旁的 `-wal` 文件。先弄清原来的数据在哪里。空挂载点看上去也像一台新服务器。

## 从源码预览版升级到 Beta {#upgrade}

以下操作适用于用 GitHub **根目录编排**手工管理的站点，示例目录是 `/data/chirp`。如果你用的是源码目录下的 `deploy/compose.yaml`，请从[源码构建](/hosting/manual#build)准备新镜像，按实际挂载做同样的备份和验收。自动发布的站点应修改发布源里的配置，避免下次被覆盖。

[12 月 24 日预览版](/changelog/2026-12-24-v6-room-security)和这次 Beta 都用协议 `6`、`chirp-room-security-v1` 和数据库格式 `102`。旧网关没有把客户端类型转给 LiveKit，个别过渡版本还会拒绝新类型。**先升级服务器和 LiveKit，验收后再通知成员更新。** 数据库为 `101` 的站点无法按此流程升级。不要直接改库里的格式号。

### 1. 记录原站，安排停机 {#stop}

先看[容器和挂载](/hosting/verification#mounts)，确认是你要更新的那一套。记下镜像 ID、地址、站点 ID、根指纹和签发记录。请用服务器本机的 Docker 和干净的 root 终端。下文假定项目名为 `chirp`，只用一份 `compose.yaml`。检查终端里是否导出了 `DOCKER_*`、`COMPOSE_*` 或 `CHIRP_*` 变量，避免选错主机、项目或镜像。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml ps -a &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp version &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp invite
```

**先确认部署由谁管理。** 有 `.image.env` 时，请先找出管理镜像的发布系统，回到那里安排停机和重启。本页的手动启动命令会在这里停止。

**准备升级？先展开下面的检查，记下每个目标镜像名和完整 ID 再停机。** 只做备份或迁机时，跳过这项镜像检查。

::: details 升级前先在原服务器检查（Linux x86-64）
用当前站点的 root 终端执行。看到 `STOP` 或任何报错就停下。若发现初始化或换证中断标记，先保留现场，按[中断处理](#interrupted-ops)排查。

<<< @/.vitepress/snippets/upgrade-pull.sh

它会拉取应用、LiveKit 和当前启用的内置代理，核对 Chirp 摘要，在不挂载站点数据的临时容器里读版本。请确认版本为 `2027.1.1.B1-beta`，服务齐全，最后显示 `OK`。**记下每个目标镜像的名称和完整 ID。** 如果拉取或校验失败，保留原配置和服务，等目标镜像可用后再试，不要改用 `latest`。
:::

`version` 显示程序要求的格式，实际数据库还要单独检查。在客户端[开启维护](/hosting/admin-console#maintenance)，等大家离房、收完文件、结束配对。限制公网访问，只留下管理和测试设备。维护模式本身不会把整个站点关掉。

下一段只停止 `app`。手机上可以横滑查看完整命令。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

等 `app` 退出，确认没有其他写入者，再做下面的备份。**普通升级不需要解开站点根备份，也不用重新初始化。**

### 2. 备份并核对 {#backup-and-check}

只来做备份的管理员，请先[停写](#stop)。用 `df -h /root /data/chirp` 确认空间足够。下面的命令需要 GNU tar、`flock`、快速部署的文件和原容器。备份会放在仅限自己访问的临时目录 `/root/chirp-backup.随机后缀`。

如果另一个部署任务持有锁，等它结束。看到 `STOP` 时不要强行备份或删除标记，先查[中断原因](#interrupted-ops)。

<<< @/.vitepress/snippets/sites-backup.sh

看到两行 `OK` 和目录名后，按[下一节](#readonly-db-check)核对原站。把未加密的归档文件 `site.tar`、`image-id`、校验清单和核对记录一起加密，移到站外，限制读取。用受信副本重新校验并演练恢复。确认可用后，再处置机器上的临时副本。

- 这份归档含 `.env`、编排、两个脚本和整份 `data/`，包括数据库、配套 WAL、在线私钥和 `livekit.keys`。不要只复制运行中的 `chirp.db`，也不要把不同时点的文件拼在一起。
- **还要另存**反向代理配置、证书、启用内置 HTTPS 时的 `secrets/swag/`，以及任何自定义文件和服务镜像摘要。涉及其他写入者时，先让对应服务停止写入。备份里的 DNS 令牌和在线私钥都要限制访问。换证后清点每一份退役私钥。
- `image-id` 保存的是应用镜像的本机 ID。跨机还需要能拉取的仓库名和摘要。只有本地构建的镜像要用 `docker image save` 另存，目标机用 `docker image load` 导入，核对镜像 ID 与 `docker compose -p chirp -f compose.yaml config --images` 指向的镜像。
- `server-root.chirproot` 和口令应分开保管。它们能恢复签发能力，不能复原站点数据。成员的 `.chirpkey` 只用于[个人账号恢复](/guide/devices#recover)。日志和临时附件也不能重建聊天记录。

#### 只读检查数据库 {#readonly-db-check}

下面先复制主库和存在的 WAL，再对临时副本执行完整性和外键检查。需要 Python 3，配套的 SQLite 要支持 STRICT 表和 WAL。请使用可信的本机临时目录，预留复制数据库所需的空间。目录有符号链接、遗留回滚日志，或仍有进程写入时先停下排查。

::: details 展开检查命令
<<< @/.vitepress/snippets/check-db.sh
:::

应看到 `schema 102` 和本站记录。把连接码里的 `origin` 做 URL 解码后与地址比较，`sid` 和 `root` 则逐字比较。再对照站外记录核对 `generation` 和当代 `delegation.cose` 的 SHA-384。`data/keys/` 中应只有当前代保留 `online.key`。数据库检查通过不代表签发历史完整。

**检查通过也可能还没完成签发。** 看到 `NOTICE` 时，先保留标记和整个站点目录，保持停机。`.initializing` 请查[首次初始化](#interrupted)，`.renew-incomplete` 请查[上次换证的进度](/hosting/renewal#interrupted)。不要把有中断标记的目录当成可恢复的备份。

**本次只做备份？** 核对记录，确认没有中断标记或其他写入者，按下方说明启动原站，然后[验收并开放](#reopen)。迁机和换证期间请让原站保持停机。

::: details 只恢复运行，沿用原容器
先确认所有原容器、挂载和配置都没变。命令不会创建缺失的容器。若提示 `STOP · .deploy.lock`，等正在执行的任务结束。其他中断标记按[上方说明](#readonly-db-check)处理。

<<< @/.vitepress/snippets/backup-start.sh
:::

**正在换证？** 核对期间保持停机。记录有疑问时，先[查明数据库有没有切换到新一代](/hosting/renewal#interrupted)。

- **原容器仍在，还没开始签发**　回到[换证工具](/hosting/renewal#rotate)或[手动签发](/hosting/renewal#manual)，继续刚才的步骤。
- **原容器仍在，数据库已切换到新一代，旧私钥已清理**　核对并[备份新一代](/hosting/renewal#restart)。这份备份也做完了，就[启动原容器](/hosting/renewal#resume)。
- **缺少部分或全部原容器**　回到[隔离恢复](#missing)。恢复副本完整、历史已核实，且数据库已切换、旧私钥已清理时，从[核对新一代](#after-issuance)继续。

### 3. 更新两处版本 {#images}

在[这两个版本的官方编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)之间，根目录 `compose.yaml` 改动的是 LiveKit 镜像。保留原站的域名、IP、挂载和证书配置。用编辑器修改下面两处。

| 文件 | 修改后的内容 |
| --- | --- |
| `.env` | `CHIRP_IMAGE=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta` |
| `compose.yaml` 中 `livekit` 的 `image` | `image: docker.io/livekit/livekit-server:v1.14.1` |

下面只查本机，不会在停机时再去拉镜像。核对 Chirp 的摘要和版本，逐行比较停机前记下的目标镜像名和 ID。**全部吻合，且最后显示 `OK`，才继续启动。**

<<< @/.vitepress/snippets/upgrade-check.sh

若核对失败且尚未运行 `up`，可以先恢复原来的 `.env` 和 `compose.yaml`。确认原容器齐全、挂载没变、没有中断标记，也没开始换证，再按[只做备份后的启动步骤](#readonly-db-check)启动原容器并验收。

若还替换了单文件挂载，例如 `livekit.keys`，在 `up` 后加 `--force-recreate`，让两端重新挂载。不要让新旧两个站点同时运行。

<<< @/.vitepress/snippets/upgrade-up.sh

### 4. 验收并开放 {#reopen}

1. 等服务就绪，检查[版本、挂载和公开清单](/hosting/verification#compare-discovery)，重新[生成邀请](/hosting/verification#invite)，应与原连接码逐字相同。代理按容器名访问时，核对它已解析到新地址。
2. 管理员在原设备重新登录。[网关启动](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go)时会清除旧登录、未领取的配对数据和进行中的附件传输。已登记的设备仍然保留。
3. 如果启用了维护，**手动结束维护**。用[两个账号测试通话和附件](/hosting/verification#first-room)，通过后再恢复外部访问和自动发布。

失败时先看 `docker compose -p chirp -f compose.yaml ps -a` 和[启动日志](/hosting/troubleshooting#logs)。只有旧程序仍兼容现有数据库、密钥和客户端，才考虑换回原镜像及配置。不能用旧库覆盖验收期间新增的授权和撤销。

## 初始化或换证中断 {#interrupted-ops}

### 第一次启动时断了 {#interrupted}

[初始化脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)会先写 `.initializing/`，再分两次移动文件。即使启动报错，备份也可能已经就位。

| 文件 | 暂存位置 | 完成后 |
| --- | --- | --- |
| 随机口令 | `.initializing/root-password.txt`，随后移入暂存的 `backup/` | `root-backup/root-password.txt` |
| 根备份 | `.initializing/backup/server-root.chirproot` | `root-backup/server-root.chirproot` |
| 数据库与密钥 | `.initializing/data/` | 最后移到 `data/` |

用 `docker ps --no-trunc` 确认一次性初始化容器已经退出，再完整保留这几处目录，及时取回根备份和口令。若数据库还在暂存区，复制上面的[只读检查命令](#readonly-db-check)，把 `cd /data/chirp` 改为 `cd /data/chirp/.initializing`，这样数据库和密钥都会查到同一套。

- **已有第 1 代实例**。按已建站处理，核对数据库、根备份、在线材料、媒体凭据和权限，若暂存和正式目录各有一套，先查清来源，切勿覆盖。不要再运行 `init`。确认是同一次初始化后，先安放交接文件，确认交接目录和两份文件都归 root，权限分别为 `0700` 和 `0600`。再安放整份暂存的 `data/`。**只有目标路径不存在时才移动。** 如果目标是空目录，先确认没有挂载、没有符号链接且确实为空，再用 `rmdir` 移除这个空目录。直接移进已有目录会多套一层 `data/data/`。
  1. 确认暂存内容已全部核清，把剩余的 `.initializing/` 移到部署目录外的私密位置。空目录也会阻止脚本继续。
  2. [取走根备份](/hosting/#backup)。在原部署目录按需用 `install -d -m 0700 -o 65532 -g 65532 log` 建立缺少的日志目录。
  3. 保持入口隔离，按下方的[启动步骤](#start-restored)启动。全新的站点再[生成邀请并开通管理员](/hosting/verification#invite)。
- **没有实例记录**。先查挂载。只有能证明从未使用过的新站，才可隔离本次所有材料，换一个真正的空目录重新建站。已有站点缺记录时请按[恢复流程](#restore)查找可靠副本。

[手动初始化](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go)会先读取并检查口令，再打开数据库。根备份和媒体凭据会早于实例提交写出。看到一个文件无法判断建站是否成功。

### 每年的换证中断了 {#rotate-online-key}

保持停机。先查数据库是否已切换到新代，再看目录和签发记录。[按中断时机判断下一步](/hosting/renewal#interrupted)。普通换证流程见[每年换证](/hosting/renewal)。

## 迁机或恢复原站 {#restore}

**计划迁机**　通知成员，暂停自动发布和自动重启。核对挂载后[停下原站的 `app`](#stop) 及所有其他写入进程，再[制作并核对最后一份备份](#backup-and-check)。跳过“只做备份”里的启动步骤。让原站一直停机，避免两个站点用同一身份接收写入。

**故障后恢复**　先隔离旧机，排除它自动重启的可能。保留故障现场，找出最后一份已核实的备份和站外签发记录。

在不对外的目标机上核对备份来源和校验清单。只解包到新的私密目录，保留原目录。

::: details 在隔离的 Linux 主机上演练解包
用 root 进入可信备份的解密目录后执行。归档没有包含空的 `log/` 目录，正式恢复时还要准备它。

```sh
(
  set -eu
  umask 077
  sha256sum -c SHA256SUMS
  work=$(mktemp -d /root/chirp-restore.XXXXXXXX)
  tar --numeric-owner -xpf site.tar -C "$work"
  printf '%s\n' "$work"
)
```

把只读检查命令的 `cd /data/chirp` 改为进入输出的目录，核对恢复出来的副本。演练期间不要接入生产客户端或另行签发。
:::

### 为什么能打开备份，还不能直接开站 {#three-histories}

想象一下，周一做了备份，周二撤销了一台丢失的手机，周三磁盘坏了。周一的库完全可以通过完整性检查，却不知道手机已经丢了。要恢复原站，得把下面三件事分别查清楚。

只读脚本只查站点记录和当前委托。正常迁机时，可比对已停写且确认最新的源库、对应 WAL 与副本的校验值。灾备时要靠独立保存的最新记录逐项核对。

| 核对什么 | 怎样判断 |
| --- | --- |
| [签过哪些在线证书](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) | 对照站外签发记录、实例代次和每代委托摘要。原站可能已发过第 5 代时，不能从第 4 代的备份重签第 5 代 |
| [谁还能登录](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) | 逐个现存账号核对 `members.revision`、账号根、激活、管理员和封禁状态、设备、公钥及撤销记录。再按全站比对待审申请和 [`retired_identifiers`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) 的完整摘要集合。注销摘要不再关联账号，只比数量会漏掉差异 |
| [好友核验记录到了哪一步](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/trust_store.go) | 逐账号比 `account_sync.version` 和完整的 `sealed` 密文。恢复文件不带同步进度，旧设备也未必见过后来发生的变更 |

**三项都能确认**，才把匹配的数据库、配置、密钥和代理资料还原到目标部署目录。保留原来的完整 HTTPS 地址，若公网 IP 变了，更新 DNS 和媒体地址。恢复文件所有者和权限，按[目录表](/hosting/operations#paths)准备日志目录。`app` 与 LiveKit 必须读到同一份 `livekit.keys`。

**仍有缺口或同版冲突**，保持隔离并寻找更新的一致副本。实在无法证明原站状态，可以换一个独立地址[新建站点](/hosting/)，重新邀请、审批和核验。已经信任原站的设备会拒绝同一主机和端口突然换成另一个站点。

### 缺少部分或全部容器 {#missing}

**只是缺 `log/`，其他容器和数据都在？** 先确认没有掉盘、遗漏的挂载或符号链接，确实需要时才[补建日志目录](#start-restored)。只执行创建目录的命令，回原站[重新清点](/hosting/renewal#inventory)。

缺少容器时请保留原现场。`start` 无法补建，下面的无容器换证命令也会拒绝尚有容器的项目。不要为了通过检查删掉其他容器。

1. 隔离原主机，暂停自动发布和所有写入。普通备份脚本会检查 `app` 和 `livekit`。缺件时，独立保存配置、数据库和配套文件、密钥及挂载的同一时点快照，补齐缺少的原始材料。
2. [核对备份和三项历史](#three-histories)。无法确认哪份资料最新时，保持停机。
3. 在**另一台隔离的主机**上恢复完整副本。这台主机应没有此项目的容器。原站保持隔离，接下来只操作恢复副本。

### 目标机器没有旧容器 {#without-container}

先核对签发和恢复历史。有 `.initializing` 时查[建站中断](#interrupted)。发现 `.renew-incomplete`、意外的密钥目录或残留旧私钥时，先保留现场，[查清上次换证结果](/hosting/renewal#interrupted)。处理完再签发或启动。

在**实际准备签发的恢复主机**上运行 `date -u`，对照可信的 UTC 时间。先校准时钟，再[查看有效期](/hosting/renewal#dates)。**在线证书有效、材料齐全时，跳过签发，直接[启动](#start-restored)。** 已过期的站点必须先换证。原容器全部还在，走[停服换证](/hosting/renewal#unavailable)。原容器不在时，不能用 `docker compose -p chirp -f compose.yaml start` 或依赖旧容器的换证工具。

::: details 本版快速部署，已核实历史且需要补签
只适用于恢复 `2027.1.1.B1-beta` 的完整站点。原主机已隔离，目标机没有任何容器使用这套目录，也没有写入者。保留一份未改动的可信备份，在 `/data/chirp` 的恢复副本上操作。先确认站点身份、离线根和签发记录，下一代必须高于所有可能流出的代次。不能跳号。

提前准备经过核对的 Beta 镜像。确认 `docker compose -p chirp -f compose.yaml ps -aq` 没有输出。把独立介质挂载到 `/mnt/offline`，让 UID 65532 只读访问 `server-root.chirproot` 的受控临时副本，离线原件单独保留。下方用已核对摘要的镜像 ID 签发一次，不依赖已删除的容器。仅在能信任目标主机时输入口令。

看到 `STOP · .deploy.lock` 请停下。等另一项任务结束，先[复核是否已签发](/hosting/renewal#interrupted)，别直接重跑。

<<< @/.vitepress/snippets/rotate-restore.sh
:::

#### 核对新一代 {#after-issuance}

退出后卸载介质。按[只读检查](#readonly-db-check)确认代次加一，只有当代保留 `online.key`。核对并记录委托摘要和有效期。异常时[先判定是否已提交](/hosting/renewal#interrupted)。成功后，在仍停写时另存新备份，归档 `.env`、编排、脚本、整份 `data/` 和镜像记录。上面的备份脚本需要原容器，此时请用独立快照或手动归档。


### 在隔离环境启动 {#start-restored}

请在**隔离目标机上的恢复目录**核对挂载、权限、镜像和端口。若快速部署目录里缺少 `log/`，先在该目录运行 `install -d -m 0700 -o 65532 -g 65532 log`。准备好匹配的镜像后，仍在这里运行。

若提示 `STOP · .deploy.lock`，等其他任务结束。遇到中断标记，请保持隔离并[查明原因](#interrupted-ops)。

<<< @/.vitepress/snippets/restore-up.sh

恢复的旧站按[验收步骤](#reopen)检查，只有一个实例可以对外服务。
