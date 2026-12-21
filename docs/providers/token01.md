# 默认模型与 token01 价格

仓库自带一组 **token01.net** 示例模型，目的是安装后能直接跑通。它们不是硬编码的「唯一答案」：你可以在面板里改价格、分组、标签、性能分，也可以全部替换成自己的 provider 和模型。

> 快照日期：2026-12-20。token01 的模型、分组和价格会变；实际以面板同步结果和 token01 账单为准。

## 图片模型

| 模型 id | 分组 | 默认档 | 参考单价（元/张） | 适合 |
|---|---|---|---:|---|
| `seedream-5.5` | `tk01-sj` | 2K | ¥0.1001 | 中文排版、小字、写实、多轮改稿；默认图片模型 |
| `gpt-image-2.6-flare` | `tk01-dp` | 1K | ¥0.05 | 日常出图、文字、编辑、批量；速度快 |
| `gpt-image-2.6-sunburst` | `tk01-dp` | 2K | ¥0.05 | 高精度编辑、多轮一致性、GIF/SVG |
| `nano-banana-3` | `tk01-dm` | 2K | ¥0.2（8K ¥0.4） | 图层拆分、对象级编辑、透明 PNG、8K |

## 视频模型

| 模型 id | 分组 | 默认档 | 参考单价（元/秒） | 适合 |
|---|---|---|---:|---|
| `happywan` | `tk01-ax` | 1080p | ¥0.396 | 最长 45 秒、70 组参考、原生音画、对白 |
| `minimax-h3-30s` | `tk01-mi` | 1080p | ¥0.0451 | 便宜、快、2–30 秒、批量；默认视频模型 |
| `kling-video-4.5-preview` | `tk01-ax1` | 1080p | ¥0.675（480p ¥0.18） | 动画、打斗、多语种对白；仅首尾帧，不支持全能参考 |
| `magi-2` | `tk01-ax1` | 1080p | ¥0.27 | 固定 1080p、参考视频可带运镜、音画同步 |

## 价格怎么算

图片：`官方价 × 分组倍率`（按档位）。  
视频：`每秒官方价 × 分组倍率 × 秒数`，部分模型还有输入视频/音频附加费。

例如 `seedream-5.5` 2K：官方价 ¥0.22 × 分组倍率 0.455 ≈ ¥0.1001/张。  
`minimax-h3-30s` 1080p 5 秒：官方价 ¥0.141 × 0.32 × 5 ≈ ¥0.2256。

分组倍率来自 token01 的公开价格页/账号分组。公开价 API 通常拿不到你账号实际选的分组，所以 `pricingGroup` 要按你实际用的通道填；token01 的公开分组可以用 `GET /api/user/groups` 查看，账号选择需在网页后台确认。

## 同步价格

在面板 **价格源** 页确认：

- 类型：`newapi`
- URL：`https://www.token01.net/api/pricing`
- 刷新间隔：默认 720 分钟

点 **立即同步**。同步失败会保留旧价格；如果 token01 改了接口字段，可以改用 `json` 或 `manual`。

## 换掉默认模型

1. 在 **模型** 页新增模型，填 `provider`、`modelId`、`pricingGroup`、`keyRef`。
2. 在 **价格源** 页同步，确认新模型的价格。
3. 在 **路由与重试** 页把 `defaultImageModel` / `defaultVideoModel` 改成新模型 id（可选）。
4. 不需要的 token01 模型可以禁用，或直接删除。

## Key 名称

默认模型的 `keyRef` 使用以下名称（存在 DSH 凭据里）：

| 模型 | keyRef |
|---|---|
| `seedream-5.5` | `TOKEN01_API_KEY_SEEDREAM_5_5` |
| `gpt-image-2.6-flare` | `TOKEN01_API_KEY_GPT_IMAGE_26_FLARE` |
| `gpt-image-2.6-sunburst` | `TOKEN01_API_KEY_GPT_IMAGE_26_SUNBURST` |
| `nano-banana-3` | `TOKEN01_API_KEY_NANO_BANANA_3` |
| `happywan` | `TOKEN01_API_KEY_HAPPYWAN` |
| `minimax-h3-30s` | `TOKEN01_API_KEY_MINIMAX_H3_30S` |
| `kling-video-4.5-preview` | `TOKEN01_API_KEY_KLING_VIDEO_45_PREVIEW` |
| `magi-2` | `TOKEN01_API_KEY_MAGI_2` |

一个模型一个 key；如果 token01 后台支持同一个 key 调多个模型，也可以把多个模型的 `keyRef` 指向同一个名称。
