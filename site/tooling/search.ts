import type { Page } from './content.ts';
import { canonicalSearchSections } from './canonical.ts';

export interface SearchEntry {
  title: string;
  context: string;
  href: string;
  text: string;
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}
function htmlSessionSearchSections(source: string): { id: string; title: string; text: string }[] {
  const visible = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ');
  const sections = [
    ...[...visible.matchAll(/<section\b[^>]*>/g)]
      .filter((match) => /\bdata-section="[^"]+"/.test(match[0]))
      .map((match) => ({
        index: match.index!,
        id: match[0].match(/\bid="([^"]+)"/)?.[1] ?? '',
        openingTagLength: match[0].length,
      }))
      .filter((section) => section.id),
    ...[
      ...visible.matchAll(/<div\b[^>]*class="session-intro-component"[^>]*\bid="([^"]+)"[^>]*>/g),
    ].map((match) => ({ index: match.index!, id: match[1]!, openingTagLength: match[0].length })),
  ].sort((a, b) => a.index - b.index);
  const plain = (value: string) =>
    value
      .replace(/<[^>]*>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  return sections.map((section, index) => {
    const start = section.index + section.openingTagLength;
    const end = sections[index + 1]?.index ?? visible.length;
    const body = visible.slice(start, end);
    const heading = body.match(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>/i);
    return {
      id: section.id,
      title: heading ? plain(heading[1]!) : section.id,
      text: plain(body),
    };
  });
}

