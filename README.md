# dsh-media-forge

> **Media Forge** · DeepSeek Harness（DSH）的生图 / 生视频工坊插件。  
> 接 token01.net 或其他 OpenAI 兼容中转站，也可通过本地 OpenAI 兼容网关接本地模型；  
> 支持**透明自动路由、性价比榜、失败按排名换模型重试、费用预估、流量/计费统计**。

**名字**：`forge` = 锻造工坊——把 prompt 锻造成图片/视频。`dsh-` 前缀方便在 GitHub 一眼认出是 DSH 插件；不带任何中转站名字，所以同样适用于其他中转站或本地模型。（原名 `dsh-media-gen` 已更名为 `dsh-media-forge`，2026-12-20。）

## 特性

- **两个工具**：`media_generate_image`、`media_generate_video`，与免费的 `agnes` 工具区分；付费路由不会把 agnes 混进来。默认优先用本插件；只有用户明确要求免费、或明显低价值的大批量素材时才用 agnes。
- **透明自动路由**：识别任务需求（中文、小字、图层、动画、长视频…）→ 硬条件过滤（时长/分辨率/参考数量/显式能力）→ 按能力、质量、速度、性价比、可靠性、优先级六因子评分排序；返回可读的 `analysis`、候选、评分拆解与选择原因。
- **性价比榜**：生图/生视频分开排名，基于每个模型的性能分（质量/速度/可靠性，可在面板修改并写依据）+ 中转站当前价（官方价 × 分组倍率）；面板实时显示，不需要猜。
- **通用价格同步**：provider 可配置 `newapi`（读取 New API 的 `/api/pricing`）、`json`（自定义公开价 JSON）或 `manual`；按模型 `pricingGroup` 取分组价与倍率，后台定时刷新，面板可立即同步；失败保留旧价，绝不写坏已有价格。
- **失败重试**：可重试错误（网络、超时、408/409/425/429/5xx）按候选排名自动换模型；不可重试错误（参数错、余额不足等）立即停止。重试次数、是否允许显式模型回退都可在面板调整。
- **费用预估**：按 `model_price × groupRatio` 估算人民币费用；调用前可 `dryRun:true` 只预估不扣费。
- **用量统计**：记录每次调用（成功/失败、模型、预估费用、潜在失败成本、耗时、任务 ID、输出路径）；面板显示成功率、平均耗时、按模型、按类型、按天汇总、最近 200 条。
- **设置面板**：设置 → 插件 → **Media Forge**。含「模型」「性价比榜」「价格源」「路由与重试」「API Key」「用量统计」六个页签；路由页可调权重和试算，模型页可增删改、启停、改标签/优先级/性能分/价格；价格源页配置并同步中转站公开价；API Key 只写不读，存 DSH 凭据。
- **输出落盘**：图片/视频按日期分目录，文件名带时间戳、模型 id、prompt 摘要；返回绝对路径和 `/dsh-media-forge/media?...` 播放/预览地址。
- **扩展性**：模型和 provider 都是配置数据；新增中转站、模型 id、价格、能力标签不需要改代码。当前只实现了 OpenAI 兼容的图片/视频接口形态，本地模型需要提供兼容网关。

## 安装

### 方式一：在 DSH 里让 agent 安装（推荐）

```
plugin_manager install_bundle target=file:D:/DeepSeek Harness/dsh-media-forge
```

> 路径换成你本机的插件目录。安装后如果面板没出现，重启 DSH 或关闭/重新启用该 bundle。

### 方式二：手动（开发时）

1. 把本目录放到 DSH 可访问的位置。
2. 在 DSH profile 的 `package.json` 的 `dependencies` 里加：
   `"dsh-media-forge": "file:D:/DeepSeek Harness/dsh-media-forge"`
3. 在 profile 的 `dsh.profile.bundles` 里加 `"dsh-media-forge"`。
4. 重启 DSH。

## 快速使用

