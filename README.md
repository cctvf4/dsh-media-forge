# Media Forge

**在 DeepSeek Harness 里，用一句话生成图片和视频。**

Media Forge 是 DeepSeek Harness（DSH）的一个插件。它把生图、生视频变成两个 agent 工具：`media_generate_image` 和 `media_generate_video`。你描述任务，它负责选模型、估费用、失败换模型、记录用量。

[![License](https://img.shields.io/github/license/cctvf4/dsh-media-forge)](https://github.com/cctvf4/dsh-media-forge/blob/main/LICENSE)
[![Release](https://img.shields.io/github/v/release/cctvf4/dsh-media-forge)](https://github.com/cctvf4/dsh-media-forge/releases)
[![DSH Plugin](https://img.shields.io/badge/DSH-plugin-4b5563)](https://github.com/cctvf4/dsh-media-forge)

> 当前版本 **0.3.1** · 支持 token01.net 及其他 OpenAI 兼容中转站，也支持本地 OpenAI 兼容网关。

## 为什么用 Media Forge

| 你遇到的麻烦 | Media Forge 的做法 |
|---|---|
| 模型太多，不知道选哪个 | 按任务需求自动路由，并返回选择理由；也可以显式指定模型 |
| 模型失败或超时，手动重试很烦 | 对可重试错误按排名自动换下一个模型；成功即停 |
| 价格不透明，怕花冤枉钱 | 调用前 `dryRun:true` 预估；面板显示同步价格与性价比榜 |
| 换中转站要改代码 | provider、模型、价格、能力标签全部配置化；支持 New API / 自定义 JSON / 手动价格源 |
| 不知道钱花在哪 | 记录每次调用的模型、耗时、成功/失败、任务 ID、输出路径；面板汇总 |
| 在 DSH 里不想写胶水代码 | 两个工具 + 设置面板；安装后用自然语言调用 |

### 它不做什么

- **不提供模型和 API Key**：你需要自己的中转站或本地网关。
- **不保证最低价**：价格是估算，实际以中转站账单为准。
- **不是语义理解路由**：路由基于关键词 + 规则；复杂需求可以用 `tags` / `task` 补充。
- **不是 ComfyUI 原生客户端**：本地模型需要提供 OpenAI 兼容网关。

## 适合谁

- 在 DSH 里频繁生图、生视频，手上不止一个模型或中转站。
- 希望费用透明、失败自动兜底、用量可查。
- 愿意使用 OpenAI 兼容接口。

如果你只需要免费工具，或者需要直接操作 ComfyUI 节点，Media Forge 可能不是最合适的入口。

## 快速开始

### 1. 安装

```bash
git clone https://github.com/cctvf4/dsh-media-forge.git
```

在 DSH 里对 agent 说（把路径换成你的实际目录）：

```
plugin_manager install_bundle target=file:<你的路径>/dsh-media-forge
```

如果设置面板没出现，重启 DSH，或关闭再重新启用这个 bundle。

### 2. 配置 API Key

打开 **设置 → 插件 → Media Forge**，进入 **API Key** 页签。

- 仓库自带一组 token01 示例模型；使用它们时，填入对应的 `TOKEN01_API_KEY_*`。
- 使用其他中转站：先在 `config.json` 的 `providers` 里添加 provider（`baseUrl`、`keyRef`），再在 **模型** 页添加模型并填 `keyRef`。
- Key 只写入 DSH 凭据，不回显，也不写进 `config.json`。

### 3. 同步价格

进入 **价格源** 页，确认中转站的公开价格 URL，点 **立即同步**。  
同步失败会保留旧价格；也可以把价格源设为 `manual` 手动维护。

### 4. 生成第一张图

```
用 media_generate_image 生成一张 2K 中文海报：
主题「秋日茶会」，暖色，留白，小字清晰。
```

第一次建议先加 `dryRun:true`：

```
用 media_generate_image 生成一张 2K 中文海报，先 dryRun 看路由和预估费用。
```

### 5. 生成第一段视频

```
用 media_generate_video 生成一段 5 秒 9:16 的产品展示视频：
画面从茶叶特写缓慢拉远到整套茶具，暖光，镜头稳定。
```

视频模型通常是异步任务，耗时从几十秒到几分钟不等；先 `dryRun` 看预估，再正式调用。

## 工作方式

```mermaid
flowchart LR
  U[你] --> A[DSH Agent]
  A --> T[media_generate_image / media_generate_video]
  T --> R[Router<br/>需求识别 · 硬条件过滤 · 六因子评分]
  R --> P[Provider<br/>OpenAI 兼容中转站 / 本地网关]
  P --> O[输出<br/>本地文件 + 预览地址]
  S[价格源同步] --> R
  T --> L[usage.jsonl<br/>用量与费用记录]
```

一次调用大致是：

1. 从 prompt、`tags`、参数里识别需求（中文、小字、透明背景、长视频、参考素材…）。
2. 用硬条件排除不合适的模型（时长、分辨率、参考数量、图层、首尾帧…）。
3. 按能力、质量、速度、性价比、可靠性、优先级六项打分排序。
4. 调用模型；可重试错误按排名换下一个模型；成功即返回。
5. 下载结果到本地，记录用量与预估费用。

详细规则见 [自动路由](docs/routing.md)。

## 设置面板

**设置 → 插件 → Media Forge** 有六个页签：

| 页签 | 作用 |
|---|---|
| 模型 | 增删改模型、启停、标签、优先级、性能分、价格、限制 |
| 性价比榜 | 生图/生视频分开排名；显示当前价、官方价、性能分与依据 |
| 价格源 | 配置 New API / 自定义 JSON / 手动价格；立即同步 |
| 路由与重试 | 调六项权重、默认模型、最大尝试次数、失败回退；路由试算 |
| API Key | 按模型配置 key；只写不读 |
| 用量统计 | 成功率、平均耗时、预估费用、按模型/类型/天汇总、最近 200 条 |

## 文档

| 文档 | 内容 |
|---|---|
| [配置与模型](docs/configuration.md) | provider、模型、价格源、新增模型、本地网关 |
| [自动路由](docs/routing.md) | 需求识别、硬条件、六因子、路由试算、路由与榜的区别 |
| [默认模型与 token01 价格](docs/providers/token01.md) | 自带示例模型、分组、价格快照与同步说明 |
| [常见问题](docs/faq.md) | 面板不出现、Key 不生效、价格同步失败、视频超时等 |
| [开发与测试](docs/development.md) | 目录结构、测试、面板检查、贡献方式 |
| [路线图](ROADMAP.md) | 接下来要做什么 |

## 安全与隐私

- **API Key** 存在 DSH 凭据服务里，不写 `config.json`；面板只显示「已配置/来源」，不回显。
- **数据目录**：`~/.dsh/media-forge/`，可用 `DSH_MEDIA_FORGE_HOME` 覆盖。里面有 `config.json`、`state.json`、`usage.jsonl`、`outputs/`。
- **用量记录** 会保存 prompt 摘要（最多 500 字）。如果 prompt 含敏感信息，请定期清理 `usage.jsonl`，或使用私有部署。
- **输出文件** 默认保存在本地；面板通过 DSH 的 `/dsh-media-forge/media?...` 提供预览。
- **参考素材** 会随请求发送给你配置的模型服务商；当前版本不会额外上传到第三方托管。视频参考素材如果模型要求公网 URL，需要你自己提供可公开访问的地址。
- 不要把 `config.json`、`usage.jsonl`、`outputs/` 提交到 Git；仓库 `.gitignore` 已忽略。

## 已知限制

- 路由是**关键词 + 规则**，不理解反讽或复杂语义；罕见需求请写 `tags`，或在 prompt 里把要求说清楚。
- 性能分（质量/速度/可靠性）是仓库里的**人工初评**，不是自动实测；可以在面板修改并写 `evidence`。
- 价格是**估算**，不是账单；同步失败会保留旧价，实际扣费以中转站后台为准。
- 视频任务异步，关闭 DSH 会中断本地轮询；任务可能仍在远端运行，但本地不会自动回收结果。
- 当前只实现 OpenAI 兼容的图片/视频接口；其他接口需要适配器，或通过 `extraParams` 透传。
- 面板以中文为主，英文 locale 只覆盖主要标签。
- 0.3.1 没有预算确认门；昂贵调用请先 `dryRun` 看预估。

## 开发

```bash
node --test test/*.test.mjs
node --check client/client.js
```

目录与测试说明见 [开发与测试](docs/development.md)。

## English overview

Media Forge is a DeepSeek Harness plugin that turns image and video generation into two agent tools. You describe the task; Media Forge selects a model, estimates cost, falls back to the next ranked model on retryable failures, and records usage. It supports OpenAI-compatible relays and local gateways, with configurable providers, models, pricing sources, and routing weights. The UI and documentation are currently Chinese-first.

## License

MIT
