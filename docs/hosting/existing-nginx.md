---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "已有 Nginx 与 HTTPS 证书时如何接入 Chirp：按代理部署位置选择上游，配置 WebSocket 与附件分块转发，并验证公网入口。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 接入已有的 Nginx

如果你的域名和 HTTPS 证书已经托管在现有的 Nginx 上，继续由它负责 TCP 443 入口和证书续期即可。若原证书采用 HTTP-01 验证，记得保留通往这台代理的公网 TCP 80 和原有验证路径。这种场景下，Chirp 只需启动 `app` 和 `livekit` 两个服务；语音流量直走 UDP 7882，不经过 Nginx。

## 1. 先确定 Nginx 在哪里 {#upstream}

| Nginx 的位置 | `proxy_pass` 应指向哪里 |
| --- | --- |
| 与 Docker 同机直接安装 | 保持 `http://127.0.0.1:18115`，下方模板即按此编写 |
| 运行在另一个容器内 | 将代理加入受控的 Compose 网络，改为 `http://app:18115`（容器内的 `127.0.0.1` 指向的是它自身） |
| 部署在另一台主机 | 使用仅允许该反代访问的受保护私网地址，并同步调整 `CHIRP_HTTP_PUBLISH_IP` 和防火墙规则 |

Nginx 到 `app` 这一段走的是明文 HTTP，且附件请求会携带访问凭据。请严格限制能够触及上游的主机、容器与日志采集器，切勿将 TCP 18115 或 7880 暴露给公网。

## 2. 拉取镜像并启动 {#start}

