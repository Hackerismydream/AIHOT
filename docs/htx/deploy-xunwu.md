# 黄同学 AI 脉动：Xunwu 部署方案

本阶段仅完成本机准备和远程只读检查，下面的远程变更命令**尚未执行**。上线前由用户确认部署、条款和隐私模板，以及模型充值额度。仅使用 fork 的 `htx`；`main` 留作同步上游。

## 配置与预算

运行目录 `/opt/htx-pulse`，独立 Compose 项目 `htx-pulse`，不修改其他服务或代理。使用本目录 `compose.yaml`，初始所有采集、模型和推送开关关闭。日报 08:00，北京时间（引擎窗口按北京时间计算，容器 TZ=Asia/Shanghai）。没有现成周月报关闭配置，按约定保留默认周一 10:00、每月一日 10:30。

本机首次运行：在仓库根目录 `node scripts/init-env.ts >/dev/null`，仅在不存在 `.env` 时运行；将其中 SITE_URL 设为 `http://localhost:3308`，COLLECT_ENABLED 与 MODEL_CALLS_ENABLED 设 false。脚本生成管理员和数据库凭据，勿打印 `.env`，勿提交。模型的非密钥默认配置为：

```dotenv
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_MODEL=deepseek-flash
LLM_EXTRA_JSON={"thinking":{"type":"disabled"}}
```

用户自行创建权限 600 的 `/Users/huangwanjia/.config/htx/aihot-llm.env`，仅含 `LLM_API_KEY=…`。Agent 只检查 `test -f`，不读取、打印或复制该文件。Compose 最后一个 env_file 指向它，覆盖前面空的 key；模型关闭时文件可以不存在。远程上线时用户自行放置 `/opt/htx-pulse/models.env`，并将 `HTX_MODEL_ENV_FILE` 设为该路径。密钥由 Compose 注入后端运行环境，前端不接收。不要执行 `compose config`、`docker inspect` 环境输出或其他会展开密钥的诊断命令。

`init-budget.ts` 在首次 setup 时将默认模型 `llm` 的上限设为每分钟 20、每小时 120、滚动 24 小时 1000 次（包括重试）；随后保留后台手动修改。后台「设置 → 付费请求上限」可以调整。这是**请求上限，不是 5 美元硬上限**；用户在 DeepSeek 控制充值金额，实跑后根据实际 token 用量核算。本项目不配置向量服务、X、Jina、公众号付费服务或出网代理。原生后台统计 token 与估算费率不等于实际扣款。

首次导入每源最多 4 条，24 源上限约 96 条；按上游示例 152 条 / 930 次（约 6.1 次/条）推算，约 586 次模型请求，**只是容量估算**，不是本次实测。之后每天新收 N 条约 6N 次，正文翻译、归组复核和重试可增加调用；上限只会暂停后续请求，不能保证每天处理完。日报编排本身不调模型。美元估算待用户提供 key 并实跑后补，不凭空承诺费用。

## 镜像在本机构建并传输

以下示例在仓库根目录执行，`REV` 手工替换为已审核提交短号。Apple Silicon 本机也必须指定 linux/amd64；本机测试所用原生 arm64 镜像不用于 Xunwu。先检查本机 `docker buildx version`，缺失时安装对应插件；不在服务器构建。

```sh
docker buildx build --platform linux/amd64 --load -t htx-pulse:REV .
docker pull --platform linux/amd64 postgres:17-alpine
docker save htx-pulse:REV postgres:17-alpine | ssh -o StrictHostKeyChecking=yes xunwu-lighthouse 'docker load'
```

首次部署经授权后创建 `/opt/htx-pulse/docs/htx` 并交给部署账号写入；上传本目录的 compose.yaml 到同路径。Compose 中 `.env` 的路径相对 compose 文件，两级目录上正好是 `/opt/htx-pulse/.env`。用户在远程自行生成并保护 `.env` 与 models.env；不要从聊天、历史记录复制密钥。远程 `.env` 设置 `HTX_IMAGE=htx-pulse:REV`、`HTX_PORT=3308`、`SITE_URL=http://localhost:3308`、`HTX_MODEL_ENV_FILE=/opt/htx-pulse/models.env`。本机可用独立 `docker-compose`，服务器使用 `docker compose`。

```sh
cd /opt/htx-pulse
docker compose --env-file .env -p htx-pulse -f docs/htx/compose.yaml up -d --no-build
```

