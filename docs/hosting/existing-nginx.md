---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "已有证书时如何让 Nginx 接入 Chirp。按代理位置选上游，转发 WebSocket 和附件分块，再测试公开入口。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 接入已有的 Nginx

域名和 HTTPS 证书已经在 Nginx 上？继续让它处理 TCP 443 和证书续期。原证书使用 HTTP-01 时，保留通往这台代理的公网 TCP 80 和原有验证路径。Chirp 只启动 `app` 和 `livekit`。语音走 UDP 7882，不需要 Nginx 转发。

## 1. 先确定 Nginx 在哪里 {#upstream}

| Nginx 的位置 | `proxy_pass` 应指向哪里 |
| --- | --- |
| 和 Docker 同一台主机，直接安装 | 保持 `http://127.0.0.1:18115`。下面示例按此编写 |
| 另一个容器 | 让代理加入受控的 Compose 网络，改用 `http://app:18115`。容器里的 `127.0.0.1` 是它自己 |
| 另一台主机 | 用只允许该反代访问的受保护私网地址，并相应调整 `CHIRP_HTTP_PUBLISH_IP` 和防火墙 |

从 Nginx 到 `app` 的这一段是明文 HTTP，附件请求会带访问凭据。请限制能访问上游的主机、容器和日志采集器。不要把 TCP 18115 或 7880 对公网开放。

## 2. 拉取镜像并启动 {#start}

