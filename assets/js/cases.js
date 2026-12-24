/* 景霖科技 — Selected work gallery & project viewers. All brand, project and result details below are fictional demo content. */
(function () {
  'use strict';
  var dialog = document.getElementById('caseDialog');
  if (!dialog || typeof HTMLDialogElement === 'undefined') return;
  var media = document.getElementById('caseModalMedia');
  var info = document.getElementById('caseModalInfo');
  var closeBtn = document.getElementById('caseClose');
  var modal = document.getElementById('caseModal');
  var activeVideo = null;
  var slideTimer = null;
  var slideIndex = 0;
  var lastFocused = null;

  var CASES = {
    drama: {
      label: '01 / 短剧', title: '零点之前', client: '未潮制作所', kind: '竖屏概念短剧 · 片花样片',
      lede: '当记忆可以备份，什么才算真正的告别？一部把「近未来」拍得不冰冷的 90 秒概念短剧：先让观众看见光，再让他们意识到，爱过的人和事不会重来。',
      brief: '为原创科幻悬疑企划《零点之前》输出一句话故事、分集钩子与概念预告剪辑脚本。要求以小见大：用一个普通人的选择，讲清记忆备份技术带来的伦理困境。',
      routeLabel: '路由策略',
      route: [
        ['GPT6.3', '构建双时间线，把技术设定藏进人物对白，打磨结尾的悬念钩子。'],
        ['Gemini4neon', '拆解霓虹场景的色彩情绪，统一概念海报、片花调性与社媒裁切。']
      ],
      deliverables: ['原创故事大纲', '90 秒片花脚本', '分镜情绪板', '双版概念海报', '三版社媒切片标题'],
      resultLabel: '交付后 · 内部评审反馈',
      quote: '「终于不是硬讲设定。观众先关心她，再好奇那个世界。」',
      quoteBy: '未潮制作所 · 项目评审摘要（虚构）',
      media: { type: 'video', src: 'assets/cases/short-drama.mp4', poster: 'assets/cases/short-drama-poster.jpg', demoGrade: true, caption: '概念片花 · 图库示意' },
      creditHtml: '片花素材：Mixkit 免费视频「A focused woman driving a motorcycle in the colorful lighting ambiance of the city night」。原素材为街头骑行画面，经压暗与降饱和处理作为概念片花示意；海报视角参考 Eduardo Salgado 的 Unsplash 摄影。'
    },
    brand: {
      label: '02 / 品牌宣传片', title: '一杯，唤醒一座城', client: '泊岸咖啡', kind: '45 秒品牌主片 · 样片预览',
      lede: '一家不卖焦虑的咖啡店，决定在品牌焕新时说点别的。围绕「早晨的第一口清醒」，为独立咖啡品牌泊岸完成从策略到传播物料的整套发布。',
      brief: '新品线「晨岸」即将上市，需要一支 45 秒主宣传片、三组社媒竖版切条与一份发布会脚本，让品牌从「好喝的店」升级为「城市的清晨仪式」。',
      routeLabel: '路由策略',
      route: [
        ['GPT6.3', '从 40 多个用户故事里提炼「清醒」的情感母题，写出一句能记住的片尾口号。'],
        ['Opus5.6', '将 45 秒切成九个节拍，逐镜安排声画节奏、镜头时长与屏幕文案。']
      ],
      deliverables: ['45 秒脚本', '9 镜分镜表', '3 条竖版切条', '片尾 KV 文案', '发布会开场稿'],
      resultLabel: '交付后 · 传播预演反馈（虚构）',
      quote: '「我们卖的是咖啡，但用户真正想买的，是一天重新开始的仪式感。」',
      quoteBy: '泊岸咖啡 · 品牌负责人（虚构）',
      media: { type: 'video', src: 'assets/cases/brand-film.mp4', poster: 'assets/cases/brand-film-poster.jpg', demoGrade: false, caption: '宣传片样片 · 图库示意' },
      creditHtml: '样片素材：Mixkit 免费视频「Brewing fresh coffee in a French press」。原画质为免费 720p，作为成片节奏与气质参考。'
    },
    deck: {
      label: '03 / 演示文稿', title: '让每一度光，都有去处。', client: '辰星储能', kind: '投资者日战略演示 · 3 页节选',
      lede: '储能是一个关于时间的生意。把硬核的行业判断、错配窗口与三年路线，放进一套克制、有呼吸感的 16:9 演示系统。',
      brief: '为辰星储能 2026 投资者日准备 28 页演示文稿：开场要有格局，行业部分用一张图讲清价值来源，战略路线要让听众感到笃定。同时建立可复用的版式、配色与图表规范。',
      routeLabel: '路由策略',
      route: [
        ['Opus5.6', '重组叙事逻辑：把「设备参数」改成「时间的自由」，为演示建立总监级内容框架。'],
        ['Gemini4neon', '为封面、内页、收束页分配情绪色板与影像方向，确保长文档节奏有起伏。']
      ],
      deliverables: ['28 页叙事结构', '三套母版版式', '4 组数据信息图', '图表配色规范', '演讲者备注要点'],
      resultLabel: '交付后 · 评委反馈（虚构）',
      quote: '「第 2 页用两种颜色的数字讲清时间错配，整场 28 页就有了主心骨。」',
      quoteBy: '辰星储能 · 投资者日评审（虚构）',
      media: { type: 'slides', slides: [
        { src: 'assets/cases/deck-slide-1.png', label: '封面 · 战略宣言' },
        { src: 'assets/cases/deck-slide-2.png', label: '市场洞察 · 时间错位' },
        { src: 'assets/cases/deck-slide-3.png', label: '战略路线 · 2026—2028' }
      ] },
      creditHtml: '背景摄影：Tim Mossholder on Unsplash（Unsplash License）。幻灯片版式、虚构品牌、文案与示例数据由本站制作；页内数字均为演示数据。',
      note: '第 2 页的 41%、68%、4.6h、1.8× 均为概念幻灯片的演示数据，不代表真实市场统计。'
    },
    exhibit: {
      label: '04 / 策展与展陈', title: '潮汐档案', client: '潮间带艺术中心', kind: '秋季特展 · 策展提案节选',
      lede: '一座会呼吸的光之展厅。展览以「记忆随潮汐退去又返回」为主题，邀请观众在一个由悬挂光柱构成的沉浸空间里，重新感知自己与时间的距离。',
      brief: '为一场面向公众的秋季特展准备策展提案与传播视觉：包括主题阐释、四段式动线、12 件展品及叙事关系、观众参与机制和适合社媒的开票倒计时文案。',
      routeLabel: '路由策略',
      route: [
        ['Gemini4neon', '从一张悬挂灯阵影像出发，生成粉紫与墨绿的色彩脚本及三种展览情绪板。'],
        ['GPT6.3', '将哲学母题转译为观众读得懂、愿意走进来的四段式展览故事。'],
        ['Opus5.6', '推演人流峰值与停留时长，补足票务与运营的可行性推演。']
      ],
      deliverables: ['策展主题与阐释', '四段式空间动线', '展品名录与关系图', '互动参与机制', '开票传播文案'],
      resultLabel: '交付后 · 策展评审反馈（虚构）',
      quote: '「最妙的不是粉紫色。是它把消失讲得很温柔，观众愿意在里面多待五分钟。」',
      quoteBy: '潮间带艺术中心 · 学术评审（虚构）',
      media: { type: 'image', src: 'assets/cases/exhibit.jpg', alt: '粉紫色灯光交织的悬挂式灯柱装置', creditTitle: 'Happy Lee on Unsplash' },
      creditHtml: '主视觉：Happy Lee on Unsplash，摄影内容为真实灯光装置场景。潮间带艺术中心、展览名称与提案均为虚构演示。'
    },
    object: {
      label: '05 / 3D 产品', title: 'AURA 01', client: '弧光实验室', kind: '桌灯新品发布 · 3D 产品物料节选',
      lede: '空气感，有了形状。围绕一款拉丝金属灯罩与玻璃底座的桌灯，生成从 3D 产品命名、材质叙事到发布页首屏的完整创意方案。',
      brief: '弧光实验室计划发布首款桌面灯，设计关键词是「轻、暖、有重量感的安静」。需要产品命名与主文案、材质配色方案、5 张产品场景图的方向说明，以及可上线的发布会与电商详情页文案。',
      routeLabel: '路由策略',
      route: [
        ['Gemini4neon', '读取金属拉丝、烟熏玻璃与暖琥珀光的材质关系，给出三组 3D 场景与渲染配色。'],
        ['GPT6.3', '提出 AURA 命名概念，把「光在空气里的质感」写成一句能被记住的产品主张。'],
        ['DeepSeek 4.1', '将规格与卖点整理成结构化的发布页内容与合规声明清单。']
      ],
      deliverables: ['产品命名与主张', '材质配色方案', '5 张场景图方向', '发布页首屏文案', '详情页内容结构'],
      resultLabel: '交付后 · 内部评审反馈（虚构）',
      quote: '「提案没有堆参数。它先让我们看到了光落在金属上的那一秒。」',
      quoteBy: '弧光实验室 · 新品评审（虚构）',
      media: { type: 'image', src: 'assets/cases/lamp.jpg', alt: '拉丝金属灯罩、玻璃底座与暖琥珀光的 AURA 01 桌灯主视觉', creditTitle: 'VIE ATELIER BY IK on Unsplash', portrait: true },
      creditHtml: '主视觉：VIE ATELIER BY IK on Unsplash（Unsplash License），原图为设计师创作的 3D 渲染作品。AURA 01 作为本站展示的虚构发布命名；弧光实验室及各项交付均为演示设定。'
    }
  };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function cleanup() {
    if (activeVideo) { activeVideo.pause(); activeVideo.removeAttribute('src'); activeVideo.load(); activeVideo = null; }
    window.clearInterval(slideTimer); slideTimer = null;
    window.clearInterval(filmTimer); filmTimer = null;
    media.innerHTML = '';
  }
  var filmTimer = null;

  function buildVideo(c, caseId) {
    var mediaDef = c.media;
    media.className = 'case-modal-media';
    var strip = el('div', 'film-strip');
    var video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'metadata';
    video.poster = mediaDef.poster;
    video.muted = true;
    if (mediaDef.demoGrade) video.className = 'demo';
    video.setAttribute('aria-label', c.title + ' 概念片花');
    strip.appendChild(video);
    var src = mediaDef.src;
    video.src = src;
    activeVideo = video;
    var shade=document.createElement('div'); shade.className='film-shade'; strip.appendChild(shade);
    strip.appendChild(el('div', 'film-badge', '● ' + mediaDef.caption + ' · 静音预览'));
    var caption = el('div', 'film-caption');
    caption.appendChild(el('div', 'film-kicker', 'DEMO / ' + (caseId === 'drama' ? 'CONCEPT TRAILER' : 'BRAND FILM')));
    caption.appendChild(el('h4', '', caseId === 'drama' ? '零点之前' : '一杯，唤醒一座城'));
    caption.appendChild(el('div', 'sub', c.client + ' · ' + c.kind));
    if (caseId === 'drama') caption.appendChild(el('p', 'film-line', '「如果明天醒来，你愿意删掉哪一段记忆？」'));
    strip.appendChild(caption);
    var controls = el('div', 'film-controls' + (caseId === 'drama' ? ' with-line' : ''));
    var row = el('div', 'film-controls-row');
    var play = el('button', 'film-play');
    play.type = 'button'; play.setAttribute('aria-label', '播放片花'); play.textContent = '▶';
    var seek = el('input', 'film-seek'); seek.type = 'range'; seek.min = '0'; seek.max = '100'; seek.step = '0.05'; seek.value = '0'; seek.setAttribute('aria-label', '片花播放进度');
    var time = el('span', 'film-time'); time.innerHTML = '0:00 <span class="sep">/</span> 0:00';
    var link = el('a', 'film-link', '图库原片 ↗'); link.href = caseId === 'drama' ? 'https://mixkit.co/free-stock-video/a-focused-woman-driving-a-motorcycle-in-the-colorful-lighting-99863/' : 'https://mixkit.co/free-stock-video/brewing-fresh-coffee-in-a-french-press-100261/'; link.target = '_blank'; link.rel = 'noopener';
    var muteBtn = el('button', 'case-sound-toggle'); muteBtn.type = 'button'; muteBtn.setAttribute('aria-label', '切换声音'); muteBtn.textContent = '♪';
    row.appendChild(play); row.appendChild(seek); row.appendChild(time); row.appendChild(muteBtn);
    controls.appendChild(row);
    var note = el('div', 'film-pause-note');
    note.appendChild(el('span', '', '静音循环样片 · 非完整成片'));
    note.appendChild(link);
    controls.appendChild(note);
    strip.appendChild(controls);
    media.appendChild(strip);
    strip.addEventListener('click', function (e) { if (e.target === video) toggle(); });

    function toggle() {
      if (video.paused) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () { play.textContent = '▶'; play.setAttribute('aria-label', '播放片花'); }); }
      else video.pause();
    }
    play.addEventListener('click', toggle);
    muteBtn.addEventListener('click', function () { video.muted = !video.muted; muteBtn.textContent = video.muted ? '♪' : '♫'; muteBtn.setAttribute('aria-label', video.muted ? '打开声音' : '静音'); });
    video.addEventListener('play', function () { play.textContent = '❚❚'; play.setAttribute('aria-label', '暂停片花'); });
    video.addEventListener('pause', function () { play.textContent = '▶'; play.setAttribute('aria-label', '播放片花'); });
    video.addEventListener('loadedmetadata', function () { seek.max = String(video.duration || 0); time.innerHTML = '0:00 <span class="sep">/</span> ' + fmt(video.duration); });
    video.addEventListener('timeupdate', function () { if (!seek.matches(':active')) seek.value = String(video.currentTime || 0); time.innerHTML = fmt(video.currentTime) + ' <span class="sep">/</span> ' + fmt(video.duration); });
    video.addEventListener('ended', function () { video.currentTime = 0; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); });
    video.addEventListener('error', function () { play.textContent = '▶'; play.setAttribute('aria-label', '片花暂不可用'); });
    seek.addEventListener('input', function () { if (video.duration) video.currentTime = Number(seek.value); });
    // Respect a user's reduced-motion preference: no autoplay; user presses Play.
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
  }

  function buildSlides(c) {
    media.className = 'case-modal-media';
    var holder = el('div', 'slide-film');
    var img = document.createElement('img');
    img.alt = '辰星储能 2026 投资者日演示文稿第 1 页';
    img.src = c.media.slides[0].src;
    img.title = '点击看大图';
    img.addEventListener('click', function () { window.open(img.src, '_blank', 'noopener'); });
    var controls = el('div', 'film-controls');
    var row = el('div', 'film-controls-row');
    var prev = el('button', 'film-play'); prev.type = 'button'; prev.setAttribute('aria-label', '上一页'); prev.textContent = '‹';
    var dots = el('div', 'dots');
    var next = el('button', 'film-play'); next.type = 'button'; next.setAttribute('aria-label', '下一页'); next.textContent = '›';
    var time = el('span', 'film-time');
    var slides = c.media.slides;
    slides.forEach(function (_, i) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', '查看第 ' + (i + 1) + ' 页'); b.addEventListener('click', function () { show(i, true); });
      dots.appendChild(b);
    });
    row.appendChild(prev); row.appendChild(dots); row.appendChild(next); row.appendChild(time);
    controls.appendChild(row); holder.appendChild(img); holder.appendChild(controls); media.appendChild(holder);
    var playing = false;
    function show(i, manual) {
      slideIndex = (i + slides.length) % slides.length;
      img.src = slides[slideIndex].src;
      img.alt = '辰星储能演示文稿 · ' + slides[slideIndex].label;
      Array.prototype.forEach.call(dots.children, function (b, n) { b.classList.toggle('is-on', n === slideIndex); });
      time.textContent = (slideIndex + 1) + ' / ' + slides.length;
      if (manual) restart();
    }
    function restart() {
      window.clearInterval(slideTimer);
      if (!playing) return;
      slideTimer = window.setInterval(function () { show(slideIndex + 1); }, 3600);
    }
    prev.addEventListener('click', function () { show(slideIndex - 1, true); });
    next.addEventListener('click', function () { show(slideIndex + 1, true); });
    // Slide-film uses one button as play/pause; prev button is reused as a labelled control respecting reduced-motion.
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    show(0);
    if (!reduce) { playing = true; restart(); }
    holder.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(slideIndex - 1, true); if (e.key === 'ArrowRight') show(slideIndex + 1, true); });
  }

  function buildImage(c) {
    media.className = 'case-modal-media' + (c.media.portrait ? ' portrait' : '');
    var img = document.createElement('img');
    img.src = c.media.src; img.alt = c.media.alt;
    img.title = '点击打开原始尺寸图像';
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', function () { window.open(c.media.src, '_blank', 'noopener'); });
    media.appendChild(img);
  }

  function buildInfo(c, caseId) {
    info.innerHTML = '';
    var kicker = el('div', 'm-kicker'); kicker.appendChild(el('i')); kicker.appendChild(document.createTextNode(c.label + ' · ' + c.client)); info.appendChild(kicker);
    info.appendChild(el('h3', '', c.title));
    info.appendChild(el('p', 'm-lede', c.lede));
    var chips = el('div', 'm-chips'); chips.appendChild(el('span', '', c.kind)); chips.appendChild(el('span', '', '虚构客户 · 概念交付')); info.appendChild(chips);
    var routeWrap = el('div', 'm-block');
    routeWrap.appendChild(el('span', 'm-label', c.routeLabel));
    var ol = el('ul', 'm-route');
    c.route.forEach(function (r, i) { var li = el('li'); li.appendChild(el('i', '', '0' + (i + 1))); li.appendChild(el('span', '', r[0] + ' — ' + r[1])); ol.appendChild(li); });
    routeWrap.appendChild(ol); info.appendChild(routeWrap);
    var brief = el('div', 'm-block'); brief.appendChild(el('span', 'm-label', 'BRIEF / 项目需求')); brief.appendChild(el('p', '', c.brief)); info.appendChild(brief);
    var quote = el('blockquote', 'm-quote', c.quote); quote.appendChild(el('footer', '', '— ' + c.quoteBy)); info.appendChild(quote);
    var deliver = el('div', 'm-block'); deliver.appendChild(el('span', 'm-label', 'DELIVERABLES / 交付物'));
    var ul = el('ul', 'm-deliverables'); c.deliverables.forEach(function (d) { ul.appendChild(el('li', '', d)); }); deliver.appendChild(ul); info.appendChild(deliver);
    var tools = el('div', 'm-tools');
    var next = el('button', '', '下一个案例 →'); next.type = 'button';
    var ids = Object.keys(CASES);
    next.addEventListener('click', function () { openCase(ids[(ids.indexOf(caseId) + 1) % ids.length]); });
    tools.appendChild(next);
    var copy = el('button', '', '复制创意简报'); copy.type = 'button';
    copy.addEventListener('click', function () {
      var text = '【演示案例】' + c.client + ' · ' + c.title + '\n' + c.brief + '\n交付物：' + c.deliverables.join('、') + '\n（品牌与数据均为虚构演示。）';
      function done(ok) { copy.textContent = ok ? '已复制 ✓' : '请手动复制'; window.setTimeout(function () { copy.textContent = '复制创意简报'; }, 1800); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
    tools.appendChild(copy);
    info.appendChild(tools);
    var meta = el('ul', 'm-meta'); meta.appendChild(el('li', '', 'CREATIVE / 概念成品展示'));
    c.route.forEach(function (r) { meta.appendChild(el('li', '', 'MODEL / ' + r[0])); }); info.appendChild(meta);
    var credit = el('p', 'm-credit'); credit.innerHTML = '';
    credit.appendChild(document.createTextNode('素材与声明：'));
    credit.appendChild(document.createTextNode(c.creditHtml));
    info.appendChild(credit);
    if (c.note) info.appendChild(el('p', 'm-note', c.note));
    info.appendChild(el('p', 'm-note', '演示声明：案例中的客户、评审反馈与交付成果均为虚构设定，仅用于展示景霖路由在创意生产场景中的设想用法。'));
  }

  function openCase(id) {
    var c = CASES[id];
    if (!c) return;
    cleanup();
    media.innerHTML = '';
    if (c.media.type === 'video') buildVideo(c, id);
    else if (c.media.type === 'slides') buildSlides(c);
    else buildImage(c);
    buildInfo(c, id);
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    }
    dialog.scrollTop = 0; media.scrollTop = 0; info.scrollTop = 0;
    closeBtn.focus();
  }
  function closeCase() {
    if (!dialog.open) return;
    cleanup();
    dialog.close();
    if (lastFocused) lastFocused.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.case-open[data-case]'), function (btn) {
    btn.addEventListener('click', function () { lastFocused = btn; openCase(btn.getAttribute('data-case')); });
  });
  closeBtn.addEventListener('click', closeCase);
  dialog.addEventListener('cancel', function () { cleanup(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) closeCase(); });
})();
