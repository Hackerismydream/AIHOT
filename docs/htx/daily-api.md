# 日报导入接口

公开、匿名、只读，前端入口代理至同一个 publication 读取层。

```sh
curl --fail-with-body http://127.0.0.1:3308/api/v1/dailies/2026-12-04
curl --fail-with-body http://127.0.0.1:3308/api/v1/dailies/latest
curl --fail-with-body 'http://127.0.0.1:3308/api/v1/dailies?limit=30'
curl --fail-with-body http://127.0.0.1:3308/feed/daily.xml
```

日期使用 Asia/Shanghai 的刊期日，覆盖前一天 08:00 到该日 08:00。列表 limit 为 1–180，默认 30。无该期返回 HTTP 404、`application/problem+json`；无效日历日期返回 400。不得以抓取当天任意新材料伪造已过的 08:00 刊期。

单期成功返回结构来自 `packages/backend/src/publication/reports.ts:dailyWithNotes`：

| 字段 | 内容 |
|---|---|
| schemaVersion | 当前为 1（OpenAPI 整体接口版本为 4.0.0） |
| report.date | YYYY-MM-DD 刊期日，适合幂等导入键 |
| report.generatedAt | 实际生成时间，ISO UTC |
| report.windowStart / windowEnd | 24 小时窗口，ISO UTC |
| report.links.aihot | 引擎日报页面 URL；字段名沿用公开协议，不是本站品牌 |
| report.attribution | 署名信息 |
| report.lead | `{ title, leadParagraph }` 或 null |
| report.sections | `{ label, items: [...] }[]` |
| 每条 items / highlights | `{ id, title, summary, source: { id?, name }, links: { aihot, original }, attribution }` |
| report.flashes | `{ id, title, source, links, publishedAt, attribution }[]` |
| report.highlights | 今日看点，与正文可能重复，显示或导入时按 id 去重 |

`id` 与 `links.aihot` 可以为 null，摘要可能为空；来源、原文 URL 与引用时间随当前公开资料核对，撤回后将从单期响应移除，不能把某个日期当成永久不变的对象。保留 `ETag`，按 `Cache-Control` 到期携带 `If-None-Match` 再验证，304 保留本地版本，200 替换当期内容，并处理移除的引用。

RSS `/feed/daily.xml` 一期一个 item，保留最近 30 期，适合发现新刊；主站完整结构应取 JSON。`links.aihot` 当前是本机引擎 URL，主站需生成自己的 `/pulse` URL；来源原文链接使用 `links.original`。

真实日报样例目标为 `docs/htx/daily-sample.json`。只有真实模型完成评分、归组、发布并实际生成一期后才保存成功响应；无密钥时不伪造日报或把测试夹具当真实样例。当前实跑状态见 [report.md](report.md)。
