import { escapeHtml, placeTocFabsAtSectionEnds, sectionHeading, shell } from './render.ts';
function inline(value: string): string {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1">$1</a>');
}
function paragraph(value: string): string {
  const lead = value.match(/^\*\*([^*]+?)\.\*\*\s+(.+)$/);
  if (lead)
    return `<p class="split-lead"><strong>${inline(lead[1]!)}</strong><span>${inline(lead[2]!)}</span></p>`;
  if (/\s(?:→|←|↔|⟶|⇒|->|<-)\s/.test(value) && !value.includes(' · ') && !/[.!?;]$/.test(value))
    return `<p class="flow-card">${inline(value)}</p>`;
  return `<p>${inline(value)}</p>`;
}
function synthesis(title: string, items: string[]): string {
  return `<aside class="synthesis"><h2>${inline(title)}</h2><ol>${items.map((item) => `<li>${inline(item.replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol></aside>`;
}
// The Spanish handoff is plain paragraphs. These headings mirror the authored
// English chapter's structure without changing or omitting any Spanish prose.
const spanishHeadings: Record<number, { id: string; level: 2 | 3; title: string }> = {
  8: { id: 's003-2', level: 2, title: 'Conceptos' },
  12: { id: 's003-4', level: 3, title: 'Stakeholders y vistas arquitectónicas' },
  16: { id: 's003-5', level: 3, title: 'Límites de producto y propiedad' },
  20: { id: 's003-6', level: 3, title: 'Atributos de calidad, restricciones y ADR' },
  28: { id: 's003-7', level: 3, title: 'Arquitectura de información y modelo de contenido' },
  36: { id: 's003-8', level: 3, title: 'Rutas, módulos y estructura semántica' },
  48: { id: 's003-9', level: 2, title: 'Tema principal: Arquitectura P0 como contrato editorial' },
  56: { id: 's003-10', level: 2, title: 'Subtemas' },
  60: {
    id: 's003-12',
    level: 3,
    title: 'Subtema 2: Arquitectura del Learning Site y relaciones bilingües',
  },
  64: {
    id: 's003-13',
    level: 3,
    title: 'Subtema 3: Encontrabilidad y verificación de publicación',
  },
  67: {
    id: 's003-14',
    level: 3,
    title: 'Subtema 4: Vistas arquitectónicas y revisión de decisiones',
  },
  76: { id: 's003-15', level: 2, title: 'Ejercicios' },
  81: { id: 's003-16', level: 2, title: 'Fuentes y referencias curadas' },
};
export function renderS003(source: string, lang: 'es' | 'en', base: string): string {
  const lines = source.split('\n'),
    output: string[] = [],
    toc: string[] = [];
  let n = 0,
    chapterTitleSeen = false,
    sectionNumber = 0,
    subtopicNumber = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const spanishHeading = lang === 'es' ? spanishHeadings[i + 1] : undefined;
    if (spanishHeading) {
      const headings = [spanishHeading];
      if (i + 1 === 8)
        headings.push({
          id: 's003-3',
          level: 3,
          title: 'Arquitectura de software: estructuras y decisiones',
        });
      if (i + 1 === 56)
        headings.push({
          id: 's003-11',
          level: 3,
          title: 'Subtema 1: Arquitectura del portafolio y evidencia pública segura',
        });
      for (const heading of headings) {
        if (heading.level === 2) {
          sectionNumber++;
          toc.push(`<li><a href="#${heading.id}">${inline(heading.title)}</a></li>`);
          output.push(sectionHeading(2, heading.id, inline(heading.title), lang, sectionNumber));
        } else output.push(`<h3 id="${heading.id}">${inline(heading.title)}</h3>`);
      }
    }
    if (
      !line.trim() ||
      line === '---' ||
      /^(?:Metadatos|Metadata):/.test(line) ||
      /\*\*(?:Hechos confirmados|Supuestos e inferencias|Incertidumbres y limitaciones|Cómo verificarlo|Confirmed facts|Assumptions and inferences|Uncertainties and limitations|How to verify)(?::|\*\*)/i.test(
        line,
      ) ||
      /^\*\*(?:Estado(?: editorial)?|Editorial(?: status)?):/i.test(line) ||
      /\*\*Estado editorial de este bloque:/i.test(line)
    )
      continue;
    if (/^(SÍNTESIS EN 30 SEGUNDOS|## 30-second synthesis)$/i.test(line)) {
      const items: string[] = [];
      while (/^\d+\. /.test(lines[i + 1] ?? '')) items.push(lines[++i]!);
      output.push(synthesis(line.replace(/^## /, ''), items));
      continue;
    }
    const h = line.match(/^(#{1,3}) (.+)$/);
    if (h) {
      const level = h[1]!.length,
        title = h[2]!,
        id = `s003-${++n}`;
      if (level === 1 && !chapterTitleSeen) {
        chapterTitleSeen = true;
        continue;
      }
      if (level === 2) {
        sectionNumber++;
        toc.push(`<li><a href="#${id}">${inline(title)}</a></li>`);
      }
      if (level === 2 && /^Subtopics$/i.test(title)) subtopicNumber = 0;
      const displayTitle =
        level === 3 && subtopicNumber >= 0 && n >= 10 && n <= 14
          ? `Subtopic ${++subtopicNumber}: ${title}`
          : title;
      output.push(
        level === 2
          ? sectionHeading(2, id, inline(displayTitle), lang, sectionNumber)
          : `<h${level} id="${id}">${inline(displayTitle)}</h${level}>`,
      );
      continue;
    }
    const level = line.match(/^(Nivel|Level) ([123]) — ([^.]+)\.\s*(.+)$/);
    if (level) {
      const title = `${level[1]} ${level[2]} — ${level[3]}`;
      if (level[2] === '3')
        output.push(
          `<details class="deep-dive"><summary><span class="reading-level-title">${inline(title)}</span></summary><p>${inline(level[4]!)}</p></details>`,
        );
      else
        output.push(
          `<div class="reading-level"><h4>${inline(title)}</h4><p>${inline(level[4]!)}</p></div>`,
        );
      continue;
    }
    const retrieval = line.match(
      /^Recuperación\.\s*(.+?)(?:Respuesta(?: y retroalimentación)?:|Answer(?: and feedback)?:)\s*(.+)$/i,
    );
    if (retrieval) {
      output.push(
        `<details class="mechanism-retrieval"><summary><strong>${lang === 'es' ? 'Comprueba lo aprendido' : 'Check what you learned'}:</strong> ${inline(retrieval[1]!)}</summary><p><strong>${lang === 'es' ? 'Respuesta razonada' : 'Reasoned answer'}:</strong> ${inline(retrieval[2]!)}</p></details>`,
      );
      continue;
    }
    const exercise = line.match(
      /^(?:\d+\.\s+|-\s+\[ \]\s+)?`?(S003-EX-\d+|PA-S003:exercise:\d+)`?\s*[—–-]?\s*(.+)$/,
    );
    if (exercise && /^(?:S003-EX-|PA-S003:exercise:)/.test(exercise[1]!)) {
      const id = `PA-S003:exercise:${String(Number(exercise[1]!.match(/\d+$/)?.[0] ?? 0)).padStart(2, '0')}`;
      output.push(
        `<li class="canonical-study-item"><label><input type="checkbox" data-study-id="${id}"><span><strong>${inline(exercise[1]!)}</strong> ${inline(exercise[2]!)}</span></label></li>`,
      );
      continue;
    }
    const ordered = line.match(/^(\d+)\. (.+)$/);
    if (ordered) {
      output.push(
        `<p class="s003-item"><strong>${ordered[1]!.padStart(2, '0')}</strong><span>${inline(ordered[2]!)}</span></p>`,
      );
      continue;
    }
    const bullet = line.match(/^- (.+)$/);
    if (bullet) {
      output.push(`<p class="s003-reference">${inline(bullet[1]!)}</p>`);
      continue;
    }
    if (/^(?:Al terminar|By the end|This session develops)\b/i.test(line)) {
      output.push(
        `<div class="session-objective-card"><h2>${lang === 'es' ? 'Objetivo' : 'Objective'}</h2>${paragraph(line)}</div>`,
      );
      continue;
    }
    output.push(paragraph(line));
  }
  for (let i = output.length - 1; i >= 0; i--) {
    if (!output[i]?.startsWith('<li class="canonical-study-item">')) continue;
    const end = i + 1;
    while (i > 0 && output[i - 1]?.startsWith('<li class="canonical-study-item">')) i--;
    output.splice(i, end - i, `<ul class="study-list">${output.slice(i, end).join('')}</ul>`);
  }
  const objectiveIndex = output.findIndex((item) =>
    item.includes('class="session-objective-card"'),
  );
  const synthesisIndex = output.findIndex((item) => item.includes('class="synthesis"'));
  if (objectiveIndex > synthesisIndex && synthesisIndex >= 0)
    output.splice(synthesisIndex, 0, output.splice(objectiveIndex, 1)[0]!);
  const title =
    lang === 'es'
      ? 'Arquitectura del portafolio y Learning Site'
      : 'Portfolio and Learning Site Architecture';
  const crumb = `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="${base}${lang}/">Dashboard</a><span aria-hidden="true">/</span><a href="${base}${lang}/sessions/">${lang === 'es' ? 'Sesiones' : 'Sessions'}</a><span aria-hidden="true">/</span><span>PA-S003</span></nav>`;
  const tocHtml = `<details class="toc" id="table-of-contents"><summary>${lang === 'es' ? 'Tabla de contenido' : 'Table of contents'}</summary><nav><ol>${toc.join('')}</ol></nav></details>`;
  const diagram = `<figure class="diagram"><img src="${base}${lang}/shared/diagrams/PA-S003/mindmap.svg" alt="${lang === 'es' ? 'Mapa mental de PA-S003: límites, ownership, arquitectura de información y verificación.' : 'PA-S003 mind map: boundaries, ownership, information architecture, and verification.'}"><figcaption>${lang === 'es' ? 'Mapa mental de la arquitectura P0.' : 'P0 architecture mind map.'}</figcaption></figure>`;
  return shell(
    lang,
    title,
    `${crumb}<div class="page-intro"><p class="eyebrow">F0 / PA-S003</p><h1>${title}</h1><p class="lead">${lang === 'es' ? 'Límites de producto, arquitectura de información y contratos verificables para P0.' : 'Product boundaries, information architecture, and verifiable contracts for P0.'}</p></div><div class="layout">${tocHtml}<article class="canonical-theory">${diagram}${placeTocFabsAtSectionEnds(output.join('\n'), lang)}</article></div>`,
    base,
    `${lang === 'es' ? 'en' : 'es'}/sessions/PA-S003/`,
  );
}
