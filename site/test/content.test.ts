import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPage, assertPair, validatePage } from '../tooling/content.ts';
import {
  assertCanonicalPair,
  renderCanonical,
  studyIds,
  CONCEPT_IDS,
  TOPIC_IDS,
  EXERCISE_IDS,
  CHECK_IDS,
  SUCCESS_IDS,
} from '../tooling/canonical.ts';
import { renderPage, home, sessionsIndex, projectsIndex } from '../tooling/render.ts';
import { assertS001HtmlPair, renderS001Html } from '../tooling/pa-s001-html.ts';
import { diagramMetadata } from '../tooling/diagrams.ts';
import { searchIndex } from '../tooling/search.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = (lang: 'es' | 'en') =>
  readFileSync(resolve(root, `site/content/canonical/PA-S001-theory-${lang}.md`), 'utf8');
const sourceHtml = (lang: 'es' | 'en') =>
  readFileSync(resolve(root, `site/content/canonical/PA-S001-session-${lang}.html`), 'utf8');
const siteCss =
  readFileSync(resolve(root, 'site/tooling/site.css'), 'utf8') +
  readFileSync(resolve(root, 'site/shared/assets/session-ui.css'), 'utf8');
const pages = {
  es: loadPage(resolve(root, 'site/es/sessions/PA-S001/page.json')),
  en: loadPage(resolve(root, 'site/en/sessions/PA-S001/page.json')),
};

test('canonical files retain learner supplied bytes and hashes', () => {
  assert.doesNotThrow(() => assertCanonicalPair(source('es'), source('en')));
  assert.throws(
    () => assertCanonicalPair(source('es').replace('Ingeniería', 'Ingenieria'), source('en')),
    /MISSING_CANONICAL_THEORY_PAYLOAD/,
  );
});

