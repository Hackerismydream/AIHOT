# 信源与代理只读检查

检查日期：2026-12-03。仅在 Xunwu 执行 curl、查看监听与资源；未修改远程文件或服务。curl 使用 GET、跟随重定向、12–15 秒超时。SSH 连接失败（exit 255）不代表目标站不可达，后续已对关键项重测。完整候选结果见 [source-checks.json](source-checks.json)。

初期保留 24 个独立源，每源回填上限 4 条，全部关闭站内与 RSS 全文。不引入 X 信源或付费中转。不为凑 30 个而保留动态空壳或重复 HN 搜索。

## 已配置

| 信源 | Xunwu 直连最终状态 | 条目解析 | 地址 |
|---|---|---|---|
| OpenAI News | 200 | 1441 | https://openai.com/news/rss.xml |
| Anthropic News | 200 | 24 | https://www.anthropic.com/news |
| Anthropic Engineering | 200 | 29 | https://www.anthropic.com/engineering |
| DeepSeek API 更新 | 200 | 25 个日期章节（引擎本机预览） | https://api-docs.deepseek.com/updates/ |
| MiniMax Blog | 200 | 17 | https://www.minimax.io/blog |
| Cursor 更新日志 | 200 | 5 | https://cursor.com/changelog |
| LangChain Blog | 200 | 16 | https://www.langchain.com/blog |
| LlamaIndex Blog | 200 | 452 | https://www.llamaindex.ai/blog |
| GitHub 更新日志（含 Copilot） | 200 | 10 | https://github.blog/changelog/label/copilot/feed/ |
| MCP 官方博客 | 200 | 30 | https://blog.modelcontextprotocol.io/index.xml |
| Hacker News · AI / LLM / Agent | 200 | 20 | https://hnrss.org/newest?q=AI+OR+LLM+OR+agent |
| Microsoft Research | 200 | 10 | https://www.microsoft.com/en-us/research/feed/ |
| Microsoft Agent Framework | 200 | 10 | https://devblogs.microsoft.com/semantic-kernel/feed/ |
| NVIDIA 开发生态 | 200 | 18 | https://blogs.nvidia.com/feed/ |
| AWS Machine Learning | 200 | 20 | https://aws.amazon.com/blogs/machine-learning/feed/ |
| Simon Willison | 200 | 30 | https://simonwillison.net/atom/everything/ |
| The Decoder | 200 | 10 | https://the-decoder.com/feed/ |
| Latent Space | 200 | 20 | https://www.latent.space/feed |
| 雷峰网 | 200 | 20 | https://www.leiphone.com/feed |
| 51CTO · AI | 200 | 50 | https://www.51cto.com/ai/ |
| 智东西 | 200 | 11 | https://zhidx.com/ |
| Ollama Blog | 200 | 64 | https://ollama.com/blog |
| Claude Code 发布日志 | 200 | 10（Atom） | https://github.com/anthropics/claude-code/releases.atom |
| Kimi 研究博客 | 200 | 20 | https://www.kimi.com/blog/ |

解析使用引擎 fromHtml 和 RSS XML 结构读取 Xunwu 返回的响应体；不是在 Xunwu 安装/运行引擎。列表解析成功不等于所有详情正文、时间和后续模型步骤完成；缺日期的网页源配置了每轮最多 4 次详情补齐。没有可信日期的条目不会公开。Google Research 初测 200，但两次明确禁用代理后超时，已移出配置。最终禁用代理直连复查中其余 24 个均 200，见 [direct-source-checks-final.txt](direct-source-checks-final.txt)；另一次并行 SSH 有传输失败，保留在 direct-source-checks.json。

GitHub Copilot 的旧过滤订阅重定向到 GitHub 通用更新日志，已经在名称里说明，相关性由预筛判断。Microsoft Semantic Kernel 订阅重定向到 Agent Framework。

## 未配置的目标源

| 目标 | 结果与原因 |
|---|---|
| Gemini | blog.google RSS TLS 失败（curl 35） |
| DeepMind / Meta AI / Mistral / Hugging Face / Google Research |  直连超时（curl 28）；Mistral 列表也超时 |
| Codex | 官方开发者站 403；补查 GitHub Atom 为 200，但当时十条全是 alpha 标签；稳定发布 API 候选 504，暂不放入初始清单 |
| Qwen | 旧 GitHub Pages 可达但停留 2025 并提示迁到 qwen.ai/research；新页为 JS 壳，无可读条目，不收旧页假装持续更新 |
| 智谱 | z.ai/blog、文档候选更新地址 404；新闻页面 200 仅能读到导航，未发现可靠新闻条目 |
| Seed | 200 但 JS 壳，不产生可解析条目 |
| 机器之心 | RSS 重定向到 data-service，首页也为壳；不是 RSS |
| 量子位 | 首页和 RSS 均 403 |
| InfoQ | RSS 和 AI 栏目均 451 |
| LlamaIndex / MCP 原候选 RSS | 404；分别改为真实博客 HTML / index.xml，已纳入上表 |
| GitHub / X | GitHub 本次直连 200（与先前观察不同），X 直连超时；未接入二者账号或仓库源 |

## 代理

Xunwu ss 显示 127.0.0.1:17890、3128、3129 均监听。使用 `curl -x http://127.0.0.1:PORT -L -s -o /dev/null -w HTTP_CODE -m 12 URL`，结果：

| HTTP 代理端口 | github.com | x.com |
|---|---|---|
| 17890 | 200 | 200 |
| 3128 | 200 | 200 |
| 3129 | 000（curl 56） | 000（curl 56） |

本机 lsof 在上述端口未发现监听；这里的代理成功是 **Xunwu 本机回环**，不是 macOS 上的代理。未读取 /opt/vpn-clash 或任何代理配置，未修改 EGRESS_PROXY_URL。不能从连通结果推断代理的服务归属、凭据或容器可访问性。

DeepSeek 额外以引擎 fetchWebList 在本机直读官方更新日志，解析出 25 个日期章节及正文；只读预览，没有入库或模型调用。其余 HTML 选择器按 Xunwu 响应离线解析验证。

Claude Code：HTML 文档与 Markdown（.md）入口均 200，但现有通用网页解析格式不匹配版本块；补查官方 anthropics/claude-code 的 releases.atom，Xunwu 明确禁用代理后 200，Atom 内有 10 条带时间的发布记录，已加入配置。Codex 的 Atom 也可达，但当时只有 alpha 标签；稳定版 GitHub API 候选返回 504，仍待合适的稳定发布入口。
