const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const results = [];
async function check(name, fn) { try { await fn(); results.push({ name, ok: true }); console.log('PASS', name); } catch (e) { results.push({ name, ok: false, err: e.message }); console.log('FAIL', name, '-', e.message); } }
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--force-color-profile=srgb'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const cards = () => page.locator('.ac-value').allInnerTexts();
  const settle = (ms = 250) => page.waitForTimeout(ms);
  await page.goto(BASE + '/admin.html#/revenue', { waitUntil: 'networkidle' });

  await check('Auth guard: deep link shows login until authenticated', async () => {
    assert.equal(await page.locator('#loginView').isVisible(), true);
    assert.equal(await page.locator('#appView').isHidden(), true);
  });
  await check('Login: empty password is rejected', async () => {
    await page.locator('#loginSubmit').click(); await settle();
    assert.match(await page.locator('#loginError').innerText(), /请输入登录密码/);
  });
  await check('Login: wrong password rejected with generic error', async () => {
    await page.locator('#loginPass').fill('WrongPass!'); await page.locator('#loginSubmit').click(); await settle(400);
    assert.match(await page.locator('#loginError').innerText(), /账号或密码不正确/);
    assert.equal(await page.locator('#appView').isHidden(), true);
  });
  await check('Login: show/hide password toggle works', async () => {
    await page.locator('#pwToggle').click(); assert.equal(await page.locator('#loginPass').getAttribute('type'), 'text');
    await page.locator('#pwToggle').click(); assert.equal(await page.locator('#loginPass').getAttribute('type'), 'password');
  });
  await check('Login: demo credentials authenticate and route to requested page', async () => {
    await page.locator('#fillDemo').click(); await page.locator('#loginSubmit').click(); await settle(1000);
    assert.equal(await page.locator('#appView').isVisible(), true);
    assert.equal(await page.locator('#crumb').innerText(), '营收分析');
    assert.equal(page.url().endsWith('#/revenue'), true);
  });
  await check('Revenue: four KPIs follow exact chained arithmetic', async () => {
    const vals = await page.locator('.stat-card .stat-value').allInnerTexts();
    assert.deepEqual(vals.map(v => v.replace(/\s/g, '')), ['¥130,000', '¥113,000', '¥94,800', '¥99,400']);
    assert.equal(130000 - 17000, 113000);
    assert.equal(113000 - 18200, 94800);
    assert.equal(94800 + 4600, 99400);
    assert.equal(130000 + 113000 + 94800 + 99400, 437200);
  });
  await check('Revenue: table shows QoQ changes and percentages', async () => {
    const txt = await page.locator('.rev-bottom .a-table').innerText();
    for (const s of ['¥130,000', '¥113,000', '−¥17,000', '−13.08%', '¥94,800', '−¥18,200', '−16.11%', '¥99,400', '+¥4,600', '+4.85%', '累计至今']) assert.ok(txt.includes(s), 'missing ' + s);
    assert.ok((await page.locator('.rev-summary').innerText()).includes('¥437,200'));
  });
  await check('Revenue: chart bars render with proportional heights and selection toggles', async () => {
    await page.waitForFunction(() => { const bars = Array.from(document.querySelectorAll('.rev-bar .rb-bar')); return bars.length === 4 && bars.every(el => el.getAnimations().length > 0 && el.getAnimations().every(a => a.playState === 'finished')); }, null, { timeout: 8000 });
    const metrics = await page.evaluate(() => Array.from(document.querySelectorAll('.rev-bar')).map(b => ({ h: b.querySelector('.rb-bar').getBoundingClientRect().height, hh: b.getBoundingClientRect().height, q: b.getAttribute('data-quarter') })));
    assert.equal(metrics.length, 4);
    for (let i = 1; i < 3; i++) assert.ok(metrics[i - 1].h > metrics[i].h, 'heights must descend Q1..Q3');
    assert.ok(metrics[2].h > 0 && metrics[3].h > 0);
    assert.ok(metrics[3].h > metrics[2].h, 'Q4 must be taller than Q3');
    assert.ok(Math.abs(metrics[0].h / metrics[1].h - 130000 / 113000) < 0.02);
    await page.locator('.rev-bar[data-quarter="2"]').click();
    assert.equal(await page.locator('.rev-bar[data-quarter="2"]').getAttribute('aria-pressed'), 'true');
    await page.locator('.rev-bar[data-quarter="2"]').click();
    assert.equal(await page.locator('.rev-bar[data-quarter="2"]').getAttribute('aria-pressed'), 'false');
  });
  await check('Revenue: calc explainer dialog opens and closes', async () => {
    await page.locator('[data-action="explain-calc"]').click(); await settle();
    assert.equal(await page.locator('#infoDialog').getAttribute('open'), '');
    const body = await page.locator('#infoBody').innerText();
    assert.ok(body.includes('¥113,000') && body.includes('¥437,200'));
    await page.locator('#infoClose').click(); await settle(); assert.equal(await page.locator('#infoDialog').getAttribute('open'), null);
  });
  await check('Revenue: CSV export downloads a UTF-8 file with four quarters', async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export="csv-revenue"]').click()]);
    const stream = await download.createReadStream(); let buf = ''; stream.on('data', c => buf += c); await new Promise(r => stream.on('end', r));
    assert.ok(buf.includes('130000') && buf.includes('113000') && buf.includes('94800') && buf.includes('99400') && buf.includes('437200'));
    assert.ok(download.suggestedFilename().endsWith('.csv'));
  });
  await check('Revenue: unauthenticated reload hides data, authenticated reload persists session', async () => {
    await page.reload({ waitUntil: 'networkidle' }); await settle(500);
    assert.equal(await page.locator('#appView').isVisible(), true); assert.equal(await page.locator('#crumb').innerText(), '营收分析');
    await page.evaluate(() => { try { sessionStorage.clear(); } catch (e) {} });
    await page.reload({ waitUntil: 'networkidle' }); await settle(400);
    assert.equal(await page.locator('#loginView').isVisible(), true);
  });
  // login again for CRUD
  await page.locator('#fillDemo').click(); await page.locator('#loginSubmit').click(); await settle(800);
  await page.locator('a[data-route="tokens"]').click(); await settle(900);
  await check('Tokens: initial state is exactly 4 × 300,000,000 = 1,200,000,000', async () => {
    assert.deepEqual(await cards(), ['300,000,000', '300,000,000', '300,000,000', '300,000,000']);
    const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')));
    assert.equal(Object.values(persisted.allocations).reduce((a, b) => a + b, 0), 1200000000);
    assert.equal(await page.locator('#resetAllocation').isDisabled(), true);
  });
  await check('Tokens: same from/to model is rejected inline', async () => {
    await page.locator('#toSelect').selectOption('gpt'); await page.locator('#amountInput').fill('1000'); await page.locator('#transferSubmit').click(); await settle();
    assert.match(await page.locator('#transferError').innerText(), /不能相同/);
    assert.equal(await page.locator('#confirmDialog').getAttribute('open'), null);
    assert.deepEqual(await cards(), ['300,000,000', '300,000,000', '300,000,000', '300,000,000']);
  });
  await check('Tokens: invalid formats and overdraw are rejected', async () => {
    await page.locator('#toSelect').selectOption('opus');
    for (const [val, re] of [['abc', /正整数/], ['1.5', /正整数/], ['0', /正整数|大于 0/], ['-200', /正整数/], ['1200000000', /无法划拨/]]) {
      await page.locator('#amountInput').fill(val); await page.locator('#transferSubmit').click(); await settle(80);
      assert.match(await page.locator('#transferError').innerText(), re, 'input ' + val);
    }
    assert.equal(await page.locator('#confirmDialog').getAttribute('open'), null);
  });
  await check('Tokens: preview before transfer shows correct post-transfer values', async () => {
    await page.locator('.qa-chip[data-amount="10000000"]').click(); await settle();
    assert.equal(await page.locator('#amountInput').inputValue(), '10000000');
    const p = await page.locator('#transferPreview').innerText();
    assert.ok(p.includes('290,000,000') && p.includes('310,000,000'), p);
  });
  await check('Tokens: cancel confirmation leaves all quotas untouched', async () => {
    await page.locator('#transferSubmit').click(); await settle();
    assert.equal(await page.locator('#confirmDialog').getAttribute('open'), '');
    assert.ok((await page.locator('#confirmSummary').innerText()).includes('290,000,000'));
    await page.locator('#confirmCancel').click(); await settle();
    assert.deepEqual(await cards(), ['300,000,000', '300,000,000', '300,000,000', '300,000,000']);
  });
  await check('Tokens: confirmed transfer moves quota and keeps total at 1.2B', async () => {
    await page.locator('#transferSubmit').click(); await settle(); await page.locator('#confirmOk').click(); await settle(850);
    assert.deepEqual(await cards(), ['290,000,000', '310,000,000', '300,000,000', '300,000,000']);
    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')));
    assert.equal(p.allocations.gpt, 290000000); assert.equal(p.allocations.opus, 310000000);
    assert.equal(p.logs[0].type, 'tokens'); assert.equal(p.logs[0].amount, 10000000); assert.equal(p.logs[0].from, 'gpt'); assert.equal(p.logs[0].to, 'opus');
    assert.equal(Object.values(p.allocations).reduce((a, b) => a + b, 0), 1200000000);
    assert.equal(await page.locator('#resetAllocation').isDisabled(), false);
    assert.ok((await page.locator('#toast').innerText()).includes('已划拨'));
  });
  await check('Tokens: empty input after render is handled and reset is available', async () => {
    await page.locator('#amountInput').fill(''); await page.locator('#transferSubmit').click(); await settle();
    assert.match(await page.locator('#transferError').innerText(), /请输入/);
    // self-transfer via selects after state change
    await page.locator('#fromSelect').selectOption('ds'); await page.locator('#toSelect').selectOption('ds'); await page.locator('#amountInput').fill('100'); await page.locator('#transferSubmit').click(); await settle();
    assert.match(await page.locator('#transferError').innerText(), /不能相同/);
  });
  await check('Tokens: swap button exchanges source and destination', async () => {
    const before = [await page.locator('#fromSelect').inputValue(), await page.locator('#toSelect').inputValue()];
    await page.locator('#swapModels').click(); await settle(80);
    assert.deepEqual([await page.locator('#toSelect').inputValue(), await page.locator('#fromSelect').inputValue()], before);
  });
  await check('Tokens: model detail dialog explains fictional spec', async () => {
    await page.locator('[data-action="model-info"][data-model="gemini"]').first().click(); await settle();
    const info = await page.locator('#infoDialog').innerText();
    assert.ok(info.includes('Gemini4neon') && info.includes('300,000,000') && info.includes('概念演示设定'));
    await page.locator('#infoClose').click(); await settle(); assert.equal(await page.locator('#infoDialog').getAttribute('open'), null);
  });
  await check('Tokens: second transfer one billion digits formatting accepted via commas', async () => {
    // 1,000 from opus to ds should work after resets; use previous gpt→? state: gpt 290M opus310M gem300M ds300M
    await page.locator('#fromSelect').selectOption('opus'); await page.locator('#toSelect').selectOption('ds');
    await page.locator('#amountInput').fill('1,000'); await page.locator('#transferSubmit').click(); await settle();
    assert.ok((await page.locator('#confirmSummary').innerText()).includes('309,999,000'));
    await page.locator('#confirmOk').click(); await settle(850);
    assert.deepEqual(await cards(), ['290,000,000', '309,999,000', '300,000,000', '300,001,000']);
  });
  await check('Tokens: reload persists allocations and log entries', async () => {
    await page.reload({ waitUntil: 'networkidle' }); await settle(900);
    assert.deepEqual(await cards(), ['290,000,000', '309,999,000', '300,000,000', '300,001,000']);
    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')));
    assert.equal(p.logs.filter(l => l.type === 'tokens').length, 2);
  });
  await check('Tokens: restore equal split requires confirm and logs the event', async () => {
    await page.locator('#resetAllocation').click(); await settle();
    assert.ok((await page.locator('#confirmTitle').innerText()).includes('恢复均分'));
    await page.locator('#confirmOk').click(); await settle(900);
    assert.deepEqual(await cards(), ['300,000,000', '300,000,000', '300,000,000', '300,000,000']);
    assert.equal(await page.locator('#resetAllocation').isDisabled(), true);
    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')));
    assert.equal(p.logs[0].type, 'reset'); assert.equal(Object.values(p.allocations).reduce((a, b) => a + b, 0), 1200000000);
  });
  await check('Dashboard: reflects restored balances, revenue and recent logs', async () => {
    await page.locator('a[data-route="overview"]').click(); await settle(1500);
    assert.deepEqual((await page.locator('.stat-value').allInnerTexts()).map(v => v.replace(/\s/g, '')), ['12.00亿', '300,000,000', '¥130,000', '¥99,400']);
    assert.equal(await page.locator('.dl-item').count(), 4);
    assert.equal(await page.locator('.act-item').count(), 3);
    assert.ok((await page.locator('.model-rows').innerText()).includes('3.00 亿 Token'));
  });
  await check('Dashboard: unallocated/unbalanced split displayed correctly after transfer', async () => {
    await page.locator('a[data-route="tokens"]').click(); await settle(500);
    await page.locator('#fromSelect').selectOption('gpt'); await page.locator('#toSelect').selectOption('ds'); await page.locator('#amountInput').fill('100000000');
    await page.locator('#transferSubmit').click(); await settle(); await page.locator('#confirmOk').click(); await settle(700);
    await page.locator('a[data-route="overview"]').click(); await settle(1300);
    const dl = await page.locator('.donut-legend').innerText();
    assert.ok(dl.includes('200,000,000') && dl.includes('400,000,000') && dl.includes('16.67%') && dl.includes('33.33%'));
    // 2/12 ≈ 16.67%, 4/12 ≈ 33.33%
  });
  await check('Logs: rows list transfers, types and can be filtered/searched', async () => {
    await page.locator('a[data-route="logs"]').click(); await settle(700);
    let rows = await page.locator('.a-table tbody tr').count(); assert.equal(rows, 7);
    await page.locator('.filter-chip[data-filter="tokens"]').click(); await settle(150);
    rows = await page.locator('.a-table tbody tr').count(); assert.equal(rows, 3);
    await page.locator('.filter-chip[data-filter="all"]').click(); await settle(150);
    await page.locator('#logSearch').fill('DeepSeek');
    await settle(150);
    const txt = await page.locator('#logResults').innerText();
    assert.ok(txt.includes('共 7 条') && txt.includes('DeepSeek 4.1') && txt.includes('显示'));
    assert.equal(await page.locator('#logSearch').inputValue(), 'DeepSeek');
    await page.locator('#logSearch').fill('no-such-keyword-zzz'); await settle(150);
    assert.ok((await page.locator('#logResults').innerText()).includes('没有符合条件的日志'));
    await page.locator('#logSearch').fill(''); await settle(150);
  });
  await check('Logs: CSV export reflects current filter and includes BOM', async () => {
    await page.locator('.filter-chip[data-filter="tokens"]').click(); await settle(100);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export="csv"]').click()]);
    const stream = await download.createReadStream(); let chunks = []; stream.on('data', c => chunks.push(c)); await new Promise(r => stream.on('end', r));
    const buf = Buffer.concat(chunks); assert.equal(buf[0], 0xEF); const text = buf.toString('utf8');
    assert.ok(text.includes('配额划拨') && text.includes('GPT6.3 → DeepSeek 4.1') && !text.includes('载入季度营收演示口径'));
    assert.ok(download.suggestedFilename().endsWith('.csv'));
  });
  await check('Settings: JSON backup contains all sections and current allocations', async () => {
    await page.locator('a[data-route="settings"]').click(); await settle(700);
    assert.ok((await page.locator('.disclaimer-card').innerText()).includes('所有经营数字均为虚构'));
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export="json"]').click()]);
    const pth = await download.path(); const data = JSON.parse(fs.readFileSync(pth, 'utf8'));
    assert.equal(data.tokenPool.total, 1200000000); assert.deepEqual(data.tokenPool.allocations.map(a => a.quota), [200000000, 300000000, 300000000, 400000000]);
    assert.deepEqual(data.revenue.quarters.map(q => q.revenueYuan), [130000, 113000, 94800, 99400]);
    assert.equal(data.operationLogs.length, 7); assert.ok(data.disclaimer.includes('虚构'));
  });
  await check('Settings: reset all demo data restores initial equal split and fresh logs', async () => {
    await page.locator('#resetDemoData').click(); await settle();
    assert.equal(await page.locator('#confirmDialog').getAttribute('open'), '');
    await page.locator('#confirmCancel').click(); await settle();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')).allocations.ds), 400000000);
    await page.locator('#resetDemoData').click(); await settle(); await page.locator('#confirmOk').click(); await settle(900);
    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')));
    assert.deepEqual(Object.values(p.allocations), [300000000, 300000000, 300000000, 300000000]);
    assert.equal(p.logs.length, 4); assert.equal(p.logs[0].type, 'clear');
  });
  await check('Session: logout clears session, keeps demo data, and guards routes', async () => {
    await page.locator('a[data-route="tokens"]').click(); await settle(500);
    await page.locator('#logoutBtn').click(); await settle(400);
    assert.equal(await page.locator('#loginView').isVisible(), true);
    assert.equal(await page.locator('#loginPass').inputValue(), '');
    await page.reload({ waitUntil: 'networkidle' }); await settle(400);
    assert.equal(await page.locator('#loginView').isVisible(), true);
    assert.deepEqual(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('jinglin_admin_demo_v1')).allocations)), [300000000, 300000000, 300000000, 300000000]);
  });
  await check('Robustness: corrupted local data falls back safely to initial demo state', async () => {
    await page.evaluate(() => localStorage.setItem('jinglin_admin_demo_v1', '{broken json'));
    await page.reload({ waitUntil: 'networkidle' }); await settle(300);
    await page.locator('#fillDemo').click(); await page.locator('#loginSubmit').click(); await settle(800);
    assert.equal(await page.locator('#crumb').innerText(), '总览');
    assert.deepEqual((await page.locator('.dl-item b').allInnerTexts()), ['300,000,000', '300,000,000', '300,000,000', '300,000,000']);
  });
  await check('No uncaught page errors during flows', async () => { assert.deepEqual(errors, []); });
  const failed = results.filter(r => !r.ok);
  fs.mkdirSync(path.join(__dirname, '..', 'research'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'research', 'admin-test-results.json'), JSON.stringify({ at: new Date().toISOString(), passed: results.length - failed.length, total: results.length, results }, null, 2));
  console.log('TOTAL', results.length, 'PASS', results.length - failed.length, 'FAIL', failed.length);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})();