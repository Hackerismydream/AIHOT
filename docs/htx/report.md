# 第一阶段交付：黄同学 AI 脉动

本阶段仅准备 fork 的 `htx` 分支和本机验证；没有部署 Xunwu，没有修改主站仓库。Xunwu 仅做 curl、端口与资源只读检查，未读远程 env、代理配置或业务数据。

## 已定制

- 站名「黄同学 AI 脉动」，面向后端开发、准备转 AI Agent 开发的实习与校招求职者；站名、组织名、MCP 前缀、crawler 标识、首页与关于文案同步修改。保留 AIHOT 上游致谢链接。
- 使用自绘脉冲折线占位图标，替换 SVG、PNG、favicon；原有站点通用字标组件读取新站名。条款和隐私页继续保留模板，公开上线前需用户确认。
- 日报 08:00，北京时间；Compose TZ=Asia/Shanghai。当前引擎没有周月报关闭配置，依任务约定保留原有排程，没有为此侵入框架。
- 六个类别保持已有稳定 key，产品改为「开发工具」，行业改为「岗位与行业」，日报分节同步；主题缩到 19 个，新增 API/价格、招聘/岗位标签和主题。保留模型、Agent、编程、MCP、开源、工程与教程。
- 评分保留七种内容类型、五轴权重、双评分流程和安全边界；重要性示例改为开发者模型发布、API 成本和兼容性、Agent 工程、编程工具、开源权重、面试新概念、有证据的岗位趋势；压制融资八卦、消费 App 小更新、加密货币、娱乐和广告。不得臆造招聘需求或面试题。
- 保留全部数值门槛（T1=60、T1_5=65、T2=76 等），用户尚未提供标注样本，不能声称已校准。
- 已同步受影响的导航和分类更正测试示例，不为改文案增加机械测试。

## 信源与网络

初期配置 24 个可解析源，逐项 Xunwu 结果见 [sources.md](sources.md)、[source-checks.json](source-checks.json)。未凑足约 30 个：Gemini、DeepMind、Meta、Mistral、Codex、Qwen 新站、智谱、Seed 等入口存在不可达、403、动态壳或格式问题，详情和替代入口均在报告。明确禁用代理的复查中 Google Research 连续超时，已移除，保留其检查历史；其余 24 个最终直连均为 200。三家中文媒体为 51CTO AI、雷峰网、智东西；全部关闭全文分发，首次回填每源 4 条。

代理：Xunwu 回环 17890、3128 经 HTTP 代理请求 GitHub/X 均 200，3129 均失败。本机对应端口没有监听。没有更改或启用 EGRESS_PROXY_URL，代理的归属和容器可达性未验证。GitHub 本轮一次直连 200，与此前不可达记录不同；X 直连超时。网络结果是当时观测，不能保证长期可达。

## 预算与密钥

默认模型使用 `.env.example` 的 DeepSeek 参数。用户指定的密钥文件只作为最后一个 Compose env_file；Agent 不读、不打印、不复制其内容。密钥文件检查与真实调用状态见下方验证记录。

`docs/htx/init-budget.ts` 首次 setup 将默认 `llm` 设置为每分钟 20、每小时 120、每滚动 24 小时 1000 次，后续管理员改动保留。实际数据库已核对为上述数值。上游按回执尝试数熔断，**没有美元硬上限**，金额由用户自行控制 DeepSeek 预充值。本次无真实模型计费，美元估算待实跑后补。24×4=96 条首次导入容量、按上游示例约 6.1 次/条推得约 586 次调用只是规划估算；日常约 6N 次/天，实际受预筛、翻译、归组和重试影响，见部署方案。

## 日报接口与部署方案

- 单期：`GET /api/v1/dailies/YYYY-MM-DD`；最新一期：`GET /api/v1/dailies/latest`；RSS：`/feed/daily.xml`。
- 字段、缓存/撤回语义、来源链接与主站 URL 的边界见 [daily-api.md](daily-api.md)。
- 无真实一期时，不生成冒充真实数据的 `daily-sample.json`；本机真实 404 响应保存在 [daily-unpublished-response.json](daily-unpublished-response.json)。
- [deploy-xunwu.md](deploy-xunwu.md) 给出本机 amd64 构建、save/load、`/opt/htx-pulse` 目录、仅回环端口、1472 MiB 总限额、独立卷、每日备份、更新回滚和 SSH 隧道拉日报的方案。仅写方案，未执行远程变更。

## 验证记录

本机默认 Node 26.4.0、Colima arm64；最终后端全量使用项目要求的 Node 24.22.1。没有把本机结果等同于目标 Xunwu 的 linux/amd64 环境。

