const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE_URL = 'https://campus-flow-brown.vercel.app/login';
const OUT = path.resolve(__dirname, '..', 'screenshots');
const ROLES = ['admin', 'teacher', 'student'];
const SCREENSHOT_OPTS = { fullPage: true, type: 'png' };

function mkdir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function cleanName(text) {
  return (text || 'page')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'page';
}

function rel(file) {
  return path.relative(OUT, file);
}

async function settle(page) {
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
}

async function prepForScreenshot(page, errors, label) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});
  await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await page.waitForTimeout(250);

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth).catch(() => 1440);
  if (scrollWidth > page.viewportSize().width) {
    await page.setViewportSize({ width: Math.max(1440, scrollWidth), height: 900 });
    await page.waitForTimeout(250);
  }

  const stickyCount = await page.evaluate(() => {
    return [...document.querySelectorAll('*')].filter((el) => {
      const position = getComputedStyle(el).position;
      return position === 'sticky' || position === 'fixed';
    }).length;
  }).catch(() => 0);
  if (stickyCount) errors.push(`[info] ${label}: found ${stickyCount} sticky/fixed elements; visually review stitched fullPage screenshot for overlap.`);
}

async function capture(page, filepath, errors, label) {
  mkdir(path.dirname(filepath));
  await prepForScreenshot(page, errors, label);
  await page.screenshot({ path: filepath, ...SCREENSHOT_OPTS });
}

async function dismissOverlays(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.getByRole('button', { name: /close|dismiss/i }).first().click({ timeout: 1000 }).catch(() => {});
  await page.mouse.click(12, 12).catch(() => {});
}

async function collectNav(page) {
  return await page.locator('nav a, aside a, [role="navigation"] a').evaluateAll((els) => {
    const seen = new Set();
    return els.map((el, i) => {
      const text = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      const href = el.href || el.getAttribute('href') || '';
      const role = el.tagName.toLowerCase();
      return { i, text, href, role };
    }).filter((item) => {
      if (!item.text || !item.href || /campusflow|logout|sign out|dark mode/i.test(item.text)) return false;
      if (!/\/(admin|teacher|student)\//.test(item.href)) return false;
      const key = item.href;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  });
}

async function clickNav(page, item) {
  await dismissOverlays(page);
  const url = new URL(item.href);
  const link = page.locator(`a[href="${url.pathname}"], a[href="${item.href}"]`).first();
  if (await link.count()) {
    await link.click({ force: true });
    return true;
  }
  return false;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function exerciseCommon(page, roleDir, errors, entries, counter, pageName) {
  const base = cleanName(pageName);

  const search = page.locator('input[type="search"], input[placeholder*="Search" i], input[aria-label*="Search" i]').first();
  if (await search.count() && await search.isVisible().catch(() => false)) {
    await search.fill('test').catch(() => {});
    await settle(page);
    const file = path.join(roleDir, `${String(counter.n++).padStart(2, '0')}_${base}_search.png`);
    await capture(page, file, errors, `${pageName} search`);
    entries.push([rel(file), `${pageName}: search/filter state`]);
    await search.clear().catch(() => {});
    await settle(page);
  }

  const tabs = await page.locator('[role="tab"]').evaluateAll((els) =>
    els.map((el) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' '))
      .filter((text) => text && text.length < 32 && !/logout|delete|remove|submit|save|cancel|sign out/i.test(text))
      .slice(0, 4)
  ).catch(() => []);
  for (const tab of tabs) {
    const currentUrl = page.url();
    await page.getByText(tab, { exact: true }).first().click().catch(() => {});
    await settle(page);
    if (page.url() !== currentUrl || await page.getByText(tab, { exact: true }).first().isVisible().catch(() => false)) {
      const file = path.join(roleDir, `${String(counter.n++).padStart(2, '0')}_${base}_${cleanName(tab)}.png`);
      await capture(page, file, errors, `${pageName} ${tab}`);
      entries.push([rel(file), `${pageName}: ${tab} state`]);
    }
  }
}

async function exerciseTopControls(page, roleDir, errors, entries, counter, role) {
  for (const label of ['Notifications', 'AI Chat Panel']) {
    const target = page.getByRole('button', { name: new RegExp(label, 'i') }).first();
    if (await target.count() && await target.isVisible().catch(() => false)) {
      await target.click().catch(() => {});
      await page.waitForTimeout(400);
      const file = path.join(roleDir, `${String(counter.n++).padStart(2, '0')}_global_${cleanName(label)}.png`);
      await capture(page, file, errors, `${role} ${label}`);
      entries.push([rel(file), `${role}: opened ${label}`]);
      await dismissOverlays(page);
    }
  }
}

async function runRole(browser, role, summary) {
  const roleDir = path.join(OUT, role);
  mkdir(roleDir);
  const entries = [];
  const errors = [];
  const counter = { n: 1 };
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);

  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) errors.push(`[console:${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[pageerror] ${err.stack || err.message}`));

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: new RegExp(`^\\s*${role}\\s*$`, 'i') }).last().click();
    await settle(page);
    const dashboard = path.join(roleDir, '00_dashboard.png');
    await capture(page, dashboard, errors, `${role} dashboard`);
    entries.push([rel(dashboard), `${role}: post-login dashboard`]);

    const nav = await collectNav(page);
    summary[role] = { pages: nav.length, nav: nav.map((item) => item.text), errors: 0 };

    for (const item of nav) {
      const name = item.text;
      try {
        const before = page.url();
        const clicked = await clickNav(page, item);
        if (!clicked) throw new Error(`Could not click nav item: ${name}`);
        await settle(page);
        const file = path.join(roleDir, `${String(counter.n++).padStart(2, '0')}_${cleanName(name)}.png`);
        await capture(page, file, errors, `${role} ${name}`);
        entries.push([rel(file), `${name}: default state`]);
        await exerciseCommon(page, roleDir, errors, entries, counter, name);
        if (page.url() === 'about:blank') await page.goto(before, { waitUntil: 'networkidle' });
      } catch (err) {
        errors.push(`[visit:${name}] ${err.stack || err.message}`);
      }
    }

    await clickNav(page, nav[0]).catch(() => {});
    await settle(page);
    await exerciseTopControls(page, roleDir, errors, entries, counter, role);

    const logout = page.getByRole('button', { name: /logout|sign out/i }).or(page.getByRole('link', { name: /logout|sign out/i })).first();
    if (await logout.count()) {
      await logout.click().catch((err) => errors.push(`[logout] ${err.message}`));
      await settle(page);
      const file = path.join(roleDir, `${String(counter.n++).padStart(2, '0')}_logout.png`);
      await capture(page, file, errors, `${role} logout`);
      entries.push([rel(file), `${role}: logout result or confirmation`]);
    } else {
      errors.push('[logout] no visible logout action found');
    }
  } catch (err) {
    errors.push(`[role:${role}] ${err.stack || err.message}`);
  } finally {
    fs.writeFileSync(path.join(roleDir, 'index.md'), entries.map(([file, desc]) => `- ${file} - ${desc}`).join('\n') + '\n');
    fs.writeFileSync(path.join(roleDir, 'errors.log'), errors.join('\n') + (errors.length ? '\n' : ''));
    if (summary[role]) summary[role].errors = errors.length;
    await context.close();
  }
}