test('replacement PA-S001 preserves the supplied session and bilingual structure', () => {
  assert.doesNotThrow(() => assertS001HtmlPair(sourceHtml('es'), sourceHtml('en')));
  for (const lang of ['es', 'en'] as const) {
    const html = sourceHtml(lang);
    const rendered = renderS001Html(html, lang, '/');
    assert.equal((html.match(/<section\b/g) ?? []).length, 24);
    assert.equal((html.match(/data-widget="/g) ?? []).length, 28);
    assert.equal((html.match(/data-concept=""/g) ?? []).length, 53);
    assert.equal((html.match(/<svg\b/g) ?? []).length, 10);
    assert.equal((html.match(/<pre\b/g) ?? []).length, 11);
    assert.equal((html.match(/class="qa-disclosure"/g) ?? []).length, 37);
    assert.equal((html.match(/data-study-id="/g) ?? []).length, 12);
    assert.equal((rendered.match(/<h1\b/g) ?? []).length, 1);
    assert.match(rendered, /<a class="skip" href="#main-content">/);
    assert.match(rendered, /<main id="main-content">/);
    assert.match(rendered, /<nav aria-labelledby="toc-heading">/);
    assert.match(rendered, /class="toc-fab" href="#table-of-contents"/);
    assert.match(rendered, /assets\/session-ui\.css/);
    assert.match(rendered, /assets\/session-ui\.js/);
    assert.doesNotMatch(html, /<style\b|<script\b/);
    for (let n = 1; n <= 6; n++) {
      assert.match(html, new RegExp(`<a href="#subtopic-${n}">`));
      assert.match(
        html,
        new RegExp(`id="subtopic-${n}"[\\s\\S]*?aria-labelledby="subtopic-${n}-heading"`),
      );
    }
    assert.ok(html.indexOf('id="objective"') < html.indexOf('id="summary"'));
    assert.ok(html.indexOf('id="subtopic-6"') < html.indexOf('id="integration"'));
  }
});

test('PA-S001 concepts separate term and definition and collapse examples accessibly', () => {
  for (const lang of ['es', 'en'] as const) {
    const rendered = renderS001Html(sourceHtml(lang), lang, '/');
    const concepts = [
      ...rendered.matchAll(/<div\b(?=[^<>]*\bdata-concept(?:\s|=|>))[^>]*>[\s\S]*?<\/div>/g),
    ].map(([concept]) => concept!);
    const sourceConceptCount = [
      ...sourceHtml(lang).matchAll(/<div\b(?=[^<>]*\bdata-concept(?:\s|=|>))[^>]*>/g),
    ].length;
    assert.equal(concepts.length, sourceConceptCount);
    for (const concept of concepts) {
      assert.match(
        concept,
        /<dt[^>]*>\s*<strong[^>]*>[^<]+<\/strong>\s*<\/dt>\s*<dd[^>]*>\s*<p data-definition="">[\s\S]*?<\/p>\s*<details class="concept-example-disclosure">/,
      );
      assert.match(concept, /<summary>(?:Ejemplo|Example)<\/summary>/);
      assert.doesNotMatch(concept, /<strong>(?:Ejemplo|Example):<\/strong>/);
      assert.doesNotMatch(concept, /<dt[^>]*>[\s\S]*?<strong[^>]*>[^<]*:<\/strong>/);
    }
  }
  assert.match(
    siteCss,
    /details\.concept-example-disclosure\s*\{[^}]*border:\s*1px solid var\(--line\);[^}]*background:\s*color-mix\(in srgb, var\(--soft\) 70%, var\(--surface\)\);/,
  );
  assert.match(
    siteCss,
    /details\.concept-example-disclosure > summary\s*\{[^}]*background: color-mix\(in srgb, var\(--accent\) 5%, var\(--surface\)\);[^}]*color: var\(--ink\);/,
  );
  assert.match(
    siteCss,
    /details\.concept-example-disclosure > summary::after\s*\{[^}]*width: 1\.2rem;[^}]*background-color: var\(--accent\);/,
  );
  assert.match(
    siteCss,
    /details\.concept-example-disclosure\[open\]\s*>\s*summary\s*\{[^}]*border-bottom: 1px solid var\(--line\);[^}]*background: transparent;/,
  );
  assert.match(
    siteCss,
    /details\.concept-example-disclosure\[open\]\s*>\s*summary::after\s*\{[^}]*transform: rotate\(180deg\);/,
  );
});

test('session UI assets are shared, theme-aware, and keyboard-accessible', () => {
  const sessionCss = readFileSync(resolve(root, 'site/shared/assets/session-ui.css'), 'utf8');
  const sessionJs = readFileSync(resolve(root, 'site/shared/assets/session-ui.js'), 'utf8');
  assert.match(sessionCss, /:focus-visible/);
  assert.match(sessionCss, /prefers-reduced-motion/);
  assert.match(sessionCss, /var\(--surface\)/);
  assert.ok(
    /\.session-page \.toc-fab\s*\{[^}]*right: max\(10px, env\(safe-area-inset-right\)\);[^}]*bottom: max\(10px, env\(safe-area-inset-bottom\)\);[^}]*width: 60px;[^}]*height: 60px;/.test(
      sessionCss,
    ),
    'the TOC FAB must be circular, 60px, and clear the device safe area',
  );
  assert.ok(
    /\.session-page \.toc-fab:focus-visible\s*\{[^}]*outline: 3px solid var\(--focus\);/.test(
      sessionCss,
    ),
    'the TOC FAB must have a visible keyboard focus indicator',
  );
  assert.match(
    sessionCss,
    /\.session-source \.widget\[data-widget='simulator'\]\s*\{[^}]*border-top:\s*3px solid var\(--accent\);[^}]*background:\s*var\(--surface\);/,
  );
  assert.match(
    sessionCss,
    /\.session-source\s*>\s*\.session-intro-component#objective\s*\{[^}]*border-inline-start:\s*3px solid var\(--accent\);[^}]*background:\s*linear-gradient\(/,
  );
  assert.match(
    sessionCss,
    /\.session-source\s*>\s*\.session-intro-component#objective\s*>\s*h2::after\s*\{[^}]*background:\s*var\(--accent\);/,
  );
  assert.match(sessionCss, /\.session-page \.session-source select,[\s\S]*appearance: none/);
  assert.match(sessionCss, /right 28px center,[\s\S]*right 20px center/);
  assert.match(sessionCss, /@media \(forced-colors: active\)/);
  assert.match(
    sessionCss,
    /\.site-page\[data-navigation-enhanced\] \.site-navigation\s*\{[^}]*position: fixed;/,
  );
  assert.match(
    sessionCss,
    /\.site-page\[data-navigation-open=\x27true\x27\] \.site-main-column\s*\{[^}]*margin-inline-start: var\(--navigation-width\);/,
  );
  assert.match(
    sessionCss,
    /\.site-page \.site-navigation \.curriculum\s*\{[^}]*overflow-y: auto;[^}]*scrollbar-width: thin;/,
  );
  assert.match(
    sessionCss,
    /\.session-source \.widget\[data-widget='architecture-explorer'\] \.widget-panel\s*\{[^}]*border:\s*0;[^}]*background:\s*transparent;[^}]*padding-inline:\s*0;/,
  );
  assert.match(
    siteCss,
    /\.mobile-global\s*>\s*summary\s*\{[^}]*width:\s*2\.75rem;[^}]*justify-content:\s*center;/,
  );
  assert.match(
    siteCss,
    /\.mobile-global\s*>\s*summary\s*>\s*\.icon-menu\s*\{[^}]*width:\s*1\.35rem;[^}]*height:\s*1\.35rem;/,
  );
  assert.match(
    sessionCss,
    /details:not\(\.nav-group\):not\(\.mobile-global\)[\s\S]*width: 1\.2rem;[\s\S]*height: 1\.2rem;/,
  );
  assert.match(
    sessionCss,
    /details:not\(\.nav-group\):not\(\.mobile-global\)\[open\][\s\S]*transform: rotate\(180deg\);/,
  );
  assert.match(
    sessionCss,
    /details:is\(\.qa-disclosure, \.mechanism-retrieval\)\s*> summary\s*\{[^}]*display: block;[^}]*position: relative;/,
  );
  assert.match(
    sessionCss,
    /details:is\(\.qa-disclosure, \.mechanism-retrieval\)\s*> summary::after\s*\{[^}]*position: absolute;[^}]*inset-inline-end:/,
  );
  assert.match(
    sessionCss,
    /ul\.resource-link-list\s*>\s*li\s*>\s*a\s*\{[^}]*display: block;[^}]*width: fit-content;/,
  );
  assert.match(sessionJs, /aria-expanded/);
  assert.match(sessionJs, /aria-pressed/);
  assert.match(sessionJs, /ArrowLeft/);
  assert.match(sessionJs, /groupCategorizedControls/);
  assert.match(sessionJs, /groupCategorizedControls\(controls, buttons, localized, 'mind-map'\)/);
  assert.match(sessionJs, /kind === 'architecture' && buttons\.length > 3/);
  assert.match(sessionJs, /architecture-explorer-selector/);
  assert.match(sessionJs, /Architecture component|Componente de arquitectura/);
  assert.match(sessionJs, /setAttribute\('role', 'tablist'\)/);
  assert.match(sessionJs, /setAttribute\('role', 'tabpanel'\)/);
  assert.match(sessionJs, /event\.key === 'ArrowRight'/);
  assert.match(sessionJs, /event\.key === 'Home'/);
  assert.match(sessionJs, /decision-matrix-range-pair/);
  assert.match(sessionJs, /dispatchEvent\(new globalThis\.Event\('input', \{ bubbles: true \}\)\)/);
  assert.match(sessionJs, /decision-matrix-progress-toggle/);
  assert.match(sessionJs, /decision-matrix-manual-note/);
  assert.match(sessionJs, /const highlightTypescript/);
  assert.match(sessionJs, /const highlightMermaid/);
  assert.match(sessionJs, /code\.dataset\.syntaxEnhanced = 'typescript'/);
  assert.match(sessionJs, /code\.dataset\.syntaxEnhanced = 'mermaid'/);
  assert.match(sessionCss, /\.code-token-type\s*\{/);
  assert.match(sessionCss, /\.code-token-property\s*\{/);
  assert.match(sessionCss, /\.code-token-number\s*\{/);
  assert.match(sessionCss, /\.code-token-function\s*\{/);
  assert.match(sessionCss, /\.code-token-operator\s*\{/);
  assert.match(sessionCss, /\.code-token-entity\s*\{/);
  assert.match(sessionCss, /\.node-category-panel\[hidden\]\s*\{\s*display: none;/);
  assert.match(
    sessionCss,
    /\.session-source \.session-map-graph\s*\{[^}]*max-height: min\(55vh, 30rem\);/,
  );
  assert.match(
    sessionCss,
    /\.session-source \.session-map-visual\s*\{[^}]*overflow-x: auto;[^}]*overflow-y: hidden;/,
  );
  assert.match(
    sessionCss,
    /@media\s*\(max-width:\s*42rem\)[\s\S]*?\.node-grid\.session-interactive-map\s*>\s*\.session-map-visual\s*>\s*\.session-map-graph\s*\{\s*display:\s*block;\s*max-height:\s*none;/,
  );
  assert.match(
    sessionCss,
    /\.node-grid\.session-interactive-map\s*\.node-category-panel\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/,
  );
  assert.match(
    sessionCss,
    /\.session-source :is\(\.session-map-selector, \.mind-map-controls\)\.categorized-node-picker\s*\{\s*display: block;/,
  );
});

test('tables distinguish columns without taking the site link color', () => {
  const sessionCss = readFileSync(resolve(root, 'site/shared/assets/session-ui.css'), 'utf8');
  for (const [index, tone] of [
    [1, '#ffb454'],
    [2, '#aad94c'],
    [3, '#c4a4ff'],
    [4, '#55c99a'],
    [5, '#f28b73'],
    [6, '#e6c06f'],
    [7, '#e6a6d7'],
  ]) {
    assert.match(sessionCss, new RegExp(`--table-col-${index}: ${tone};`));
    assert.match(
      sessionCss,
      new RegExp(`table > :is\\(thead, tbody\\) > tr > :nth-child\\(${index}\\)`),
    );
  }
  assert.match(sessionCss, /\.session-source table :is\(th, td\) a\s*\{\s*color: var\(--accent\);/);
  assert.match(
    sessionCss,
    /table\.decision-matrix-table thead th\s*\{\s*background: var\(--surface\);/,
  );
});

test('external source links carry accessible new-tab cues', () => {
  for (const lang of ['es', 'en'] as const) {
    const rendered = renderS001Html(sourceHtml(lang), lang, '/');
    assert.match(rendered, /class="external-link-icon" aria-hidden="true"/);
    assert.match(rendered, /target="_blank" rel="noopener noreferrer"/);
  }
  assert.match(siteCss, /\.session-page \.external-link-icon\s*\{[^}]*padding-inline-start: 8px;/);
});

test('select labels in widgets keep their text full-width above the control', () => {
  assert.match(
    siteCss,
    /\.session-source \.widget label:has\(> select\)\s*\{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 1fr\);[^}]*width: 100%;/,
  );
  assert.match(
    siteCss,
    /\.session-source \.widget label:has\(> select\) > select\s*\{[^}]*display: block;[^}]*width: 100%;[^}]*min-width: 0;/,
  );
});

test('PA-S001 numbered lists keep mixed inline prose in one wrapping column', () => {
  assert.match(
    siteCss,
    /ol:not\(\.synthesis-plain\):not\(\.mechanism-steps\)[\s\S]*?>\s+li\s*\{[^}]*display:\s*block;/,
  );
  assert.match(
    siteCss,
    /ol:not\(\.synthesis-plain\):not\(\.mechanism-steps\)[\s\S]*?>\s+li::before\s*\{[^}]*position:\s*absolute;/,
  );
  assert.match(
    siteCss,
    /ol\.mechanism-steps[^}]*grid-template-columns: max-content minmax\(0, 1fr\);[^}]*column-gap: 1rem;/s,
  );
});

test('PA-S001 structural sections stay unboxed and every synthesis uses card rows', () => {
  assert.match(
    siteCss,
    /\.session-source\s+section:not\(\.widget\)\s*\{\s*padding:\s*0;\s*border:\s*0;\s*border-radius:\s*0;\s*background:\s*transparent;\s*box-shadow:\s*none;/,
  );
  assert.match(siteCss, /\.session-source\s+ol\.synthesis-plain\s*\{\s*display:\s*grid;/);
  assert.match(
    siteCss,
    /\.session-source\s+ol\.synthesis-plain\s*>\s*li\s*\{\s*display:\s*block;[^}]*border:\s*1px solid var\(--line\);[^}]*background:\s*var\(--surface\);/,
  );
  for (const lang of ['es', 'en'] as const) {
    assert.match(renderCanonical(source(lang), lang, '/').html, /<ul class="resource-link-list">/);
  }
  assert.match(
    siteCss,
    /ul:not\(\.success-study-list\):not\(\.studio-coverage\):not\(\.references\):not\(\.resource-link-list\)/,
  );
  assert.match(
    siteCss,
    /ul\.resource-link-list\s*>\s*li\s*\{[^}]*padding:\s*0;[^}]*border:\s*0;[^}]*background:\s*transparent;/,
  );
  assert.match(siteCss, /ul\.resource-link-list\s*>\s*li\s*>\s*strong\s*\{\s*display:\s*block;/);
  assert.match(
    siteCss,
    /ul\.resource-link-list\s+a\s*\{\s*color:\s*var\(--accent\);\s*text-decoration:\s*underline;/,
  );
});

test('PA-S001 checklist criteria use reversible checkbox cards', () => {
  assert.match(
    siteCss,
    /\.session-source\s+:is\(#study-checklist, #success-study-checklist, \.success-study-list\)\s+label\s*\{[^}]*padding:\s*1\.25rem 1\.5rem;[^}]*border:\s*1px solid var\(--line\);[^}]*background:\s*var\(--surface\);/,
  );
  assert.match(
    siteCss,
    /\.session-source\s+:is\(#study-checklist, #success-study-checklist, \.success-study-list\)\s+label\s*>\s*input\[type='checkbox'\]\s*\{[^}]*accent-color:\s*var\(--accent\);/,
  );
});

test('PA-S001 inline questions use native accessible disclosures', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = sourceHtml(lang);
    const rendered = renderS001Html(html, lang, '/');
    assert.equal((html.match(/<details class="qa-disclosure">/g) ?? []).length, 37);
    assert.equal((rendered.match(/<details class="qa-disclosure">/g) ?? []).length, 37);
    assert.match(html, /<summary>\s*<span class="sr-only">(?:Pregunta|Question):<\/span>/);
    assert.match(html, /<p>\s*<span class="sr-only">(?:Respuesta|Answer):<\/span>/);
  }
  assert.match(
    siteCss,
    /details\.qa-disclosure[^{}]*\{[^}]*border-inline-start:\s*3px solid var\(--accent\);/,
  );
});

test('seventeen concepts, main topic, six subtopics, and study IDs have ES/EN parity', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    const ids = [...CONCEPT_IDS, ...TOPIC_IDS];
    for (const id of ids)
      assert.equal(
        (html.match(new RegExp(`<h[2-4] id="${id}"`, 'g')) ?? []).length,
        1,
        `${lang} ${id}`,
      );
    const conceptPositions = CONCEPT_IDS.map((id) => html.indexOf(`id="${id}"`));
    assert.ok(
      conceptPositions.every((value, index) => index === 0 || value > conceptPositions[index - 1]!),
    );
    assert.ok(html.indexOf('id="scope.ecosystem"') < html.indexOf('id="sub.scope-layers"'));
    assert.deepEqual(studyIds(source(lang)), { exercises: EXERCISE_IDS, mastery: CHECK_IDS });
  }
});

test('reading layers use semantic labels while editorial metadata stays out of the rendered page', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    const phase = lang === 'es' ? 'Fase' : 'Phase';
    const concept = lang === 'es' ? 'Concepto' : 'Concept';
    assert.doesNotMatch(html, /class="chapter-title"/);
    assert.doesNotMatch(html, new RegExp(`${phase}:`));
    assert.match(
      html,
      /<div class="concept-heading" data-concept-id="scope\.system"><p class="concept-eyebrow">/,
    );
    assert.match(
      html,
      /<div class="concept-heading" data-concept-id="sub\.software-vs-architecture"><p class="concept-eyebrow">/,
    );
    assert.ok(html.includes(`<h4>${concept}</h4>`));
    assert.ok(html.includes('class="concept-disclosure"'));
    assert.ok(!html.includes('Level 1') && !html.includes('Nivel 1'));
  }
});

