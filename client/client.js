window.__ModuleLoader__.load({
  id: "dsh-media-forge",
  factory: (require) => {
    const module = { exports: {} };
    const React = require("react");
    const e = React.createElement;
    const { useState, useEffect, useCallback } = React;

    const NS = "dsh-media-forge";
    const zh = {
      nav: "Media Forge",
      title: "Media Forge · 生图生视频",
      subtitle: "生图/生视频工坊 · 自动路由 · 性价比榜 · 失败换模型重试 · 用量计费",
      models: "模型",
      routing: "路由与重试",
      keys: "API Key",
      usage: "用量统计",
      addModel: "新增模型",
      edit: "编辑",
      delete: "删除",
      save: "保存",
      cancel: "取消",
      enabled: "启用",
      priority: "优先级",
      tags: "标签",
      group: "分组",
      keyRef: "凭据引用",
      modelId: "上游模型 ID",
      provider: "供应商",
      kind: "类型",
      name: "显示名",
      notes: "备注",
      outputDir: "输出目录",
      refresh: "刷新",
      saving: "保存中…",
      loading: "加载中…",
      noModels: "还没有模型。点「新增模型」填一个 ID 就能用。",
      noUsage: "还没有调用记录。",
      keyPlaceholder: "输入新的 API Key（只写不读）",
      test: "测试连通性",
      clear: "清空统计",
      configSaved: "配置已保存",
      keySaved: "API Key 已保存",
      keyDeleted: "API Key 已删除",
      clearDone: "统计已清空，原文件已备份",
      priceHint: "官方价 × 分组倍率；官方价用 CNY。",
      routingHint: "自动路由先识别能力需求并硬过滤，再按能力/质量/速度/性价比/可靠性/优先级评分；失败后按排名换下一个模型。",
      retryOnFailure: "失败后按排名换模型重试",
      maxAttempts: "最多尝试几个模型",
      fallbackOnExplicit: "用户指定模型失败后也允许换模型",
      defaultBoost: "默认模型加分",
      defaultImageModel: "默认图片模型",
      defaultVideoModel: "默认视频模型",
      autoDefault: "自动（不额外加分）",
      modelSaved: "模型已保存",
      modelDeleted: "模型已删除",
      outputSaved: "输出目录已保存",
      testOk: "连通性正常",
      testFail: "测试失败",
      keyStatus: "状态",
      configured: "已配置",
      notConfigured: "未配置",
      masked: "已脱敏",
      calls: "调用次数",
      success: "成功",
      failed: "失败",
      estimatedCost: "预估成功费用",
      potentialCost: "失败预估费用",
      images: "图片张数",
      videoSeconds: "视频秒数",
      recent: "最近调用",
      time: "时间",
      status: "状态",
      cost: "预估费用",
      duration: "时长",
      prompt: "提示词",
      model: "模型",
      clearConfirm: "确定清空统计？会先把 usage.jsonl 备份成 usage-backup-时间戳.jsonl。",
      deleteModelConfirm: "确定删除这个模型？",
      deleteKeyConfirm: "确定删除这个 API Key？",
    };
    const en = {
      nav: "Media Forge",
      title: "Media Forge · Image & Video",
      subtitle: "Image/video workshop · auto routing · cost-performance rankings · failover retries · usage & billing",
      models: "Models",
      routing: "Routing & Retry",
      keys: "API Keys",
      usage: "Usage",
      addModel: "Add model",
      edit: "Edit",
      delete: "Delete",
      save: "Save",
      cancel: "Cancel",
      enabled: "Enabled",
      priority: "Priority",
      tags: "Tags",
      group: "Group",
      keyRef: "Credential ref",
      modelId: "Upstream model ID",
      provider: "Provider",
      kind: "Kind",
      name: "Display name",
      notes: "Notes",
      outputDir: "Output directory",
      refresh: "Refresh",
      saving: "Saving…",
      loading: "Loading…",
      noModels: "No models yet. Add one with a model ID.",
      noUsage: "No usage records yet.",
      keyPlaceholder: "Enter a new API key (write-only)",
      test: "Test connection",
      clear: "Clear usage",
      configSaved: "Configuration saved",
      keySaved: "API key saved",
      keyDeleted: "API key deleted",
      clearDone: "Usage cleared; the old file was backed up",
      priceHint: "Official price × group ratio; official price in CNY.",
      routingHint: "Auto routing extracts task needs, applies hard filters, then scores capability/quality/speed/value/reliability/priority; on failure it tries the next ranked model.",
      retryOnFailure: "Retry with the next ranked model on failure",
      maxAttempts: "Maximum models to try",
      fallbackOnExplicit: "Allow fallback after an explicitly requested model fails",
      defaultBoost: "Default model bonus",
      defaultImageModel: "Default image model",
      defaultVideoModel: "Default video model",
      autoDefault: "Auto (no bonus)",
      modelSaved: "Model saved",
      modelDeleted: "Model deleted",
      outputSaved: "Output directory saved",
      testOk: "Connection OK",
      testFail: "Test failed",
      keyStatus: "Status",
      configured: "Configured",
      notConfigured: "Not configured",
      masked: "Masked",
      calls: "Calls",
      success: "Success",
      failed: "Failed",
      estimatedCost: "Estimated success cost",
      potentialCost: "Estimated failed cost",
      images: "Images",
      videoSeconds: "Video seconds",
      recent: "Recent calls",
      time: "Time",
      status: "Status",
      cost: "Estimated cost",
      duration: "Duration",
      prompt: "Prompt",
      model: "Model",
      clearConfirm: "Clear usage? usage.jsonl will first be backed up to usage-backup-<timestamp>.jsonl.",
      deleteModelConfirm: "Delete this model?",
      deleteKeyConfirm: "Delete this API key?",
    };

    const styles = {
      page: { padding: "4px 0 24px", fontSize: 13, lineHeight: 1.55, color: "inherit" },
      header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10, flexWrap: "wrap" },
      title: { fontSize: 18, fontWeight: 600, margin: 0 },
      sub: { opacity: 0.65, fontSize: 12, marginTop: 4 },
      tabs: { display: "flex", gap: 4, borderBottom: "1px solid rgba(127,127,127,.25)", marginBottom: 12, flexWrap: "wrap" },
      tab: (active) => ({
        padding: "6px 10px", border: "none", borderBottom: active ? "2px solid currentColor" : "2px solid transparent",
        background: "transparent", color: "inherit", cursor: "pointer", fontWeight: active ? 600 : 400, opacity: active ? 1 : 0.7,
      }),
      card: { border: "1px solid rgba(127,127,127,.25)", borderRadius: 8, padding: 12, marginBottom: 10, background: "rgba(127,127,127,.04)" },
      row: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
      label: { display: "block", fontSize: 12, opacity: 0.7, marginBottom: 3 },
      input: { padding: "5px 7px", borderRadius: 6, border: "1px solid rgba(127,127,127,.35)", background: "transparent", color: "inherit", fontSize: 13, minWidth: 0 },
      textarea: { padding: "5px 7px", borderRadius: 6, border: "1px solid rgba(127,127,127,.35)", background: "transparent", color: "inherit", fontSize: 12, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", width: "100%", boxSizing: "border-box" },
      button: (primary, danger) => ({
        padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(127,127,127,.35)",
        background: danger ? "rgba(220,80,80,.12)" : primary ? "rgba(64,128,255,.18)" : "rgba(127,127,127,.12)",
        color: "inherit", cursor: "pointer", fontSize: 13, opacity: 1,
      }),
      badge: (ok) => ({
        display: "inline-block", padding: "1px 6px", borderRadius: 999, fontSize: 11,
        background: ok ? "rgba(60,170,90,.16)" : "rgba(220,80,80,.14)", color: "inherit",
      }),
      bannerError: { padding: "8px 10px", borderRadius: 6, background: "rgba(220,80,80,.14)", marginBottom: 10, whiteSpace: "pre-wrap" },
      bannerOk: { padding: "8px 10px", borderRadius: 6, background: "rgba(60,170,90,.14)", marginBottom: 10, whiteSpace: "pre-wrap" },
      muted: { opacity: 0.65, fontSize: 12 },
      mono: { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 12 },
      table: { width: "100%", borderCollapse: "collapse", fontSize: 12 },
      th: { textAlign: "left", padding: "4px 6px", borderBottom: "1px solid rgba(127,127,127,.3)", opacity: 0.7, fontWeight: 500 },
      td: { padding: "4px 6px", borderBottom: "1px solid rgba(127,127,127,.15)", verticalAlign: "top" },
      stat: { flex: "1 1 120px", minWidth: 110, padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(127,127,127,.25)", background: "rgba(127,127,127,.04)" },
      statNum: { fontSize: 18, fontWeight: 600, marginTop: 2 },
    };

    async function api(path, options = {}) {
      const res = await fetch("/dsh-media-forge/api" + path, {
        ...options,
        headers: { "content-type": "application/json", ...(options.headers || {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        const error = new Error(data?.error?.message || `HTTP ${res.status}`);
        error.code = data?.error?.code;
        throw error;
      }
      return data;
    }

    function Field({ label, hint, children }) {
      return e("label", { style: { display: "block", marginBottom: 8 } },
        e("span", { style: styles.label }, label),
        children,
        hint ? e("div", { style: { fontSize: 11, opacity: 0.55, marginTop: 2 } }, hint) : null,
      );
    }

    function Button({ children, onClick, disabled, primary, danger, title }) {
      return e("button", {
        type: "button", onClick, disabled: Boolean(disabled), title,
        style: { ...styles.button(primary, danger), opacity: disabled ? 0.5 : 1, cursor: disabled ? "not-allowed" : "pointer" },
      }, children);
    }

    function draftFromModel(m) {
      return {
        id: m.id || "", name: m.name || "", kind: m.kind || "image", provider: m.provider || "token01",
        modelId: m.modelId || "", group: m.group || "", keyRef: m.keyRef || "",
        pricingGroup: m.pricingGroup || "",
        tags: Array.isArray(m.tags) ? m.tags.join(", ") : "", priority: m.priority ?? 50,
        quality: m.performance?.quality ?? 3,
        speed: m.performance?.speed ?? 3,
        reliability: m.performance?.reliability ?? 3,
        evidence: m.performance?.evidence || "",
        timeoutMs: m.timeoutMs ?? (m.kind === "video" ? 1500000 : 600000),
        notes: m.notes || "", enabled: m.enabled !== false,
        unit: m.pricing?.unit || (m.kind === "video" ? "per_second" : "per_image"),
        groupRatio: m.pricing?.groupRatio ?? 1,
        defaultTier: m.pricing?.defaultTier || "",
        officialText: JSON.stringify(m.pricing?.official || {}, null, 2),
        limitsText: JSON.stringify(m.limits || {}, null, 2),
        apiText: JSON.stringify(m.api || {}, null, 2),
        base: m,
      };
    }

    function ModelForm({ draft, setDraft, onSave, onCancel, busy, isNew }) {
      const set = (key, value) => setDraft({ ...draft, [key]: value });
      const input = (key, placeholder) => e("input", {
        type: "text", value: draft[key] ?? "", placeholder: placeholder || "",
        onChange: (ev) => set(key, ev.target.value),
        style: { ...styles.input, width: "100%", boxSizing: "border-box" },
      });
      const availableGroups = Array.isArray(draft.base?.pricing?.availableGroups) ? draft.base.pricing.availableGroups : [];
      return e("div", { style: styles.card },
        e("div", { style: { fontWeight: 600, marginBottom: 8 } }, isNew ? "新增模型" : `编辑模型：${draft.id}`),
        e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 } },
          e(Field, { label: "模型 id（面板内唯一）" }, input("id")),
          e(Field, { label: "显示名" }, input("name")),
          e(Field, { label: "类型" }, e("select", { value: draft.kind, onChange: (ev) => set("kind", ev.target.value), style: { ...styles.input, width: "100%" } },
            e("option", { value: "image" }, "图片"), e("option", { value: "video" }, "视频"))),
          e(Field, { label: "供应商 id" }, input("provider", "token01")),
          e(Field, { label: "上游模型 ID" }, input("modelId", "例如 Doubao-Seedream-5.5")),
          e(Field, { label: "分组 group（显示名，可留空）" }, input("group")),
          e(Field, { label: "计价分组 pricingGroup", hint: "中转站内部 group 名；token01 例：sj-seedream55、minimaxh3-30s-mi，不是 tk01-xx 显示名" },
            e("input", {
              type: "text", value: draft.pricingGroup || "", placeholder: "例如 sj-seedream55",
              list: "dsh-media-forge-pricing-groups",
              onChange: (ev) => set("pricingGroup", ev.target.value),
              style: { ...styles.input, width: "100%", boxSizing: "border-box" },
            })),
          e(Field, { label: "凭据引用 keyRef" }, input("keyRef", "TOKEN01_API_KEY_XXX")),
          e(Field, { label: "标签（逗号分隔）" }, input("tags", "中文, 小字, 写实, 便宜")),
          e(Field, { label: "优先级" }, e("input", { type: "number", value: draft.priority, onChange: (ev) => set("priority", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "质量分（0–5）", hint: "画质 / 文字 / 编辑精细度" }, e("input", { type: "number", min: 0, max: 5, step: 0.1, value: draft.quality, onChange: (ev) => set("quality", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "速度分（0–5）", hint: "实测平均延迟换算" }, e("input", { type: "number", min: 0, max: 5, step: 0.1, value: draft.speed, onChange: (ev) => set("speed", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "可靠性分（0–5）", hint: "成功率 / 稳定性" }, e("input", { type: "number", min: 0, max: 5, step: 0.1, value: draft.reliability, onChange: (ev) => set("reliability", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "超时毫秒" }, e("input", { type: "number", value: draft.timeoutMs, onChange: (ev) => set("timeoutMs", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "计价单位" }, e("select", { value: draft.unit, onChange: (ev) => set("unit", ev.target.value), style: { ...styles.input, width: "100%" } },
            e("option", { value: "per_image" }, "per_image（每张）"), e("option", { value: "per_second" }, "per_second（每秒）"))),
          e(Field, { label: "分组倍率" }, e("input", { type: "number", step: "0.0001", value: draft.groupRatio, onChange: (ev) => set("groupRatio", ev.target.value), style: { ...styles.input, width: "100%" } })),
          e(Field, { label: "默认档位（可留空）" }, input("defaultTier", "例如 2K / 1080p")),
        ),
        availableGroups.length ? e("datalist", { id: "dsh-media-forge-pricing-groups" },
          availableGroups.map((group) => e("option", { key: group, value: group }))) : null,
        e("div", { style: { display: "flex", gap: 16, marginBottom: 8, flexWrap: "wrap" } },
          e("label", { style: styles.row }, e("input", { type: "checkbox", checked: draft.enabled, onChange: (ev) => set("enabled", ev.target.checked) }), "启用"),
          e("span", { style: styles.muted }, "价格 = 官方价 × 分组倍率；官方价用 CNY。"),
        ),
        e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 8 } },
          e(Field, { label: "pricing.official（JSON）", hint: "例如 {\"1K\":0.13,\"2K\":0.23,\"4K\":0.52}" },
            e("textarea", { rows: 4, value: draft.officialText, onChange: (ev) => set("officialText", ev.target.value), style: styles.textarea })),
          e(Field, { label: "limits（JSON）" },
            e("textarea", { rows: 4, value: draft.limitsText, onChange: (ev) => set("limitsText", ev.target.value), style: styles.textarea })),
          e(Field, { label: "api（JSON）", hint: "例如 {\"path\":\"/images/generations\",\"responseFormat\":\"url\"}" },
            e("textarea", { rows: 4, value: draft.apiText, onChange: (ev) => set("apiText", ev.target.value), style: styles.textarea })),
        ),
        e(Field, { label: "性能分依据（evidence）", hint: "例如：SLA、实测平均延迟、失败率；会显示在性价比榜里" },
          e("input", { type: "text", value: draft.evidence, onChange: (ev) => set("evidence", ev.target.value), style: { ...styles.input, width: "100%" }, placeholder: "实测/文档依据" })),
        e(Field, { label: "备注" }, e("textarea", { rows: 2, value: draft.notes, onChange: (ev) => set("notes", ev.target.value), style: styles.textarea })),
        e("div", { style: styles.row },
          e(Button, { onClick: onSave, disabled: busy, primary: true }, busy || "保存"),
          e(Button, { onClick: onCancel, disabled: busy }, "取消"),
        ),
      );
    }

    function ModelCard({ model, onEdit, onDelete, onToggle, busy }) {
      const price = model.pricing || {};
      const official = price.official || {};
      const priceText = Object.entries(official).map(([k, v]) => `${k}=${v}`).join("，") || "未填";
      return e("div", { style: styles.card },
        e("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" } },
          e("div", { style: { minWidth: 0 } },
            e("div", { style: { fontWeight: 600 } },
              `${model.name} `,
              e("span", { style: { ...styles.badge(model.enabled !== false), marginLeft: 4 } }, model.enabled !== false ? "启用" : "停用"),
              e("span", { style: { ...styles.badge(model.kind === "video"), marginLeft: 4 } }, model.kind === "video" ? "视频" : "图片"),
            ),
            e("div", { style: styles.mono }, `${model.id} → ${model.modelId}${model.group ? `  group=${model.group}` : ""}${model.pricingGroup ? `  pricingGroup=${model.pricingGroup}` : ""}`),
            e("div", { style: styles.muted },
              `keyRef=${model.keyRef || "-"} · 优先级 ${model.priority} · ${price.unit || "per_image"} · 倍率 ${price.groupRatio ?? 1} · 官方价 ${priceText}`),
            e("div", { style: styles.muted }, `标签：${(model.tags || []).join("、") || "-"}`),
            e("div", { style: styles.muted }, `性能：质量 ${model.performance?.quality ?? 3}/5 · 速度 ${model.performance?.speed ?? 3}/5 · 可靠性 ${model.performance?.reliability ?? 3}/5${model.performance?.evidence ? ` · ${model.performance.evidence}` : ""}`),
            price.source ? e("div", { style: styles.muted }, `价格源：${price.source.type}${price.source.group ? ` / ${price.source.group}` : ""}${price.syncedAt ? ` · 同步于 ${formatTime(price.syncedAt)}` : ""}`) : null,
            Array.isArray(price.groupNotes) && price.groupNotes.length ? e("div", { style: styles.muted }, `分组说明：${price.groupNotes.join("；")}`) : null,
            model.notes ? e("div", { style: { ...styles.muted, marginTop: 2 } }, model.notes) : null,
          ),
          e("div", { style: styles.row },
            e("label", { style: styles.row },
              e("input", { type: "checkbox", checked: model.enabled !== false, onChange: onToggle, disabled: busy }),
              "启用",
            ),
            e(Button, { onClick: onEdit, disabled: busy }, "编辑"),
            e(Button, { onClick: onDelete, disabled: busy, danger: true }, "删除"),
          ),
        ),
      );
    }

    function KeyCard({ entry, input, setInput, onSave, onTest, onDelete, busy }) {
      const configured = entry.configured;
      return e("div", { style: styles.card },
        e("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" } },
          e("div", { style: { minWidth: 0 } },
            e("div", { style: { fontWeight: 600, ...styles.mono } }, entry.ref),
            e("div", { style: styles.muted },
              `模型：${(entry.models || []).join(", ") || "-"} · 供应商：${entry.provider || "-"} · 来源：${entry.source || "-"}`),
          ),
          e("div", { style: styles.row },
            e("span", { style: styles.badge(configured) }, configured ? `已配置 ${entry.masked || ""}` : "未配置"),
            e(Button, { onClick: onTest, disabled: busy || !configured || !(entry.models || []).length }, "测试连通性"),
            configured ? e(Button, { onClick: onDelete, disabled: busy, danger: true }, "删除") : null,
          ),
        ),
        e("div", { style: { ...styles.row, marginTop: 8 } },
          e("input", {
            type: "password", value: input || "", placeholder: "输入新的 API Key（只写不读）",
            onChange: (ev) => setInput(ev.target.value), autoComplete: "off", spellCheck: false,
            style: { ...styles.input, flex: "1 1 260px" },
          }),
          e(Button, { onClick: onSave, disabled: busy || !(input || "").trim(), primary: true }, "保存 Key"),
        ),
      );
    }

    function formatBytes(n) {
      const v = Number(n) || 0;
      if (v < 1024) return `${v} B`;
      if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
      return `${(v / 1024 / 1024).toFixed(2)} MB`;
    }

    function SummaryCard({ label, value }) {
      return e("div", { style: styles.stat },
        e("div", { style: styles.muted }, label),
        e("div", { style: styles.statNum }, value),
      );
    }

    function UsageView({ usage, onRefresh, onClear, busy }) {
      if (!usage) return e("div", { style: styles.muted }, "加载中…");
      const s = usage.summary || {};
      const records = usage.records || [];
      const byModel = Object.entries(s.byModel || {});
      return e("div", null,
        e("div", { style: { ...styles.row, marginBottom: 10 } },
          e(Button, { onClick: onRefresh, disabled: busy }, "刷新"),
          e(Button, { onClick: onClear, disabled: busy, danger: true }, "清空统计"),
          e("span", { style: styles.muted }, "清空前会自动备份 usage.jsonl。费用为预估值，实际以 token01 后台为准。"),
        ),
        e("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 } },
          e(SummaryCard, { label: "调用次数", value: s.calls ?? 0 }),
          e(SummaryCard, { label: "成功", value: s.success ?? 0 }),
          e(SummaryCard, { label: "失败", value: s.failed ?? 0 }),
          e(SummaryCard, { label: "成功率", value: `${s.successRate ?? 0}%` }),
          e(SummaryCard, { label: "平均耗时", value: formatMs(s.avgLatencyMs) }),
          e(SummaryCard, { label: "预估成功费用", value: `¥${Number(s.estimatedCost || 0).toFixed(4)}` }),
          e(SummaryCard, { label: "失败预估费用", value: `¥${Number(s.potentialCost || 0).toFixed(4)}` }),
          e(SummaryCard, { label: "图片张数", value: s.images ?? 0 }),
          e(SummaryCard, { label: "视频秒数", value: s.videoSeconds ?? 0 }),
          e(SummaryCard, { label: "输出体积", value: formatBytes(s.bytes) }),
        ),
        Object.keys(s.byKind || {}).length ? e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 4 } }, "按类型"),
          Object.entries(s.byKind || {}).map(([k, v]) => e("div", { key: k, style: { ...styles.muted, marginBottom: 2 } },
            `${k === "video" ? "视频" : "图片"}：${v.calls} 次 · 成功 ${v.success} · 失败 ${v.failed} · 成功率 ${v.successRate ?? 0}% · 平均 ${formatMs(v.avgLatencyMs)} · 预估 ${yuan(v.estimatedCost)} · 失败预估 ${yuan(v.potentialCost)} · 输出 ${formatBytes(v.bytes)}${k === "video" ? ` · ${v.videoSeconds || 0} 秒` : ` · ${v.images || 0} 张`}`,
          )),
        ) : null,
        byModel.length ? e("div", { style: { ...styles.card } },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "按模型汇总"),
          e("table", { style: styles.table },
            e("thead", null, e("tr", null,
              e("th", { style: styles.th }, "模型"), e("th", { style: styles.th }, "调用"),
              e("th", { style: styles.th }, "成功"), e("th", { style: styles.th }, "失败"),
              e("th", { style: styles.th }, "成功率"), e("th", { style: styles.th }, "平均耗时"),
              e("th", { style: styles.th }, "预估成功费用"), e("th", { style: styles.th }, "失败预估费用"),
            )),
            e("tbody", null, byModel.map(([id, m]) => e("tr", { key: id },
              e("td", { style: styles.td }, `${m.name || id}（${id}）`),
              e("td", { style: styles.td }, m.calls ?? 0),
              e("td", { style: styles.td }, m.success ?? 0),
              e("td", { style: styles.td }, m.failed ?? 0),
              e("td", { style: styles.td }, `${m.successRate ?? 0}%`),
              e("td", { style: styles.td }, formatMs(m.avgLatencyMs)),
              e("td", { style: styles.td }, `¥${Number(m.estimatedCost || 0).toFixed(4)}`),
              e("td", { style: styles.td }, `¥${Number(m.potentialCost || 0).toFixed(4)}`),
            ))),
          ),
        ) : null,
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "最近调用"),
          records.length === 0 ? e("div", { style: styles.muted }, "还没有调用记录。") : e("div", { style: { overflowX: "auto" } },
            e("table", { style: styles.table },
              e("thead", null, e("tr", null,
                e("th", { style: styles.th }, "时间"), e("th", { style: styles.th }, "类型"),
                e("th", { style: styles.th }, "模型"), e("th", { style: styles.th }, "状态"),
                e("th", { style: styles.th }, "预估成功"), e("th", { style: styles.th }, "失败预估"),
                e("th", { style: styles.th }, "时长/张数"), e("th", { style: styles.th }, "耗时"), e("th", { style: styles.th }, "提示词"),
              )),
              e("tbody", null, records.slice(0, 200).map((r) => e("tr", { key: r.id },
                e("td", { style: styles.td }, String(r.ts || "").replace("T", " ").slice(0, 19)),
                e("td", { style: styles.td }, r.kind === "video" ? "视频" : "图片"),
                e("td", { style: styles.td }, r.modelName || r.modelId || "-"),
                e("td", { style: styles.td }, r.status || "-"),
                e("td", { style: styles.td }, `¥${Number(r.estimatedCost || 0).toFixed(4)}`),
                e("td", { style: styles.td }, `¥${Number(r.potentialCost || 0).toFixed(4)}`),
                e("td", { style: styles.td }, r.kind === "video" ? `${r.duration || 0}s` : `${r.count || 0} 张`),
                e("td", { style: styles.td }, formatMs(r.elapsedMs)),
                e("td", { style: { ...styles.td, maxWidth: 320 } }, String(r.prompt || "").slice(0, 120)),
              ))),
            ),
          ),
        ),
      );
    }

    function formatMs(ms) {
      const n = Number(ms) || 0;
      if (!n) return "-";
      if (n < 1000) return `${n} ms`;
      if (n < 60000) return `${(n / 1000).toFixed(1)} s`;
      return `${(n / 60000).toFixed(1)} 分`;
    }

    function formatTime(value) {
      if (!value) return "-";
      const text = String(value).replace("T", " ").replace("Z", "");
      return text.length > 19 ? text.slice(0, 19) : text;
    }

    function yuan(amount, digits = 4) {
      return `¥${Number(amount || 0).toFixed(digits)}`;
    }

    function RankingView({ rankings, pricingSync, onSync, busy }) {
      const data = rankings || { image: [], video: [] };
      function section(title, list) {
        return e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 4 } }, title),
          e("div", { style: { ...styles.muted, marginBottom: 8 } }, "性价比指数 =（质量×0.75 + 速度×0.25）÷ 默认档当前单价；同类型最高者为 100 分。当前单价 = 官方价 × 分组倍率，仅为预估值。"),
          !list || !list.length ? e("div", { style: styles.muted }, "暂无启用的模型。") :
            e("div", { style: { overflowX: "auto" } },
              e("table", { style: styles.table },
                e("thead", null, e("tr", null,
                  ["排名", "模型", "精确能力标签", "性能（质量/速度/可靠）", "中转站价（当前 / 官方）", "性价比"].map((h) => e("th", { key: h, style: styles.th }, h)),
                )),
                e("tbody", null, list.map((item) => e("tr", { key: item.id },
                  e("td", { style: { ...styles.td, fontWeight: 600 } }, `#${item.rank}`),
                  e("td", { style: styles.td },
                    e("div", { style: { fontWeight: 600 } }, item.name),
                    e("div", { style: styles.mono }, item.id),
                    item.performance?.evidence ? e("div", { style: styles.muted }, item.performance.evidence) : null,
                  ),
                  e("td", { style: { ...styles.td, maxWidth: 250 } }, (item.tags || []).length ? (item.tags || []).join("、") : "-"),
                  e("td", { style: styles.td }, `${item.performance?.quality ?? 3} / ${item.performance?.speed ?? 3} / ${item.performance?.reliability ?? 3}`),
                  e("td", { style: styles.td },
                    e("div", null, item.currentText || "-"),
                    e("div", { style: styles.muted }, `官方 ${item.officialText || "-"} · 通道 ${item.group || "-"}${item.pricingGroup ? ` / ${item.pricingGroup}` : ""} × ${item.groupRatio ?? 1}`),
                  ),
                  e("td", { style: { ...styles.td, fontWeight: 600 } }, `${item.valueScore} 分`),
                ))),
              ),
            ),
        );
      }
      const providers = Object.entries(pricingSync || {});
      return e("div", null,
        e("div", { style: styles.card },
          e("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 6 } },
            e("div", null,
              e("div", { style: { fontWeight: 600 } }, "价格源"),
              e("div", { style: styles.muted }, "价格来自中转站公开价；当前价 = 官方价 × 分组倍率。同步失败不会覆盖已有价格。"),
            ),
            e(Button, { onClick: () => onSync(""), disabled: busy }, busy || "同步全部价格"),
          ),
          providers.length === 0 ? e("div", { style: styles.muted }, "没有配置供应商价格源。") :
            providers.map(([id, status]) => e("div", { key: id, style: { ...styles.row, justifyContent: "space-between", borderTop: "1px solid rgba(127,127,127,.18)", paddingTop: 6, marginTop: 6 } },
              e("div", { style: { minWidth: 0 } },
                e("div", { style: { fontWeight: 600 } }, `${id} · ${status.type}`),
                e("div", { style: styles.muted }, `${status.url || "未配置 URL"}${status.refreshMinutes ? ` · 每 ${status.refreshMinutes} 分钟` : ""}`),
                e("div", { style: styles.muted }, status.lastSyncAt ? `最近同步：${formatTime(status.lastSyncAt)}` : "尚未同步"),
                status.lastResult && status.lastResult.ok === false ? e("div", { style: { ...styles.muted, color: "#c0392b" } }, `上次失败：${status.lastResult.error || "未知错误"}`) : null,
                status.lastResult && status.lastResult.warnings?.length ? e("div", { style: styles.muted }, `提醒：${status.lastResult.warnings.slice(0, 3).join("；")}`) : null,
              ),
              e(Button, { onClick: () => onSync(id), disabled: busy || status.type === "manual" }, "同步此源"),
            )),
        ),
        section("生图性价比榜", data.image),
        section("生视频性价比榜", data.video),
        e("div", { style: styles.muted }, "榜按默认档（图片默认尺寸 / 视频默认分辨率）估算；修改模型性能分、价格或标签后保存，再点刷新即可更新。"),
      );
    }

    function ProviderSourceView({ config, pricingSync, saveProviderSource, onSync, busy }) {
      const providers = Object.values(config.providers || {});
      const [drafts, setDrafts] = useState({});
      useEffect(() => {
        const next = {};
        for (const provider of providers) {
          const source = provider.pricingSource || {};
          next[provider.id] = {
            type: source.type || "manual",
            url: source.url || "",
            refreshMinutes: source.refreshMinutes ?? 720,
          };
        }
        setDrafts(next);
      }, [config.providers]);

      function update(id, patch) {
        setDrafts((current) => ({ ...current, [id]: { ...(current[id] || {}), ...patch } }));
      }

      return e("div", null,
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 4 } }, "价格源（通用）"),
          e("div", { style: styles.muted },
            "插件不绑定 token01。任何中转站只要暴露公开价（或你能导出 JSON），填在这里就能实时同步；模型里填 pricingGroup 后，价格 = 该分组官方价 × 分组倍率。"),
          e("div", { style: { ...styles.muted, marginTop: 4 } },
            "newapi：常见 New API 站点的 /api/pricing。json：{\"models\":{\"模型id\":{\"official\":{...},\"groupRatio\":0.5,\"groups\":{\"分组名\":{...}}}}}。manual：保留手工价。"),
        ),
        providers.length === 0 ? e("div", { style: styles.card }, "没有供应商。") :
          providers.map((provider) => {
            const draft = drafts[provider.id] || { type: provider.pricingSource?.type || "manual", url: provider.pricingSource?.url || "", refreshMinutes: provider.pricingSource?.refreshMinutes ?? 720 };
            const status = pricingSync?.[provider.id] || {};
            return e("div", { key: provider.id, style: styles.card },
              e("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 8 } },
                e("div", null,
                  e("div", { style: { fontWeight: 600 } }, `${provider.name || provider.id} · ${provider.id}`),
                  e("div", { style: styles.muted }, provider.baseUrl || "未配置 baseUrl"),
                ),
                e("div", { style: { display: "flex", gap: 8 } },
                  e(Button, { onClick: () => saveProviderSource(provider.id, draft), disabled: busy }, "保存价格源"),
                  e(Button, { onClick: () => onSync(provider.id), disabled: busy || draft.type === "manual" }, "立即同步"),
                ),
              ),
              e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 8 } },
                e(Field, { label: "类型" }, e("select", { value: draft.type, onChange: (ev) => update(provider.id, { type: ev.target.value }), style: { ...styles.input, width: "100%" } },
                  e("option", { value: "newapi" }, "newapi（New API /api/pricing）"),
                  e("option", { value: "json" }, "json（自定义公开 JSON）"),
                  e("option", { value: "manual" }, "manual（手工价）"))),
                e(Field, { label: "价格 JSON URL" }, e("input", { type: "text", value: draft.url, placeholder: "https://your-relay.example/api/pricing", onChange: (ev) => update(provider.id, { url: ev.target.value }), style: { ...styles.input, width: "100%", boxSizing: "border-box" } })),
                e(Field, { label: "刷新间隔（分钟，0=不自动）" }, e("input", { type: "number", min: 0, value: draft.refreshMinutes, onChange: (ev) => update(provider.id, { refreshMinutes: ev.target.value }), style: { ...styles.input, width: "100%" } })),
              ),
              e("div", { style: { ...styles.muted, marginTop: 6 } },
                status.lastSyncAt ? `最近同步：${formatTime(status.lastSyncAt)}` : "尚未同步",
                status.lastResult && status.lastResult.ok === false ? ` · 上次失败：${status.lastResult.error || "未知错误"}` : "",
              ),
              status.lastResult?.warnings?.length ? e("div", { style: { ...styles.muted, color: "#c07a00" } }, `提醒：${status.lastResult.warnings.slice(0, 5).join("；")}`) : null,
            );
          }),
      );
    }

    const WEIGHT_LABELS = {
      capability: "能力匹配",
      quality: "质量",
      speed: "速度",
      cost: "价格/性价比",
      priority: "优先级",
      reliability: "可靠性",
    };
    const DEFAULT_WEIGHT_DISPLAY = {
      capability: 1,
      quality: 3,
      speed: 1.5,
      cost: 2.5,
      priority: 0.25,
      reliability: 2,
    };
    const CHIP_STYLE = {
      display: "inline-block", padding: "1px 6px", borderRadius: 999, fontSize: 11,
      background: "rgba(64,128,255,.14)", marginRight: 4, marginBottom: 4,
    };

    function RoutingView({ config, routing, saveRouting, busy }) {
      const [weights, setWeights] = useState({ ...DEFAULT_WEIGHT_DISPLAY, ...(routing.weights || {}) });
      useEffect(() => { setWeights({ ...DEFAULT_WEIGHT_DISPLAY, ...(routing.weights || {}) }); }, [routing.weights]);
      const [kind, setKind] = useState("image");
      const [prompt, setPrompt] = useState("");
      const [tagsText, setTagsText] = useState("");
      const [size, setSize] = useState("");
      const [count, setCount] = useState(1);
      const [refImages, setRefImages] = useState(0);
      const [duration, setDuration] = useState(5);
      const [resolution, setResolution] = useState("");
      const [refVideos, setRefVideos] = useState(0);
      const [refAudios, setRefAudios] = useState(0);
      const [firstFrame, setFirstFrame] = useState(false);
      const [lastFrame, setLastFrame] = useState(false);
      const [audio, setAudio] = useState(true);
      const [trial, setTrial] = useState(null);
      const [trialError, setTrialError] = useState("");
      const [trialBusy, setTrialBusy] = useState(false);

      const imageModels = (config.models || []).filter((m) => m.kind === "image");
      const videoModels = (config.models || []).filter((m) => m.kind === "video");

      async function saveWeights() {
        const next = {};
        for (const key of Object.keys(WEIGHT_LABELS)) next[key] = Number(weights[key]) || 0;
        await saveRouting({ weights: next });
      }

      async function runTrial() {
        setTrialBusy(true);
        setTrialError("");
        setTrial(null);
        try {
          const args = { prompt: prompt.trim(), model: "auto" };
          const tags = tagsText.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
          if (tags.length) args.tags = tags;
          if (kind === "image") {
            if (size) args.size = size;
            args.n = Math.max(1, Math.min(10, Number(count) || 1));
            const refs = Math.max(0, Number(refImages) || 0);
            if (refs) args.referenceImages = Array.from({ length: refs }, (_, i) => `preview-${i + 1}`);
          } else {
            args.duration = Math.max(1, Number(duration) || 5);
            if (resolution) args.resolution = resolution;
            if (firstFrame) {
              args.firstFrame = "preview-first";
              if (lastFrame) args.lastFrame = "preview-last";
            } else {
              const refs = Math.max(0, Number(refImages) || 0);
              const rv = Math.max(0, Number(refVideos) || 0);
              const ra = Math.max(0, Number(refAudios) || 0);
              if (refs) args.referenceImages = Array.from({ length: refs }, (_, i) => `preview-${i + 1}`);
              if (rv) args.referenceVideos = Array.from({ length: rv }, (_, i) => `preview-v${i + 1}`);
              if (ra) args.referenceAudios = Array.from({ length: ra }, (_, i) => `preview-a${i + 1}`);
            }
            args.generateAudio = Boolean(audio);
          }
          const r = await api("/route", { method: "POST", body: JSON.stringify({ kind, args }) });
          setTrial(r.plan);
        } catch (err) {
          setTrialError(err.message);
        } finally {
          setTrialBusy(false);
        }
      }

      function renderPlan(plan) {
        if (!plan) return null;
        const analysis = plan.analysis || {};
        const activeWeights = analysis.weights || {};
        const candidates = plan.candidates || [];
        const needs = analysis.needs || [];
        const excluded = analysis.excluded || [];
        return e("div", null,
          e("div", { style: { fontWeight: 600, marginBottom: 4 } }, "识别到的任务需求"),
          needs.length
            ? e("div", null, needs.map((nd) => e("span", {
                key: nd.id,
                title: `命中能力标签：${(nd.tags || []).join("、")}${nd.hard ? "（硬条件：不满足的模型直接排除）" : ""}`,
                style: CHIP_STYLE,
              }, `${nd.label} +${nd.weight}${nd.hard ? " · 硬" : ""}`)))
            : e("div", { style: { ...styles.muted, marginBottom: 6 } }, "没有识别到特定能力需求；将按质量、速度、性价比、可靠性、优先级综合排序。"),
          e("div", { style: { ...styles.muted, margin: "6px 0" } },
            `本次生效权重：能力×${activeWeights.capability ?? "-"} · 质量×${activeWeights.quality ?? "-"} · 速度×${activeWeights.speed ?? "-"} · 性价比×${activeWeights.cost ?? "-"} · 优先级×${activeWeights.priority ?? "-"} · 可靠性×${activeWeights.reliability ?? "-"}；同批最低可行预估价 ${yuan(analysis.minCost)}。`),
          excluded.length ? e("div", { style: { ...styles.bannerError, marginBottom: 8 } },
            e("div", { style: { fontWeight: 600 } }, "硬条件排除："),
            excluded.map((ex) => e("div", { key: ex.id }, `${ex.name || ex.id}（${ex.id}）：${(ex.reasons || []).join("；")}`)),
          ) : null,
          plan.chosen ? e("div", { style: { ...styles.bannerOk, padding: "8px 10px", borderRadius: 6, marginBottom: 8, whiteSpace: "pre-wrap" } },
            e("div", { style: { fontWeight: 600 } }, `自动选择：${plan.chosen.name}（${plan.chosen.id}）`),
            e("div", null, `总分 ${plan.chosen.score} · 预估 ${yuan(plan.chosen.estimate?.amount)}${plan.chosen.estimate?.formula ? `（${plan.chosen.estimate.formula}）` : ""}`),
            e("div", { style: styles.muted }, plan.reason || ""),
          ) : e("div", { style: styles.bannerError }, "没有满足硬条件的可用模型。"),
          candidates.length ? e("div", { style: { overflowX: "auto", marginTop: 6 } },
            e("table", { style: styles.table },
              e("thead", null, e("tr", null,
                ["排名", "模型", "总分", "评分明细（贡献值相加 = 总分）", "预估"].map((h) => e("th", { key: h, style: styles.th }, h)),
              )),
              e("tbody", null, candidates.map((c, i) => {
                const b = c.breakdown || {};
                const detail = [
                  `能力 ${b.capability?.contribution ?? 0}${(c.matched || []).length ? `（命中：${(c.matched || []).join("、")}）` : "（无命中）"}`,
                  `质量 ${b.quality?.contribution ?? 0}`,
                  `速度 ${b.speed?.contribution ?? 0}`,
                  `性价比 ${b.cost?.contribution ?? 0}（${b.cost?.score ?? 0}/10）`,
                  `可靠性 ${b.reliability?.contribution ?? 0}`,
                  `优先级 ${b.priority?.contribution ?? 0}`,
                  b.default?.contribution ? `默认 +${b.default.contribution}` : null,
                ].filter(Boolean).join(" + ");
                return e("tr", { key: c.id, style: i === 0 ? { background: "rgba(64,128,255,.10)" } : undefined },
                  e("td", { style: { ...styles.td, fontWeight: 600 } }, `#${i + 1}`),
                  e("td", { style: styles.td },
                    e("div", { style: { fontWeight: 600 } }, c.name),
                    e("div", { style: styles.mono }, `${c.id}（${c.group || "-"}）`),
                  ),
                  e("td", { style: { ...styles.td, fontWeight: 600 } }, c.score),
                  e("td", { style: { ...styles.td, maxWidth: 360, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 11 } }, detail),
                  e("td", { style: styles.td }, yuan(c.estimate?.amount)),
                );
              })),
            ),
          ) : null,
          e("div", { style: { ...styles.muted, marginTop: 6 } },
            `失败重试：${plan.retryOnFailure ? "开" : "关"}；最多尝试 ${plan.maxAttempts} 个模型（按上表顺序替换）。网络/限流/服务端/任务失败可重试，参数类错误停止。`),
        );
      }

      return e("div", null,
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "自动路由如何工作（透明机制）"),
          e("ol", { style: { margin: "0 0 8px 18px", padding: 0, lineHeight: 1.7 } },
            e("li", null, "解析需求：确定性正则从提示词中提取能力需求（中文排版/小字、参考图编辑、多图、图层、透明背景、8K、对象编辑、GIF/SVG、长视频、参考素材、首尾帧、对白、多语种、动画、打斗、表演、运镜、写实、1080p、快速、高质量、预算/批量…），调用时显式传的 tags 也会按需求计入。"),
            e("li", null, "硬条件过滤：先排除停用模型；再按本次参数检查能否满足 时长/分辨率/画幅、画幅与首尾帧、参考图/视频/音频数量、图层/透明/8K/GIF/SVG 等硬约束。不满足的模型进入「硬条件排除」并列出原因，不参与评分。"),
            e("li", null, "多因子评分：能力匹配分 + 质量×权重 + 速度×权重 + 性价比×权重 + 可靠性×权重 + 优先级×权重 + 默认模型加分。性价比按同批最低可行预估价归一：最便宜得 10 分，其余 = 10×最低价/自身价（免费模型 10 分，付费模型对 0 元最低价记 0 分）。按总分降序，同分比优先级、再比预估价。"),
            e("li", null, "预算/质量/速度语气自动加权：需求含「便宜/批量/性价比」时性价比权重 ×1.5；含「高质量/电影级」时质量权重 ×1.35；含「快速/急」时速度权重 ×1.35（只影响本次，不写回配置）。"),
            e("li", null, "失败换模型：按最终排名依次尝试；默认模型只影响排名、不绕过硬条件。指定 model 时该模型排在首位；「指定失败也换模型」关闭时只尝试指定模型。最多尝试次数和开关都在下方可调。"),
          ),
          e("div", { style: styles.muted }, "想验证机制：在下方输入一句真实需求，点「试算路由」即可看到需求识别、硬条件排除、每个模型的评分明细和最终选择——不会发起付费生成。"),
        ),
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "自动路由评分权重（可调）"),
          e("div", { style: { ...styles.muted, marginBottom: 8 } }, "总分 = 能力×w + 质量×w + 速度×w + 性价比×w + 可靠性×w + 优先级×w + 默认模型加分。所有项的贡献值相加就是总分（见试算表）。"),
          e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 } },
            Object.keys(WEIGHT_LABELS).map((key) => e(Field, { key, label: `${WEIGHT_LABELS[key]}（×权重）` },
              e("input", {
                type: "number", min: 0, step: 0.05, value: weights[key],
                onChange: (ev) => setWeights({ ...weights, [key]: ev.target.value }),
                style: { ...styles.input, width: "100%" },
              }),
            )),
          ),
          e("div", { style: { ...styles.row, marginTop: 8 } },
            e(Button, { onClick: saveWeights, disabled: Boolean(busy), primary: true }, "保存权重"),
            e("span", { style: styles.muted }, "改完点保存才生效；预算/质量/快速的临时加权仍会自动叠加。"),
          ),
        ),
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "默认模型与重试策略"),
          e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 } },
            e(Field, { label: "默认图片模型" },
              e("select", { value: routing.defaultImageModel || "", onChange: (ev) => saveRouting({ defaultImageModel: ev.target.value }), style: { ...styles.input, width: "100%" } },
                e("option", { value: "" }, "自动（不额外加分）"),
                imageModels.map((m) => e("option", { key: m.id, value: m.id }, `${m.name}（${m.id}）`)),
              )),
            e(Field, { label: "默认视频模型" },
              e("select", { value: routing.defaultVideoModel || "", onChange: (ev) => saveRouting({ defaultVideoModel: ev.target.value }), style: { ...styles.input, width: "100%" } },
                e("option", { value: "" }, "自动（不额外加分）"),
                videoModels.map((m) => e("option", { key: m.id, value: m.id }, `${m.name}（${m.id}）`)),
              )),
            e(Field, { label: "最多尝试几个模型" },
              e("input", { type: "number", min: 1, max: 5, value: routing.maxAttempts ?? 3, onChange: (ev) => saveRouting({ maxAttempts: Number(ev.target.value) || 1 }), style: { ...styles.input, width: "100%" } })),
            e(Field, { label: "默认模型加分" },
              e("input", { type: "number", value: routing.defaultBoost ?? 8, onChange: (ev) => saveRouting({ defaultBoost: Number(ev.target.value) || 0 }), style: { ...styles.input, width: "100%" } })),
          ),
          e("div", { style: { display: "flex", gap: 16, flexWrap: "wrap", marginTop: 6 } },
            e("label", { style: styles.row },
              e("input", { type: "checkbox", checked: routing.retryOnFailure !== false, onChange: (ev) => saveRouting({ retryOnFailure: ev.target.checked }) }),
              "失败后按排名换模型重试",
            ),
            e("label", { style: styles.row },
              e("input", { type: "checkbox", checked: routing.fallbackOnExplicit !== false, onChange: (ev) => saveRouting({ fallbackOnExplicit: ev.target.checked }) }),
              "用户指定模型失败后也允许换模型",
            ),
          ),
        ),
        e("div", { style: styles.card },
          e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "路由试算（不发起付费生成）"),
          e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 } },
            e(Field, { label: "类型" },
              e("select", { value: kind, onChange: (ev) => { setKind(ev.target.value); setTrial(null); setTrialError(""); }, style: { ...styles.input, width: "100%" } },
                e("option", { value: "image" }, "生图"),
                e("option", { value: "video" }, "生视频"),
              )),
            e(Field, { label: "显式能力标签（逗号分隔，可选）" },
              e("input", { type: "text", value: tagsText, onChange: (ev) => setTagsText(ev.target.value), placeholder: "例如 中文, 小字, 便宜", style: { ...styles.input, width: "100%" } })),
          ),
          e(Field, { label: "任务提示词 / 需求（会与真实生成时一样参与需求识别）" },
            e("textarea", { rows: 2, value: prompt, onChange: (ev) => setPrompt(ev.target.value), placeholder: "例如：做一张中文海报，标题字要大，背景透明；或者：一段 30 秒打斗动画，多语种对白，镜头要有运镜", style: styles.textarea })),
          kind === "image" ? e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 } },
            e(Field, { label: "尺寸" },
              e("select", { value: size, onChange: (ev) => setSize(ev.target.value), style: { ...styles.input, width: "100%" } },
                e("option", { value: "" }, "模型默认"),
                ["1K", "1.5K", "2K", "4K", "8K"].map((v) => e("option", { key: v, value: v }, v)),
              )),
            e(Field, { label: "张数" }, e("input", { type: "number", min: 1, max: 10, value: count, onChange: (ev) => setCount(ev.target.value), style: { ...styles.input, width: "100%" } })),
            e(Field, { label: "参考图张数" }, e("input", { type: "number", min: 0, max: 10, value: refImages, onChange: (ev) => setRefImages(ev.target.value), style: { ...styles.input, width: "100%" } })),
          ) : e("div", null,
            e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 } },
              e(Field, { label: "时长（秒）" }, e("input", { type: "number", min: 1, max: 45, value: duration, onChange: (ev) => setDuration(ev.target.value), style: { ...styles.input, width: "100%" } })),
              e(Field, { label: "分辨率" },
                e("select", { value: resolution, onChange: (ev) => setResolution(ev.target.value), style: { ...styles.input, width: "100%" } },
                  e("option", { value: "" }, "模型默认"),
                  ["480p", "720p", "768p", "1080p", "2K"].map((v) => e("option", { key: v, value: v }, v)),
                )),
            ),
            e("div", { style: { display: "flex", gap: 16, flexWrap: "wrap", margin: "4px 0 6px" } },
              e("label", { style: styles.row }, e("input", { type: "checkbox", checked: firstFrame, onChange: (ev) => setFirstFrame(ev.target.checked) }), "首帧/首尾帧"),
              e("label", { style: styles.row }, e("input", { type: "checkbox", checked: lastFrame, disabled: !firstFrame, onChange: (ev) => setLastFrame(ev.target.checked) }), "含尾帧"),
              e("label", { style: styles.row }, e("input", { type: "checkbox", checked: audio, onChange: (ev) => setAudio(ev.target.checked) }), "生成音频"),
            ),
            firstFrame
              ? e("div", { style: { ...styles.muted, marginBottom: 6 } }, "已选首尾帧：与全能参考素材互斥，参考图/视频/音频张数不参与本次试算。")
              : e("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 } },
                e(Field, { label: "参考图张数" }, e("input", { type: "number", min: 0, max: 50, value: refImages, onChange: (ev) => setRefImages(ev.target.value), style: { ...styles.input, width: "100%" } })),
                e(Field, { label: "参考视频数" }, e("input", { type: "number", min: 0, max: 10, value: refVideos, onChange: (ev) => setRefVideos(ev.target.value), style: { ...styles.input, width: "100%" } })),
                e(Field, { label: "参考音频数" }, e("input", { type: "number", min: 0, max: 10, value: refAudios, onChange: (ev) => setRefAudios(ev.target.value), style: { ...styles.input, width: "100%" } })),
              ),
          ),
          e("div", { style: { ...styles.row, marginTop: 8 } },
            e(Button, { onClick: runTrial, disabled: trialBusy, primary: true }, trialBusy ? "计算中…" : "试算路由"),
            e("span", { style: styles.muted }, "只读路由与预估价，不调用生图/生视频接口。"),
          ),
          trialError ? e("div", { style: { ...styles.bannerError, marginTop: 8 } }, trialError) : null,
          trial ? e("div", { style: { marginTop: 10 } }, renderPlan(trial)) : null,
        ),
      );
    }

    function Panel(props) {
      const [tab, setTab] = useState("models");
      const [config, setConfig] = useState(null);
      const [keys, setKeys] = useState([]);
      const [usage, setUsage] = useState(null);
      const [rankings, setRankings] = useState({ image: [], video: [] });
      const [pricingSync, setPricingSync] = useState({});
      const [loading, setLoading] = useState(true);
      const [busy, setBusy] = useState("");
      const [error, setError] = useState("");
      const [notice, setNotice] = useState("");
      const [editing, setEditing] = useState(null);
      const [keyInputs, setKeyInputs] = useState({});

      const refresh = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
          const [c, k, u] = await Promise.all([
            api("/config"),
            api("/keys"),
            api("/usage?limit=300"),
          ]);
          setConfig(c.config);
          setKeys(k.keys || []);
          setUsage({ summary: u.summary, records: u.records || [] });
          setRankings(c.rankings || { image: [], video: [] });
          setPricingSync(c.pricingSync || {});
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      }, []);

      useEffect(() => { refresh(); }, [refresh]);

      async function run(label, fn) {
        setBusy(label);
        setError("");
        setNotice("");
        try {
          await fn();
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy("");
        }
      }

      async function saveConfig(next) {
        await run("保存中…", async () => {
          const r = await api("/config", { method: "POST", body: JSON.stringify(next) });
          setConfig(r.config);
          setRankings(r.rankings || { image: [], video: [] });
          setPricingSync(r.pricingSync || {});
          const k = await api("/keys");
          setKeys(k.keys || []);
          const u = await api("/usage?limit=300");
          setUsage({ summary: u.summary, records: u.records || [] });
          setNotice("配置已保存");
        });
      }

      async function saveProviderSource(providerId, draft) {
        await run("保存价格源…", async () => {
          const current = config.providers?.[providerId] || { id: providerId };
          const next = {
            ...config,
            providers: {
              ...(config.providers || {}),
              [providerId]: {
                ...current,
                pricingSource: {
                  type: draft.type,
                  url: String(draft.url || "").trim(),
                  refreshMinutes: Math.max(0, Number(draft.refreshMinutes) || 0),
                },
              },
            },
          };
          const r = await api("/config", { method: "POST", body: JSON.stringify(next) });
          setConfig(r.config);
          setRankings(r.rankings || { image: [], video: [] });
          setPricingSync(r.pricingSync || {});
          setNotice("价格源已保存");
        });
      }

      async function syncPrices(providerId) {
        await run("同步价格中…", async () => {
          const r = await api("/pricing/sync", { method: "POST", body: JSON.stringify({ providerId: providerId || undefined, force: true }) });
          const c = await api("/config");
          setConfig(c.config);
          setRankings(c.rankings || { image: [], video: [] });
          setPricingSync(c.pricingSync || {});
          const updated = (r.results || []).reduce((n, x) => n + (Number(x.updated) || 0), 0);
          const warnings = (r.results || []).flatMap((x) => x.warnings || []);
          setNotice(`价格同步完成：更新 ${updated} 个模型${warnings.length ? `；${warnings.slice(0, 3).join("；")}` : ""}`);
        });
      }

      function parseJson(text, fallback, label) {
        const s = String(text || "").trim();
        if (!s) return fallback;
        try {
          return JSON.parse(s);
        } catch {
          throw new Error(`${label} 不是合法 JSON。`);
        }
      }

      async function saveEditing() {
        if (!editing) return;
        const d = editing.draft;
        await run("保存中…", async () => {
          const id = String(d.id || "").trim();
          if (!id) throw new Error("模型 id 不能为空。");
          if (editing.index < 0 && (config.models || []).some((m) => m.id === id)) {
            throw new Error(`模型 id 已存在：${id}`);
          }
          const official = parseJson(d.officialText, {}, "pricing.official");
          const limits = parseJson(d.limitsText, {}, "limits");
          const api = parseJson(d.apiText, {}, "api");
          const base = d.base || {};
          const model = {
            ...base,
            id,
            name: String(d.name || "").trim() || id,
            kind: d.kind === "video" ? "video" : "image",
            provider: String(d.provider || "").trim() || "token01",
            modelId: String(d.modelId || "").trim() || id,
            group: String(d.group || "").trim(),
            pricingGroup: String(d.pricingGroup || "").trim(),
            keyRef: String(d.keyRef || "").trim(),
            tags: String(d.tags || "").split(/[,，]/).map((x) => x.trim()).filter(Boolean),
            priority: d.priority === '' || d.priority == null ? 50 : Number(d.priority),
            performance: {
              quality: d.quality === '' || d.quality == null ? 3 : Number(d.quality),
              speed: d.speed === '' || d.speed == null ? 3 : Number(d.speed),
              reliability: d.reliability === '' || d.reliability == null ? 3 : Number(d.reliability),
              evidence: String(d.evidence || ""),
            },
            timeoutMs: Number(d.timeoutMs) || (d.kind === "video" ? 1500000 : 600000),
            notes: String(d.notes || ""),
            enabled: Boolean(d.enabled),
            pricing: {
              ...(base.pricing || {}),
              unit: d.unit === "per_second" ? "per_second" : "per_image",
              currency: "CNY",
              groupRatio: d.groupRatio === '' || d.groupRatio == null ? 1 : Number(d.groupRatio),
              official,
              defaultTier: String(d.defaultTier || "").trim(),
            },
            limits,
            api,
          };
          const models = editing.index >= 0
            ? (config.models || []).map((m, i) => (i === editing.index ? model : m))
            : [...(config.models || []), model];
          const next = { ...config, models };
          const r = await api("/config", { method: "POST", body: JSON.stringify(next) });
          setConfig(r.config);
          setRankings(r.rankings || { image: [], video: [] });
          setPricingSync(r.pricingSync || {});
          setEditing(null);
          setNotice("模型已保存");
        });
      }

      async function toggleModel(index, enabled) {
        const next = { ...config, models: (config.models || []).map((m, i) => (i === index ? { ...m, enabled } : m)) };
        setConfig(next);
        await saveConfig(next);
      }

      async function deleteModel(index) {
        const m = config.models[index];
        if (!m) return;
        if (typeof window !== "undefined" && window.confirm && !window.confirm(`确定删除模型「${m.name || m.id}」？`)) return;
        const next = { ...config, models: config.models.filter((_, i) => i !== index) };
        setConfig(next);
        await saveConfig(next);
      }

      async function saveRouting(nextRouting) {
        const next = { ...config, routing: { ...(config.routing || {}), ...nextRouting } };
        setConfig(next);
        await saveConfig(next);
      }

      async function saveOutputDir(value) {
        const next = { ...config, outputDir: String(value || "").trim() || config.outputDir };
        setConfig(next);
        await saveConfig(next);
        setNotice("输出目录已保存");
      }

      async function saveKey(entry) {
        const value = (keyInputs[entry.ref] || "").trim();
        if (!value) return;
        await run("保存中…", async () => {
          await api("/key", { method: "POST", body: JSON.stringify({ ref: entry.ref, value }) });
          setKeyInputs({ ...keyInputs, [entry.ref]: "" });
          const k = await api("/keys");
          setKeys(k.keys || []);
          setNotice("API Key 已保存");
        });
      }

      async function deleteKey(entry) {
        if (typeof window !== "undefined" && window.confirm && !window.confirm(`确定删除 API Key「${entry.ref}」？`)) return;
        await run("保存中…", async () => {
          await api("/key/delete", { method: "POST", body: JSON.stringify({ ref: entry.ref }) });
          const k = await api("/keys");
          setKeys(k.keys || []);
          setNotice("API Key 已删除");
        });
      }

      async function testKey(entry) {
        const modelId = (entry.models || [])[0];
        if (!modelId) return;
        await run("测试中…", async () => {
          const r = await api("/key/test", { method: "POST", body: JSON.stringify({ modelId }) });
          const listed = r.modelListed ? "已包含目标模型" : "未列出目标模型（可能 key 限定了模型）";
          setNotice(`连通性正常：${r.modelId}，上游返回 ${r.models?.length || 0} 个模型，${listed}。`);
        });
      }

      async function clearUsage() {
        if (typeof window !== "undefined" && window.confirm && !window.confirm("确定清空统计？会先把 usage.jsonl 备份。")) return;
        await run("清空中…", async () => {
          const r = await api("/usage/clear", { method: "POST", body: JSON.stringify({ confirm: "CLEAR" }) });
          const u = await api("/usage?limit=300");
          setUsage({ summary: u.summary, records: u.records || [] });
          setNotice(r.backup ? `统计已清空，备份：${r.backup}` : "统计已清空");
        });
      }

      if (loading && !config) {
        return e("div", { style: styles.page }, e("div", { style: styles.muted }, "加载中…"));
      }
      if (!config) {
        return e("div", { style: styles.page },
          e("div", { style: styles.bannerError }, error || "加载失败"),
          e(Button, { onClick: refresh }, "刷新"),
        );
      }

      const tabs = [
        ["models", "模型"],
        ["rank", "性价比榜"],
        ["pricing", "价格源"],
        ["routing", "路由与重试"],
        ["keys", "API Key"],
        ["usage", "用量统计"],
      ];

      const routing = config.routing || {};
      const imageModels = (config.models || []).filter((m) => m.kind === "image");
      const videoModels = (config.models || []).filter((m) => m.kind === "video");

      return e("div", { style: styles.page },
        e("div", { style: styles.header },
          e("div", null,
            e("h2", { style: styles.title }, "生图生视频（dsh-media-forge）"),
            e("div", { style: styles.sub }, "付费中转站 / 可扩展模型 · 自动路由 · 失败换模型重试 · 用量统计"),
            e("div", { style: { ...styles.muted, marginTop: 2, ...styles.mono } }, `输出：${config.outputDir}`),
          ),
          e("div", { style: styles.row },
            e(Button, { onClick: refresh, disabled: Boolean(busy) }, busy || "刷新"),
          ),
        ),
        error ? e("div", { style: styles.bannerError }, error) : null,
        notice ? e("div", { style: styles.bannerOk }, notice) : null,
        e("div", { style: styles.tabs },
          tabs.map(([id, label]) => e("button", {
            key: id, type: "button", onClick: () => setTab(id),
            style: styles.tab(tab === id),
          }, label)),
        ),
        tab === "models" ? e("div", null,
          e("div", { style: { ...styles.row, marginBottom: 10 } },
            e(Button, {
              onClick: () => setEditing({
                index: -1,
                draft: draftFromModel({
                  id: "", name: "", kind: "image", provider: "token01", modelId: "", group: "", keyRef: "",
                  tags: [], priority: 50, timeoutMs: 600000, notes: "", enabled: true,
                  pricing: { unit: "per_image", groupRatio: 1, official: {}, defaultTier: "" }, limits: {}, api: {},
                }),
              }),
              primary: true,
            }, "新增模型"),
            e("span", { style: styles.muted }, `共 ${(config.models || []).length} 个模型。`),
          ),
          editing ? e(ModelForm, {
            draft: editing.draft,
            setDraft: (draft) => setEditing({ ...editing, draft }),
            onSave: saveEditing,
            onCancel: () => setEditing(null),
            busy: Boolean(busy),
            isNew: editing.index < 0,
          }) : null,
          !editing && (config.models || []).length === 0 ? e("div", { style: styles.muted }, "还没有模型。点「新增模型」填一个 ID 就能用。") : null,
          !editing ? (config.models || []).map((m, i) => e(ModelCard, {
            key: m.id || i, model: m, busy: Boolean(busy),
            onEdit: () => setEditing({ index: i, draft: draftFromModel(m) }),
            onDelete: () => deleteModel(i),
            onToggle: () => toggleModel(i, !(m.enabled !== false)),
          })) : null,
        ) : null,
        tab === "rank" ? e(RankingView, { rankings, pricingSync, onSync: syncPrices, busy: Boolean(busy) }) : null,
        tab === "pricing" ? e(ProviderSourceView, {
          config,
          pricingSync,
          saveProviderSource,
          onSync: syncPrices,
          busy: Boolean(busy),
        }) : null,
        tab === "routing" ? e("div", null,
          e(RoutingView, { config, routing, saveRouting, busy: Boolean(busy) }),
          e("div", { style: styles.card },
            e("div", { style: { fontWeight: 600, marginBottom: 6 } }, "输出目录"),
            e("div", { style: styles.row },
              e("input", { type: "text", value: config.outputDir || "", onChange: (ev) => setConfig({ ...config, outputDir: ev.target.value }), style: { ...styles.input, flex: "1 1 320px" } }),
              e(Button, { onClick: () => saveOutputDir(config.outputDir), disabled: Boolean(busy), primary: true }, "保存输出目录"),
            ),
            e("div", { style: { ...styles.muted, marginTop: 4 } }, "图片会落到 images/日期/，视频落到 videos/日期/；工具返回绝对路径和本地播放链接。"),
          ),
        ) : null,
        tab === "keys" ? e("div", null,
          e("div", { style: { ...styles.row, marginBottom: 10 } },
            e(Button, { onClick: refresh, disabled: Boolean(busy) }, "刷新"),
            e("span", { style: styles.muted }, "Key 只写不读，保存在 DSH 凭据里；面板只显示脱敏状态。"),
          ),
          keys.length === 0 ? e("div", { style: styles.muted }, "还没有 keyRef。先在模型里填凭据引用。") : null,
          keys.map((entry) => e(KeyCard, {
            key: entry.ref, entry,
            input: keyInputs[entry.ref] || "",
            setInput: (value) => setKeyInputs({ ...keyInputs, [entry.ref]: value }),
            onSave: () => saveKey(entry),
            onTest: () => testKey(entry),
            onDelete: () => deleteKey(entry),
            busy: Boolean(busy),
          })),
        ) : null,
        tab === "usage" ? e(UsageView, {
          usage,
          onRefresh: refresh,
          onClear: clearUsage,
          busy: Boolean(busy),
        }) : null,
      );
    }

    const inject = ["slots", "locale"];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-media-forge: dictionaries");
      const t = ctx.locale.bind(NS);
      ctx.slots.inject("settings.section", () => ctx.slots.register({
        name: "settings.section",
        id: "media-forge",
        order: 45,
        label: () => t("nav"),
        locale: NS,
        inject: () => ({ t }),
      }, Panel));
    }

    module.exports = { name: NS, inject, apply };
    return module.exports;
  },
});
