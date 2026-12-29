---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 核对 Chirp V6 容器挂载与公开发现清单，获取连接码，在主机上核验 96 位指纹批准首位管理员，并用双账号完成首次房间验收。
---

# 验收与首位管理员引导

服务启动后，按顺序完成以下四步：**容器与外层入口验收 → 获取连接码 → 客户端注册与主机批准首位管理员 → 双账号跨分钟通话与文件验收**。

每次软件升级、在线证书轮换或迁机恢复后，也建议按本页的第 1 步与第 4 步重新抽检。

## 一、上线核对：容器挂载与公开发现清单

### 1. 检查运行状态与只读挂载

在部署目录（如 `/data/chirp` 或仓库根目录）执行：

```sh
docker compose ps
docker compose port app 18115
docker inspect -f '{{range .Mounts}}{{println .Source .Destination .RW}}{{end}}' \
  "$(docker compose ps -aq app)" "$(docker compose ps -aq livekit)"
docker compose exec app chirp version
docker compose exec app chirp healthcheck
```

逐项确认：
- `app` 为 `healthy`，`livekit` 处于运行/健康状态。
- `chirp version` 输出 JSON 包含 `"protocol":6`、`"profile":"chirp-room-security-v1"` 与 `"schema":102`。
- `chirp healthcheck` 安静退出（退出码 0，无输出）。
- `/data/keys` 与 `/etc/livekit.keys` 的 `.RW` 均为 `false`，常驻容器未挂载任何 `.chirproot` 根备份。
- `18115/TCP` 与 `7880/TCP` 无公网直达路径。

### 2. 对比回环上游与公网 HTTPS 入口 {#compare-discovery}

将下方 `origin` 改为你的实际站点地址（如部署机无法回访公网域名，可在外部受控机器分别下载清单并比对 SHA-384）：

```sh
(
  set -eu
  umask 077
  origin=https://voice.example.org
  upstream=http://127.0.0.1:18115
  tmp=$(mktemp -d)
  trap 'rm -f "$tmp/local" "$tmp/public"; rmdir "$tmp"' EXIT
  chirp_get() { curl -q -sS --noproxy '*' --max-time 15 "$@"; }
  chirp_check_origin() {
    for endpoint in livez healthz; do
      code=$(chirp_get -o /dev/null -w '%{http_code}' "$1/$endpoint")
      printf '%s %s\n' "$1/$endpoint" "$code"
      test "$code" = 200
    done
    result=$(chirp_get -o "$2" -w '%{http_code} %{content_type}' "$1/.well-known/chirp/v6")
    printf '%s %s\n' "$1/.well-known/chirp/v6" "$result"
    test "$result" = '200 application/cbor'
    test -s "$2"
  }
  chirp_check_origin "$upstream" "$tmp/local"
  chirp_check_origin "$origin" "$tmp/public"
  cmp "$tmp/local" "$tmp/public"
  for endpoint in rtc admin; do
    code=$(chirp_get -o /dev/null -w '%{http_code}' "$origin/$endpoint")
    printf '%s %s\n' "$origin/$endpoint" "$code"
    test "$code" = 404
  done
  echo '直连和公开入口的发现清单完全一致，且外层 /rtc 与 /admin 已封闭。'
)
```

::: tip `/livez` 与 `/healthz` 的差异
- `/livez` 仅表示 HTTP 进程正在响应。
- `/healthz` 额外校验**内层在线证书未过期**以及**进程内存中的在线密钥代次与数据库一致**。
- 这两个端点都不会验证 WebSocket 升级、成员登录、语音 UDP 或文件分块，必须继续完成客户端验收。
:::

## 二、获取服务器连接码

在部署机执行：

```sh
docker compose exec app chirp invite
```

终端第一行会输出以 `chirp://connect?` 开头的完整连接码（包含编码后的 Origin、`sid` 与根公钥指纹 `root=`），下方附带同一内容的终端二维码。

- `chirp invite` 可重复运行，**不会创建账号，也不产生一次性口令**。
- 只要站点身份不变，即使日后完成在线证书轮换，连接码也逐字保持相同。
- 将整行连接码私下交给首位管理员，并经独立渠道核对域名与 `root=` 后的服务器根指纹。

## 三、首位管理员引导（仅执行一次）

Chirp V6 没有预设管理员账户，也没有网页注册入口。首位管理员必须在原生客户端上走完完整注册流程，再由部署机操作员当面或经独立信道核对回执指纹并批准。

### 1. 在申请设备上提交注册

1. 在客户端粘贴连接码或扫码，核对「服务器根指纹」与主机 `root=` 一致后点击「连接服务器」。
2. 选择「注册账号」，设置普通昵称（如「小林」——即使首位管理员也不能使用 `admin`、「管理员」等保留名），分别保存客户端自动生成的 `.chirpkey` 文件与 **20 位随机恢复密码** `.txt`（两者须分开保管）。
3. 重新选中刚保存的 `.chirpkey` 完成逐字节回读解密校验，等待 **5 秒确认倒计时** 结束（`.chirpkey` 属于个人账号，与服务器根备份 `.chirproot` 完全不同）。
4. 点击「提交审批申请」，停留在「申请已提交」回执页。

