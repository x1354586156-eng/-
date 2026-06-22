const fields = ["业务线", "产品类型", "硬件参数", "软件功能", "价格"];

const presets = [
  { name: "方糖 MINI 20 间", target: "A", ids: ["惊艳α40", "柏云阿尔法2.0", "云端无线点播服务·B套餐", "柏云收银机III"] },
  { name: "麦乐迪 80 间旗舰", target: "B", ids: ["惊艳X7", "B系列4.0", "云端无线点播服务·B套餐", "柏云收银机III"] },
  { name: "家用客厅 K 歌", target: "A", ids: ["惊艳Pro3", "悦享P70", "惊艳NAS"] },
  { name: "户外便携组合", target: "B", ids: ["随享19V", "悦享P60", "雷客P30 Lite"] }
];

const state = {
  products: [],
  line: "全部",
  series: "全部",
  query: "",
  selected: new Set(),
  solutionA: new Set(),
  solutionB: new Set(),
  lastRecommendation: [],
  adminAuthenticated: false,
  adminUsername: null,
};

const $ = (selector) => document.querySelector(selector);
const byId = (id) => state.products.find((p) => p.id === id);
const byName = (name) => state.products.find((p) => p["产品名称"] === name);
const value = (v) => (v === null || v === undefined || v === "" ? "未提供" : v);
const priceValue = (p) => p["价格"];
const price = (p) => (typeof priceValue(p) === "number" ? `¥${priceValue(p).toLocaleString("zh-CN")}` : "未提供");

function fallbackVisualFor(p) {
  const productType = p["产品类型"] || "";
  if (/服务器|云端|NAS|收银/.test(productType)) return "server-cloud.jpg";
  if (/悦享|便携|随享/.test(productType)) return "portable-speaker.jpg";
  if (/一体机|唱享/.test(productType)) return "home-karaoke.jpg";
  return "vod-terminal.jpg";
}

function imageClassFor(p) {
  const name = p["产品名称"] || "";
  if (/唱享21X|唱享19X|惊艳Pro3|随享19V|悦享P60|悦享P70/.test(name)) return "tall";
  if (/X9|X7|X5|α40|服务器|阿尔法|S21|MIX/.test(name)) return "wide";
  return "";
}

function productVisualMarkup(p) {
  if (p["产品图片"]) {
    return `<img class="product-cutout ${imageClassFor(p)}" src="${p["产品图片"]}" alt="${escapeHtml(p["产品名称"])}" loading="lazy" />`;
  }
  return `<img class="product-cutout fallback" src="./assets/${fallbackVisualFor(p)}" alt="" loading="lazy" />`;
}

function unique(key, items = visibleProducts()) {
  return [...new Set(items.map((p) => p[key]).filter(Boolean))];
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "请求失败");
  }
  return data;
}

async function loadProducts(includeAll = false) {
  const suffix = includeAll ? "?all=1" : "";
  const data = await fetchJson(`./api/products${suffix}`);
  state.products = data.products || [];
}

async function refreshProducts() {
  await loadProducts(state.adminAuthenticated);
  renderStats();
  renderFilters();
  renderProducts();
  renderPresets();
  renderSolutionPickers();
  renderAdminTable();
}

function renderStats() {
  $("#statProducts").textContent = state.products.filter((item) => item["状态"] === "上架").length;
  $("#statLines").textContent = [...new Set(state.products.filter((item) => item["状态"] === "上架").map((p) => p["业务线"]))].length;
  $("#statPriced").textContent = state.products.filter((p) => p["状态"] === "上架" && typeof p["价格"] === "number").length;
  const series = [...new Set(state.products.filter((item) => item["状态"] === "上架").map((p) => p["产品类型"]).filter(Boolean))];
  $("#seriesTicker").innerHTML = [...series, ...series].map((name) => `<span>${escapeHtml(name)}</span>`).join("");
}

