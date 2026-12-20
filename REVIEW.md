# Media Forge 项目复盘与优化建议

> 日期：2026-12-20 ｜ 版本：`dsh-media-forge@0.3.1` ｜ 适用范围：`D:\DeepSeek Harness\dsh-media-forge`

## 一、这轮用户五点要求的完成情况

| # | 用户要求 | 结果 |
|---|---|---|
| 1 | 解释并优化插件名 | 已改名 **Media Forge**（包名 `dsh-media-forge`，目录 `D:\DeepSeek Harness\dsh-media-forge`）。`forge` = 锻造工坊；`dsh-` 前缀是 DSH 插件标识；不含任何中转站名。README 已解释改名原因，面板标题改为「Media Forge · 生图生视频」。 |
| 2 | 自动路由要能按任务需求选最合适模型；显示性能标签、中转站价格、生图/生视频分开的性价比排名、精确标签；路由思考过程透明并显示在设置面板 | 已实现：`src/router.js` 需求识别 → 硬条件过滤 → 六因子评分；工具 `dryRun` 与 `analysis` 返回完整推理；面板新增「性价比榜」页签与「路由与重试」页的路由试算。详见下文。 |
| 3 | 核实并修复 dsv41flash 的识图能力 | 已定位：WorkBuddy 插件的 `imageSelectionExplicit` 名单漏了 `deepseek-v4.1-flash-sg`，并非没有识图插件；已加入 global `imageModelIds` 并热重载。另实测 CodeBuddy 插件 `deepseek-v4.1-flash` 的 `inputModalities` 为 `["text","image"]`。`read_image` 在 `opencode-go/deepseek-v4.1-flash` 上读图成功。 |
| 4 | 全面复盘项目并给优化迭代意见 | 见本文第三节/第四节。 |
| 5 | git 不可用/未初始化不可接受 | 已确认本机 **已有 Git**（`C:\Program Files\Git\cmd\git.exe`，2.56.1），只是不在 PATH。已加入用户 PATH，并初始化本仓库、持续提交至 `0a4687c`。 |

## 二、当前能力与证据

- 模型：8 个（4 图 + 4 视频），性能分与价格均可在面板修改。
- 自动路由：中文海报 + 透明背景 → 硬排除两个 GPT 模型，选 Seedream-5.5，总分 131；30s 打斗动画 + 多语种对白 → 选 Kling，136.5 分，MiniMax 123.7 分、HappyWan 96.1 分、MAGI 89.2 分。
- 路由试算（`POST /dsh-media-forge/api/route`）已实测返回 needs / excluded / weights / candidates / chosen。
- 工具 `media_generate_image` 的 `dryRun` 实测输出：识别需求 3 项、硬性排除 2 个模型、候选 2 个、首选 Seedream。本轮没有产生新的付费调用。
- 测试：`node --test test/*.test.mjs` 共 15 项全部通过；`node --check client/client.js` 通过。
- 价格源：`pricingSource` 支持 newapi / json / manual；token01 已验证按 `pricingGroup` 实时读取分组价与倍率，自动同步间隔 5 分钟检查、默认 720 分钟刷新，失败保留旧价并显示原因。
- 数据：`C:\Users\幺幺妞\.dsh\media-forge\config.json`（8 模型、性能分齐全、权重 `1/3/1.5/2.5/0.25/2`）；`state.json` 显示 19:46 重新加载成功。
- 历史真实调用（v0.1.3 阶段）：Seedream 2K ¥0.161、GPT Flare ¥0.05、MiniMax 5s 480p ¥0.09552；合计 ¥0.30652。本轮没有重复生成。

## 三、发现并已修复的问题

1. **路由理由被覆盖**：`publicCandidate` 末尾的 `...extra` 把 `reason` 覆盖成 `undefined`，试算/工具输出会出现空理由；已把 `extra` 提前并保留 fallback。
2. **「背景透明」未识别**：原正则只认「透明背景」，prompt 写「背景透明」时漏判；已补 `背景透明|透明图`。
3. **「要快」未识别**：FAST_RE 未覆盖自然说法「要快」，导致速度权重不生效；已补。
4. **README 权重与代码不一致**：README 写 quality 2.5 / reliability 1 / priority 0.15，实际默认是 3 / 2 / 0.25；已对齐。
5. **UI 标题仍是旧名**：面板 locale 与路由提示更新为 Media Forge 和六因子说明。
6. **旧插件配置/数据目录**：插件改名为 forge 后，profile 依赖用 `link:` 指向源码目录；数据目录迁到 `~/.dsh/media-forge`（旧 media-gen 保留未删）。
7. **Seedream/MiniMax 性价比榜价格与截图不符**：旧配置 Seedream 仍用 tk01-ws4 倍率 0.7，MiniMax 用官方基准价；现已按实际分组改为 tk01-sj（sj-seedream55，×0.455，2K ¥0.1001）与 tk01-mi（minimaxh3-30s-mi，×0.32，1080p ¥0.0451/秒）。
8. **价格显示被两位小数截断**：`money()` 原对 ≥0.1 只保留两位，¥0.1001 显示成 ¥0.10；已改为最多四位小数并去尾零。
9. **价格源不能跟随中转站变化**：新增 `src/pricing-sync.js`、`/api/pricing/sync`、面板「价格源」页签；通用 JSON 结构可接入非 token01 站点。

