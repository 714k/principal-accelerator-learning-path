type Element = { tag: string; start: number; end: number; children: Element[] };

// Keep original HTML slices so moving reading blocks cannot rewrite learner content.
export function orderSessionReadingBlocks(markup: string): string {
  const root: Element = { tag: '', start: 0, end: markup.length, children: [] };
  const stack = [root];
  const voidElements = new Set(
    'area base br col embed hr img input link meta param source track wbr'.split(' '),
  );
  const tags =
    /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?([a-z][\w:-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
  for (const match of markup.matchAll(tags)) {
    const tag = (match[1] ?? match[2])?.toLowerCase();
    if (!tag) continue;
    const end = match.index + match[0].length;
    if (match[0].startsWith('</')) {
      const index = stack.findLastIndex((element) => element.tag === tag);
      if (index < 1) continue;
      for (const element of stack.splice(index)) element.end = end;
    } else {
      const element: Element = { tag, start: match.index, end, children: [] };
      stack.at(-1)!.children.push(element);
      if (!match[1] && !voidElements.has(tag) && !match[0].endsWith('/>')) stack.push(element);
    }
  }

  const text = (element: Element): string =>
    markup
      .slice(element.start, element.end)
      .replace(/<span\b[^>]*class="[^"]*\bsection-number\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^\d+\.\s*/, '');
  const kind = (element: Element): 'objective' | 'synthesis' | undefined => {
    if (element.tag === 'li' && element.children[0]?.tag === 'a') {
      const anchor = element.children[0];
      const target = markup
        .slice(anchor.start, anchor.end)
        .match(/\bhref="#(objective|summary)"/)?.[1];
      if (target) return target === 'objective' ? 'objective' : 'synthesis';
    }
    if (/^h[2-6]$/.test(element.tag)) {
      const title = text(element);
      if (/^(?:objetivo|objective|goal|practical goal|subtopic \d+ objective)\b/i.test(title))
        return 'objective';
      if (
        /^(?:(?:síntesis|resumen|synthesis|summary) (?:en|in) 30 (?:segundos|seconds)|30[- ]second (?:synthesis|summary))$/i.test(
          title,
        )
      )
        return 'synthesis';
    }
    if (/^(?:div|section|aside)$/.test(element.tag) && element.children[0])
      return kind(element.children[0]);
    // Older sessions express their introductory objective as a paragraph without a heading.
    if (
      element.tag === 'p' &&
      /^(?:Al terminar|At the end|By the end|This session develops)\b/i.test(text(element))
    )
      return 'objective';
    return undefined;
  };
  const render = (element: Element): string => {
    if (!element.children.length) return markup.slice(element.start, element.end);
    let cursor = element.children[0]!.start;
    const opening = markup.slice(element.start, cursor);
    const parts = element.children.map((child) => {
      const part = markup.slice(cursor, child.start) + render(child);
      cursor = child.end;
      return part;
    });
    const blockEnd = (start: number): number => {
      let end = start + 1;
      if (/^h[2-6]$/.test(element.children[start]!.tag)) {
        while (
          end < element.children.length &&
          /^(?:p|ol|ul|blockquote|figure|details)$/.test(element.children[end]!.tag)
        )
          end++;
      }
      return end;
    };
    // Use the same objective panel in every renderer, including topic/subtopic headings.
    if (!/\b(?:class="[^"]*session-objective-card|id="objective")/.test(opening)) {
      for (let index = 0; index < element.children.length; index++) {
        const child = element.children[index]!;
        if (kind(child) !== 'objective' || !/^(?:h[2-6]|p)$/.test(child.tag)) continue;
        const end = blockEnd(index);
        parts[index] =
          `<div class="session-objective-card">${parts.slice(index, end).join('')}</div>`;
        parts.fill('', index + 1, end);
        index = end - 1;
      }
    }
    for (let index = 0; index < element.children.length; index++) {
      if (kind(element.children[index]!) !== 'synthesis') continue;
      const summaryEnd = blockEnd(index);
      if (!element.children[summaryEnd] || kind(element.children[summaryEnd]!) !== 'objective')
        continue;
      const objectiveEnd = blockEnd(summaryEnd);
      parts.splice(
        index,
        objectiveEnd - index,
        ...parts.slice(summaryEnd, objectiveEnd),
        ...parts.slice(index, summaryEnd),
      );
      index = objectiveEnd - 1;
    }
    return opening + parts.join('') + markup.slice(cursor, element.end);
  };
  return render(root);
}