1. 打开 **设置 → 插件 → Media Forge**。
2. 在「API Key」页填入各模型的 key（每个模型有独立的 `keyRef`；key 只写到 DSH 凭据，不回显）。
3. 在「路由与重试」页调整六项权重、默认图片/视频模型、最大尝试次数、是否失败重试、是否允许显式模型回退；用**路由试算**输入任务描述，不花钱就能看到它会怎么想、选谁。
4. 在「性价比榜」页看生图/生视频分开的排名；在「模型」页修改性能分（质量/速度/可靠性）与依据、标签、价格，保存后会反映到路由和榜里；在「价格源」页确认中转站价格 URL 并点「立即同步」。
5. 让 agent 调工具：

```
用 media_generate_image 生成一张中文海报，2K，写实风格，小字要清晰
用 media_generate_video 生成一段 5 秒 480p 的产品展示视频
```

### 工具参数

#### `media_generate_image`

| 参数 | 说明 |
|---|---|
| `prompt`（必填） | 图片描述；prompt 里的关键词参与路由 |
| `model` | 默认 `auto`；也可填 `seedream-5.5`、`gpt-image-2.6-flare`、`gpt-image-2.6-sunburst`、`nano-banana-3` 或面板新增的 id |
| `n` | 张数，1–10（按模型上限） |
| `size` | `1K` / `1.5K` / `2K` / `4K` / `8K` / `WxH` / `auto` |
| `referenceImages` | 参考图：本地绝对路径、http(s) URL 或 data URL |
| `layer` / `layerDecomposition` | 图层拆分（Seedream `layer_decomposition`；nano `task=layer`，仅 `nanob3-dm` 组） |
| `background` | `auto` / `transparent` / `opaque`（Seedream） |
| `outputFormat` | `png` / `jpeg`（Seedream） |
| `aspectRatio` | 宽高比（nano 等模型） |
| `responseFormat` | `url` / `b64_json`；默认按模型配置 |
| `seed` / `quality` | 可选 |
| `dryRun` | 只路由+预估，不调用 |
| `maxAttempts` | 覆盖面板的最大尝试次数 |
| `timeoutMs` | 覆盖模型超时 |
| `tags` / `task` | 路由提示词 |
| `extraParams` | 透传接口的额外参数（谨慎） |

#### `media_generate_video`

| 参数 | 说明 |
|---|---|
| `prompt`（必填） | 视频描述/分镜/对白 |
| `model` | 默认 `auto`；可选 `minimax-h3-30s`、`happywan`、`kling-video-4.5-preview`、`magi-2` 或新增 id |
| `duration` | 秒；MiniMax 2–30、HappyWan 2–45、Kling 3–45、MAGI 4–30 |
| `resolution` | `480p` / `720p` / `768p` / `1080p` / `2K`（按模型） |
| `ratio` | `21:9` / `16:9` / `4:3` / `1:1` / `3:4` / `9:16`；Kling 必填（默认 16:9） |
| `firstFrame` / `lastFrame` | 首帧/尾帧（本地路径或 URL）；与参考素材二选一（按模型） |
| `referenceImages` / `referenceVideos` / `referenceAudios` | 参考素材；各模型上限不同 |
| `generateAudio` | 是否生成音频（HappyWan/MiniMax/MAGI 默认开） |
| `fastMode` | MiniMax 优先通道（费用 ×2） |
| `contextIr` | MiniMax 提示词增强（¥0.05/次） |
| `seed` | 可选 |
| `dryRun` | 只路由+预估，不调用 |
| `maxAttempts` / `timeoutMs` / `tags` / `task` / `extraParams` | 同上 |

> 不确定费用时先 `dryRun:true`；预估费用不是账单，实际以中转站后台为准。

## 自动路由（可解释）

`model: "auto"`（默认）时，每次调用都按同一套可审计流程选模型；面板「路由与重试」里的**路由试算**与工具返回的 `analysis` 用的是同一段代码（`src/router.js`），不发起付费调用：