test('paragraph lead-ins become headings without redundant definition labels', () => {
  for (const [lang, titles] of [
    ['es', ['Ingeniería de software', 'Arquitectura de software', 'Aplicación']],
    ['en', ['Software engineering', 'Software architecture', 'Application']],
  ] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    for (const title of titles)
      assert.ok(
        html.includes(`class="instructional-heading">${title}</h4><p>`),
        `${lang}: ${title}`,
      );
    assert.doesNotMatch(html, /<strong>[^<]+:\s*(?:definición|definition)\.\s*<\/strong>/i);
  }
});

function plainMarkdown(line: string): string {
  if (/^\*\*(?:Nivel|Level) [123] —/.test(line))
    line = line.replace(/^\*\*(?:Nivel|Level) [123] — [^*]+\.\*\*\s*/, '');
  else line = line.replace(/^\*\*([^*]+?)(?::\s*(?:definición|definition))?\.\*\* /i, '**$1** ');
  const code: string[] = [];
  let value = line.replace(/`([^`]+)`/g, (_, content: string) => {
    code.push(content);
    return `@@CODE${code.length - 1}@@`;
  });
  value = value
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1')
    .replace(/\[([^\]:]+):: ([^\]]+)\]/g, '$1 — $2')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/@@CODE(\d+)@@/g, (_, index: string) => code[Number(index)]!);
  return value.replace(/\s+/g, ' ').trim();
}
function visibleHtml(html: string): string {
  return html
    .replace(/<!-- STUDIO START -->[\s\S]*?<!-- STUDIO END -->/g, ' ')
    .replace(/<\/(?:p|h[1-6]|li|summary|tr|div|aside)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
test('every substantive authored paragraph and instruction appears in rendered order', () => {
  for (const lang of ['es', 'en'] as const) {
    const visible = visibleHtml(renderCanonical(source(lang), lang, '/').html);
    let cursor = 0,
      count = 0,
      inCode = false;
    for (const raw of source(lang).split('\n')) {
      if (raw.startsWith('```')) {
        inCode = !inCode;
        continue;
      }
      if (/^\*\*(?:Recuperación|Retrieval):\*\*/.test(raw)) {
        const match = raw.match(
          /^\*\*(?:Recuperación|Retrieval):\*\* (.+?) \*\*(?:Respuesta|Answer):\*\* (.+)$/,
        );
        assert.ok(match, `${lang}: retrieval source syntax`);
        const question = plainMarkdown(match![1]!);
        const answer = plainMarkdown(match![2]!);
        const questionAt = visible.indexOf(question, cursor);
        const answerAt = visible.indexOf(answer, questionAt + question.length);
        assert.ok(
          questionAt >= cursor && answerAt > questionAt,
          `${lang}: retrieval answer missing or out of order`,
        );
        cursor = answerAt + answer.length;
        count++;
        continue;
      }
      if (
        inCode ||
        !raw ||
        raw.startsWith('#') ||
        raw.startsWith('|') ||
        raw.startsWith('- ') ||
        raw.startsWith('> ') ||
        /^\d+\. /.test(raw) ||
        /^\*\*(?:Fase|Phase):/.test(raw)
      )
        continue;
      const line = plainMarkdown(raw);
      if (line.length < 60) continue;
      const next = visible.indexOf(line, cursor);
      assert.ok(next >= cursor, `${lang} missing or out of order: ${line.slice(0, 100)}`);
      cursor = next + line.length;
      count++;
    }
    assert.ok(count >= 65, `${lang} paragraph comparator covered only ${count} lines`);
  }
});

