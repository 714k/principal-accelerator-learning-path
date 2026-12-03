import { parse, type DefaultTreeAdapterTypes } from 'parse5';

type Element = DefaultTreeAdapterTypes.Element;
type Node = DefaultTreeAdapterTypes.Node;

function children(node: { childNodes: DefaultTreeAdapterTypes.ChildNode[] }): Element[] {
  return node.childNodes.filter((child): child is Element => 'tagName' in child);
}

function elements(node: { childNodes: DefaultTreeAdapterTypes.ChildNode[] }): Element[] {
  return children(node).flatMap((child) => [child, ...elements(child)]);
}

function attribute(node: Element, name: string): string | undefined {
  return node.attrs.find((entry) => entry.name === name)?.value;
}

function hasClass(node: Element, name: string): boolean {
  return (attribute(node, 'class') ?? '').split(/\s+/).includes(name);
}

function parent(node: Node): Element | undefined {
  const ancestor = 'parentNode' in node ? node.parentNode : null;
  return ancestor && 'tagName' in ancestor ? ancestor : undefined;
}

function ancestor(node: Node, predicate: (candidate: Element) => boolean): Element | undefined {
  let current = parent(node);
  while (current) {
    if (predicate(current)) return current;
    current = parent(current);
  }
  return undefined;
}

