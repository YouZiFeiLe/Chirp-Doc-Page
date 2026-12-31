---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "已有 Chirp 站点如何升级到 Beta、怎样停写备份并只读核对 SQLite、判断初始化或换证中断，以及迁机和灾备前如何核清三段历史。"
---

# 升级、备份与迁机

[从 12 月 24 日版升级](#upgrade) · [只做备份](#backup-and-check) · [初始化中断](#interrupted) · [迁机或恢复](#restore)

如果遇到突然断电、数据盘失踪或者邀请链接莫名其妙变了，请记住**第一反应千万别是重启**——先把公网入口隔离起来，暂停自动发布，停掉 `app` 和其他一切写入进程，把整个站点目录原样留住，包括数据库旁边那份 `-wal` 文件。弄清原来的数据究竟在哪里再动手，因为一块没挂上的空挂载点在程序眼里和一台全新服务器几乎没有区别。

## 从源码预览版升级到 Beta {#upgrade}

下面这套流程面向使用 GitHub **根目录编排**手工维护的站点，示例路径为 `/data/chirp`。如果你跑的是源码目录下的 `deploy/compose.yaml`，请改从[源码构建](/hosting/manual#build)准备新镜像，再按实际挂载做同样的备份与验收；如果是自动发布系统托管的站点，记得回到发布源里修改配置，免得下次发布又把改动盖回去。

[12 月 24 日预览版](/changelog/2026-12-24-v6-room-security)和这次 Beta 共用协议 `6`、`chirp-room-security-v1` 和数据库格式 `102`。但旧版网关没有把客户端类型透传给 LiveKit，个别过渡版本还会拒绝新类型，所以务必**先升级服务器和 LiveKit 并完成验收**再通知成员更新客户端。另外，数据库仍停在 `101` 的老站点不能直接套用本流程，更不要手工去改库里的格式版本号。

### 1. 记录原站，安排停机 {#stop}

动手前先对照[容器和挂载](/hosting/verification#mounts)，确认你连上的确实是要升级的那一套服务，并记下当前的镜像 ID、站点地址、站点 ID、根指纹以及签发记录。请使用服务器本机 Docker 和干净的 root 终端（下文假定项目名为 `chirp`、编排为单份 `compose.yaml`），顺手检查终端里有没有导出 `DOCKER_*`、`COMPOSE_*` 或 `CHIRP_*` 环境变量，避免无意间操作到别的主机、项目或镜像。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml ps -a &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp version &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp invite
```

动手前**先搞清楚这套部署归谁管**——如果目录里存在 `.image.env`，说明镜像是由外部发布系统管理的，请回到对应的发布系统安排停机和重启；本页的手动启动命令遇到这个文件会自动停下。

准备升级的话，先展开下面这段预检，趁站点还在线时**提前拉取目标镜像并记下每个镜像名和完整 ID** 后再停机（缩短真正停服的时间）；如果今天只是来做例行备份或迁机，跳过这项镜像检查即可。

::: details 升级前先在原服务器检查（Linux x86-64）
在当前站点的 root 终端里执行，看到 `STOP` 或任何报错就直接停下。如果扫出了初始化或换证中断标记，保留现场，先按[中断处理](#interrupted-ops)排查。

<<< @/.vitepress/snippets/upgrade-pull.sh

脚本会拉取应用、LiveKit 和当前启用的内置代理，核对 Chirp 镜像摘要，再起一个不挂载站点数据的临时容器读出版本号。确认版本为 `2027.1.1.B1-beta`、预期服务一个不少且最后打印出 `OK` 后，务必**记下每个目标镜像的名称和完整 ID** 备用。如果拉取或摘要校验失败，原地保留现有配置和服务，等目标镜像就绪后再试，不要图省事换成 `latest`。
:::

留意一下，`version` 打印的是程序期望的数据库格式，磁盘上的实际数据库一会儿还要单独查。接着到客户端[开启维护](/hosting/admin-console#maintenance)，等大家退房、收完文件并结束配对，再把公网入口收紧到只允许管理和测试设备访问——维护模式本身并不会把整座站点从网络上关掉。

下一段命令只停止 `app`，手机上可以横滑查看完整内容：

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

等 `app` 彻底退出、确认没有其他进程在写数据，再进入下一步备份。可以放心的是**常规升级不会触动站点身份**——不用解开离线根备份，也不需要重新初始化。

### 2. 备份并核对 {#backup-and-check}

如果今天专门来做一次备份，记得先按上一步[停写](#stop)，再用 `df -h /root /data/chirp` 确认磁盘余量足够。下面这段归档命令依赖 GNU tar、`flock`、快速部署的脚本以及原有容器，会把备份打进仅自己可读的临时目录 `/root/chirp-backup.随机后缀` 中。

若恰巧有另一个部署任务持有锁，耐心等它结束即可；如果看到 `STOP`，千万别硬着头皮强行备份或删掉标记文件，先查清[中断原因](#interrupted-ops)。

<<< @/.vitepress/snippets/sites-backup.sh

看到两行 `OK` 和输出目录名后，紧接着按[下一节](#readonly-db-check)核对原站。核对无误，就把未加密的归档文件 `site.tar`、`image-id`、校验清单和核对记录打包加密，移到站外并限制访问权限；最好在受信副本上再验一遍校验值并演练一次解包，确认靠得住后再清理服务器上的临时副本。

顺手记清这份备份装了什么、又没装什么：

- 归档里包含 `.env`、编排文件、两个脚本以及整份 `data/`（数据库、配套 WAL、在线私钥和 `livekit.keys` 都在其中）。不要图快去直接复制运行中的 `chirp.db`，也不要把不同时间点的文件拼在一起凑数。
- **需要额外另存的**还有反向代理配置、证书、启用内置 HTTPS 时的 `secrets/swag/`，以及所有自定义文件和服务镜像摘要；涉及其他写入进程时，同样先让它们停写再收档。备份里的 DNS 令牌和在线私钥都要严格控权，换证之后记得清点每一份退役私钥。
- `image-id` 记的是应用镜像在本机的 ID，跨机恢复还需要可拉取的仓库名和摘要。只有本地自行构建的镜像才需要用 `docker image save` 导出来，到目标机上用 `docker image load` 导入后，核对镜像 ID 与 `docker compose -p chirp -f compose.yaml config --images` 指向的镜像是否一致。
- `server-root.chirproot` 和解锁口令仍要分开离线保管——它们只负责恢复签发能力，复原不了站点数据；成员手里的 `.chirpkey` 也只用于[个人账号恢复](/guide/devices#recover)；至于日志和临时附件，更无法用来重建聊天记录。

#### 只读检查数据库 {#readonly-db-check}

下面这段命令会先把主库连同存在的 WAL 复制到临时位置，再对临时副本做完整性和外键检查，全程不碰原库。需要本机装有 Python 3，且配套 SQLite 支持 STRICT 表和 WAL；请确保临时目录位于可信本机磁盘并留够复制数据库的余量。若目录里出现符号链接、遗留回滚日志，或仍有进程在写入，先停下来排查。

::: details 展开检查命令

<<< @/.vitepress/snippets/check-db.sh

:::

正常应看到 `schema 102` 以及本站的身份记录。核对时，把连接码里的 `origin` 做 URL 解码后再与地址比对，`sid` 和 `root` 则逐字比对；再对照站外记录核对 `generation` 以及当前代 `delegation.cose` 的 SHA-384 摘要，并确认 `data/keys/` 下只有当前代留有 `online.key`。记住，数据库本身健康并不代表签发历史就一定完整。

注意**数据库检查通过并不等于初始化或换证已经收尾**——一旦输出里出现 `NOTICE`，立刻保留标记文件和整个站点目录、保持停机：看到 `.initializing` 就去查[首次初始化](#interrupted)，看到 `.renew-incomplete` 就去查[上次换证的进度](/hosting/renewal#interrupted)，切勿把带着中断标记的目录当成可恢复的健康备份。

如果今天**只是例行备份**而非迁机或换证，核对完记录、确认没有中断标记也没有其他写入者后，按下面命令把原站拉起来，再[验收并开放](#reopen)即可；如果正在迁机或换证，就让原站继续保持停机。

::: details 只恢复运行，沿用原容器
先确认所有原容器、挂载和配置都没有改动——这条命令不会补建缺失的容器。若提示 `STOP · .deploy.lock`，等正在跑的任务结束；遇到其他中断标记则按[上方说明](#readonly-db-check)处理。

<<< @/.vitepress/snippets/backup-start.sh

:::

如果是**换证中途跳过来核对**的，核对期间始终保持停机；只要记录有疑问，先去[查明数据库有没有切换到新一代](/hosting/renewal#interrupted)，再按现场对号入座：

- **原容器仍在，还没开始签发**　回到[换证工具](/hosting/renewal#rotate)或[手动签发](/hosting/renewal#manual)接着往下走。
- **原容器仍在，数据库已切换到新一代，旧私钥已清理**　核对并[备份新一代](/hosting/renewal#restart)；这份备份也落妥后，就可以[启动原容器](/hosting/renewal#resume)。
- **缺少部分或全部原容器**　转去[隔离恢复](#missing)；等恢复副本完整、历史已核清，且数据库已切换、旧私钥也清理干净，再从[核对新一代](#after-issuance)接上。

### 3. 更新两处版本 {#images}

对比[这两个版本的官方编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)，根目录 `compose.yaml` 里变动的只有 LiveKit 镜像版本。保留你原来的域名、IP、挂载和证书配置不动，用编辑器改好下面两处即可：

| 文件 | 修改后的内容 |
| --- | --- |
| `.env` | `CHIRP_IMAGE=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta` |
| `compose.yaml` 中 `livekit` 的 `image` | `image: docker.io/livekit/livekit-server:v1.14.1` |

接下来这段预检只查本机镜像，停机窗口里不会再去连仓库拉镜。它会复核 Chirp 的摘要与版本，并把目标镜像名和完整 ID 逐行打印出来，方便你和停机前记下的清单比对。请**确认每一行都完全吻合且末尾打印 `OK`** 后再往下启动。

<<< @/.vitepress/snippets/upgrade-check.sh

要是核对没过、而且你还没运行 `up`，现在回头还来得及——把原来的 `.env` 和 `compose.yaml` 恢复回来，确认原容器齐全、挂载没变、没有中断标记也没动过换证，再按[只做备份后的启动步骤](#readonly-db-check)拉起原容器并验收就行。

如果升级过程中顺手替换了单文件挂载（例如 `livekit.keys`），记得在 `up` 后面补上 `--force-recreate`，让两端容器重新挂上新文件。切记不要让新旧两套站点同时跑着对外服务。

<<< @/.vitepress/snippets/upgrade-up.sh

### 4. 验收并开放 {#reopen}

1. 等服务全部就绪，核对[版本、挂载和公开清单](/hosting/verification#compare-discovery)，再重新[生成一次邀请](/hosting/verification#invite)——新打出来的连接码应当和升级前一字不差。如果反向代理是按容器名转发的，确认它已经解析到了新容器的地址。
2. 管理员在原设备上重新登录。[网关启动](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go)时会清掉旧登录态、未领取的配对数据以及进行中的附件传输，但所有已登记的设备都在，不需要重新配对。
3. 刚才开启过维护模式的话，别忘了**手动结束维护**再放行。用[两个账号实测通话和附件](/hosting/verification#first-room)，确认一切顺畅再恢复公网访问和自动发布。

万一升级启动失败，先看 `docker compose -p chirp -f compose.yaml ps -a` 和[启动日志](/hosting/troubleshooting#logs)。只有确认旧程序依然兼容当前的数据库、密钥和客户端时，才能考虑切回旧镜像和旧配置——无论如何，绝不能拿旧库去覆盖验收期间新产生的授权和撤销记录。

## 初始化或换证中断 {#interrupted-ops}

### 第一次启动时断了 {#interrupted}

[初始化脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)为了避免留下半成品，会先把所有东西写进暂存目录 `.initializing/`，再分两次挪到正式位置。所以哪怕启动中途报错，站点和根备份其实也可能已经落盘了：

| 文件 | 暂存位置 | 完成后 |
| --- | --- | --- |
| 随机口令 | `.initializing/root-password.txt`，随后移入暂存的 `backup/` | `root-backup/root-password.txt` |
| 根备份 | `.initializing/backup/server-root.chirproot` | `root-backup/server-root.chirproot` |
| 数据库与密钥 | `.initializing/data/` | 最后移到 `data/` |

先跑 `docker ps --no-trunc` 确认一次性初始化容器已经彻底退出，然后原封不动保住这几处目录，第一时间把根备份和口令取走。如果数据库还留在暂存区里，把上面的[只读检查命令](#readonly-db-check)复制出来，将其中的 `cd /data/chirp` 改成 `cd /data/chirp/.initializing`，就能让数据库和密钥成套一起检查。

查清状态后按下面两种情况分别处置：

- **已经存在第 1 代实例**——说明建站事务已经提交，按已建站处理即可。逐项核对数据库、根备份、在线材料、媒体凭据和权限；万一暂存目录和正式目录里各躺着一套，先查清各自来源，千万别直接覆盖，也不要再跑 `init`。确认它们出自同一次初始化后，先安放交接文件（确保交接目录和两份文件都归 root，权限分别为 `0700` 和 `0600`），再移动整份暂存的 `data/`，且**只在目标路径尚不存在时移动**——如果前面挡着一个空目录，先核实它既不是挂载点也不是符号链接且确实为空，再用 `rmdir` 移走这个空目录，免得直接移进去多套出一层 `data/data/`。
  1. 确认暂存区里剩下的东西都已清点完毕，把残留的 `.initializing/` 移到部署目录之外的私密位置——哪怕它已经空了，只要还留在原处就会拦住启动脚本。
  2. 先[取走根备份](/hosting/#backup)；如果原部署目录里缺日志目录，按需运行 `install -d -m 0700 -o 65532 -g 65532 log` 补建。
  3. 保持公网入口隔离，按下方[启动步骤](#start-restored)把服务拉起来；全新站点再接着去[生成邀请并开通管理员](/hosting/verification#invite)。
- **查不到实例记录**——先复查磁盘挂载有没有掉。只有能确凿证明这是一座从未用过的新站，才能把这次失败的所有材料整体隔离出去，换一个真正的空目录从头建站；要是原有站点丢了记录，请按[恢复流程](#restore)去找可靠副本。

顺带一提，[手动初始化](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go)会先读取并校验口令，再打开数据库，而根备份和媒体凭据都比实例提交更早落盘——所以光凭磁盘上多出一个文件，并不能推断建站是否已经成功。

### 每年的换证中断了 {#rotate-online-key}

保持停机不动，先查数据库有没有切换到新代，再对照磁盘目录和站外签发记录，[按中断时机判断下一步](/hosting/renewal#interrupted)。常规换证步骤见[每年换证](/hosting/renewal)。

## 迁机或恢复原站 {#restore}

**计划迁机**　提前通知成员，暂停自动发布和自动重启。核对完挂载后[停下原站的 `app`](#stop) 以及所有其他写入进程，再[制作并核对最后一份备份](#backup-and-check)——注意跳过「只做备份」那一节里的启动步骤，让原站一直保持停机，杜绝两台机器顶着同一个站点身份同时接收写入。

**故障后恢复**　先把旧机彻底隔离，排除它故障自恢复后偷偷重启的可能；保留好故障现场，再翻出最后一份经过核实的备份和站外签发记录。

到一台不对外的隔离目标机上核对备份来源与校验清单，只解包进新建的私密目录，绝不动原目录。

::: details 在隔离的 Linux 主机上演练解包
以 root 进入可信备份的解密目录后执行。归档里没有打包空的 `log/` 目录，正式恢复时记得单独准备它。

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

把只读检查命令里的 `cd /data/chirp` 换成这里打印出来的目录，就能对恢复副本做体检。演练全程不要接入生产客户端，也不要签发任何新证书。
:::

### 为什么能打开备份，还不能直接开站 {#three-histories}

想象这样一个场景：周一做了备份，周二撤销了一台丢掉的手机，周三硬盘突然故障——周一的库在 SQLite 眼里完好无损，所有完整性检查都能一路绿灯，可它根本不知道周二那台手机已经被「吊销驾照」了，贸然回滚只会让失窃设备借尸还魂。所以在重新对外开放原站之前，必须把下面三段历史逐一核对清楚。

只读脚本只能检查站点记录和当前委托。计划迁机时，你可以直接比对已停写且确认最新的源库、配套 WAL 与副本的校验值；而真碰上灾备，就必须靠独立保存的最新记录把这三件事一项项对实：

| 核对什么 | 怎样判断 |
| --- | --- |
| [签过哪些在线证书](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) | 对照站外签发记录、实例代次和每一代委托摘要。只要原站有可能已经发过第 5 代，就绝不能拿第 4 代的备份再去重签一个第 5 代 |
| [谁还能登录](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) | 逐个现存账号核对 `members.revision`、账号根、激活、管理员和封禁状态、设备、公钥及撤销记录，再全站比对待审申请和 [`retired_identifiers`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) 的完整摘要集合——注销摘要已经不再关联具体账号，只数条数很容易漏掉差异 |
| [好友核验记录到了哪一步](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/trust_store.go) | 逐个账号核对 `account_sync.version` 和完整的 `sealed` 密文。个人恢复文件里并不带同步进度，旧设备也未必同步过后来发生的核验变更 |

必须确认**三段历史全部对得上**后再把匹配的数据库、配置、密钥和代理资料还原到目标部署目录。沿用原来的完整 HTTPS 地址，若公网 IP 变了就同步更新 DNS 和媒体地址；按[目录表](/hosting/operations#paths)恢复文件属主、权限并建好日志目录，同时确保 `app` 与 LiveKit 读的是同一份 `livekit.keys`。

只要**仍存在缺口或同一版本号下出现冲突内容**就保持隔离，继续寻找更新的一致副本。如果实在无法证明原站的最新状态，干脆换一个独立地址[新建站点](/hosting/)，重新邀请、审批和核验——已经信任原站的设备会坚决拒绝同一主机和端口突然换上另一套站点身份。

### 缺少部分或全部容器 {#missing}

如果**只是缺了 `log/`** 而其他容器和数据都在，先确认没有掉盘、漏挂载或异常符号链接，确实只是少了个目录时再[补建日志目录](#start-restored)——只跑创建目录那一条命令，然后回原站[重新清点](/hosting/renewal#inventory)。

一旦缺了容器，请完整保留现场。`start` 补建不出缺失的服务，而下方无容器换证命令也会拒绝名下还有残留容器的项目，所以千万别为了凑过检查而动手删掉剩下的容器：

1. 隔离原主机，暂停自动发布和一切写入。由于标准备份脚本会同时检查 `app` 和 `livekit`，缺容器时请直接对配置、数据库及伴生文件、密钥和挂载点做同一时点的独立快照，并把缺失的原始材料找齐。
2. [逐项核对备份和三段历史](#three-histories)——拿不准哪份资料最新时，始终保持停机。
3. 到**另一台干净的隔离主机**上还原完整副本（这台机器上不能有此项目的旧容器），原站继续隔离不动，接下来的操作全在恢复副本上进行。

### 目标机器没有旧容器 {#without-container}

动手前照例先核清签发和恢复历史：发现 `.initializing` 就去查[建站中断](#interrupted)；发现 `.renew-incomplete`、来路不明的密钥目录或残留旧私钥，则先留好现场去[查清上次换证结果](/hosting/renewal#interrupted)，把历史遗留彻底处理完再签发或启动。

在**实际准备签发的恢复主机**上运行 `date -u` 对照可信 UTC 时钟，校准后再[查看证书有效期](/hosting/renewal#dates)。如果**在线证书依然有效且材料齐全**就直接跳过签发去[启动](#start-restored)，证书已经过期的站点则必须先换证。原容器全都还在的走[停服换证](/hosting/renewal#unavailable)；原容器已经不在了，就不能用 `docker compose -p chirp -f compose.yaml start` 或依赖旧容器的换证工具，需要走下方这条无容器签发路径。

::: details 本版快速部署，已核实历史且需要补签
仅适用于恢复 `2027.1.1.B1-beta` 的完整站点。动手前确保原主机已隔离、目标机没有任何容器在使用这套目录，也没有其他写入者；另外留好一份未改动的可信备份，只对 `/data/chirp` 下的恢复副本操作。再次核实站点身份、离线根和签发记录——新签出的下一代必须严格高于所有可能流出的代次，且命令不支持跳号。

提前在本机准备好校验过的 Beta 镜像，确认 `docker compose -p chirp -f compose.yaml ps -aq` 没有任何输出。把独立离线介质挂到 `/mnt/offline`，让 UID 65532 只读访问 `server-root.chirproot` 的受控临时副本（离线原件单独收好）。下面这段命令会核对镜像摘要，并用本机镜像 ID 完成一次签发，不依赖已删除的旧容器；请只在完全信任这台目标主机时输入解锁口令。

看到 `STOP · .deploy.lock` 就停下来，等另一项任务跑完后先[复核是否已经签发](/hosting/renewal#interrupted)，不要直接重跑。

<<< @/.vitepress/snippets/rotate-restore.sh

:::

#### 核对新一代 {#after-issuance}

签发容器退出后立刻卸载离线介质，按[只读检查](#readonly-db-check)确认数据库代次恰好加一、且只有当前代留有 `online.key`，核对并记下新代的委托摘要和有效期。稍有异常就先[判定是否已提交](/hosting/renewal#interrupted)。一切顺利后，趁站点仍处于停写状态，把 `.env`、编排、脚本、整份 `data/` 和镜像记录另存一份新备份——因为前面的备份脚本依赖原容器，此时请用独立快照或手动归档完成。


### 在隔离环境启动 {#start-restored}

留在**隔离目标机的恢复目录**里，逐项复核挂载、权限、镜像和端口。如果快速部署目录里少了 `log/`，先在当前目录执行 `install -d -m 0700 -o 65532 -g 65532 log` 建好；确认所有匹配镜像都已就位后，运行下面一段启动服务。

若提示 `STOP · .deploy.lock`，等另一项任务结束即可；一旦撞见中断标记，保持隔离并先去[查明原因](#interrupted-ops)。

<<< @/.vitepress/snippets/restore-up.sh

恢复后的旧站照常走一遍[验收步骤](#reopen)，并始终确保同一时刻只有一个实例对外提供服务。
