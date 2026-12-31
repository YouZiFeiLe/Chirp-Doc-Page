---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "空服务器用内置 Nginx 申请和续期 HTTPS 证书。核对域名与端口，查看 SWAG 日志，区分域名证书和站点在线证书。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 能开放 80 端口，选 HTTP-01

[快速部署](/hosting/)默认用这条路线。对一台空服务器，它省去了手动安装 Nginx、申请和配置证书的步骤。已经按快速部署启动过的站点，可以直接看[验证和续期](#renew)。

## 启动前检查 {#prepare}

1. 先选好长期使用的域名，直接解析到这台服务器。首次启动会把完整 HTTPS 地址记入数据库，之后单改 `.env` 无法更换站点地址。示例的 `0.0.0.0:80` 只绑定 IPv4。保留 AAAA 记录时，另行确认 IPv6 也能通过 80 和 443 到达同一入口。暂时不要让 CDN 代理挑战请求。
2. 在云安全组和主机防火墙放行 TCP 80、443 和 UDP 7882。路由器后的主机还要转发端口。检查是否有别的服务占用了 80 或 443。
3. 已有 HTTPS 站点时，改用[现有 Nginx](/hosting/existing-nginx)。无法开放公网 80 时，选 [DNS-01](/hosting/dns-01)。
4. 确认使用 HTTP-01 后，若还没有下载文件，先按[下载步骤](/hosting/#files)准备 `/data/chirp`。

用 root 运行 `cd /data/chirp && vi .env`，按 `i`，粘贴下方生成的配置。按 Esc，输入 `:wq` 并回车保存。

<DeploymentPicker />

## 拉取和启动 {#start}

<<< @/.vitepress/snippets/pull.sh

先确认镜像列表里有 SWAG，再等最后一行 JSON 显示 `2027.1.1.B1-beta`。没看到时，先检查镜像名称、摘要和 `.env`。

**准备在自己的电脑上初始化？** 请在这里停下，回到[离线创建站点](/hosting/manual#create)。已创建的请[传输数据](/hosting/manual#transfer)。下面的启动命令只用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

脚本先建站，最后由 Compose 等待服务就绪，最长 600 秒。**无论证书有没有申请成功，先[取走根备份](/hosting/#backup)**。只要存在 `.initializing`，即使已有 `root-backup`，也请先按[初始化中断](/hosting/maintenance#interrupted)处理。不要清空目录重试。

## 验证和续期 {#renew}

[SWAG](https://docs.linuxserver.io/images/docker-swag/) 把 Nginx 和 Certbot 放在一个容器里。签发或续期时，证书机构会从公网访问域名下的一条临时路径，验证你能控制这个域名。[HTTP-01 要求使用 80 端口](https://letsencrypt.org/docs/challenge-types/)。首次签发后也要保留这条路。

续期时 Nginx 可能短暂停止。仓库的 [`20-wait-for-nginx` 钩子](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)会等它让出端口，供 Certbot 完成验证。为域名证书单独设置到期监控。它和 [Chirp 每年签发的在线证书](/hosting/renewal)有各自的有效期。

```sh
cd /data/chirp && docker compose ps -a
cd /data/chirp && docker compose logs --tail=100 nginx
```

- 报错或超时后，单独运行上面两条命令。先[检查应用和 LiveKit](/hosting/troubleshooting#startup)，不要重新初始化。
- `nginx` 显示 `Exited`（已退出）、`unhealthy`（健康检查失败）或长时间停在 `starting`，先从日志里查域名解析、端口和证书错误。不要反复申请证书。
- 正常启动后，[从外网发送 GET 请求](/hosting/verification#compare-discovery)，地址是 `https://你的域名/healthz`，应返回 HTTP 200。内置配置访问根路径 `/` 得到 404 是正常的。
- 没有 `nginx`？先区分[新站漏建和旧站容器丢失](/hosting/troubleshooting#add-proxy)。

如果两个上游都健康，只有证书验证没通过，先修正解析、端口或验证配置，再按[这次改动选择重试方式](/hosting/operations#proxy-only)。

[核对公开清单和邀请](/hosting/verification) · [排查只有登录没声音](/hosting/troubleshooting#media)
