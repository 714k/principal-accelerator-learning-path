import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { assertS004HtmlPair, renderS004Html } from '../tooling/pa-s004-html.ts';

const input = readFileSync('session-inputs/PA-S004-ES-rev4.html', 'utf8');
const spanish = readFileSync('site/content/canonical/PA-S004-session-es.html', 'utf8');
const english = readFileSync('site/content/canonical/PA-S004-session-en.html', 'utf8');

test('PA-S004 keeps the learner source and both locales in structural parity', () => {
  const capture = (html: string, pattern: RegExp) =>
    [...html.matchAll(pattern)].map((match) => match[1]);
  assert.deepEqual(
    capture(spanish, /<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g),
    capture(input, /<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g),
  );
  assert.deepEqual(
    capture(spanish, /href="(https?:[^"]+)"/g),
    capture(input, /href="(https?:[^"]+)"/g),
  );
  assert.deepEqual(
    capture(spanish, /data-items='([^']+)'/g),
    capture(input, /data-items='([^']+)'/g),
  );
  assert.equal(capture(spanish, /data-widget="([^"]+)"/g).length, 31);
  assert.equal(capture(spanish, /data-concept-id="([^"]+)"/g).length, 44);
  assertS004HtmlPair(spanish, english);
  for (const [source, lang] of [
    [spanish, 'es'],
    [english, 'en'],
  ] as const) {
    const page = renderS004Html(source, lang, '/');
    assert.match(page, /<main id="main-content"/);
    assert.match(page, /assets\/session-ui\.css/);
    assert.match(page, /assets\/session-ui\.js/);
    assert.match(page, /href="#subtopic-7"/);
    assert.match(page, /data-relations=/);
  }
});
