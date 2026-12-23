// The checker's static part, and the skill's independence. No dependency: node --test tests/static.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'docsite');
const VERIFY = join(SKILL, 'scripts', 'verify.mjs');
const TEMPLATE = readFileSync(join(SKILL, 'assets', 'template.html'), 'utf8');

function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), 'docsite test '));   // a space in the path, on purpose
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function run(...args) {
  const r = spawnSync(process.execPath, [VERIFY, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function check(t, body, lang = ' lang="en"') {
  const file = join(folder(t), 'page.html');
  writeFileSync(file, `<!doctype html><html${lang}><body>\n${body}\n</body></html>`);
  return run(file, '--static');
}

test('a later target, an encoded anchor, an external link and script text are fine', (t) => {
  const r = check(t, `<a href="#a%C3%A7%C3%A3o">Go</a><section id="ação"></section><a href="#">Top</a><a href="#top">Top</a>
    <a href="https://example.org/#x">Source</a><script>const s = '<i id="ação"><img src="http://x/y.png">';</script>
    <!-- <img src="http://x/y.png"> --><img alt="a > b" src="data:image/png;base64,AA=="><p title="url(x.png)">x</p>`);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /static: ok/);
  assert.match(r.out, /visual: not run \(--static\)/);
});

test('broken references name their line', (t) => {
  const r = check(t, `<nav><a href="#steps">Go</a></nav>
<svg aria-labelledby="title summary"><title id="title">Flow</title>
<path marker-end="url(#arrow)"/></svg>
<p id="title">Again</p>
<p id="two words"></p>`);
  assert.equal(r.code, 1);
  for (const [line, text] of [[2, 'steps'], [3, 'summary'], [4, 'arrow'], [5, 'duplicate id "title"'], [6, 'invalid id "two words"']]) {
    assert.match(r.out, new RegExp(`line ${line}: .*${text}`), r.out);
  }
  assert.match(r.out, /static: 5 problem/);
});

test('anything loaded from outside the file is reported', (t) => {
  const r = check(t, `<link rel="stylesheet" href="site.css"><link rel="canonical" href="https://ok.example/">
<script src="https://cdn.example/a.js"></script>
<img srcset="data:image/png;base64,AA==">
<img srcset="a.png 1x, b.png 2x">
<style>
/* url(ignored.png) */
@import "fonts.css";
b{background:url('bg.png')}
</style>
<p style="background:url(p.png)"></p>`);
  for (const [line, url] of [[2, 'site.css'], [3, 'https://cdn.example/a.js'], [5, 'a.png'], [5, 'b.png'], [8, 'fonts.css'], [9, 'bg.png'], [11, 'p.png']]) {
    assert.ok(r.out.includes(`line ${line}: external resource`) && r.out.includes(`: ${url}\n`), `${url}\n${r.out}`);
  }
  assert.match(r.out, /static: 7 problem/, r.out);
});

test('a page without lang is reported', (t) => {
  assert.match(check(t, '<p>x</p>', '').out, /html has no lang/);
});

test('sources resolve from the page folder without git, from the git root with it, and from --root', (t) => {
  const dir = folder(t);
  const docs = join(dir, 'docs');
  mkdirSync(docs);
  mkdirSync(join(dir, 'examples'));
  writeFileSync(join(dir, 'guide.md'), '');
  const page = join(docs, 'page.html');
  writeFileSync(page, TEMPLATE.replace('PATH/TO/SOURCE.md FOLDER/OF/SOURCES/', 'guide.md examples/'));

  let r = run(page, '--static');
  assert.equal(r.code, 1, 'no git: the page folder is the root');
  assert.equal(run(page, '--static', '--root', dir).code, 0);
  mkdirSync(join(dir, '.git'));
  r = run(page, '--static');
  assert.equal(r.code, 0, r.out);

  writeFileSync(page, TEMPLATE.replace('PATH/TO/SOURCE.md FOLDER/OF/SOURCES/', 'gone.md examples ../guide.md /etc/ C:/x a\\b'));
  r = run(page, '--static');
  assert.match(r.out, /"gone.md": not found/);
  assert.match(r.out, /"examples": is a folder/);
  assert.equal(r.out.match(/not a path relative/g)?.length, 4, r.out);
});

test('the untouched template fails only on its placeholder sources', () => {
  const r = run(join(SKILL, 'assets', 'template.html'), '--static');
  assert.equal(r.code, 1);
  assert.match(r.out, /static: 2 problem/);
  assert.match(r.out, /PATH\/TO\/SOURCE.md/);
});

test('wrong usage exits 2', (t) => {
  for (const args of [[], ['nope.html'], ['a', 'b', 'c'], [VERIFY, '--nope'], [VERIFY, '--root'], [VERIFY, '--root', join(folder(t), 'gone')]]) {
    assert.equal(run(...args).code, 2, args.join(' '));
  }
});

// ---- independence ----

const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : n === '.DS_Store' ? [] : [p];
});

test('the skill names no other skill, agent, personal path or agent tool', () => {
  const banned = /humanizer|de-?slop|docsite-sync|craft-ui|architecture-review|impeccable|skillshare|claude|codex|gemini|opencode|subagent|sub-agent|AskUserQuestion|\/Users\/|\/home\/|~\/|knowledge-base/i;
  for (const file of files(SKILL)) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      assert.ok(!banned.test(line), `${relative(SKILL, file)}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
});

test('links stay inside the skill and exist; scripts import only Node itself', () => {
  for (const file of files(SKILL)) {
    const text = readFileSync(file, 'utf8');
    if (file.endsWith('.md')) {
      for (const [, link] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
        const target = resolve(dirname(file), link);
        assert.ok(!relative(SKILL, target).startsWith('..') && existsSync(target), `${relative(SKILL, file)} -> ${link}`);
      }
    }
    if (file.endsWith('.mjs')) {
      for (const [, name] of text.matchAll(/^import .* from '([^']+)'/gm)) assert.ok(name.startsWith('node:'), name);
    }
  }
});