test('17 concept-specific mechanisms expose separated retrieval and contextual coupling SVG', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    assert.equal((html.match(/class="mechanism-retrieval"/g) ?? []).length, 24); // 17 concepts + 7 topic/subtopic retrievals
    assert.ok(html.includes(`/shared/diagrams/PA-S001/coupling-contract-${lang}.svg`));
    assert.ok(diagramMetadata([pages[lang]]).has(`PA-S001/coupling-contract-${lang}.mmd`));
    assert.equal(
      (source(lang).match(/\*\*(?:Mecanismo resuelto|Worked mechanism)\.\*\*/g) ?? []).length,
      17,
    );
  }
});

test('all four exercises and eight checkboxes are reversible controls with static fallback', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    for (const id of [...EXERCISE_IDS, ...CHECK_IDS, ...SUCCESS_IDS])
      assert.ok(html.includes(`data-study-id="${id}"`));
    assert.equal(
      (html.match(/data-study-id="PA-S001\.(?:exercise|check)\.[a-z-]+"/g) ?? []).length,
      12,
    );
    assert.equal((html.match(/<input type="checkbox"/g) ?? []).length, 20);
    assert.equal((html.match(/data-study-id="PA-S001\.success\.[a-z-]+"/g) ?? []).length, 8);
    assert.ok(!/<input[^>]*\bdisabled\b/.test(html));
    assert.ok(html.includes('class="flashcard-answer"'));
    assert.ok(!/<script(?! type="application\/json")/.test(html));
  }
  const script = readFileSync(resolve(root, 'site/shared/assets/study.js'), 'utf8');
  assert.ok(script.includes('localStorage.setItem(key(id)'));
  assert.ok(!script.includes('data/mastery/'));
});