1. **需求识别**：从 prompt、`tags` 与参数里提取需求（如「中文」「小字」「透明背景」「图层」「8K」「GIF」「SVG」「长视频」「动画」「打斗」「多语种对白」「参考素材」「音画同步」「便宜」「高质量」「快速」「批量」…），每个需求有标签组与权重。
2. **硬条件过滤**：不合适直接排除并列出原因。例如：视频时长/分辨率/画幅超限、参考图/视频/音频数量超限、需要参考但模型不支持全能参考、需要首尾帧但模型不支持、要求图层分离/透明背景/8K/GIF/SVG 但模型不具备、显式尺寸不被支持。
3. **六因子评分**（默认权重）：
   - 能力匹配：每个命中需求加其权重 × `capability`（默认 1）
   - 质量：模型性能分（0–5）× `quality`（默认 3）
   - 速度：模型性能分（0–5）× `speed`（默认 1.5）
   - 性价比：按同批最低可行预估价归一，最便宜 10 分、其余 `10×最低价/自身价`（免费 10 分）× `cost`（默认 2.5）
   - 可靠性：模型性能分（0–5）× `reliability`（默认 2）
   - 优先级：`priority`（0–100）× `priority`（默认 0.25），默认模型另加 `defaultBoost`
   - 语气自动加权：需求含便宜/预算/批量 → 性价比 ×1.5；高质量/精修 → 质量 ×1.35；快速/急 → 速度 ×1.35（只影响本次，不写回配置）。
4. **排序与解释**：按总分降序，同分先比优先级再比预估价；返回每个候选的 `score`、`breakdown`（每项得分 × 权重 = 贡献）、`matched`/`matchedTags`、`estimate`、`notes`。工具输出里用 `analysis` 给出 needs、应用权重、被排除模型及原因、可行性最低价、选择理由——不是黑盒。

- **显式指定**：`model` 不是 `auto` 时先试指定模型；`fallbackOnExplicit:true` 时失败后按排名回退，`false` 则只试它。
- **重试**：`maxAttempts` 限制最多尝试几个模型；`retryOnFailure:false` 时等价于 1 次。只对可重试错误换模型；不可重试错误不浪费钱。
- **不会重复扣成功调用**：一旦某个模型成功就立即返回；失败记录只记 `potentialCost`（潜在失败成本），不混入实际 `estimatedCost`。

## 性价比榜

面板「性价比榜」把生图和生视频分开排，数据来自当前模型表的**性能分**与**价格**：

- 性能分（0–5，仓库默认值是按公开能力/延迟整理的初评，可在「模型」页修改并填写依据/evidence）：`quality` 质量、`speed` 速度、`reliability` 可靠性。
- 当前单价 = 官方价 × `groupRatio`，按该模型的默认档（图片 `defaultSize`、视频 `defaultResolution`）算。
- 性价比指数 = `(质量×0.75 + 速度×0.25) ÷ 当前单价`，同一类型最高者归一为 100。
- 排行还会显示精确能力标签、当前价/官方价、性能分与依据。**性能分是人工评估、价格是快照，不是自动实测**；想更准可以按自己的实测数据改分并在依据里写清楚。

> 说明：路由评分和性价比榜是**两套公式**——路由按本次任务的需求权重评分（考虑能力匹配、质量、速度、性价比、可靠性、优先级）；性价比榜是通用参考榜（质量+速度÷价），不会替代执行时的路由判断。

## 价格源与实时同步（通用）

插件不绑定 token01。每个 provider 有一份 `pricingSource`，每个模型有一个 `pricingGroup`（中转站内部的分组 key，例如 token01 的 `sj-seedream55`、`minimaxh3-30s-mi`；不是 `tk01-xx` 这种面板显示名）。

```json
{
  "providers": {
    "my-relay": {
      "id": "my-relay",
      "name": "我的中转站",
      "baseUrl": "https://relay.example/v1",
      "pricingSource": {
        "type": "newapi",
        "url": "https://relay.example/api/pricing",
        "refreshMinutes": 720
      }
    }
  },
  "models": [
    {
      "id": "my-image",
      "provider": "my-relay",
      "modelId": "actual-model-id",
      "group": "面板显示名",
      "pricingGroup": "relay-group-key",
      "pricing": { "defaultTier": "2K", "official": { "2K": 0.2 }, "groupRatio": 0.5 }
    }
  ]
}
```

