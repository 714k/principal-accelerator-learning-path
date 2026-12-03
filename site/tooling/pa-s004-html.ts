import { expandSessionComponents, placeTocFabsAtSectionEnds, shell } from './render.ts';

type Lang = 'es' | 'en';

export function assertS004HtmlPair(spanish: string, english: string): void {
  spanish = expandSessionComponents(spanish);
  english = expandSessionComponents(english);
  const signature = (source: string) => ({
    sections: [...source.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]),
    widgets: [...source.matchAll(/\bdata-widget="([^"]+)"/g)].map((match) => match[1]),
    concepts: [...source.matchAll(/\bdata-concept(?:\s|=|>)/g)].length,
    tables: [...source.matchAll(/<table\b/g)].length,
    diagrams: [...source.matchAll(/<figure\b[^>]*\bdata-diagram=/g)].length,
    code: [...source.matchAll(/<pre\b/g)].length,
    study: [...source.matchAll(/data-study-id="([^"]+)"/g)].map((match) => match[1]),
  });
  const es = signature(spanish);
  const en = signature(english);
  if (JSON.stringify(es) !== JSON.stringify(en))
    throw new Error(
      `PA-S004 ES/EN structure mismatch: ${JSON.stringify(es)} vs ${JSON.stringify(en)}`,
    );
  if (
    es.sections.length < 25 ||
    es.widgets.length !== 31 ||
    es.concepts !== 44 ||
    es.study.length !== 11
  )
    throw new Error('PA-S004 normalized session source is incomplete');
  for (const source of [spanish, english]) {
    if (/<script\b(?![^>]*type="application\/json")/i.test(source))
      throw new Error('PA-S004 source contains executable inline JavaScript');
    if (/<style\b/i.test(source)) throw new Error('PA-S004 source contains inline CSS');
  }
}

export function renderS004Html(source: string, lang: Lang, base: string): string {
  source = expandSessionComponents(source.replace(/^<!-- prettier-ignore -->\s*/, ''));
  const es = lang === 'es';
  const title = source.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const lead = source.match(/<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p class="lead">([\s\S]*?)<\/p>/i)?.[1];
  const phase = source.match(/<article[^>]*>\s*<p class="eyebrow">([\s\S]*?)<\/p>/i)?.[1];
  const toc =
    source.match(/<details class="toc" id="table-of-contents">[\s\S]*?<\/details>/i)?.[0] ??
    source.match(/<nav id="table-of-contents"[\s\S]*?<\/nav>/i)?.[0];
  if (!title || !lead || !phase || !toc) throw new Error(`Incomplete PA-S004 ${lang} source`);
  const tocDetails = toc.startsWith('<details')
    ? toc
    : (() => {
        const tocBody = toc.replace(/<h2 id="toc-heading">[\s\S]*?<\/h2>/i, '');
        return `<details class="toc" id="table-of-contents"><summary>${es ? 'Tabla de contenido' : 'Table of contents'}</summary><nav aria-labelledby="toc-heading"><h2 class="sr-only" id="toc-heading">${es ? 'Contenido' : 'Contents'}</h2>${tocBody.replace(/^<nav[^>]*>|<\/nav>$/g, '')}</nav></details>`;
      })();
  const article = source
    .replace(
      /<article[^>]*>\s*<p class="eyebrow">[\s\S]*?<\/p>\s*<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p class="lead">[\s\S]*?<\/p>/i,
      (opening) => {
        const dataRelations = opening.match(/\bdata-relations=(?:"[^"]*"|'[^']*')/)?.[0] || '';
        return `<article class="canonical-theory session-source" ${dataRelations}>`;
      },
    )
    .replace(toc, '')
    .replace(/<\/article>\s*$/, '</article>');
  const breadcrumb = expandSessionComponents(
    `<ui-breadcrumb home-href="${base}${lang}/" sessions-href="${base}${lang}/sessions/" sessions-label="${es ? 'Sesiones' : 'Sessions'}" current="PA-S004"></ui-breadcrumb>`,
  );
  const intro = expandSessionComponents(
    `<ui-page-intro><ui-slot name="phase">${phase}</ui-slot><ui-slot name="title">${title}</ui-slot><ui-slot name="lead">${lead}</ui-slot></ui-page-intro>`,
  );
  return shell(
    lang,
    title.replace(/<[^>]+>/g, ''),
    `${breadcrumb}${intro}<div class="layout">${tocDetails}${placeTocFabsAtSectionEnds(article, lang)}</div>`,
    base,
    `${es ? 'en' : 'es'}/sessions/PA-S004/`,
  );
}
