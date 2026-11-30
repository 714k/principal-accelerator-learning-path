import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertS005HtmlPair, renderS005Html } from '../tooling/pa-s005-html.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = (lang: 'es' | 'en') =>
  readFileSync(resolve(root, `site/content/canonical/PA-S005-session-${lang}.html`), 'utf8');

test('PA-S005 replaces the previous chapter with the complete bilingual HTML handoff', () => {
  const spanish = source('es');
  const english = source('en');
  assertS005HtmlPair(spanish, english);
  const handoff = readFileSync(resolve(root, 'session-inputs/PA-S005-ES.html'), 'utf8');
  const widgetModels = (html: string) =>
    [...html.matchAll(/<script type="application\/json">([\s\S]*?)<\/script>/g)].map((match) =>
      JSON.parse(match[1]!),
    );
  assert.deepEqual(widgetModels(spanish), widgetModels(handoff));
  assert.equal(widgetModels(spanish).length, 29);
  const externalLinks = (html: string) =>
    [...html.matchAll(/<a\b[^>]*href="(https?:[^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(externalLinks(spanish), externalLinks(handoff));
  for (const lang of ['es', 'en'] as const) {
    const chapter = source(lang);
    const html = renderS005Html(chapter, lang, '/');
    for (const [, id, heading] of chapter.matchAll(
      /<section\b[^>]*id="([^"]+)"[^>]*aria-labelledby="([^"]+)"/g,
    )) {
      assert.ok(chapter.includes(`id="${heading}"`), `${lang}: ${id} is missing its heading`);
    }
    for (const [, id] of chapter.matchAll(/<a href="#([^"]+)"/g)) {
      assert.ok(chapter.includes(`id="${id}"`), `${lang}: broken fragment ${id}`);
    }
    assert.match(html, /<main id="main-content">/);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
    assert.match(html, /<nav aria-labelledby="toc-heading">/);
    assert.equal((html.match(/data-widget="/g) ?? []).length, 31);
    assert.equal((html.match(/data-concept(?:\s|=|>)/g) ?? []).length, 57);
    assert.equal((html.match(/data-study-id="/g) ?? []).length, 12);
    const studyIds = [...html.matchAll(/data-study-id="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(studyIds).size, studyIds.length);
    assert.match(html, /<ul class="success-study-list">/);
    assert.match(html, /data-widget="decision-matrix"/);
    assert.match(html, /class="decision-matrix-controls"/);
    assert.match(html, /class="session-table-scroll" tabindex="0"/);
    assert.doesNotMatch(html, /PA-S005-theory/);
  }
});
