import assert from 'node:assert/strict';
import test from 'node:test';
import { expandSessionComponents } from '../tooling/render.ts';
import { sessionContractViolations, sessionPairViolations } from '../tooling/session-contract.ts';

test('declarative components expand to native HTML and preserve slot markup', () => {
  const source = `<ui-estimated-time title="Tiempo &amp; estudio" region-label="Tabla" activity-header="Actividad" time-header="Tiempo"><ui-slot name="bodyRows"><tr><td id="row" aria-label="Exacto">A <code>&lt;b&gt;</code></td><td>2 h</td></tr></ui-slot><ui-slot name="description">Texto <a href="/fuente">original</a>.</ui-slot></ui-estimated-time>`;
  const output = expandSessionComponents(source);
  assert.match(output, /<section[^>]*class="session-intro-component"/);
  assert.match(output, /<h2 id="estimated-time-heading">Tiempo &amp; estudio<\/h2>/);
  assert.match(
    output,
    /<tr><td id="row" aria-label="Exacto">A <code>&lt;b&gt;<\/code><\/td><td>2 h<\/td><\/tr>/,
  );
  assert.match(output, /Texto <a href="\/fuente">original<\/a>\./);
  assert.doesNotMatch(output, /<ui-/);
});

test('learning preview preserves PA-S004 structure and entry cards remain available', () => {
  const source = `<ui-learning-preview title="Vista previa" staff-title="Staff" frontend-title="Frontend" ai-title="IA"><ui-slot name="staffContent">Uno</ui-slot><ui-slot name="frontendContent">Dos</ui-slot><ui-slot name="aiContent">Tres</ui-slot></ui-learning-preview>`;
  assert.match(expandSessionComponents(source), /<h3>Staff<\/h3>\s*<p>Uno<\/p>/);
  assert.match(
    expandSessionComponents(
      '<ui-preview-entry-card title="Tema">Contenido</ui-preview-entry-card>',
    ),
    /class="preview-entry-card"/,
  );
});

test('nested declarative lists expand inside native list items', () => {
  const source =
    '<ui-ordered-list><li>Uno<ui-ordered-list><li>Dos</li></ui-ordered-list></li></ui-ordered-list>';
  const output = expandSessionComponents(source);
  assert.equal((output.match(/<ol/g) ?? []).length, 2);
  assert.doesNotMatch(output, /<ui-/);
});

test('compiler rejects undeclared components and missing attributes', () => {
  assert.throws(
    () => expandSessionComponents('<ui-unknown></ui-unknown>'),
    /Unknown declarative component/,
  );
  assert.throws(
    () => expandSessionComponents('<ui-qa-disclosure></ui-qa-disclosure>'),
    /missing required attribute question/,
  );
});

test('session contract rejects malformed study controls, concepts, Q&A and notices', () => {
  const html = `<main><section><input type="checkbox" data-study-id="one"><dl></dl><p>Pregunta: ¿Qué? Respuesta: Algo.</p><p>Borrador de revisión</p></section></main>`;
  const issues = sessionContractViolations(html, 'PA-S099', 'es');
  assert.equal(issues.length, 4);
  assert.match(issues.join('\n'), /study-list > li/);
  assert.match(issues.join('\n'), /div\[data-concept\]/);
  assert.match(issues.join('\n'), /qa-disclosure/);
  assert.match(issues.join('\n'), /editorial notice/);
});

test('session contract checks objective order and ES/EN structure', () => {
  const reversed = `<main><article><section data-section="summary"><h2>Síntesis en 30 segundos</h2></section><section data-section="objective"><h2>Objetivo</h2></section></article></main>`;
  assert.match(
    sessionContractViolations(reversed, 'PA-S099', 'es').join('\n'),
    /Objective follows/,
  );
  assert.match(
    sessionPairViolations(
      '<main><section id="same"><p>A</p></section></main>',
      '<main><section id="other"><ul><li>B</li></ul></section></main>',
      'PA-S099',
    ).join('\n'),
    /ID sequence differs[\s\S]*structure differs/,
  );
  assert.match(
    sessionPairViolations(
      '<main><section id="same"><p>A</p></section></main>',
      '<main><section id="same"><ul><li>B</li></ul></section></main>',
      'PA-S099',
    ).join('\n'),
    /structure differs/,
  );
});