test('Studio exposes 24 source-linked cards and responsive SVG mind map', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    assert.equal((html.match(/data-flash-id="/g) ?? []).length, 24);
    assert.deepEqual(
      [...html.matchAll(/data-flash-id="([^"]+)"/g)].map((x) => x[1]),
      [...CONCEPT_IDS, ...TOPIC_IDS],
    );
    assert.ok(html.includes(`/${lang}/shared/diagrams/PA-S001/canonical-map-${lang}.svg`));
    assert.ok(html.includes(`/${lang}/shared/diagrams/PA-S001/theory-${lang}-01.svg`));
    assert.ok(html.includes('data-lab-key="sub.ai-product"'));
    assert.ok(
      html.includes('data-flash-prev') &&
        html.includes('data-flash-next') &&
        html.includes('data-flash-flip'),
    );
    assert.ok(
      html.includes('id="visual-panel-mind-map"') && html.includes('id="visual-panel-flashcards"'),
    );
  }
  for (const lang of ['es', 'en'] as const) {
    const diagram = readFileSync(
      resolve(root, `site/shared/diagrams/PA-S001/canonical-map-${lang}.mmd`),
      'utf8',
    );
    for (const id of [...CONCEPT_IDS, ...TOPIC_IDS]) assert.ok(diagram.includes(id));
  }
  const data = diagramMetadata([pages.es, pages.en]);
  assert.ok(data.get('PA-S001/canonical-map.mmd')?.title);
});

test('metadata, routes, citations, dashboard, and search retain product boundaries', () => {
  assert.doesNotThrow(() => assertPair(pages.es, pages.en));
  assert.throws(() => validatePage({ ...pages.es, status: 'Completed' }));
  for (const lang of ['es', 'en'] as const) {
    const html = renderPage(pages[lang], '/', 'sessions/PA-S001', source(lang));
    assert.ok(html.includes('Principal Accelerator Learning Path'));
    assert.ok(html.includes('id="source-R8"') && html.includes('href="#source-R8"'));
    assert.ok(html.includes('id="main.p0-boundaries"'));
    assert.ok(html.includes('data-theme-toggle'));
    assert.ok(html.includes('<noscript>'));
    assert.ok(sessionsIndex(lang, '/').includes('PA-S001'));
    assert.ok(projectsIndex(lang, '/').includes('projects/portfolio/'));
    const dashboard = home(lang, '/', pages[lang], 'Not started', 'not-assessed', 'Not started');
    for (const id of [
      'study',
      'roadmap',
      'mastery',
      'artifacts',
      'revisit',
      'projects',
      'activity',
    ])
      assert.ok(dashboard.includes(`id="${id}"`));
    assert.ok(dashboard.includes('max="4"') && dashboard.includes('max="8"'));
    assert.ok(
      searchIndex(lang, '/', [{ route: 'sessions/PA-S001', page: pages[lang] }], source(lang)).some(
        (entry) => entry.href === `/${lang}/sessions/PA-S001/#design.boundary`,
      ),
    );
  }
});

test('four bilingual reference experiences render with real controls and fallback', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    for (const kind of ['conceptual', 'structural', 'causal', 'decisional'])
      assert.match(html, new RegExp('data-explorer="' + kind + '"'));
    assert.equal((html.match(/class="reference-explorer"/g) ?? []).length, 4);
    assert.equal((html.match(/class="reference-cases"/g) ?? []).length, 4);
    assert.ok(html.includes('value="platform"') && html.includes('data-graph'));
  }
  const script = readFileSync(resolve(root, 'site/shared/assets/concept-explorers.js'), 'utf8');
  assert.ok(script.includes('addEventListener'));
  assert.ok(script.includes('data-explorer-output'));
});

