import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import { assertS004HtmlPair, renderS004Html } from '../tooling/pa-s004-html.ts';
import { expandSessionComponents } from '../tooling/render.ts';

const input = readFileSync('session-inputs/PA-S004-ES-rev4.html', 'utf8');
const spanish = readFileSync('site/content/canonical/PA-S004-session-es.html', 'utf8');
const english = readFileSync('site/content/canonical/PA-S004-session-en.html', 'utf8');

test('PA-S004 keeps the learner source and both locales in structural parity', () => {
  const elements = (node: {
    childNodes: DefaultTreeAdapterTypes.ChildNode[];
  }): DefaultTreeAdapterTypes.Element[] =>
    node.childNodes.flatMap((child) => ('tagName' in child ? [child, ...elements(child)] : []));
  const content = (node: DefaultTreeAdapterTypes.Node): string =>
    node.nodeName === '#text' && 'value' in node
      ? node.value
      : 'childNodes' in node
        ? node.childNodes.map(content).join('')
        : '';
  const attribute = (node: DefaultTreeAdapterTypes.Element, name: string): string | undefined =>
    node.attrs.find((entry) => entry.name === name)?.value;
  const capture = (html: string, tag: string, name?: string) =>
    elements(parseFragment(html))
      .filter((node) => node.tagName === tag && (!name || attribute(node, name) !== undefined))
      .map((node) => (name ? attribute(node, name) : content(node)));
  const expandedSpanish = expandSessionComponents(spanish);
  assert.deepEqual(capture(expandedSpanish, 'code'), capture(input, 'code'));
  assert.deepEqual(
    capture(expandedSpanish, 'a', 'href').filter((href) => href?.startsWith('http')),
    capture(input, 'a', 'href').filter((href) => href?.startsWith('http')),
  );
  assert.deepEqual(
    capture(expandedSpanish, 'div', 'data-items'),
    capture(input, 'div', 'data-items'),
  );
  assert.equal(capture(expandedSpanish, 'div', 'data-widget').length, 31);
  assert.equal(capture(expandedSpanish, 'div', 'data-concept-id').length, 44);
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
