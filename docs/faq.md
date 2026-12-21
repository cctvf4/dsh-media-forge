# 常见问题

## 设置面板里找不到 Media Forge

1. 确认插件已安装到当前 DSH profile：`plugin_manager install_bundle target=file:<你的路径>/dsh-media-forge`。
2. 重启 DSH，或在插件管理里关闭再重新启用这个 bundle。
3. 打开 **设置 → 插件 → Media Forge**；如果仍没有，检查 DSH 日志里的插件加载错误。

## API Key 填了但调用失败

- 确认模型的 `keyRef` 和你在 **API Key** 页填的名称一致。
- Key 存在 DSH 凭据里；面板只显示「已配置/来源」，不回显。可以重新保存一次。
- `dryRun:true` 不会调用模型，也不会验证 key；要验证 key，需正式调用一次（会产生费用）。
- 如果用的是其他中转站，确认 provider 的 `baseUrl`、模型的 `modelId` 和 `api.path` 都填对。

## 价格同步失败

- 检查 `pricingSource.url` 是否能打开，以及是否需要登录/鉴权。
- `newapi` 类型要求站点提供 `/api/pricing`；字段不兼容时改用 `json` 或 `manual`。
- 公开价 API 通常拿不到你账号实际选的分组；`pricingGroup` 要按实际通道填。
- 同步失败会保留旧价格，不会清空已有价格；面板会显示上次成功时间。

## 路由没有选我想要的模型

用 `dryRun:true` 看返回的 `analysis`：

- `needs`：识别到了哪些需求。
- `excluded`：哪些模型被硬条件排除，以及原因。
- `candidates`：候选模型和评分拆解。

常见原因：模型被禁用、时长/分辨率/参考数量不满足、没有对应标签、显式模型不满足硬条件。  
也可以直接传 `model:"模型id"`，或写 `tags` 补充需求。

## 视频首帧/参考素材报「必须是公网 URL」

部分视频模型要求 `first_frame_url` / 参考素材是公网 HTTP(S) 链接。本地路径会被转成 data URL，但中转站不一定接受。

解决：先把文件上传到可公开访问的地址（对象存储、图床、自己的静态站点等），再把 URL 传给 `firstFrame` / `referenceImages` / `referenceVideos`。  
当前版本不内置公网托管；这是路线图里的下一项。

## 视频任务超时或一直轮询

视频是异步任务，耗时从几十秒到几分钟不等。`timeoutMs` 可以按模型/调用覆盖。  
关闭 DSH 会中断本地轮询；任务可能仍在远端运行，但本地不会自动回收结果。可以凭返回的 `taskId` 到中转站后台查询。

## 预估费用和账单不一致

预估值 = `官方价 × 分组倍率`，不包含中转站的活动折扣、输入素材附加费、汇率变化、最低消费等。  
以 token01/中转站后台账单为准。正式调用前先用 `dryRun` 看预估；昂贵调用建议先小样测试。

## 性能分是怎么来的

仓库里的 `quality` / `speed` / `reliability` 是人工初评，基于公开资料和横评，不是自动实测。  
可以在 **模型** 页修改，并写 `evidence` 说明依据；路由会立即使用新分数。

## 数据存在哪里

默认在 `~/.dsh/media-forge/`：

- `config.json`：配置（不含 key）
- `state.json`：价格同步等状态
- `usage.jsonl`：用量记录（含 prompt 摘要）
- `outputs/`：生成的图片/视频

可用 `DSH_MEDIA_FORGE_HOME` 覆盖数据目录。卸载插件不会自动删除这些文件；需要手动清理。

## 能免费用吗

Media Forge 是「付费中转站 / 本地网关」的路由和工具层，不提供免费模型额度。  
如果你要免费生成，请使用专门的免费工具；不要把免费工具和付费路由混在一起，否则费用和用量统计会失真。

## 面板语言能改吗

目前以中文为主，英文 locale 只覆盖主要标签。欢迎提 issue 或 PR 补充翻译。