test('stage 2 bilingual lab specifications cover all four instructional knowledge types', () => {
  const langs = ['es', 'en'] as const;
  const expected = [
    ['sub.scope-layers', 'scope'],
    ['sub.boundary-dependencies', 'dependency'],
    ['sub.quality-constraints', 'quality'],
    ['sub.ai-product', 'ai'],
  ];
  const stored = langs.map(
    (lang) =>
      JSON.parse(
        readFileSync(resolve(root, `site/content/learning-labs/PA-S001.${lang}.json`), 'utf8'),
      ) as {
        session: string;
        lang: string;
        labs: Array<{
          id: string;
          kind: string;
          concepts: string[];
          sources: string[];
          title: string;
          objective: string;
          intro: string;
          assumption: string;
          controls: Array<{ id: string; label: string; options: string[][] }>;
          outcomes: Array<{
            id: string;
            title: string;
            cause: string;
            mechanism: string;
            effect: string;
            affected?: string[];
          }>;
        }>;
      },
  );
  for (let index = 0; index < stored.length; index++) {
    const spec = stored[index]!;
    assert.equal(spec.session, 'PA-S001');
    assert.equal(spec.lang, langs[index]);
    assert.deepEqual(
      spec.labs.map((l) => [l.id, l.kind]),
      expected,
    );
    for (const lab of spec.labs) {
      for (const property of ['title', 'objective', 'intro', 'assumption'] as const)
        assert.ok(
          lab[property].length > (property === 'title' ? 8 : 35),
          `${spec.lang} ${lab.id}: ${property}`,
        );
      assert.ok(lab.sources.length > 0 && lab.concepts.length > 0);
      assert.ok(lab.controls.length > 0 && lab.outcomes.length > 1);
      for (const control of lab.controls) {
        assert.ok(control.label.length > 0);
        assert.ok(control.options.length >= 2);
        assert.equal(new Set(control.options.map((o) => o[0])).size, control.options.length);
      }
      for (const outcome of lab.outcomes) {
        assert.ok(
          outcome.cause.length > 0 && outcome.mechanism.length > 0 && outcome.effect.length > 0,
        );
      }
      assert.equal(new Set(lab.outcomes.map((o) => o.id)).size, lab.outcomes.length);
      assert.ok(
        lab.concepts.some((id) => CONCEPT_IDS.includes(id as (typeof CONCEPT_IDS)[number])),
      );
    }
  }
  for (let i = 0; i < expected.length; i++) {
    const es = stored[0]!.labs[i]!,
      en = stored[1]!.labs[i]!;
    assert.deepEqual(
      es.controls.map((c) => [c.id, c.options.map((o) => o[0])]),
      en.controls.map((c) => [c.id, c.options.map((o) => o[0])]),
    );
    assert.deepEqual(
      es.outcomes.map((o) => o.id),
      en.outcomes.map((o) => o.id),
    );
  }
});
test('stage 2 reference explorers are adjacent to canonical source concepts, not only in Studio', () => {
  const mapping = [
    ['scope.application', 'conceptual'],
    ['design.coupling', 'structural'],
    ['quality.attribute', 'causal'],
    ['aipe.ai-product', 'decisional'],
  ];
  for (const lang of ['es', 'en'] as const) {
    const html = renderCanonical(source(lang), lang, '/').html;
    for (const [id, kind] of mapping) {
      const start = html.indexOf(`id="${id}"`);
      const widget = html.indexOf(`data-explorer="${kind}"`, start);
      const next = html.indexOf('class="concept-heading"', start + 1);
      assert.ok(
        start >= 0 && widget > start && (next < 0 || widget < next),
        `${lang} ${kind} not adjacent to ${id}`,
      );
    }
  }
});

