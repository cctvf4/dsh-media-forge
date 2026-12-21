# 开发与测试

## 目录

```
dsh-media-forge/
├─ src/
│  ├─ index.js          插件入口：注册工具、API 路由、配置加载
│  ├─ tools.js          两个工具的定义与执行入口
│  ├─ router.js         需求识别、硬条件、评分、性价比榜
│  ├─ image.js          图片模型调用
│  ├─ video.js          视频模型调用与轮询
│  ├─ pricing.js        费用估算
│  ├─ pricing-sync.js   价格源同步
│  ├─ routes.js         面板用的 HTTP API
│  ├─ config.js         配置读取/保存/归一化
│  ├─ credentials.js    DSH 凭据读取
│  ├─ refs.js           本地/URL/data URL 参考素材处理
│  ├─ output.js         输出目录、文件名、预览 URL
│  ├─ usage.js          用量记录与统计
│  ├─ http.js           fetch、超时、下载、错误类型
│  └─ defaults.js       默认 provider / 模型 / 路由权重
├─ client/
│  └─ client.js         设置面板（React，无构建步骤）
├─ test/
│  ├─ routing.test.mjs
│  ├─ router-v2.test.mjs
│  ├─ retry.test.mjs
│  ├─ image-layer.test.mjs
│  └─ pricing-sync.test.mjs
├─ docs/                使用文档
├─ cordis.patch.yml     插件清单
├─ package.json
└─ README.md
```

## 测试

```bash
node --test test/*.test.mjs
node --check client/client.js
```

测试覆盖：

- 路由需求识别、硬条件、评分与排序。
- 失败重试与候选切换。
- 图片图层/尺寸参数。
- 价格源同步与字段映射。

当前共 15 项测试。提交前请先跑一遍；涉及路由、价格、重试的改动要补测试。

## 本地开发

1. 克隆仓库：

```bash
git clone https://github.com/cctvf4/dsh-media-forge.git
cd dsh-media-forge
```

2. 改代码后，在 DSH 里重新安装/重新加载这个 bundle。
3. 打开 **设置 → 插件 → Media Forge**，用 **路由试算** 和 `dryRun` 验证，不要直接打付费调用。
4. 需要真实调用时，先用最小参数（1 张图 / 最短视频）验证。

## 数据目录

默认 `~/.dsh/media-forge/`，可用 `DSH_MEDIA_FORGE_HOME` 覆盖：

- `config.json`：配置（不含 key）
- `state.json`：价格同步等状态
- `usage.jsonl`：用量记录
- `outputs/`：输出文件

`outputs/`、`usage.jsonl`、`config.json` 不应提交到 Git；仓库 `.gitignore` 已忽略。

## 新增模型

不需要改代码。在面板「模型」页新增，或改 `config.json`，字段见 [配置与模型](configuration.md)。  
如果新站点不是 OpenAI 兼容接口，需要在 `src/image.js` / `src/video.js` 里加适配，或让网关做兼容层。

## 面板

`client/client.js` 是单文件 React 组件，由 DSH 客户端加载，不需要单独打包。  
改完用 `node --check client/client.js` 做语法检查；样式和交互在 DSH 设置页里实际看一遍。

## 提交规范

- 一个提交只做一件事；文档和功能分开。
- 不提交 key、`config.json`、`usage.jsonl`、`outputs/`。
- 新功能带测试；修 bug 带复现步骤。
- PR 描述写清楚：改了什么、为什么、怎么验证。

## 发布

1. 更新 `package.json` 的 `version`。
2. 跑测试。
3. 更新 `README.md` / 相关 docs。
4. 打 tag 并创建 release；release 附件可以放打包好的 zip。

## 已知技术债

- 路由是关键词 + 规则，不是语义模型。
- 性能分是人工初评，尚未从 `usage.jsonl` 自动回填。
- 视频任务没有跨重启持久化；关闭 DSH 会中断轮询。
- 面板只有中文，英文 locale 覆盖不完整。
- 价格源字段兼容性依赖各中转站；异常时需手动维护。
