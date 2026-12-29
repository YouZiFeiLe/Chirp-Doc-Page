---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 为应用商店审核或独立体验搭建完全隔离的 Chirp V6 演示站点：chirp init-demo、chirp serve --demo、预置 Robin/Wren/Finch 演示账号包与严格安全边界。
---

# 独立体验与送审站点（`--demo`）

当你需要向 Apple App Store / Mac App Store 审核人员提供可立刻登录测试语音房、空间管理与自助删除账号功能的真实站点，或想为朋友搭建一台与生产环境完全隔离的试玩站时，可以使用 Chirp V6 内置的**独立演示站点模式**（`chirp init-demo` + `chirp serve --demo`）。

::: danger 铁律：严禁在生产站点上启用 `--demo`
`chirp init-demo` 只接受**全新空白的数据目录**，且必须部署在**独立的域名、独立的数据目录、独立的 Compose 项目名（`chirp-review`）和独立的宿主机/隔离环境**上。切勿将现有生产库改用 `--demo` 启动，也切勿把演示站当作熟人长期使用的正式站点。
:::

## 演示站点与常规生产站点的唯一区别

在端到端加密、后量子 TLS 1.3 隧道、60 秒无感换轮与房间安全等级方面，演示站点与生产站点**完全一致**，唯一放宽的规则被严格锁定在一个极小范围内：

- 初始化阶段（`chirp init-demo`）会由站点离线根额外签署一份 `data/keys/demo-recovery` 策略清单，其中固定列出 3 个预置演示账号的 ML-DSA-87 账号根公钥。
- 仅当服务以 **`chirp serve --demo`** 启动，且 `demo-recovery` 经站点离线根验签有效时，这 3 个预置演示账号凭各自 `.chirpkey` 提交 `/recover` 恢复申请可获得**自动批准**（免去审核人员等待人工审批的环节）。
- **其他任何账号的注册与恢复不受影响**：任何新注册申请或不在清单内的恢复请求仍按标准流程需要管理员在应用内审批；`chirp init-demo` 也不会把任何用户恢复密钥或密码写入服务端数据库或 `data/keys/`。

## 三个预置演示账号的分工

执行初始化后，离线输出目录会生成 `server-root.chirproot`、`Chirp-Demo.zip`（含 3 个 `.chirpkey`）与一份英文/双语审核说明 `Chirp-App-Review.txt`：

| 演示账号 | 站内角色 | 建议用途 |
| --- | --- | --- |
| **`Robin`** | 站点管理员（Admin） | 演示完整登录、语音房通话、聊天、传文件，以及「空间管理」审批、建房、踢人与维护窗口 |
| **`Wren`** | 普通成员 | 与 `Robin` 在两台设备上同时加入同一房间，演示双人语音、房内 PQ-SAS 安全等级升级与无感换轮 |
| **`Finch`** | 普通成员（专供删号测试） | 专用于测试 macOS、iOS / iPadOS、Windows 或 Android 端的「删除账号」不可逆自助注销流程，避免误删前两个主演示账号 |

::: tip 每次重新送审建议重建演示站
`Finch` 被自助删除后无法再恢复，`Robin` 或 `Wren` 的状态也可能在审核测试中被修改。每次新一轮正式审核前，建议直接清空旧审核目录并在空目录重新运行一次 `init-demo`，生成干净的新资料包。
:::

## 一键初始化与启动（`deploy/init-demo.sh`）

在空白的 Linux `x86_64` 主机上，先从待送审提交构建服务端镜像并标记为 `chirp-server:review`：

```sh
docker build --platform linux/amd64 -f deploy/Dockerfile --target app -t chirp-server:review .
docker pull --platform linux/amd64 livekit/livekit-server:v1.14.1
```

然后以交互终端运行 [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh)，依次传入**独立审核域名**、**媒体主机公网 IPv4** 与**宿主机离线输出父目录**（例如 `/mnt/chirp-offline`）：

```sh
sh deploy/init-demo.sh https://review.example.org 203.0.113.10 /mnt/chirp-offline
```

脚本会自动完成以下安全检查与初始化动作：
1. 校验当前主机不存在已有的 `chirp` 或 `chirp-review` 容器/卷，也不覆盖已有 `/data/chirp-review` 目录。
2. 在 `/data/chirp-review` 中准备 `compose.yaml`、`compose.override.yaml`（来自 [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml)，将项目名设为 `chirp-review` 并以 `serve --demo` 启动 `app`）、`.env` 与 `livekit.yaml`。
3. 在 `--network none --read-only --cap-drop ALL` 的临时容器中执行 `chirp init-demo --origin https://review.example.org --out /offline/kit`，交互输入离线根口令并输出审核包至 `/mnt/chirp-offline/chirp-review/kit/`。

随后取走并妥善保管离线输出目录（内含 `server-root.chirproot`、`Chirp-Demo.zip` 与 `Chirp-App-Review.txt`），配置好外层 Nginx HTTPS 转发（同[接入已有 Nginx 和证书](/hosting/existing-nginx)）并启动服务：

```sh
cd /data/chirp-review
docker compose -p chirp-review up -d --no-build --wait --wait-timeout 90
docker compose -p chirp-review exec app chirp healthcheck
```

## 自动化边界测试（`TestDemoReview`）

仓库内附带了专门的集成测试 [`internal/testv6/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) 与 [`internal/store/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/demo_test.go)，自动验证：
- 未开启 `--demo` 时即使存在清单也不会自动审批；
- 篡改 `demo-recovery` 清单或使用非清单根公钥提交恢复均会被拒绝；
- `Robin`、`Wren`、`Finch` 的完整恢复、入房与自助删除闭环正确无误。

---

**参考源码**：[`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) · [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml) · [`internal/authorization/demo.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [`internal/store/demo.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/demo.go) · [`internal/testv6/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)
