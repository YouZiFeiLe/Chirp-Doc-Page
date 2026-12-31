---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "在空服务器上使用内置 Nginx 与 HTTP-01 自动申请和续期 HTTPS 证书，涵盖域名与端口检查、SWAG 日志排查，以及域名证书与站点在线证书的区别。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 能开放 80 端口，选 HTTP-01

这是[快速部署](/hosting/)默认的 HTTPS 方案。在一台干净的服务器上，它能省去手动安装 Nginx、申请证书和配置反代的麻烦。如果你的站点已经通过快速部署跑起来了，可以直接跳到[验证和续期](#renew)。

## 启动前检查 {#prepare}

1. 先确定长期使用的域名，并将其直接解析到这台服务器。首次初始化会把完整的 HTTPS 地址写入数据库，日后单改 `.env` 无法更换站点地址。示例中的 `0.0.0.0:80` 只绑定了 IPv4；如果你同时保留了 AAAA 记录，请另行确认 IPv6 流量也能经由 80 和 443 抵达同一入口。申请阶段不要让 CDN 代理验证请求。
2. 在云安全组和主机防火墙中放行 TCP 80、443 以及 UDP 7882；若主机位于路由器后方，记得做好端口转发，并排查是否有其他进程正占用 80 或 443。
3. 服务器上已经跑着其他 HTTPS 站点时，请改走[现有 Nginx](/hosting/existing-nginx) 路线；无法对外开放 80 端口，则改用 [DNS-01](/hosting/dns-01)。
4. 确认采用 HTTP-01 后，若尚未准备部署文件，先按[下载步骤](/hosting/#files)把它们放到 `/data/chirp`。

以 root 运行 `cd /data/chirp && vi .env`，按 `i` 进入编辑模式，粘贴下方生成的配置；核对无误后按 Esc，输入 `:wq` 回车保存。

<DeploymentPicker />

## 拉取和启动 {#start}

<<< @/.vitepress/snippets/pull.sh

拉取完成后，先确认镜像列表中包含 SWAG，再核对最后一行 JSON 输出的是 `2027.1.1.B1-beta`。若结果不符，先检查镜像名称、摘要与 `.env` 配置，不要急着启动。

**打算在自己的电脑上离线初始化？** 请停在这里，转去[离线创建站点](/hosting/manual#create)；已经建好的，直接[传输数据](/hosting/manual#transfer)。下面这条启动命令仅用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

脚本会先初始化站点，最后由 Compose 等待所有服务就绪，最长等待 600 秒。**无论证书最终有没有申请成功，都请先[取走根备份](/hosting/#backup)。** 只要目录里存在 `.initializing`，哪怕已经看到了 `root-backup`，也必须先按[初始化中断](/hosting/maintenance#interrupted)排查，切勿清空目录重来。

## 验证和续期 {#renew}

[SWAG](https://docs.linuxserver.io/images/docker-swag/) 将 Nginx 与 Certbot 打包在同一个容器内。首次签发和后续续期时，证书机构都会从公网访问你域名下的一条临时路径来验证域名控制权；因此 [HTTP-01 要求公网 80 端口保持可达](https://letsencrypt.org/docs/challenge-types/)，拿完首张证书后也不能把它关掉。

续期过程中 Nginx 可能会短暂停止，仓库内置的 [`20-wait-for-nginx` 钩子](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)会自动等待它让出端口，交由 Certbot 完成验证。建议为域名证书单独设置到期监控，它与 [Chirp 每年签发的在线证书](/hosting/renewal)各自独立计时。

```sh
cd /data/chirp && docker compose ps -a
cd /data/chirp && docker compose logs --tail=100 nginx
```

- 启动报错或超时后，单独执行上面两条命令，并优先[检查应用和 LiveKit 状态](/hosting/troubleshooting#startup)，不要重新初始化站点。
- 如果 `nginx` 显示 `Exited`（已退出）、`unhealthy`（健康检查失败）或长时间停在 `starting`，请先从日志里排查域名解析、端口连通性和证书报错，避免在问题未解前反复触发证书申请。
- 正常启动后，[从外网发送 GET 请求](/hosting/verification#compare-discovery)访问 `https://你的域名/healthz`，应返回 HTTP 200；内置反代访问根路径 `/` 返回 404 属于正常现象。
- 容器列表里看不到 `nginx` 时，先分清究竟是[新站漏建还是旧站容器丢失](/hosting/troubleshooting#add-proxy)。

只要两个上游服务都健康、仅仅是证书验证没过，先把域名解析、端口或验证配置修好，再[根据改动范围选择重试方式](/hosting/operations#proxy-only)。

[核对公开清单和邀请](/hosting/verification) · [排查只有登录没声音](/hosting/troubleshooting#media)
