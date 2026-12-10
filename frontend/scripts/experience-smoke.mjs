import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const chrome = process.env.TRAVAI_CHROME;
if (!chrome) throw new Error('Set TRAVAI_CHROME to the installed Chrome executable.');

let adminCalls = 0;
let accountRole = 'user';
let profileFields = { name: 'Fixture Traveller' };
const fixtureAccount = () => ({ id: 'fixture', role: accountRole, accountStatus: 'active', email: 'fixture@example.test', ...profileFields });
const destination = { _id: 'manali-fixture', slug: 'manali', name: 'Manali', state: 'Himachal Pradesh', description: 'Fixture destination for the product tour.' };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.startsWith('/api/')) {
    if (pathname.startsWith('/api/admin/')) adminCalls += 1;
    if (pathname === '/api/auth/profile' && req.method === 'PUT') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      profileFields = { ...profileFields, ...JSON.parse(Buffer.concat(chunks).toString()) };
    }
    const responses = {
      '/api/experience': {},
      '/api/auth/profile': { user: fixtureAccount() },
      '/api/auth/login': { user: fixtureAccount(), token: 'fixture-token' },
      '/api/places': { items: [destination], pagination: { total: 1, pages: 1 } },
      '/api/places/manali': { item: destination },
      '/api/search': { groups: [{ key: 'destinations', label: 'Destinations', items: [{ id: destination._id, title: destination.name, href: '/destinations/manali' }] }] },
      '/api/places/filters': { categories: [] },
      '/api/states': [],
      '/api/blogs': { items: [], categories: [], pagination: { total: 0, pages: 0 } },
      '/api/trips': { items: [] },
      '/api/admin/stats': { users: 0, places: 0, trips: 0, blogs: 0 },
      '/api/admin/places': [],
      '/api/admin/users': [],
      '/api/health': { status: 'ok' },
      '/api/ai/assistant': { answer: '**Fixture travel advice**' },
      '/api/ai/plans': {
        preferences: { startingLocation: 'Delhi', destination: 'Fixture Bay', days: 1, travellers: 1, budget: 20000 },
        plan: { summary: 'Fixture plan summary', itinerary: [{ day: 1, title: 'Explore the bay', morning: 'Walk' }] },
      },
    };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(responses[pathname] ?? {}));
  }
  const file = /^\/assets\/[\w.-]+$/.test(pathname) ? join(dist, pathname.slice(1)) : join(dist, 'index.html');
  try {
    const data = await readFile(file);
    const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[extname(file)];
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const profile = await mkdtemp(join(tmpdir(), 'travai-smoke-'));
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
let ws;

async function until(action, label) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const value = await action();
    if (value) return value;
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

try {
  const port = await until(async () => {
    try { return (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0].trim(); } catch { return null; }
  }, 'Chrome debugging port');
  console.log('Smoke: browser debugging endpoint ready');
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  ws = new WebSocket(tabs.find((tab) => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  console.log('Smoke: browser connection ready');
  let id = 0;
  const callbacks = new Map();
  const errors = [];
  ws.onmessage = ({ data }) => {
    const event = JSON.parse(data);
    if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.exception?.description || event.params.exceptionDetails.text);
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') errors.push(event.params.args.map((arg) => arg.description || arg.value).join(' '));
    if (event.id) callbacks.get(event.id)?.(event);
  };
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const number = ++id;
    const timer = setTimeout(() => {
      callbacks.delete(number);
      reject(new Error(`Timed out waiting for Chrome command: ${method}`));
    }, 10000);
    callbacks.set(number, (event) => {
      clearTimeout(timer);
      callbacks.delete(number);
      if (event.error) reject(Error(event.error.message)); else resolve(event.result);
    });
    ws.send(JSON.stringify({ id: number, method, params }));
  });
  const js = async (expression) => {
    const result = await cdp('Runtime.evaluate', { expression, returnByValue: true });
    return result.result.value;
  };
  const check = async (expression) => {
    try { return await until(() => js(expression), expression); }
    catch (error) {
      throw new Error(`${error.message}\n${await js('location.pathname + " " + document.body.innerText.slice(-1400)')}\n${errors.join('\n')}`);
    }
  };
  const hasText = async (value) => {
    try { await check(`document.body.innerText.toLowerCase().includes(${JSON.stringify(value.toLowerCase())})`); }
    catch (error) { throw new Error(`${error.message}\n${await js('location.pathname + " " + document.body.innerText.slice(0, 700)')}\n${errors.join('\n')}`); }
  };
  const click = (selector) => check(`(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el => el.getClientRects().length);
    if (!element || element.disabled) return false;
    element.focus({ preventScroll: true });
    element.click();
    return true;
  })()`);
  const button = (value) => check(`(() => { const element = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.textContent.trim().startsWith(${JSON.stringify(value)})); if (!element || element.disabled) return false; element.click(); return true; })()`);
  const fill = (selector, value) => check(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return false;
    const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, ${JSON.stringify(value)});
    element.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  const open = (path) => cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}${path}` });
  const size = (width) => cdp('Emulation.setDeviceMetricsOverride', { width, height: 850, deviceScaleFactor: 1, mobile: false });
  const widths = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
  const noOverflow = async (label) => {
    for (const width of widths) {
      await size(width);
      await delay(80);
      const layout = await js('JSON.stringify({ width: innerWidth, scroll: document.documentElement.scrollWidth })');
      assert.equal(await js('document.documentElement.scrollWidth <= innerWidth + 1'), true, `${label} at ${width}px: ${layout}`);
    }
  };
  const escape = () => cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  const section = async (name) => {
    if (await js('innerWidth <= 880')) await click('[aria-label="Open admin navigation"]');
    await click(`.admin-sidebar-nav button[aria-label="${name}"]`);
  };
  const screenshot = async (name) => {
    if (!process.env.TRAVAI_SCREENSHOTS) return;
    await mkdir(process.env.TRAVAI_SCREENSHOTS, { recursive: true });
    await delay(280);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    await writeFile(join(process.env.TRAVAI_SCREENSHOTS, `${name}.png`), Buffer.from(data, 'base64'));
  };
  await cdp('Runtime.enable');
  await size(390);
  await open('/');
  await check('!!document.querySelector("dialog[open]")');
  await click('[aria-label="Close welcome"]');
  await check('!!document.querySelector(".experience-announcement")');
  console.log('Smoke: onboarding and tour passed');
  await button('Take a Tour');
  await hasText('Search across TravAI');
  await check('!!document.querySelector(".tour-spotlight") && !!document.querySelector(".spotlight-results [role=option]")');
  const tourFrame = async (number) => {
    await hasText(`Step ${number} of 6`);
    const targets = ['search-dialog', 'destination-filters', 'destination-summary', 'journal-filters', null, 'admin-demo-link'];
    const selector = number === 5 ? '.planner-form .form-actions' : `[data-tour="${targets[number - 1]}"]`;
    for (const [width, theme] of [[320, 'light'], [768, 'light'], [1440, 'dark']]) {
      await size(width);
      await js(`document.documentElement.dataset.theme = "${theme}"; true`);
      await check(`(() => {
        const cards = document.querySelectorAll(".tour-card");
        const frame = document.querySelector(".tour-spotlight");
        if (cards.length !== 1 || !frame) return false;
        const card = cards[0].getBoundingClientRect();
        const target = frame.getBoundingClientRect();
        const feature = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();
        if (!feature || Math.abs(target.left - Math.max(8, feature.left - 6)) > 2) return false;
        const overlaps = card.left < target.right && card.right > target.left && card.top < target.bottom && card.bottom > target.top;
        const surface = "${theme}" === "dark" ? "rgb(36, 38, 40)" : "rgb(250, 249, 246)";
        return getComputedStyle(cards[0]).backgroundColor === surface &&
          getComputedStyle(document.querySelector(".experience-announcement")).backgroundColor === surface &&
          card.left >= 16 && card.right <= innerWidth - 16 && card.top >= 16 && card.bottom <= innerHeight - 16 &&
          !overlaps && document.elementFromPoint(card.left + 22, card.top + 22)?.closest(".tour-card") === cards[0];
      })()`);
    }
    await screenshot(`tour-step-${number}`);
  };
  await tourFrame(1);
  await click('.spotlight-results [role=option]');
  await check('location.pathname === "/destinations/manali" && !document.querySelector(".spotlight-backdrop")');
  await button('Next');
  await check('location.pathname === "/explore" && !!document.querySelector(".tour-spotlight")');
  await tourFrame(2);
  for (const [number, path] of [[3, '/destinations/manali'], [4, '/blogs'], [5, '/planner'], [6, '/about']]) {
    await button('Next');
    await check(`location.pathname === "${path}" && !document.querySelector(".spotlight-backdrop")`);
    await tourFrame(number);
  }
  await button('Explore TravAI');
  await check('location.pathname === "/" && !document.querySelector(".tour-card") && !!document.querySelector(".experience-announcement")');
  await button('Take a Tour');
  await hasText('Search across TravAI');
  for (let number = 2; number <= 6; number++) {
    await button('Next');
    await hasText(`Step ${number} of 6`);
  }
  await click('.tour-action[href="/admin/demo"]');
  await check('location.pathname === "/admin/demo" && !document.querySelector(".tour-card")');
  await open('/');
  await button('Take a Tour');
  await hasText('Search across TravAI');
  await button('Next');
  await check('location.pathname === "/explore"');
  await click('[aria-label="Previous step"]');
  await check('location.pathname === "/"');
  await button('Skip tour');
  await check('!document.querySelector(".tour-card, .spotlight-backdrop")');
  await check('!!document.querySelector(".experience-announcement")');
  await button('Take a Tour');
  await check('!!document.querySelector(".spotlight-backdrop--guided")');
  await escape();
  await check('!document.querySelector(".tour-card, .spotlight-backdrop")');
  console.log('Smoke: all six tour steps, themes, and route transitions passed');
  await hasText('Product Tour');
  await size(320);
  await click('[aria-label="Open navigation"]');
  await check('document.querySelector(".drawer-links a[href=\'/explore\']")?.textContent.includes("Explore Destinations")');
  await check('document.querySelector(".drawer-inner").scrollWidth <= document.querySelector(".drawer-inner").clientWidth + 1');
  await escape();
  await check('!document.querySelector(".navigation-drawer") && document.activeElement.getAttribute("aria-label") === "Open navigation"');
  await click('[aria-label="Open search"]');
  await check('document.activeElement.getAttribute("aria-label") === "Search TravAI"');
  await escape();
  await check('!document.querySelector(".spotlight-backdrop")');
  await noOverflow('public homepage');
  console.log('Smoke: public navigation and responsive layout passed');
  await size(390);
  await click('[data-tour="floating-ai"]');
  await button('Where should I travel');
  await click('[aria-label="Send question"]');
  await hasText('Fixture travel advice');
  await click('[aria-label="Minimize assistant"]');
  await click('main .hero a[href="/explore"]');
  await check('location.pathname === "/explore"');
  await click('[data-tour="floating-ai"]');
  await hasText('Fixture travel advice');
  await click('[aria-label="Plan a trip"]');
  await fill('.copilot-plan input', 'Delhi');
  await button('Generate itinerary');
  await hasText('Fixture plan summary');
  await button('Open Full Plan');
  await check('location.pathname === "/planner/results"');
  await hasText('Explore the bay');
  console.log('Smoke: assistant and planner handoff passed');
  await open('/admin/demo');
  await hasText('Demo Mode');
  await section('Destinations');
  await hasText('Juniper Bay');
  await click('[aria-label="Edit Juniper Bay"]');
  await click('.editor-sections button:nth-child(3)');
  await button('Add Attraction');
  await fill('.visual-record input', 'Juniper lighthouse');
  await button('Add Tip');
  await fill('[aria-label="Tip 1"]', 'Go in daylight');
  await noOverflow('attraction editor');
  await size(1280);
  await screenshot('destination-editor');
  await click('.editor-sections button:nth-child(4)');
  await button('Add Hotel');
  await fill('.visual-record input', 'Sample inn');
  await click('.editor-sections button:nth-child(5)');
  await button('Add Transport option');
  await fill('.visual-record input', 'Sample bus');
  await click('.editor-sections button:nth-child(6)');
  await button('Add video');
  await fill('[aria-label="Video URL 1"]', 'https://youtu.be/abcdefghijk');
  await click('.editor-sections button:nth-child(2)');
  await button('Add image URL');
  await fill('[aria-label="Photo URL 1"]', 'https://example.test/sample.jpg');
  await button('Save changes');
  await hasText('Destination updated.');
  await click('[aria-label="Edit Juniper Bay"]');
  await click('.editor-sections button:nth-child(3)');
  await check('document.querySelector("[aria-label=\'Tip 1\']").value === "Go in daylight"');
  await click('[aria-label="Back to destinations"]');
  await button('Add Destination');
  await fill('#destination-editor label:nth-child(1) input', 'Sample Valley');
  await fill('#destination-editor label:nth-child(2) input', 'Aster Coast');
  await fill('#destination-editor textarea', 'A fictional test destination.');
  await button('Create destination');
  await hasText('Sample Valley');
  await js('window.confirm = () => true; true');
  await click('[aria-label="Delete Sample Valley"]');
  await hasText('Sample Valley deleted.');
  await screenshot('admin-destination-list');
  console.log('Smoke: admin demo destination simulation passed');
  await section('Articles');
  await fill('input[name="title"]', 'Temporary sample guide');
  await button('Save article');
  await hasText('Temporary sample guide');
  await section('Users');
  await js('window.confirm = () => true; true');
  await button('Suspend');
  await hasText('suspended');
  await section('States');
  await hasText('Aster Coast');
  await button('Admin Tour');
  await hasText('Dashboard overview');
  await click('[aria-label="Close tour"]');
  await section('Destinations');
  await noOverflow('admin table');
  assert.equal(adminCalls, 0, 'the demo did not call the protected API');
  console.log('Smoke: admin demo isolation passed');
  await open('/admin/demo');
  await section('Articles');
  await hasText('A weekend in Juniper Bay');
  assert.equal(await js('document.body.innerText.includes("Temporary sample guide")'), false);
  await open('/admin');
  await check('location.pathname === "/login"');
  await fill('input[type="email"]', 'fixture@example.test');
  await fill('input[type="password"]', 'fixture-password');
  await button('Log in');
  await check('location.pathname === "/"');
  await js('localStorage.setItem("travai-user", JSON.stringify({role:"admin"})); true');
  await open('/admin');
  await check('location.pathname === "/" && !!document.querySelector("[aria-label=\'Account options\']")');
  assert.equal(await js('!!document.querySelector(".nav-links a[href=\'/admin\']")'), false);
  accountRole = 'admin';
  await open('/admin');
  await hasText('Admin Overview');
  await check('!document.querySelector(".site-header") && !!document.querySelector(".cms-header")');
  await click('[aria-label="Collapse sidebar"]');
  await check('!!document.querySelector(".cms-collapsed")');
  await open('/');
  await check('!!document.querySelector(".nav-links a[href=\'/admin\']")');
  await size(390);
  await click('[aria-label="Open navigation"]');
  await check('!!document.querySelector("dialog a[href=\'/admin\']")');
  await screenshot('mobile-navigation');
  await escape();
  await click('[aria-label="Account options"]');
  await hasText('Administrator');
  await hasText('Admin Dashboard');
  await click('.account-options a[href="/profile"]');
  await hasText('Personal information');
  await fill('input[autocomplete="name"]', 'Ramu Fixture');
  await button('Save profile');
  await hasText('Profile saved.');
  await open('/profile');
  await hasText('Personal information');
  await check('document.querySelector("input[autocomplete=name]").value === "Ramu Fixture"');
  await noOverflow('profile');
  await open('/settings');
  await hasText('Appearance');
  await click('input[name="theme"][value="light"]');
  await check('document.documentElement.dataset.themePreference === "light"');
  await click('input[name="theme"][value="dark"]');
  await check('document.documentElement.dataset.themePreference === "dark"');
  assert.deepEqual(errors, []);
  await noOverflow('settings');
  console.log('Chrome smoke passed: mobile navigation, onboarding, assistant, profile, theme settings, visual admin CRUD and demo isolation at nine viewport widths.');
} finally {
  ws?.close();
  browser.kill();
  server.close();
}
