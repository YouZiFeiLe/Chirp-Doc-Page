---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-13T19:13:46+08:00'
description: 使用 Chirp V6 根目录 compose.yaml 内置的 SWAG（Nginx + Certbot）通过 DNS-01 自动签发证书，无需公网开放 80/TCP。
---

# 内置 Nginx · DNS-01 自动证书

如果云服务商封锁了公网 `80/TCP`，或你的主机位于需要避开 80 端口的环境，可以启用内置 SWAG 的 **DNS-01** 验证方式：Certbot 通过你的 DNS 服务商 API 写入临时 TXT 记录完成 Let's Encrypt 签发与自动续期，公网只需开放 **`443/TCP`** 与 **`7882/UDP`**。

## 第一步：编写 `.env`

在包含根目录 [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) 与 `deploy/` 的部署目录中创建 `.env`：

<<< @/.vitepress/snippets/dns-01.env

关键变量说明：

| 变量 | 说明 |
| --- | --- |
| `COMPOSE_PROFILES=https` | 激活内置 `nginx`（SWAG）服务 |
| `CHIRP_DOMAIN` | 真实站点域名（不含 `https://`） |
| `CHIRP_ACME_EMAIL` | Let's Encrypt 通知邮箱 |
| `CHIRP_RTC_NODE_IP` | LiveKit 主机可达的**公网 IPv4** |
| `CHIRP_ACME_METHOD=dns` | 切换到 DNS-01 验证 |
| `CHIRP_DNS_PLUGIN` | SWAG 支持的 DNS 插件名（默认 `cloudflare`，也可填 `alidns`、`dnspod`、`route53` 等 SWAG 内置插件） |
| `CHIRP_NGINX_HTTP_BIND` | 将容器的 80 端口仅绑定到回环（例如 `127.0.0.1:8080`），避免占用或公网暴露主机 `80/TCP` |

## 第二步：预置 DNS API 凭据

SWAG 将其配置目录挂载在 `./secrets/swag`（容器内为 `/config`，以 `PUID=65532`、`PGID=65532` 运行）。首次启动前可先创建凭据目录并填入对应 DNS 插件的 INI 文件（以 Cloudflare 为例）：

```sh
install -d -m 0700 -o 65532 -g 65532 secrets/swag/dns-conf
cat > secrets/swag/dns-conf/cloudflare.ini <<'EOF'
dns_cloudflare_api_token = 替换为仅限当前域名_Zone_DNS_Edit_权限的_API_Token
EOF
chown 65532:65532 secrets/swag/dns-conf/cloudflare.ini
chmod 0600 secrets/swag/dns-conf/cloudflare.ini
```

::: tip 最小权限与多云插件
- 强烈建议使用**仅限目标域名 `Zone:DNS:Edit` 权限**的受限 API Token，切勿填入全局主账号密钥。
- 若使用其他 DNS 插件（如 `dnspod`、`alidns`、`route53`），可以先执行一次启动让 SWAG 在 `./secrets/swag/dns-conf/` 生成全部官方模板文件，按对应 `<插件名>.ini` 填入凭据后再执行 `docker compose restart nginx`。
:::

## 第三步：启动并自动初始化

在 `compose.yaml` 所在目录执行：

```sh
sh deploy/start.sh
```

脚本会自动完成空站点初始化（`--network none` 隔离容器执行 `chirp init`）、拉起 `app`、`livekit` 与 `nginx`，并等待三个服务全部进入 `healthy` 状态。DNS-01 传播等待时间略长，请耐心等待（`nginx` 的健康检查宽限期为 5 分钟）。

如需观察 DNS-01 签发进度，可查看内置 `nginx` 容器日志：

```sh
docker compose logs -f nginx
```

## 第四步：立即取回并销毁 `root-backup/`

空站点初始化完成后，**务必立刻下载、核对 SHA-256、分开离线保存并删除服务器上的 `root-backup/`**：

```sh
ls -la root-backup/
sha256sum root-backup/server-root.chirproot root-backup/root-password.txt
# 确认已下载至离线介质并分开存放口令后，清除服务器残留：
rm -f root-backup/server-root.chirproot root-backup/root-password.txt
rmdir root-backup
```

确认 `docker compose ps` 全部为 `healthy` 且公网已放行 `443/TCP` 与 `7882/UDP` 后，继续前往 [上线验收与首位管理员引导](/hosting/verification)。

---

**参考源码**：[`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