三种 `pricingSource.type`：

| 类型 | 行为 |
|---|---|
| `newapi` | 读取 New API / One API 的公开 `GET /api/pricing`。按 `group_ratio[group]` 取倍率；`data` 的 `model_price` 取图片/普通模型官方价；`video_pricing` 的 `tiers[].group_prices[group]` 取分组价，跳过 `excluded_groups` 里的档位；同时读取 `enable_groups`、`group_notes`、`input_*_price`、`video_duration_price_rules`。 |
| `json` | 自定义公开 JSON，便于接非 New API 的中转站。结构见下。 |
| `manual` | 不同步，保留当前价格（默认）。 |

自定义 `json` 结构（模型 id 也接受 `modelId`）：

```json
{
  "models": {
    "my-image": {
      "groups": {
        "relay-group-key": {
          "official": { "1K": 0.3, "2K": 0.6 },
          "groupRatio": 0.5,
          "notes": ["该分组说明"],
          "inputImagePrice": 0,
          "inputVideoPrice": 0.1,
          "longDurationThreshold": 15,
          "longDurationMultiplier": 2,
          "fastModeMultiplier": 2,
          "promptEnhancementPrice": 0.05
        }
      }
    }
  }
}
```

同步规则：

- **当前价 = 官方价 × 分组倍率**；价格由 `src/pricing.js` 统一估算，`official` 的档位键大小写不敏感（`2k` 与 `2K` 等价）。
- 启动后约 2.5 秒检查一次；之后每 5 分钟检查一次是否过期。每个 provider 的 `refreshMinutes` 控制自己的刷新周期（`0` = 不自动刷新，只能手动）。
- 面板「价格源」页可改类型/URL/周期、保存并立即同步；「性价比榜」页顶部显示每个源的上次同步、失败信息与提醒。
- 同步失败只记录 `lastResult.error`，**不会覆盖已有价格**；`manual` 源不参与自动同步。
- 公开价 API 通常拿不到“你账号实际选的分组”，所以 `pricingGroup` 要按你实际用的通道填（token01 用 `GET /api/user/groups` 可看公开分组，但账号选择需在网页后台确认）。`enable_groups` 不包含你的分组时，该模型会被跳过并在提醒里说明。
- API：`GET /dsh-media-forge/api/config` 返回 `pricingSync`；`POST /dsh-media-forge/api/pricing/sync`（body `{providerId?}`，缺省同步全部）返回 `results`、`pricingSync`、`rankings`。

> 价格同步是**估算与参考**，实际扣费以中转站后台账单为准；调用前仍建议 `dryRun:true` 看预估。

## 费用与统计

- 费用公式：`model_price × groupRatio`（token01 的计价口径；不同中转站/分组可能不同）。
- `usage.jsonl` 每行一条：`kind`、`modelId`、`provider`、`group`、`keyRef`、`prompt`（截断 500 字）、`count`、`duration`、`status`、`attempt`、`taskId`、`outputs`、`estimatedCost`、`potentialCost`、`elapsedMs`、`error`、`code`。
- 面板「用量统计」显示：总调用/成功/失败/跳过、成功率、预估总费用、潜在失败成本、图片张数、视频秒数、输出体积、平均耗时、按类型、按模型（含成功率/平均耗时）、按天、最近 200 条。
- 清空用量前会先备份 `usage.jsonl`。

## 数据与安全

- 数据目录：`~/.dsh/media-forge/`（可用环境变量 `DSH_MEDIA_FORGE_HOME` 覆盖）。
  - `config.json`：模型表、provider、路由、输出目录。
  - `state.json`：最近一次加载状态（模型数、路径等）。
  - `usage.jsonl`：用量记录。
