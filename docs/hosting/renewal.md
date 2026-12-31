---
createdAt: '2026-12-31T18:23:17+08:00'
updatedAt: '2027-01-01T02:27:24+08:00'
description: "Chirp 管理员每年的在线证书换证流程。先停 app 和备份，再用一条命令签发，确认代次、连接码与重新登录。附手动路径和中断判断。"
---

<script setup>
import RenewalTimeline from '../.vitepress/theme/components/RenewalTimeline.vue'
</script>

# 每年换一次站点在线证书

看到「服务器在线证书将于……到期」时，安排一次短暂停机。**你需要建站时的 `server-root.chirproot` 和配套口令。** 换完仍用原来的邀请链接，成员需要重新登录。

[停机前准备](#prepare) · [换证命令](#rotate) · [恢复服务](#restart) · [中途报错](#interrupted)

域名的 HTTPS 证书由 Nginx 或它的证书工具续期。这里更换的是设备用来认出 Chirp 服务器的在线证书及对应委托。两套证书各有到期日，换一套不会延长另一套。

## 多久换一次 {#dates}

有效期是签发日起的一个日历年。建议提前一个月安排。还剩 30 天以内、尚未过期时，Apple、Windows 和 Android 客户端都会提醒管理员。别等到最后一分钟，即使 `/healthz` 仍返回 200，服务也可能已经无法签出有效期完整的 60 秒设备授权快照。

先在文本编辑器里把 `generation=1` 中的 `1` 换成你上次记录的代次，再把整段命令粘贴到服务器终端执行。到期日看 `notAfter`，时间为 GMT。

```sh
cd /data/chirp &&
  generation=1 &&
  openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates &&
  sha384sum "data/keys/$generation/delegation.cose"
```

旧代证书也能查出日期。把最后一行的摘要和最新的站外签发记录比一比。代次不明或摘要不符时，先[核对签发历史](/hosting/maintenance#three-histories)。

## 1. 停机前准备 {#prepare}

下文以[快速部署](/hosting/)的单机站点为例。换证会用到离线根，请只在信任的主机和镜像上操作。若曾恢复旧库、换盘，或不确定另一台主机是否也签过证书，先[核对签发历史](/hosting/maintenance#restore)。

请用本机 Docker 和干净的 root 终端，确认没有环境变量指向其他主机、项目或配置文件。下文使用 `chirp` 项目和一份 `compose.yaml`。改过项目名或目录的站点，要先把各步改成实际设置。

### 清点服务和目录 {#inventory}

先用 `date -u` 对照可信的 UTC 时间。新证书按主机时钟生效，时间不准可能让设备误以为它还不能用。先校准时钟，再核对到期日和下面三项输出。命令报错时先查原因，不能当成「没有容器」。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml config --services &&
  docker compose -p chirp -f compose.yaml ps -a &&
  ls -ld data data/keys log
```

对照原来的部署记录。普通站应有 `app` 和 `livekit`，只有启用了内置 HTTPS 才需要 `nginx`。容器可以已经停止。确认数据、密钥和日志目录来自预期挂载，权限正确。

::: details 服务已停，怎么核对挂载来源？
容器停了也能查。先看各目录所在的磁盘和挂载点是否与部署记录相符。同一块盘上的几个目录可能显示相同结果。再看容器的绑定，每行最后的 `true` 表示容器可写，`false` 表示只读。

<<< @/.vitepress/snippets/renew-mounts.sh

标准配置中，`app` 把部署目录下的 `data`、`log` 分别挂到 `/data`、`/app/log`，两处可写。`data/keys` 另行只读挂到 `/data/keys`。`livekit` 把 `data/keys/livekit.keys` 只读挂到 `/etc/livekit.keys`。请逐项核对主机上的完整来源路径。
:::

**缺少任一原服务、目录或挂载时先停在这里。** 隔离站点并停止所有写入，保留完整快照，按[缺少部分或全部容器](/hosting/maintenance#missing)处理。确认齐全后再往下走。

### 准备换证工具 {#tool}

下载<a href="/tools/renew-online.py" download="renew-online.py">知识库配套换证工具</a>，审阅后保存在服务器的 `/root/renew-online.py`。它会调用原项目的 `rotate-online-key`。也可以直接走下方的[手动路径](#manual)。

::: details 配套工具的适用条件和校验值
适用于本版标准编排、正常停止的 `app` 和完整的 `schema 102` 站点。以 root 使用本机 Docker、Python 3、OpenSSL 和 `findmnt`。部署目录归 root，权限 `0700`，使用默认 UID 65532 的私有数据目录，无用户命名空间映射。`/run` 需要是 tmpfs。若有自定义挂载或未合并的 SQLite 文件，请先查清情况，别为了通过检查改权限或删文件。

用 `sha256sum /root/renew-online.py` 核对本页对应文件。校验值用来发现传输或版本差异，仍需确认来源可信。

```text
4e0157eaadaf80c8229261b4f0e7135c227c4216c34188c24bd2f833a7a982ba
```
:::

### 在线时先通知成员 {#stop}

1. **如果已过期、无法登录或服务已停，先跳到[无法登录时](#unavailable)。** 否则在客户端[开启维护](/hosting/admin-console#maintenance)，通知大家结束通话、文件传输和配对。暂停自动发布，核对镜像与[挂载位置](/hosting/verification#mounts)。
2. 在服务器的 root 终端执行以下命令。与站外保存的记录核对地址、`sid` 和 `root`。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

### 停止应用并备份 {#halt}

清点完容器后，如果 `app` 还在运行或不断重启（`Restarting`），用下面的命令停掉它。LiveKit 可以继续运行。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

**等 `app` 显示 `Exited`，确认没有其他写入者，再做[同一时点的完整备份](/hosting/maintenance#backup-and-check)。** 不能只备份根文件。站点的账号、撤销记录和当前代次都在数据库里。

已在客户端开启维护并核对过邀请的站点，可以继续[第 2 步](#rotate)。

### 证书已过期、无法登录或服务已停 {#unavailable}

先隔离公网入口，暂停自动发布，[核对时钟、服务和目录](#inventory)，排除时钟误差。下方两种方法都需要原来的容器齐全。`start` 不会补建缺少的服务。

1. 跳过客户端维护开关和 `exec app`。**过期不代表进程已停止。** 如果 `app` 还在运行或反复重启，先[停止应用](#halt)，等它显示 `Exited`。
2. 确认所有写入者已经停止，做[同一时点的完整备份](/hosting/maintenance#backup-and-check)，再[只读检查数据库](/hosting/maintenance#readonly-db-check)。用站外记录核对地址、站点 ID、根指纹、当前代次和最近的签发结果。
3. 在线证书过期或当前代的签发文件缺失，先看[中断判断表](#interrupted)。历史不清楚就保持停机。缺少 `livekit.keys` 时不能靠换证补齐。

## 2. 核对后签发一次 {#rotate}

配套工具要求 `app` 正常退出，状态为 `Exited (0)`。退出码非零时，先查清原因，按[中断判断表](#interrupted)处理。

先让工具检查停机状态、镜像、挂载与库中的站点信息。这一步不签发。

<<< @/.vitepress/snippets/renew-check.sh

对照站外记录，核对站点地址、`sid`、`root`、代次和 `delegation.cose` 的摘要。记下这次尝试及预期新代，例如 `4 → 5`。接入装有加密根备份的介质。下例文件归 root 持有，权限为 `0600`，按实际情况改成绝对路径。请同时修改挂载点和文件路径。第二条命令会检查介质是否已挂载。

<<< @/.vitepress/snippets/renew.sh

- 出现 `Type the recorded HTTPS origin…` 时，输入你独立保存的站点地址和**当前**代次，中间留一个空格，例如 `https://voice.example.org 4`。
- 出现 `Offline root password:` 后再输入建站时单独保存的 `.chirproot` 解锁口令。不要把密码写进命令行。工具只将加密文件临时复制到 `/run`，以只读方式交给无网络的一次性容器。它使用已停 `app` 的同一个镜像。
- 先看到 `Online key rotated` 时再等一会儿。**直到显示 `Verified one rotation` 才表示复核完成。** 工具不会自行重启。报错、断线或没有这行提示时，保持停机，转到[中断处理](#interrupted)。

确认一次性容器已退出，卸载并移走备份介质，记下新一代的到期日和摘要。[继续恢复服务](#restart)

### 不使用配套工具时 {#manual}

::: details 直接运行项目自带的签发命令
已经用工具换过证的站点请跳过这一段。先[核对时钟和服务](#inventory)，按第 1 步停机并备份，再[只读核对数据库](/hosting/maintenance#readonly-db-check)，确认站点、代次和委托摘要，记录目标代次。当前委托文件缺失时，改用可信备份和站外记录交叉核对。不能确认历史完整就停在这里。

**单独检查 `data/keys/livekit.keys`。** 应用与 LiveKit 要用同一份文件，签发在线证书不会生成它。文件缺失、损坏或来源不明，先[从一致备份恢复站点](/hosting/maintenance#restore)。

下例要求 `/mnt/offline` 是已挂载的独立介质，只有容器用户 `65532:65532` 能读取其中的加密备份。如需调整属主，只改受控的临时副本，保留离线原件。请先核对实际挂载和停止容器的镜像 ID。

看到 `STOP · .deploy.lock` 时，等另一项任务结束。先[核对有没有签发成功](#interrupted)，不要直接重跑。

<<< @/.vitepress/snippets/rotate.sh

按提示输入口令。确认容器已退出，卸载成功后再移走介质。成功时显示 `Online key rotated`。用同样的只读检查确认数据库代次恰好加一，只有新代有 `online.key`，并记录新代委托摘要。用新代次[查询到期日](#dates)，记下 `notAfter`。任何异常先看[中断处理](#interrupted)。
:::

## 3. 恢复服务 {#restart}

确认新代和私钥正确，将新代数据库、密钥和配置再做一份[一致备份](/hosting/maintenance#backup-and-check)。标明旧备份的代次和用途，不能直接回滚到旧代。清点备份与快照里的退役私钥。

### 启动原有容器 {#resume}

先把入口限制到管理员和测试设备，验收后再放开。用原来的 `.env` 和 Compose 配置启动服务。用 `docker compose -p chirp -f compose.yaml ps -a` 确认原有容器都在。若它们都已停止，下方命令会依次恢复 `app`、`livekit` 和原先启用的内置 `nginx`。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml start &&
  docker compose -p chirp -f compose.yaml ps
```

等 `app` 和 `livekit` 都显示 `healthy`，确认 HTTPS 已就绪，再运行下面一段。`healthcheck` 成功时不输出文字，接着才会打印邀请。

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp healthcheck &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

连接码绑定站点根公钥，应该和换证前逐字一致。**检查失败、没打印邀请或连接码变了，继续隔离站点，暂停发布，先[排查原因](/hosting/troubleshooting#startup)。不要重签。**

如果之前隔离了入口，先只允许管理员和测试设备访问。核对[公开发现清单](/hosting/verification#compare-discovery)，用原设备重新登录。开过维护模式的站点要**手动结束维护**。用两个账号试通话和附件，正常后再恢复对外访问和暂停的自动发布。最后把下一次提醒记到日历里。

## 报错后，为什么不能立刻再试 {#interrupted}

签发要先写文件，再提交数据库，最后才清理旧私钥。点下面的阶段，看看如果电源在那一刻断了，重启前要查什么。

<RenewalTimeline />

**看到 `generation … may be committed` 时，结果还不确定。** 这和 `rotation committed` 不一样。只有查过数据库和文件，才知道新一代有没有生效。

先保持 `app` 停止，确认没有签发进程仍在运行。工具创建的维护容器名以 `chirp-renew-` 开头，可用 `docker ps -a` 核对。手动签发没有固定容器名，请用 `docker ps --no-trunc` 在本机检查是否仍有 `rotate-online-key` 进程。进程退出后卸载介质。保留现场和可能存在的 `.renew-incomplete` 标记。没有标记也不能证明没有提交。请核对[数据库、目录和签发记录](/hosting/maintenance#readonly-db-check)。

| 以第 4 代换到第 5 代为例 | 应该怎么处理 |
| --- | --- |
| 库仍为 4，没有候选目录 | 本次还没提交。确认所有副本都受控、没有发布过第 5 代，修复原因后才考虑重试 |
| 库仍为 4，有 `.issuing-*` 或 `5/` | 候选目录里可能已有有效签名。只有证实第 5 代从未发布、私钥一直受控，才可逐项隔离候选并评估重试。若有流出可能，保持停机，不可从 4 重签 5 |
| 库已为 5，包括提示 `rotation committed` | 切换已完成。保留第 5 代，核对新材料。若存储出错，先修好，再单独隔离残留的退役私钥 `4/online.key`，保留其他文件并确认旧目录已同步。残留旧私钥会阻止启动。不要再签一次 |
| 当前代的在线证书过期，或该代签发文件缺失、损坏 | 不回退。先核实数据库、历史和根备份，再按下文选择路径。只能签发尚未用过的下一代 |

若有工具标记，查清结果、另存记录后再把它移到部署目录以外的私密位置。无法确认时保持停机。

| 现场情况 | 经核实需要签发，且还没提交 | 已确认提交并清理完毕 |
| --- | --- | --- |
| 原服务的容器都在 | [手动签发](#manual) | [备份新一代并恢复服务](#restart) |
| [隔离主机上的完整恢复副本](/hosting/maintenance#without-container)，没有此项目的容器 | [无容器换证](/hosting/maintenance#without-container) | [核对并备份新一代](/hosting/maintenance#after-issuance) |

**只剩部分容器，或尚未完成恢复**，先[保留现场、隔离恢复](/hosting/maintenance#missing)。已经提交过的代次不再签发。

相关实现见[证书签发](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go)和[数据库切换](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go)。