先保持两个 HTX 开关 false，确认 setup 成功、预算已初始化、smoke 通过后，经用户授权将 `.env` 中 `HTX_COLLECT_ENABLED=true`、`HTX_MODEL_CALLS_ENABLED=true` 并重建后端容器。模型 key 必须已由用户配置。推送开关继续 false。不要向主站宣称上游暂无内容的 404 是成功的日报。

## 隔离与内存

仅 web 映射 `127.0.0.1:3308:3000`；db、api、worker、setup 不发布主机端口。不开公网入口，不部署 Caddy，不改防火墙。端口占用就换 HTX_PORT，不停别人的进程。

| 服务 | mem_limit |
|---|---:|
| db | 384 MiB |
| setup（完成即退出） | 192 MiB |
| api | 256 MiB |
| worker | 384 MiB |
| web | 256 MiB |
| 全部（含 setup） | 1472 MiB |
| 常驻 | 1280 MiB |

此配置的限额和为 1.4375 GiB，小于 1.5 GiB；上限不等于已验证容量。Xunwu 只读检查时可用约 2041 MiB，磁盘剩 36 GB；部署前重查，不能据此承诺长期不 OOM。worker 停止宽限 515 秒，保留上游回执和任务排空语义。

## 数据与每日备份

独立命名卷 `htx-pulse_db`（Postgres）与 `htx-pulse_data`（正文、媒体和附件）。不要执行 `down -v`，不要重用其他项目的卷。每天北京时间 07:00 运行独立备份脚本，使用主机 systemd timer（OnCalendar=*-*-* 07:00:00 Asia/Shanghai）或确认主机 TZ 后的 cron。

```sh
cd /opt/htx-pulse
umask 077
mkdir -p backups
docker compose --env-file .env -p htx-pulse -f docs/htx/compose.yaml exec -T db pg_dump -U htxpulse -d htxpulse -Fc > backups/database-YYYYMMDD.dump.tmp
mv backups/database-YYYYMMDD.dump.tmp backups/database-YYYYMMDD.dump
docker run --rm --network none --memory 64m -v htx-pulse_data:/data:ro postgres:17-alpine tar -C /data -czf - . > backups/data-YYYYMMDD.tar.gz
```

正式脚本用 `set -eu`、当天日期与 `.tmp`/成功后重命名，失败通知运维；保留 7 天日备份，用户另行保管至少一份异机副本。升级前停止 worker 排空、再导出数据库与 data 卷，使配对备份一致。每日备份若不停 worker，只能视为数据库一致快照与近似时间的附件副本，重要回滚使用停写配对快照。恢复演练使用单独项目和卷，不覆盖现有实例。

## 更新与回滚

1. 本机把 `upstream/main` 合入 `htx`，解决冲突，验证后提交、推送 fork 的 htx；不改 fork main、不强推、不自动合并上游 PR。
2. 本机构建新 REV 的 amd64 镜像并传入。远程先停止 worker（等待排空），再停止 web/api，保留 db，完成配对备份。
3. 保存旧镜像 tag 和 compose 文件；用户将 HTX_IMAGE 改为新 tag，先运行 setup，确认迁移成功，再 `up -d --no-build`，检查 health、smoke、日报接口和预算。不要显示展开后的 env。
4. 仅在确认没有不兼容迁移时切回旧 tag。存在破坏性迁移时，停止新版全部写入，用升级前 dump 和 data 压缩包恢复到**新卷**并启动旧镜像，核实后切换；恢复会丢失备份之后的新资料，必须让用户确认。不要修改历史迁移、盲目回退数据库、删除旧卷。

## 主站通过 SSH 拉日报

主站机器需要自己的专用只读用途 SSH 身份；不要复制用户本机私钥。得到授权后可将隧道限制为 local forwarding，示例：

```sh
ssh -N -o StrictHostKeyChecking=yes -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:13308:127.0.0.1:3308 xunwu-lighthouse
curl --fail-with-body http://127.0.0.1:13308/api/v1/dailies/YYYY-MM-DD
```

拉取格式见 [daily-api.md](daily-api.md)。主站按 `report.date` 幂等导入，保留原文来源并遵守缓存/撤回语义；主站自身的公开 URL 应由主站生成，不能把引擎 localhost 链接直接呈现给读者。引擎没有公网域名，保留原始 `links.original`，`links.aihot` 仅作引擎内部追溯。主站仓库不在本任务修改范围。

## 代理检查

只读结果见 [sources.md](sources.md)。17890、3128 的 HTTP CONNECT 可访问 github.com 和 x.com；3129 失败。没有配置 EGRESS_PROXY_URL，不读取或更改 `/opt/vpn-clash`、其他服务或任何 env 文件。代理是否启用、容器如何安全连接主机代理，需用户另行决定。