function renderFilters() {
  const lines = ["全部", ...unique("业务线")];
  const series = ["全部", ...unique("产品类型")];
  $("#lineFilters").innerHTML = lines.map((line) => `<button class="filter-chip ${state.line === line ? "active" : ""}" data-line="${escapeHtml(line)}">${escapeHtml(line)}</button>`).join("");
  $("#seriesFilters").innerHTML = series.map((item) => `<button class="filter-chip ${state.series === item ? "active" : ""}" data-series="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join("");
}

function visibleProducts() {
  return state.products.filter((item) => item["状态"] === "上架");
}

function filteredProducts() {
  const q = state.query.trim().toLowerCase();
  return visibleProducts().filter((p) => {
    const matchLine = state.line === "全部" || p["业务线"] === state.line;
    const matchSeries = state.series === "全部" || p["产品类型"] === state.series;
    const text = Object.values(p).join(" ").toLowerCase();
    return matchLine && matchSeries && (!q || text.includes(q));
  });
}

function renderProducts() {
  const list = filteredProducts();
  $("#productGrid").innerHTML = list.map((p) => {
    const checked = state.selected.has(p.id) ? "checked" : "";
    const keySpecs = ["硬件参数", "软件功能"].map((key) => `
      <div class="spec-row"><span>${key}</span><span>${escapeHtml(value(p[key]))}</span></div>
    `).join("");
    return `
      <article class="product-card">
        <div class="product-visual" data-series="${escapeHtml(p["产品类型"] || "")}">${productVisualMarkup(p)}</div>
        <div class="product-body">
          <div class="tagline"><span class="tag">${escapeHtml(value(p["业务线"]))}</span><span class="tag">${escapeHtml(value(p["产品类型"]))}</span></div>
          <h3>${escapeHtml(value(p["产品名称"]))}</h3>
          <p class="scene">${escapeHtml(value(p["软件功能"]))}</p>
          <div class="spec-list">${keySpecs}</div>
          <div class="price-line">
            <span class="price ${typeof p["价格"] === "number" ? "" : "missing"}">${price(p)}</span>
            <label class="select-check">
              <input type="checkbox" data-select="${p.id}" ${checked} />
              选入对比
            </label>
          </div>
        </div>
      </article>
    `;
  }).join("") || `<div class="empty-state">没有匹配的产品。</div>`;
  renderSelectionState();
}

function renderSelectionState() {
  $("#selectedCount").textContent = `已选择 ${state.selected.size} 款`;
}

function buildCompareTable(items, firstColumn = "字段") {
  if (items.length < 2) {
    return `<div class="empty-state">请至少选择 2 款产品。</div>`;
  }
  const rows = fields.map((field) => {
    const values = items.map((p) => field === "价格" ? price(p) : value(p[field]));
    const isDiff = new Set(values).size > 1;
    return `
      <tr class="${isDiff ? "diff" : ""}">
        <td>${escapeHtml(field)}</td>
        ${values.map((v) => `<td>${escapeHtml(v)}</td>`).join("")}
      </tr>
    `;
  }).join("");
  return `
    <table class="comparison-table">
      <thead>
        <tr>
          <th>${escapeHtml(firstColumn)}</th>
          ${items.map((p) => `<th>${escapeHtml(p["产品名称"])}</th>`).join("")}
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function startCompare() {
  const selected = [...state.selected].slice(0, 4).map(byId).filter(Boolean);
  $("#comparisonShell").innerHTML = buildCompareTable(selected);
  showPanel("compare", true);
  $("#comparisonShell").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showPanel(panel, shouldScroll = false) {
  document.querySelectorAll("[data-panel]").forEach((section) => {
    section.classList.toggle("active", section.dataset.panel === panel);
  });
  document.querySelectorAll("[data-panel-target]").forEach((tab) => {
    const active = tab.dataset.panelTarget === panel;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  if (shouldScroll) {
    $("#features").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function panelFromHash() {
  if (location.hash === "#compare") return "compare";
  if (location.hash === "#solutions") return "solutions";
  if (location.hash === "#admin") return "admin";
  if (location.hash === "#advisor" || location.hash === "#features" || location.hash === "") return "advisor";
  return null;
}

function renderPresets() {
  $("#presetRow").innerHTML = presets.map((preset, index) => `
    <button class="preset-card" data-preset="${index}">
      <strong>${escapeHtml(preset.name)}</strong>
      <span>填入方案 ${escapeHtml(preset.target)}</span>
    </button>
  `).join("");
}

function renderSolutionPickers() {
  const items = visibleProducts();
  const itemHtml = (target, selectedSet) => items.map((p) => `
    <label class="picker-item">
      <input type="checkbox" data-solution="${target}" value="${p.id}" ${selectedSet.has(p.id) ? "checked" : ""} />
      <span>${escapeHtml(p["产品名称"])}<br><small>${escapeHtml(value(p["产品类型"]))} · ${escapeHtml(value(p["业务线"]))}</small></span>
      <small>${price(p)}</small>
    </label>
  `).join("");
  $("#solutionA").innerHTML = itemHtml("A", state.solutionA);
  $("#solutionB").innerHTML = itemHtml("B", state.solutionB);
}

function solutionSummary(set, name) {
  const items = [...set].map(byId).filter(Boolean);
  const total = items.reduce((sum, p) => sum + (typeof p["价格"] === "number" ? p["价格"] : 0), 0);
  const missing = items.filter((p) => typeof p["价格"] !== "number").length;
  const types = [...new Set(items.map((p) => p["产品类型"]))].join(" / ") || "未选择";
  const software = items.map((p) => value(p["软件功能"])).filter((v) => v !== "未提供").join(" / ") || "未提供";
  return { name, items, total, missing, types, software };
}

function compareSolutions() {
  const a = solutionSummary(state.solutionA, "方案 A");
  const b = solutionSummary(state.solutionB, "方案 B");
  if (!a.items.length || !b.items.length) {
    $("#solutionCompareShell").innerHTML = `<div class="empty-state">方案 A 和方案 B 都需要至少选择 1 款产品。</div>`;
    return;
  }
  const rows = [
    ["产品数量", `${a.items.length} 款`, `${b.items.length} 款`],
    ["产品构成", a.items.map((p) => p["产品名称"]).join(" / "), b.items.map((p) => p["产品名称"]).join(" / ")],
    ["类型覆盖", a.types, b.types],
    ["软件功能", a.software, b.software],
    ["已知价格合计", `¥${a.total.toLocaleString("zh-CN")}`, `¥${b.total.toLocaleString("zh-CN")}`],
    ["未提供价格项", `${a.missing} 项`, `${b.missing} 项`],
    ["业务线", [...new Set(a.items.map((p) => p["业务线"]))].join(" / "), [...new Set(b.items.map((p) => p["业务线"]))].join(" / ")]
  ];
  $("#solutionCompareShell").innerHTML = `
    <table class="comparison-table">
      <thead><tr><th>维度</th><th>${a.name}</th><th>${b.name}</th></tr></thead>
      <tbody>
        ${rows.map(([k, av, bv]) => `<tr class="${av !== bv ? "diff" : ""}"><td>${escapeHtml(k)}</td><td>${escapeHtml(av)}</td><td>${escapeHtml(bv)}</td></tr>`).join("")}
      </tbody>
    </table>
  `;
}

function scoreProduct(p, text) {
  let score = 0;
  const hay = `${p["产品名称"]} ${p["产品类型"]} ${p["业务线"]} ${p["软件功能"]} ${p["硬件参数"]}`.toLowerCase();
  const lower = text.toLowerCase();
  if (/量贩|ktv|包厢|连锁|商用/.test(text) && /vod|机顶盒|服务器|云端/.test(hay)) score += 4;
  if (/家用|客厅|家庭/.test(text) && /家用|一体机|唱享|悦享|nas/.test(hay)) score += 4;
  if (/户外|便携|移动/.test(text) && /户外|便携|随享|p30|悦享/.test(hay)) score += 5;
  if (/高端|旗舰|品质/.test(text) && /x9|x7|旗舰|pro3|21x/.test(hay)) score += 3;
  if (/性价比|便宜|预算|入门/.test(text) && /α40|air|mini|lite|入门|主流/.test(hay)) score += 3;
  if (/ai|智能|语音/.test(lower) && /ai|智能|语音|数字人/.test(hay)) score += 3;
  if (/海外/.test(text) && /海外/.test(hay)) score += 6;
  if (typeof p["价格"] === "number") score += 1;
  return score;
}

function recommend(text) {
  let ranked = visibleProducts()
    .map((p) => ({ p, score: scoreProduct(p, text) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.p);

  if (!ranked.length) ranked = visibleProducts().filter((p) => typeof p["价格"] === "number").slice(0, 5);
  const roomMatch = text.match(/(\d+)\s*(间|包房|包厢|点)/);
  const rooms = roomMatch ? Number(roomMatch[1]) : null;
  if (rooms && rooms > 15 && !ranked.some((p) => p["产品名称"].includes("B套餐"))) ranked.push(byName("云端无线点播服务·B套餐"));
  if (rooms && rooms <= 15 && !ranked.some((p) => p["产品名称"].includes("A套餐"))) ranked.push(byName("云端无线点播服务·A套餐"));
  return [...new Map(ranked.filter(Boolean).map((p) => [p.id, p])).values()].slice(0, 6);
}

function addMessage(role, html) {
  const node = document.createElement("div");
  node.className = `message ${role}`;
  node.innerHTML = html;
  $("#chatLog").appendChild(node);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
  return node;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatAiAnswer(text) {
  const lines = String(text).trim().split(/\r?\n/);
  const html = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const next = lines[i + 1]?.trim() || "";
    if (line.startsWith("|") && next.startsWith("|") && /^(\|\s*:?-+:?\s*)+\|?$/.test(next)) {
      const rows = [];
      rows.push(line);
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].trim());
        i += 1;
      }
      i -= 1;
      html.push(markdownTableToHtml(rows));
    } else if (/^#{1,4}\s+/.test(line)) {
      html.push(`<h3>${escapeHtml(line.replace(/^#{1,4}\s+/, ""))}</h3>`);
    } else if (line) {
      html.push(`<p>${escapeHtml(line).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}</p>`);
    }
  }
  return html.join("");
}

function markdownTableToHtml(rows) {
  const cells = (row) => row.split("|").slice(1, -1).map((cell) => escapeHtml(cell.trim()).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>"));
  const header = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  return `
    <div class="ai-table-wrap">
      <table class="ai-table">
        <thead><tr>${header.map((cell) => `<th>${cell}</th>`).join("")}</tr></thead>
        <tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  `;
}

function renderRuleRecommendation(text, intro = "基于当前参数表，建议优先看以下组合：", presetItems = null) {
  const items = presetItems || recommend(text);
  state.lastRecommendation = items;
  const missing = items.filter((p) => typeof p["价格"] !== "number").map((p) => p["产品名称"]);
  const total = items.reduce((sum, p) => sum + (typeof p["价格"] === "number" ? p["价格"] : 0), 0);
  const rows = items.map((p, index) => `
    <tr>
      <td>${index === 0 ? "优先方案" : "补充搭配"}</td>
      <td>${escapeHtml(p["产品名称"])}</td>
      <td>${escapeHtml(value(p["产品类型"]))}</td>
      <td>${price(p)}</td>
      <td>${escapeHtml(value(p["软件功能"]))}</td>
    </tr>
  `).join("");
  const note = missing.length ? `<p>注意：${escapeHtml(missing.join("、"))} 的价格未提供，报价合计未包含这些项目。</p>` : "";
  return `
    <strong>产品顾问</strong>
    <p>${escapeHtml(intro)}</p>
    <div class="ai-table-wrap">
      <table class="ai-table">
        <thead><tr><th>方案角色</th><th>产品名称</th><th>产品类型</th><th>已知单价</th><th>匹配理由</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p>已知价格合计：¥${total.toLocaleString("zh-CN")}。</p>
    ${note}
  `;
}

async function advisorReply(text) {
  const candidateProducts = recommend(text);
  state.lastRecommendation = candidateProducts;
  const loading = addMessage("assistant", renderRuleRecommendation(text, "已先生成本地推荐表，AI 正在优化完整方案...", candidateProducts));
  const submitButton = $("#chatForm button[type='submit']");
  submitButton.disabled = true;
  $("#exportQuote").disabled = state.lastRecommendation.length === 0;
  try {
    const data = await fetchJson("./api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, products: candidateProducts }),
    });
    loading.innerHTML = `
      <strong>AI 产品顾问</strong>
      <div>${formatAiAnswer(data.answer)}</div>
    `;
    $("#exportQuote").disabled = state.lastRecommendation.length === 0;
  } catch (error) {
    loading.innerHTML = renderRuleRecommendation(text, `AI 暂时不可用，已使用本地规则推荐。原因：${error.message}`);
    $("#exportQuote").disabled = state.lastRecommendation.length === 0;
  } finally {
    submitButton.disabled = false;
  }
}

function exportQuote() {
  const rows = [["序号", "产品类型", "产品名称", "单位", "数量", "单价（元）", "合计（元）"]];
  state.lastRecommendation.forEach((p, index) => {
    const unitPrice = typeof p["价格"] === "number" ? p["价格"] : "未提供";
    rows.push([index + 1, p["产品类型"], p["产品名称"], "项", 1, unitPrice, unitPrice]);
  });
  const table = rows.map((row, rowIndex) => `
    <tr>${row.map((cell) => rowIndex === 0 ? `<th>${cell}</th>` : `<td>${cell}</td>`).join("")}</tr>
  `).join("");
  const workbook = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body><table border="1">${table}</table></body>
    </html>
  `;
  const blob = new Blob(["\ufeff" + workbook], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "雷石雷客方案报价单.xls";
  link.click();
  URL.revokeObjectURL(url);
}

function renderAdminAuth() {
  $("#adminStatus").textContent = state.adminAuthenticated ? `已登录：${state.adminUsername}` : "未登录";
  $("#adminLogout").hidden = !state.adminAuthenticated;
  $("#adminLoginCard").hidden = state.adminAuthenticated;
  $("#adminPanel").hidden = !state.adminAuthenticated;
}

function renderAdminTable() {
  const rows = state.products.map((p) => `
    <tr>
      <td>${escapeHtml(value(p["产品名称"]))}</td>
      <td>${escapeHtml(value(p["产品类型"]))}</td>
      <td>${escapeHtml(value(p["业务线"]))}</td>
      <td>${price(p)}</td>
      <td><span class="status-pill ${p["状态"] === "上架" ? "online" : "offline"}">${escapeHtml(value(p["状态"]))}</span></td>
      <td>
        <button class="ghost-button tiny" data-toggle-product="${p.id}" ${state.adminAuthenticated ? "" : "disabled"}>
          ${p["状态"] === "上架" ? "下架" : "重新上架"}
        </button>
      </td>
    </tr>
  `).join("");
  $("#adminProductTable").innerHTML = rows || `<tr><td colspan="6" class="empty-state">暂无产品</td></tr>`;
}

async function checkAdminSession() {
  try {
    const data = await fetchJson("./api/admin/session");
    state.adminAuthenticated = Boolean(data.authenticated);
    state.adminUsername = data.username || null;
  } catch {
    state.adminAuthenticated = false;
    state.adminUsername = null;
  }
  renderAdminAuth();
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const username = $("#adminUsername").value.trim();
  const password = $("#adminPassword").value.trim();
  try {
    await fetchJson("./api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    $("#adminLoginForm").reset();
    await checkAdminSession();
    await refreshProducts();
    alert("管理员登录成功");
  } catch (error) {
    alert(error.message);
  }
}

async function handleAdminLogout() {
  await fetchJson("./api/admin/logout", { method: "POST" });
  state.adminAuthenticated = false;
  state.adminUsername = null;
  renderAdminAuth();
  await refreshProducts();
}

async function handleProductSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  try {
    await fetchJson("./api/admin/products", {
      method: "POST",
      body: formData,
    });
    form.reset();
    await refreshProducts();
    alert("产品已上传并上架");
  } catch (error) {
    alert(error.message);
  }
}

async function handleProductToggle(productId) {
  try {
    await fetchJson(`./api/admin/products/${productId}/toggle`, {
      method: "POST",
    });
    await refreshProducts();
  } catch (error) {
    alert(error.message);
  }
}

function bindEvents() {
  document.body.addEventListener("click", async (event) => {
    const trigger = event.target.closest("[data-open-panel], [data-panel-target]");
    if (trigger) {
      const panel = trigger.dataset.openPanel || trigger.dataset.panelTarget;
      if (panel) {
        event.preventDefault();
        showPanel(panel, true);
        $("#fullscreenMenu").classList.remove("open");
        return;
      }
    }

    const toggleButton = event.target.closest("[data-toggle-product]");
    if (toggleButton) {
      await handleProductToggle(toggleButton.dataset.toggleProduct);
      return;
    }

    const clearButton = event.target.closest("[data-clear-solution]");
    if (clearButton) {
      const set = clearButton.dataset.clearSolution === "A" ? state.solutionA : state.solutionB;
      set.clear();
      renderSolutionPickers();
    }
  });

  $("#lineFilters").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-line]");
    if (!chip) return;
    state.line = chip.dataset.line;
    renderFilters();
    renderProducts();
  });

  $("#seriesFilters").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-series]");
    if (!chip) return;
    state.series = chip.dataset.series;
    renderFilters();
    renderProducts();
  });

  $("#searchInput").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderProducts();
  });

  $("#productGrid").addEventListener("change", (event) => {
    const input = event.target.closest("[data-select]");
    if (!input) return;
    if (input.checked && state.selected.size >= 4) {
      input.checked = false;
      alert("最多选择 4 款产品进行同类对比。");
      return;
    }
    input.checked ? state.selected.add(input.dataset.select) : state.selected.delete(input.dataset.select);
    renderSelectionState();
  });

  $("#startCompare").addEventListener("click", startCompare);

  $("#presetRow").addEventListener("click", (event) => {
    const button = event.target.closest("[data-preset]");
    if (!button) return;
    const preset = presets[Number(button.dataset.preset)];
    const set = preset.target === "A" ? state.solutionA : state.solutionB;
    set.clear();
    preset.ids.map(byName).filter(Boolean).forEach((p) => set.add(p.id));
    renderSolutionPickers();
    compareSolutions();
  });

  document.body.addEventListener("change", (event) => {
    const input = event.target.closest("[data-solution]");
    if (!input) return;
    const set = input.dataset.solution === "A" ? state.solutionA : state.solutionB;
    input.checked ? set.add(input.value) : set.delete(input.value);
  });

  $("#compareSolutions").addEventListener("click", compareSolutions);

  $("#fillPrompt").addEventListener("click", () => {
    $("#advisorInput").value = `客户场景：${$("#scenarioSelect").value}；预算：${$("#budgetSelect").value}；房间数量：${$("#roomInput").value}；需求偏好：${$("#preferenceSelect").value}。请推荐产品方案。`;
  });

  $("#chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("#advisorInput").value.trim();
    if (!text) return;
    addMessage("user", `<strong>我</strong><p>${escapeHtml(text)}</p>`);
    $("#advisorInput").value = "";
    setTimeout(() => advisorReply(text), 280);
  });

  $("#clearAdvisor").addEventListener("click", () => {
    $("#chatLog").innerHTML = `<div class="message assistant"><strong>产品顾问</strong><p>描述客户场景、预算和房间数量，我会基于当前参数表给出推荐。未提供价格/参数的项目会明确标注。</p></div>`;
    state.lastRecommendation = [];
    $("#exportQuote").disabled = true;
  });

  $("#exportQuote").addEventListener("click", exportQuote);
  $("#menuTrigger").addEventListener("click", () => $("#fullscreenMenu").classList.add("open"));
  $("#closeMenu").addEventListener("click", () => $("#fullscreenMenu").classList.remove("open"));
  $("#fullscreenMenu").addEventListener("click", (event) => {
    if (event.target.matches("a")) $("#fullscreenMenu").classList.remove("open");
  });

  $("#adminLoginForm").addEventListener("submit", handleAdminLogin);
  $("#adminLogout").addEventListener("click", handleAdminLogout);
  $("#productForm").addEventListener("submit", handleProductSubmit);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") $("#fullscreenMenu").classList.remove("open");
  });

  window.addEventListener("hashchange", () => {
    const panel = panelFromHash();
    if (panel) showPanel(panel, false);
  });

  window.addEventListener("scroll", () => {
    const stage = document.querySelector(".device-stage");
    if (!stage) return;
    const y = window.scrollY * 0.18;
    stage.style.transform = `translateY(${y}px)`;
  }, { passive: true });
}

async function init() {
  await checkAdminSession();
  await refreshProducts();
  bindEvents();
  renderAdminAuth();
  showPanel(panelFromHash() || "advisor", false);
}

init().catch((error) => {
  console.error(error);
  alert(`页面初始化失败：${error.message}`);
});
