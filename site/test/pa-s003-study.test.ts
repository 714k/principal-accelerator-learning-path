import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderS003 } from '../tooling/pa-s003.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = (lang: 'es' | 'en') =>
  readFileSync(resolve(root, `site/content/canonical/PA-S003-theory-${lang}.md`), 'utf8');

test('PA-S003 exercises render as bilingual, reversible study checkboxes', () => {
  const expected = ['01', '02', '03', '04', '05'].map((number) => `PA-S003:exercise:${number}`);
  for (const lang of ['es', 'en'] as const) {
    const html = renderS003(source(lang), lang, '/');
    assert.deepEqual(
      [...html.matchAll(/data-study-id="([^"]+)"/g)].map((match) => match[1]),
      expected,
    );
    assert.equal((html.match(/<input type="checkbox"/g) ?? []).length, expected.length);
    assert.match(html, /<ul class="study-list"><li class="canonical-study-item">/);
  }
  const study = readFileSync(resolve(root, 'site/shared/assets/study.js'), 'utf8');
  assert.match(study, /firstId\?\.startsWith\('PA-S003:'\)\s*\?\s*'PA-S003'/);
});

test('PA-S003 keeps a populated bilingual table of contents and objective-first reading order', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderS003(source(lang), lang, '/');
    const toc =
      html.match(/<details class="toc" id="table-of-contents">[\s\S]*?<\/details>/)?.[0] ?? '';
    assert.equal((toc.match(/<li><a href="#s003-/g) ?? []).length, 5);
    for (const fragment of ['s003-2', 's003-9', 's003-10', 's003-15', 's003-16'])
      assert.match(html, new RegExp(`id="${fragment}"`));
    assert.ok(html.indexOf('class="session-objective-card"') < html.indexOf('class="synthesis"'));
    assert.match(
      html,
      lang === 'es'
        ? /<div class="session-objective-card"><h2>Objetivo<\/h2>/
        : /<div class="session-objective-card"><h2>Objective<\/h2>/,
    );
    assert.match(html, lang === 'es' ? /Tema principal: Arquitectura P0/ : /Main topic — P0/);
  }
});