| 检查 | 结果 |
|---|---|
| npm run typecheck | 通过；最终另用 Node 24.22.1 复核 |
| npm run build -w @aihot/web | 宿主机通过 |
| npm run test:web | 最终 74 通过、2 个英文版用例按配置跳过、0 失败 |
| 导航改名相关用例 | 单独重跑 12/12 通过；全量也已覆盖 |
| npm test | Node 24.22.1 输出 1259 个测试汇总：1234 通过、25 按条件跳过、0 断言失败，413.7 秒；汇总后 runner 未正常退出，最终手动停止，不能宣称命令退出码为 0 |
| node scripts/smoke.ts --base http://localhost:3308 | 宿主机 API/web 全部检查通过，包括 MCP 握手、页面和公开出口 |
| 数据库初始化、种子和预算 | 本任务的 PostgreSQL 17 容器已建库，宿主机脚本迁移和 seed 成功；预算实表为 20/120/1000 |
| Docker / Compose 完整起服务 | 未验证；按协调器决定停止构建，等待共享磁盘处理 |
| 真实采集→双评分→归组→日报 | 跳过，用户模型 key 文件不存在；真实日报条数未验证，不能写成 0 条成功出刊 |

第一次后端测试因为本机缺少 pg_dump，加上 Colima 30 GB 共享磁盘满而失败中断；没有将这些结果归因于业务代码。仅在得到停止/保留指令之前清理过本任务自己的测试容器和卷，随后改用宿主机 `.data/test-postgres` 绑定目录重跑；没有清理别人的容器、镜像或卷，没有重启 Colima。测试专用 PostgreSQL 关闭 fsync 和 synchronous_commit 以减轻宿主机文件共享写入，仅用于可丢弃本机验证数据，不用于部署配置。补装本机 libpq 与 Playwright 对应浏览器后重新验证。最初前端两处失败是测试仍点击改名前的「产品」，已同步示例并全量通过。Node 26 的后端全量曾有 6 个失败：英文词表缺项、移除主题造成的 4 个引用联动，以及 HTTPS 代理协议用例。词表和主题联动已修正；HTTPS 代理用例在 Node 26 单独复现失败，而 Node 24.22.1 下 5/5 通过。最终 Node 24 后端全量断言无失败。汇总输出后测试主进程仍挂起；在汇总后提前停库过早，已恢复尝试收尾，但测试主进程仍未正常退出。没有修改框架测试排程或用强制退出选项掩盖问题；最终按收尾要求停止自建 runner 和数据库。测试命令正常退出与清理完成仍未验证，后续应在稳定 PostgreSQL 环境复核，不把本次计数当成完整的 CI 绿灯。

镜像本机构建曾完成依赖安装和镜像内的前端 build/prune，但未完成最终镜像输出，也未成功启动完整 Compose。宿主机 smoke 使用宿主机 API/web + 本任务 PostgreSQL 容器，**不是 Compose 烟测**。Compose 已通过不输出展开环境的 `config --quiet` 校验；内存总额和端口只做了配置核对。当前没有远程部署，也没有验证 amd64 构建或限额下运行。

协调器接受本次将 Docker 完整运行列为未验证，要求不再重试构建、不再清理镜像或卷，磁盘由协调器向用户确认。收尾已停止本任务的构建进程、API/web 和 PostgreSQL 容器；保留验证数据目录与已有镜像层，不触碰 htx-db-1。

### 磁盘解决后补跑

在仓库根目录执行。本机的独立 Compose 命令为 docker-compose；安装了插件的环境可改为 docker compose。用户模型文件不存在时保持两个 HTX 开关 false。

```sh
docker build -t htx-pulse:local .
docker-compose --env-file .env -f docs/htx/compose.yaml up -d --no-build
node scripts/smoke.ts --base http://localhost:3308
docker-compose --env-file .env -f docs/htx/compose.yaml ps
docker-compose --env-file .env -f docs/htx/compose.yaml stop
```

确认用户模型文件已存在后，再依部署说明明确打开采集与模型开关，观察首次资料处理、回执预算、下一真实 08:00 窗口的日报生成，然后从 `/api/v1/dailies/YYYY-MM-DD` 保存 `docs/htx/daily-sample.json`，补实际调用次数、token 和费用。不要靠手改数据库时间或测试夹具伪造刊期。目标 linux/amd64 构建、限额压力和 Xunwu 部署仍须另行验证与授权。

## 需要用户决定及未验证

需要用户创建模型密钥文件、控制 DeepSeek 充值金额、标注 100–200 条精选校准样本、确认条款和隐私模板；是否启用代理、是否扩大信源、是否部署 Xunwu，需后续明确授权。

未执行 Xunwu 部署、amd64 镜像加载和内存压力验证、主站导入或 SSH 身份配置。源列表可解析不等于每条详情正文都已完整采集；无模型真实一轮时不能声称双评分、归组、精选质量或真实日报条数通过。

## 改动文件范围

`.env.example`；`site/site.ts`、`site/changelog.json`、`site/brand/` 五个占位图标；`industry/english.ts`、`taxonomy.ts`、`selection.ts`、`topics.json`、`sources.json` 及四份 prompts；三个已有测试文件（导航、类别更正、主题引用）；`docs/htx/` 的 Compose、预算初始化、API、部署和检查报告。没有修改框架业务代码、依赖、锁文件、历史迁移或主站仓库。