- 默认输出目录：数据目录下的 `outputs/`；可在面板改。**不要把输出目录指向 `node_modules` 或插件源码目录**。
- API Key 存 DSH 凭据服务（`ctx.get('credentials')`），不写入 `config.json`；面板只显示“已配置/来源”，不回显 key。
- 不要把 `config.json`、`usage.jsonl`、`outputs/` 提交到 Git（本仓库 `.gitignore` 已忽略）。
- `usage.jsonl` 会记录 prompt 摘要；如涉及敏感内容，请自行清理或改用私有部署。

## 默认模型（token01 示例）

| 类型 | id | 适用 | 性能分（质/速/可靠） | 参考价（人民币） |
|---|---|---|---|---|
| 图片 | `seedream-5.5` | 中文排版/小字/写实/多轮编辑/透明背景 | 5 / 3 / 4.6 | 2K ¥0.1001（tk01-sj） |
| 图片 | `gpt-image-2.6-flare` | 日常高质量/快速/编辑/批量 | 4.3 / 5 / 4.5 | 2K ¥0.05（tk01-dp） |
| 图片 | `gpt-image-2.6-sunburst` | 高精度编辑/一致性/GIF/SVG | 5 / 4 / 4.6 | 2K ¥0.05（tk01-dp） |
| 图片 | `nano-banana-3` | 图层拆分/透明背景/8K | 4.5 / 3.5 / 4.4 | 2K ¥0.2（tk01-dm） |
| 视频 | `minimax-h3-30s` | 便宜/30 秒内/参考素材/音画 | 4.3 / 4.5 / 4.5 | 480p ¥0.0195/秒 起（tk01-mi，15 秒内） |
| 视频 | `happywan` | 长视频/全能参考/原生音画 | 4.6 / 2.5 / 4.4 | 480p ¥0.099/秒 起（tk01-ax） |
| 视频 | `kling-video-4.5-preview` | 动画/打斗/多语种对白/长镜头 | 4.7 / 3 / 4.3 | 480p ¥0.18/秒 起（tk01-ax1） |
| 视频 | `magi-2` | 1080p/动作/参考运镜 | 4.3 / 3.5 / 4.2 | 1080p ¥0.27/秒 起（tk01-ax1） |

> 性能分是仓库里的初始评估（基于公开能力和横评资料，不是实时实测），可在面板修改；上表价格是 2026-12-20 按 token01 实际配置分组同步的快照，价格/分组会变，插件会自动按 `pricingSource` 刷新，以 token01.net/pricing 为准。默认模型配置里已写明分组、倍率、限制、性能分与备注。

## 新增模型 / 中转站

面板「模型」页可新增/编辑模型；也可以直接改 `~/.dsh/media-forge/config.json`。

新增 provider（示例）：

```json
{
  "providers": {
    "my-relay": {
      "id": "my-relay",
      "name": "我的中转站",
      "type": "openai-compatible",
      "baseUrl": "https://example.com/v1",
      "defaultKeyRef": "MY_RELAY_API_KEY",
      "pricingSource": { "type": "newapi", "url": "https://example.com/api/pricing", "refreshMinutes": 720 }
    }
  }
}
```

新增图片模型（示例）：

```json
{
  "id": "my-image-model",
  "name": "My Image Model",
  "kind": "image",
  "provider": "my-relay",
  "modelId": "actual-model-id",
  "group": "面板显示名",
  "pricingGroup": "relay-group-key",
  "keyRef": "MY_RELAY_API_KEY",
  "enabled": true,
  "tags": ["写实", "便宜", "中文"],
  "priority": 60,
  "performance": { "quality": 4, "speed": 3.5, "reliability": 4.2, "evidence": "自测 20 次：平均 18 秒，成功 19 次" },
  "defaultSize": "2K",
  "pricing": {
    "unit": "per_image",
    "currency": "CNY",
    "official": { "1K": 0.1, "2K": 0.2 },
    "groupRatio": 1,
    "defaultTier": "2K"
  },
  "limits": { "sizes": ["1K", "2K"], "maxN": 1, "maxReferenceImages": 4, "supportsLayer": false },
  "api": { "type": "openai-image", "path": "/images/generations", "responseFormat": "url" }
}
```

新增视频模型（示例）：

