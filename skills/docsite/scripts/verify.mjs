// Checks a docsite. Static part: ids, internal references, declared sources, external resources.
// Visual part, only with Playwright: light, dark, theme toggle, 375 px, no JavaScript, print.
// Usage: node verify.mjs <page.html> [captures-folder] [--root DIR] [--static]
// Exit: 0 every check that ran passed, 1 problems found, 2 wrong usage.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function usage(message) {
  if (message) console.error(message);
  console.error('Usage: node verify.mjs <page.html> [captures-folder] [--root DIR] [--static]');
  process.exit(2);
}

const args = process.argv.slice(2);
const positional = [];
let root = null;
let staticOnly = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--static') staticOnly = true;
  else if (args[i] === '--root') { root = args[++i]; if (!root) usage('--root needs a folder'); }
  else if (args[i].startsWith('--')) usage(`unknown option: ${args[i]}`);
  else positional.push(args[i]);
}
if (positional.length < 1 || positional.length > 2) usage();
const page = resolve(positional[0]);
let html;
try { html = readFileSync(page, 'utf8'); } catch (e) { usage(`cannot read ${page}: ${e.code}`); }
if (root !== null && !(existsSync(root) && statSync(root).isDirectory())) usage(`--root is not a folder: ${root}`);

// ---- static ----

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, hex, dec, name) =>
  name ? NAMED[name.toLowerCase()] : String.fromCodePoint(Math.min(parseInt(hex ?? dec, hex ? 16 : 10), 0x10ffff)));
const unquote = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// Start tags with their attributes, and the text of <style>. Comments and script text are skipped.
function parse(source) {
  const tags = [];
  const styles = [];
  const token = /<!--[\s\S]*?(?:-->|$)|<([a-z][^\s/>]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  const lineAt = (index) => source.slice(0, index).split('\n').length;
  let m;
  while ((m = token.exec(source))) {
    if (!m[1]) continue;
    const name = m[1].toLowerCase();
    const attrs = [];
    for (const a of m[2].matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      attrs.push([a[1].toLowerCase(), decode(a[2] ?? a[3] ?? a[4] ?? '')]);
    }
    tags.push({ name, attrs, line: lineAt(m.index) });
    if (['script', 'style', 'textarea'].includes(name)) {
      const start = token.lastIndex;
      const close = new RegExp(`</${name}[\\s/>]`, 'gi');
      close.lastIndex = start;
      const end = close.exec(source)?.index ?? source.length;
      if (name === 'style') styles.push({ css: source.slice(start, end), line: lineAt(start) });
      token.lastIndex = end;
    }
  }
  return { tags, styles };
}

const ID_LISTS = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for', 'headers'];
const LOADS = {
  script: ['src', 'href', 'xlink:href'], img: ['src', 'srcset'], source: ['src', 'srcset'], iframe: ['src'], embed: ['src'],
  object: ['data'], video: ['src', 'poster'], audio: ['src'], track: ['src'], input: ['src'],
  image: ['href', 'xlink:href'], use: ['href', 'xlink:href'], feimage: ['href', 'xlink:href'],
};
const LINK_LOADS = /\b(stylesheet|icon|preload|modulepreload|prefetch|manifest|apple-touch-icon)\b/i;
const inline = (url) => url === '' || url.startsWith('#') || /^(data|about):/i.test(url);

function cssUrls(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const urls = [];
  for (const m of clean.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi)) {
    urls.push({ url: (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]).trim(), offset: clean.slice(0, m.index).split('\n').length - 1 });
  }
  return urls;
}

function projectRoot() {
  if (root !== null) return resolve(root);
  for (let dir = dirname(page); ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir;
    if (dir === dirname(dir)) return dirname(page);
  }
}

function sourceProblem(source, base) {
  if (/^([/~\\]|[a-z]:)/i.test(source) || source.includes('\\') || source.split('/').some((p) => p === '.' || p === '..')) {
    return 'not a path relative to the project root';
  }
  const target = join(base, source);
  if (!existsSync(target)) return `not found in ${base}`;
  const folder = statSync(target).isDirectory();
  if (folder && !source.endsWith('/')) return 'is a folder: end it with /';
  return null;
}