## 四、复盘与优化迭代建议

### 做得好的地方

- **模型数据化**：provider/model/price/limits/tags/performance 全在配置里，新增中转站或本地模型不用改路由代码。
- **路由可解释**：输出包含需求、权重、硬排除原因、每项得分×权重=贡献、预估、候选；不是只给一个 `chosen`。
- **失败换模型**：只对可重试错误换模型，不可重试错误立即止损；成功即返回，不重复扣费。
- **计费透明**：区分 `estimatedCost` 与 `potentialCost`，避免失败尝试伪装成成功成本。
- **API Key 安全**：只写不读，存 DSH credentials；面板只显示配置状态。

### 需要正视的短板

1. **路由仍是关键词规则，不是语义理解**：能识别常见能力词，但遇到反讽、隐含需求、新模型黑话会漏；目前靠 `tags` 兜底。
2. **性能分是人工初评**：仓库里的 quality/speed/reliability 来自公开资料与横评，不是本机实测，也尚未自动从 usage 反馈。
3. **性价比榜与路由是两套公式**：榜是「质量+速度÷价」通用榜，路由是本次需求加权；可能榜首和实际选择不同（如 Seedream 在中文海报上被选中，但榜上 Sunburst 分数更高）。README 与面板已有提示，但仍值得在每次路由结果旁并排展示「通用榜 vs 本次选择」。
4. **面板缺少自动化 UI 测试**：目前只有 API + 路由单测 + `node --check`；真实浏览器渲染、交互、保存后刷新需要人工确认。
5. **视频任务仍是同步轮询**：关闭 DSH 会中断本地等待；远端任务可能仍在跑，但结果无法自动回收。
6. **没有预算上限/确认门**：昂贵视频（如 45s 1080p Kling 约 ¥30）仍可被一次工具调用触发；目前只有 `dryRun` 与预估，没有「超过阈值需确认」。
7. **用量统计的成功率是本地样本**：不是中转站全站 SLA；跨天时区按本机时间。
8. **国际化不完整**：新增的性价比榜/路由试算多为中文硬编码，英文 locale 只覆盖旧标签。
9. **没有真实发布到 GitHub**：本地 git 已初始化并提交，但未创建远程仓库/推送；README 也还没写 GitHub 链接。
10. **识图修复的验证边界**：当前会话在 `opencode-go` 上读图成功；WorkBuddy `deepseek-v4.1-flash-sg` 的图片能力是按插件源码与配置修复，尚未切回该模型直接实测；CodeBuddy `deepseek-v4.1-flash` 已确认声明 `["text","image"]`。

### 建议的下一轮（按优先级）

**P0 — 这周就能做，直接提升可信度**
- 真实浏览器刷新后检查：设置 → Media Forge 五个页签、路由试算、性价比榜、保存后刷新。
- 切回 `workbuddy-global/deepseek-v4.1-flash-sg`，用 `read_image` 复测；把结果写进 `state` 或验收记录。
- 用 `dryRun` 对比 3 个真实任务（中文海报、图层拆分、30s 动画），确认榜首/选中/排除符合直觉；不满意就调权重或标签。
- 给视频增加「预估费用 > 阈值（默认 ¥5）需 `confirmCost:true`」的保护，避免一次手滑花 ¥30。

**P1 — 让路由从「规则」进化到「规则 + 数据」**
- 用 `usage.jsonl` 自动回填 `reliability`（成功率）与 `speed`（平均耗时）的建议值，面板给出「建议分 / 当前分」，由用户一键采纳；不要静默改配置。
- 增加任务画像：`task` 参数（如「海报」「电商主图」「分镜动画」）直接映射一组权重，而不是只靠 prompt 关键词。
- 把「性价比榜」和「本次路由」的差异在面板里并排展示，明确「通用榜 ≠ 本次最佳」。
- 支持 `prefer`/`avoid` 标签（如「这次不要 Seedream」），让用户能干预而不用写死模型。

**P2 — 工程化与生态**
- 面板国际化补全；为面板加 DOM 冒烟测试（Playwright/Chrome headless）。
- 视频任务持久化：记录 task_id 与轮询状态，重启后可继续查询/下载。
- 发布 GitHub + 可选 npm：`gh repo create cctvf4/dsh-media-forge --public`、推送、打 tag；补 CI（node --test）。
- 多中转站适配器：把 `api.type` 扩展为可插拔的 image/video 调用适配器，本地 ComfyUI 单独一类。

## 五、下一步我选的路

先把**面板真实渲染 + WorkBuddy 识图复测 + 真实路由 A/B** 三件事做完，再考虑语义路由和自动性能分。
原因：当前代码已能解释「为什么选它」，但还没经过浏览器与真实任务的双重验收；先证明可用，再谈聪明。
