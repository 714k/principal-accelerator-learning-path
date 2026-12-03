import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse, type DefaultTreeAdapterTypes } from 'parse5';
import { assertS007HtmlPair, renderS007Html } from '../tooling/pa-s007-html.ts';
import { expandSessionComponents } from '../tooling/render.ts';
import { sessionContractViolations, sessionPairViolations } from '../tooling/session-contract.ts';

type Node = DefaultTreeAdapterTypes.Node;

function textNodes(node: Node, omit = false): string[] {
  if ('tagName' in node && ['head', 'script', 'style'].includes(node.tagName)) omit = true;
  if (
    'tagName' in node &&
    node.attrs.some((attribute) => attribute.name === 'id' && attribute.value === 'structure')
  )
    omit = true;
  if (node.nodeName === '#text' && 'value' in node && !omit) {
    const value = node.value.replace(/\s+/g, ' ').trim();
    return value.length > 20 && !/^\d+\.\s/.test(value) ? [value] : [];
  }
  return 'childNodes' in node ? node.childNodes.flatMap((child) => textNodes(child, omit)) : [];
}

const sources = {
  es: readFileSync(new URL('../../session-inputs/PA-S007-ES.html', import.meta.url), 'utf8'),
  en: readFileSync(
    new URL('../content/canonical/PA-S007-session-en.html', import.meta.url),
    'utf8',
  ),
};
const canonicalEs = readFileSync(
  new URL('../content/canonical/PA-S007-session-es.html', import.meta.url),
  'utf8',
);

test('PA-S007 preserves supplied Spanish prose and code in declarative components', () => {
  const authored = textNodes(parse(sources.es));
  const normalized = textNodes(parse(expandSessionComponents(canonicalEs))).join(' ');
  assert.ok(authored.length > 500);
  for (const passage of authored)
    assert.ok(normalized.includes(passage), `Missing supplied passage: ${passage.slice(0, 100)}`);
  assert.doesNotMatch(canonicalEs, /<script\b|<style\b/);
});

test('PA-S007 renders an accessible bilingual pair with matched study controls', () => {
  assertS007HtmlPair(canonicalEs, sources.en);
  const rendered = {
    es: renderS007Html(canonicalEs, 'es', '/'),
    en: renderS007Html(sources.en, 'en', '/'),
  };
  for (const lang of ['es', 'en'] as const) {
    assert.deepEqual(sessionContractViolations(rendered[lang], 'PA-S007', lang), []);
    assert.equal((rendered[lang].match(/data-widget="/g) ?? []).length, 19);
    assert.match(rendered[lang], /id="global-studio"/);
    assert.match(rendered[lang], /<ul class="success-study-list">/);
  }
  assert.deepEqual(sessionPairViolations(rendered.es, rendered.en, 'PA-S007'), []);
});