function staticProblems() {
  const { tags, styles } = parse(html);
  const problems = [];
  const ids = new Map();
  const refs = [];
  const add = (line, text) => problems.push({ line, text });
  const external = (line, where, url) => { if (!inline(url)) add(line, `external resource in ${where}: ${url}`); };

  for (const { name, attrs, line } of tags) {
    const rel = attrs.find(([a]) => a === 'rel')?.[1] ?? '';
    for (const [attr, value] of attrs) {
      if (attr === 'id') {
        if (!value || /\s/.test(value)) add(line, `invalid id "${value}"`);
        else if (ids.has(value)) add(line, `duplicate id "${value}" (first on line ${ids.get(value)})`);
        else ids.set(value, line);
      } else if ((attr === 'href' || attr === 'xlink:href') && value.length > 1 && value.startsWith('#')) {
        refs.push({ line, attr, id: unquote(value.slice(1)), top: name === 'a' });
      } else if (ID_LISTS.includes(attr)) {
        for (const id of value.split(/\s+/).filter(Boolean)) refs.push({ line, attr, id });
      } else if (attr === 'data-fontes') {
        const base = projectRoot();
        for (const source of value.split(/\s+/).filter(Boolean)) {
          const problem = sourceProblem(source, base);
          if (problem) add(line, `source "${source}": ${problem}`);
        }
      }
      if (/url\(/i.test(value) && !['content', 'alt', 'title'].includes(attr) && !attr.startsWith('data-') && !attr.startsWith('aria-')) {
        for (const { url } of cssUrls(value)) {
          if (url.startsWith('#')) refs.push({ line, attr, id: unquote(url.slice(1)) });
          else external(line, attr, url);
        }
      }
      if (LOADS[name]?.includes(attr) || (name === 'link' && attr === 'href' && LINK_LOADS.test(rel))) {
        const urls = attr === 'srcset' && !/^\s*data:/i.test(value) ? value.split(',').map((c) => c.trim().split(/\s+/)[0]) : [value.trim()];
        for (const url of urls) external(line, `${name} ${attr}`, url);
      }
    }
  }
  for (const { css, line } of styles) {
    for (const { url, offset } of cssUrls(css)) {
      if (url.startsWith('#')) refs.push({ line: line + offset, attr: 'style', id: unquote(url.slice(1)) });
      else external(line + offset, 'style', url);
    }
  }
  for (const { line, attr, id, top } of refs) {
    if (!ids.has(id) && !(top && id.toLowerCase() === 'top')) add(line, `${attr} points to a missing id "${id}"`);
  }
  if (!tags.some((t) => t.name === 'html' && t.attrs.some(([a, v]) => a === 'lang' && v.trim()))) add(1, 'html has no lang');
  return problems.sort((a, b) => a.line - b.line).map((p) => `line ${p.line}: ${p.text}`);
}

// ---- visual ----

function loadChromium() {
  const find = (base) => {
    const req = createRequire(base);
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      try { const { chromium } = req(name); if (chromium) return chromium; } catch {}
    }
    return null;
  };
  const local = find(join(process.cwd(), 'noop.js')) ?? find(page) ?? find(import.meta.url);
  if (local) return local;
  try {
    // npm is a .cmd on Windows, which only starts through a shell. The command is fixed text.
    const global = execFileSync('npm root -g', { shell: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 }).trim();
    return global ? find(join(global, 'noop.js')) : null;
  } catch { return null; }
}

async function launch(chromium) {
  let first;
  for (const options of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { return await chromium.launch(options); } catch (e) { first ??= e; }
  }
  throw first;
}

