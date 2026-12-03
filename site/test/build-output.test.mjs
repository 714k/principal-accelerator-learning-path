import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basePath } from '../tooling/render.ts';

test('generated bilingual chapters load the emitted explorer module', () => {
  const source = readFileSync('site/shared/assets/concept-explorers.js');
  assert.deepEqual(readFileSync('dist/assets/concept-explorers.js'), source);
  const moduleUrl = `${basePath(process.env.BASE_PATH)}assets/concept-explorers.js`;
  for (const lang of ['es', 'en']) {
    const html = readFileSync(`dist/${lang}/sessions/PA-S001/index.html`, 'utf8');
    assert.ok(
      html.includes(`<script type="module" src="${moduleUrl}"></script>`),
      `${lang}: missing explorer module at ${moduleUrl}`,
    );
  }
});

test('session routes load shared UI assets and PA-S001 uses the supplied landmarks', () => {
  const base = basePath(process.env.BASE_PATH);
  for (const asset of ['session-ui.css', 'session-ui.js']) {
    assert.deepEqual(
      readFileSync(`dist/assets/${asset}`),
      readFileSync(`site/shared/assets/${asset}`),
    );
  }
  for (const lang of ['es', 'en']) {
    for (const session of ['PA-S001', 'PA-S002', 'PA-S003', 'PA-S004', 'PA-S005', 'PA-S007']) {
      const html = readFileSync(`dist/${lang}/sessions/${session}/index.html`, 'utf8');
      assert.ok(html.includes(`<link rel="stylesheet" href="${base}assets/session-ui.css">`));
      assert.ok(html.includes(`<script defer src="${base}assets/session-ui.js"></script>`));
      assert.match(html, /<a class="skip" href="#main-content">/);
      assert.match(html, /<main id="main-content">/);
      assert.ok(
        html.includes(`<a href="${base}${lang}/sessions/PA-S001/"`),
        `${lang}/${session}: PA-S001 navigation points to another session`,
      );
    }
    const html = readFileSync(`dist/${lang}/sessions/PA-S001/index.html`, 'utf8');
    assert.match(html, /<nav aria-labelledby="toc-heading">/);
    assert.match(html, /id="subtopic-6"/);
    assert.equal((html.match(/data-widget="/g) ?? []).length, 28);
    assert.equal((html.match(/data-concept=""/g) ?? []).length, 53);
    assert.equal((html.match(/<svg\b/g) ?? []).length >= 10, true);
    assert.match(html, new RegExp(`${base}${lang}/sessions/PA-S001/#global-studio`));
    assert.match(html, new RegExp(`${base}${lang}/sessions/PA-S001/#work-resources`));
  }
});

test('success criteria render as independent study cards in both locales', () => {
  for (const lang of ['es', 'en']) {
    for (const session of ['PA-S001', 'PA-S002', 'PA-S004', 'PA-S005', 'PA-S007']) {
      const html = readFileSync(`dist/${lang}/sessions/${session}/index.html`, 'utf8');
      const start = html.indexOf('id="success-criteria"');
      assert.ok(start >= 0, `${lang}/${session}: missing success criteria`);
      const section = html.slice(start, html.indexOf('</section>', start));
      assert.match(section, /<ul class="success-study-list">/);
      const successList = section.match(/<ul class="success-study-list">[\s\S]*?<\/ul>/)?.[0];
      assert.ok(successList, `${lang}/${session}: missing success-criteria list`);
      const cards = [
        ...successList.matchAll(/<li>\s*<label\b[^>]*>\s*<input\b[^>]*data-study-id="([^"]+)"/g),
      ];
      const expected = session === 'PA-S002' ? 7 : 5;
      assert.equal(
        cards.length,
        expected,
        `${lang}/${session}: expected ${expected} criterion cards`,
      );
      assert.equal(new Set(cards.map((card) => card[1])).size, expected);
    }
    const s002 = readFileSync(`dist/${lang}/sessions/PA-S002/index.html`, 'utf8');
    for (let level = 1; level <= 7; level++)
      assert.match(s002, new RegExp(`data-study-id="PA-S002:success:0${level}"`));
  }
});

test('PA-S001 keeps its authored vertical diagrams in both languages', () => {
  for (const lang of ['es', 'en']) {
    const source = readFileSync(`site/content/canonical/PA-S001-session-${lang}.html`, 'utf8');
    const html = readFileSync(`dist/${lang}/sessions/PA-S001/index.html`, 'utf8');
    assert.equal((source.match(/<svg\b/g) ?? []).length, 10);
    assert.equal((html.match(/<svg\b/g) ?? []).length >= 10, true);
    assert.match(html, /<figure[^>]*data-diagram/);
    assert.doesNotMatch(source, /<code[^>]*>\s*(?:flowchart|graph)\s+(?:LR|RL)\b/);
  }
});

test('PA-S002 publishes the supplied interactive studio through shared session assets', () => {
  const page = readFileSync('dist/es/sessions/PA-S002/index.html', 'utf8');
  assert.equal((page.match(/data-widget="/g) ?? []).length, 31);
  assert.match(page, /data-items="/);
  assert.match(page, /data-two-select-simulator/);
  assert.match(page, /data-weighted-matrix/);
  assert.match(page, /data-widget="mind-map"/);
  assert.match(page, /data-widget="flashcards"/);
  assert.match(page, /data-widget="simulator"/);
  assert.match(page, /data-widget="architecture-explorer"/);
  assert.match(page, /data-widget="decision-matrix"/);
  assert.match(page, /assets\/session-ui\.css/);
  assert.match(page, /assets\/session-ui\.js/);
  assert.doesNotMatch(page, /--accent:#9b1c35/);
  assert.doesNotMatch(page, /<script>\s*const scopes = JSON\.parse/);
  assert.match(page, /class="toc-fab"/);
  const paS001Map = readFileSync('dist/es/shared/diagrams/PA-S001/canonical-map-es.svg', 'utf8');
  assert.match(paS001Map, /class="mindmap-legend" role="group"/);
  assert.match(paS001Map, />Fundamentos</);
  assert.match(paS001Map, />Plataforma y producto</);
  assert.match(paS001Map, /\[class\*="section-edge-"\]\{[^}]*stroke-dasharray:4 5!important/);
  assert.match(paS001Map, /\.mindmap-legend > rect\{fill:#f0f4f8!important/);
});

test('categorized Mermaid diagrams expose a visible color legend and directional arrow styling', () => {
  const diagram = readFileSync(
    'dist/es/shared/diagrams/PA-S001/architecture-quality-relation-es.svg',
    'utf8',
  );
  assert.match(
    diagram,
    /class="diagram-legend" role="group" aria-label="Leyenda de categorías y relaciones"/,
  );
  assert.match(diagram, />Contexto</);
  assert.match(diagram, />Decisión</);
  assert.match(diagram, />Evidencia</);
  assert.match(diagram, /<desc[^>]*>[\s\S]*Leyenda de colores: Contexto, Decisión, Evidencia\./);
  assert.match(diagram, /\.edgePath \.path[^}]*stroke:#8395a9!important/);
  assert.match(diagram, /marker path[^}]*fill:#8395a9!important/);
});

test('shared diagram, simulator, and architecture explorer styling is normalized', () => {
  const script = readFileSync('site/shared/assets/session-ui.js', 'utf8');
  const styles = readFileSync('site/shared/assets/session-ui.css', 'utf8');
  assert.match(script, /markerWidth', '14'/);
  assert.match(script, /nodeLabel = 'true'/);
  assert.match(script, /diagram-legend/);
  assert.match(styles, /\.diagram-shape-node\[data-tone='blue'\]/);
  assert.match(styles, /\.diagram-shape-node\[data-tone='coral'\]/);
  assert.match(styles, /text\[data-node-label='true'\]\[data-tone='blue'\]/);
  assert.match(styles, /text\[data-message-label='true'\]\s*\{[^}]*font-size: 10px/);
  assert.match(styles, /\.diagram-arrow\s*\{[^}]*stroke-dasharray: 4 5/);
  assert.match(styles, /\.session-source \.diagram-legend\s*\{[^}]*background: transparent/);
  assert.match(
    styles,
    /figure\[data-diagram\]\s*> details\s*\{[^}]*border: 1px solid var\(--line\)/,
  );
  assert.match(styles, /figure\[data-diagram\]\s*> details\s*\{[^}]*background: var\(--surface\)/);
  assert.match(styles, /\.widget\[data-widget='simulator'\]/);
  assert.match(styles, /widget\[data-widget='simulator'\] select\s*\{/);
  assert.match(styles, /widget\[data-widget='simulator'\] \[aria-live='polite'\]/);
  assert.match(script, /querySelectorAll\('\[data-widget="architecture-explorer"\]'\)/);
  assert.match(styles, /\.widget\[data-widget='architecture-explorer'\]/);
  assert.match(styles, /\.session-map-node\.is-selected/);
  assert.match(styles, /#global-architecture-svg\s+\.architecture-explorer-edge/);
  assert.match(
    styles,
    /ul:not\(\.study-list\):not\(\.success-study-list\)[\s\S]*?:not\(\.session-map-legend\)/,
  );
  assert.match(script, /querySelectorAll\('\[data-widget="decision-matrix"\]'\)/);
  assert.match(styles, /\.widget\.session-decision-matrix/);
  assert.match(styles, /table\.decision-matrix-table/);
});
