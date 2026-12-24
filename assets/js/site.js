/* 景霖科技 — homepage interaction layer */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Header state
  var header = $('#siteHeader');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Current year
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile navigation
  var toggle = $('.menu-toggle');
  var mobileMenu = $('#mobileMenu');
  function closeMenu() {
    if (!toggle || !mobileMenu) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '打开菜单');
    mobileMenu.hidden = true;
  }
  if (toggle && mobileMenu) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      toggle.setAttribute('aria-label', open ? '打开菜单' : '关闭菜单');
      mobileMenu.hidden = open;
    });
    $$('a', mobileMenu).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) closeMenu(); });
  }

  // Scroll reveal
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else { revealEls.forEach(function (el) { el.classList.add('is-in'); }); }

  // ------------------------------------------------------------
  // Router demonstration
  // ------------------------------------------------------------
  var DEMOS = [
    {
      tag: '叙事创作', latency: '38 ms',
      prompt: '把这份季度财报改写成 CEO 的 90 秒全员信，保留三个关键数字，让团队既看见压力，也看见方向。',
      scores: [98, 92, 87, 71], winner: 0,
      reason: '识别到战略叙事与情绪节奏需求，优先匹配长文表达、品牌语感与复杂判断力。',
      reply: '各位同事，这一季我们跑得不算轻松，但方向比任何时候都清楚……'
    },
    {
      tag: '深度工程', latency: '44 ms',
      prompt: '审查这个 10 万行服务的并发路径，定位所有竞态风险，并给出可按顺序落地的修复补丁。',
      scores: [90, 97, 72, 94], winner: 1,
      reason: '代码仓库级上下文与多约束规划占主导，路由至长程推理更强的 Opus5.6。',
      reply: '已完成依赖图扫描：优先修复 3 处锁顺序问题，再补两处超时回滚保护……'
    },
    {
      tag: '多模态创意', latency: '31 ms',
      prompt: '看懂这段门店视频，提炼三种招牌元素，并生成一支 15 秒的多语言品牌短片方案。',
      scores: [84, 80, 99, 68], winner: 2,
      reason: '输入横跨视频、文字与品牌调性，Gemini4neon 的原生多模态能力最具优势。',
      reply: '已抽取街景霓虹、手写招牌与暖色灯光三种视觉母题，建议第一幕从……'
    },
    {
      tag: '数据工程', latency: '29 ms',
      prompt: '把 180 万条日志整理成可核查的异常清单，并用三段式脚本自动生成治理方案。',
      scores: [88, 86, 79, 98], winner: 3,
      reason: '任务是超长结构化输入与高吞吐工具调用，DeepSeek 4.1 在效率维度领先。',
      reply: '已归并 7 类异常模式，先生成去重清单，再输出可重放的批量脚本……'
    }
  ];
  var MODEL_NAMES = ['GPT6.3', 'Opus5.6', 'Gemini4neon', 'DeepSeek 4.1'];
  var routeRows = $$('.route-row');
  var promptEl = $('#routerPrompt');
  var demoTagEl = $('#demoTag');
  var selectedModelEl = $('#selectedModel');
  var latencyEl = $('#decisionLatency');
  var reasonEl = $('#decisionReason');
  var replyEl = $('#routerReply');
  var progressEl = $('#demoProgress');
  var cycleBtn = $('#cycleDemo');
  var demoIndex = 0;
  var demoAutoTimer = null;
  var demoProgressFrame = null;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setProgress(duration) {
    if (!progressEl) return;
    progressEl.innerHTML = '<i></i>';
    var bar = progressEl.firstElementChild;
    if (reduceMotion) { bar.style.width = '100%'; return; }
    // Force style flush so the CSS transition starts reliably
    void bar.offsetWidth;
    bar.style.transition = 'width ' + duration + 'ms linear';
    bar.style.width = '100%';
  }

  function paintScores(demo, manualIndex) {
    routeRows.forEach(function (row, i) {
      var fill = $('.route-fill', row);
      var score = $('.route-score', row);
      routeRows[i].classList.remove('is-winner');
      var value = demo.scores[i];
      if (fill) fill.style.width = '0%';
      if (score) score.textContent = '0';
      window.setTimeout(function () {
        if (fill) fill.style.width = value + '%';
        if (score) score.textContent = String(value);
        if (i === manualIndex) row.classList.add('is-winner');
      }, 45 + i * 65);
    });
  }

  function renderDemo(index, manualIndex) {
    var demo = DEMOS[index];
    var chosen = (typeof manualIndex === 'number') ? manualIndex : demo.winner;
    demoIndex = index;
    if (promptEl) promptEl.textContent = demo.prompt;
    if (demoTagEl) demoTagEl.textContent = demo.tag;
    if (selectedModelEl) selectedModelEl.textContent = MODEL_NAMES[chosen];
    if (latencyEl) latencyEl.textContent = demo.latency;
    if (reasonEl) reasonEl.textContent = (typeof manualIndex === 'number' && manualIndex !== demo.winner)
      ? '管理员手动指定：跳过自动排序，本次请求直接由 ' + MODEL_NAMES[manualIndex] + ' 处理。'
      : demo.reason;
    if (replyEl) replyEl.textContent = (typeof manualIndex === 'number' && manualIndex !== demo.winner)
      ? '已接管当前任务，按指定模型的能力偏好生成输出。'
      : demo.reply;
    paintScores(demo, chosen);
    setProgress(reduceMotion ? 0 : 7800);
  }

  function scheduleNext() {
    window.clearTimeout(demoAutoTimer);
    if (reduceMotion) return;
    demoAutoTimer = window.setTimeout(function () {
      renderDemo((demoIndex + 1) % DEMOS.length);
      scheduleNext();
    }, 7800);
  }

  routeRows.forEach(function (row) {
    row.addEventListener('click', function () {
      var i = parseInt(row.getAttribute('data-index'), 10);
      renderDemo(demoIndex, i);
      scheduleNext();
    });
  });
  if (cycleBtn) {
    cycleBtn.addEventListener('click', function () {
      renderDemo((demoIndex + 1) % DEMOS.length);
      scheduleNext();
    });
  }
  var routerCard = $('.router-card');
  if (routerCard) {
    routerCard.addEventListener('pointerenter', function () { window.clearTimeout(demoAutoTimer); });
    routerCard.addEventListener('pointerleave', function () { scheduleNext(); });
    routerCard.addEventListener('focusin', function () { window.clearTimeout(demoAutoTimer); });
    routerCard.addEventListener('focusout', function () { scheduleNext(); });
  }
  if (routeRows.length && promptEl) {
    renderDemo(0);
    scheduleNext();
  }

  // ------------------------------------------------------------
  // API code tabs and copy
  // ------------------------------------------------------------
  var tabs = $$('[role="tab"]');
  var panes = $$('.code-pane');
  function activateTab(tab) {
    tabs.forEach(function (t) {
      var selected = t === tab;
      t.setAttribute('aria-selected', selected ? 'true' : 'false');
      t.setAttribute('tabindex', selected ? '0' : '-1');
      var pane = document.getElementById(t.getAttribute('aria-controls'));
      if (pane) { pane.hidden = !selected; pane.classList.toggle('is-active', selected); }
    });
  }
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () { activateTab(tab); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = idx + (e.key === 'ArrowRight' ? 1 : -1);
      if (next < 0) next = tabs.length - 1;
      if (next >= tabs.length) next = 0;
      activateTab(tabs[next]);
      tabs[next].focus();
    });
  });

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  var copyBtn = $('#copyCode');
  var copyHint = $('#copyHint');
  var hintTimer = null;
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var current = $('.code-pane:not([hidden])') || panes[0];
      var text = current ? current.textContent : '';
      function showResult(ok) {
        if (!copyHint) return;
        copyHint.textContent = ok ? '已复制 ✓' : '复制失败，请手动选择';
        copyHint.classList.add('show');
        window.clearTimeout(hintTimer);
        hintTimer = window.setTimeout(function () { copyHint.classList.remove('show'); }, 2200);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { showResult(true); }, function () { showResult(fallbackCopy(text)); });
      } else { showResult(fallbackCopy(text)); }
    });
  }
})();