async function visualReport(browser, out) {
  const url = pathToFileURL(page).href;
  const report = {};
  const desktop = { width: 1200, height: 900 };

  async function check(name, options, act) {
    const context = await browser.newContext(options);
    const problems = [];
    try {
      const tab = await context.newPage();
      tab.setDefaultTimeout(10000);
      tab.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
      tab.on('request', (r) => { if (!/^(data|blob|about):/.test(r.url()) && r.url().split('#')[0] !== url) problems.push(`external request: ${r.url()}`); });
      await tab.goto(url);
      if (act) problems.push(...await act(tab));
      const { scroll, width, outside } = await tab.evaluate(() => {
        const width = document.documentElement.clientWidth;
        return {
          scroll: document.documentElement.scrollWidth, width,
          outside: [...document.querySelectorAll('body *')]
            .filter((el) => !el.closest('.scroll') && el.getBoundingClientRect().right > width + 1)
            .slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.getAttribute('class') ? `.${el.getAttribute('class')}` : '')),
        };
      });
      if (scroll > width) problems.push(`horizontal scroll: ${scroll} > ${width}`);
      if (outside.length) problems.push(`outside the screen: ${outside.join(', ')}`);
      await tab.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    } catch (e) {
      problems.push(`check failed: ${e.message.split('\n')[0]}`);
    }
    await context.close();
    report[name] = problems;
  }

  const background = (tab) => tab.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const toggle = async (tab) => {
    if (!await tab.locator('#theme').count()) return ['no #theme button'];
    const before = await background(tab);
    await tab.click('#theme');
    return await background(tab) === before ? ['the #theme button does not change the background'] : [];
  };
  const print = async (tab) => {
    const problems = [];
    await tab.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await tab.emulateMedia({ media: 'print', colorScheme: 'dark' });
    await tab.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const state = await tab.evaluate(() => {
      const [r, g, b, a = 1] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
      return {
        dark: a > 0 && (r + g + b) / 3 < 200,
        visible: ['nav', '.toolbar', '.tools', '.cmd-tabs', '.copy', '.controls']
          .filter((s) => [...document.querySelectorAll(s)].some((el) => el.getClientRects().length > 0)),
        closed: [...document.querySelectorAll('details')].filter((d) => !d.open).length,
      };
    });
    if (state.dark) problems.push('prints dark from the dark theme');
    if (state.visible.length) problems.push(`visible in print: ${state.visible.join(', ')}`);
    if (state.closed) problems.push(`${state.closed} details closed in print`);
    return problems;
  };

  await check('light', { viewport: desktop, colorScheme: 'light' });
  await check('dark', { viewport: desktop, colorScheme: 'dark' });
  await check('theme-toggle', { viewport: desktop, colorScheme: 'light' }, toggle);
  await check('width-375', { viewport: { width: 375, height: 800 }, colorScheme: 'light' });
  await check('no-js', { viewport: desktop, colorScheme: 'light', javaScriptEnabled: false });
  // A4 at 96 dpi, less the browser's default margins of about 1 cm.
  await check('print', { viewport: { width: 718, height: 1047 }, colorScheme: 'dark' }, print);
  return report;
}

// ---- run ----

let failed = false;
const show = (name, problems) => {
  if (!problems.length) return console.log(`${name}: ok`);
  failed = true;
  console.log(`${name}: ${problems.length} problem(s)`);
  for (const p of problems) console.log(`  ${p}`);
};

show('static', staticProblems());

let browser = null;
let reason = '--static';
if (!staticOnly) {
  const chromium = loadChromium();
  if (!chromium) reason = 'Playwright not found here or globally';
  else try { browser = await launch(chromium); } catch (e) { reason = `no browser could start: ${e.message.split('\n')[0]}`; }
}
if (browser) {
  try {
    const out = positional[1] ? resolve(positional[1]) : mkdtempSync(join(tmpdir(), 'docsite-'));
    mkdirSync(out, { recursive: true });
    for (const [name, problems] of Object.entries(await visualReport(browser, out))) show(`visual ${name}`, problems);
    console.log(`visual: ran; look at the captures in ${out}`);
  } finally { await browser.close(); }
} else {
  console.log(`visual: not run (${reason}); the page is not visually verified`);
}
process.exitCode = failed ? 1 : 0;
