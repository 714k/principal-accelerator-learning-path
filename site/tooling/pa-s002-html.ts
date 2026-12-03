import { expandSessionComponents, placeTocFabsAtSectionEnds, shell } from './render.ts';

type Lang = 'es' | 'en';

export function assertS002HtmlPair(spanish: string, english: string): void {
  const signature = (source: string) => {
    const html = expandSessionComponents(source);
    return {
      sections: [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]),
      widgets: [...html.matchAll(/\bdata-widget="([^"]+)"/g)].map((match) => match[1]),
      concepts: [...html.matchAll(/\bdata-concept(?:\s|=|>)/g)].length,
      figures: [...html.matchAll(/<figure\b[^>]*\bdata-diagram=/g)].length,
      code: [...html.matchAll(/<pre\b/g)].length,
      study: [...html.matchAll(/data-study-id="([^"]+)"/g)].map((match) => match[1]),
    };
  };
  const es = signature(spanish);
  const en = signature(english);
  if (JSON.stringify(es) !== JSON.stringify(en))
    throw new Error(
      `PA-S002 ES/EN structure mismatch: ${JSON.stringify(es)} vs ${JSON.stringify(en)}`,
    );
  if (
    es.sections.length < 25 ||
    es.widgets.length !== 31 ||
    es.concepts !== 34 ||
    es.figures !== 10 ||
    es.study.length !== 14
  )
    throw new Error('PA-S002 declarative session source is incomplete');
  for (const source of [spanish, english]) {
    if (/<script\b/i.test(source) || /<style\b/i.test(source))
      throw new Error('PA-S002 source contains inline CSS or JavaScript');
  }
}

export function renderS002Html(source: string, lang: Lang, base: string): string {
  source = expandSessionComponents(source.replace(/^<!-- prettier-ignore -->\s*/, ''));
  const es = lang === 'es';
  const title = source.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const lead = source.match(/<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p class="lead">([\s\S]*?)<\/p>/i)?.[1];
  const phase = source.match(/<article[^>]*>\s*<p class="eyebrow">([\s\S]*?)<\/p>/i)?.[1];
  const toc = source.match(/<details class="toc" id="table-of-contents">[\s\S]*?<\/details>/i)?.[0];
  if (!title || !lead || !phase || !toc) throw new Error(`Incomplete PA-S002 ${lang} source`);
  const article = source
    .replace(
      /<article[^>]*>\s*<p class="eyebrow">[\s\S]*?<\/p>\s*<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p class="lead">[\s\S]*?<\/p>/i,
      (opening) => {
        const relations = opening.match(/\bdata-relations=(?:"[^"]*"|'[^']*')/)?.[0] || '';
        return `<article class="canonical-theory session-source" ${relations}>`;
      },
    )
    .replace(toc, '')
    .replace(/<\/article>\s*$/, '</article>');
  const breadcrumb = expandSessionComponents(
    `<ui-breadcrumb home-href="${base}${lang}/" sessions-href="${base}${lang}/sessions/" sessions-label="${es ? 'Sesiones' : 'Sessions'}" current="PA-S002"></ui-breadcrumb>`,
  );
  const intro = expandSessionComponents(
    `<ui-page-intro><ui-slot name="phase">${phase}</ui-slot><ui-slot name="title">${title}</ui-slot><ui-slot name="lead">${lead}</ui-slot></ui-page-intro>`,
  );
  return shell(
    lang,
    title.replace(/<[^>]+>/g, ''),
    `${breadcrumb}${intro}<div class="layout">${toc}${placeTocFabsAtSectionEnds(article, lang)}</div>`,
    base,
    `${es ? 'en' : 'es'}/sessions/PA-S002/`,
  );
}