async function run() {
  mkdir(path.join(OUT, '_login'));
  for (const role of ROLES) mkdir(path.join(OUT, role));

  const browser = await chromium.launch({ headless: true });
  const loginContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const loginPage = await loginContext.newPage();
  loginPage.setDefaultTimeout(5000);
  const loginErrors = [];
  loginPage.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) loginErrors.push(`[console:${msg.type()}] ${msg.text()}`);
  });
  loginPage.on('pageerror', (err) => loginErrors.push(`[pageerror] ${err.stack || err.message}`));
  await loginPage.goto(BASE_URL, { waitUntil: 'networkidle' });
  await capture(loginPage, path.join(OUT, '_login', 'login-page.png'), loginErrors, 'login page');
  fs.writeFileSync(path.join(OUT, '_login', 'errors.log'), loginErrors.join('\n') + (loginErrors.length ? '\n' : ''));
  fs.writeFileSync(path.join(OUT, '_login', 'index.md'), '- _login/login-page.png - Login page with development simulator buttons\n');
  await loginContext.close();

  const summary = {};
  for (const role of ROLES) await runRole(browser, role, summary);
  await browser.close();

  const lines = ['# CampusFlow ERP Demo Walkthrough', ''];
  for (const role of ROLES) {
    const item = summary[role] || { pages: 0, nav: [], errors: 1 };
    lines.push(`## ${role[0].toUpperCase()}${role.slice(1)}`);
    lines.push(`- Total nav items found: ${item.pages}`);
    lines.push(`- Console/page/visit log entries: ${item.errors}`);
    lines.push(`- Pages/features found: ${item.nav.length ? item.nav.join(', ') : 'none captured'}`);
    lines.push('');
  }
  lines.push('## Notes');
  lines.push('- Destructive actions were not confirmed.');
  lines.push('- Sticky/fixed element warnings are recorded in each role errors.log for visual review.');
  lines.push('- Permission-gap analysis is limited to visible navigation captured during this crawl.');
  fs.writeFileSync(path.join(OUT, 'SUMMARY.md'), lines.join('\n'));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
