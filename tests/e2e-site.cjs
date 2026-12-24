const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const results = [];
async function check(name, fn) { try { await fn(); results.push({ name, ok: true }); console.log('PASS', name); } catch (e) { results.push({ name, ok: false, err: e.message }); console.log('FAIL', name, '-', e.message); } }
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const bad = []; page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => bad.push('FAILED ' + r.url()));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const waitVideoReady = (minDur) => page.waitForFunction((minD) => { const v = document.querySelector('#caseDialog video'); return !!(v && v.readyState >= 2 && v.videoWidth === 1280 && v.duration > minD && !v.paused && v.currentTime > 0.05); }, minDur, { timeout: 25000 });
  await check('Homepage: title, H1, brand and admin entry are present', async () => {
    assert.equal(await page.title(), '景霖科技 JINGLIN TECH — 一个入口，四个前沿模型');
    assert.equal(await page.locator('h1').first().innerText(), '景霖科技');
    assert.equal(await page.locator('#adminEntry').getAttribute('href'), 'admin.html');
    assert.match(await page.locator('#adminEntry').innerText(), /管理后台/);
  });
  await check('Homepage: all four model names and key claims visible in content', async () => {
    const text = await page.locator('body').innerText();
    for (const s of ['GPT6.3', 'Opus5.6', 'Gemini4neon', 'DeepSeek 4.1', '1.2B', '300M', '虚构展示设定', '概念演示站']) assert.ok(text.includes(s), 'missing: ' + s);
    assert.equal(await page.locator('.model-card').count(), 4);
  });
  await check('No failed network requests on homepage (assets, video posters, scripts)', async () => { assert.deepEqual(bad, []); });
  await check('Hero: router demo scores animate and manual model choice updates decision', async () => {
    await page.waitForFunction(() => document.querySelectorAll('.route-score')[0].textContent === '98');
    assert.deepEqual(await page.locator('.route-score').allInnerTexts(), ['98', '92', '87', '71']);
    assert.equal(await page.locator('#selectedModel').innerText(), 'GPT6.3');
    await page.locator('.route-row[data-index="2"]').click(); await page.waitForTimeout(300);
    assert.equal(await page.locator('#selectedModel').innerText(), 'Gemini4neon');
    assert.match(await page.locator('#decisionReason').innerText(), /管理员手动指定/);
    assert.equal(await page.locator('.route-row.is-winner').getAttribute('data-index'), '2');
  });
  await check('Hero: cycle task updates prompt, winner and reasoning', async () => {
    await page.locator('#cycleDemo').click(); await page.waitForTimeout(400);
    assert.match(await page.locator('#routerPrompt').innerText(), /10 万行服务/);
    assert.equal(await page.locator('#selectedModel').innerText(), 'Opus5.6');
    assert.match(await page.locator('#demoTag').innerText(), /深度工程/);
  });
  await check('API code tabs switch panes, support arrow keys', async () => {
    await page.locator('#api').scrollIntoViewIfNeeded(); await page.waitForTimeout(350);
    await page.locator('#tab-node').click();
    assert.equal(await page.locator('#code-node').isVisible(), true); assert.equal(await page.locator('#code-python').isHidden(), true);
    assert.equal(await page.locator('#tab-node').getAttribute('aria-selected'), 'true');
    await page.locator('#tab-node').press('ArrowRight');
    assert.equal(await page.locator('#code-curl').isVisible(), true);
    assert.equal(await page.locator('#tab-curl').getAttribute('aria-selected'), 'true');
  });
  await check('API copy button copies visible code snippet and shows feedback', async () => {
    await page.locator('#tab-curl').click(); await page.locator('#copyCode').click(); await page.waitForTimeout(220);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(clip.includes('curl https://api.jinglin.tech/v1/chat/completions') && clip.includes('"model": "auto"'));
    assert.match(await page.locator('#copyHint').innerText(), /已复制/);
  });
  await check('FAQ: native details expand and collapse', async () => {
    const details = page.locator('.faq-list details');
    assert.equal(await details.count(), 5);
    assert.equal(await details.nth(1).getAttribute('open'), null);
    await details.nth(1).locator('summary').click(); await page.waitForTimeout(120);
    assert.notEqual(await details.nth(1).getAttribute('open'), null);
    assert.match(await details.nth(1).innerText(), /虚构产品设定/);
  });
  await check('Cases: exactly five fictional deliverables with photo/video credits', async () => {
    assert.equal(await page.locator('.case-card').count(), 5);
    const txt = await page.locator('#work').innerText();
    for (const s of ['短剧', '品牌宣传片', '演示文稿', '策展与展陈', '3D 产品', '零点之前', 'AURA 01', '潮汐档案', '演示成品', '均为演示性虚构设定']) assert.ok(txt.includes(s), 'missing ' + s);
    assert.equal(await page.locator('.credit-grid a').count(), 6);
    for (const a of await page.locator('.credit-grid a').all()) { assert.ok(/^https:\/\/(unsplash\.com|mixkit\.co)\//.test(await a.getAttribute('href'))); assert.equal(await a.getAttribute('target'), '_blank'); assert.equal(await a.getAttribute('rel'), 'noopener'); }
  });
  await check('Cases: all gallery images load with real dimensions', async () => {
    const imgs = await page.evaluate(() => Array.from(document.querySelectorAll('.case-card > img')).map(i => ({ ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, h: i.naturalHeight, src: i.getAttribute('src') })));
    assert.equal(imgs.length, 5); for (const i of imgs) assert.ok(i.ok && i.w > 500, JSON.stringify(i));
  });
  await check('Case viewer: drama opens with playing mp4 preview, pauses/resumes, closes on Escape and restores focus', async () => {
    const btn = page.locator('[data-case="drama"]'); await btn.click(); await waitVideoReady(10);
    assert.equal(await page.locator('#caseDialog').getAttribute('open'), '');
    const vid = await page.evaluate(() => { const v = document.querySelector('#caseDialog video'); return { paused: v.paused, t: v.currentTime, w: v.videoWidth, d: v.duration, rs: v.readyState }; });
    assert.ok(vid.rs >= 2 && vid.w === 1280 && vid.d > 10 && vid.w > 0, JSON.stringify(vid));
    assert.equal(vid.paused, false); assert.ok(vid.t > 0);
    const info = await page.locator('#infoModal, #caseDialog').innerText();
    for (const s of ['零点之前', '未潮制作所', 'GPT6.3', 'Gemini4neon', '90 秒片花脚本', '虚构', 'Mixkit']) assert.ok(info.includes(s), 'modal missing ' + s);
    await page.locator('.case-modal-media .film-play').click(); await page.waitForTimeout(120);
    assert.equal(await page.evaluate(() => document.querySelector('#caseDialog video').paused), true);
    const before = await page.evaluate(() => document.querySelector('#caseDialog video').currentTime);
    await page.locator('.case-modal-media .film-play').click(); await waitVideoReady(10);
    assert.ok(await page.evaluate((t0) => document.querySelector('#caseDialog video').currentTime > t0, before));
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    assert.equal(await page.locator('#caseDialog').getAttribute('open'), null);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-case')), 'drama');
  });
  await check('Case viewer: brand film preview plays via real mp4 and next-case button cycles', async () => {
    await page.locator('[data-case="brand"]').click(); await page.waitForFunction(() => { const v = document.querySelector('#caseDialog video'); return !!(v && v.videoWidth > 15); }, null, { timeout: 15000 }); await waitVideoReady(15);
    const vid = await page.evaluate(() => { const v = document.querySelector('#caseDialog video'); return { paused: v.paused, w: v.videoWidth, t: v.currentTime, d: v.duration }; });
    assert.ok(vid.w === 1280 && vid.d > 15 && !vid.paused && vid.t > 0, JSON.stringify(vid));
    assert.ok((await page.locator('#caseDialog').innerText()).includes('一杯，唤醒一座城'));
    await page.locator('.m-tools button').first().click(); await page.waitForTimeout(500);
    assert.ok((await page.locator('#caseDialog').innerText()).includes('投资者日战略演示'));
    assert.ok((await page.locator('#caseDialog').innerText()).includes('03 / 演示文稿'));
    await page.locator('#caseClose').click(); await page.waitForTimeout(300);
    assert.equal(await page.locator('#caseDialog').getAttribute('open'), null);
  });
  await check('Case viewer: PPT preview advances slides, supports progress dots and opens cleanly', async () => {
    await page.locator('[data-case="deck"]').click(); await page.waitForTimeout(500);
    assert.ok((await page.locator('#caseDialog').innerText()).includes('投资者日战略演示'));
    assert.equal(await page.locator('.slide-film .film-time').innerText(), '1 / 3');
    assert.ok((await page.locator('.slide-film img').getAttribute('src')).endsWith('deck-slide-1.png'));
    const n=(await page.locator('.slide-film .dots button').count()); assert.equal(n,3);
    await page.locator('.slide-film .dots button').nth(1).click(); await page.waitForTimeout(140);
    assert.equal(await page.locator('.slide-film .film-time').innerText(), '2 / 3');
    assert.ok((await page.locator('.slide-film img').getAttribute('src')).endsWith('deck-slide-2.png'));
    await page.waitForFunction(() => { const i = document.querySelector('.slide-film img'); return i && i.complete && i.naturalWidth === 1280 && i.naturalHeight === 720; }, null, { timeout: 15000 });
    await page.locator('#caseClose').click(); await page.waitForTimeout(250);
  });
  await check('Case viewer: exhibit and 3D product open full-bleed images with credits', async () => {
    await page.locator('[data-case="exhibit"]').click(); await page.waitForTimeout(450);
    assert.ok((await page.locator('#caseDialog').innerText()).includes('潮汐档案'));
    let d = await page.evaluate(() => { const i = document.querySelector('#caseDialog img'); return i.naturalWidth + 'x' + i.naturalHeight; }); assert.equal(d, '1600x1093');
    assert.ok((await page.locator('#caseDialog').innerText()).includes('Happy Lee'));
    await page.locator('#caseClose').click(); await page.waitForTimeout(250);
    await page.locator('[data-case="object"]').click(); await page.waitForTimeout(450);
    assert.ok((await page.locator('#caseDialog').innerText()).includes('AURA 01'));
    d = await page.evaluate(() => { const i = document.querySelector('#caseDialog img'); return i.naturalWidth + 'x' + i.naturalHeight; }); assert.equal(d, '1400x2489');
    assert.ok((await page.locator('#caseDialog').innerText()).includes('VIE ATELIER BY IK'));
    await page.locator('#caseClose').click(); await page.waitForTimeout(250);
  });
  await check('Cases: brief copy button copies clearly-labelled fictional brief', async () => {
    await page.locator('[data-case="object"]').click(); await page.waitForTimeout(400);
    await page.locator('.m-tools button').nth(1).click(); await page.waitForTimeout(250);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(clip.startsWith('【演示案例】弧光实验室 · AURA 01') && clip.includes('虚构演示'));
    assert.match(await page.locator('.m-tools button').nth(1).innerText(), /已复制/);
    await page.locator('#caseClose').click(); await page.waitForTimeout(200);
  });
  await check('Credits accordion expands with attribution, disclaimer and links', async () => {
    await page.locator('.case-credits summary').click(); await page.waitForTimeout(150);
    assert.equal(await page.locator('.case-credits').getAttribute('open'), '');
    const txt = await page.locator('.case-credits').innerText();
    assert.ok(txt.includes('Eduardo Salgado') && txt.includes('Unsplash License') && txt.includes('Mixkit'));
  });
  await check('Header admin link navigates to admin login', async () => {
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200);
    await page.locator('#adminEntry').click(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(400);
    assert.ok(page.url().endsWith('/admin.html')); assert.equal(await page.locator('#loginView').isVisible(), true);
  });
  await check('Responsive: no horizontal overflow at 1440, 1024, 768, 390, 360', async () => {
    for (const w of [1440, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width: w, height: 860 }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(350);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      assert.equal(m.sw, w, 'width ' + w + ' scrollWidth=' + m.sw);
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
  });
  await check('Mobile: hamburger opens/closes navigation and anchor click closes it', async () => {
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
    assert.equal(await page.locator('.desk-nav').isHidden(), true); assert.equal(await page.locator('.menu-toggle').isVisible(), true);
    await page.locator('.menu-toggle').click(); await page.waitForTimeout(120);
    assert.equal(await page.locator('#mobileMenu').isVisible(), true); assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
    await page.locator('#mobileMenu a[href="#work"]').click(); await page.waitForTimeout(350);
    assert.equal(await page.locator('#mobileMenu').isHidden(), true); assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
  });
  await check('Mobile: case modal fits viewport and can be scrolled, video still plays', async () => {
    await page.locator('[data-case="drama"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(900); await page.locator('[data-case="drama"]').click(); await page.waitForTimeout(700);
    const m = await page.evaluate(() => { const d = document.querySelector('.case-dialog'); const c = d.querySelector('.case-modal'); const r = d.getBoundingClientRect(); const v = d.querySelector('video'); return { open: d.open, w: Math.round(r.width), ih: innerHeight, scrollH: c.scrollHeight, clientH: c.clientHeight, overflowY: getComputedStyle(c).overflowY, videoW: v ? v.videoWidth : 0 }; });
    assert.ok(m.open && m.w <= 390 && m.scrollH > m.clientH && ['auto', 'scroll'].includes(m.overflowY), JSON.stringify(m));
    assert.ok(m.videoW === 1280);
    const tailVisible = await page.locator('.case-modal-info p.m-note').last().evaluate(el => { el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
    assert.equal(tailVisible, true);
    await page.locator('#caseClose').click(); await page.waitForTimeout(200);
  });
  await check('Reduced motion: content is visible without needing animations', async () => {
    const p2 = await context.newPage(); await p2.emulateMedia({ reducedMotion: 'reduce' }); await p2.goto(BASE + '/', { waitUntil: 'networkidle' }); await p2.waitForTimeout(350);
    const info = await p2.evaluate(() => ({ hidden: Array.from(document.querySelectorAll('.reveal')).filter(e => getComputedStyle(e).opacity !== '1').length, ticker: getComputedStyle(document.querySelector('.ticker-track')).animationName }));
    assert.equal(info.hidden, 0); assert.equal(info.ticker, 'none'); await p2.close();
  });
  await check('No uncaught JavaScript errors on homepage', async () => { assert.deepEqual(errors, []); });
  const failed = results.filter(r => !r.ok);
  fs.mkdirSync(path.join(__dirname, '..', 'research'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'site-test-results.json'), JSON.stringify({ at: new Date().toISOString(), passed: results.length - failed.length, total: results.length, results }, null, 2));
  console.log('TOTAL', results.length, 'PASS', results.length - failed.length, 'FAIL', failed.length);
  await browser.close(); process.exit(failed.length ? 1 : 0);
})();