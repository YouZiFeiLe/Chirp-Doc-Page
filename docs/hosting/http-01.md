---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-13T19:13:46+08:00'
description: 使用 Chirp V6 根目录 compose.yaml 内置的 SWAG（Nginx + Certbot）通过 HTTP-01 自动申请并续期 Let's Encrypt 证书。
---

# 内置 Nginx · HTTP-01 自动证书

如果服务器尚未安装 Nginx、域名已通过 A 记录直连这台主机，并且公网可以访问 **`80/TCP`** 与 **`443/TCP`**，可以直接启用根目录 [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) 内置的 `https` profile（基于 `linuxserver/swag:5.10.0-ls503`），自动完成证书签发、续期与 V6 路由代理。

## 前置条件

1. 域名（例如 `voice.example.org`）的 `A` 记录已指向当前主机公网 IP，且**未经过会拦截 ACME HTTP-01 或阻断 WebSocket 的前置代理**。
2. 主机 `80/TCP`、`443/TCP`、`7882/UDP` 未被其他进程占用，且云安全组与宿主机防火墙已放行这三个端口。
3. 本机已安装 Docker、Docker Compose v2、`python3` 和 `flock`。

## 第一步：编写 `.env`

在包含根目录 `compose.yaml` 与 `deploy/` 的部署目录中创建 `.env`：

<<< @/.vitepress/snippets/http-01.env

变量说明：

| 变量 | 说明 |
| --- | --- |
| `COMPOSE_PROFILES=https` | 激活内置 `nginx`（SWAG）服务 |
| `CHIRP_DOMAIN` | 真实站点域名（不含 `https://`）。`app` 会自动将其拼装为 `CHIRP_PUBLIC_ORIGIN=https://${CHIRP_DOMAIN}`，且不允许使用示例占位域名 |
| `CHIRP_ACME_EMAIL` | Let's Encrypt 证书到期与异常通知邮箱 |
| `CHIRP_RTC_NODE_IP` | LiveKit 所在主机可达的**公网 IPv4** |
| `CHIRP_ACME_METHOD=http` | 使用 HTTP-01 验证方式 |

::: tip 默认路由策略差异
根目录 `compose.yaml` 内置的 `nginx_site` 配置出于最小暴露原则，**仅代理 V6 必需路由**（`/livez`、`/healthz`、`/.well-known/chirp/v6`、`/v6/tunnel` 和 `/v6/transfers/{64-hex}/chunks/{index}`），访问 `/` 会返回 `404`。这是预期行为，不会影响任何客户端连接。
:::

## 第二步：启动并自动初始化

在 `compose.yaml` 所在目录执行：

```sh
sh deploy/start.sh
```

脚本会依次执行以下动作：
1. 校验挂载目录不是符号链接、无残留 `.initializing` 或冲突容器/卷。
2. 拉取 `chirp-server`、`livekit-server:v1.13.11` 与 `linuxserver/swag:5.10.0-ls503`。
3. 如为空站点，在 `--network none` 的一次性容器中执行 `chirp init`，生成第一代站点证书、数据库 `data/chirp.db`、`data/keys/livekit.keys`，并将加密根备份和随机口令写入 `root-backup/`。
4. 创建 `65532:65532` 权限的 `log/` 目录并执行 `docker compose up -d --no-build --pull never --wait --wait-timeout 600`。

首次签发证书通常需要 20～90 秒。内置 `nginx` 健康检查会通过 `--resolve "$URL:443:127.0.0.1"` 验证 `https://<你的域名>/healthz` 返回 `200`（最长等待 `start_period: 5m`）。

### 关于自动续期与 `20-wait-for-nginx` 预钩子

根目录 `compose.yaml` 已内置 `nginx_http_pre_hook`（挂载至 `/defaults/etc/letsencrypt/renewal-hooks/pre/20-wait-for-nginx`）：当 Certbot 发起 HTTP-01 续期并通知 SWAG 停止 Nginx 时，钩子会通过 `s6-svc -wd -T 30000 -d` 等待 Nginx 完全退出并释放 `80/TCP`（最长 30 秒），避免 Certbot 绑定 80 端口发生竞争失败。

## 第三步：立即取回并销毁 `root-backup/`

启动完成后（或即使证书签发超时退出），请立即检查部署目录下的 `root-backup/`：

```sh
ls -la root-backup/
sha256sum root-backup/server-root.chirproot root-backup/root-password.txt
```

1. 通过安全通道下载 `server-root.chirproot` 与 `root-password.txt` 并比对 SHA-256 摘要。
2. 将备份文件与口令**分开离线保存**（站点在线证书 1 年后轮换时必须用到）。
3. 确认已妥善离线归档后，立即删除服务器上的 `root-backup/` 目录及其中两份文件：

```sh
rm -f root-backup/server-root.chirproot root-backup/root-password.txt
rmdir root-backup
```

## 第四步：查看证书签发日志（如超时）

`app` 和 `livekit` 的 Docker 日志驱动均为 `none`（日志在 `./log/`），而内置 `nginx` 容器保留了 `json-file` 日志驱动（最大 `10m × 3`）。若证书签发异常，可直接查看 SWAG 日志：

```sh
docker compose logs --tail 100 nginx
```

证书就绪且 `docker compose ps` 显示 `app`、`livekit`、`nginx` 全部为 `healthy` 后，继续前往 [上线验收与首位管理员引导](/hosting/verification)。

---

**参考源码**：[`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