**已按本页配置启动 `app` 和 `livekit`？** 刚建好站，请先[取走根备份](/hosting/#backup)。再[检查两个服务](#ready)，确认内置 `nginx` 没有运行、站点地址和上游绑定都正确，才进入[第 3 步](#proxy)。

::: details 已有站点从内置 HTTPS 改用自己的 Nginx
以下步骤只适用于使用仓库根目录编排、只更换代理的站点。**保留原来的完整 HTTPS 地址、站点数据和镜像。跳过下方新站表单和初始化。**

1. 先准备好新代理的证书、续期方式和[转发规则](#proxy)。记下原入口和邀请。请用建站的 root 终端，[核对原项目与挂载，停机并备份](/hosting/maintenance#stop)。保留原 `.env`，先不要重启原站。
2. 在原部署目录停掉内置 Nginx，让出 443 和它占用的 HTTP 端口。确认容器已停止，新代理要用的端口已空出。

```sh
cd /data/chirp &&
  docker compose --profile https stop nginx &&
  docker compose --profile https ps -a nginx
```

3. 确认内置代理已停止写入，再单独备份整个 `secrets/swag/`，限制访问。确认站点可以恢复，才**编辑原来的 `.env`**，删掉 `COMPOSE_PROFILES=https`，把 `CHIRP_PUBLIC_ORIGIN` 明确设为原站完整地址。按第 1 步核对 `CHIRP_HTTP_PUBLISH_IP`。清除当前终端的覆盖值，检查启动配置。

```sh
cd /data/chirp &&
  unset COMPOSE_PROFILES &&
  docker compose config -q &&
  docker compose config --services &&
  docker compose config --images
```

4. 服务列表应只有 `app` 和 `livekit`。[只执行镜像 ID 检查](/hosting/operations#same-images)。看到两项都和原容器一致、最后显示 `OK`，就回到这里，跳过那一页的重建命令。确认数据挂载没变，再启动。

```sh
cd /data/chirp &&
  docker compose up -d --no-build --pull never \
    --wait --wait-timeout 600 app livekit &&
  docker compose ps
```

两项都显示 `healthy` 后，按[第 3 步](#proxy)启用新代理。入口验收前保持隔离。若切换失败，先停新代理并确保端口空闲，再恢复原配置和绑定，核对后重新启动原服务。不要清空数据，也不要让两个代理争用 443。
:::

新站按下面的步骤配置并拉取镜像。在别处生成过站点的用户，拉取后再传入数据，跳过自动初始化。

如果还没准备部署目录，先按[快速部署](/hosting/#files)下载三个文件。已完成快速部署第 2 步的，直接填配置。这里由你自己的 Nginx 负责 HTTPS，请保持 `COMPOSE_PROFILES=https` 关闭。

1. 以 root 运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 在下方填写客户端连接的域名和媒体主机的公网 IPv4，点「复制 .env」，回到编辑器粘贴。
3. 保存前检查两项设置。
   - **公网端口不是 443**　把 `CHIRP_PUBLIC_ORIGIN` 改为完整地址，例如 `https://voice.example.org:8443`。Nginx 监听和防火墙也要一致。
   - **Nginx 在另一台主机**　把 `CHIRP_HTTP_PUBLISH_IP` 从回环地址改为 Docker 主机上受保护的私网 IP。代理和后续核对清单的命令都要用这个地址加 `:18115`。
4. 按 Esc，输入 `:wq` 并回车保存。

<DeploymentPicker mode="existing" />

<<< @/.vitepress/snippets/pull-app.sh

镜像列表应只有 Chirp 和 LiveKit。核对最后一行是否显示 `2027.1.1.B1-beta`。

**准备在自己的电脑上初始化？** 请在这里停下，回到[离线创建站点](/hosting/manual#create)。已创建的请[传输数据](/hosting/manual#transfer)。下面的启动命令只用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

最后一步由 Compose 等待服务就绪，最长 600 秒。**出现 `.initializing` 时，先处理[初始化中断](/hosting/maintenance#interrupted)。** 已生成 `root-backup` 且没有中断标记，先[取走站点根备份](/hosting/#backup)。

### 备份后，先检查两个服务 {#ready}

即使启动报错，也可以在原编排目录运行 `docker compose ps -a`。快速部署的目录是 `/data/chirp`，源码部署请用原来的 `deploy/`。

- **快速部署**　等 `app` 和 `livekit` 都显示 `healthy`。
- **源码部署**　等 `app` 显示 `healthy`，确认 `livekit` 正在运行。`deploy/compose.yaml` 没给 LiveKit 配健康检查。配好代理后，请用[实际通话](/hosting/verification#first-room)验证声音。

缺少服务或状态异常，先看[启动排错](/hosting/troubleshooting#startup)。

## 3. 配置一个独立域名 {#proxy}

在 Nginx 的 `http` 块中引入这份[仓库模板](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf)。把域名和两个证书路径换成真实值。端口不是 443 时，同步调整 `listen`。长行可横滑或复制全文。按第 1 步修改**每一处** `proxy_pass`。跨主机时，搜索 `127.0.0.1:18115`，确认 7 处都已替换。域名已有 `server` 块时，将规则合并进去，保留 `map` 在 `http` 层。

<<< @/.vitepress/snippets/site.nginx

**容易漏掉的三处设置**

- `/v6/tunnel` 必须支持 [WebSocket 升级](https://nginx.org/en/docs/http/websocket.html)。若请求被登录页拦截或跳转到别的域名，能打开首页也无法登录。
- 发现清单和附件都不应被缓存。分块路径要允许 `GET` 和 `PUT`，保留原路径、Authorization、Range 和上传的 Content-Length。最大一块是 1 MiB。
- 模板关闭了访问日志和双向缓冲。也检查上游网关、错误日志和调试系统，避免记录凭据、传输路径和正文。

## 4. 检查并加载配置 {#reload}

以下命令适用于**正在运行**的 Nginx。若新代理尚未启动，先确认旧代理已让出端口，执行 `nginx -t`，通过后再用该主机的服务管理器启动。语法检查失败时保留当前配置，先修好报错。

```sh
nginx -t && nginx -s reload
```

如果 Nginx 在容器内，在该容器中检查和重载。用 `app:18115` 时，重建 `app` 后要确认 Nginx 解析到了新地址，必要时重新加载，或参考[内置配置](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)的动态解析。

从外网[用 GET 请求 `/healthz`](/hosting/verification#compare-discovery)，应返回 200。这个应用对 HEAD 返回 404，别用 `curl -I` 判断。模板还转发 `/` 和 `/assets/`，浏览器能看到介绍页。`/admin` 和 `/rtc` 返回 404 是正常的。[入口异常怎么查](/hosting/troubleshooting#https)

- **新站**　[生成邀请](/hosting/verification#invite)，保存第一行，再核对清单并开通管理员。
- **已有站点**　对照原邀请和发现清单，用原设备登录，手动结束维护，按[验收步骤](/hosting/maintenance#reopen)试通话和文件。
