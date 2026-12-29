---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 日常软件升级、一年期后量子在线证书离线轮换、一致备份、中断判定、只读数据库检查与三段历史迁机核验。
---

# 升级、换证与灾备恢复

本页汇总 Chirp V6 站点全生命周期的四大高危运维操作：**常规软件升级**、**离线根轮换在线证书**、**一致备份与中断恢复**，以及**迁机时必须核对的三段单调历史**。

::: warning 核心铁律
- **常规软件升级**绝不运行 `chirp init` 或 `chirp rotate-online-key`；站点身份、连接码与证书代次应保持完全不变。
- 遇到发布失败、换证报错、数据盘异常或身份冲突时，**第一时间隔离入口、停 `app`、保留现场 `data/` 及配套 `-wal` 文件**，绝不要清空重跑 `init` 或在报错后盲目重试 `rotate-online-key`。
:::

## 一、常规软件升级

### 1. 升级前准备

1. **核对版本兼容性与升级顺序**：确认待升级的服务端与客户端协议匹配（要求 SQLite `schema 102`、`profile: chirp-room-security-v1` 与 `chirp-voice-tree-v2`；不支持从 `schema 101` 原地升级）。**若本次升级涉及 `2026.12.26` 及以后的新版客户端，请务必先升级 Go 网关与 LiveKit `v1.14.1` 再分发客户端**——新版客户端会在 `/room/signal` 发送 `Chirp-Media-SDK` 标记（旧网关会返回 `400`），且在 `/account/delete` 要求精确的 CBOR `null` 成功回执（旧网关曾返回 `{}`）。
2. **开启维护窗口**：在管理员设备上进入「空间管理 → 维护窗口」开启维护，等现有通话、设备配对与文件传输结束。
3. **保存当前现场**：记录当前运行的镜像摘要、站点代次并做好[一致备份](#backup-and-check)。
4. **核对实际运行 vs 计划运行的镜像**（若使用 CI 部署，`.image.env` 不会由普通 `docker compose up` 自动读取，须显式传入两份 `--env-file`）：

```sh
cd /data/chirp
docker inspect -f '{{.Name}} {{.Config.Image}} {{.Image}}' \
  "$(docker compose ps -aq app)" "$(docker compose ps -aq livekit)"
(
  set -eu
  unset CHIRP_IMAGE CHIRP_LIVEKIT_IMAGE CHIRP_PUBLIC_ORIGIN CHIRP_HTTP_PUBLISH_IP \
        CHIRP_LOG_LEVEL CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  if [ -f .image.env ]; then
    docker compose --env-file .env --env-file .image.env config --images
  else
    docker compose --env-file .env config --images
  fi
)
```

### 2. 执行更新

- **预构建镜像快速部署（根目录 `compose.yaml`）**：先 `docker compose pull`，再执行 `sh deploy/start.sh`（脚本检测到已有完整站点数据，会跳过初始化并平滑重建更新）。
- **源码手工部署（`deploy/compose.yaml`）**：先在源码仓库构建新标签镜像或拉取受信摘要，更新部署目录 `.env` 中的镜像引用（不在数据目录里执行 `build`），确认无 `.image.env` 后运行：

```sh
(
  set -eu
  cd /data/chirp
  test ! -e .image.env || { echo '检测到 CI 镜像清单，请先核对发布方式。' >&2; exit 1; }
  unset CHIRP_IMAGE CHIRP_LIVEKIT_IMAGE CHIRP_PUBLIC_ORIGIN CHIRP_HTTP_PUBLISH_IP \
        CHIRP_LOG_LEVEL CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  docker compose --env-file .env config --quiet
  docker compose --env-file .env up -d --no-build --wait --wait-timeout 90
)
```

若替换过 `livekit.yaml`、`livekit.keys` 这类单文件 bind mount 或修改了日志驱动，请在 `up` 命令加上 `--force-recreate`。

### 3. 恢复开放

1. 重新运行 [上线核对](/hosting/verification) 检查挂载、镜像、代次与发现清单一致。
2. 管理员在原设备重新登录（进程重启会清除旧登录会话、未领取的配对和进行中的附件传输；已完成的设备登记保留）。
3. **手动结束维护窗口**（到时与重启都不会自动结束维护），用双账号复验一间房后再恢复对外访问。

## 二、离线轮换在线证书（`chirp rotate-online-key`） {#rotate-online-key}

Chirp 站点维护两套相互独立的证书：
- **外层域名 HTTPS 证书**：供 Nginx 使用，按 Let's Encrypt / 站点自有流程续期。
- **内层后量子在线证书（ML-DSA-87）**：由离线站点根（`server-root.chirproot`）签发，有效期 **1 个日历年**，用于认证客户端到 Go 隧道的身份及签发 60 秒设备授权快照。

### 何时轮换

- 管理员界面会在到期前 **30 天**内提示（仅当 `0 < 剩余时间 ≤ 30d`）。建议另行设运维日历提醒，提前预留停机窗口。
- 距到期不足 **60 秒** 时，即使 `/healthz` 仍返回 `200`，在线签发器也已拒绝签出新的授权快照。
- 查看当前代次（以代次 `1` 为例）的证书有效期与委托摘要：

```sh
cd /data/chirp
generation=1
openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates
sha384sum "data/keys/$generation/delegation.cose"
```

::: danger 轮换前必须确认历史连续
只要发生过换证中断、换盘、旧库恢复或无法排除另一份副本曾对外发布过更新代次，请先完成[只读检查](#readonly-db-check)与[三段历史核对](#three-histories)。数据库写着第 4 代，不能自动证明历史上从未对外发过第 5 代。
:::

### 标准轮换步骤

**第 1 步：开启维护、核对连接码并停掉 `app`（LiveKit 可保持运行）**

```sh
cd /data/chirp
docker inspect -f '{{range .Mounts}}{{println .Source .Destination .RW}}{{end}}' "$(docker compose ps -aq app)"
docker compose exec app chirp invite
docker compose stop app
docker compose ps -a
```

**第 2 步：接入离线根备份介质，用一次性 `--network none` 容器签发下一代**

确保备份文件能被容器 `65532:65532` 读取且对无关用户不可读（若为 `root-backup/` 导出的 `0:0` 文件，挂载前先在临时受控介质上调好副本属主权限），切勿把整块磁盘直接挂给容器：

```sh
(
  set -eu
  cd /data/chirp
  media=/mnt/chirp-offline
  mountpoint -q "$media"
  backup="$media/site/server-root.chirproot"
  test -s "$backup"
  id=$(docker compose ps -aq app)
  test -n "$id"
  test "$(docker inspect -f '{{.State.Running}}' "$id")" = false
  image=$(docker inspect -f '{{.Image}}' "$id")
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$backup,dst=/server-root.chirproot,readonly" \
    "$image" rotate-online-key --root /server-root.chirproot
)
```

终端提示 `Offline root password:` 后输入根口令一次（不回显）。成功后打印：

```text
Online key rotated. Restart chirp and return the backup offline.
```

无论成功还是报错，确认容器已退出后**立即卸载并拔离离线介质**：

```sh
umount /mnt/chirp-offline
```

**第 3 步：只读核对代次 `G+1` 并启动 `app`**

执行下方[只读检查](#readonly-db-check)，确认 `generation` 恰好加一、**仅新代次目录存在 `online.key`**（`0600`）、记录新代 `delegation.cose` 的 SHA-384 与新到期日并清理旧备份中退役的旧私钥，然后重启：

```sh
cd /data/chirp
docker compose start app
docker compose ps
docker compose exec app chirp healthcheck
docker compose exec app chirp invite
```

本次 `chirp invite` 输出的连接码应与轮换前**逐字完全一致**（连接码绑定根公钥而非在线代次）。接着完成公网发现核对、管理员重新登录、手动结束维护并用双账号试通话。

### 为什么轮换报错后不能盲目重跑？

```mermaid
flowchart TD
    A["1. 解锁离线根备份，校验站点与代次 G"] --> B["2. 在 keys/.issuing-* 独占写入新材料并原子改名为 keys/G+1"]
    B --> C["3. SQLite 事务将 generation 从 G 改为 G+1 并清空全部旧登录"]
    C --> D["4. 删除旧代 keys/G/online.key 并 fsync 目录"]
    D --> E["5. 重启 app 加载第 G+1 代"]
    B -.->|"崩溃点 A"| F["目录 keys/G+1 已落盘，但库仍停在 G"]
    C -.->|"崩溃点 B"| G["库已提交为 G+1，但旧私钥清理失败（日志提示 rotation committed）"]
```

- 进程**不会热加载**证书；代次不一致会让 `/healthz`、发现清单和新隧道拒绝服务。
- 轮换**不修改 `livekit.keys`**，也不会替管理员收回已泄漏的旧私钥。
- 旧在线证书即使已过期或旧 `online.key` 已丢失，只要当前数据库与历史完整、持有匹配的 `.chirproot`，仍可正常签发下一代。

## 三、一致备份与只读检查数据库 {#backup-and-check}

### 哪些材料各自能恢复什么？

| 手持材料 | 能恢复什么 | 单独持有仍缺什么 |
| --- | --- | --- |
| `server-root.chirproot` + 独立口令 | 原站点的离线根签发能力（仅封装 32B 根种子） | 数据库、历次代次记录、在线材料、`livekit.keys` 与业务数据（空目录运行 `init` 会生成全新站点身份） |
| 同一时点的 `chirp.db` + 配套 `-wal` | 当时的站点、账号、设备链、审批、撤销、好友同步密文和房间设置 | `data/keys/`、运行配置与证明此后无遗漏变更的审计记录 |
| `data/keys/` | 各代公开证书与委托、当前代 `online.key`、`livekit.keys` | 数据库、根备份和口令；单靠目录无法证明是否已是最高已发布代次 |
| 成员个人 `.chirpkey` | 个人账号在原站点申请[恢复](/guide/devices) | 已激活且未封禁的原账号、管理员审批与新设备登记，无法重建站点 |
| `attachments` 卷 / `log/` | 临时密文块或诊断日志 | 无法恢复通话或聊天历史 |

**留存可核对备份的要点**：停掉 `app` 及一切写入者（或使用 SQLite 一致在线备份 API，**切勿直接热拷贝运行中的 `chirp.db` 或混拼不同时点的 `-wal`**），同步备份 `data/keys/`、运行配置与 Nginx 配置，并在独立账本中记录每次签发/轮换结果（含 `generation`、`delegation.cose` SHA-384、到期日与退役私钥销毁记录）。

### 只读检查数据库 {#readonly-db-check}

确认所有写入者停止后，将 `chirp.db` 与配套 `chirp.db-wal` 拷贝至受保护的私有临时目录做只读完整性与代次核验（避免在生产目录生成错误属主的 `-shm`）：

```sh
(
  set -eu
  cd /data/chirp
  umask 077
  python3 -I - <<'PY'
import base64, contextlib, hashlib, shutil, sqlite3, tempfile
from pathlib import Path

def encoded(value):
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")

src = Path("data")
if src.is_symlink() or (src / "chirp.db-journal").exists():
    raise SystemExit("停止：先核对数据路径或遗留回滚日志")
with tempfile.TemporaryDirectory(prefix="chirp-check-") as directory:
    for name in ("chirp.db", "chirp.db-wal"):
        source = src / name
        if source.is_symlink():
            raise SystemExit("停止：数据文件为符号链接")
        if name.endswith("-wal") and not source.exists():
            continue
        if not source.is_file():
            raise SystemExit("停止：缺少数据库或文件类型异常")
        shutil.copyfile(source, Path(directory) / name)
    uri = (Path(directory).resolve() / "chirp.db").as_uri() + "?mode=ro"
    with contextlib.closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("BEGIN")
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise SystemExit("停止：数据库完整性异常")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise SystemExit("停止：存在外键冲突")
        print("schema", db.execute("PRAGMA user_version").fetchone()[0])
        row = db.execute("SELECT origin,sid,root,generation FROM instance WHERE id=1").fetchone()
        if row is None:
            raise SystemExit("停止：未找到实例记录")
        origin, sid, root, generation = row
        print(origin, "sid", encoded(sid), "root", encoded(hashlib.sha384(root).digest()))
        print("generation", generation)
PY
  find data/keys -exec ls -ldn {} +
)
```

核对输出：`schema` 必须为 `102`，`origin`、`sid`、`root` 与原连接码逐字一致，且仅当前 `generation` 目录中存在 `online.key`。

## 四、初始化与轮换中断处置 {#interrupted-ops}

### 1. 初始化中断

- **自动初始化（`sh deploy/start.sh`）**：检查部署目录下的 `.initializing/`。脚本先写 `.initializing/root-password.txt` 与 `.initializing/backup/server-root.chirproot`，再移出 `root-backup/`，最后才将 `.initializing/data/` 移至 `data/`。只要 `.initializing/` 存在，脚本就会拒绝再次自动建站；请先用上述只读脚本检查 `.initializing/data`（将 `src = Path(".initializing/data")`）并取走有效根备份。
- **手工 `chirp init` 中断**：SQLite 文件创建早于口令输入，写出 `.chirproot` 与 `livekit.keys` 又早于实例行提交。只读检查有第 1 代实例行则按已提交核对权限挂载；若无实例行且确属全新空站，隔离保存本次全部材料后换全新空路径重来。

### 2. 轮换中断（设停机前已确认代次为 `G`，目标为 `N = G + 1`）

| 只读检查结论 | 处理方案 |
| --- | --- |
| 库仍为 `G`，无残留 `.issuing-*` 或 `N/` | 事务未切换，原登录未被本次清除；确认候选材料未流出并修复原错误后可重试，目标仍为 `N` |
| 库仍为 `G`，存在 `.issuing-*` 或 `N/` | 仅在能证明系本次未提交操作、从未对外发布且私钥完全受控时，按完整路径逐项隔离该候选目录、销毁候选私钥并保留 `G`；**禁止启用候选目录或覆盖同名目录** |
| 库已提交为 `N`（即使报错或无输出） | 切换已生效，旧登录已清除！保留 `N` 并核对新代文件权限，仅隔离已退役的 `G/online.key`；若提示 `rotation committed`，修复存储故障后补删并 `fsync` 旧目录 |
| 当前代文件损坏、缺失或已过期 | **禁止回退至早期代次**；仅当库与历史完整时，用匹配的离线根从当前库代次签发下一个未使用代次 |

启动和轮换代码均会主动拒绝遗留 `.issuing-*`、高于库代次的数字目录或旧代 `online.key`，不会静默接管。

## 五、迁机与三段历史核验 {#three-histories}

迁机或灾备恢复前，先隔离原实例，再在非对外环境中逐一核对**三段相互独立的单调历史**：

1. **在线签发代次（`instance.generation`）**：客户端在内层握手成功后保存已见代次下限，拒绝降代。如果原站已发布第 5 代，绝不能从第 4 代旧备份再签发第 5 代（CLI 严格逐一加一；禁止手改库数字或试登录猜代次）。
2. **账号、设备链与撤销版本（`members.revision`、`revocations`）**：与在线代次独立。客户端本地持久化每个账号已见最高授权版本及已知的永久封禁/撤销，拒绝回退到旧版本。
3. **加密好友同步表（`account_sync.version` + 密文摘要）**：客户端拒绝降版，且在有历史摘要时拒绝**同版本不同密文**。

**恢复决策**：
- **三段历史均可证实连续无缺口**：还原一致数据库、`data/keys/` 与权限；确保 `app` 与 `livekit` 加载同一份 `livekit.keys`（YAML 映射，API Key 32B / Secret 64B，由 24B / 48B 随机字节无填充 Base64URL 生成）；如需轮换，新代次必须严格高于历史上一切已发布或可能流出的代次。
- **存在无法弥补的历史缺口或同版冲突**：保持停机隔离；若确认无法还原可靠历史，应按[新建独立站点](/hosting/)部署新地址、重新分发连接码、重新注册审批与核验设备（已固定原站点根指纹的客户端会拒绝同一主机和端口切换为另一个实例或根）。

---

**参考源码**：[`internal/authorization/keys.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [`internal/store/instance.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) · [`internal/sqliteutil/initialize.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/sqliteutil/initialize.go) · [`internal/identity/recovery.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