<figure class="compact-figure">
  <img src="/images/mac-receipt.png" alt="macOS 客户端注册审批回执页，展示 64 位申请编号与 96 位设备证书 SHA-384 指纹" />
  <figcaption>注册提交后的回执页：包含 64 位申请编号与 96 位设备证书 SHA-384 完整指纹，切勿索取成员的恢复文件或密码</figcaption>
</figure>

主机操作员只需向申请人核对两个公开回执值：

| 字段 | 格式 | 用途 |
| --- | --- | --- |
| **申请编号** | 64 位小写十六进制 | 传给 `chirp admin bootstrap --request`（账号编号长度同为 64 位，切勿拿错） |
| **完整指纹** | 96 位十六进制 | 在终端交互提示后输入，校验该设备的 ML-DSA-87 证书 SHA-384 摘要 |

### 2. 在部署机核对指纹并批准

为了不把申请编号写入 shell 历史，可先交互读入变量，再执行批准命令：

```sh
printf '申请编号 > '
IFS= read -r request_id
docker compose exec app chirp admin bootstrap --request "$request_id"
```

终端会依次打印 `First administrator`、`Account` 与 `Certificate SHA-384`：
- 确认昵称、账号属于目标申请人。
- **从申请设备屏幕**取得 96 位完整指纹并完整输入回车（不要盲目复制终端自身打印的内容，也不要输入服务器根指纹）。信息不符请立即 `Ctrl+C` 中止。
- 通过后会输出：

```text
Approved. Confirm the verified account backup on the device to activate.
```

### 3. 回到原申请设备解锁登录

1. 回到提交申请的那台设备，点击「查看进度」，核对服务器与指纹后点「激活并登录」并按系统提示解锁。客户端会自动向站点提交本地已校验备份的激活确认并进入大厅。
2. 确认界面已出现 **「管理」**（iOS / iPadOS）或 **「空间管理」**（macOS），以及默认房间「公开大厅」。

::: danger 首位管理员名额全站仅此一次
- 只要 `chirp admin bootstrap` 事务提交成功，本站的命令行引导入口就永久关闭。
- 目前**没有**重新引导、命令行提权其他账号为管理员或命令行审批恢复的入口。
- 请在首次激活前**不要**重装应用或清除该设备数据；进入大厅后，**务必尽早为该管理员账号[配对一台备用设备](/guide/devices)** 并实际测试登录管理页——否则若唯一管理设备全部丢失，即使留有 `.chirpkey` 也无人审批恢复申请。
:::

#### 常见首次引导卡点速查

| 现象或报错 | 处理方式 |
| --- | --- |
| 校验完 `.chirpkey` 却没有申请编号 | 需再点一次「提交审批申请」；若提交时断网，在原设备点「解锁并登录」查询或按原申请重试 |
| `chirp: not found` | 核对目标站点、申请编号是否填成了账号编号；若在输入指纹后报错，可能本站已完成过引导 |
| `chirp: state changed or key already registered` | 确认该编号是待审的**注册**（非恢复）且未被处理，指纹完整无误；输错指纹不会消耗引导机会 |
| 批准中途 SSH 断线，未看到 `Approved.` | 先在原申请设备尝试查询和登录，切勿立即另建一份新申请重试 |

## 四、双账号第一间房验收

在完成管理员登录并开放新注册后，建议从**站点外部网络**使用**两个不同账号**（例如管理员 + 一位测试成员）按顺序完整走查一次：

1. **审批与直接入房（TOFU）**：第二个账号用同一连接码提交注册 → 管理员在应用内「空间管理 → 注册与审批」核对 64 位编号与 96 位指纹后批准 → 无需房外加好友，双方直接点击「加入房间」（默认开麦）进入「公开大厅」，确认顶部显示琥珀色「安全等级受限」（`0/1`），且语音与文字均已畅通。
2. **房内 PQ-SAS 与安全升级**：在房内点击成员卡片或「查看安全状态」，完成[三组四位数字 PQ-SAS 核验](/guide/first-call)并填写账号备注，确认横幅转为绿色「安全等级已就绪」（`1/1`）并播放恢复提示音。
3. **跨 60 秒无感换轮**：持续通话**超过 60 秒**，确认自动触发同名单换轮（`chirp-voice-tree-v2`）时音频不卡顿，绿标与开麦图标均不闪烁。
4. **大文件分块传输**：发送一个**大于 1 MiB** 的非敏感测试文件，接收端完成下载、导出并校验文件内容一致，验证多次 `1 MiB` 块上传/下载与单次票据续传。
5. **离房重入前向隔离**：一方退出房间后重新加入，确认看不到离房前的历史文字消息，随后互发新消息验证恢复畅通。

验收通过后，记录当前的镜像摘要、在线证书代次与到期日，再正式向团队分发连接码。接下来可阅读 [应用内空间管理](/hosting/admin-console) 了解全部日常治理能力。

---

**参考源码**：[`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`internal/authorization/keys.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [`internal/store/registration.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go) · [`internal/store/login.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