function text(node: Node): string {
  if (node.nodeName === '#text' && 'value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
}

function describe(node: Element): string {
  return `<${node.tagName}${attribute(node, 'id') ? ` id="${attribute(node, 'id')}"` : ''}${attribute(node, 'data-study-id') ? ` data-study-id="${attribute(node, 'data-study-id')}"` : ''}>`;
}

function isObjective(node: Element): boolean {
  return (
    attribute(node, 'data-section') === 'objective' ||
    hasClass(node, 'session-objective-card') ||
    (/^h[2-6]$/.test(node.tagName) && /^(?:Objetivo|Objective)$/.test(text(node).trim()))
  );
}

function isSynthesis(node: Element): boolean {
  return (
    attribute(node, 'data-section') === 'summary' ||
    (hasClass(node, 'synthesis') && ['aside', 'section'].includes(node.tagName)) ||
    (/^h[2-6]$/.test(node.tagName) &&
      /^(?:Síntesis en 30 segundos|Synthesis in 30 seconds|30-second synthesis)$/i.test(
        text(node).trim(),
      ))
  );
}

function structure(document: DefaultTreeAdapterTypes.Document, allNodes = false): string[] {
  const result: string[] = [];
  const componentClasses = new Set([
    'page-intro',
    'layout',
    'toc',
    'section-heading',
    'section-number',
    'section-title',
    'heading-kicker',
    'heading-title',
    'session-objective-card',
    'synthesis',
    'synthesis-plain',
    'mechanism-steps',
    'canonical-ordered-list',
    'canonical-unordered-list',
    'session-table-scroll',
    'resource-link-list',
    'qa-disclosure',
    'concept-example-disclosure',
    'diagram-card',
    'visual-learning-studio',
    'professional-area-tabs',
    'study-list',
    'success-study-list',
    'flashcard-deck',
    'mind-map-controls',
    'matrix-controls',
    'matrix-result',
    'toc-fab',
  ]);
  const structuralTags = new Set([
    'main',
    'article',
    'section',
    'nav',
    'header',
    'footer',
    'aside',
    'figure',
    'picture',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'dl',
    'dt',
    'dd',
    'ol',
    'ul',
    'li',
    'input',
    'select',
    'button',
    'fieldset',
    'legend',
    'blockquote',
    'pre',
  ]);
  // Prose and inline formatting may differ with the language or source format.
  // Compare the shared outline, controls, native collections, and closed components.
  const isStructural = (node: Element): boolean =>
    structuralTags.has(node.tagName) ||
    (/^h[1-6]$/.test(node.tagName) &&
      (attribute(node, 'id') !== undefined ||
        !!ancestor(node, (entry) =>
          ['session-objective-card', 'synthesis'].some((name) => hasClass(entry, name)),
        ))) ||
    ['data-widget', 'data-section', 'data-concept', 'data-diagram', 'data-study-id'].some(
      (name) => attribute(node, name) !== undefined,
    ) ||
    (attribute(node, 'class') ?? '').split(/\s+/).some((name) => componentClasses.has(name));
  const walk = (node: { childNodes: DefaultTreeAdapterTypes.ChildNode[] }, depth: number): void => {
    for (const child of children(node)) {
      const structural = allNodes || isStructural(child);
      if (structural)
        result.push(
          `${depth}:${child.tagName}:${attribute(child, 'class') ?? ''}:${attribute(child, 'data-widget') ?? ''}:${attribute(child, 'data-section') ?? ''}:${attribute(child, 'data-concept') === undefined ? '' : 'concept'}:${attribute(child, 'data-diagram') === undefined ? '' : 'diagram'}`,
        );
      walk(child, depth + Number(structural));
    }
  };
  walk(document, 0);
  return result;
}

/** Build-time checks for every emitted ES/EN PA-S00X session. */
export function sessionContractViolations(
  html: string,
  route: string,
  lang: 'es' | 'en',
): string[] {
  const document = parse(html);
  const all = elements(document);
  const issues: string[] = [];
  const prefix = `${route} ${lang}`;
  for (const input of all.filter(
    (node) => node.tagName === 'input' && attribute(node, 'type')?.toLowerCase() === 'checkbox',
  )) {
    const item = ancestor(input, (node) => node.tagName === 'li');
    const list = item && parent(item);
    const wrappingLabel = ancestor(input, (node) => node.tagName === 'label');
    const id = attribute(input, 'id');
    const linkedLabel = id
      ? all.find((node) => node.tagName === 'label' && attribute(node, 'for') === id)
      : undefined;
    if (
      !item ||
      !list ||
      !['study-list', 'success-study-list'].some((name) => hasClass(list, name)) ||
      !(wrappingLabel || linkedLabel)
    )
      issues.push(
        `${prefix}: ${describe(input)} must be in .study-list > li or .success-study-list > li with an associated <label>`,
      );
  }
  for (const list of all.filter((node) => node.tagName === 'dl'))
    if (
      !children(list).some(
        (node) => node.tagName === 'div' && attribute(node, 'data-concept') !== undefined,
      )
    )
      issues.push(`${prefix}: ${describe(list)} lacks a direct div[data-concept]`);
  const answer = /(?:Respuesta(?: razonada)?|Answer|Reasoned (?:answer|response)|Response)\s*:/i;
  const question = /(?:Pregunta|Question)\s*:|[¿?]/i;
  for (const block of all.filter((node) => ['p', 'li'].includes(node.tagName))) {
    if (ancestor(block, (node) => node.tagName === 'details' && hasClass(node, 'qa-disclosure')))
      continue;
    if (ancestor(block, (node) => ['pre', 'code', 'script', 'style'].includes(node.tagName)))
      continue;
    const content = text(block);
    const next = parent(block)?.childNodes;
    const index = next?.indexOf(block);
    const sibling =
      index === undefined ? undefined : next?.slice(index + 1).find((node) => 'tagName' in node);
    if (
      (question.test(content) && answer.test(content)) ||
      (question.test(content) && sibling && 'tagName' in sibling && answer.test(text(sibling)))
    )
      issues.push(
        `${prefix}: ${describe(block)} has a question/answer block outside <details class="qa-disclosure">`,
      );
  }
  const scanText = (node: Node): void => {
    if (
      node.nodeName === '#text' &&
      'value' in node &&
      /Borrador de revisión|Revision draft/i.test(node.value) &&
      !ancestor(node, (entry) => ['pre', 'code', 'script', 'style'].includes(entry.tagName))
    )
      issues.push(`${prefix}: editorial notice "${node.value.trim().slice(0, 90)}" is visible`);
    if ('childNodes' in node) for (const child of node.childNodes) scanText(child);
  };
  scanText(document);
  for (const container of all) {
    let sawSynthesis = false;
    for (const child of children(container)) {
      if (child.tagName === 'section' && !isObjective(child) && !isSynthesis(child))
        sawSynthesis = false;
      if (isSynthesis(child)) sawSynthesis = true;
      if (isObjective(child) && sawSynthesis)
        issues.push(`${prefix}: Objective follows 30-second synthesis in ${describe(container)}`);
    }
  }
  for (const node of all.filter((entry) => entry.tagName.startsWith('ui-')))
    issues.push(`${prefix}: unexpanded declarative tag ${describe(node)}`);
  return issues;
}

export function sessionPairViolations(esHtml: string, enHtml: string, route: string): string[] {
  const es = parse(esHtml);
  const en = parse(enHtml);
  const esElements = elements(es);
  const enElements = elements(en);
  const issues: string[] = [];
  const esIds = esElements.map((node) => attribute(node, 'id')).filter(Boolean);
  const enIds = enElements.map((node) => attribute(node, 'id')).filter(Boolean);
  if (JSON.stringify(esIds) !== JSON.stringify(enIds)) {
    const index = esIds.findIndex((id, position) => id !== enIds[position]);
    issues.push(
      `${route} ES/EN: ID sequence differs at ${index >= 0 ? index : Math.min(esIds.length, enIds.length)} (${esIds[index] ?? '∅'} vs ${enIds[index] ?? '∅'})`,
    );
  }
  // PA-S003 was supplied as plain Spanish prose and English Markdown. Its
  // paragraph and inline markup differ, so compare its contract components and
  // outline. Every other paired session must match at every HTML element.
  const compareAllNodes = route !== 'PA-S003';
  const esStructure = structure(es, compareAllNodes);
  const enStructure = structure(en, compareAllNodes);
  if (JSON.stringify(esStructure) !== JSON.stringify(enStructure)) {
    const index = esStructure.findIndex((entry, position) => entry !== enStructure[position]);
    issues.push(
      `${route} ES/EN: HTML/component structure differs at node ${index >= 0 ? index : Math.min(esStructure.length, enStructure.length)} (${esStructure[index] ?? '∅'} vs ${enStructure[index] ?? '∅'}); totals ${esStructure.length}/${enStructure.length}`,
    );
  }
  return issues;
}