**已经按本页配置跑起了 `app` 和 `livekit`？** 刚完成初始化的站点请先[取走根备份](/hosting/#backup)，随后[检查两个服务的状态](#ready)，确认内置 `nginx` 并未运行、站点地址与上游绑定都无误，再进入[第 3 步](#proxy)。

::: details 已有站点从内置 HTTPS 改用自己的 Nginx
以下流程仅适用于采用仓库根目录编排、且只打算更换反向代理的现有站点。**整个过程务必保留原有的完整 HTTPS 地址、站点数据与镜像，跳过下方的新站表单和初始化步骤。**

1. 先把新代理的证书、续期机制和[转发规则](#proxy)准备妥当，并记下原站点入口与邀请。接着用建站时的 root 终端[核对原项目与挂载，停机并完成备份](/hosting/maintenance#stop)；保留原 `.env`，此时先不要重启原站。
2. 在原部署目录停掉内置 Nginx，释放 443 以及它占用的 HTTP 端口，并确认容器已停止、目标端口已经空出。

```sh
cd /data/chirp &&
  docker compose --profile https stop nginx &&
  docker compose --profile https ps -a nginx
```

3. 确认内置代理已停止写入后，单独备份整份 `secrets/swag/` 并限制访问权限。确保站点随时可回退，再**编辑原来的 `.env`** 文件：删去 `COMPOSE_PROFILES=https`，把 `CHIRP_PUBLIC_ORIGIN` 明确写成原站完整地址，并对照第 1 步核对 `CHIRP_HTTP_PUBLISH_IP`。然后清除当前终端可能残留的环境变量覆盖，校验新配置。

```sh
cd /data/chirp &&
  unset COMPOSE_PROFILES &&
  docker compose config -q &&
  docker compose config --services &&
  docker compose config --images
```

4. 此时服务列表应只剩 `app` 和 `livekit`。接着[只执行镜像 ID 检查](/hosting/operations#same-images)：看到两项都与原容器一致且末尾显示 `OK` 后，直接回到这里，不要运行那一页的重建命令。核对数据挂载未发生变化，即可重新拉起服务。

```sh
cd /data/chirp &&
  docker compose up -d --no-build --pull never \
    --wait --wait-timeout 600 app livekit &&
  docker compose ps
```

等两项都变为 `healthy`，再按[第 3 步](#proxy)启用新代理；入口验收通过前保持访问隔离。如果切换失败，先停掉新代理并确认端口已释放，再恢复旧配置与端口绑定，核对无误后重启原服务。全程不要清空数据，也不要让两套代理同时争抢 443 端口。
:::

新站请按下面的步骤配置并拉取镜像；如果已经在别处离线初始化过站点，拉完镜像后直接传入数据，跳过自动初始化即可。

还没准备好部署目录的，先按[快速部署](/hosting/#files)下载三个文件；已完成第 2 步的直接往下填配置。这里由你自己的 Nginx 负责 HTTPS，因此保持 `COMPOSE_PROFILES=https` 关闭。

1. 以 root 运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 在下方填入客户端连接的域名和媒体主机的公网 IPv4，点击「复制 .env」，再回到编辑器粘贴。
3. 保存前重点核对以下两项设置：
   - **公网端口不是 443**　把 `CHIRP_PUBLIC_ORIGIN` 改成带端口的完整地址（例如 `https://voice.example.org:8443`），并让 Nginx 监听和防火墙规则与之保持一致。
   - **Nginx 部署在另一台主机**　把 `CHIRP_HTTP_PUBLISH_IP` 从回环地址改为 Docker 主机上受保护的私网 IP；后续的代理配置和清单核对命令都要使用这个地址加上 `:18115`。
4. 按 Esc，输入 `:wq` 回车保存。

<DeploymentPicker mode="existing" />

<<< @/.vitepress/snippets/pull-app.sh

此时镜像列表里应该只有 Chirp 和 LiveKit，最后一行需显示 `2027.1.1.B1-beta`。

**打算在自己的电脑上离线初始化？** 请停在这里，转去[离线创建站点](/hosting/manual#create)；已经建好的，直接[传输数据](/hosting/manual#transfer)。下面这条启动命令仅用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

最后一步由 Compose 等待服务就绪，最长 600 秒。**若目录中出现 `.initializing`，务必先按[初始化中断](/hosting/maintenance#interrupted)处理；** 已经生成 `root-backup` 且没有中断标记的，先[取走站点根备份](/hosting/#backup)。

### 备份后，先检查两个服务 {#ready}

哪怕刚才启动报错，也可以在原编排目录运行 `docker compose ps -a` 查看状态（快速部署在 `/data/chirp`，源码部署则在原来的 `deploy/`）。

- **快速部署**　等待 `app` 和 `livekit` 两项都显示为 `healthy`。
- **源码部署**　等待 `app` 显示为 `healthy` 并确认 `livekit` 处于运行状态。由于 `deploy/compose.yaml` 没有为 LiveKit 配置健康检查，配好代理后请直接通过[实际通话](/hosting/verification#first-room)验证语音是否畅通。

若缺少服务或状态异常，先按[启动排错](/hosting/troubleshooting#startup)定位问题。

## 3. 配置一个独立域名 {#proxy}

在 Nginx 的 `http` 块中引入这份[仓库模板](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf)，将域名和两条证书路径替换为真实值；若公网端口不是 443，同步调整 `listen` 指令。代码较长时可左右滑动查看或一键复制全文。请对照第 1 步修改**每一处** `proxy_pass`——跨主机部署时建议直接全文搜索 `127.0.0.1:18115`，确认 7 处都已替换干净。如果该域名原本就有 `server` 块，将规则合并进去，但保持 `map` 留在 `http` 层。

<<< @/.vitepress/snippets/site.nginx

**最容易漏掉的三处细节**

- `/v6/tunnel` 必须支持 [WebSocket 升级](https://nginx.org/en/docs/http/websocket.html)。如果请求被前置登录页拦住，或者被跳转到了别的域名，哪怕首页打得开，客户端也无法登录。
- 发现清单和附件请求都不应该被缓存；分块路径须同时放行 `GET` 与 `PUT`，原样保留请求路径、`Authorization`、`Range` 以及上传时的 `Content-Length`（单个分块上限为 1 MiB）。
- 模板默认关闭了访问日志与双向缓冲，但也别忘了检查上游网关、错误日志和调试系统，避免无意间记录凭据、传输路径或请求正文。

## 4. 检查并加载配置 {#reload}

下面这条命令适用于**正在运行**的 Nginx。如果新代理尚未启动，请先确认旧代理已释放端口，执行 `nginx -t` 校验语法，通过后再由主机的服务管理器启动；语法有误时先修复报错，不要覆盖当前配置。

```sh
nginx -t && nginx -s reload
```

如果 Nginx 跑在容器里，在对应容器内执行检查和重载。采用 `app:18115` 作为上游时，每次重建 `app` 后都要确认 Nginx 已解析到新容器 IP——必要时手动 reload，或参照[内置配置](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)启用动态解析。

最后从外网[用 GET 请求 `/healthz`](/hosting/verification#compare-discovery)，正常应返回 200。注意应用对 HEAD 请求返回 404，不要用 `curl -I` 来测活。模板同时转发了 `/` 和 `/assets/`，浏览器打开应能看到介绍页；`/admin` 和 `/rtc` 返回 404 属于正常保护。若入口有异常，参考[入口排查](/hosting/troubleshooting#https)。

- **新站**　[生成邀请](/hosting/verification#invite)并保存第一行，接着核对发现清单并开通首位管理员。
- **已有站点**　对照原邀请和发现清单，用原设备登录并手动结束维护模式，最后按[验收步骤](/hosting/maintenance#reopen)实测通话与文件传输。
