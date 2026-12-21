# 配置与模型

Media Forge 的 provider、模型、价格、路由权重都是配置数据，不需要改代码。

## 配置文件

| 项 | 位置 |
|---|---|
| 默认配置 | `~/.dsh/media-forge/config.json` |
| 数据目录覆盖 | 环境变量 `DSH_MEDIA_FORGE_HOME` |
| 用量记录 | 数据目录下 `usage.jsonl` |
| 输出文件 | 数据目录下 `outputs/` |

面板保存后立即生效。手动改 `config.json` 后，重启 DSH 或重新加载插件。  
不要把 `config.json`、`usage.jsonl`、`outputs/` 提交到 Git；仓库 `.gitignore` 已忽略。

## Provider

Provider 描述一个 OpenAI 兼容中转站或本地网关。

| 字段 | 说明 |
|---|---|
| `id` | 内部 id，模型通过它引用 provider |
| `name` | 面板显示名 |
| `type` | 目前为 `openai-compatible` |
| `baseUrl` | API 根地址，例如 `https://www.token01.net/v1` |
| `defaultKeyRef` | 默认 key 引用；模型也可以单独设 `keyRef` |
| `timeoutMs` | 该 provider 的默认超时 |
| `notes` | 备注 |
| `pricingSource` | 价格源：`newapi`、`json` 或 `manual` |

示例：

```json
{
  "id": "my-relay",
  "name": "我的中转站",
  "type": "openai-compatible",
  "baseUrl": "https://relay.example.com/v1",
  "defaultKeyRef": "MY_RELAY_API_KEY",
  "timeoutMs": 900000,
  "pricingSource": {
    "type": "newapi",
    "url": "https://relay.example.com/api/pricing",
    "refreshMinutes": 720
  }
}
```

## 价格源

| 类型 | 作用 | 说明 |
|---|---|---|
| `newapi` | 读取 New API / One API 的 `/api/pricing` | 自动识别模型、分组倍率与价格 |
| `json` | 读取自定义公开价 JSON | 用 `map` 指定字段路径；适合非 New API 站点 |
| `manual` | 不自动同步 | 价格完全由你在模型配置里填写 |

`newapi` 示例：

```json
{
  "type": "newapi",
  "url": "https://relay.example.com/api/pricing",
  "refreshMinutes": 720
}
```

`json` 示例：

```json
{
  "type": "json",
  "url": "https://relay.example.com/public-prices.json",
  "map": {
    "models": "data",
    "id": "model",
    "official": "price",
    "groupRatio": "ratio"
  }
}
```

不同站点的字段名不一样；不兼容时改用 `manual`，或把 JSON 整理成 `map` 能识别的结构。  
同步失败会保留旧价格，不会写坏已有价格。公开价 API 通常拿不到你账号实际选的分组，所以 `pricingGroup` 要按你实际用的通道填。

## 模型

| 字段 | 说明 |
|---|---|
| `id` | 模型内部 id，面板和工具里使用 |
| `name` | 显示名 |
| `kind` | `image` 或 `video` |
| `provider` | 引用 provider 的 `id` |
| `modelId` | 发给中转站的模型 id |
| `group` | 中转站分组显示名，便于你辨认 |
| `pricingGroup` | 中转站内部的分组 key，用于价格同步 |
| `keyRef` | 这个模型使用的 key 引用 |
| `enabled` | 是否参与路由 |
| `tags` | 能力标签，例如 `中文`、`小字`、`透明背景`、`长视频` |
| `priority` | 优先级，0–100 |
| `performance` | 性能分：`quality`、`speed`、`reliability`，可附 `evidence` |
| `pricing` | 价格：`unit`、`currency`、`official`、`groupRatio`、`defaultTier` |
| `limits` | 限制：尺寸、时长、参考数量、图层、首尾帧等 |
| `api` | 接口路径、参数映射、额外参数 |
| `notes` | 备注 |

### 新增图片模型