test('reference rules select the specified outcomes for every input combination', async () => {
  const modulePath = '../shared/assets/concept-explorers.js';
  const { selectOutcome } = await import(modulePath);
  for (const lang of ['es', 'en'] as const) {
    const { labs } = JSON.parse(
      readFileSync(resolve(root, `site/content/learning-labs/PA-S001.${lang}.json`), 'utf8'),
    );
    const expected: Record<string, Record<string, string>> = {
      scope: {
        application: 'application',
        system: 'system',
        platform: 'platform',
        ecosystem: 'ecosystem',
      },
      dependency: { schema: 'schema', portfolio: 'portfolio' },
      quality: {
        'static,on': 'static-on',
        'static,off': 'static-off',
        'client,on': 'client-on',
        'client,off': 'client-off',
      },
      ai: {
        'public,yes,yes': 'reviewable',
        'public,yes,no': 'unreviewed',
        'public,no,yes': 'unverified',
        'public,no,no': 'unverified',
        'private,yes,yes': 'blocked',
        'private,yes,no': 'blocked',
        'private,no,yes': 'blocked',
        'private,no,no': 'blocked',
      },
    };
    for (const lab of labs) {
      const combinations = lab.controls.reduce(
        (rows: Record<string, string>[], control: { id: string; options: string[][] }) =>
          rows.flatMap((row) =>
            control.options.map(([value]) => ({ ...row, [control.id]: value })),
          ),
        [{}],
      );
      for (const values of combinations) {
        const key = lab.controls.map((c: { id: string }) => values[c.id]).join(',');
        const outcome = selectOutcome(lab, values);
        assert.equal(outcome.id, expected[lab.kind]![key], `${lang} ${lab.kind} ${key}`);
        for (const field of ['cause', 'mechanism', 'effect']) assert.ok(outcome[field]);
      }
      const html = renderCanonical(source(lang), lang, '/').html;
      for (const id of lab.sources)
        assert.ok(html.includes(`id="source-${id}"`) && html.includes(`href="#source-${id}"`));
      for (const id of lab.concepts) assert.ok(html.includes(`id="${id}"`));
    }
    const structural = labs[1];
    assert.equal('graph' in structural, false);
    assert.ok(structural.outcomes.every((outcome: object) => !('affected' in outcome)));
    assert.deepEqual(
      structural.illustrations.map((item: { id: string; steps: string[] }) => [
        item.id,
        item.steps.length,
      ]),
      [
        ['schema', 4],
        ['portfolio', 2],
      ],
    );
    const html = renderCanonical(source(lang), lang, '/').html;
    for (const illustration of structural.illustrations) {
      assert.ok(html.includes(`data-illustration="${illustration.id}"`));
      for (const step of illustration.steps) assert.ok(html.includes(step));
    }
    assert.ok(html.includes('data-limitation'));
    assert.ok(!html.includes('data-possible-review'));
  }
});

