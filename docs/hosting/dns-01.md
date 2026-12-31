---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "公网不能开放 TCP 80 时，用内置 Nginx 和 DNS-01 申请 HTTPS 证书。以 Cloudflare 为例，单独保存受限令牌。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 不能开放 80 端口，选 DNS-01

让证书机构从 DNS 里读取一条临时 TXT 记录，就能证明你控制着这个域名。这条路线仍然需要公网 TCP 443 和 UDP 7882。它会把宿主机的 HTTP 入口放在 `127.0.0.1:8080`，避免占用公网 80。

以下示例用 Cloudflare 管理 DNS，记录选「仅 DNS」（灰云），让域名直接指向服务器。确认本机的 `127.0.0.1:8080` 空闲。已完成快速部署第 2 步的，直接填配置。还没下载文件的，请先按[快速部署前两步](/hosting/#prepare)检查主机并下载。如果 443 已有服务，改用[现有 Nginx](/hosting/existing-nginx)。

## 1. 保存配置 {#config}

先确定长期使用的域名，首次初始化会把完整 HTTPS 地址写进数据库。表单只填站点配置和联系邮箱。**请勿在本页填入 API 令牌。**

1. 以 root 运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 填好下方表单，点「复制 .env」，回到编辑器粘贴。
3. 核对内容，按 Esc，输入 `:wq` 并回车保存。

<DeploymentPicker mode="dns" />

## 2. 在服务器单独保存令牌 {#credentials}

::: details 使用其他 DNS 服务商？先找插件和凭据模板
先在 [SWAG 插件列表](https://docs.linuxserver.io/images/docker-swag/)查插件名，在 `.env` 中把 `CHIRP_DNS_PLUGIN=cloudflare` 改成自己的插件。下面两条命令都没有挂载站点目录。先列出镜像里的模板文件名。

```sh
image=docker.io/linuxserver/swag:5.10.0-ls503
docker pull "$image" &&
  docker run --rm --network none --entrypoint ls \
    "$image" /defaults/dns-conf
```

再查看适合你的凭据示例。下面以 `aliyun.ini` 为例，请换成刚才找到的文件名。

```sh
docker run --rm --network none --pull never \
  --entrypoint cat docker.io/linuxserver/swag:5.10.0-ls503 \
  /defaults/dns-conf/aliyun.ini
```

跳过 Cloudflare 的令牌申请和专用字段。把后文命令里的 `cloudflare.ini` 换成自己的文件名，按插件要求替换所有示例值，文件放在同一目录并检查权限。
:::

按 [Certbot 的 Cloudflare 指南](https://certbot-dns-cloudflare.readthedocs.io/en/stable/)创建 API 令牌，只对要签发证书的区域授予 `Zone:DNS:Edit`。令牌能改动区域内的 DNS 记录，请限制能接触这个目录的人。

首次部署用下面的命令准备一个空文件。已有配置时停下，先检查原文件。路径由本版 [SWAG 镜像](https://docs.linuxserver.io/images/docker-swag/)的 `/config/dns-conf` 映射而来。

```sh
(
  set -eu
  umask 077
  cd /data/chirp
  mkdir secrets
  install -d -m 0700 -o 65532 -g 65532 secrets/swag secrets/swag/dns-conf
  install -m 0600 -o 65532 -g 65532 /dev/null secrets/swag/dns-conf/cloudflare.ini
)
```

用私密终端里的文本编辑器打开 `/data/chirp/secrets/swag/dns-conf/cloudflare.ini`。在文件内写下面一行，把等号右侧换成真实令牌。不要把令牌粘到终端命令、`.env`、聊天或工单里。

```ini
dns_cloudflare_api_token = REPLACE_WITH_YOUR_TOKEN
```

保存后检查权限，输出应以 `65532:65532 600` 开头。编辑器若替换了文件，把所有者恢复为 `65532:65532`，模式恢复为 `600`。自动续期时仍需读取令牌。

```sh
stat -c '%u:%g %a %n' /data/chirp/secrets/swag/dns-conf/cloudflare.ini
```

::: details 只有属主或权限不符时，怎样改回来？
先核实目录和文件确实属于本站。下例只处理 Cloudflare 这一个普通文件，不会递归改动目录。

```sh
(
  set -eu
  cd /data/chirp/secrets/swag/dns-conf
  test -f cloudflare.ini && test ! -L cloudflare.ini || exit 1
  chown 65532:65532 cloudflare.ini
  chmod 600 cloudflare.ini
  stat -c '%u:%g %a %n' cloudflare.ini
)

```
:::

## 3. 拉取、启动和检查 {#start}

<<< @/.vitepress/snippets/pull.sh

先确认镜像列表里有 SWAG，再等最后一行 JSON 显示 `2027.1.1.B1-beta`。

**准备在自己的电脑上初始化？** 请在这里停下，回到[离线创建站点](/hosting/manual#create)。已创建的请[传输数据](/hosting/manual#transfer)。下面的启动命令只用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

**即使证书验证失败，也先[取走站点根备份](/hosting/#backup)。** 遇到 `.initializing` 请先看[中断处理](/hosting/maintenance#interrupted)。

### 备份后，检查服务和证书 {#ready}

最后一步由 Compose 等待各服务就绪，最长 600 秒，遇到错误可能提前退出。报错或超时后，状态列表可能没有显示。处理完备份后，单独运行 `cd /data/chirp && docker compose ps -a`。`app`、`livekit` 和 `nginx` 都应为 `healthy`。只有 `nginx` 缺失，先看[新站是否漏建代理](/hosting/troubleshooting#add-proxy)。前两项缺失或异常，先[排查启动问题](/hosting/troubleshooting#startup)。

如果 `nginx` 一直没就绪，运行 `cd /data/chirp && docker compose logs --tail=100 nginx`。检查令牌权限、凭据路径和 [TXT 记录是否已传播](https://letsencrypt.org/docs/challenge-types/)。

如果两个上游都健康，只有代理需要重试，[按改动范围选择重启或重建](/hosting/operations#proxy-only)。只改了令牌文件就不用重建应用。

[验证外网连接并开通管理员](/hosting/verification) · [Chirp 在线证书的年度换证](/hosting/renewal)
