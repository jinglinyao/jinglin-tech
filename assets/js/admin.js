/* =========================================================
   景霖科技 · Token 指挥台（纯前端概念演示）
   All token allocations, model names, revenue figures, customer
   names and feedback inside this demo are fictional demo data.
   ========================================================= */
(function () {
  'use strict';

  var STORE_KEY = 'jinglin_admin_demo_v1';
  var SESSION_KEY = 'jinglin_admin_session_v1';
  var SESSION_TTL = 8 * 60 * 60 * 1000;
  var DEMO_USER = 'admin';
  var DEMO_PASSWORD = 'Jinglin@2026';
  var TOTAL = 1200000000;
  var EQUAL = 300000000;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtInt(n) { return Number(n).toLocaleString('en-US'); }
  function fmtYuan(n) { return '¥' + fmtInt(n); }
  function fmtYi(n) { return (n / 100000000).toFixed(2); }
  function fmtWan(n) { return (n / 10000).toFixed(2); }
  function signedYuan(n) { return n > 0 ? '+¥' + fmtInt(n) : n < 0 ? '−¥' + fmtInt(Math.abs(n)) : '¥0'; }
  function signedPct(p, digits) {
    var v = Math.abs(p * 100).toFixed(digits === undefined ? 2 : digits);
    return p > 0 ? '+' + v + '%' : p < 0 ? '−' + v + '%' : '0.00%';
  }
  function compactWan(n) {
    if (n >= 100000000) return (n / 100000000).toFixed(2).replace(/\.?0+$/, '') + ' 亿';
    if (n >= 10000) return (n / 10000).toFixed(2).replace(/\.?0+$/, '') + ' 万';
    return fmtInt(n);
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function fmtLogTime(iso, short) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    var date = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    var time = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    if (short) return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return date + ' ' + time;
  }

  // ------------------------------------------------------------------
  // Reference/model catalogue (concept demo definitions)
  // ------------------------------------------------------------------
  var MODELS = [
    { id: 'gpt', name: 'GPT6.3', code: 'gpt-6.3', symbol: 'G3', color: '#c5fb6d', cls: 'm-gpt', role: '通用旗舰', desc: '通用旗舰模型，擅长自然表达、复杂判断与结构化写作。', context: '2M', output: '128K' },
    { id: 'opus', name: 'Opus5.6', code: 'opus-5.6', symbol: 'OP', color: '#ffc077', cls: 'm-opus', role: '长程推理', desc: '深度推理与软件工程旗舰，面向长程任务、跨文件重构与多约束规划。', context: '1M', output: '256K' },
    { id: 'gemini', name: 'Gemini4neon', code: 'gemini-4-neon', symbol: 'GE', color: '#6be7ff', cls: 'm-gem', role: '原生多模态', desc: '为多模态与实时体验而生，原生理解文字、图像、音频与视频。', context: '4M', output: '64K' },
    { id: 'ds', name: 'DeepSeek 4.1', code: 'deepseek-4.1', symbol: 'DS', color: '#82a4ff', cls: 'm-ds', role: '工程效率', desc: '高并发工程与数据推理，擅长工具调用、批量执行与分析型输出。', context: '2M', output: '128K' }
  ];
  function modelById(id) { for (var i = 0; i < MODELS.length; i++) if (MODELS[i].id === id) return MODELS[i]; return null; }

  // ------------------------------------------------------------------
  // Revenue demo facts — integer yuan arithmetic only, chained QoQ
  // ------------------------------------------------------------------
  var REVENUE = (function () {
    var specs = [
      { q: 1, period: '1–3 月', delta: null, note: '全年基准季度', tag: '基准', tone: 'base' },
      { q: 2, period: '4–6 月', delta: -17000, note: '较第一季度减少 1.7 万元', tag: '下降', tone: 'down' },
      { q: 3, period: '7–9 月', delta: -18200, note: '较第二季度减少 1.82 万元', tag: '下降', tone: 'down' },
      { q: 4, period: '10–12 月', delta: 4600, note: '截至 2026-12-23，较第三季度增加 0.46 万元', tag: '至今日', tone: 'up' }
    ];
    var list = [];
    var prev = null;
    var total = 0;
    specs.forEach(function (s) {
      var value;
      if (s.q === 1) value = 130000;
      else value = prev.value + s.delta;
      var item = {
        q: s.q, label: '第' + ['一', '二', '三', '四'][s.q - 1] + '季度', short: 'Q' + s.q,
        period: s.period, value: value, delta: s.delta, pct: s.delta === null ? null : s.delta / prev.value,
        previous: prev ? prev.value : null, note: s.note, tag: s.tag, tone: s.tone
      };
      list.push(item);
      total += value;
      prev = item;
    });
    return { asOf: '2026-12-23', quarters: list, total: total, currency: 'CNY', unit: '元' };
  })();

  var LOG_TYPES = {
    tokens: { label: '配额划拨', cls: 'tokens' },
    reset: { label: '均分重置', cls: 'reset' },
    system: { label: '系统初始化', cls: 'system' },
    clear: { label: '数据维护', cls: 'clear' }
  };

  // ------------------------------------------------------------------
  // State & storage
  // ------------------------------------------------------------------
  var memoryOnly = false;
  var storageOK = true;
  var state = null;
  var loggedIn = false;
  var logsFilter = 'all';
  var logsQuery = '';

  function initialAllocations() { return { gpt: EQUAL, opus: EQUAL, gemini: EQUAL, ds: EQUAL }; }
  function createInitialState() {
    var t = Date.now();
    return {
      version: 1,
      allocations: initialAllocations(),
      logs: [
        { id: 'seed-revenue', at: new Date(t - 2600).toISOString(), type: 'system', actor: '系统', summary: '载入季度营收演示口径', detail: '录入 2026 年四个季度的营收演示数据；第四季度统计截至 2026-12-23。', amount: null },
        { id: 'seed-equal', at: new Date(t - 4300).toISOString(), type: 'system', actor: '系统', summary: '配置四模型均分规则', detail: 'GPT6.3、Opus5.6、Gemini4neon、DeepSeek 4.1 各获得 300,000,000 Token，占总池 25.00%。', amount: null },
        { id: 'seed-pool', at: new Date(t - 6100).toISOString(), type: 'system', actor: '系统', summary: '初始化管理员 Token 池', detail: '创建管理员演示总池 1,200,000,000 Token（12 亿），由四个模型共享。', amount: TOTAL }
      ]
    };
  }
  function validState(s) {
    if (!s || typeof s !== 'object' || !s.allocations || typeof s.allocations !== 'object') return false;
    var sum = 0;
    for (var i = 0; i < MODELS.length; i++) {
      var v = s.allocations[MODELS[i].id];
      if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || v < 0) return false;
      sum += v;
    }
    if (sum !== TOTAL) return false;
    if (!Array.isArray(s.logs) || s.logs.length > 400) return false;
    for (var j = 0; j < s.logs.length; j++) {
      var l = s.logs[j];
      if (!l || typeof l !== 'object' || !LOG_TYPES[l.type] || typeof l.summary !== 'string' || typeof l.at !== 'string') return false;
    }
    return true;
  }
  function normalizeState(s) {
    var alloc = {};
    MODELS.forEach(function (m) { alloc[m.id] = s.allocations[m.id]; });
    var logs = s.logs.slice(0, 250).map(function (l) {
      var copy = { id: String(l.id || ('log-' + Math.random())), at: l.at, type: l.type, actor: String(l.actor || '系统'), summary: String(l.summary || ''), detail: String(l.detail || ''), amount: typeof l.amount === 'number' && isFinite(l.amount) ? l.amount : null };
      if (l.action) copy.action = String(l.action);
      if (l.from) copy.from = String(l.from);
      if (l.to) copy.to = String(l.to);
      if (l.fromAfter !== undefined) copy.fromAfter = l.fromAfter;
      if (l.toAfter !== undefined) copy.toAfter = l.toAfter;
      return copy;
    });
    return { version: 1, allocations: alloc, logs: logs };
  }
  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      storageOK = true;
    } catch (e) {
      storageOK = false; memoryOnly = true;
    }
  }
  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { memoryOnly = true; storageOK = false; }
    if (!raw) { state = createInitialState(); persist(); return; }
    try {
      var parsed = JSON.parse(raw);
      if (validState(parsed)) { state = normalizeState(parsed); return; }
    } catch (e) { /* corrupted local demo data — rebuild below */ }
    state = createInitialState();
    persist();
  }
  function addLog(entry) {
    entry.id = 'log-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    entry.at = new Date().toISOString();
    entry.actor = '管理员';
    state.logs.unshift(entry);
    if (state.logs.length > 250) state.logs.length = 250;
  }
  function allocatedSum() { return MODELS.reduce(function (a, m) { return a + state.allocations[m.id]; }, 0); }
  function unallocated() { return TOTAL - allocatedSum(); }
  function isEqualSplit() { return MODELS.every(function (m) { return state.allocations[m.id] === EQUAL; }); }
  function allocPercent(id) { return state.allocations[id] / TOTAL * 100; }

  // ------------------------------------------------------------------
  // Session
  // ------------------------------------------------------------------
  function readSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || typeof s.at !== 'number' || Date.now() - s.at > SESSION_TTL) { sessionStorage.removeItem(SESSION_KEY); return false; }
      return s.user === DEMO_USER;
    } catch (e) { return false; }
  }
  function writeSession() { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user: DEMO_USER, at: Date.now() })); } catch (e) { /* session-only fallback is in-memory loggedIn */ } }
  function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }

  // ------------------------------------------------------------------
  // Icons & small UI helpers
  // ------------------------------------------------------------------
  var ICON = {
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.4"/></svg>',
    pile: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/><path d="M4 11.5v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M8.7 7.9l3.3 4.4 3.3-4.4M12 12.3v5.2M8.9 12.4h6.2M8.9 15h6.2"/></svg>',
    trend: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l5.3-5.3 3.8 3.4L21 6.5"/><path d="M15.5 6.5H21V12"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M8.2 15.2a6.6 6.6 0 112.2.2v2.1h3.2v-2.1a6.6 6.6 0 015-6.4"/></svg>'
  };

  function showToast(message, type) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = message;
    t.className = 'toast show' + (type === 'error' ? ' error' : '');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () { t.className = 'toast' + (type === 'error' ? ' error' : ''); }, 3200);
  }

  // Generic confirm modal
  var confirmAction = null;
  function askConfirm(opts) {
    var d = $('#confirmDialog');
    $('#confirmTitle').textContent = opts.title || '确认操作';
    $('#confirmDesc').textContent = opts.desc || '';
    $('#confirmSummary').innerHTML = opts.summaryHtml || '';
    var ok = $('#confirmOk');
    ok.textContent = opts.okText || '确认';
    ok.classList.toggle('is-danger', !!opts.danger);
    ok.disabled = false;
    $('#confirmIcon').textContent = opts.danger ? '!' : (opts.icon || '?');
    confirmAction = opts.onConfirm;
    if (d.open) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    ok.focus();
  }
  function closeConfirm() {
    var d = $('#confirmDialog');
    if (d.open) d.close(); else d.removeAttribute('open');
    confirmAction = null;
  }

  function openInfo(title, html) {
    var d = $('#infoDialog');
    $('#infoTitle').textContent = title;
    $('#infoBody').innerHTML = html;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  function closeInfo() { var d = $('#infoDialog'); if (d.open) d.close(); else d.removeAttribute('open'); }

  // ------------------------------------------------------------------
  // Donut
  // ------------------------------------------------------------------
  function donutHtml() {
    var r = 63, c = 2 * Math.PI * r;
    var circles = '<circle cx="90" cy="90" r="' + r + '" stroke="rgba(151,186,212,.075)" stroke-width="14.5"/>';
    var offset = 0;
    MODELS.forEach(function (m) {
      var v = state.allocations[m.id];
      var len = v / TOTAL * c;
      if (len > 0) {
        var gap = len > 7 ? 2.6 : 0;
        var dash = Math.max(0, len - gap);
        circles += '<circle cx="90" cy="90" r="' + r + '" stroke="' + m.color + '" stroke-width="14.5" stroke-dasharray="' + dash.toFixed(3) + ' ' + (c - dash).toFixed(3) + '" stroke-dashoffset="' + (-offset).toFixed(3) + '"/>';
        offset += len;
      }
    });
    return '<div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="Token 配额占比环形图：' + esc(MODELS.map(function (m) { return m.name + ' ' + allocPercent(m.id).toFixed(2) + '%'; }).join('，')) + '">' + circles + '</svg><div class="donut-center"><b>' + Math.round(allocatedSum() / TOTAL * 100) + '%</b><small>已分配</small></div></div>';
  }

  function storageWarningHtml() {
    return (memoryOnly || !storageOK) ? '<div class="storage-warning" role="status">' + ICON.info + '<span>当前浏览器禁用了本地存储，你的修改仅在本次页面打开期间有效。退出或刷新后可能恢复默认演示数据。</span></div>' : '';
  }

  // ------------------------------------------------------------------
  // Shared fragments
  // ------------------------------------------------------------------
  var ROUTES = {
    overview: { title: '总览', render: renderOverview, doc: '总览 · 管理后台 · 景霖科技' },
    tokens: { title: 'Token 管理', render: renderTokens, doc: 'Token 管理 · 管理后台 · 景霖科技' },
    revenue: { title: '营收分析', render: renderRevenue, doc: '营收分析 · 管理后台 · 景霖科技' },
    logs: { title: '操作日志', render: renderLogs, doc: '操作日志 · 管理后台 · 景霖科技' },
    settings: { title: '系统设置', render: renderSettings, doc: '系统设置 · 管理后台 · 景霖科技' }
  };
  var currentRoute = 'overview';

  function pageHead(eyebrow, title, sub, actionsHtml) {
    return '<header class="page-head fade-in"><div><div class="page-eyebrow"><i></i>' + eyebrow + '</div><h1>' + title + '</h1><p class="page-sub">' + sub + '</p></div>' + (actionsHtml ? '<div class="page-actions">' + actionsHtml + '</div>' : '') + '</header>';
  }
  function demoTip(text, linkHash, linkText) {
    return '<div class="demo-strip">' + ICON.info + '<span>' + text + '</span>' + (linkHash ? '<a href="' + linkHash + '">' + linkText + '</a>' : '') + '</div>';
  }
  function updateNavCounts() {
    var el = $('#navLogCount');
    if (el) el.textContent = String(state.logs.length);
  }
  function activityHtml(log) {
    var name = (log.from && modelById(log.from) ? modelById(log.from).name : '') + (log.to && modelById(log.to) ? ' → ' + modelById(log.to).name : '');
    return '<div class="act-item"><span class="act-dot ' + (LOG_TYPES[log.type] ? LOG_TYPES[log.type].cls : '') + '"></span><div class="act-text"><b>' + esc(log.summary) + '</b><small>' + esc(log.detail) + '</small></div><time class="act-time">' + fmtLogTime(log.at, true) + '</time></div>';
  }

  // ------------------------------------------------------------------
  // OVERVIEW
  // ------------------------------------------------------------------
  function renderOverview() {
    var q = REVENUE.quarters;
    var q1 = q[0], q2 = q[1], q3 = q[2], q4 = q[3];
    var equalNow = isEqualSplit();
    var h = '';
    h += '<div class="fade-in">';
    h += storageWarningHtml();
    h += pageHead('OVERVIEW / 工作台', '管理总览', '欢迎回来，管理员。这里汇总了演示工作区的 Token 配额结构与 2026 年度营收概况。', '<a class="adm-btn" href="#/revenue">' + ICON.trend + ' 营收分析</a><a class="adm-btn primary" href="#/tokens">调整 Token 配额 <span aria-hidden="true">→</span></a>');
    h += demoTip('<b>演示环境</b> · 本页全部 Token、营收与模型指标均为虚构演示数据，不是真实经营结果。', '#/settings', '查看口径说明 →');
    h += '<section class="stat-grid" aria-label="核心指标">';
    h += '<article class="stat-card c-lime"><div class="stat-top"><span class="stat-label">管理员总 Token 池</span><span class="stat-ic">' + ICON.pile + '</span></div><div class="stat-value">' + fmtYi(TOTAL) + '<em>亿</em></div><div class="stat-bottom"><span>' + fmtInt(TOTAL) + ' Token</span><span>·</span><span>已分配 100%</span></div></article>';
    h += '<article class="stat-card c-cyan"><div class="stat-top"><span class="stat-label">四模型均分基线</span><span class="stat-ic">' + ICON.target + '</span></div><div class="stat-value">' + fmtInt(EQUAL) + '</div><div class="stat-bottom">' + (equalNow ? '<span class="delta flat">当前均分</span><span>每模型 3.00 亿 Token</span>' : '<span class="delta flat">初始各 3.00 亿</span><span>当前配额已调整</span>') + '</div></article>';
    h += '<article class="stat-card c-violet"><div class="stat-top"><span class="stat-label">第一季度营收 · 演示</span><span class="stat-ic">' + ICON.coin + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q1.value) + '</div><div class="stat-bottom"><span class="delta flat">基准</span><span>' + fmtWan(q1.value) + ' 万元 · 全年起点</span></div></article>';
    h += '<article class="stat-card c-amber"><div class="stat-top"><span class="stat-label">第四季度至今营收 · 演示</span><span class="stat-ic">' + ICON.trend + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q4.value) + '</div><div class="stat-bottom"><span class="delta up">' + signedPct(q4.pct) + '</span><span>较 Q3 ' + signedYuan(q4.delta) + '</span></div></article>';
    h += '</section>';

    // Row 1: token allocation + revenue trend
    h += '<div class="dash-grid">';
    h += '<section class="panel"><div class="panel-head"><div><h2>Token 分配结构</h2><p class="panel-sub">管理员总池在四个模型之间的实时配额占比</p></div><a class="panel-link" href="#/tokens">管理配额 →</a></div><div class="panel-body"><div class="donut-row">' + donutHtml() + '<div class="donut-legend">';
    MODELS.forEach(function (m) {
      h += '<div class="dl-item"><i style="background:' + m.color + '"></i><span>' + m.name + '</span><b>' + fmtInt(state.allocations[m.id]) + '</b><em>' + allocPercent(m.id).toFixed(2) + '%</em></div>';
    });
    h += '</div></div></div></section>';

    h += '<section class="panel"><div class="panel-head"><div><h2>营收趋势</h2><p class="panel-sub">2026 年度 · 四个季度演示口径（人民币）</p></div><a class="panel-link" href="#/revenue">查看明细 →</a></div><div class="panel-body"><div class="mini-chart" role="img" aria-label="2026 年四个季度演示营收：Q1 130,000 元，Q2 113,000 元，Q3 94,800 元，Q4 截至 12 月 23 日 99,400 元">';
    var maxScale = 150000;
    var miniBg = ['linear-gradient(180deg,#d8ff94,#a0eb74)', 'linear-gradient(180deg,#72e6fb,#489fea)', 'linear-gradient(180deg,#ffd18d,#edaa7e)', 'linear-gradient(180deg,#b6a1f5,#8d78e3)'];
    q.forEach(function (item, i) {
      h += '<div class="mini-col ' + (i === 3 ? 'is-q4' : '') + '"><span class="mv">' + fmtWan(item.value) + '万</span><span class="mb" style="--h:' + (item.value / maxScale * 100).toFixed(2) + '%;--bgc:' + miniBg[i] + '"></span><span class="mq">' + item.short + '</span></div>';
    });
    h += '</div><div class="mini-foot"><span>Q4 至今较 Q3 <b class="up">' + signedYuan(q4.delta) + '</b></span><span>累计 <b>' + fmtYuan(REVENUE.total) + '</b></span></div></div></section>';
    h += '</div>';

    // Row 2: models + latest activity/quick actions
    h += '<div class="dash-grid second">';
    h += '<section class="panel"><div class="panel-head"><div><h2>模型配额一览</h2><p class="panel-sub">总池始终等于四个模型配额之和 · 单位 Token</p></div><a class="panel-link" href="#/tokens">划拨配额 →</a></div><div class="model-rows" style="margin-top:10px">';
    MODELS.forEach(function (m) {
      h += '<div class="model-row"><span class="model-symbol ' + m.cls + '">' + m.symbol + '</span><div class="model-name"><b>' + m.name + '</b><small>' + m.code + '</small></div><div class="model-tokens"><b>' + fmtInt(state.allocations[m.id]) + '</b><small>' + fmtYi(state.allocations[m.id]) + ' 亿 Token · ' + allocPercent(m.id).toFixed(2) + '%</small></div><span class="model-mini">' + allocPercent(m.id).toFixed(2) + '%</span></div>';
    });
    h += '</div></section>';
    h += '<div class="dash-side">';
    h += '<section class="panel"><div class="panel-head"><div><h2>最近操作</h2><p class="panel-sub">配额与数据变更的最新记录</p></div><a class="panel-link" href="#/logs">全部日志 →</a></div><div class="activity-list" style="margin-top:8px">';
    if (state.logs.length === 0) h += '<div class="empty-mini">暂时没有操作记录</div>';
    else state.logs.slice(0, 3).forEach(function (log) { h += activityHtml(log); });
    h += '</div></section>';
    h += '<section class="panel"><div class="panel-head"><div><h2>快捷操作</h2><p class="panel-sub">常用管理与数据动作</p></div></div><div class="panel-body"><div class="quick-actions"><a class="quick-btn" href="#/tokens"><span>⇄</span><div>调配 Token 配额<small>四个模型间划拨</small></div></a><a class="quick-btn" href="#/revenue"><span>↗</span><div>查看营收分析<small>季度走势与口径</small></div></a><a class="quick-btn" href="#/logs"><span>≡</span><div>检查操作日志<small>每次调整可追溯</small></div></a><button class="quick-btn" type="button" data-export="json"><span>↓</span><div>导出演示数据<small>JSON 本地备份</small></div></button></div></div></section>';
    h += '</div></div>';
    h += '</div>';
    return h;
  }

  // ------------------------------------------------------------------
  // TOKENS
  // ------------------------------------------------------------------
  function transferAfterPreview() {
    var fromSel = $('#fromSelect'), toSel = $('#toSelect'), amountInput = $('#amountInput'), preview = $('#transferPreview');
    if (!fromSel || !toSel || !amountInput || !preview) return;
    var from = modelById(fromSel.value), to = modelById(toSel.value);
    var raw = amountInput.value.trim();
    preview.innerHTML = '';
    if (!from || !to) return;
    if (from.id === to.id) {
      preview.innerHTML = '<div class="tp-label">划拨后预览 / AFTER TRANSFER</div><div class="tp-empty">调出与调入模型不能相同，请选择两个不同的模型。</div>';
      return;
    }
    if (raw === '') {
      preview.innerHTML = '<div class="tp-label">划拨后预览 / AFTER TRANSFER</div><div class="tp-empty">输入划拨数量，这里会预览两个模型调整后的配额。</div>';
      return;
    }
    var val = parseTokenAmount(raw);
    if (val === null || val <= 0) {
      preview.innerHTML = '<div class="tp-label">划拨后预览 / AFTER TRANSFER</div><div class="tp-empty">请输入大于 0 的整数 Token 数量。</div>';
      return;
    }
    var balance = state.allocations[from.id];
    if (val > balance) {
      preview.innerHTML = '<div class="tp-label">划拨后预览 / AFTER TRANSFER</div><div class="tp-empty">划拨数量超过了 ' + esc(from.name) + ' 的可用配额（' + fmtInt(balance) + ' Token）。</div>';
      return;
    }
    var fromAfter = balance - val, toAfter = state.allocations[to.id] + val;
    preview.innerHTML = '<div class="tp-label">划拨后预览 / AFTER TRANSFER</div><div class="tp-row"><span>' + from.name + '</span><span class="tp-after decrease">' + fmtInt(balance) + '<span class="arrow">→</span><b>' + fmtInt(fromAfter) + '</b></span></div><div class="tp-row"><span>' + to.name + '</span><span class="tp-after">' + fmtInt(state.allocations[to.id]) + '<span class="arrow">→</span><b>' + fmtInt(toAfter) + '</b></span></div>';
  }
  function parseTokenAmount(raw) {
    var cleaned = String(raw).replace(/[,，\s_]/g, '');
    if (!/^\d+$/.test(cleaned)) return null;
    if (cleaned.length > 12) return null;
    var v = parseInt(cleaned, 10);
    return Number.isSafeInteger(v) ? v : null;
  }
  function validateTransfer() {
    var fromSel = $('#fromSelect'), toSel = $('#toSelect'), amountInput = $('#amountInput');
    if (!fromSel || !toSel || !amountInput) return { ok: false, error: '表单不可用，请刷新后重试。', focus: null };
    var from = modelById(fromSel.value), to = modelById(toSel.value);
    if (!from || !to) return { ok: false, error: '请选择调出和调入模型。', focus: fromSel };
    if (from.id === to.id) return { ok: false, error: '调出模型与调入模型不能相同，请重新选择。', focus: toSel };
    var raw = amountInput.value.trim();
    if (raw === '') return { ok: false, error: '请输入要划拨的 Token 数量。', focus: amountInput };
    var val = parseTokenAmount(raw);
    if (val === null) return { ok: false, error: '数量格式不正确，请输入正整数（例如 1000000），不要包含小数点、万、亿等单位。', focus: amountInput };
    if (val <= 0) return { ok: false, error: '划拨数量必须大于 0。', focus: amountInput };
    var balance = state.allocations[from.id];
    if (val > balance) return { ok: false, error: from.name + ' 当前仅有 ' + fmtInt(balance) + ' Token，无法划拨 ' + fmtInt(val) + ' Token。', focus: amountInput };
    return { ok: true, from: from, to: to, value: val };
  }
  function showTransferError(msg, focus) {
    var err = $('#transferError');
    if (err) { err.textContent = msg || ''; err.hidden = !msg; }
    if (focus) focus.focus();
  }

  function allocateHtmlFromOptions(selected) {
    return MODELS.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === selected ? ' selected' : '') + '>' + m.name + ' · ' + fmtInt(state.allocations[m.id]) + '</option>';
    }).join('');
  }

  function tokensLogTable(logs) {
    if (!logs.length) return '<div class="logs-empty"><b>还没有配额调整</b>前往上方表单划拨第一笔 Token，记录会自动出现在这里。</div>';
    var h = '<div class="table-wrap"><table class="a-table"><thead><tr><th>调整时间</th><th>类型</th><th>操作摘要</th><th class="num">Token 数量</th><th>方向 / 结果</th></tr></thead><tbody>';
    logs.forEach(function (l) {
      var t = LOG_TYPES[l.type];
      var move = l.type === 'tokens' && l.from && l.to ? (modelById(l.from) ? modelById(l.from).name : l.from) + ' → ' + (modelById(l.to) ? modelById(l.to).name : l.to) : (l.type === 'reset' ? '四模型恢复均分' : '总池 / 规则初始化');
      h += '<tr><td class="mono" style="color:#89a4b9;font-size:10.5px;white-space:nowrap">' + fmtLogTime(l.at) + '</td><td><span class="log-type ' + t.cls + '"><i></i>' + t.label + '</span></td><td><div class="log-message">' + esc(l.summary) + '</div><div class="log-detail">' + esc(l.detail) + '</div></td><td class="num"><span class="log-delta">' + (typeof l.amount === 'number' ? (l.direction === 'init' ? '+' : '') + fmtInt(l.direction === 'init' ? l.amount : l.type === 'tokens' ? l.amount : l.amount) : '—') + '</span></td><td><span class="tag">' + esc(move) + '</span></td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function renderTokens() {
    var equalNow = isEqualSplit();
    var h = '<div class="fade-in">';
    h += storageWarningHtml();
    h += pageHead('TOKEN CONTROL / 配额管理', 'Token 管理', '统一查看并调配管理员的 12 亿演示 Token 池。所有划拨即时生效，并自动写入操作日志。', '<a class="adm-btn" href="#/logs">' + ICON.info + ' 操作日志</a>');
    h += demoTip('<b>固定总池</b> · 管理员虚拟 Token 池为 12 亿，初始平均分配给四个模型，每款 3 亿。调拨只在四者之间移动，总池保持恒定。', '#/settings', '模型与口径 →');

    // allocation cards
    h += '<section class="alloc-grid" aria-label="四个模型当前 Token 配额">';
    MODELS.forEach(function (m) {
      var v = state.allocations[m.id];
      var p = allocPercent(m.id);
      h += '<article class="alloc-card ' + m.cls + '" data-alloc="' + m.id + '"><div class="ac-head"><span class="ac-symbol">' + m.symbol + '</span><div class="ac-name"><b>' + m.name + '</b><small>' + m.code + '</small></div><span class="ac-status">演示配额</span></div><div class="ac-label">当前配额</div><div class="ac-value">' + fmtInt(v) + '</div><div class="ac-compact"><span>= ' + fmtYi(v) + ' 亿 Token</span><b>' + p.toFixed(2) + '%</b></div><div class="ac-bar" role="presentation"><i style="width:' + p.toFixed(3) + '%"></i></div><div class="ac-foot"><span>初始 ' + fmtInt(EQUAL) + '</span><button type="button" data-action="model-info" data-model="' + m.id + '">模型说明 →</button></div></article>';
    });
    h += '</section>';

    h += '<div class="tokens-workspace">';
    // transfer form
    h += '<section class="panel"><div class="panel-head"><div><h2>配额划拨</h2><p class="panel-sub">在四个模型之间移动 Token，让配额贴合真实使用策略</p></div><span class="tag">整数 Token · 总额恒定</span></div><div class="panel-body"><form id="transferForm" class="transfer-form" novalidate autocomplete="off">';
    h += '<div class="form-row"><div class="adm-field"><label for="fromSelect">调出模型（扣减）</label><div class="adm-control"><select id="fromSelect" class="adm-select" aria-describedby="transferError">' + allocateHtmlFromOptions('gpt') + '</select></div></div><button type="button" class="swap-btn" id="swapModels" aria-label="交换调出与调入模型" title="交换调出与调入模型"><span aria-hidden="true">⇄</span></button><div class="adm-field"><label for="toSelect">调入模型（增加）</label><div class="adm-control"><select id="toSelect" class="adm-select" aria-describedby="transferError">' + allocateHtmlFromOptions('opus') + '</select></div></div></div>';
    h += '<div class="adm-field" style="margin-top:15px"><label for="amountInput">划拨数量</label><div class="adm-control"><input id="amountInput" class="adm-input amount-wrap" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="输入正整数，例如 50000000" aria-describedby="transferError transferPreview"><span class="amount-suffix">TOKEN</span></div></div>';
    h += '<div class="quick-amounts" aria-label="快捷填入划拨数量"><span>快捷填入</span><button type="button" class="qa-chip" data-amount="100000">10 万</button><button type="button" class="qa-chip" data-amount="1000000">100 万</button><button type="button" class="qa-chip" data-amount="10000000">1,000 万</button><button type="button" class="qa-chip" data-amount="50000000">5,000 万</button><button type="button" class="qa-chip" data-amount="100000000">1 亿</button></div>';
    h += '<p class="field-error" id="transferError" role="alert" hidden></p>';
    h += '<div class="transfer-preview" id="transferPreview" aria-live="polite"></div>';
    h += '<div class="transfer-actions"><button type="submit" class="adm-btn primary" id="transferSubmit">确认划拨 <span aria-hidden="true">→</span></button><button type="button" class="adm-btn" id="resetAllocation"' + (equalNow ? ' disabled' : '') + ' title="' + (equalNow ? '当前已均分，无需重置' : '把四个模型重置为各 3 亿 Token') + '">恢复均分</button></div>';
    h += '<p class="form-footnote">提交后会弹出二次确认，确认前不会改变任何配额。划拨成功后，调出模型减少、调入模型等额增加，管理员总池仍为 ' + fmtInt(TOTAL) + ' Token。</p>';
    h += '</form></div></section>';

    // structure
    h += '<section class="panel structure-card"><div class="panel-head"><div><h2>分配结构</h2><p class="panel-sub">四模型实时占比 · 合计 ' + fmtYi(allocatedSum()) + ' 亿 Token</p></div></div><div class="structure-body">' + donutHtml() + '<div class="structure-legend">';
    MODELS.forEach(function (m) {
      h += '<div class="sl-item"><i style="background:' + m.color + '"></i><span>' + m.name + '</span><b>' + allocPercent(m.id).toFixed(2) + '%</b></div>';
    });
    h += '</div></div><div class="structure-note"><strong>均分基线</strong>：每个模型初始 ' + fmtInt(EQUAL) + ' Token（25.00%）。当前' + (equalNow ? '仍为均分状态。' : '已做差异化调整，可将配额恢复为均分。') + '<br>未分配余额：<strong>' + fmtInt(unallocated()) + ' Token</strong> · 配额合计：<strong>' + fmtInt(allocatedSum()) + ' Token</strong></div></section>';
    h += '</div>';

    // token logs
    var tokenLogs = state.logs.filter(function (l) { return l.type === 'tokens' || l.type === 'reset'; });
    h += '<section class="panel"><div class="panel-head"><div><h2>配额调整记录</h2><p class="panel-sub">仅显示配额划拨与均分重置记录，最多展示最近 6 条</p></div><a class="panel-link" href="#/logs">查看全部日志 →</a></div><div style="margin-top:10px">' + tokensLogTable(tokenLogs.slice(0, 6)) + '</div></section>';
    h += '</div>';
    return h;
  }

  function bindTokens() {
    var form = $('#transferForm');
    if (!form) return;
    var fromSel = $('#fromSelect'), toSel = $('#toSelect'), amountInput = $('#amountInput');
    updateTransferPreview();
    function updateTransferPreview() {
      var err = $('#transferError');
      if (err) err.hidden = true;
      transferAfterPreview();
    }
    // expose to closures below
    bindTokens.update = updateTransferPreview;
    fromSel.addEventListener('change', updateTransferPreview);
    toSel.addEventListener('change', updateTransferPreview);
    amountInput.addEventListener('input', updateTransferPreview);
    $('#swapModels').addEventListener('click', function () {
      var a = fromSel.value, b = toSel.value;
      fromSel.value = b; toSel.value = a;
      updateTransferPreview();
      fromSel.focus();
    });
    $$('.qa-chip', form).forEach(function (chip) {
      chip.addEventListener('click', function () {
        amountInput.value = chip.getAttribute('data-amount');
        amountInput.focus();
        updateTransferPreview();
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = validateTransfer();
      if (!v.ok) { showTransferError(v.error, v.focus); return; }
      showTransferError('');
      var fromBefore = state.allocations[v.from.id], toBefore = state.allocations[v.to.id];
      var fromAfter = fromBefore - v.value, toAfter = toBefore + v.value;
      askConfirm({
        title: '确认划拨 Token？',
        desc: '请核对以下配额变动。确认后立即生效，并写入操作日志。',
        okText: '确认划拨',
        icon: '⇄',
        summaryHtml: '<div class="cs-line"><span>划出模型</span><b>' + v.from.name + '</b></div><div class="cs-line"><span>划入模型</span><b>' + v.to.name + '</b></div><div class="cs-line"><span>划拨数量</span><b class="positive">' + fmtInt(v.value) + ' Token（' + compactWan(v.value) + '）</b></div><div class="cs-line"><span>' + v.from.name + ' 配额</span><b>' + fmtInt(fromBefore) + ' → ' + fmtInt(fromAfter) + '</b></div><div class="cs-line"><span>' + v.to.name + ' 配额</span><b>' + fmtInt(toBefore) + ' → ' + fmtInt(toAfter) + '</b></div><div class="cs-line"><span>管理员总池</span><b>' + fmtInt(TOTAL) + ' Token（不变）</b></div>',
        onConfirm: function () {
          // Re-validate against current state before committing
          if (state.allocations[v.from.id] < v.value || allocatedSum() !== TOTAL) { showToast('配额状态已变化，请重新输入。', 'error'); return; }
          state.allocations[v.from.id] = fromAfter;
          state.allocations[v.to.id] = toAfter;
          addLog({ type: 'tokens', action: 'transfer', summary: v.from.name + ' → ' + v.to.name, detail: '划拨 ' + fmtInt(v.value) + ' Token；' + v.from.name + ' 配额由 ' + fmtInt(fromBefore) + ' 降至 ' + fmtInt(fromAfter) + '，' + v.to.name + ' 由 ' + fmtInt(toBefore) + ' 升至 ' + fmtInt(toAfter) + '。', amount: v.value, from: v.from.id, to: v.to.id, fromAfter: fromAfter, toAfter: toAfter });
          persist();
          renderCurrent();
          showToast('已划拨 ' + fmtInt(v.value) + ' Token：' + v.from.name + ' → ' + v.to.name);
        }
      });
    });
    var resetBtn = $('#resetAllocation');
    if (resetBtn) resetBtn.addEventListener('click', openResetAllocationsConfirm);
  }
  function openResetAllocationsConfirm() {
    if (isEqualSplit()) return;
    var before = MODELS.map(function (m) { return m.name + ' ' + fmtInt(state.allocations[m.id]); }).join('、');
    askConfirm({
      title: '恢复均分配额？',
      desc: '四个模型将重新各获得 ' + fmtInt(EQUAL) + ' Token。本次重置会写入操作日志，但不会删除历史记录。',
      okText: '恢复均分', icon: '◎',
      summaryHtml: '<div class="cs-line"><span>调整前</span><b style="font-size:9.5px">' + before + '</b></div><div class="cs-line"><span>调整后</span><b class="positive">每模型 ' + fmtInt(EQUAL) + ' Token（25.00%）</b></div>',
      onConfirm: function () {
        state.allocations = initialAllocations();
        addLog({ type: 'reset', action: 'equalize', summary: '恢复四模型均分配额', detail: 'GPT6.3、Opus5.6、Gemini4neon、DeepSeek 4.1 均重置为 300,000,000 Token；调整前：' + before + '。', amount: null });
        persist(); renderCurrent(); showToast('已恢复均分：每个模型 300,000,000 Token');
      }
    });
  }
  function openModelInfo(id) {
    var m = modelById(id);
    if (!m) return;
    var current = state.allocations[id];
    var html = '<p class="info-copy">' + m.desc + '</p><div class="info-kv"><span>定位（演示设定）</span><b>' + m.role + '</b></div><div class="info-kv"><span>调用 ID</span><b>' + m.code + '</b></div><div class="info-kv"><span>上下文 / 最大输出</span><b>' + m.context + ' / ' + m.output + '</b></div><div class="info-kv"><span>当前配额</span><b>' + fmtInt(current) + ' Token</b></div><div class="info-kv"><span>配额占比</span><b>' + allocPercent(id).toFixed(2) + '%</b></div><div class="info-kv"><span>初始均分基线</span><b>' + fmtInt(EQUAL) + ' Token</b></div><p class="form-footnote" style="margin-top:13px">模型名称、参数与定位均为景霖科技概念演示设定，不代表任何模型厂商的官方发布。</p>';
    openInfo(m.name, html);
  }

  // ------------------------------------------------------------------
  // REVENUE
  // ------------------------------------------------------------------
  function renderRevenue() {
    var q = REVENUE.quarters, q1 = q[0], q2 = q[1], q3 = q[2], q4 = q[3];
    var yMax = 150000;
    var h = '<div class="fade-in">';
    h += storageWarningHtml();
    h += pageHead('FINANCE / 营收概览', '营收分析', '2026 年度四个季度的营收演示数据。金额以人民币元计，第四季度统计截至 2026-12-23。', '<button type="button" class="adm-btn" data-export="csv-revenue">' + ICON.trend + ' 导出营收 CSV</button>');
    h += demoTip('<b>演示口径</b> · Q1 营收 13 万元，Q2、Q3 分别较上季减少 1.7 万元、1.82 万元，Q4 截至 2026-12-23 较 Q3 增加 0.46 万元。以下数值按季度前后相承计算，全部为虚构演示数据。', '#/settings', '查看完整口径 →');

    // KPI cards
    h += '<section class="stat-grid" aria-label="营收关键指标">';
    h += '<article class="stat-card c-lime"><div class="stat-top"><span class="stat-label">第一季度营收</span><span class="stat-ic">' + ICON.coin + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q1.value) + '</div><div class="stat-bottom"><span class="kpi-pill base">基准季度</span><span>' + fmtWan(q1.value) + ' 万元</span></div></article>';
    h += '<article class="stat-card c-cyan"><div class="stat-top"><span class="stat-label">第二季度营收</span><span class="stat-ic">' + ICON.coin + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q2.value) + '</div><div class="stat-bottom"><span class="kpi-pill down">' + signedPct(q2.pct) + '</span><span>较 Q1 ' + signedYuan(q2.delta) + '</span></div></article>';
    h += '<article class="stat-card c-amber"><div class="stat-top"><span class="stat-label">第三季度营收</span><span class="stat-ic">' + ICON.coin + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q3.value) + '</div><div class="stat-bottom"><span class="kpi-pill down">' + signedPct(q3.pct) + '</span><span>较 Q2 ' + signedYuan(q3.delta) + '</span></div></article>';
    h += '<article class="stat-card c-violet"><div class="stat-top"><span class="stat-label">第四季度至今营收</span><span class="stat-ic">' + ICON.trend + '</span></div><div class="stat-value"><small>¥</small>' + fmtInt(q4.value) + '</div><div class="stat-bottom"><span class="kpi-pill up">' + signedPct(q4.pct) + '</span><span>较 Q3 ' + signedYuan(q4.delta) + '</span></div></article>';
    h += '</section>';

    h += '<div class="rev-layout">';
    // chart panel
    h += '<section class="panel rev-chart-card"><div class="panel-head"><div><h2>季度营收走势</h2><p class="panel-sub">2026 财年 · 单位：人民币元 · 柱状高度按 15 万元刻度绘制</p></div><div class="rev-chart-legend"><span><i style="background:#a5ec77"></i>Q1</span><span><i style="background:#56b6f2"></i>Q2</span><span><i style="background:#f5b283"></i>Q3</span><span><i style="background:#b19bf9"></i>Q4 至今</span></div></div><div class="panel-body"><div class="chart-area" role="img" aria-label="2026 年季度营收柱状图：第一季度 13 万元，第二季度 11.3 万元，第三季度 9.48 万元，第四季度截至 12 月 23 日 9.94 万元。">';
    h += '<div class="y-axis" aria-hidden="true"><span>15 万</span><span>10 万</span><span>5 万</span><span>0</span></div>';
    h += '<div class="plot"><div class="plot-inner"><div class="grid" aria-hidden="true"><i style="top:0"></i><i style="top:33.333%"></i><i style="top:66.666%"></i><i style="bottom:0"></i></div><div class="bars">';
    q.forEach(function (item, i) {
      var height = (item.value / yMax * 100).toFixed(3);
      var xlabel = '<b>' + item.short + '</b><small>' + (i === 3 ? '截至 12-23' : item.period) + '</small>';
      h += '<button type="button" class="rev-bar q' + (i + 1) + '" data-quarter="' + i + '" aria-pressed="false" aria-label="' + item.label + (i === 3 ? '截至 12 月 23 日' : '') + '营收 ' + fmtInt(item.value) + ' 元，' + (i === 0 ? '基准季度' : (item.pct < 0 ? '环比下降 ' : '环比增加 ') + Math.abs(item.pct * 100).toFixed(2) + '%，' + signedYuan(item.delta)) + '"><span class="rb-val">' + fmtYuan(item.value) + '</span><span class="rb-bar" style="--h:' + height + '%;animation-delay:' + (i * 85) + 'ms"></span><span class="rb-x">' + xlabel + '</span></button>';
    });
    h += '</div></div></div></div>';
    h += '<div class="rev-chart-note"><span class="insight-chip">' + ICON.bulb + ' 趋势观察：<b>Q1 最高，Q2–Q3 连续回落，Q4 至今回升 ' + fmtYuan(q4.delta) + '</b></span><span>演示数据 · 非审计口径</span></div>';
    h += '</div></section>';

    // flow panel
    h += '<section class="panel flow-panel"><div class="panel-head"><div><h2>季度变动明细</h2><p class="panel-sub">每一季营收从上一季如何变化</p></div><button type="button" class="panel-link" data-action="explain-calc" style="background:none;border:0;padding:0;cursor:pointer">计算口径？</button></div><div class="panel-body"><div class="flow">';
    q.forEach(function (item, i) {
      var deltaText = i === 0 ? '基准 ¥130,000' : (item.delta > 0 ? '增加 ' : '减少 ') + '¥' + fmtInt(Math.abs(item.delta)) + '（' + signedPct(item.pct) + '）';
      h += '<div class="flow-item fi-q' + (i + 1) + '"><span class="flow-dot"></span><div class="flow-top"><b>' + item.label + '<span class="flow-q">' + (i === 0 ? 'BASE' : '较 ' + q[i - 1].short) + '</span></b><span class="flow-delta ' + (i === 0 ? 'zero' : item.delta > 0 ? 'pos' : 'neg') + '">' + (i === 0 ? '基准' : (item.delta > 0 ? '+' : '−') + fmtInt(Math.abs(item.delta))) + '</span></div><div class="flow-bottom"><p>' + item.note + '</p><strong>' + fmtYuan(item.value) + '</strong></div></div>';
    });
    h += '</div><div class="flow-take">' + ICON.bulb + '<span>解读：<b>Q2、Q3 合计回落 ¥35,200，Q4 至今回升 ¥4,600。</b>由于 Q4 尚未结束，该数值为截至 12 月 23 日的阶段性口径，不宜与完整季度直接比较。</span></div></div></section>';
    h += '</div>';

    h += '<div class="rev-bottom">';
    // table
    h += '<section class="panel"><div class="panel-head"><div><h2>季度营收明细</h2><p class="panel-sub">金额单位：人民币元 · 环比以上一季度为基数</p></div></div><div class="table-wrap" style="margin-top:12px"><table class="a-table"><thead><tr><th>季度</th><th>时间范围</th><th class="num">营收金额</th><th class="num">环比变动</th><th class="num">环比幅度</th><th>口径状态</th></tr></thead><tbody>';
    q.forEach(function (item) {
      h += '<tr><td class="strong">' + item.short + ' <span style="font-weight:400;color:#8fa6ba">' + item.label + '</span></td><td>' + (item.q === 4 ? '10–12 月（截至 12-23）' : item.period) + '</td><td class="num strong">' + fmtYuan(item.value) + '</td><td class="num">' + (item.q === 1 ? '<span style="color:#748ca1">—</span>' : '<span class="' + (item.delta > 0 ? '' : 'negative') + '" style="' + (item.delta > 0 ? 'color:#bceb92' : 'color:#ffb09e') + '">' + signedYuan(item.delta) + '</span>') + '</td><td class="num" style="color:' + (item.q === 1 ? '#748ca1' : item.delta > 0 ? '#bceb92' : '#ffb09e') + '">' + (item.q === 1 ? '基准' : signedPct(item.pct)) + '</td><td><span class="tag ' + (item.q === 4 ? 'q-live' : item.delta > 0 ? 'q-hit' : item.q === 1 ? '' : 'q-down') + '">' + (item.q === 4 ? '累计至今 · 未结季' : item.q === 1 ? '基准季度' : '较上季下降') + '</span></td></tr>';
    });
    h += '</tbody></table></div><div class="table-foot">口径核对：Q1 ' + fmtYuan(q1.value) + '；Q2 = Q1 − ¥17,000 = ' + fmtYuan(q2.value) + '；Q3 = Q2 − ¥18,200 = ' + fmtYuan(q3.value) + '；Q4 = Q3 + ¥4,600 = ' + fmtYuan(q4.value) + '（截至 2026-12-23）。全部为演示数据。</div></section>';

    // summary panel
    h += '<section class="panel rev-summary"><div class="panel-head"><div><h2>年度小结</h2><p class="panel-sub">基于演示口径的派生数值</p></div></div><div class="panel-body"><div class="dash-rev"><strong>' + fmtYuan(REVENUE.total) + '</strong><span>四季度推算合计</span></div><div style="margin-bottom:4px"><span class="pill-q">Q1 最高 <b>' + fmtYuan(q1.value) + '</b></span><span class="pill-q">Q3 低点 <b>' + fmtYuan(q3.value) + '</b></span></div><ul class="rs-list"><li><span>01</span><div><b>全年推算营收 </b>' + fmtYuan(REVENUE.total) + '（约 ' + (REVENUE.total / 10000).toFixed(2) + ' 万元），由四个季度演示值直接相加。</div></li><li><span>02</span><div><b>峰值与低点：</b>Q1 最高，Q3 最低；Q4 至今较 Q3 回升 <em>' + fmtYuan(q4.delta) + '（' + signedPct(q4.pct) + '）</em>。</div></li><li><span>03</span><div><b>阶段提示：</b>Q4 仅统计到 2026-12-23，其余季度为完整季度演示值，请勿作为真实财务数据引用。</div></li></ul></div></section>';
    h += '</div></div>';
    return h;
  }
  function bindRevenue() {
    var bars = $$('.rev-bar');
    bars.forEach(function (b) {
      b.addEventListener('click', function () {
        var selected = b.classList.contains('is-selected');
        bars.forEach(function (x) { x.classList.remove('is-selected'); x.setAttribute('aria-pressed', 'false'); });
        if (!selected) { b.classList.add('is-selected'); b.setAttribute('aria-pressed', 'true'); }
      });
    });
    $$('[data-action="explain-calc"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = REVENUE.quarters;
        var html = '<p class="info-copy">演示营收使用「上一季度结果 + 本季度变动额」逐季计算。所有金额均为整数人民币元，先以元为单位精确计算，再在界面中按万元或百分比格式化。</p>';
        html += '<div class="info-kv"><span>Q1 · 基准</span><b>' + fmtYuan(q[0].value) + '</b></div>';
        html += '<div class="info-kv"><span>Q2 · Q1 − 1.7 万元</span><b>' + fmtYuan(q[1].value) + '（' + signedPct(q[1].pct) + '）</b></div>';
        html += '<div class="info-kv"><span>Q3 · Q2 − 1.82 万元</span><b>' + fmtYuan(q[2].value) + '（' + signedPct(q[2].pct) + '）</b></div>';
        html += '<div class="info-kv"><span>Q4 · Q3 + 0.46 万元</span><b>' + fmtYuan(q[3].value) + '（' + signedPct(q[3].pct) + '）</b></div>';
        html += '<div class="info-kv"><span>四季度估算合计</span><b>' + fmtYuan(REVENUE.total) + '</b></div><p class="form-footnote" style="margin-top:13px">环比幅度保留两位小数。以上均为虚构演示口径，不构成任何财务、投资或经营承诺。</p>';
        openInfo('营收演示口径', html);
      });
    });
  }

  // ------------------------------------------------------------------
  // LOGS
  // ------------------------------------------------------------------
  function filteredLogs() {
    var q = logsQuery.trim().toLowerCase();
    return state.logs.filter(function (l) {
      if (logsFilter !== 'all' && l.type !== logsFilter) return false;
      if (!q) return true;
      return (l.summary + ' ' + l.detail + ' ' + l.actor).toLowerCase().indexOf(q) !== -1;
    });
  }
  function fullLogTable(logs) {
    if (!logs.length) {
      return '<div class="logs-empty"><b>没有符合条件的日志</b>试试切换类型筛选或清空搜索关键词。</div>';
    }
    var h = '<div class="table-wrap"><table class="a-table"><thead><tr><th>记录时间（本地）</th><th>类型</th><th>操作摘要与明细</th><th class="num">Token 变动</th><th>操作人</th></tr></thead><tbody>';
    logs.forEach(function (l) {
      var t = LOG_TYPES[l.type] || { cls: 'system', label: l.type };
      var amountCell = '<span style="color:#61798e">—</span>';
      var flow = '';
      if (typeof l.amount === 'number') {
        if (l.type === 'tokens') {
          amountCell = '<span class="log-delta">' + fmtInt(l.amount) + ' Token</span>';
          flow = '<div class="log-detail" style="text-align:right">' + esc((modelById(l.from) ? modelById(l.from).name : l.from) + ' → ' + (modelById(l.to) ? modelById(l.to).name : l.to)) + '</div>';
        } else {
          amountCell = '<span class="log-delta positive">+' + fmtInt(l.amount) + ' Token</span>';
        }
      } else if (l.type === 'reset') {
        amountCell = '<span class="tag" style="color:#cfc2ff;border-color:rgba(185,168,255,.18)">四模型各 ' + fmtInt(EQUAL) + '</span>';
      } else if (l.type === 'clear') {
        amountCell = '<span class="tag">恢复初始</span>';
      }
      h += '<tr><td class="mono" style="color:#8aa5ba;font-size:10px;white-space:nowrap">' + fmtLogTime(l.at) + '</td><td><span class="log-type ' + t.cls + '"><i></i>' + t.label + '</span></td><td style="min-width:260px"><div class="log-message">' + esc(l.summary) + '</div><div class="log-detail">' + esc(l.detail) + '</div></td><td class="num">' + amountCell + flow + '</td><td><span class="tag">' + esc(l.actor || '系统') + '</span></td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function logsSummaryHtml() {
    var rows = filteredLogs();
    return '<div class="panel-body" style="padding:11px 18px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="logs-count" id="logsCount" aria-live="polite">显示 ' + rows.length + ' / 共 ' + state.logs.length + ' 条记录</span><span class="logs-count">时间均为浏览器本地时间</span></div><div id="logTableArea" style="margin-top:8px">' + fullLogTable(rows) + '</div>';
  }
  function renderLogs() {
    var counts = {};
    state.logs.forEach(function (l) { counts[l.type] = (counts[l.type] || 0) + 1; });
    var h = '<div class="fade-in">';
    h += storageWarningHtml();
    h += pageHead('AUDIT TRAIL / 操作留痕', '操作日志', '完整记录配额初始化、划拨、均分重置与数据维护动作。每次变更都有迹可循。', '<button type="button" class="adm-btn" data-export="csv">↓ 导出日志 CSV</button>');
    h += demoTip('<b>本地日志</b> · 日志保存在当前浏览器中，记录演示工作区内的操作；导出 CSV 时遵循当前筛选条件。', '#/settings', '数据说明 →');
    h += '<section class="panel"><div class="logs-toolbar"><div class="logs-filters" role="group" aria-label="按日志类型筛选"><button type="button" class="filter-chip' + (logsFilter === 'all' ? ' is-active' : '') + '" data-filter="all">全部 <span class="mono">' + state.logs.length + '</span></button>';
    Object.keys(LOG_TYPES).forEach(function (key) {
      var n = counts[key] || 0;
      if (!n && logsFilter !== key) return;
      h += '<button type="button" class="filter-chip' + (logsFilter === key ? ' is-active' : '') + '" data-filter="' + key + '">' + LOG_TYPES[key].label + ' <span class="mono">' + n + '</span></button>';
    });
    h += '</div><label class="logs-search"><span class="sr-only">搜索操作日志</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l4.7 4.7"/></svg><input type="search" id="logSearch" placeholder="搜索摘要、明细或操作人" value="' + esc(logsQuery) + '" autocomplete="off" maxlength="80"></label></div><div id="logResults">' + logsSummaryHtml() + '</div></section>';
    h += '</div>';
    return h;
  }
  function refreshLogsTable() {
    var area = $('#logResults');
    if (area) area.innerHTML = logsSummaryHtml();
  }
  function bindLogs() {
    $$('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        logsFilter = chip.getAttribute('data-filter') || 'all';
        $$('.filter-chip').forEach(function (c) { c.classList.toggle('is-active', c === chip); });
        refreshLogsTable();
      });
    });
    var input = $('#logSearch');
    if (input) input.addEventListener('input', function () { logsQuery = input.value; refreshLogsTable(); });
  }

  // ------------------------------------------------------------------
  // SETTINGS
  // ------------------------------------------------------------------
  function renderSettings() {
    var q = REVENUE.quarters;
    var h = '<div class="fade-in">';
    h += storageWarningHtml();
    h += pageHead('WORKSPACE / 配置与说明', '系统设置', '查看演示数据口径、导出本地备份，或将工作区恢复到初始演示状态。');
    h += demoTip('<b>请先阅读</b> · 这是一个用于展示界面与交互的概念后台，全部数值均为虚构，没有真实服务器、数据库或模型网关。', '#/overview', '返回总览 →');
    h += '<div class="settings-grid">';
    h += '<section class="panel"><div class="panel-head"><div><h2>演示数据口径</h2><p class="panel-sub">Token 与营收数字的定义和计算规则</p></div></div><div class="panel-body"><ul class="rule-list">';
    h += '<li><span>01</span><div><b>管理员 Token 总池：</b>固定为 <code>1,200,000,000</code> Token（12 亿）。初始平均分配给四个模型，每个 <code>300,000,000</code> Token，各占 25.00%。后续划拨只在四个模型之间移动，总池保持 12 亿。</div></li>';
    h += '<li><span>02</span><div><b>营收金额与口径：</b>人民币元。第一季度 <code>130,000</code> 元（13 万元）；第二季度较第一季度减少 1.7 万元（<code>-17,000</code> 元）；第三季度较第二季度减少 1.82 万元（<code>-18,200</code> 元）；第四季度截至 <code>2026-12-23</code> 较第三季度增加 0.46 万元（<code>+4,600</code> 元）。</div></li>';
    h += '<li><span>03</span><div><b>计算方向：</b>每季的变动均相对上一季度，逐季相承。环比幅度 = 本季变动额 ÷ 上一季营收。所有金额以整数元存储和计算，展示时四舍五入到元或两位小数百分比。</div></li>';
    h += '<li><span>04</span><div><b>模型设定：</b>GPT6.3、Opus5.6、Gemini4neon、DeepSeek 4.1 的名称、上下文、输出规格与定位均为概念演示设定，并非模型厂商的官方发布、报价或合作。</div></li>';
    h += '</ul></div></section>';
    h += '<section class="panel"><div class="panel-head"><div><h2>口径计算结果</h2><p class="panel-sub">系统根据上述规则推导出的演示数值</p></div></div><div class="panel-body"><table class="env-table"><tbody>';
    h += '<tr><td>管理员 Token 总池</td><td>' + fmtInt(TOTAL) + '（12.00 亿）</td></tr><tr><td>四模型初始配额</td><td>各 ' + fmtInt(EQUAL) + '（合计 12.00 亿）</td></tr>';
    q.forEach(function (item) { h += '<tr><td>' + item.label + '营收</td><td>' + fmtYuan(item.value) + ' · ' + fmtWan(item.value) + ' 万元' + (item.q === 4 ? '（至 12-23）' : '') + '</td></tr>'; });
    h += '<tr><td>四季度累计</td><td>' + fmtYuan(REVENUE.total) + ' · ' + (REVENUE.total / 10000).toFixed(2) + ' 万元</td></tr><tr><td>统计截止日</td><td>2026-12-23（仅 Q4 为阶段值）</td></tr>';
    h += '</tbody></table></div></section>';
    h += '</div>';

    h += '<div class="settings-grid">';
    h += '<section class="panel"><div class="panel-head"><div><h2>数据与备份</h2><p class="panel-sub">当前工作区数据只保存在这个浏览器中</p></div></div><div class="panel-body">';
    h += '<div class="settings-row"><div><b>导出演示数据（JSON）</b><p>下载当前 Token 配额、营收口径、派生数值与完整操作日志，用于本地留档。</p></div><button type="button" class="adm-btn" data-export="json">导出 JSON</button></div>';
    h += '<div class="settings-row"><div><b>导出操作日志（CSV）</b><p>以表格格式下载全部本地操作记录，便于在 Excel 中查看。包含 UTF-8 BOM 以兼容中文。</p></div><button type="button" class="adm-btn" data-export="csv-all">导出 CSV</button></div>';
    h += '<div class="settings-row"><div><b>重置全部演示数据</b><p>恢复四模型均分（各 3 亿）、初始示例日志与默认筛选条件。已保存在其他位置的导出文件不会受影响。</p></div><button type="button" class="adm-btn danger" id="resetDemoData">重置演示数据</button></div>';
    h += '</div></section>';

    h += '<section class="panel"><div class="panel-head"><div><h2>会话与本地存储</h2><p class="panel-sub">演示后台的运行边界</p></div></div><div class="panel-body"><table class="env-table"><tbody>';
    h += '<tr><td>登录账号</td><td>' + DEMO_USER + '</td></tr><tr><td>会话存储</td><td>sessionStorage · 标签页关闭后失效</td></tr><tr><td>会话有效期</td><td>最长 8 小时 · 支持手动退出</td></tr>';
    h += '<tr><td>业务数据存储</td><td>localStorage · 仅当前浏览器</td></tr><tr><td>当前存储状态</td><td style="color:' + (storageOK ? '#b8eb8f' : '#ffc29d') + '">' + (storageOK ? '正常 · 更改会本地持久化' : '不可用 · 仅本次页面内存有效') + '</td></tr>';
    h += '<tr><td>服务端同步</td><td>无 · 纯静态前端演示</td></tr><tr><td>操作记录数量</td><td>' + state.logs.length + ' 条</td></tr><tr><td>构建版本</td><td>v1.0-DEMO · 2026.12</td></tr>';
    h += '</tbody></table></div></section>';
    h += '</div>';

    h += '<section class="panel disclaimer-card"><div class="panel-head"><div><h2>演示与安全声明</h2><p class="panel-sub">让每一位访客都清楚：哪些是展示，哪些是真实</p></div><span class="tag" style="color:#e8cf9f;border-color:rgba(232,190,125,.2)">虚构概念演示</span></div><div class="panel-body"><ul class="rule-list">';
    h += '<li><span>01</span><div><b>所有经营数字均为虚构。</b>Token 配额、营收金额、增长率、模型名称与能力、客户案例及评审反馈都是为展示界面而设定的演示内容，不代表景霖科技的真实业绩，也不构成财务、投资、采购或合作依据。</div></li>';
    h += '<li><span>02</span><div><b>这是纯前端演示后台。</b>账号和密码以演示形式公开，登录状态与所有数据均在当前浏览器内处理，不会上传服务器；它不能替代生产环境的身份认证、权限控制、审计与备份。</div></li>';
    h += '<li><span>03</span><div><b>请勿输入真实机密。</b>不要在此演示中输入真实 API 密钥、密码、客户资料或其他敏感信息。清除浏览器站点数据后，本地配额调整和日志会被重置。</div></li>';
    h += '<li><span>04</span><div><b>关于 OpenAI、Anthropic、Google、DeepSeek：</b>相关名称与模型命名仅用于概念设定和描述性指代，不代表任何厂商的官方产品或背书。</div></li>';
    h += '</ul></div></section>';
    h += '</div>';
    return h;
  }
  function bindSettings() {
    var resetBtn = $('#resetDemoData');
    if (!resetBtn) return;
    resetBtn.addEventListener('click', function () {
      askConfirm({
        title: '重置全部演示数据？', desc: '这会清除当前浏览器中的所有配额调整与操作日志，并恢复初始均分和系统示例记录。此操作不可撤销，建议先导出备份。', okText: '确认重置', danger: true,
        summaryHtml: '<div class="cs-line"><span>Token 配额</span><b>四模型各 ' + fmtInt(EQUAL) + ' Token</b></div><div class="cs-line"><span>操作日志</span><b>恢复初始示例记录</b></div><div class="cs-line"><span>营收口径</span><b>固定演示值，不受影响</b></div>',
        onConfirm: function () {
          var oldCount = state.logs.length;
          state = createInitialState();
          state.logs.unshift({ id: 'clear-' + Date.now(), at: new Date().toISOString(), type: 'clear', actor: '管理员', summary: '重置全部演示数据', detail: 'Token 配额恢复为四个模型各 300,000,000 Token；操作日志与筛选条件重置为初始演示状态。重置前共 ' + oldCount + ' 条日志。', amount: null });
          logsFilter = 'all'; logsQuery = '';
          persist(); renderCurrent();
          showToast('已重置 Token 配额与操作日志，恢复初始演示状态');
        }
      });
    });
  }

  // ------------------------------------------------------------------
  // Export helpers
  // ------------------------------------------------------------------
  function downloadBlob(content, type, filename) {
    try {
      var blob = new Blob([content], { type: type });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename; styleHidden(a);
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      return true;
    } catch (e) { showToast('导出失败，请检查浏览器下载权限。', 'error'); return false; }
  }
  function styleHidden(a) { a.style.position = 'fixed'; a.style.left = '-9999px'; a.style.top = '0'; }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
  }
  function csvCell(v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'; }
  function exportJSON() {
    var payload = {
      product: '景霖科技 · Admin Console（纯前端概念演示）',
      exportedAt: new Date().toISOString(),
      disclaimer: '本文件全部 Token 配额、营收与模型数据均为虚构演示设定，不构成真实经营数据、财务数据或厂商官方信息。',
      tokenPool: { unit: 'Token', total: TOTAL, initialEqualAllocation: EQUAL, allocations: MODELS.map(function (m) { return { model: m.name, callId: m.code, quota: state.allocations[m.id], percent: Number(allocPercent(m.id).toFixed(4)) }; }) },
      revenue: { unit: 'CNY', asOf: REVENUE.asOf, q4Partial: true, quarters: REVENUE.quarters.map(function (x) { return { quarter: x.short, revenueYuan: x.value, changeFromPreviousYuan: x.delta, changePercent: x.pct === null ? null : Number((x.pct * 100).toFixed(4)), note: x.note }; }), sumOfFourQuartersYuan: REVENUE.total },
      operationLogs: state.logs
    };
    if (downloadBlob(JSON.stringify(payload, null, 2), 'application/json;charset=utf-8', 'jinglin-demo-data-' + stamp() + '.json')) showToast('已导出演示数据 JSON');
  }
  function exportCSV(mode) {
    var rows = mode === 'all' ? state.logs : mode === 'revenue' ? [] : filteredLogs();
    if (mode === 'revenue') {
      var linesR = ['季度,营收（元）,环比变动（元）,环比幅度,口径说明'];
      REVENUE.quarters.forEach(function (x) { linesR.push([csvCell(x.short), x.value, x.delta === null ? '' : x.delta, x.pct === null ? '' : (x.pct * 100).toFixed(2) + '%', csvCell(x.note)].join(',')); });
      linesR.push([csvCell('合计（四季度推算）'), REVENUE.total, '', '', csvCell('演示数据，Q4 统计截至 ' + REVENUE.asOf + '，非审计口径')].join(','));
      if (downloadBlob('\ufeff' + linesR.join('\r\n'), 'text/csv;charset=utf-8', 'jinglin-demo-revenue-' + stamp() + '.csv')) showToast('已导出季度营收演示表 CSV');
      return;
    }
    var lines = ['记录时间（本地）,类型,操作摘要,明细,Token变动,操作人,模型流向'];
    rows.forEach(function (l) {
      var t = LOG_TYPES[l.type] ? LOG_TYPES[l.type].label : l.type;
      var flow = l.type === 'tokens' && l.from && l.to ? (modelById(l.from) ? modelById(l.from).name : l.from) + ' → ' + (modelById(l.to) ? modelById(l.to).name : l.to) : '';
      lines.push([csvCell(fmtLogTime(l.at)), csvCell(t), csvCell(l.summary), csvCell(l.detail), typeof l.amount === 'number' ? l.amount : '', csvCell(l.actor || ''), csvCell(flow)].join(','));
    });
    if (downloadBlob('\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8', 'jinglin-demo-logs-' + stamp() + '.csv')) showToast(mode === 'all' ? '已导出全部操作日志 CSV' : '已导出当前筛选的 ' + rows.length + ' 条日志 CSV');
  }

  // Global export button delegation
  document.addEventListener('click', function (e) {
    var target = e.target.closest ? e.target.closest('[data-export]') : null;
    if (!target) return;
    if (!loggedIn) return;
    var type = target.getAttribute('data-export');
    if (type === 'json') exportJSON();
    else if (type === 'csv') exportCSV('filtered');
    else if (type === 'csv-all') exportCSV('all');
    else if (type === 'csv-revenue') exportCSV('revenue');
  });

  // ------------------------------------------------------------------
  // Main content rendering / routing
  // ------------------------------------------------------------------
  function renderCurrent() {
    if (!loggedIn) return;
    var route = ROUTES[currentRoute] || ROUTES.overview;
    if (!state) loadState();
    updateNavCounts();
    var main = $('#adminMain');
    try {
      main.innerHTML = route.render();
      main.classList.remove('fade-in');
      void main.offsetWidth;
      if (currentRoute === 'tokens') bindTokens();
      else if (currentRoute === 'revenue') bindRevenue();
      else if (currentRoute === 'logs') bindLogs();
      else if (currentRoute === 'settings') bindSettings();
    } catch (err) {
      main.innerHTML = '<div class="panel"><div class="panel-body"><h2 class="panel-title">页面渲染遇到问题</h2><p class="panel-sub" style="margin-top:8px">请刷新页面重试。如果问题持续存在，可在系统设置中重置演示数据。</p></div></div>';
      if (window.console && console.error) console.error(err);
    }
  }
  function setActiveNav(route) {
    $$('.nav-item').forEach(function (a) {
      var active = a.getAttribute('data-route') === route;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var crumb = $('#crumb'); if (crumb) crumb.textContent = ROUTES[route].title;
    document.title = ROUTES[route].doc;
  }
  function routeFromHash() {
    var raw = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!raw) return 'overview';
    return ROUTES[raw] ? raw : null;
  }
  function onRouteChange() {
    if (!loggedIn) return;
    var r = routeFromHash();
    if (!r) { history.replaceState(null, '', location.pathname + location.search + '#/overview'); r = 'overview'; }
    currentRoute = r;
    setActiveNav(r);
    closeSidebar();
    renderCurrent();
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------
  // Sidebar / shell
  // ------------------------------------------------------------------
  function openSidebar() {
    $('#sidebar').classList.add('is-open'); $('#sidebarScrim').classList.add('is-open');
    $('#menuBtn').setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    var sb = $('#sidebar'); if (!sb) return;
    sb.classList.remove('is-open'); $('#sidebarScrim').classList.remove('is-open');
    var mb = $('#menuBtn'); if (mb) mb.setAttribute('aria-expanded', 'false');
  }

  // ------------------------------------------------------------------
  // Login view & app switching
  // ------------------------------------------------------------------
  function showLogin() {
    loggedIn = false;
    $('#appView').hidden = true;
    $('#loginView').hidden = false;
    document.title = '管理后台登录 · 景霖科技';
    var pass = $('#loginPass'); if (pass) pass.value = '';
    closeConfirm(); closeInfo();
    window.setTimeout(function () { var u = $('#loginUser'); if (u && !u.value) u.focus(); else if (pass) pass.focus(); }, 30);
  }
  function showApp() {
    loggedIn = true;
    $('#loginView').hidden = true;
    $('#appView').hidden = false;
    if (!state) loadState();
    var r = routeFromHash() || 'overview';
    if (!routeFromHash()) history.replaceState(null, '', location.pathname + location.search + '#/' + r);
    currentRoute = r;
    setActiveNav(r);
    renderCurrent();
    window.scrollTo(0, 0);
    window.setTimeout(function () { var main = $('#adminMain'); if (main) main.focus({ preventScroll: true }); }, 20);
  }
  function setLoginError(message) {
    var el = $('#loginError');
    if (!el) return;
    if (!message) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = message; el.hidden = false;
  }
  function handleLogin(e) {
    e.preventDefault();
    var form = $('#loginForm'), submit = $('#loginSubmit');
    if (submit.getAttribute('aria-busy') === 'true') return;
    var user = $('#loginUser').value.trim(), pass = $('#loginPass').value;
    if (!user || !pass) { setLoginError(!user ? '请输入管理员账号。' : '请输入登录密码。'); $('#loginUser').setAttribute('aria-invalid', !user ? 'true' : 'false'); $('#loginPass').setAttribute('aria-invalid', !user ? 'false' : 'true'); return; }
    $('#loginUser').removeAttribute('aria-invalid'); $('#loginPass').removeAttribute('aria-invalid');
    if (user !== DEMO_USER || pass !== DEMO_PASSWORD) {
      setLoginError('账号或密码不正确。请核对右侧演示凭据，或点击「填入演示凭据」。');
      $('#loginPass').setAttribute('aria-invalid', 'true');
      form.classList.remove('login-form-shake'); void form.offsetWidth; form.classList.add('login-form-shake');
      return;
    }
    setLoginError(''); submit.setAttribute('aria-busy', 'true'); submit.innerHTML = '正在进入工作区…';
    window.setTimeout(function () {
      submit.removeAttribute('aria-busy'); submit.innerHTML = '进入管理后台 <span aria-hidden="true">→</span>';
      writeSession();
      showApp();
      showToast('登录成功 · 当前为演示工作区');
    }, 340);
  }
  function logout() {
    clearSession();
    closeSidebar();
    history.replaceState(null, '', location.pathname + location.search);
    showLogin();
    showToast('已退出登录，演示数据仍保留在此浏览器');
  }

  // ------------------------------------------------------------------
  // Bootstrap / global event binding
  // ------------------------------------------------------------------
  function init() {
    loadState();
    updateNavCounts();
    // login interactions
    $('#pwToggle').addEventListener('click', function () {
      var input = $('#loginPass'), show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      this.textContent = show ? '隐藏' : '显示';
      this.setAttribute('aria-pressed', show ? 'true' : 'false');
      this.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      input.focus();
    });
    $('#fillDemo').addEventListener('click', function () {
      $('#loginUser').value = DEMO_USER; $('#loginPass').value = DEMO_PASSWORD; $('#loginPass').type = 'text';
      var pt = $('#pwToggle'); pt.textContent = '隐藏'; pt.setAttribute('aria-pressed', 'true'); pt.setAttribute('aria-label', '隐藏密码');
      setLoginError(''); $('#loginUser').removeAttribute('aria-invalid'); $('#loginPass').removeAttribute('aria-invalid');
      $('#loginSubmit').focus();
    });
    $('#loginForm').addEventListener('submit', handleLogin);
    ['loginUser', 'loginPass'].forEach(function (id) {
      $('#' + id).addEventListener('input', function () { setLoginError(''); this.removeAttribute('aria-invalid'); });
    });
    $('#logoutBtn').addEventListener('click', logout);
    $('#menuBtn').addEventListener('click', function () { var open = $('#sidebar').classList.contains('is-open'); if (open) closeSidebar(); else openSidebar(); });
    $('#sidebarClose').addEventListener('click', closeSidebar);
    $('#sidebarScrim').addEventListener('click', closeSidebar);
    $$('.nav-item').forEach(function (a) { a.addEventListener('click', function () { closeSidebar(); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) closeSidebar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSidebar(); });
    // admin main delegated model info buttons
    $('#adminMain').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-action="model-info"]') : null;
      if (b) openModelInfo(b.getAttribute('data-model'));
    });
    // dialogs
    $('#confirmCancel').addEventListener('click', closeConfirm);
    $('#confirmOk').addEventListener('click', function () {
      if (this.disabled) return;
      var fn = confirmAction;
      this.disabled = true;
      try { if (typeof fn === 'function') fn(); } catch (err) { showToast('操作未完成，请重试。', 'error'); if (window.console && console.error) console.error(err); }
      closeConfirm();
    });
    $('#confirmDialog').addEventListener('click', function (e) { if (e.target === this) closeConfirm(); });
    $('#confirmDialog').addEventListener('close', function () { confirmAction = null; });
    $('#infoClose').addEventListener('click', closeInfo);
    $('#infoDialog').addEventListener('click', function (e) { if (e.target === this) closeInfo(); });
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('storage', function (e) {
      if (e.key !== STORE_KEY || !loggedIn) return;
      if (e.newValue) { try { var p = JSON.parse(e.newValue); if (validState(p)) { state = normalizeState(p); renderCurrent(); showToast('配额数据已同步自另一个标签页'); } } catch (err) { /* ignore */ } }
    });
    // Initial view
    if (readSession()) { showApp(); } else { showLogin(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