test('new session retains authored code and external source links', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = sourceHtml(lang);
    const rendered = renderS001Html(html, lang, '/');
    assert.equal((html.match(/<pre\b/g) ?? []).length, 11);
    assert.match(rendered, /<pre\b/);
    assert.match(rendered, /https:\/\/www\.w3\.org\/TR\/WCAG22\//);
  }
});

test('expanded canonical sources preserve stage 3 structure, success criteria, examples and references', () => {
  for (const lang of ['es', 'en'] as const) {
    const text = source(lang),
      html = renderCanonical(text, lang, '/').html;
    const stage3 = readFileSync(
      resolve(root, `site/content/proposals/PA-S001-stage3-theory-${lang}.md`),
      'utf8',
    );
    const headings = (value: string) =>
      [...value.matchAll(/^#{1,4} .+$/gm)].map((match) => match[0]);
    assert.deepEqual(headings(text), headings(stage3), `${lang}: no stage 3 section may disappear`);
    assert.equal(
      (text.match(/\*\*(?:Nivel 2 — Mecanismo|Level 2 — Mechanism)\.\*\*/g) ?? []).length,
      17,
    );
    const criteria = text
      .split(
        lang === 'es' ? '## Criterios de éxito de la sesión' : '## End-of-session success criteria',
      )[1]!
      .split('\n## ')[0]!;
    const items = [...criteria.matchAll(/^- \[ \] (.+)$/gm)].map((m) => m[1]!);
    assert.equal(items.length, 8);
    for (let i = 0; i < 8; i++)
      assert.ok(html.includes(`data-study-id="${SUCCESS_IDS[i]}"><span>${items[i]}`));
    for (const url of text.matchAll(/\]\((https?:\/\/[^)]+)\)/g))
      assert.ok(html.includes(`href="${url[1]}"`), `${lang} missing source ${url[1]}`);
    for (const block of text.matchAll(/```[^\n]*\n([\s\S]*?)\n```/g)) {
      const code = block[1]!
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
      assert.ok(html.includes(code), `${lang} missing code/diagram`);
    }
  }
});

test('authored text diagrams render as localized SVGs with original text fallback', () => {
  for (const lang of ['es', 'en'] as const) {
    const text = source(lang),
      html = renderCanonical(text, lang, '/').html;
    for (let i = 1; i <= 7; i++) {
      const name = `ascii-${lang}-${String(i).padStart(2, '0')}`;
      assert.ok(html.includes(`/shared/diagrams/PA-S001/${name}.svg`));
      assert.ok(
        readFileSync(resolve(root, `site/shared/diagrams/PA-S001/${name}.mmd`), 'utf8').startsWith(
          'flowchart TB\n',
        ),
      );
    }
    assert.equal((html.match(/<code class="language-text">/g) ?? []).length, 7);
    assert.throws(
      () => renderCanonical(text.replace('```text\n', '```text\nChanged '), lang, '/'),
      /Unrecognized .* text diagram/,
    );
  }
});

test('authored list items and table cells survive rendering', () => {
  for (const lang of ['es', 'en'] as const) {
    const html = visibleHtml(renderCanonical(source(lang), lang, '/').html);
    let inCode = false,
      checked = 0;
    for (const raw of source(lang).split('\n')) {
      if (raw.startsWith('```')) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;
      const parts =
        raw.startsWith('|') && !/^\|[-| :]+\|$/.test(raw)
          ? raw.slice(1, -1).split('|')
          : raw.startsWith('- ')
            ? [raw.slice(2).replace(/^\[ \] /, '')]
            : /^\d+\. /.test(raw)
              ? [raw.replace(/^\d+\. /, '')]
              : [];
      for (const part of parts) {
        const value = plainMarkdown(part);
        if (value.length < 3) continue;
        assert.ok(html.includes(value), `${lang} omitted: ${value.slice(0, 100)}`);
        checked++;
      }
    }
    assert.ok(checked > 100, `${lang}: insufficient list/table coverage`);
  }
});
