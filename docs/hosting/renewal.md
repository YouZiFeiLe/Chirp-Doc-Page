---
createdAt: '2026-12-31T18:23:17+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Chirp 站点每年的在线证书换证手册：先停写并做一致备份，再用一条命令签发新一代证书、核对代次与连接码后恢复服务，附手动路径与中断排查。"
---

<script setup>
import RenewalTimeline from '../.vitepress/theme/components/RenewalTimeline.vue'
</script>

# 每年换一次站点在线证书

当你看到「服务器在线证书将于……到期」的提醒时，就可以挑个合适的时间安排一次短暂停机了。动手前，先把建站时单独保管的 **`server-root.chirproot` 和配套口令**找出来。放心，换证不会改变站点身份，原来的邀请链接照旧有效，成员只需重新登录一次即可。

[停机前准备](#prepare) · [换证命令](#rotate) · [恢复服务](#restart) · [中途报错](#interrupted)

先理清一件事：域名的 HTTPS 证书由 Nginx 或你的证书工具自动续期，而本页要更换的是设备用来认出 Chirp 服务器的在线证书及配套委托。这两套证书各算各的到期日，换了一套并不会替另一套续命。

## 多久换一次 {#dates}

每代在线证书的有效期都是签发日起的一个日历年，建议提前一个月从容安排。只要剩余时间不足 30 天且尚未过期，Apple、Windows 和 Android 客户端都会向管理员弹出提醒。别拖到最后几分钟才动手——即使 `/healthz` 依然返回 200，过期前最后一分钟服务也可能已经签不出完整 60 秒有效期的设备授权快照。

想核对当前的到期日，先在本地文本编辑器里把 `generation=1` 中的 `1` 改成你上次记下的代次，再把整段命令贴到服务器终端运行。到期时间看 `notAfter`，注意它是 GMT 时间。

```sh
cd /data/chirp &&
  generation=1 &&
  openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates &&
  sha384sum "data/keys/$generation/delegation.cose"
```

旧代证书同样能查出日期，所以别光看第一条命令——务必拿最后一行的摘要和你最新的站外签发记录比一比。一旦发现代次对不上或摘要不符，先停下来[核对签发历史](/hosting/maintenance#three-histories)。

## 1. 停机前准备 {#prepare}

下文以[快速部署](/hosting/)的单机站点为例。换证过程中需要解锁离线根备份，请只在你完全信任的主机和镜像上操作。如果这台站点之前恢复过旧库、换过硬盘，或者你无法排除另一台主机也曾签发过证书，动手前一定先[核对签发历史](/hosting/maintenance#restore)。

操作时请使用本机 Docker 和干净的 root 终端，确认环境变量里没有指向其他主机、项目或配置文件的覆盖项。下文默认项目名为 `chirp`、编排文件为单份 `compose.yaml`；如果你改过项目名或路径，务必先把每一步都对应调整好。

### 清点服务和目录 {#inventory}

先运行 `date -u` 对照一个可信的 UTC 时钟。新证书的生效起点直接取自主机系统时间，一旦时钟偏快，客户端就会认为新证书「还没到生效时间」而拒绝连接。校准时钟后，再核对到期日并检查下面三项输出——命令如果报错，先查明原因，绝不能当成「没有容器」一笔带过。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml config --services &&
  docker compose -p chirp -f compose.yaml ps -a &&
  ls -ld data data/keys log
```

把输出逐项对照你的部署记录：普通站点应当有 `app` 和 `livekit`，启用了内置 HTTPS 时还会有 `nginx`（容器此时可以处于停止状态），同时确认数据、密钥和日志目录都来自预期的挂载点且权限无误。

::: details 服务已停，怎么核对挂载来源？
即便容器已经停下，依然可以检查它的挂载配置。先核对各目录所在的磁盘与挂载点是否符合部署记录（落在同一块盘上的几个目录显示相同挂载点很正常），再查看容器绑定——每行末尾的 `true` 表示容器可写，`false` 表示只读。

<<< @/.vitepress/snippets/renew-mounts.sh

标准配置里，`app` 会把部署目录下的 `data` 和 `log` 分别可写挂到 `/data` 和 `/app/log`，同时把 `data/keys` 单独只读挂到 `/data/keys`；`livekit` 则把 `data/keys/livekit.keys` 只读挂到 `/etc/livekit.keys`。请把这四项的主机完整来源路径逐一核对清楚。
:::

只要**缺少任何一个原有服务、目录或挂载**就立刻停在这里——隔离站点、停止一切写入、留好完整快照，然后按[缺少部分或全部容器](/hosting/maintenance#missing)处理；确认一切齐全再往下走。

### 准备换证工具 {#tool}

下载<a href="/tools/renew-online.py" download="renew-online.py">知识库配套换证工具</a>，审阅代码确认无误后保存到服务器的 `/root/renew-online.py`。它在底层调用的还是原项目自带的 `rotate-online-key`，只是把停机检查和签发后复核串成了一套护栏；当然，你也可以直接走下方的[手动路径](#manual)。

::: details 配套工具的适用条件和校验值
这套工具适用于本版标准编排、正常停止的 `app` 和完整的 `schema 102` 站点，需要以 root 运行并依赖本机 Docker、Python 3、OpenSSL 和 `findmnt`。它要求部署目录归 root 所有且权限为 `0700`，使用默认 UID 65532 的私有数据目录、无用户命名空间映射，且 `/run` 挂载为 tmpfs。如果你有自定义挂载或尚未合并的 SQLite 伴生文件，先查清情况，不要为了凑过检查而随手改权限或删文件。

运行 `sha256sum /root/renew-online.py` 与下方摘要核对；校验值能发现传输损坏或版本差异，来源本身仍需单独确认可信。

```text
4e0157eaadaf80c8229261b4f0e7135c227c4216c34188c24bd2f833a7a982ba
```
:::

### 在线时先通知成员 {#stop}

1. 如果**证书已经过期、无法登录或服务本来就停着**请直接跳到[无法登录时](#unavailable)继续。站点还在线时，先在客户端[开启维护](/hosting/admin-console#maintenance)，请大家收尾通话、文件传输和配对，同时暂停自动发布并复核当前镜像和[挂载位置](/hosting/verification#mounts)。
2. 回到服务器的 root 终端打印一次邀请，把输出里的地址、`sid` 和 `root` 跟站外底档核对一致：

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

### 停止应用并备份 {#halt}

清点完容器后，只要 `app` 还在运行或处于反复重启（`Restarting`）状态，就先用下面命令把它停掉；LiveKit 可以保持运行不动。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

请等 `app` 明确显示 `Exited` 并确认没有其他写入进程后，再做一份[**同一时点的完整备份**](/hosting/maintenance#backup-and-check)——别以为手里有根备份就万事大吉，根文件只能恢复签发能力，站点的账号、撤销记录和当前代次全都在数据库里。

如果你刚才已经在客户端开了维护并核对过邀请，现在就可以进入[第 2 步](#rotate)。

### 证书已过期、无法登录或服务已停 {#unavailable}

先隔离公网入口并暂停自动发布，按[上面步骤核对时钟、服务和目录](#inventory)，排除单纯的时钟偏差。注意，下方的工具路线和手动路线都要求原有容器齐全，`start` 不会替你补建缺失的服务。

1. 跳过客户端维护开关和 `exec app`。留意**证书过期并不等于进程已经自己停了**——只要 `app` 还在跑或不断重启，就先[停止应用](#halt)并等到它变成 `Exited`。
2. 确认所有写入进程都已经停下后，先做[同一时点的完整备份](/hosting/maintenance#backup-and-check)，再[只读检查数据库](/hosting/maintenance#readonly-db-check)，拿站外记录逐项比对站点地址、站点 ID、根指纹、当前代次和最近一次签发结果。
3. 如果在线证书确实已过期，或当前代的签发文件缺失，先对照[中断判断表](#interrupted)确认下一步；历史有任何说不清的地方就保持停机。另外，换证无法补齐缺失的 `livekit.keys`。

## 2. 核对后签发一次 {#rotate}

配套工具要求 `app` 是正常退出的，状态必须为 `Exited (0)`。如果退出码非零，先查清异常原因，并对照[中断判断表](#interrupted)排查。

先让工具做一次只读预检，核对停机状态、镜像、挂载和库里的站点信息——这一步不会动任何密钥，也不会签发：

<<< @/.vitepress/snippets/renew-check.sh

把打印出的站点地址、`sid`、`root`、代次以及 `delegation.cose` 摘要逐一核对站外记录，并在笔记里记下本次尝试和目标代次（例如 `4 → 5`）。随后接入装着加密根备份的离线介质，把下例里的挂载点和文件绝对路径改成你的实际情况（文件归 root 持有、权限为 `0600`）；第二条命令会先确认介质确实已经挂好。

<<< @/.vitepress/snippets/renew.sh

运行过程中按提示分步确认：

- 看到 `Type the recorded HTTPS origin…` 时，输入你独立保存的站点地址和**当前**代次，中间用一个空格隔开，例如 `https://voice.example.org 4`。
- 看到 `Offline root password:` 后，再输入建站时单独保存的 `.chirproot` 解锁口令——不要把口令写进命令行历史。工具会把加密文件临时复制到 `/run`，以只读方式挂进一个断网的一次性容器里执行，所用镜像与已停下的 `app` 完全一致。
- 屏幕上先跳出 `Online key rotated` 时别急着关窗口，必须等到显示 **`Verified one rotation`** 才算复核全部通过。工具本身不会自动重启服务；如果中途报错、SSH 断线，或没等到这行确认，请保持停机，立刻转到[中断处理](#interrupted)。

确认一次性容器已经退出后，卸载并拔走离线备份介质，记下新一代证书的到期日和委托摘要，然后[继续恢复服务](#restart)。

### 不使用配套工具时 {#manual}

::: details 直接运行项目自带的签发命令
已经用配套工具换过证的站点直接跳过这里。走手动路线前，先[核对时钟和服务](#inventory)，按第 1 步停机并完成备份，再[只读核对数据库](/hosting/maintenance#readonly-db-check)，确认站点身份、当前代次和委托摘要，并记下目标代次（当前委托文件缺失时，改用可信备份与站外记录交叉核对）。只要历史完整度还有疑问，就停在这里别继续。

**另外务必单独检查 `data/keys/livekit.keys`**——应用与 LiveKit 必须读同一份文件，签发在线证书不会顺带生成它。文件若缺失、损坏或来源不明，先[从一致备份恢复站点](/hosting/maintenance#restore)。

下面示例要求 `/mnt/offline` 是已挂载的独立介质，且其中的加密备份只允许容器用户 `65532:65532` 读取；如需调整属主，只改受控的临时副本，离线原件不要动。运行前请先核实实际挂载路径和已停容器的镜像 ID。

如果提示 `STOP · .deploy.lock`，说明另一项部署任务正在持有锁——等它跑完后先[核对有没有签发成功](#interrupted)，切忌直接重跑。

<<< @/.vitepress/snippets/rotate.sh

按提示输入口令，等容器完全退出、卸载介质成功后再拔出。签发成功会显示 `Online key rotated`；接着再跑一遍只读检查，确认数据库代次恰好加一、只有新代目录下留有 `online.key`，记下新代委托摘要，并用新代次[查询到期日](#dates)记下 `notAfter`。遇到任何异常都先转去[中断处理](#interrupted)。
:::

## 3. 恢复服务 {#restart}

确认新一代证书和私钥都完好无误后，趁服务还停着，把新代数据库、密钥和配置再做一份[一致备份](/hosting/maintenance#backup-and-check)。给换证前的旧备份标明代次和用途，日后绝不能直接回滚到旧代；同时顺手清点一下旧备份和磁盘快照里留存的退役私钥。

### 启动原有容器 {#resume}

恢复对外访问前，先将公网入口限制在管理员和测试设备范围内，等验收通过再全面放开。沿用原来的 `.env` 和 Compose 配置，先用 `docker compose -p chirp -f compose.yaml ps -a` 确认原有容器一个不少；如果整套服务都已停下，下面命令会依次把 `app`、`livekit` 以及原先启用的内置 `nginx` 重新拉起来：

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml start &&
  docker compose -p chirp -f compose.yaml ps
```

等 `app` 和 `livekit` 都回到 `healthy` 且 HTTPS 入口就绪后，再跑下面两项健康与身份复查。`healthcheck` 成功时保持静默，随后才会打印出邀请：

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp healthcheck &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

因为连接码绑定的是站点根公钥，此时输出的邀请应当和换证前一字不差。一旦检查失败、没打印出邀请或者连接码发生变化，务必**保持站点隔离并暂停发布**——先去[排查原因](/hosting/troubleshooting#startup)，千万不要重签。

确认无误后，先只放行管理员和测试设备，核对[公开发现清单](/hosting/verification#compare-discovery)并用原设备重新登录。刚才开过维护模式的站点，别忘了**手动结束维护**再开放。用两个账号实测一轮语音通话和附件传输，一切正常后再恢复公网访问和暂停的自动发布，顺手把明年的换证提醒写进日历。

## 报错后，为什么不能立刻再试 {#interrupted}

签发一次在线证书不是原子操作：程序会先写出新文件，再提交数据库切换到新代，最后才清理上一代的旧私钥。点一点下面这条时间线上的各个阶段，看看如果电源恰好在那一刻断掉，重启前需要查些什么。

<RenewalTimeline />

**看到 `generation … may be committed` 时，说明结果处于未知状态**——它和明确的 `rotation committed` 完全是两码事，只有亲手查过数据库和磁盘文件，才能断定新一代究竟有没有生效。

先让 `app` 保持停止，确认没有残留的签发进程还在后台跑：配套工具拉起的维护容器名以 `chirp-renew-` 开头，可以用 `docker ps -a` 查；手动签发没有固定容器名，则在本机跑 `docker ps --no-trunc` 看看命令列里还有没有 `rotate-online-key`。确认进程退出后再卸载离线介质，完整保留现场以及可能存在的 `.renew-incomplete` 标记——哪怕没看到标记，也不能反推成「肯定没提交」。接下来按[只读检查核对数据库、目录和签发记录](/hosting/maintenance#readonly-db-check)，对照下表决定怎么处理：

| 以第 4 代换到第 5 代为例 | 应该怎么处理 |
| --- | --- |
| 库仍为 4，没有候选目录 | 本次切换尚未提交。确认所有副本均在掌控之中、从未对外发布过第 5 代，修好报错原因后再考虑重试 |
| 库仍为 4，但存在 `.issuing-*` 或 `5/` | 候选目录里可能已经躺着一份有效签名。只有证实第 5 代从未发布且私钥全程受控，才能逐项隔离候选目录并评估重试；只要有流出可能，就保持停机，绝不可从 4 重签 5 |
| 库已为 5，包括提示 `rotation committed` | 切换其实已经完成了。保留第 5 代并核对新材料；若存储层有故障先修好，再单独隔离残留的退役私钥 `4/online.key`（其余文件留着，同时确认旧目录已同步）。残留旧私钥会拦住服务启动，处理完直接走恢复流程，不要再签一次 |
| 当前代的在线证书已过期，或该代签发文件缺失、损坏 | 绝对不能回退代次。先核实数据库、签发历史和配套根备份，再按下表选择路径，只允许签发尚未用过的下一代 |

如果目录里有工具留下的中断标记，等彻底查清结果、做好记录后，再把它移到部署目录之外的私密位置保存；只要还有拿不准的地方，就继续保持停机。

| 现场情况 | 经核实需要签发，且还没提交 | 已确认提交并清理完毕 |
| --- | --- | --- |
| 原服务的容器都在 | [手动签发](#manual) | [备份新一代并恢复服务](#restart) |
| [隔离主机上的完整恢复副本](/hosting/maintenance#without-container)，没有此项目的容器 | [无容器换证](/hosting/maintenance#without-container) | [核对并备份新一代](/hosting/maintenance#after-issuance) |

如果**只剩部分容器或者恢复还没做完**就先按[保留现场、隔离恢复](/hosting/maintenance#missing)把局面稳住。无论哪种情况，已经提交过的代次绝不再签第二次。

想看底层实现细节，可以对照[证书签发](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go)和[数据库切换](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go)两处源码。