```json
{
  "id": "my-video-model",
  "name": "My Video Model",
  "kind": "video",
  "provider": "my-relay",
  "modelId": "actual-video-id",
  "group": "面板显示名",
  "pricingGroup": "relay-group-key",
  "keyRef": "MY_RELAY_API_KEY",
  "enabled": true,
  "tags": ["长视频", "参考素材", "便宜"],
  "priority": 60,
  "defaultDuration": 5,
  "pricing": {
    "unit": "per_second",
    "currency": "CNY",
    "official": { "480p": 0.1, "720p": 0.2, "1080p": 0.4 },
    "groupRatio": 1,
    "defaultTier": "720p"
  },
  "limits": { "minDuration": 2, "maxDuration": 45, "resolutions": ["480p", "720p", "1080p"], "ratios": ["16:9", "9:16"] },
  "api": { "type": "openai-video", "path": "/video/generations", "statusPath": "/video/generations/{task_id}" }
}
```

> 当前视频调用按 OpenAI 兼容的“提交任务 + 轮询 task_id”形态实现；如果中转站/本地网关的字段不同，可在 `src/video.js` 增加适配，或通过 `api.extraParams` 透传。

## 本地模型

插件不直接加载本地权重；本地模型需要一个 **OpenAI 兼容网关**（暴露 `/images/generations` 或 `/video/generations` + 查询接口）。把 provider 的 `baseUrl` 指向本地网关（如 `http://127.0.0.1:8188/v1`），`keyRef` 可填一个占位 key。ComfyUI 等原生接口需要另写适配器（当前未内置）。

## 开发

```bash
node --test test/*.test.mjs
```

目录：

```
src/
  index.js       插件入口（注册工具、路由、面板）
  defaults.js    默认模型/provider/路由
  config.js      配置读写与归一化
  router.js      自动路由与候选排序
  pricing.js     费用估算
  pricing-sync.js 价格源解析与同步
  image.js       图片调用
  video.js       视频提交/轮询
  tools.js       工具定义、重试编排、用量写入
  routes.js      面板 HTTP API 与媒体文件服务
  credentials.js DSH 凭据读写
  usage.js       用量记录与汇总
  http.js        请求/下载/错误分类
  output.js      输出路径与文件名
  refs.js        参考素材转换
client/
  client.js      设置面板（React，无构建步骤）
test/
  routing.test.mjs
  retry.test.mjs
  image-layer.test.mjs
  router-v2.test.mjs
  pricing-sync.test.mjs
```

## 已知限制

- 费用为预估，不是账单；以 token01/中转站后台为准。
- 性能分是仓库初始评估/人工维护值，不是自动实测；要更准请按自己的 A/B 结果改分并写 evidence。
- 路由是关键词 + 规则打分，不理解反讽或复杂语义；罕见说法请写 `tags` 或在 prompt 里把需求说清楚。
- 用量统计的成功率只统计本插件记录到的本地调用（含重试），不能代表中转站全站 SLA。
- token01 的模型/分组/价格会变；默认配置是编写时快照，插件会按 `pricingSource` 自动刷新。公开价 API 拿不到“你账号实际选的分组”，所以 `pricingGroup` 要按你实际用的通道填（token01 可用 `GET /api/user/groups` 看公开分组，账号选择需在网页后台确认）。不同 New API 站的 `/api/pricing` 字段可能有差异；不兼容时改用 `json` 源或 `manual`。
- 视频任务异步，轮询可能需要数分钟；关闭 DSH 会中断本地等待（任务本身可能仍在远端运行）。
- 当前只支持 OpenAI 兼容图片/视频接口；不同模型的专有参数通过 `extraParams` 透传。
- 图层拆分、首尾帧、参考素材等能力依赖具体模型和分组，面板里用 `limits`/`notes` 标注。
- 面板部分文案目前为中文硬编码（英文 locale 只覆盖主要标签）。

## 项目复盘

见 [REVIEW.md](./REVIEW.md)：本轮五点要求完成情况、已修问题、短板与 P0/P1/P2 迭代建议。

## License

MIT