export function searchIndex(
  lang: 'es' | 'en',
  base: string,
  pages: { route: string; page: Page }[],
  canonicalSession?: string,
  supplementalSessions: { id: string; title: string; source: string }[] = [],
): SearchEntry[] {
  const es = lang === 'es';
  const root = `${base}${lang}/`;
  const dashboard = es
    ? [
        ['roadmap', 'Sesiones disponibles', 'Roadmap y sesiones disponibles'],
        [
          'study',
          'Actividad marcada',
          'Ejercicios, criterios de repaso y gráficos de barras, pie, donut y línea',
        ],
        [
          'signals',
          'Señales principales',
          'Resumen con estado del programa, dominio, revisitas, publicación y sus fuentes',
        ],
        ['status', 'Estado general del programa', 'Progreso canónico del programa'],
        ['mastery', 'Dominio respaldado', 'Evaluación de dominio L1–L5'],
        ['artifacts', 'Artefactos públicos', 'Capítulo editorial y proyecto de portafolio'],
        ['revisit', 'Revisitas', 'Cola de revisiones pendientes'],
        ['projects', 'Proyectos y sistemas', 'Estado del Learning Site y Portafolio'],
        ['activity', 'Actividad y siguiente trabajo', 'Actividad registrada y trabajo siguiente'],
      ]
    : [
        ['roadmap', 'Available sessions', 'Roadmap and available sessions'],
        [
          'study',
          'Marked study activity',
          'Exercises, review criteria, and bar, pie, donut and line charts',
        ],
        [
          'signals',
          'Key signals',
          'Summary of program status, mastery, revisits, publication, and their sources',
        ],
        ['status', 'Overall program status', 'Canonical program progress'],
        ['mastery', 'Evidence-backed mastery', 'L1–L5 mastery assessment'],
        ['artifacts', 'Public artifacts', 'Editorial chapter and portfolio project'],
        ['revisit', 'Revisits', 'Pending review queue'],
        ['projects', 'Projects and systems', 'Learning Site and Portfolio status'],
        ['activity', 'Activity and next work', 'Recorded activity and next work'],
      ];
  const entries: SearchEntry[] = [
    {
      title: es ? 'Panel de aprendizaje' : 'Learning dashboard',
      context: 'Dashboard',
      href: root,
      text: es
        ? 'Dashboard, actividad local, progreso y proyectos'
        : 'Dashboard, local activity, progress and projects',
    },
    ...dashboard.map(([id, title, text]) => ({
      title: title!,
      context: es ? 'Panel de aprendizaje' : 'Learning dashboard',
      href: `${root}#${id}`,
      text: text!,
    })),
    {
      title: es ? 'Sesiones' : 'Sessions',
      context: es ? 'Índice' : 'Index',
      href: `${root}sessions/`,
      text: es ? 'Sesiones disponibles por fase' : 'Available sessions by phase',
    },
    {
      title: es ? 'Proyectos' : 'Projects',
      context: es ? 'Índice' : 'Index',
      href: `${root}projects/`,
      text: es ? 'Proyectos y sistemas P0' : 'P0 projects and systems',
    },
    {
      title: 'PA-S003',
      context: es ? 'Sesión' : 'Session',
      href: `${root}sessions/PA-S003/`,
      text: es
        ? 'Arquitectura del portafolio y Learning Site, límites de producto, IA, rutas y accesibilidad'
        : 'Portfolio and Learning Site architecture, product boundaries, information architecture, routes, and accessibility',
    },
    {
      title: 'PA-S004',
      context: es ? 'Sesión' : 'Session',
      href: `${root}sessions/PA-S004/`,
      text: es
        ? 'Sistema de diseño, tokens, WCAG, semántica HTML, teclado, foco y verificación'
        : 'Design system, tokens, WCAG, HTML semantics, keyboard, focus, and verification',
    },
    {
      title: 'PA-S005',
      context: es ? 'Sesión' : 'Session',
      href: `${root}sessions/PA-S005/`,
      text: es
        ? 'Arquitectura de contenido bilingüe, internacionalización, locales, rutas, fallback y accesibilidad'
        : 'Bilingual content architecture, internationalization, locales, routes, fallback, and accessibility',
    },
    {
      title: 'PA-S007',
      context: es ? 'Sesión' : 'Session',
      href: `${root}sessions/PA-S007/`,
      text: es
        ? 'Abstracción, encapsulación, modularidad, contratos públicos, invariantes y límites de módulos'
        : 'Abstraction, encapsulation, modularity, public contracts, invariants, and module boundaries',
    },
  ];
  for (const { route, page } of pages) {
    if (page.lang !== lang) throw new Error(`Search page language mismatch: ${route}`);
    const href = `${root}${route}/`;
    entries.push({
      title: page.title,
      context: page.kind === 'session' ? (es ? 'Sesión' : 'Session') : es ? 'Proyecto' : 'Project',
      href,
      text: `${page.id} ${page.description}`,
    });
    const canonical =
      page.kind === 'session' && canonicalSession
        ? canonicalSession.includes('<section')
          ? htmlSessionSearchSections(canonicalSession)
          : canonicalSearchSections(canonicalSession)
        : undefined;
    if (canonical)
      for (const section of canonical)
        entries.push({
          title: section.title,
          context: page.title,
          href: `${href}#${section.id}`,
          text: section.text,
        });
    else
      for (const section of page.sections) {
        entries.push({
          title: section.title,
          context: page.title,
          href: `${href}#${section.id}`,
          text: [
            ...section.paragraphs,
            ...strings(section.checklist),
            ...strings(section.studyItems),
            ...strings(section.table),
            ...strings(section.diagram),
            section.code ?? '',
            ...(section.id === 'visual-learning-guide' ? strings(page.visualLearning) : []),
          ].join(' '),
        });
      }
    for (const reference of canonical ? [] : page.references) {
      entries.push({
        title: reference.title,
        context: es ? 'Fuente de ' + page.title : 'Source for ' + page.title,
        href: `${href}#ref-${reference.id}`,
        text: `${reference.id} ${reference.url}`,
      });
    }
  }
  for (const chapter of supplementalSessions) {
    const href = `${root}sessions/${chapter.id}/`;
    for (const section of htmlSessionSearchSections(chapter.source)) {
      entries.push({
        title: section.title,
        context: `${chapter.id} · ${chapter.title}`,
        href: `${href}#${section.id}`,
        text: section.text,
      });
    }
  }
  entries.push(
    {
      title: 'Professional portfolio',
      context: es ? 'Portafolio público' : 'Public portfolio',
      href: `${base}portfolio/`,
      text: 'Staff Software Engineer. Frontend engineering, design systems, accessibility, platform-level product work.',
    },
    {
      title: 'Selected work',
      context: 'Professional portfolio',
      href: `${base}portfolio/#work`,
      text: 'Principal Accelerator Learning Path P0 bilingual learning site and professional portfolio draft.',
    },
    {
      title: 'Direction',
      context: 'Professional portfolio',
      href: `${base}portfolio/#direction`,
      text: 'Frontend Platform Architecture and AI Product Engineering.',
    },
    {
      title: 'Contact',
      context: 'Professional portfolio',
      href: `${base}portfolio/#contact`,
      text: 'No public contact channel has been supplied.',
    },
  );
  return entries;
}
