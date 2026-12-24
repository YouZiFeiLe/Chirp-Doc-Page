---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: 将 Chirp V6 接入宿主机或容器中已有的 Nginx 与 HTTPS 证书，含完整的 V6 路由白名单、WebSocket 隧道和 1 MiB 附件分块配置。
---

# 接入已有 Nginx 和证书

如果服务器已经运行 Nginx（或同机其他 HTTPS 反向代理）并维护着受信任的 TLS 证书，只需关闭内置 SWAG profile，让 `app` 在受控地址监听 `18115/TCP`，再由 Nginx 精确转发 V6 的外层路由即可。

## 第一步：配置 `.env` 并启动服务

在仓库根目录（或独立部署目录，包含根目录 [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) 及 `deploy/start.sh`、`deploy/site.sh`）创建 `.env`：

<<< @/.vitepress/snippets/existing-nginx.env

请将三个值替换为真实配置：
- `CHIRP_PUBLIC_ORIGIN`：真实站点地址（小写 `https://`，无尾斜杠与路径）。`deploy/start.sh` 会明确拒绝 `https://voice.example.org`、`https://chirp.example.org` 等示例占位值。
- `CHIRP_RTC_NODE_IP`：LiveKit 所在主机可达的**公网 IPv4**。
- `CHIRP_HTTP_PUBLISH_IP`：按反向代理位置选择（见下节）；同机原生 Nginx 务必保持 `127.0.0.1`，避免将明文 `18115/TCP` 暴露到公网接口。

执行启动脚本（空站点会自动完成隔离初始化并拉起 `app` 与 `livekit`）：

```sh
sh deploy/start.sh
```

::: warning 首次启动后立刻取走根备份
空站点初始化完成后，`root-backup/` 中会生成 `server-root.chirproot` 与 `root-password.txt`。请立即下载、校验 SHA-256、**分开离线保管**，然后删除部署机上的 `root-backup/`。
:::

## 第二步：根据反向代理位置调整上游地址

| 反向代理位置 | `CHIRP_HTTP_PUBLISH_IP` 建议 | Nginx `proxy_pass` 目标 | 注意事项 |
| --- | --- | --- | --- |
| **同机原生 Nginx**（推荐） | `127.0.0.1` | `http://127.0.0.1:18115` | 最简单安全，检查宿主机防火墙未把 18115 转发至公网 |
| **同机容器中的 Nginx** | 保持 `127.0.0.1` 或不发布端口 | `http://app:18115` | 容器内 `127.0.0.1` 指向容器自身；将 Nginx 加入同一受控 Docker 网络并限制其他无关容器加入 |
| **异机独立 Nginx** | 仅监听内网/VPN 接口 IP | `http://<内网IP>:18115` | 外层 HTTPS 终止后，附件单次分块票据会经此链路传输，**必须走受保护私网或加密隧道** |

## 第三步：配置 Nginx V6 路由白名单

V6 对外仅暴露 **7 类必要路径**，其他任何路径（尤其是旧版的 `/rtc` 与 `/admin`）必须返回 `404`。

将下方模板（来自 [`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf)）放入已有 Nginx 的 `http` 上下文，替换 `server_name`、证书路径及按需调整 `proxy_pass`：

```nginx
map $http_upgrade $chirp_connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 443 ssl;
    server_name voice.example.org;
    ssl_certificate /path/to/chirp/fullchain.pem;
    ssl_certificate_key /path/to/chirp/privkey.pem;

    access_log off;
    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_request_buffering off;

    # 可选：暴露内置双语静态首页与资源；若不需要公开落地页，可删除这两行让 / 返回 404
    location = / { proxy_pass http://127.0.0.1:18115; }
    location /assets/ { proxy_pass http://127.0.0.1:18115; }

    # 健康与存活检查（仅支持 GET；HEAD 会返回 404）
    location = /livez { proxy_pass http://127.0.0.1:18115; }
    location = /healthz { proxy_pass http://127.0.0.1:18115; }

    # 站点后量子发现清单（非空 application/cbor）
    location = /.well-known/chirp/v6 { proxy_pass http://127.0.0.1:18115; }

    # 外层 WebSocket 载体，内部承载 ML-KEM-1024 / ML-DSA-87 TLS 1.3 + HTTP/2
    location = /v6/tunnel {
        proxy_pass http://127.0.0.1:18115;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $chirp_connection_upgrade;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # 房间加密附件分块直传（严格匹配 64 位小写 hex ID 与非负整数块号，上限 1 MiB）
    location ~ "^/v6/transfers/[0-9a-f]{64}/chunks/(0|[1-9][0-9]*)$" {
        limit_except GET PUT { deny all; }
        client_max_body_size 1m;
        proxy_pass http://127.0.0.1:18115;
    }

    # 关闭包括 /rtc 和 /admin 在内的全部其余路径
    location / { return 404; }
}
```

### 各项转发要求核对

| 外层请求 | 必须遵守的代理规则 |
| --- | --- |
| `GET /`、`HEAD /`、`/assets/*` | 保留 `Accept-Language` 与 `Vary`（浏览器首选中文返回 Coast 简体中文架构与留言页，其余或缺失头返回英文；静态资源白名单为 `coast.css`、`chirp.png`、`app-icon.png`、`horizon*.webp`、`cape*.webp`） |
| `GET /livez`、`GET /healthz` | 仅接受 `GET`；`curl -I`（`HEAD`）会返回 `404` |
| `GET /.well-known/chirp/v6` | **禁止缓存、禁止重定向**。客户端不会跟随发现请求的任何 `301`/`302` 重定向，且要求响应头精确为 `application/cbor` |
| `GET /v6/tunnel` | 必须使用 HTTP/1.1 透传 `Upgrade` / `Connection` 并保持长连接超时（如 `3600s`），关闭双向缓冲 |
| `GET` / `PUT /v6/transfers/{id}/chunks/{i}` | 必须透传原路径、`Authorization: Bearer`、`Range` 和精确的 `Content-Length`；单块最大 `1 MiB`，全链路任意一级代理的请求体上限均不得低于 `1m` |
| 日志隐私 | 模板已设置 `access_log off`。同时请核查宿主机其他前置代理、CDN 或集中日志采集器，确保不记录传输 URL、Authorization 票据或正文 |

测试并重载 Nginx 配置：

```sh
sudo nginx -t && sudo nginx -s reload
```

## 第四步：放行防火墙并验收

确认外部可访问：
- `443/TCP` → Nginx
- `7882/UDP` → LiveKit 主机（内外端口保持 `7882` 一致）
- `18115/TCP` 与 `7880/TCP` 均不可从公网直达

接下来前往 [上线验收与首位管理员引导](/hosting/verification) 比对直连与公网发现清单、获取连接码并批准首位管理员。

---

**参考源码**：[`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf) · [`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/httpserver/home.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) · [`internal/httpapi/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go)
