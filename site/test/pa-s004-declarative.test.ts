import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse, parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import { assertS004HtmlPair, renderS004Html } from '../tooling/pa-s004-html.ts';

const baseline = {
  es: {
    dom: '1d3f4ab0338fccb5ac682eaf11fdab71f7ad03f6f38562b72f7cb4a1d815b9b8',
    text: 'b5cfe425a6fd1ad070b1035116191ed7657ced2f024203171494754c58170ad3',
    ids: 'f2ac013da19346bf2ea947b8b8802a2d47da04a01d90f2cc89e90a9222a14df0',
    aria: '4f5109a19d56c5e6d396442012ba48890bfb1f4c5700c42c5f93fe1249a17988',
    code: '984e32162a1f5199f4ed06be1a97f4988ba92910ea61d638fbf469a402b80c07',
    pending: {
      exercises: 'ea0c1a3b1c4990d8fed31a06044034c0214e3051b55dd54eb1a2f80597c65a64',
      deliverables: '78fafad7d65bae002d31e5c613880fad85628b2a58354138ed18c902cf254abf',
      bridge: '28bfee5c9c231c398a55e5bc47c748d373545be14571fed96f078c9e25226428',
    },
  },
  en: {
    dom: '0cf902cdfc2486d81a3b58fe9c5c78960c4cabb4457d947b3cc6ff171d74d4cf',
    text: '3aaf0b081fed6c89e39151cf90ab50ab475352883d3e9ad03913a6bae2016750',
    ids: 'f2ac013da19346bf2ea947b8b8802a2d47da04a01d90f2cc89e90a9222a14df0',
    aria: '962a495b224b422046ce9fb2cb19eee35e8e6178b7f5ae509ae9cac51c786829',
    code: '8a9a7bc1d585a9e30c8ae9cf809751607714331bf02d70e4295837e80458a0a9',
    pending: {
      exercises: '253de9546ef843761f794e039a65356778f4b7f37ea1f53423a707256631ec15',
      deliverables: '9e26455d5bf52c726b245a506f73fe7b868402ede7010db1380a503bda45954b',
      bridge: '123ae1e1ef95bf4416406b0da39f625399715fe77ae784bc52798f4ce35e1bd7',
    },
  },
} as const;

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function elements(node: {
  childNodes: DefaultTreeAdapterTypes.ChildNode[];
}): DefaultTreeAdapterTypes.Element[] {
  return node.childNodes.flatMap((child) =>
    'tagName' in child ? [child, ...elements(child)] : [],
  );
}

function content(node: DefaultTreeAdapterTypes.Node): string {
  if (node.nodeName === '#text' && 'value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(content).join('') : '';
}

function domDigest(html: string): string {
  const signature: unknown[] = [];
  const walk = (node: DefaultTreeAdapterTypes.Node, depth: number): void => {
    if ('tagName' in node) {
      const attributes = node.attrs
        .map((attribute) => [attribute.name, attribute.value])
        .sort(([left], [right]) => left!.localeCompare(right!));
      const directText = node.childNodes
        .filter((child) => child.nodeName === '#text' && 'value' in child)
        .map((child) => ('value' in child ? child.value.replace(/\s+/g, ' ').trim() : ''))
        .filter(Boolean)
        .join('|');
      signature.push([depth, node.tagName, attributes, directText]);
    }
    if ('childNodes' in node) for (const child of node.childNodes) walk(child, depth + 1);
  };
  walk(parse(html), 0);
  return digest(JSON.stringify(signature));
}

const sources = {
  es: readFileSync(
    new URL('../content/canonical/PA-S004-session-es.html', import.meta.url),
    'utf8',
  ),
  en: readFileSync(
    new URL('../content/canonical/PA-S004-session-en.html', import.meta.url),
    'utf8',
  ),
};

test('PA-S004 declarative sources use the approved structure and preserve content', () => {
  assertS004HtmlPair(sources.es, sources.en);
  for (const lang of ['es', 'en'] as const) {
    const html = renderS004Html(sources[lang], lang, '/');
    assert.doesNotMatch(html, /<ui-[a-z]/);
    assert.equal(domDigest(html), baseline[lang].dom);
    const all = elements(parse(html));
    const main = all.find((element) => element.tagName === 'main');
    assert.ok(main);
    assert.equal(digest(content(main).replace(/\s/g, '')), baseline[lang].text);
    assert.equal(
      digest(
        JSON.stringify(
          all.flatMap((element) =>
            element.attrs
              .filter((attribute) => attribute.name === 'id')
              .map((attribute) => attribute.value),
          ),
        ),
      ),
      baseline[lang].ids,
    );
    assert.equal(
      digest(
        JSON.stringify(
          all.flatMap((element) =>
            element.attrs
              .filter((attribute) => attribute.name.startsWith('aria-'))
              .map((attribute) => [
                element.tagName,
                element.attrs.find((entry) => entry.name === 'id')?.value,
                attribute.name,
                attribute.value,
              ]),
          ),
        ),
      ),
      baseline[lang].aria,
    );
    const code = all.filter((element) => element.tagName === 'code').map(content);
    assert.equal(code.length, 24);
    assert.equal(digest(JSON.stringify(code)), baseline[lang].code);
  }
});

test('PA-S004 pending blocks keep their original bytes', () => {
  for (const lang of ['es', 'en'] as const) {
    const source = sources[lang];
    const sections = elements(parseFragment(source, { sourceCodeLocationInfo: true }));
    for (const [id, expected] of Object.entries(baseline[lang].pending)) {
      const section = sections.find(
        (element) =>
          element.tagName === 'section' &&
          element.attrs.some((attribute) => attribute.name === 'id' && attribute.value === id),
      );
      assert.ok(section?.sourceCodeLocation);
      assert.equal(
        digest(
          source.slice(
            section.sourceCodeLocation.startOffset,
            section.sourceCodeLocation.endOffset,
          ),
        ),
        expected,
      );
    }
  }
});