```json
{
  "id": "my-image-model",
  "name": "我的图片模型",
  "kind": "image",
  "provider": "my-relay",
  "modelId": "image-model-v1",
  "group": "default",
  "pricingGroup": "default",
  "keyRef": "MY_RELAY_API_KEY",
  "enabled": true,
  "tags": ["写实", "编辑"],
  "priority": 70,
  "performance": { "quality": 4, "speed": 4, "reliability": 4.5 },
  "defaultSize": "2K",
  "pricing": {
    "unit": "per_image",
    "currency": "CNY",
    "official": { "1K": 0.1, "2K": 0.2 },
    "groupRatio": 1,
    "defaultTier": "2K"
  },
  "limits": {
    "sizes": ["1K", "2K", "WxH"],
    "maxN": 4,
    "maxReferenceImages": 4
  },
  "api": {
    "type": "openai-image",
    "path": "/images/generations",
    "responseFormat": "url",
    "paramMap": { "referenceImages": "image" }
  }
}
```

### 新增视频模型

```json
{
  "id": "my-video-model",
  "name": "我的视频模型",
  "kind": "video",
  "provider": "my-relay",
  "modelId": "video-model-v1",
  "group": "default",
  "pricingGroup": "default",
  "keyRef": "MY_RELAY_API_KEY",
  "enabled": true,
  "tags": ["参考素材", "长视频"],
  "priority": 70,
  "performance": { "quality": 4, "speed": 3, "reliability": 4 },
  "defaultResolution": "720p",
  "pricing": {
    "unit": "per_second",
    "currency": "CNY",
    "official": { "720p": 0.1, "1080p": 0.2 },
    "groupRatio": 1,
    "defaultTier": "720p"
  },
  "limits": {
    "minDuration": 2,
    "maxDuration": 10,
    "resolutions": ["720p", "1080p"],
    "ratios": ["16:9", "9:16"],
    "maxReferenceImages": 4,
    "maxReferenceVideos": 1,
    "supportsReference": true,
    "requiresFirstFrameForLast": true
  },
  "api": {
    "type": "openai-video",
    "path": "/video/generations",
    "statusPath": "/video/generations/{task_id}"
  }
}
```

字段名和路径要按中转站的实际 API 填。不同中转站对图片/视频接口的参数名可能不同，用 `api.paramMap` 或 `api.extraParams` 适配。

## 本地模型

当前没有内置 ComfyUI 或其他本地推理后端。要在 Media Forge 里使用本地模型，需要提供一个 OpenAI 兼容网关：

1. 网关暴露 `/images/generations` 或 `/video/generations`。
2. 在 `config.json` 的 `providers` 里新增 provider，`baseUrl` 指向网关。
3. 新增模型，`api.path` 按网关实际路径填写。
4. `keyRef` 可以留空；如果网关要求鉴权，按网关要求配置。

## 路由与重试

路由权重、默认模型、最大尝试次数、显式模型失败后是否回退，都在 `routing` 里。  
详见 [自动路由](routing.md)。

## 相关接口

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/dsh-media-forge/api/config` | 读取配置（key 不返回） |
| POST | `/dsh-media-forge/api/config` | 保存配置 |
| GET | `/dsh-media-forge/api/rankings` | 性价比榜 |
| POST | `/dsh-media-forge/api/pricing/sync` | 立即同步价格 |
| POST | `/dsh-media-forge/api/route` | 路由试算 |
| POST | `/dsh-media-forge/api/estimate` | 费用估算 |
| GET | `/dsh-media-forge/api/usage` | 用量统计 |
| POST | `/dsh-media-forge/api/usage/clear` | 清空用量 |
| GET | `/dsh-media-forge/api/keys` | key 配置状态（不回显值） |
| POST | `/dsh-media-forge/api/key` | 保存 key |
| POST | `/dsh-media-forge/api/key/delete` | 删除 key |
| POST | `/dsh-media-forge/api/key/test` | 测试 key |

这些接口主要供面板使用；外部脚本也可以调用，但请注意不要泄露 key。
