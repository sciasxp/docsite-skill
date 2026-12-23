// The checker's visual part. Needs Playwright and a browser; without them these tests fail, they do not skip.
// Run from a folder where the playwright package resolves: node --test <repo>/tests/visual.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'docsite');
const TEMPLATE = readFileSync(join(SKILL, 'assets', 'template.html'), 'utf8').replace(/ data-fontes="[^"]*"/, '');

function run(t, html) {
  const dir = mkdtempSync(join(tmpdir(), 'docsite test '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'page.html'), html);
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'verify.mjs'), join(dir, 'page.html'), join(dir, 'shots')], { encoding: 'utf8' });
  const out = r.stdout + r.stderr;
  assert.match(out, /visual: ran/, out);
  return { code: r.status, out, dir };
}
const swap = (from, to) => { assert.ok(TEMPLATE.includes(from), from); return TEMPLATE.replace(from, to); };

test('the template passes and leaves six captures', (t) => {
  const { code, out, dir } = run(t, TEMPLATE);
  assert.equal(code, 0, out);
  for (const n of ['light', 'dark', 'theme-toggle', 'width-375', 'no-js', 'print']) assert.ok(existsSync(join(dir, 'shots', `${n}.png`)), n);
});

test('a wide block, a script error and a missing theme button are reported', (t) => {
  const { code, out } = run(t, '<!doctype html><html lang="en"><body><div style="width:700px">wide</div><script>throw new Error("boom")</script></body></html>');
  assert.equal(code, 1);
  assert.match(out, /visual width-375: \d+ problem[^]*horizontal scroll/);
  assert.match(out, /script error: boom/);
  assert.match(out, /no #theme button/);
  assert.match(out, /visual no-js: ok/);
});

test('a folder tree in pre.tree scrolls inside its box at 375 px', (t) => {
  const tree = `<section class="read"><div class="scroll"><pre class="tree">${'folder/'.repeat(20)}</pre></div></section>`;
  const { code, out } = run(t, swap('</main>', `${tree}</main>`));
  assert.equal(code, 0, out);
});

test('print problems are reported: dark page, visible toolbar, closed details', (t) => {
  const dark = run(t, swap(' :root[data-theme],:root:not([data-theme]){--bg:#fff', ' :root{--bg:#fff'));
  assert.match(dark.out, /prints dark from the dark theme/);
  const toolbar = run(t, swap('.toolbar,.tools,nav,.cmd-tabs', '.tools,nav,.cmd-tabs'));
  assert.match(toolbar.out, /visible in print: \.toolbar/);
  const closed = run(t, swap("'beforeprint'", "'nothing'").replace('</main>', '<details><summary>a</summary>b</details></main>'));
  assert.match(closed.out, /1 details closed in print/);
});

test('a wide table fits the printed page, and one that does not is reported', (t) => {
  const row = (tag) => `<tr>${`<${tag}><code>module/${'LongIdentifier'.repeat(2)}</code></${tag}>`.repeat(5)}</tr>`;
  const table = `<div class="scroll"><table><thead>${row('th')}</thead><tbody>${row('td')}</tbody></table></div>`;
  const page = swap('</main>', `${table}</main>`);
  const fits = run(t, page);
  assert.equal(fits.code, 0, fits.out);
  const rule = /^ table\{min-width:0.*\n/m;
  assert.match(page, rule);
  assert.match(run(t, page.replace(rule, '')).out, /visual print: \d+ problem[^]*horizontal scroll/);
});
