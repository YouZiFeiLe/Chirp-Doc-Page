---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "公网无法开放 TCP 80 端口时，通过内置 Nginx 与 DNS-01 申请和续期 HTTPS 证书；以 Cloudflare 为例说明如何单独存放最小权限 API 令牌。"
---

<script setup>
import DeploymentPicker from '../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# 不能开放 80 端口，选 DNS-01

DNS-01 通过让证书机构读取域名下的一条临时 TXT 记录来验证控制权，因此不依赖公网 80 端口。不过站点仍需对外开放 TCP 443 和 UDP 7882；本方案会把宿主机的 HTTP 监听挪到 `127.0.0.1:8080`，避免占用公网 80。

下面的示例以 Cloudflare 作为 DNS 服务商，解析记录须选「仅 DNS」（灰云），让域名直连服务器；同时确认本机的 `127.0.0.1:8080` 未被占用。已经完成快速部署第 2 步的，可直接往下填配置；还没下载文件的，请先按[快速部署前两步](/hosting/#prepare)检查环境并下载。如果 443 端口上已有其他服务，请改走[现有 Nginx](/hosting/existing-nginx) 路线。

## 1. 保存配置 {#config}

先确定长期使用的域名——首次初始化会把完整的 HTTPS 地址写入数据库，之后无法仅靠改配置迁站。下方表单只收集公开的连接参数和联系邮箱。**请勿在本页填入 API 令牌。**

1. 以 root 运行 `cd /data/chirp && vi .env`，按 `i` 进入插入模式。
2. 填好下方表单，点击「复制 .env」，再回到编辑器粘贴。
3. 核对各项配置无误后，按 Esc，输入 `:wq` 回车保存。

<DeploymentPicker mode="dns" />

## 2. 在服务器单独保存令牌 {#credentials}

::: details 使用其他 DNS 服务商？先找插件和凭据模板
先去 [SWAG 插件列表](https://docs.linuxserver.io/images/docker-swag/)查出对应的插件名称，并将 `.env` 中的 `CHIRP_DNS_PLUGIN=cloudflare` 替换为你的插件名。下面两条命令均不挂载站点目录，第一条用来列出镜像里自带的凭据模板文件名：

```sh
image=docker.io/linuxserver/swag:5.10.0-ls503
docker pull "$image" &&
  docker run --rm --network none --entrypoint ls \
    "$image" /defaults/dns-conf
```

找到对应文件名后，用第二条命令查看模板内容（下面以 `aliyun.ini` 为例，请换成你查到的文件名）：

```sh
docker run --rm --network none --pull never \
  --entrypoint cat docker.io/linuxserver/swag:5.10.0-ls503 \
  /defaults/dns-conf/aliyun.ini
```

后续跳过 Cloudflare 的令牌申请与专用字段说明，把下文命令中的 `cloudflare.ini` 替换成自己的文件名，按插件要求填入真实凭据，放在同一目录并核对属主与权限即可。
:::

参考 [Certbot 的 Cloudflare 指南](https://certbot-dns-cloudflare.readthedocs.io/en/stable/)创建 API 令牌，并只为需要签发证书的区域授予 `Zone:DNS:Edit` 权限。由于该令牌能够修改整个区域内的 DNS 记录，请严格限制可访问凭据目录的人员。

首次部署时，用下面的命令提前建好空凭据文件；若目录里已有旧配置，请先停下来核对原文件。该路径对应本版 [SWAG 镜像](https://docs.linuxserver.io/images/docker-swag/)内的 `/config/dns-conf`。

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

在私密终端中用文本编辑器打开 `/data/chirp/secrets/swag/dns-conf/cloudflare.ini`，写入下面这一行，并将等号右侧替换为真实令牌。切勿把令牌粘贴到终端命令、`.env`、聊天记录或求助工单中。

```ini
dns_cloudflare_api_token = REPLACE_WITH_YOUR_TOKEN
```

保存后检查文件权限，输出应以 `65532:65532 600` 开头。如果编辑器在保存时替换了原文件导致属主或权限变化，务必改回 `65532:65532` 和 `600`，因为自动续期时 SWAG 仍要持续读取这枚令牌。

```sh
stat -c '%u:%g %a %n' /data/chirp/secrets/swag/dns-conf/cloudflare.ini
```

::: details 只有属主或权限不符时，怎样改回来？
动手前先确认目录和文件确实属于当前站点。下面这段命令只处理 `cloudflare.ini` 这一个普通文件，不会递归修改整个目录。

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

先确认镜像列表中包含 SWAG，再核对最后一行 JSON 输出的是 `2027.1.1.B1-beta`。

**打算在自己的电脑上离线初始化？** 请停在这里，转去[离线创建站点](/hosting/manual#create)；已经建好的，直接[传输数据](/hosting/manual#transfer)。下面这条启动命令仅用于在服务器上自动建站。

<<< @/.vitepress/snippets/start.sh

**即便证书验证暂时失败，也务必先[取走站点根备份](/hosting/#backup)。** 如果目录里出现 `.initializing`，先按[中断处理](/hosting/maintenance#interrupted)排查。

### 备份后，检查服务和证书 {#ready}

最后一步由 Compose 等待各服务就绪，最长 600 秒，遇到错误可能会提前退出，因而状态列表未必完整显示。取走备份后，请单独运行 `cd /data/chirp && docker compose ps -a`，确认 `app`、`livekit` 和 `nginx` 三项均为 `healthy`。如果只有 `nginx` 缺失，先看[新站是否漏建代理](/hosting/troubleshooting#add-proxy)；若前两项缺失或异常，则优先[排查启动问题](/hosting/troubleshooting#startup)。

如果 `nginx` 长时间未能就绪，运行 `cd /data/chirp && docker compose logs --tail=100 nginx`，重点检查令牌权限、凭据文件路径以及 [TXT 记录是否已经生效](https://letsencrypt.org/docs/challenge-types/)。

只要两个上游都健康、只有代理需要重试，直接[按改动范围选择重启或重建](/hosting/operations#proxy-only)即可；仅修改了令牌文件，不需要重建应用容器。

[验证外网连接并开通管理员](/hosting/verification) · [Chirp 在线证书的年度换证](/hosting/renewal)
