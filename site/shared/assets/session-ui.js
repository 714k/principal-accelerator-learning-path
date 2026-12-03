(() => {
  const sidebarToggle = document.querySelector('[data-sidebar-toggle]');
  const sidebar = document.getElementById(sidebarToggle?.getAttribute('aria-controls') ?? '');
  const sidebarClose = sidebar?.querySelector('[data-sidebar-close]');
  const mainColumn = document.querySelector('.site-main-column');
  if (sidebarToggle && sidebar && sidebarClose && mainColumn) {
    const mobile = globalThis.matchMedia('(max-width: 59.999rem)');
    const labels =
      document.documentElement.lang === 'es'
        ? { open: 'Abrir navegación', close: 'Cerrar navegación' }
        : { open: 'Open navigation', close: 'Close navigation' };
    const setOpen = (open, returnFocus = false) => {
      document.body.dataset.navigationOpen = String(open);
      sidebar.hidden = !open;
      sidebarToggle.setAttribute('aria-expanded', String(open));
      sidebarToggle.setAttribute('aria-label', open ? labels.close : labels.open);
      sidebarToggle.title = open ? labels.close : labels.open;
      if (returnFocus) sidebarToggle.focus({ preventScroll: true });
    };
    document.body.dataset.navigationEnhanced = 'true';
    sidebarToggle.hidden = false;
    setOpen(false);
    sidebarToggle.addEventListener('click', () => {
      const open = sidebar.hidden;
      setOpen(open);
      if (open) sidebarClose.focus({ preventScroll: true });
    });
    sidebarClose.addEventListener('click', () => setOpen(false, true));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !sidebar.hidden) {
        event.preventDefault();
        setOpen(false, true);
      }
    });
    sidebar.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false, true));
    });
    // Reveal content before keyboard or touch interaction on the narrow-screen strip.
    for (const type of ['pointerdown', 'focusin']) {
      mainColumn.addEventListener(type, (event) => {
        if (mobile.matches && !sidebar.hidden && !sidebarToggle.contains(event.target))
          setOpen(false);
      });
    }
  }

  const session = document.querySelector('.session-page');
  if (!session) return;

  const installFlashcardFlip = (card, front, back) => {
    const stage = document.createElement('div');
    stage.className = 'session-flashcard-stage';
    const inner = document.createElement('div');
    inner.className = 'session-flashcard-inner';
    const frontSide = document.createElement('div');
    frontSide.className = 'session-flashcard-side session-flashcard-front';
    const backSide = document.createElement('div');
    backSide.className = 'session-flashcard-side session-flashcard-back';
    front.hidden = false;
    back.hidden = false;
    frontSide.append(front);
    backSide.append(back);
    inner.append(frontSide, backSide);
    stage.append(inner);
    card.append(stage);
    return (revealed) => {
      card.classList.toggle('is-flipped', revealed);
      frontSide.setAttribute('aria-hidden', String(revealed));
      backSide.setAttribute('aria-hidden', String(!revealed));
    };
  };

  session.querySelectorAll('.copy-mermaid').forEach((copy) => {
    copy.addEventListener('click', async () => {
      const source = copy.closest('details')?.querySelector('code')?.textContent;
      if (!source) return;
      const english = document.documentElement.lang.startsWith('en');
      try {
        await globalThis.navigator.clipboard.writeText(source);
        copy.textContent = english ? 'Copied' : 'Copiado';
      } catch {
        copy.textContent = english ? 'Select the code to copy' : 'Selecciona el código para copiar';
      }
    });
  });

  // Session handoffs keep their authored widget data in inert JSON. The shared
  // runtime supplies the behavior for both language routes.
  session.querySelectorAll('[data-model-widget]').forEach((widget) => {
    const type = widget.dataset.widget;
    const data = widget.querySelector('script[type="application/json"]');
    const model = data ? JSON.parse(data.textContent) : null;
    const panel = widget.querySelector('.panel');
    const english = document.documentElement.lang.startsWith('en');
    if ((type === 'mind-map' || type === 'architecture-explorer') && model && panel) {
      const branch = widget.querySelector('.branch');
      const rootLabel = branch?.querySelector(':scope > strong');
      if (rootLabel) branch.before(rootLabel);
      const buttons = [...widget.querySelectorAll('button[data-node]')];
      const select = (button) => {
        buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
        const node = model[button.dataset.node];
        if (!node) return;
        panel.replaceChildren();
        const heading = document.createElement('strong');
        heading.textContent = node.title;
        const definition = document.createElement('p');
        definition.textContent = node.definition;
        const example = document.createElement('p');
        example.textContent = `${english ? 'Example' : 'Ejemplo'}: ${node.example}`;
        const relation = document.createElement('p');
        relation.textContent = `${english ? 'Relationship' : 'Relación'}: ${node.relation}`;
        panel.append(heading, definition, example, relation);
      };
      buttons.forEach((button) => button.addEventListener('click', () => select(button)));
      if (buttons[0]) select(buttons[0]);
    } else if (type === 'flashcards' && Array.isArray(model)) {
      const previous = widget.querySelector('[data-act="prev"]');
      const next = widget.querySelector('[data-act="next"]');
      const flip = widget.querySelector('[data-act="flip"]');
      const question = widget.querySelector('.question');
      const answer = widget.querySelector('.answer');
      const counter = widget.querySelector('.counter');
      if (!previous || !next || !flip || !question || !answer || !counter) return;
      let index = 0;
      let revealed = false;
      const render = () => {
        counter.textContent = `${index + 1} / ${model.length}`;
        question.textContent = model[index].q;
        answer.textContent = `${model[index].a} ${english ? 'Example' : 'Ejemplo'}: ${model[index].ex}`;
        answer.hidden = !revealed;
        flip.textContent = revealed
          ? english
            ? 'Hide answer'
            : 'Ocultar respuesta'
          : english
            ? 'Reveal answer'
            : 'Revelar respuesta';
        flip.setAttribute('aria-expanded', String(revealed));
        previous.disabled = index === 0;
        next.disabled = index === model.length - 1;
      };
      previous.addEventListener('click', () => {
        index -= 1;
        revealed = false;
        render();
      });
      next.addEventListener('click', () => {
        index += 1;
        revealed = false;
        render();
      });
      flip.addEventListener('click', () => {
        revealed = !revealed;
        render();
      });
      render();
    } else if (type === 'simulator' && model && panel) {
      const select = widget.querySelector('select');
      if (!select) return;
      const render = () => {
        const index = Number(select.value);
        const locale = model.choices[index];
        panel.textContent = `${locale} → ${model.outcomes[index]}`;
        if (model.intl) {
          panel.textContent += ` | 1234.5 MXN: ${new Intl.NumberFormat(locale, { style: 'currency', currency: 'MXN' }).format(1234.5)} | ${english ? 'UTC date' : 'Fecha UTC'}: ${new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date('2026-11-29T12:00:00Z'))} | ${english ? 'Category for 2' : 'Categoría de 2'}: ${new Intl.PluralRules(locale).select(2)}`;
        }
      };
      select.addEventListener('change', render);
      render();
    } else if (type === 'decision-matrix' && panel) {
      const rows = [...widget.querySelectorAll('tbody tr')];
      const labels = [...widget.querySelectorAll('thead th')]
        .slice(1, 3)
        .map((th) => th.textContent.trim());
      const ranges = [...widget.querySelectorAll('.decision-matrix-controls input[type="range"]')];
      const render = () => {
        let total = 0;
        const totals = [0, 0];
        rows.forEach((row, index) => {
          const weight = Number(ranges[index]?.value || 0);
          total += weight;
          totals[0] += weight * Number(row.cells[1].textContent);
          totals[1] += weight * Number(row.cells[2].textContent);
        });
        panel.replaceChildren();
        if (!total) {
          panel.textContent = english
            ? 'No weights: there is no ranking.'
            : 'Sin pesos: no existe ranking.';
          return;
        }
        const scores = totals.map((value) => value / total);
        scores.forEach((score, index) => {
          const line = document.createElement('p');
          line.textContent = `${labels[index]}: ${score.toFixed(2)} / 5`;
          const bar = document.createElement('progress');
          bar.max = 5;
          bar.value = score;
          bar.setAttribute('aria-label', labels[index]);
          panel.append(line, bar);
        });
        const ranking = document.createElement('p');
        ranking.textContent =
          totals[0] === totals[1]
            ? english
              ? 'Tie'
              : 'Empate'
            : totals[0] > totals[1]
              ? english
                ? `First: ${labels[0]}; prioritizes consistency.`
                : `Primera: ${labels[0]}; prioriza consistencia.`
              : english
                ? `First: ${labels[1]}; prioritizes autonomy.`
                : `Primera: ${labels[1]}; prioriza autonomía.`;
        panel.append(ranking);
      };
      ranges.forEach((range) => range.addEventListener('input', render));
      render();
    }
  });

  const makeCodeToken = (value, type) => {
    const token = document.createElement('span');
    token.className = `code-token-${type}`;
    token.textContent = value;
    return token;
  };
  const tokenizeCode = (source, pattern, classify) => {
    const fragment = document.createDocumentFragment();
    let position = 0;
    let match;
    pattern.lastIndex = 0;
    while ((match = pattern.exec(source))) {
      fragment.append(document.createTextNode(source.slice(position, match.index)));
      fragment.append(makeCodeToken(match[0], classify(match[0], match.index, source)));
      position = pattern.lastIndex;
    }
    fragment.append(document.createTextNode(source.slice(position)));
    return fragment;
  };
  const typescriptKeywords = new Set(
    'abstract as async await break case catch class const constructor continue debugger default delete do else export extends finally for from function get if implements import in instanceof interface is keyof let module namespace new of package private protected public readonly require return satisfies set static super switch this throw try type typeof var void while with yield'.split(
      ' ',
    ),
  );
  const typescriptTypes = new Set(
    'Array BigInt Boolean Date Error Map Never Number Object Promise Readonly Record Set String Symbol Unknown WeakMap WeakSet any boolean never null number object string symbol undefined unknown void'.split(
      ' ',
    ),
  );
  const typescriptPattern =
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b|\.\.\.|===|!==|=>|==|!=|<=|>=|&&|\|\||\?\?|[{}()[\].,:;<>?=|&+*/!-]/g;
  const highlightTypescript = (source) =>
    tokenizeCode(source, typescriptPattern, (value, index, text) => {
      if (value.startsWith('//') || value.startsWith('/*')) return 'comment';
      if (/^["'`]/.test(value)) return 'string';
      if (/^\d/.test(value)) return 'number';
      if (typescriptKeywords.has(value)) return 'keyword';
      if (typescriptTypes.has(value)) return 'type';
      if (/^[A-Z]/.test(value)) return 'type';
      const after = text.slice(index + value.length).match(/^\s*/)?.[0].length ?? 0;
      if (text.slice(index + value.length + after).startsWith('(')) return 'function';
      if (/^[A-Za-z_$]/.test(value) && /^\??\s*:/.test(text.slice(index + value.length)))
        return 'property';
      if (/^(?:\.\.\.|===|!==|=>|==|!=|<=|>=|&&|\|\||\?\?|[=|&+*/!-])$/.test(value))
        return 'operator';
      if (/^[{}()[\].,:;<>?]$/.test(value)) return 'punctuation';
      return 'identifier';
    });
  const mermaidPattern =
    /%%[^\n]*|\b(?:flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|journey|gantt|pie|mindmap|gitGraph|timeline)\b|\b(?:participant|actor|activate|deactivate|autonumber|loop|alt|else|opt|par|and|critical|break|rect|Note|note|end|title|direction|classDef|style|subgraph)\b|-->>|<<--|->>|<<-|--x|x--|--o|o--|-\.->|<\.-|<-->|<==>|-->|<--|==>|<==|---|--|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[\da-fA-F]{3,8}\b|\b\d+(?:\.\d+)?\b|\b[\w.-]+\b|[:()[\]{};,]/g;
  const mermaidKeywords = new Set(
    'flowchart graph sequenceDiagram stateDiagram stateDiagram-v2 classDiagram erDiagram journey gantt pie mindmap gitGraph timeline participant actor activate deactivate autonumber loop alt else opt par and critical break rect Note note end title direction classDef style subgraph'.split(
      ' ',
    ),
  );
  const highlightMermaid = (source) =>
    tokenizeCode(source, mermaidPattern, (value, index, text) => {
      if (value.startsWith('%%')) return 'comment';
      if (mermaidKeywords.has(value)) return 'keyword';
      if (
        /^(?:-->>|<<--|->>|<<-|--x|x--|--o|o--|-\.->|<\.-|<-->|<==>|-->|<--|==>|<==|---|--)$/.test(
          value,
        )
      )
        return 'operator';
      if (/^["'#]/.test(value)) return 'string';
      if (/^\d/.test(value)) return 'number';
      if (/^[:()[\]{};,]$/.test(value)) return 'punctuation';
      const lineStart = text.lastIndexOf('\n', index - 1) + 1;
      const lineEnd = text.indexOf('\n', index);
      const line = text.slice(lineStart, lineEnd < 0 ? text.length : lineEnd);
      const relativeIndex = index - lineStart;
      const arrow =
        /-->>|<<--|->>|<<-|--x|x--|--o|o--|-\.->|<\.-|<-->|<==>|-->|<--|==>|<==|---|--/.exec(line);
      const separator = line.indexOf(':');
      if (
        /^\s*(?:participant|actor)\s/.test(line) &&
        relativeIndex > line.search(/(?:participant|actor)\s/)
      )
        return 'entity';
      if (
        arrow &&
        (relativeIndex < arrow.index ||
          (relativeIndex > arrow.index + arrow[0].length &&
            (separator < 0 || relativeIndex < separator)))
      )
        return 'entity';
      if (
        separator >= 0 &&
        relativeIndex > separator &&
        /^\s*\(/.test(text.slice(index + value.length))
      )
        return 'function';
      return 'identifier';
    });
  const highlightHtmlTag = (source) => {
    const fragment = document.createDocumentFragment();
    if (source.startsWith('<!--')) {
      fragment.append(makeCodeToken(source, 'comment'));
      return fragment;
    }
    const opening = /^(<\/?)([A-Za-z][\w:-]*)/.exec(source);
    if (!opening) {
      fragment.append(document.createTextNode(source));
      return fragment;
    }
    fragment.append(makeCodeToken(opening[1], 'punctuation'));
    fragment.append(makeCodeToken(opening[2], 'tag'));
    let position = opening[0].length;
    while (position < source.length) {
      const remainder = source.slice(position);
      const whitespace = /^\s+/.exec(remainder);
      if (whitespace) {
        fragment.append(document.createTextNode(whitespace[0]));
        position += whitespace[0].length;
        continue;
      }
      const character = source[position];
      if (character === '=' || character === '/' || character === '>') {
        fragment.append(makeCodeToken(character, 'punctuation'));
        position += 1;
        continue;
      }
      if (character === '"' || character === "'") {
        let end = position + 1;
        while (end < source.length && source[end] !== character) end += 1;
        if (end < source.length) end += 1;
        fragment.append(makeCodeToken(source.slice(position, end), 'string'));
        position = end;
        continue;
      }
      const word = /^[^\s=/>]+/.exec(remainder);
      const length = word?.[0].length ?? 1;
      fragment.append(makeCodeToken(source.slice(position, position + length), 'attribute'));
      position += length;
    }
    return fragment;
  };
  session.querySelectorAll('pre > code').forEach((code) => {
    if (code.dataset.syntaxEnhanced === 'highlightjs') return;
    const source = code.textContent ?? '';
    const language = [...code.classList]
      .find((className) => className.startsWith('language-'))
      ?.slice('language-'.length)
      .toLowerCase();
    const typedDeclarationPattern =
      /^\s*(?:export\s+)?(?:type|interface)\s+[A-Z_$][\w$]*(?:<[^>\n]+>)?\s*(?:=|\{)/m;
    const hasTypedDeclaration = typedDeclarationPattern.test(source);
    const hasJavaScriptSyntax =
      /^\s*(?:import\s|export\s|(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=|function\s+[A-Za-z_$][\w$]*\s*\()/m.test(
        source,
      );
    const isTypescript =
      ['ts', 'tsx', 'typescript', 'js', 'jsx', 'javascript'].includes(language) ||
      (!language && (hasTypedDeclaration || hasJavaScriptSyntax));
    const isHtml = !isTypescript && /<\/?[A-Za-z][\w:-]*(?:\s|\/?>)/.test(source);
    const hasMermaidSyntax =
      /\b(?:flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|journey|gantt|pie|mindmap|gitGraph|timeline)\b|%%[^\n]*|-->|<-->|<==>|==>|-\.->|--o|--x|--/.test(
        source,
      );
    if (!isHtml && !isTypescript && language !== 'mermaid' && !hasMermaidSyntax) return;
    if (!isHtml && isTypescript) {
      code.replaceChildren(highlightTypescript(source));
      code.dataset.syntaxEnhanced = 'typescript';
      return;
    }
    if (!isHtml) {
      code.replaceChildren(highlightMermaid(source));
      code.dataset.syntaxEnhanced = 'mermaid';
      return;
    }
    const fragment = document.createDocumentFragment();
    const tags = /<!--[\s\S]*?-->|<\/?[A-Za-z][^<>]*>/g;
    let position = 0;
    let match;
    while ((match = tags.exec(source))) {
      fragment.append(document.createTextNode(source.slice(position, match.index)));
      fragment.append(highlightHtmlTag(match[0]));
      position = tags.lastIndex;
    }
    if (position === 0) return;
    fragment.append(document.createTextNode(source.slice(position)));
    code.replaceChildren(fragment);
    code.dataset.syntaxEnhanced = 'html';
  });

  const diagramPalette = {
    blue: { fill: '#203e61', edge: '#68aef3' },
    violet: { fill: '#403666', edge: '#b0a0f7' },
    amber: { fill: '#5b431f', edge: '#f0b54d' },
    green: { fill: '#1d503f', edge: '#55c99a' },
    cyan: { fill: '#174b5d', edge: '#55bfdc' },
    coral: { fill: '#633d37', edge: '#f28b73' },
  };
  const diagramToneLabels = document.documentElement.lang.startsWith('en')
    ? {
        blue: 'Client',
        violet: 'Architecture',
        amber: 'External service',
        green: 'Evidence',
        cyan: 'Platform service',
        coral: 'AI capability',
      }
    : {
        blue: 'Cliente',
        violet: 'Arquitectura',
        amber: 'Servicio externo',
        green: 'Evidencia',
        cyan: 'Servicio de plataforma',
        coral: 'Capacidad de IA',
      };
  const normalizeDiagramText = (value) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const diagramToneFor = (label, index) => {
    const value = normalizeDiagramText(label);
    if (/\b(ai|ia|inteligencia artificial|artificial intelligence|modelo|inferencia)\b/.test(value))
      return 'coral';
    if (
      /\b(evidencia|aprendizaje|learning|resultado|outcome|confirmacion|confirmation|evaluacion|evaluation|prueba|test)\b/.test(
        value,
      )
    )
      return 'green';
    if (
      /\b(proveedor|provider|externo|external|riesgo|risk|permiso|permission|rechazo|timeout|incierto)\b/.test(
        value,
      )
    )
      return 'amber';
    if (
      /\b(servicio|service|plataforma|platform|interfaz|interface|api|adaptador|adapter)\b/.test(
        value,
      )
    )
      return 'cyan';
    if (
      /\b(arquitectura|architecture|datos|data|frontera|boundary|decision|decisi[oó]n|alternativa|alternative|restriccion|constraint|documento|document)\b/.test(
        value,
      )
    )
      return 'violet';
    if (
      /\b(web|movil|mobile|persona|person|cliente|client|usuario|user|consumidor|consumer)\b/.test(
        value,
      )
    )
      return 'blue';
    return ['blue', 'cyan', 'violet', 'amber', 'green', 'coral'][index % 6];
  };
  const splitStraightPath = (source) => {
    const tokens = source.match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?|[a-z]/gi) ?? [];
    const segments = [];
    let position = 0;
    let command = '';
    let x = 0;
    let y = 0;
    const isNumber = (token) => token !== undefined && !Number.isNaN(Number(token));
    while (position < tokens.length) {
      if (/^[a-z]$/i.test(tokens[position])) command = tokens[position++];
      const relative = command === command.toLowerCase();
      const operation = command.toUpperCase();
      if (!['M', 'L', 'H', 'V'].includes(operation)) return null;
      if (operation === 'H') {
        while (isNumber(tokens[position])) {
          const nextX = Number(tokens[position++]) + (relative ? x : 0);
          segments.push(`M${x} ${y}L${nextX} ${y}`);
          x = nextX;
        }
      } else if (operation === 'V') {
        while (isNumber(tokens[position])) {
          const nextY = Number(tokens[position++]) + (relative ? y : 0);
          segments.push(`M${x} ${y}L${x} ${nextY}`);
          y = nextY;
        }
      } else {
        let firstMove = operation === 'M';
        while (isNumber(tokens[position]) && isNumber(tokens[position + 1])) {
          const nextX = Number(tokens[position++]) + (relative ? x : 0);
          const nextY = Number(tokens[position++]) + (relative ? y : 0);
          if (!firstMove) segments.push(`M${x} ${y}L${nextX} ${nextY}`);
          x = nextX;
          y = nextY;
          firstMove = false;
        }
        if (operation === 'M') command = relative ? 'l' : 'L';
      }
      if (position < tokens.length && !/^[a-z]$/i.test(tokens[position])) return null;
    }
    return segments;
  };
  const svgNamespace = 'http://www.w3.org/2000/svg';
  session.querySelectorAll('figure[data-diagram] > svg').forEach((svg, index) => {
    const figure = svg.parentElement;
    if (!figure) return;
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    const markerId = `session-diagram-arrow-${index + 1}`;
    let defs = svg.querySelector(':scope > defs');
    if (!defs) {
      defs = document.createElementNS(svgNamespace, 'defs');
      svg.prepend(defs);
    }
    const marker = document.createElementNS(svgNamespace, 'marker');
    marker.id = markerId;
    marker.setAttribute('viewBox', '0 0 12 12');
    marker.setAttribute('markerWidth', '14');
    marker.setAttribute('markerHeight', '14');
    marker.setAttribute('refX', '11');
    marker.setAttribute('refY', '6');
    marker.setAttribute('orient', 'auto');
    marker.setAttribute('markerUnits', 'userSpaceOnUse');
    const arrow = document.createElementNS(svgNamespace, 'path');
    arrow.setAttribute('d', 'M1 1 11 6 1 11 3.5 6z');
    arrow.setAttribute('fill', '#748194');
    marker.append(arrow);
    defs.append(marker);

    const authoredLegend = svg.querySelector(
      '.diagram-svg-legend, .mindmap-legend, .diagram-legend',
    );
    const authoredLegendItems = authoredLegend
      ? [...authoredLegend.querySelectorAll('.diagram-legend-item')].map((item) => ({
          tone: item.dataset.tone,
          label: item.querySelector('text')?.textContent?.trim() ?? '',
        }))
      : [];
    authoredLegend?.remove();

    const textNodes = [...svg.querySelectorAll('text')].filter((text) => !text.closest('defs'));
    const nodeShapes = [...svg.querySelectorAll('rect, circle, ellipse, polygon')].filter(
      (shape) => !shape.closest('defs, .diagram-svg-legend, .mindmap-legend, .diagram-legend'),
    );
    const pairedLabels = new Map();
    nodeShapes.forEach((shape, shapeIndex) => {
      let bounds;
      try {
        bounds = shape.getBBox();
      } catch {
        return;
      }
      const labels = textNodes.filter((text) => {
        let textBounds;
        try {
          textBounds = text.getBBox();
        } catch {
          return false;
        }
        const x = textBounds.x + textBounds.width / 2;
        const y = textBounds.y + textBounds.height / 2;
        return (
          x >= bounds.x - 2 &&
          x <= bounds.x + bounds.width + 2 &&
          y >= bounds.y - 2 &&
          y <= bounds.y + bounds.height + 2
        );
      });
      const label = labels
        .map((text) => text.textContent.trim())
        .filter(Boolean)
        .join(' ');
      const explicitTone = shape.closest('[data-tone]')?.dataset.tone;
      const tone =
        typeof explicitTone === 'string' && explicitTone in diagramPalette
          ? explicitTone
          : diagramToneFor(label, shapeIndex);
      shape.dataset.tone = tone;
      shape.classList.add('diagram-shape-node');
      if (shape.tagName.toLowerCase() === 'rect' && !shape.hasAttribute('rx'))
        shape.setAttribute('rx', '9');
      labels.forEach((text) => {
        text.dataset.nodeLabel = 'true';
        text.dataset.tone = tone;
        pairedLabels.set(text, tone);
      });
    });
    textNodes.forEach((text) => {
      if (pairedLabels.has(text)) return;
      text.dataset.messageLabel = 'true';
      text.style.setProperty('font-size', '10px', 'important');
      text.style.setProperty('font-weight', '400', 'important');
    });

    const sequenceDiagram = figure.dataset.diagram === 'order-payment-sequence';
    if (sequenceDiagram) {
      const combined = [...svg.querySelectorAll('path')].find((path) => {
        const d = path.getAttribute('d') ?? '';
        return /V\s*-?[\d.]+/i.test(d) && /H\s*-?[\d.]+/i.test(d);
      });
      if (combined) {
        const d = combined.getAttribute('d') ?? '';
        const commands = [...d.matchAll(/M\s*(-?[\d.]+)[,\s]+(-?[\d.]+)\s*([HV])\s*(-?[\d.]+)/g)];
        if (commands.length > 1) {
          const fragment = document.createDocumentFragment();
          for (const command of commands) {
            const [, x, y, axis, end] = command;
            const relation = document.createElementNS(svgNamespace, 'path');
            if (axis.toUpperCase() === 'V') {
              relation.setAttribute('d', `M${x} ${y}V${end}`);
              relation.classList.add('diagram-lifeline');
            } else {
              relation.setAttribute('d', `M${x} ${y}H${end}`);
              relation.classList.add('diagram-arrow');
              relation.setAttribute('marker-end', `url(#${markerId})`);
            }
            fragment.append(relation);
          }
          combined.replaceWith(fragment);
        }
      }
    }

    [...svg.querySelectorAll('path')].forEach((path) => {
      if (path.closest('defs, marker') || path.classList.contains('diagram-lifeline')) return;
      const d = path.getAttribute('d') ?? '';
      if (!d || /[Zz]/.test(d)) return;
      const parsedSegments = splitStraightPath(d);
      const subpaths = parsedSegments?.length
        ? parsedSegments
        : d
            .split(/(?=[Mm]\s*[-\d.])/g)
            .map((part) => part.trim())
            .filter(Boolean);
      const relations =
        subpaths.length > 1
          ? subpaths.map((part) => {
              const relation = path.cloneNode(false);
              relation.setAttribute('d', part);
              return relation;
            })
          : [path];
      if (relations.length > 1) path.replaceWith(...relations);
      relations.forEach((relation) => {
        relation.classList.add('diagram-arrow');
        relation.setAttribute('marker-end', `url(#${markerId})`);
      });
    });
    svg.querySelectorAll('line').forEach((line) => {
      if (line.classList.contains('node-line-')) return;
      line.classList.add('diagram-arrow');
      line.setAttribute('marker-end', `url(#${markerId})`);
    });

    const toneNames = [
      ...new Set([...nodeShapes.map((shape) => shape.dataset.tone)].filter(Boolean)),
    ];
    const categories = toneNames.map((tone) => ({
      tone,
      label:
        authoredLegendItems.find((item) => item.tone === tone)?.label || diagramToneLabels[tone],
    }));
    if (
      !figure.querySelector('.diagram-legend, .session-map-legend') &&
      (categories.length || svg.querySelector('.diagram-arrow'))
    ) {
      const legend = document.createElement('ul');
      legend.className = 'diagram-legend';
      legend.setAttribute(
        'aria-label',
        localized === 'en' ? 'Diagram key' : 'Leyenda del diagrama',
      );
      for (const category of categories) {
        const item = document.createElement('li');
        item.dataset.tone = category.tone;
        const label = document.createElement('span');
        label.textContent = category.label;
        item.append(label);
        legend.append(item);
      }
      if (svg.querySelector('.diagram-arrow')) {
        const item = document.createElement('li');
        item.className = 'diagram-legend-relation';
        item.dataset.directed = 'true';
        const sample = document.createElement('span');
        sample.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = localized === 'en' ? 'Directed sequence' : 'Relación dirigida';
        item.append(sample, label);
        legend.append(item);
      }
      const caption = figure.querySelector('figcaption');
      if (caption) caption.before(legend);
      else figure.append(legend);
    }
    if (figure.scrollWidth > figure.clientWidth) {
      const caption = figure.querySelector('figcaption')?.textContent?.trim();
      figure.tabIndex = 0;
      figure.setAttribute('role', 'region');
      figure.setAttribute(
        'aria-label',
        `${localized === 'en' ? 'Scrollable diagram' : 'Diagrama desplazable'}${caption ? `: ${caption}` : ''}`,
      );
    }
  });
  session.querySelectorAll('figure.diagram-card').forEach((figure) => {
    if (figure.scrollWidth <= figure.clientWidth) return;
    const caption = figure.querySelector('figcaption')?.textContent?.trim();
    figure.tabIndex = 0;
    figure.setAttribute('role', 'region');
    figure.setAttribute(
      'aria-label',
      `${document.documentElement.lang === 'es' ? 'Diagrama desplazable' : 'Scrollable diagram'}${caption ? `: ${caption}` : ''}`,
    );
  });

  const setPressedDefaults = (root) => {
    root
      .querySelectorAll(
        '.node-grid button, .mind-map-controls button, [data-widget="mind-map"] button[data-concept], [data-widget="architecture-explorer"] button',
      )
      .forEach((button) => {
        if (!button.hasAttribute('type')) button.setAttribute('type', 'button');
        if (!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
      });
  };
  setPressedDefaults(session);

  const mapToneFor = (label) => {
    const text = label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (
      /\b(ia|ai|inteligencia artificial|artificial intelligence|modelo|inferencia|alucinacion|hallucination)\b/.test(
        text,
      )
    )
      return 'coral';
    if (
      /\b(evidencia|aprendizaje|learning|evaluador|evaluator|prueba|testing|trazabilidad|traceability|estudio)\b/.test(
        text,
      )
    )
      return 'green';
    if (
      /\b(calidad|quality|restriccion|constraint|rendimiento|performance|riesgo|risk|compatibilidad|compatibility|respuesta|response|umbral|threshold|seguridad|security|identidad|identity|permisos|permission)\b/.test(
        text,
      )
    )
      return 'amber';
    if (
      /\b(plataforma|platform|consumidor|consumer|api|ownership|producto|product|servicio|service|capacidad transversal|cross-cutting)\b/.test(
        text,
      )
    )
      return 'cyan';
    if (
      /\b(arquitectura|architecture|frontera|boundary|acoplamiento|coupling|cohesion|cohesion|diseno|design|contrato|contract|decision|trade-off|alternativa|alternative|invariante|invariant)\b/.test(
        text,
      )
    )
      return 'violet';
    return 'blue';
  };
  const mapToneLabels = {
    es: {
      blue: 'Fundamentos y contexto',
      violet: 'Arquitectura y contratos',
      amber: 'Calidad y restricciones',
      green: 'Evidencia y aprendizaje',
      cyan: 'Plataforma y consumidores',
      coral: 'Ingeniería de IA',
    },
    en: {
      blue: 'Foundations and context',
      violet: 'Architecture and contracts',
      amber: 'Quality and constraints',
      green: 'Evidence and learning',
      cyan: 'Platform and consumers',
      coral: 'AI engineering',
    },
  };
  const addMindMapLegend = (root, tones, relationshipLabel = '') => {
    if (!tones.length) return;
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    const legend = document.createElement('ul');
    legend.className = 'session-map-legend';
    legend.setAttribute(
      'aria-label',
      localized === 'es' ? 'Leyenda del mapa mental' : 'Mind map legend',
    );
    for (const tone of tones) {
      const item = document.createElement('li');
      item.dataset.tone = tone;
      const swatch = document.createElement('span');
      swatch.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = mapToneLabels[localized][tone];
      item.append(swatch, label);
      legend.append(item);
    }
    if (relationshipLabel) {
      const item = document.createElement('li');
      item.className = 'session-map-relation-key';
      const sample = document.createElement('span');
      sample.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = relationshipLabel;
      item.append(sample, label);
      legend.append(item);
    }
    root.append(legend);
  };
  let categoryPickerSequence = 0;
  const groupCategorizedControls = (container, buttons, localized, kind = 'architecture') => {
    const useArchitectureSelects = kind === 'architecture' && buttons.length > 3;
    const useMindMapSelects = kind === 'mind-map' && buttons.length > 3;
    if (buttons.length <= 3) return;
    const groups = new Map();
    buttons.forEach((button) => {
      const tone = button.dataset.tone;
      if (!groups.has(tone)) groups.set(tone, []);
      groups.get(tone).push(button);
    });
    if (groups.size < 2 && !useArchitectureSelects && !useMindMapSelects) return;

    const prefix = container.id || `node-category-picker-${++categoryPickerSequence}`;
    if (!useArchitectureSelects && !useMindMapSelects) {
      container.id = prefix;
      container.classList.add('categorized-node-picker');
    }
    if (useMindMapSelects) container.classList.add('categorized-node-picker');
    const tablist = document.createElement('div');
    tablist.className = 'node-category-tabs';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute(
      'aria-label',
      kind === 'mind-map'
        ? localized === 'es'
          ? 'Categorías de conceptos'
          : 'Concept categories'
        : localized === 'es'
          ? 'Categorías de componentes'
          : 'Component categories',
    );
    const tabs = [];
    const panels = [];
    const entries = [...groups.entries()];
    const selectedTone = buttons.find((button) => button.getAttribute('aria-pressed') === 'true')
      ?.dataset.tone;
    const activeIndex = Math.max(
      0,
      entries.findIndex(([tone]) => tone === selectedTone),
    );

    if (useArchitectureSelects) {
      const picker = document.createElement('div');
      const nodeSource = document.createElement('div');
      const categorySelect = entries.length > 1 ? document.createElement('select') : null;
      const conceptSelect = document.createElement('select');
      picker.className = 'architecture-explorer-selector';
      picker.setAttribute('role', 'group');
      picker.setAttribute(
        'aria-label',
        localized === 'es'
          ? 'Explorar componentes de arquitectura'
          : 'Explore architecture components',
      );
      nodeSource.className = 'architecture-explorer-node-source';
      nodeSource.hidden = true;
      buttons.forEach((button) => {
        button.removeAttribute('role');
        button.removeAttribute('aria-controls');
        button.removeAttribute('aria-selected');
        button.removeAttribute('tabindex');
      });

      const addSelectLabel = (select, labelText, ariaLabel) => {
        const label = document.createElement('label');
        const text = document.createElement('span');
        text.textContent = labelText;
        select.setAttribute('aria-label', ariaLabel);
        label.append(text, select);
        picker.append(label);
      };

      if (categorySelect) {
        categorySelect.className = 'architecture-category-select';
        entries.forEach(([tone, members], index) => {
          const option = document.createElement('option');
          option.value = tone;
          option.textContent = `${mapToneLabels[localized][tone]} (${members.length})`;
          option.selected = index === activeIndex;
          categorySelect.append(option);
        });
        addSelectLabel(
          categorySelect,
          localized === 'es' ? 'Categoría' : 'Category',
          localized === 'es' ? 'Categoría de arquitectura' : 'Architecture category',
        );
      }

      conceptSelect.className = 'architecture-concept-select';
      addSelectLabel(
        conceptSelect,
        localized === 'es' ? 'Componente' : 'Component',
        localized === 'es' ? 'Componente de arquitectura' : 'Architecture component',
      );
      const updateConceptOptions = (categoryIndex, preserveSelection = true) => {
        const [tone, members] = entries[categoryIndex];
        const selectedButton = buttons.find(
          (button) => button.getAttribute('aria-pressed') === 'true',
        );
        const keepSelection = preserveSelection && members.includes(selectedButton);
        conceptSelect.replaceChildren();
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent =
          localized === 'es' ? 'Selecciona un componente' : 'Choose a component';
        placeholder.disabled = true;
        placeholder.selected = !keepSelection;
        conceptSelect.append(placeholder);
        members.forEach((button) => {
          const option = document.createElement('option');
          option.value = String(buttons.indexOf(button));
          option.textContent = button.dataset.concept || button.textContent.trim();
          option.selected = keepSelection && button === selectedButton;
          conceptSelect.append(option);
        });
        if (keepSelection) conceptSelect.value = String(buttons.indexOf(selectedButton));
        conceptSelect.dataset.tone = tone;
      };
      if (categorySelect) {
        categorySelect.addEventListener('change', () => {
          const index = entries.findIndex(([tone]) => tone === categorySelect.value);
          if (index >= 0) updateConceptOptions(index);
        });
      }
      conceptSelect.addEventListener('change', () => {
        const button = buttons[Number(conceptSelect.value)];
        if (button) button.click();
      });
      buttons.forEach((button) => {
        nodeSource.append(button);
        button.addEventListener('click', () => {
          const index = entries.findIndex(([, members]) => members.includes(button));
          if (index < 0) return;
          if (categorySelect) categorySelect.value = entries[index][0];
          updateConceptOptions(index);
        });
      });
      updateConceptOptions(activeIndex);
      container.id = prefix;
      container.classList.add('architecture-select-picker');
      container.setAttribute(
        'aria-label',
        localized === 'es' ? 'Controles de arquitectura' : 'Architecture controls',
      );
      container.replaceChildren(picker, nodeSource);
      return;
    }

    entries.forEach(([tone, members], index) => {
      const label = mapToneLabels[localized][tone];
      const tab = document.createElement('button');
      const panel = document.createElement('div');
      const tabId = `${prefix}-tab-${tone}`;
      const panelId = `${prefix}-panel-${tone}`;
      tab.type = 'button';
      tab.className = 'node-category-tab';
      tab.dataset.tone = tone;
      tab.id = tabId;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panelId);
      tab.setAttribute('aria-label', `${label} (${members.length})`);
      tab.setAttribute('aria-selected', String(index === activeIndex));
      tab.tabIndex = index === activeIndex ? 0 : -1;
      const tabLabel = document.createElement('span');
      tabLabel.textContent = label;
      const count = document.createElement('span');
      count.className = 'node-category-count';
      count.setAttribute('aria-hidden', 'true');
      count.textContent = String(members.length);
      tab.append(tabLabel, count);

      panel.className = 'node-category-panel';
      panel.id = panelId;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabId);
      panel.tabIndex = 0;
      panel.hidden = index !== activeIndex;
      members.forEach((button) => panel.append(button));
      tablist.append(tab);
      tabs.push(tab);
      panels.push(panel);
    });

    const activate = (index, moveFocus = false) => {
      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[tabIndex].hidden = !selected;
      });
      if (useMindMapSelects) {
        tablist.hidden = true;
        panels.forEach((panel) => {
          panel.hidden = true;
        });
      }
      if (mobilePicker) {
        if (categorySelect) categorySelect.value = entries[index][0];
        updateConceptOptions(index, false);
      }
      if (moveFocus) tabs[index].focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
    });
    tablist.addEventListener('keydown', (event) => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(next, true);
    });
    let mobilePicker;
    let categorySelect;
    let conceptSelect;
    const updateConceptOptions = (categoryIndex, preserveSelection = true) => {
      if (!conceptSelect) return;
      const [tone, members] = entries[categoryIndex];
      const selectedButton = buttons.find(
        (button) => button.getAttribute('aria-pressed') === 'true',
      );
      const keepSelection = preserveSelection && members.includes(selectedButton);
      conceptSelect.replaceChildren();
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = localized === 'es' ? 'Selecciona un concepto' : 'Choose a concept';
      placeholder.disabled = true;
      placeholder.selected = !keepSelection;
      conceptSelect.append(placeholder);
      members.forEach((button) => {
        const option = document.createElement('option');
        option.value = String(buttons.indexOf(button));
        option.textContent = button.dataset.concept || button.textContent.trim();
        option.selected = keepSelection && button === selectedButton;
        conceptSelect.append(option);
      });
      if (keepSelection) conceptSelect.value = String(buttons.indexOf(selectedButton));
      conceptSelect.dataset.tone = tone;
    };
    if (kind === 'mind-map') {
      container.classList.add('has-mobile-mind-map-picker');
      mobilePicker = document.createElement('div');
      mobilePicker.className = 'mind-map-mobile-picker';
      mobilePicker.setAttribute('role', 'group');
      mobilePicker.setAttribute(
        'aria-label',
        localized === 'es' ? 'Explorar conceptos del mapa' : 'Explore map concepts',
      );
      if (entries.length > 1) {
        const categoryLabel = document.createElement('label');
        const categoryLabelText = document.createElement('span');
        categoryLabelText.textContent = localized === 'es' ? 'Categoría' : 'Category';
        categorySelect = document.createElement('select');
        categorySelect.className = 'mind-map-category-select';
        categorySelect.setAttribute(
          'aria-label',
          localized === 'es' ? 'Categoría de conceptos' : 'Concept category',
        );
        entries.forEach(([tone, members], index) => {
          const option = document.createElement('option');
          option.value = tone;
          option.textContent = `${mapToneLabels[localized][tone]} (${members.length})`;
          option.selected = index === activeIndex;
          categorySelect.append(option);
        });
        categoryLabel.append(categoryLabelText, categorySelect);
        mobilePicker.append(categoryLabel);
      }

      const conceptLabel = document.createElement('label');
      const conceptLabelText = document.createElement('span');
      conceptLabelText.textContent = localized === 'es' ? 'Concepto' : 'Concept';
      conceptSelect = document.createElement('select');
      conceptSelect.className = 'mind-map-concept-select';
      conceptSelect.setAttribute(
        'aria-label',
        localized === 'es' ? 'Concepto del mapa' : 'Map concept',
      );
      conceptLabel.append(conceptLabelText, conceptSelect);
      mobilePicker.append(conceptLabel);
      categorySelect?.addEventListener('change', () => {
        const index = entries.findIndex(([tone]) => tone === categorySelect.value);
        if (index < 0) return;
        activate(index);
        updateConceptOptions(index);
      });
      conceptSelect.addEventListener('change', () => {
        const button = buttons[Number(conceptSelect.value)];
        if (button) button.click();
      });
      buttons.forEach((button) => {
        button.addEventListener('click', () => {
          const index = entries.findIndex(([, members]) => members.includes(button));
          if (index < 0) return;
          activate(index);
          updateConceptOptions(index);
        });
      });
      updateConceptOptions(activeIndex);
    }
    if (useMindMapSelects) {
      tablist.hidden = true;
      panels.forEach((panel) => {
        panel.hidden = true;
      });
    }
    container.replaceChildren(
      ...(mobilePicker ? [mobilePicker, tablist, ...panels] : [tablist, ...panels]),
    );
  };
  let mindMapScopes = {};
  try {
    mindMapScopes = JSON.parse(session.querySelector('#studio-data')?.textContent || '{}');
  } catch {
    mindMapScopes = {};
  }
  const localizedMindMap = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
  const makeSvgElement = (tag, attributes = {}, text = '') => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
    if (text) element.textContent = text;
    return element;
  };
  const itemsWidgets = [...session.querySelectorAll('[data-items-widget]')];
  if (itemsWidgets.length) {
    const english = document.documentElement.lang.startsWith('en');
    const element = (tag, className = '', value = '') => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      node.textContent = value;
      return node;
    };
    const button = (label, action) => {
      const node = element('button', '', label);
      node.type = 'button';
      node.addEventListener('click', action);
      return node;
    };
    const makeItemsMap = (widget, items, architecture, widgetIndex) => {
      const root = widget.querySelector('.widget-ui');
      if (!root || !items.length) return;
      let selected = 0;
      const controls = element('div', 'mind-map-controls');
      const visual = element('div', 'session-map-visual');
      const panel = element('div', 'widget-panel');
      panel.setAttribute('aria-live', 'polite');
      visual.setAttribute('role', 'region');
      visual.setAttribute(
        'aria-label',
        english ? 'Interactive concept map' : 'Mapa de conceptos interactivo',
      );
      visual.tabIndex = 0;
      const mobile = globalThis.matchMedia('(max-width: 42rem)');
      const select = items.length > 3 ? document.createElement('select') : null;
      const sourceButtons = items.map((item, index) => {
        const control = button(item.term, () => choose(index));
        control.dataset.node = String(index);
        control.dataset.tone = mapToneFor(item.term);
        control.setAttribute('aria-pressed', String(index === 0));
        return control;
      });
      if (select) {
        const label = element('label', '', english ? 'Concept' : 'Concepto');
        items.forEach((item, index) => {
          const option = element('option', '', item.term);
          option.value = String(index);
          select.append(option);
        });
        select.addEventListener('change', () => choose(Number(select.value)));
        label.append(select);
        controls.append(label);
      } else sourceButtons.forEach((control) => controls.append(control));
      const source = element('div', 'architecture-explorer-node-source');
      source.hidden = true;
      if (select) sourceButtons.forEach((control) => source.append(control));
      const relation = architecture
        ? english
          ? 'Example dependencies: the selected element relates to its neighbors in the exploration graph; operational boundaries must be validated in each implementation.'
          : 'Dependencias del ejemplo: el elemento seleccionado se relaciona con sus vecinos del grafo de exploración; los límites operativos deben validarse en cada implementación.'
        : english
          ? 'Study relationships: the selected concept and the preceding/following concepts in the sequence; these edges are pedagogical relationships.'
          : 'Relaciones de estudio: concepto seleccionado y conceptos anteriores/siguientes de la secuencia; estas aristas son relaciones pedagógicas.';
      const draw = () => {
        const narrow = mobile.matches;
        const points = narrow
          ? [
              { x: 28, y: 16 },
              { x: 28, y: 156 },
              { x: 28, y: 296 },
            ]
          : [
              { x: 260, y: 20 },
              { x: 50, y: 174 },
              { x: 430, y: 174 },
            ];
        const width = narrow ? 264 : 240;
        const svg = makeSvgElement('svg', {
          viewBox: narrow ? '0 0 320 390' : '0 0 720 270',
          class: 'session-map-graph session-map-generated-graph',
          role: 'group',
          'aria-label': english
            ? 'Selected concept and its adjacent concepts'
            : 'Concepto seleccionado y conceptos adyacentes',
        });
        svg.append(
          makeSvgElement(
            'title',
            {},
            english ? 'Concept relationships' : 'Relaciones entre conceptos',
          ),
          makeSvgElement('desc', {}, relation),
        );
        const markerId = `items-map-arrow-${widgetIndex}`;
        const defs = makeSvgElement('defs');
        const marker = makeSvgElement('marker', {
          id: markerId,
          viewBox: '0 0 10 10',
          refX: 8,
          refY: 5,
          markerWidth: 6,
          markerHeight: 6,
          orient: 'auto-start-reverse',
        });
        marker.append(
          makeSvgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'session-map-arrow' }),
        );
        defs.append(marker);
        svg.append(defs);
        const neighbors = [
          selected,
          (selected + 1) % items.length,
          (selected + items.length - 1) % items.length,
        ];
        for (let index = 1; index < neighbors.length; index++) {
          const target = points[index];
          const path = narrow
            ? index === 1
              ? `M 160 88 V ${target.y - 8}`
              : `M 26 50 H 12 V ${target.y + 34} H 20`
            : `M 380 95 C 380 135, ${target.x + width / 2} 132, ${target.x + width / 2} ${target.y - 8}`;
          svg.append(
            makeSvgElement('path', {
              d: path,
              class: 'session-map-edge session-map-edge--directed is-active',
              'marker-end': `url(#${markerId})`,
            }),
          );
        }
        neighbors.forEach((itemIndex, index) => {
          const item = items[itemIndex];
          const object = makeSvgElement('foreignObject', {
            x: points[index].x,
            y: points[index].y,
            width,
            height: 72,
            class: 'session-map-node-object',
          });
          const node = button(item.term, () => choose(itemIndex));
          node.className = 'session-map-node-button';
          node.dataset.tone = mapToneFor(item.term);
          node.setAttribute('aria-pressed', String(index === 0));
          node.setAttribute('aria-controls', panel.id);
          object.append(node);
          svg.append(object);
        });
        visual.querySelector('svg')?.remove();
        visual.prepend(svg);
      };
      const choose = (index) => {
        selected = index;
        if (select) select.value = String(index);
        sourceButtons.forEach((control, controlIndex) =>
          control.setAttribute('aria-pressed', String(controlIndex === index)),
        );
        const item = items[index];
        panel.replaceChildren(
          element('strong', '', item.term),
          element('p', '', item.def),
          element('p', '', item.example),
          element('p', '', relation),
        );
        draw();
      };
      panel.id = `items-map-${widgetIndex}-detail`;
      root.replaceWith(visual, controls, source, panel);
      addMindMapLegend(
        visual,
        [...new Set(items.map((item) => mapToneFor(item.term)))],
        english
          ? 'Dotted arrows: selected concept to its sequence neighbors'
          : 'Flechas punteadas: del concepto seleccionado a sus vecinos de secuencia',
      );
      mobile.addEventListener('change', draw);
      choose(0);
    };
    const makeItemsFlashcards = (widget, items, widgetIndex) => {
      const root = widget.querySelector('.widget-ui');
      if (!root || !items.length) return;
      let index = 0;
      let revealed = false;
      const deck = element('div', 'session-flashcards');
      const controls = element('div', 'session-flashcard-controls');
      const count = element('span', 'session-flashcard-count');
      const card = button('', () => {
        revealed = !revealed;
        render();
      });
      card.className = 'session-flashcard-face';
      card.id = `items-flashcard-${widgetIndex}`;
      const front = element('p');
      const back = element('p');
      back.id = `items-flashcard-${widgetIndex}-answer`;
      card.setAttribute('aria-controls', back.id);
      const previous = button('', () => {
        index = (index - 1 + items.length) % items.length;
        revealed = false;
        render();
      });
      previous.dataset.direction = 'previous';
      previous.setAttribute('aria-label', english ? 'Previous card' : 'Tarjeta anterior');
      const next = button('', () => {
        index = (index + 1) % items.length;
        revealed = false;
        render();
      });
      next.dataset.direction = 'next';
      next.setAttribute('aria-label', english ? 'Next card' : 'Tarjeta siguiente');
      controls.append(previous, count, next);
      const syncFlip = installFlashcardFlip(card, front, back);
      deck.append(controls, card);
      root.replaceWith(deck);
      const render = () => {
        const item = items[index];
        count.textContent = `${index + 1} / ${items.length}`;
        front.textContent = english
          ? `What does ${item.term} mean, and how would you identify it in software?`
          : `¿Qué significa ${item.term} y cómo lo identificarías en software?`;
        back.textContent = `${item.def} ${english ? 'Example' : 'Ejemplo'}: ${item.example}`;
        syncFlip(revealed);
        card.setAttribute('aria-expanded', String(revealed));
        card.setAttribute(
          'aria-label',
          revealed
            ? english
              ? 'Show question'
              : 'Mostrar pregunta'
            : english
              ? 'Reveal answer'
              : 'Revelar respuesta',
        );
      };
      render();
    };
    const makeItemsSimulator = (widget, widgetIndex) => {
      const root = widget.querySelector('.widget-ui');
      if (!root) return;
      const group = element('fieldset');
      const legend = element(
        'legend',
        '',
        english ? 'Hypothetical concurrent requests' : 'Solicitudes concurrentes hipotéticas',
      );
      const countLabel = element(
        'label',
        '',
        english ? 'Concurrent requests' : 'Solicitudes concurrentes hipotéticas',
      );
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '1';
      range.max = '10';
      range.value = '3';
      range.id = `items-simulator-${widgetIndex}-requests`;
      countLabel.htmlFor = range.id;
      const count = element('output', '', '3');
      count.htmlFor = range.id;
      countLabel.append(range, count);
      const failureLabel = element(
        'label',
        '',
        english ? 'Simulate an unavailable dependency' : 'Simular dependencia indisponible',
      );
      const failure = document.createElement('input');
      failure.type = 'checkbox';
      failureLabel.prepend(failure);
      const progress = document.createElement('progress');
      progress.max = 10;
      progress.value = 3;
      progress.setAttribute('aria-label', english ? 'Accepted requests' : 'Solicitudes aceptadas');
      const panel = element('div', 'panel');
      panel.setAttribute('aria-live', 'polite');
      group.append(legend, countLabel, failureLabel);
      root.replaceWith(group, progress, panel);
      const render = () => {
        const requests = Number(range.value),
          unavailable = failure.checked;
        const accepted = unavailable ? 0 : Math.min(requests, 4);
        const rejected = unavailable ? requests : Math.max(0, requests - 4);
        count.value = String(requests);
        progress.value = accepted;
        panel.textContent = english
          ? `Teaching model: fixed capacity of 4; ${requests} requests; ${accepted} accepted and ${rejected} rejected. ${unavailable ? 'The dependency is down: response 503 and zero confirmations.' : 'When requests exceed capacity, the excess must receive 409 and must not change the invariant.'} Formula: accepted = min(requests, capacity) when the service is available; accepted = 0 during an outage. These are not real measurements.`
          : `Modelo didáctico: cupo fijo de 4; ${requests} solicitudes; ${accepted} aceptadas y ${rejected} rechazadas. ${unavailable ? 'La dependencia está caída: respuesta 503 y cero confirmaciones.' : 'Si hay más solicitudes que cupo, el excedente debe recibir 409 y no modificar la invariante.'} La fórmula es aceptadas = min(solicitudes, cupo) si el servicio está disponible; en caída aceptadas = 0. No son mediciones reales.`;
      };
      range.addEventListener('input', render);
      failure.addEventListener('change', render);
      render();
    };
    const makeItemsMatrix = (widget, widgetIndex) => {
      const root = widget.querySelector('.widget-ui');
      if (!root) return;
      const names = english
        ? ['Modular monolith', 'Separate services', 'Shared platform']
        : ['Monolito modular', 'Servicios separados', 'Plataforma compartida'];
      const criteria = english
        ? ['Simplicity', 'Independence', 'Operations']
        : ['Simplicidad', 'Independencia', 'Operación'];
      const baseScores = [
        [5, 2, 5],
        [3, 5, 2],
        [3, 4, 3],
      ];
      const intro = element(
        'p',
        '',
        english
          ? 'Hypothetical scores from 1 to 5 per criterion. Adjust the weights; selection is based on a weighted average, not on company evidence.'
          : 'Puntuaciones hipotéticas 1–5 por criterio. Ajusta los pesos; la selección se basa en una media ponderada, no en evidencia empresarial.',
      );
      const group = element('fieldset', 'decision-matrix-controls');
      group.append(element('legend', '', english ? 'Criterion weights' : 'Pesos de los criterios'));
      const ranges = criteria.map((criterion, index) => {
        const control = element('div', 'range-control');
        const label = element('label', '', `${criterion} (${english ? 'weight' : 'peso'} 0–5)`);
        const range = document.createElement('input');
        range.type = 'range';
        range.min = '0';
        range.max = '5';
        range.value = String([3, 2, 2][index]);
        range.id = `items-matrix-${widgetIndex}-weight-${index}`;
        label.htmlFor = range.id;
        const output = element('output', '', range.value);
        output.htmlFor = range.id;
        control.append(label, range, output);
        group.append(control);
        return range;
      });
      const result = element('div', 'panel');
      result.setAttribute('aria-live', 'polite');
      root.replaceWith(intro, group, result);
      const render = () => {
        const weights = ranges.map((range) => Number(range.value));
        const total = weights.reduce((sum, value) => sum + value, 0);
        result.replaceChildren();
        if (!total) {
          result.append(
            element(
              'p',
              '',
              english
                ? 'All weights are zero. There is no valid ranking; assign at least one weight.'
                : 'Todos los pesos son cero. No existe ranking válido; asigna al menos un peso.',
            ),
          );
          return;
        }
        const scores = baseScores.map(
          (row) => row.reduce((sum, value, index) => sum + value * weights[index], 0) / total,
        );
        const order = [0, 1, 2].sort((a, b) => scores[b] - scores[a]);
        order.forEach((index) => {
          result.append(element('p', '', `${names[index]} — ${scores[index].toFixed(2)} / 5`));
          const bar = document.createElement('progress');
          bar.max = 5;
          bar.value = scores[index];
          bar.setAttribute('aria-label', names[index]);
          result.append(bar);
        });
        result.append(
          element(
            'p',
            'small',
            english
              ? 'Formula: Σ(weight × score) / Σ(weights). If scores tie, the decision remains tied; review constraints instead of forcing a winner. Arbitrary illustrative scores, subject to revision with evidence.'
              : 'Fórmula: Σ(peso × puntuación) / Σ(pesos). Si las puntuaciones empatan, la decisión permanece empatada; revisa restricciones, no fuerces un ganador. Puntuaciones ilustrativas arbitrarias, revisables con evidencia.',
          ),
        );
      };
      ranges.forEach((range) => range.addEventListener('input', render));
      render();
    };
    itemsWidgets.forEach((widget, index) => {
      const items = JSON.parse(widget.dataset.items || '[]');
      if (widget.dataset.widget === 'mind-map') makeItemsMap(widget, items, false, index + 1);
      else if (widget.dataset.widget === 'architecture-explorer')
        makeItemsMap(widget, items, true, index + 1);
      else if (widget.dataset.widget === 'flashcards')
        makeItemsFlashcards(widget, items, index + 1);
      else if (widget.dataset.widget === 'simulator') makeItemsSimulator(widget, index + 1);
      else if (widget.dataset.widget === 'decision-matrix') makeItemsMatrix(widget, index + 1);
    });
  }
  // The supplied PA-S004 arrays and relationship IDs are inert source data.
  // Reuse the shared widget UI while keeping authored concepts and links intact.
  const arrayWidgets = [...session.querySelectorAll('[data-array-widget]')];
  if (arrayWidgets.length) {
    const english = document.documentElement.lang.startsWith('en');
    let relations = {};
    try {
      relations = JSON.parse(session.querySelector('[data-relations]')?.dataset.relations || '{}');
    } catch {
      relations = {};
    }
    const svgElement = (tag, attributes = {}) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
      return node;
    };
    const mobileGraph = globalThis.matchMedia('(max-width: 42rem)');
    arrayWidgets.forEach((widget, widgetIndex) => {
      const kind = widget.dataset.widget;
      const panel = widget.querySelector(':scope > .panel');
      let items = [];
      try {
        items = JSON.parse(widget.dataset.items || '[]');
      } catch {
        items = [];
      }
      if ((kind === 'mind-map' || kind === 'architecture-explorer') && items.length && panel) {
        const graph = widget.querySelector('.focused-graph');
        const select = graph?.querySelector('select');
        const svg = graph?.querySelector('svg');
        if (!graph || !select || !svg) return;
        graph.classList.add('session-array-graph');
        svg.classList.add('session-map-graph');
        svg.setAttribute('role', 'group');
        if (!panel.id) panel.id = `array-map-${widgetIndex + 1}-detail`;
        const render = () => {
          const index = Number(select.value) || 0;
          const selected = items[index];
          if (!selected) return;
          let scopedRelations = relations;
          if (widget.dataset.relations) {
            try {
              scopedRelations = JSON.parse(widget.dataset.relations);
            } catch {
              scopedRelations = relations;
            }
          }
          const related = (scopedRelations[selected[0]] || [])
            .map((id) => items.findIndex((item) => item[0] === id))
            .filter((relatedIndex) => relatedIndex >= 0 && relatedIndex !== index)
            .slice(0, 2);
          const narrow = mobileGraph.matches;
          const width = narrow ? 320 : 720;
          const height = narrow ? 126 + related.length * 112 : 265;
          svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
          svg.setAttribute(
            'aria-label',
            `${selected[1]} · ${english ? 'documented relationships' : 'relaciones documentadas'}`,
          );
          const markerId = `array-map-arrow-${widgetIndex + 1}`;
          const defs = svgElement('defs');
          const marker = svgElement('marker', {
            id: markerId,
            viewBox: '0 0 10 10',
            refX: 8,
            refY: 5,
            markerWidth: 7,
            markerHeight: 7,
            orient: 'auto-start-reverse',
          });
          marker.append(
            svgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'session-map-arrow' }),
          );
          defs.append(marker);
          const title = svgElement('title');
          title.textContent = selected[1];
          const description = svgElement('desc');
          description.textContent = related.length
            ? `${selected[1]} → ${related.map((relatedIndex) => items[relatedIndex][1]).join(', ')}`
            : english
              ? 'No authored relationship in this widget'
              : 'No hay relación documentada en este widget';
          svg.replaceChildren(title, description, defs);
          const boxWidth = narrow ? 272 : 245;
          const central = { x: (width - boxWidth) / 2, y: 8 };
          const targets = related.map((_, position) =>
            narrow
              ? { x: central.x, y: 120 + position * 112 }
              : { x: position === 0 ? 60 : 415, y: 169 },
          );
          related.forEach((relatedIndex, position) => {
            const target = targets[position];
            const edge = svgElement('path', {
              d: narrow
                ? `M ${width / 2} 82 V ${target.y - 8}`
                : `M ${width / 2} 82 C ${width / 2} 126, ${target.x + boxWidth / 2} 124, ${target.x + boxWidth / 2} ${target.y - 8}`,
              class: 'session-map-edge session-map-edge--directed is-active',
              'marker-end': `url(#${markerId})`,
            });
            svg.append(edge);
          });
          [index, ...related].forEach((itemIndex, position) => {
            const point = position === 0 ? central : targets[position - 1];
            const object = svgElement('foreignObject', {
              x: point.x,
              y: point.y,
              width: boxWidth,
              height: 74,
              class: 'session-map-node-object',
            });
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'session-map-node-button';
            button.dataset.tone = mapToneFor(items[itemIndex][1]);
            button.textContent = items[itemIndex][1];
            button.setAttribute('aria-pressed', String(itemIndex === index));
            button.setAttribute('aria-controls', panel.id);
            button.addEventListener('click', () => {
              select.value = String(itemIndex);
              render();
            });
            object.append(button);
            svg.append(object);
          });
          panel.replaceChildren();
          const definition = document.createElement('p');
          definition.textContent = selected[2];
          const example = document.createElement('p');
          example.textContent = `${english ? 'Example' : 'Ejemplo'}: ${selected[3]}`;
          panel.append(definition, example);
          if (related.length) {
            const relationship = document.createElement('p');
            relationship.textContent = `${english ? 'Relationships' : 'Relaciones'}: ${selected[1]} → ${related.map((relatedIndex) => items[relatedIndex][1]).join(', ')}`;
            panel.append(relationship);
          }
        };
        select.addEventListener('change', render);
        mobileGraph.addEventListener('change', render);
        addMindMapLegend(
          graph,
          [...new Set(items.map((item) => mapToneFor(item[1])))],
          english ? 'Dotted arrow: authored relationship' : 'Flecha punteada: relación documentada',
        );
        render();
      } else if (kind === 'flashcards' && items.length && panel) {
        const counter = widget.querySelector('.counter');
        const question = widget.querySelector('.question');
        const previous = widget.querySelector('[data-action="prev"]');
        const flip = widget.querySelector('[data-action="flip"]');
        const next = widget.querySelector('[data-action="next"]');
        if (!counter || !question || !previous || !flip || !next) return;
        const controls = document.createElement('div');
        controls.className = 'session-flashcard-controls';
        previous.before(controls);
        controls.append(previous, counter, flip, next);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'session-flashcard-face';
        controls.after(card);
        const syncFlip = installFlashcardFlip(card, question, panel);
        let index = 0;
        let revealed = false;
        const render = () => {
          const item = items[index];
          counter.textContent = `${index + 1} / ${items.length}`;
          question.textContent = `${english ? 'What is' : '¿Qué es'} ${item[1]}?`;
          panel.textContent = `${item[2]} ${english ? 'Example' : 'Ejemplo'}: ${item[3]}`;
          syncFlip(revealed);
          previous.disabled = index === 0;
          next.disabled = index === items.length - 1;
          flip.textContent = revealed
            ? english
              ? 'Hide answer'
              : 'Ocultar respuesta'
            : english
              ? 'Show answer'
              : 'Mostrar respuesta';
          flip.setAttribute('aria-expanded', String(revealed));
          card.setAttribute('aria-pressed', String(revealed));
          card.setAttribute(
            'aria-label',
            revealed
              ? english
                ? 'Show question'
                : 'Mostrar pregunta'
              : english
                ? 'Show answer'
                : 'Mostrar respuesta',
          );
        };
        previous.addEventListener('click', () => {
          index -= 1;
          revealed = false;
          render();
        });
        next.addEventListener('click', () => {
          index += 1;
          revealed = false;
          render();
        });
        const toggle = () => {
          revealed = !revealed;
          render();
        };
        flip.addEventListener('click', toggle);
        card.addEventListener('click', toggle);
        render();
      } else if (kind === 'simulator' && panel) {
        const select = widget.querySelector('select');
        if (!select) return;
        const render = () => {
          const value = select.value;
          panel.textContent =
            value === '0'
              ? english
                ? 'Without evidence, promotion is not authorized.'
                : 'Sin evidencia: no se autoriza la promoción.'
              : value === '1'
                ? `${english ? 'Expected result if verified' : 'Resultado esperado si se verificó'}: ${widget.dataset.answer}`
                : `${english ? 'Noncompliance: correct the contract and repeat the test' : 'Incumplimiento: corregir el contrato y repetir la prueba'}. ${widget.dataset.answer}`;
        };
        select.addEventListener('change', render);
        render();
      } else if (kind === 'decision-matrix' && panel) {
        const rangeA = widget.querySelector('[data-weight="a"]');
        const rangeB = widget.querySelector('[data-weight="b"]');
        const barA = widget.querySelector('[data-bar="a"]');
        const barB = widget.querySelector('[data-bar="b"]');
        if (!rangeA || !rangeB || !barA || !barB) return;
        const outcome = document.createElement('span');
        outcome.className = 'decision-matrix-outcome';
        panel.prepend(outcome);
        [...panel.childNodes]
          .filter((node) => node.nodeType === 3)
          .forEach((node) => node.remove());
        const render = () => {
          const a = Number(rangeA.value),
            b = Number(rangeB.value),
            total = a + b;
          const x = total ? (5 * a + 2 * b) / total : 0;
          const y = total ? (2 * a + 5 * b) / total : 0;
          const winner =
            x === y
              ? english
                ? 'Tie'
                : 'Empate'
              : x > y
                ? english
                  ? 'A prioritizes reuse'
                  : 'A prioriza reutilización'
                : english
                  ? 'B prioritizes autonomy'
                  : 'B prioriza autonomía';
          outcome.textContent = total
            ? `${winner} — ${Math.max(x, y).toFixed(2)} / 5 · A: ${x.toFixed(2)} / 5 · B: ${y.toFixed(2)} / 5`
            : english
              ? 'No weights: there is no ranking'
              : 'Sin pesos: no hay ranking';
          barA.value = x;
          barB.value = y;
        };
        rangeA.addEventListener('input', render);
        rangeB.addEventListener('input', render);
        render();
      }
    });
  }
  session.querySelectorAll('[data-two-select-simulator]').forEach((widget) => {
    const first = widget.querySelector('[data-simulator-first]');
    const second = widget.querySelector('[data-simulator-second]');
    const output = widget.querySelector('.panel');
    if (!first || !second || !output) return;
    let outcomes;
    try {
      outcomes = JSON.parse(widget.dataset.outcomes || '{}');
    } catch {
      return;
    }
    const render = () => {
      output.textContent = outcomes[`${first.value}|${second.value}`] || '';
    };
    first.addEventListener('change', render);
    second.addEventListener('change', render);
    render();
  });
  session.querySelectorAll('[data-weighted-matrix]').forEach((widget) => {
    const first = widget.querySelector('[data-weight="a"]');
    const second = widget.querySelector('[data-weight="b"]');
    const barA = widget.querySelector('[data-bar="a"]');
    const barB = widget.querySelector('[data-bar="b"]');
    const output = widget.querySelector('.panel');
    if (!first || !second || !barA || !barB || !output) return;
    let scores;
    let labels;
    try {
      scores = JSON.parse(widget.dataset.scores || '[]');
      labels = JSON.parse(widget.dataset.resultLabels || '{}');
    } catch {
      return;
    }
    const render = () => {
      const a = Number(first.value);
      const b = Number(second.value);
      const total = a + b;
      if (!total) {
        output.textContent = labels.noWeights;
        barA.value = 0;
        barB.value = 0;
        return;
      }
      const resultA = (scores[0][0] * a + scores[0][1] * b) / total;
      const resultB = (scores[1][0] * a + scores[1][1] * b) / total;
      const winner =
        resultA === resultB
          ? labels.tie
          : resultA > resultB
            ? labels.alternativeA
            : labels.alternativeB;
      output.textContent = `${labels.weightA} ${a}; ${labels.weightB} ${b}. ${labels.alternativeA} ${resultA.toFixed(2)}/5; ${labels.alternativeB} ${resultB.toFixed(2)}/5. ${labels.preference}: ${winner}. ${labels.disclaimer}`;
      barA.value = resultA;
      barB.value = resultB;
    };
    first.addEventListener('input', render);
    second.addEventListener('input', render);
    render();
  });
  const mapDetailPanelFor = (widget) =>
    widget.querySelector('.widget-panel, .panel, .widget-output, [aria-live="polite"]');
  const ensureMapDetailId = (widget, panel) => {
    if (!panel) return '';
    if (!panel.id) {
      const widgetId =
        widget.id || widget.dataset.widgetId || `mind-map-${++categoryPickerSequence}`;
      panel.id = `${widgetId}-detail`;
    }
    return panel.id;
  };
  const mapButtonsFor = (widget) =>
    [
      ...widget.querySelectorAll(
        '.node-grid button, .mind-graph button, .mind-map-controls button, #global-map-chapters button, [data-concept]',
      ),
    ]
      .filter(
        (button, index, buttons) =>
          !button.matches('.session-map-node-button, [role="tab"]') &&
          buttons.indexOf(button) === index,
      )
      .sort(
        (a, b) => Number(a.dataset.mapSourceIndex || 0) - Number(b.dataset.mapSourceIndex || 0),
      );
  const mapControlsFor = (button) =>
    button.closest(
      '.session-map-selector, .mind-map-controls, #global-map-chapters, .node-grid, .mind-graph',
    ) || button.parentElement;
  const mindMapSvgFor = (widget) =>
    widget.querySelector('svg.session-map-graph, :scope > svg, .node-grid > svg');
  session
    .querySelectorAll('[data-model-widget][data-widget="mind-map"]')
    .forEach((widget, mapIndex) => {
      const sourceButtons = [...widget.querySelectorAll('.branch button[data-node]')];
      const branch = widget.querySelector('.branch');
      if (!branch || !sourceButtons.length) return;
      const rootLabel = widget.querySelector(':scope > strong')?.textContent.trim() || '';
      const columns = 2;
      const rows = Math.ceil(sourceButtons.length / columns);
      const height = 124 + rows * 86;
      const markerId = `s005-map-arrow-${mapIndex + 1}`;
      const svg = makeSvgElement('svg', {
        viewBox: `0 0 720 ${height}`,
        class: 'session-map-graph session-map-generated-graph',
        role: 'group',
        'aria-label': `${rootLabel}: ${localizedMindMap === 'es' ? 'mapa interactivo' : 'interactive map'}`,
      });
      svg.append(
        makeSvgElement('title', {}, rootLabel),
        makeSvgElement(
          'desc',
          {},
          localizedMindMap === 'es'
            ? 'Cada flecha conecta el concepto central con un concepto seleccionable.'
            : 'Each arrow connects the central concept to a selectable concept.',
        ),
      );
      const defs = makeSvgElement('defs');
      const marker = makeSvgElement('marker', {
        id: markerId,
        viewBox: '0 0 10 10',
        refX: 8,
        refY: 5,
        markerWidth: 6,
        markerHeight: 6,
        orient: 'auto-start-reverse',
      });
      marker.append(
        makeSvgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'session-map-arrow' }),
      );
      defs.append(marker);
      svg.append(defs);
      svg.append(
        makeSvgElement('rect', {
          x: 252,
          y: 20,
          width: 216,
          height: 52,
          rx: 12,
          class: 'session-map-group-node',
          'data-tone': 'cyan',
        }),
        makeSvgElement(
          'text',
          { x: 360, y: 52, 'text-anchor': 'middle', class: 'session-map-group-label' },
          rootLabel,
        ),
      );
      const detailId = ensureMapDetailId(widget, mapDetailPanelFor(widget));
      sourceButtons.forEach((sourceButton, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        const x = column ? 390 : 30;
        const y = 126 + row * 86;
        const tone = mapToneFor(sourceButton.textContent.trim());
        sourceButton.dataset.tone = tone;
        const edge = makeSvgElement('path', {
          d: `M 360 73 C 360 98, ${x + 140} ${y - 26}, ${x + 140} ${y - 5}`,
          class: 'session-map-edge session-map-edge--directed',
          'data-tone': tone,
          'marker-end': `url(#${markerId})`,
        });
        const object = makeSvgElement('foreignObject', {
          x,
          y,
          width: 300,
          height: 64,
          class: 'session-map-node-object',
        });
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'session-map-node-button';
        button.dataset.tone = tone;
        button.textContent = sourceButton.textContent.trim();
        if (detailId) button.setAttribute('aria-controls', detailId);
        button.addEventListener('click', () => sourceButton.click());
        const sync = () => {
          const selected = sourceButton.getAttribute('aria-pressed') === 'true';
          button.setAttribute('aria-pressed', String(selected));
          edge.classList.toggle('is-active', selected);
        };
        sync();
        new globalThis.MutationObserver(sync).observe(sourceButton, {
          attributes: true,
          attributeFilter: ['aria-pressed'],
        });
        object.append(button);
        svg.append(edge, object);
      });
      const visual = document.createElement('div');
      visual.className = 'session-map-visual';
      visual.setAttribute('role', 'region');
      visual.setAttribute(
        'aria-label',
        localizedMindMap === 'es'
          ? 'Diagrama interactivo de conceptos'
          : 'Interactive concept diagram',
      );
      visual.tabIndex = 0;
      visual.append(svg);
      branch.before(visual);
      addMindMapLegend(
        visual,
        [...new Set(sourceButtons.map((button) => button.dataset.tone))],
        localizedMindMap === 'es'
          ? 'Flecha punteada: del concepto central a cada concepto'
          : 'Dotted arrow: from the central concept to each concept',
      );
      widget.dataset.interactiveMap = 'true';
    });
  const createConceptMapDiagram = (widget, buttons, localized) => {
    const scope = mindMapScopes[widget.dataset.studioScope];
    const terms = Array.isArray(scope?.terms) ? scope.terms : [];
    const grouped = new Map();
    buttons.forEach((button, index) => {
      const term = terms[index];
      const tone = mapToneFor(term?.area || button.textContent.trim());
      button.dataset.tone = tone;
      const groupName = term?.area || mapToneLabels[localized][tone];
      if (!grouped.has(groupName)) grouped.set(groupName, { tone, buttons: [] });
      grouped.get(groupName).buttons.push(button);
    });
    const groups = [...grouped.entries()];
    if (!groups.length) return null;
    const columns = Math.min(3, groups.length);
    const rows = Math.ceil(groups.length / columns);
    const width = columns * 300 + 40;
    const groupHeights = Array.from({ length: rows }, (_, row) => {
      const rowGroups = groups.slice(row * columns, (row + 1) * columns);
      return 150 + Math.max(...rowGroups.map(([, value]) => value.buttons.length)) * 78;
    });
    const rowOffsets = groupHeights.map((_, index) =>
      groupHeights.slice(0, index).reduce((sum, height) => sum + height, 0),
    );
    const height = groupHeights.reduce((sum, item) => sum + item, 0) + 12;
    const heading = widget.querySelector('h3, h4, h5, h6')?.textContent.trim();
    const detailId = ensureMapDetailId(widget, mapDetailPanelFor(widget));
    const svg = makeSvgElement('svg', {
      viewBox: `0 0 ${width} ${height}`,
      role: 'group',
      'aria-label': heading
        ? `${heading}${localized === 'es' ? ': diagrama interactivo' : ': interactive diagram'}`
        : localized === 'es'
          ? 'Diagrama interactivo de conceptos'
          : 'Interactive concept diagram',
      class: 'session-map-graph session-map-generated-graph',
    });
    const title = makeSvgElement(
      'title',
      {},
      heading || (localized === 'es' ? 'Diagrama de conceptos' : 'Concept diagram'),
    );
    const description = makeSvgElement(
      'desc',
      {},
      localized === 'es'
        ? 'Los conceptos se agrupan por su perspectiva compartida. Selecciona un nodo para consultar su detalle.'
        : 'Concepts are grouped by their shared area. Select a node to view its details.',
    );
    svg.append(title, description);
    groups.forEach(([groupName, group], index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const centerX = 170 + column * 300;
      const top = rowOffsets[row] + 14;
      const headingWidth = 258;
      const header = makeSvgElement('rect', {
        x: centerX - headingWidth / 2,
        y: top,
        width: headingWidth,
        height: 42,
        rx: 8,
        class: 'session-map-group-node',
        'data-tone': group.tone,
      });
      const headerLabel = makeSvgElement(
        'text',
        {
          x: centerX,
          y: top + 26,
          'text-anchor': 'middle',
          class: 'session-map-group-label',
        },
        groupName,
      );
      svg.append(header, headerLabel);
      group.buttons.forEach((button, itemIndex) => {
        const nodeY = top + 122 + itemIndex * 78;
        const edge = makeSvgElement('path', {
          d: `M ${centerX} ${top + 48} C ${centerX} ${top + 72}, ${centerX} ${nodeY - 44}, ${centerX} ${nodeY - 30}`,
          class: 'session-map-edge',
          'data-tone': group.tone,
        });
        const foreignObject = makeSvgElement('foreignObject', {
          x: centerX - 125,
          y: nodeY - 28,
          width: 250,
          height: 56,
          class: 'session-map-node-object',
        });
        const nodeButton = document.createElement('button');
        nodeButton.type = 'button';
        nodeButton.className = 'session-map-node-button';
        nodeButton.dataset.tone = group.tone;
        nodeButton.textContent = button.dataset.concept || button.textContent.trim();
        nodeButton.setAttribute('aria-pressed', button.getAttribute('aria-pressed') === 'true');
        nodeButton.setAttribute(
          'aria-label',
          `${nodeButton.textContent}${localized === 'es' ? ', seleccionar concepto' : ', select concept'}`,
        );
        if (detailId) nodeButton.setAttribute('aria-controls', detailId);
        nodeButton.addEventListener('click', () => button.click());
        const sync = () => {
          const selected = button.getAttribute('aria-pressed') === 'true';
          nodeButton.setAttribute('aria-pressed', String(selected));
          nodeButton.classList.toggle('is-related', button.classList.contains('related'));
          edge.classList.toggle('is-active', selected || button.classList.contains('related'));
        };
        sync();
        new globalThis.MutationObserver(sync).observe(button, {
          attributes: true,
          attributeFilter: ['aria-pressed', 'class'],
        });
        foreignObject.append(nodeButton);
        svg.append(edge, foreignObject);
      });
    });
    return { svg, tones: [...new Set(groups.map(([, group]) => group.tone))] };
  };
  session.querySelectorAll('[data-widget="mind-map"]').forEach((widget) => {
    if (widget.hasAttribute('data-items-widget') || widget.hasAttribute('data-array-widget'))
      return;
    if (mindMapSvgFor(widget)) return;
    const buttons = mapButtonsFor(widget);
    if (!buttons.length) return;
    const diagram = createConceptMapDiagram(widget, buttons, localizedMindMap);
    if (!diagram) return;
    const controls = mapControlsFor(buttons[0]);
    if (controls?.matches('.node-grid, .mind-graph')) {
      controls.insertBefore(diagram.svg, controls.firstChild);
    } else if (controls) {
      const visual = document.createElement('div');
      visual.className = 'session-map-visual';
      visual.setAttribute('role', 'region');
      visual.setAttribute(
        'aria-label',
        localizedMindMap === 'es'
          ? 'Diagrama interactivo de conceptos'
          : 'Interactive concept diagram',
      );
      visual.tabIndex = 0;
      visual.append(diagram.svg);
      controls.before(visual);
      addMindMapLegend(
        visual,
        diagram.tones,
        localizedMindMap === 'es'
          ? 'Línea punteada: conceptos agrupados por función'
          : 'Dotted line: concepts grouped by function',
      );
    }
    widget.dataset.interactiveMap = 'true';
  });
  session.querySelectorAll('.node-grid').forEach((container) => {
    const svg = container.querySelector(':scope > svg');
    const buttons = [...container.querySelectorAll(':scope > button')];
    if (!svg || !buttons.length) return;

    container.classList.add('session-interactive-map');
    svg.classList.add('session-map-graph');
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    svg.setAttribute(
      'aria-label',
      localized === 'es'
        ? 'Mapa de conceptos relacionados. Los nombres completos y controles están disponibles debajo.'
        : 'Map of related concepts. Full names and controls are available below.',
    );
    const visual = document.createElement('div');
    visual.className = 'session-map-visual';
    visual.setAttribute('role', 'region');
    visual.setAttribute(
      'aria-label',
      localized === 'es' ? 'Visualización del mapa mental' : 'Mind map visualization',
    );
    visual.tabIndex = 0;
    container.insertBefore(visual, svg);
    visual.append(svg);

    const nodes = [...svg.querySelectorAll('circle')];
    const labels = svg.classList.contains('session-map-generated-graph')
      ? []
      : [...svg.querySelectorAll('text')];
    const labelMap = new Map();
    buttons.forEach((button, index) => {
      button.dataset.mapSourceIndex = String(index);
      const fullLabel = button.textContent.trim();
      const tone = svg.classList.contains('session-map-generated-graph')
        ? button.dataset.tone || mapToneFor(fullLabel)
        : mapToneFor(fullLabel);
      button.dataset.tone = tone;
      labelMap.set(button, tone);
      const node = nodes[index];
      const text = labels[index];
      if (node) {
        const x = Number(node.getAttribute('cx'));
        const y = Number(node.getAttribute('cy'));
        const coordinates = [...nodes].map((candidate) => Number(candidate.getAttribute('cx')));
        const columns = [...new Set(coordinates)].sort((a, b) => a - b);
        const gap =
          columns.length > 1
            ? Math.min(...columns.slice(1).map((value, column) => value - columns[column]))
            : 180;
        const width = Math.max(132, Math.min(244, gap * 0.84));
        const words = fullLabel.split(/\s+/);
        const limit = Math.max(15, Math.floor((width - 24) / 7));
        const lines = [];
        let line = '';
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (line && candidate.length > limit) {
            lines.push(line);
            line = word;
          } else line = candidate;
        }
        if (line) lines.push(line);

        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.classList.add('session-map-node');
        rect.dataset.tone = tone;
        rect.setAttribute('x', String(x - width / 2));
        rect.setAttribute('y', String(y - (lines.length * 16 + 18) / 2));
        rect.setAttribute('width', String(width));
        rect.setAttribute('height', String(lines.length * 16 + 18));
        rect.setAttribute('rx', '12');
        rect.setAttribute('data-node-index', String(index));
        node.replaceWith(rect);

        if (text) {
          text.replaceChildren();
          text.classList.add('session-map-node-label');
          text.dataset.tone = tone;
          text.setAttribute('x', String(x));
          text.setAttribute('y', String(y - ((lines.length - 1) * 16) / 2 + 4));
          text.setAttribute('text-anchor', 'middle');
          text.setAttribute('font-size', '12');
          lines.forEach((value, lineIndex) => {
            const span = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            span.setAttribute('x', String(x));
            if (lineIndex) span.setAttribute('dy', '16');
            span.textContent = value;
            text.append(span);
          });
        }
      }
      const syncNode = () => {
        const currentNode = svg.querySelector(`[data-node-index="${index}"]`);
        if (!currentNode) return;
        currentNode.classList.toggle('is-selected', button.getAttribute('aria-pressed') === 'true');
        currentNode.classList.toggle('is-related', button.classList.contains('related'));
      };
      syncNode();
      new globalThis.MutationObserver(syncNode).observe(button, {
        attributes: true,
        attributeFilter: ['aria-pressed', 'class'],
      });
    });
    svg.querySelectorAll('line').forEach((line) => {
      line.setAttribute('stroke', '#8493a7');
      line.setAttribute('stroke-dasharray', '4 5');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('stroke-width', '1.5');
    });
    const controls = document.createElement('div');
    controls.className = 'session-map-selector';
    controls.setAttribute('role', 'group');
    controls.setAttribute(
      'aria-label',
      localized === 'es' ? 'Seleccionar concepto del mapa' : 'Select a map concept',
    );
    buttons.forEach((button) => controls.append(button));
    container.append(controls);
    const tones = [...new Set(labelMap.values())];
    controls.id = `${container.id || `mind-map-${++categoryPickerSequence}`}-controls`;
    groupCategorizedControls(controls, buttons, localized, 'mind-map');
    addMindMapLegend(
      visual,
      tones,
      localized === 'es'
        ? 'Línea punteada: relación entre conceptos'
        : 'Dotted line: relationship between concepts',
    );
  });
  session.querySelectorAll('.mind-map-controls').forEach((controls) => {
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    const buttons = [...controls.querySelectorAll('button[data-concept]')];
    const tones = new Set();
    buttons.forEach((button) => {
      const tone = mapToneFor(`${button.dataset.concept} ${button.textContent}`);
      button.dataset.tone = tone;
      tones.add(tone);
    });
    groupCategorizedControls(controls, buttons, localized, 'mind-map');
    if (!controls.parentElement.querySelector('.session-map-legend'))
      addMindMapLegend(
        controls.parentElement,
        [...tones],
        localized === 'es'
          ? 'Las conexiones se describen al seleccionar un nodo'
          : 'Connections are described when a node is selected',
      );
  });
  const attachDiagramButtons = (widget, svg, buttons, localized) => {
    if (!svg || !buttons.length || svg.querySelector('.session-map-node-button')) return;
    const viewBox = (svg.getAttribute('viewBox') || '0 0 800 300')
      .trim()
      .split(/[ ,]+/)
      .map(Number);
    const viewWidth = viewBox[2] || 800;
    const viewHeight = viewBox[3] || 300;
    const detailId = ensureMapDetailId(widget, mapDetailPanelFor(widget));
    const nodes = [...svg.querySelectorAll('circle, rect[data-node-index]')];
    if (nodes.length !== buttons.length) return;
    const xValues = nodes.map((node) =>
      Number(
        node.tagName.toLowerCase() === 'circle'
          ? node.getAttribute('cx')
          : Number(node.getAttribute('x')) + Number(node.getAttribute('width')) / 2,
      ),
    );
    const columns = [...new Set(xValues)].sort((a, b) => a - b);
    const gap =
      columns.length > 1
        ? Math.min(...columns.slice(1).map((x, index) => x - columns[index]))
        : 230;
    const nodeWidth = Math.max(136, Math.min(218, gap * 0.82));
    nodes.forEach((node, index) => {
      const button = buttons[index];
      const centerX = Number(
        node.tagName.toLowerCase() === 'circle'
          ? node.getAttribute('cx')
          : Number(node.getAttribute('x')) + Number(node.getAttribute('width')) / 2,
      );
      const centerY = Number(
        node.tagName.toLowerCase() === 'circle'
          ? node.getAttribute('cy')
          : Number(node.getAttribute('y')) + Number(node.getAttribute('height')) / 2,
      );
      const nodeTone = button.dataset.tone || mapToneFor(button.textContent.trim());
      button.dataset.tone = nodeTone;
      const object = makeSvgElement('foreignObject', {
        x: Math.max(4, Math.min(viewWidth - nodeWidth - 4, centerX - nodeWidth / 2)),
        y: Math.max(4, Math.min(viewHeight - 62, centerY - 29)),
        width: nodeWidth,
        height: 58,
        class: 'session-map-node-object',
      });
      const graphButton = document.createElement('button');
      graphButton.type = 'button';
      graphButton.className = 'session-map-node-button';
      graphButton.dataset.tone = nodeTone;
      graphButton.dataset.mapNodeIndex = String(index);
      graphButton.textContent = button.dataset.concept || button.textContent.trim();
      graphButton.setAttribute('aria-pressed', button.getAttribute('aria-pressed') === 'true');
      graphButton.setAttribute(
        'aria-label',
        `${graphButton.textContent}${localized === 'es' ? ', seleccionar concepto' : ', select concept'}`,
      );
      if (detailId) graphButton.setAttribute('aria-controls', detailId);
      graphButton.addEventListener('click', () => button.click());
      const sync = () => {
        const selected = button.getAttribute('aria-pressed') === 'true';
        graphButton.setAttribute('aria-pressed', String(selected));
        graphButton.classList.toggle('is-related', button.classList.contains('related'));
      };
      sync();
      new globalThis.MutationObserver(sync).observe(button, {
        attributes: true,
        attributeFilter: ['aria-pressed', 'class'],
      });
      object.append(graphButton);
      svg.append(object);
      node.setAttribute('aria-hidden', 'true');
      node.style.display = 'none';
    });
    svg.querySelectorAll('text').forEach((label) => {
      label.setAttribute('aria-hidden', 'true');
      label.style.display = 'none';
    });
    svg.setAttribute('role', 'group');
  };
  const enhanceGlobalMindMap = (widget, localized) => {
    const svg = widget.querySelector('#global-map-svg');
    const source = widget.querySelector('#global-map-chapters');
    const buttons = source ? [...source.querySelectorAll(':scope > button')] : [];
    const conceptSelect = widget.querySelector('#global-map-concept');
    if (!svg || !source || !buttons.length || !conceptSelect || svg.dataset.mapEnhanced === 'true')
      return;
    svg.dataset.mapEnhanced = 'true';
    const detailId = ensureMapDetailId(widget, widget.querySelector('#global-map-panel'));
    const columnCount = 2;
    const rows = Math.ceil(buttons.length / columnCount);
    const width = 940;
    const height = rows * 100 + 48;
    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('role', 'group');
    svg.setAttribute(
      'aria-label',
      localized === 'es' ? 'Diagrama interactivo de capítulos' : 'Interactive chapter diagram',
    );
    svg.classList.add('session-map-graph', 'session-map-generated-graph');
    const defs = makeSvgElement('defs');
    const marker = makeSvgElement('marker', {
      id: 'global-map-arrow',
      viewBox: '0 0 10 10',
      refX: 8,
      refY: 5,
      markerWidth: 6,
      markerHeight: 6,
      orient: 'auto-start-reverse',
    });
    marker.append(
      makeSvgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'session-map-arrow' }),
    );
    defs.append(marker);
    svg.append(
      defs,
      makeSvgElement(
        'title',
        {},
        localized === 'es' ? 'Capítulos de la sesión' : 'Session chapters',
      ),
      makeSvgElement(
        'desc',
        {},
        localized === 'es'
          ? 'Secuencia de capítulos. Selecciona un capítulo para cargar sus conceptos.'
          : 'Chapter sequence. Select a chapter to load its concepts.',
      ),
    );
    const points = buttons.map((_, index) => ({
      x: index % columnCount === 0 ? 260 : 680,
      y: 48 + Math.floor(index / columnCount) * 100,
    }));
    buttons.slice(0, -1).forEach((_, index) => {
      const from = points[index];
      const to = points[index + 1];
      const sameRow = Math.floor(index / columnCount) === Math.floor((index + 1) / columnCount);
      const path = sameRow
        ? `M ${from.x + 112} ${from.y + 25} H ${to.x - 112}`
        : `M ${from.x} ${from.y + 32} C ${from.x} ${from.y + 82}, ${to.x} ${to.y - 22}, ${to.x} ${to.y - 32}`;
      svg.append(
        makeSvgElement('path', {
          d: path,
          class: 'session-map-edge session-map-edge--directed',
          'marker-end': 'url(#global-map-arrow)',
        }),
      );
    });
    buttons.forEach((sourceButton, index) => {
      sourceButton.dataset.tone = mapToneFor(sourceButton.textContent.trim());
      const point = points[index];
      const object = makeSvgElement('foreignObject', {
        x: point.x - 112,
        y: point.y - 28,
        width: 224,
        height: 56,
        class: 'session-map-node-object',
      });
      const nodeButton = document.createElement('button');
      nodeButton.type = 'button';
      nodeButton.className = 'session-map-node-button';
      nodeButton.dataset.tone = sourceButton.dataset.tone;
      nodeButton.textContent = sourceButton.textContent.trim();
      nodeButton.setAttribute('aria-pressed', sourceButton.getAttribute('aria-pressed') || 'false');
      if (detailId) nodeButton.setAttribute('aria-controls', detailId);
      nodeButton.addEventListener('click', () => sourceButton.click());
      const sync = () => {
        const selected = sourceButton.getAttribute('aria-pressed') === 'true';
        nodeButton.setAttribute('aria-pressed', String(selected));
        nodeButton.classList.toggle('is-related', sourceButton.classList.contains('related'));
      };
      sync();
      new globalThis.MutationObserver(sync).observe(sourceButton, {
        attributes: true,
        attributeFilter: ['aria-pressed', 'class'],
      });
      object.append(nodeButton);
      svg.append(object);
    });
    const picker = document.createElement('div');
    picker.className = 'mind-map-mobile-picker session-map-picker';
    picker.setAttribute('role', 'group');
    picker.setAttribute(
      'aria-label',
      localized === 'es' ? 'Explorar capítulos y conceptos' : 'Explore chapters and concepts',
    );
    const chapterLabel = document.createElement('label');
    const chapterLabelText = document.createElement('span');
    chapterLabelText.textContent = localized === 'es' ? 'Capítulo' : 'Chapter';
    const chapterSelect = document.createElement('select');
    chapterSelect.className = 'mind-map-category-select';
    chapterSelect.setAttribute('aria-label', chapterLabelText.textContent);
    const chapterSectionIds = [
      'concepts',
      'main-topic',
      ...Array.from({ length: 7 }, (_, index) => `subtopic-${index + 1}`),
    ];
    buttons.forEach((button, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      const conceptCount =
        session.querySelector(`#${chapterSectionIds[index]}`)?.querySelectorAll('[data-concept-id]')
          .length ?? 0;
      option.textContent = `${button.textContent.trim()} (${conceptCount})`;
      option.selected = button.getAttribute('aria-pressed') === 'true';
      chapterSelect.append(option);
    });
    chapterSelect.addEventListener('change', () => buttons[Number(chapterSelect.value)]?.click());
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        chapterSelect.value = String(index);
      });
    });
    chapterLabel.append(chapterLabelText, chapterSelect);
    picker.append(chapterLabel);
    const conceptLabel = conceptSelect.closest('label');
    if (conceptLabel) picker.append(conceptLabel);
    const visual = document.createElement('div');
    visual.className = 'session-map-visual';
    visual.setAttribute('role', 'region');
    visual.setAttribute(
      'aria-label',
      localized === 'es' ? 'Diagrama de capítulos' : 'Chapter diagram',
    );
    visual.tabIndex = 0;
    svg.before(visual);
    visual.append(svg);
    source.hidden = true;
    source.classList.add('session-map-control-source');
    source.before(picker);
    const tones = [...new Set(buttons.map((button) => button.dataset.tone))];
    addMindMapLegend(
      visual,
      tones,
      localized === 'es'
        ? 'Flecha punteada: orden de los capítulos'
        : 'Dotted arrow: chapter order',
    );
  };
  session.querySelectorAll('[data-widget="mind-map"]').forEach((widget) => {
    if (widget.hasAttribute('data-items-widget') || widget.hasAttribute('data-array-widget'))
      return;
    if (widget.querySelector('#global-map-svg')) {
      enhanceGlobalMindMap(widget, localizedMindMap);
      return;
    }
    let svg = mindMapSvgFor(widget);
    const buttons = mapButtonsFor(widget);
    if (!svg && buttons.length) {
      const diagram = createConceptMapDiagram(widget, buttons, localizedMindMap);
      if (diagram) {
        svg = diagram.svg;
        const controls = mapControlsFor(buttons[0]);
        if (controls?.matches('.node-grid, .mind-graph')) {
          controls.insertBefore(svg, controls.firstChild);
        } else if (controls) {
          const visual = document.createElement('div');
          visual.className = 'session-map-visual';
          visual.setAttribute('role', 'region');
          visual.setAttribute(
            'aria-label',
            localizedMindMap === 'es'
              ? 'Diagrama interactivo de conceptos'
              : 'Interactive concept diagram',
          );
          visual.tabIndex = 0;
          visual.append(svg);
          controls.before(visual);
          addMindMapLegend(
            visual,
            diagram.tones,
            localizedMindMap === 'es'
              ? 'Línea punteada: conceptos agrupados por función'
              : 'Dotted line: concepts grouped by function',
          );
        }
        widget.dataset.interactiveMap = 'true';
      }
    }
    if (!svg || !buttons.length) return;
    if (!svg.closest('.session-map-visual')) {
      const visual = document.createElement('div');
      visual.className = 'session-map-visual';
      visual.setAttribute('role', 'region');
      visual.setAttribute(
        'aria-label',
        localizedMindMap === 'es'
          ? 'Diagrama interactivo de conceptos'
          : 'Interactive concept diagram',
      );
      visual.tabIndex = 0;
      svg.before(visual);
      visual.append(svg);
      addMindMapLegend(
        visual,
        [
          ...new Set(
            buttons.map((button) => button.dataset.tone || mapToneFor(button.textContent.trim())),
          ),
        ],
        localizedMindMap === 'es'
          ? 'Línea punteada: relación documentada entre conceptos'
          : 'Dotted line: documented relationship between concepts',
      );
    }
    svg.classList.add('session-map-graph');
    attachDiagramButtons(widget, svg, buttons, localizedMindMap);
    const controls = mapControlsFor(buttons[0]);
    if (controls && buttons.length > 3 && !controls.classList.contains('categorized-node-picker'))
      groupCategorizedControls(controls, buttons, localizedMindMap, 'mind-map');
  });
  // Reposition the existing SVG nodes and authored edges; keep their buttons and selection state.
  const mobileMapLayout = globalThis.matchMedia('(max-width: 42rem)');
  session.querySelectorAll('[data-widget="mind-map"] .session-map-graph').forEach((svg) => {
    if (svg.closest('[data-items-widget], [data-array-widget]')) return;
    const nodes = [...svg.querySelectorAll('.session-map-group-node, .session-map-node-object')];
    if (!nodes.length) return;
    const saved = new Map();
    const remember = (element, names) => {
      if (!saved.has(element)) saved.set(element, new Map());
      for (const name of names) saved.get(element).set(name, element.getAttribute(name));
    };
    remember(svg, ['viewBox']);
    const points = nodes.map((node) => {
      remember(node, ['x', 'y', 'width', 'height']);
      return {
        x: Number(node.getAttribute('x')),
        y: Number(node.getAttribute('y')),
        width: Number(node.getAttribute('width')),
        height: Number(node.getAttribute('height')),
      };
    });
    const nearest = (point) => {
      const candidates = points
        .map((node, index) => ({
          index,
          dx: Math.max(node.x - point.x, 0, point.x - node.x - node.width),
          dy: Math.max(node.y - point.y, 0, point.y - node.y - node.height),
          distance: Math.hypot(
            point.x - node.x - node.width / 2,
            point.y - node.y - node.height / 2,
          ),
        }))
        .filter((node) => node.dx <= 28 && node.dy <= 28)
        .sort((a, b) => a.distance - b.distance);
      return candidates[0]?.index;
    };
    const edges = [...svg.querySelectorAll('.session-map-edge, line')].map((edge) => {
      if (edge.closest('defs')) return null;
      const line = edge.tagName.toLowerCase() === 'line';
      const start = line
        ? { x: Number(edge.getAttribute('x1')), y: Number(edge.getAttribute('y1')) }
        : edge.getPointAtLength(0);
      const end = line
        ? { x: Number(edge.getAttribute('x2')), y: Number(edge.getAttribute('y2')) }
        : edge.getPointAtLength(edge.getTotalLength());
      const from = nearest(start),
        to = nearest(end);
      if (from === undefined || to === undefined || from === to) return null;
      remember(edge, ['d', 'style']);
      let path = edge;
      if (line) {
        path = makeSvgElement('path');
        for (const attribute of edge.attributes) {
          if (!['x1', 'x2', 'y1', 'y2', 'id'].includes(attribute.name))
            path.setAttribute(attribute.name, attribute.value);
        }
        path.classList.add('session-map-edge');
        path.style.display = 'none';
        edge.before(path);
        // Source interactions still update the authored line when a concept is selected.
        new globalThis.MutationObserver(() => {
          for (const name of ['stroke-opacity', 'stroke-width']) {
            const value = edge.getAttribute(name);
            if (value === null) path.removeAttribute(name);
            else path.setAttribute(name, value);
          }
        }).observe(edge, {
          attributes: true,
          attributeFilter: ['stroke-opacity', 'stroke-width'],
        });
      }
      return { edge, path, from, to, line };
    });
    if (edges.some((edge) => !edge)) {
      // Unknown geometry keeps its authored layout; never infer a new relationship.
      edges.forEach((edge) => {
        if (edge?.line) edge.path.remove();
      });
      return;
    }
    const groupLabels = [...svg.querySelectorAll('.session-map-group-label')];
    groupLabels.forEach((label) => remember(label, ['x', 'y']));
    const layout = () => {
      if (!mobileMapLayout.matches) {
        saved.forEach((attributes, element) =>
          attributes.forEach((value, name) => {
            if (value === null) element.removeAttribute(name);
            else element.setAttribute(name, value);
          }),
        );
        edges.forEach(({ line, path }) => {
          if (line) path.style.display = 'none';
        });
        delete svg.dataset.mobileLayout;
        return;
      }
      let y = 16,
        groupIndex = 0;
      const positions = nodes.map((node) => {
        const isGroup = node.classList.contains('session-map-group-node');
        const label = isGroup ? groupLabels[groupIndex++] : node.querySelector('button');
        const height = isGroup
          ? 48
          : Math.max(64, Math.ceil((label?.textContent.trim().length || 1) / 24) * 24 + 24);
        const position = { x: 28, y, width: 264, height };
        for (const [name, value] of Object.entries(position))
          node.setAttribute(name, String(value));
        if (isGroup && label) {
          label.setAttribute('x', '160');
          label.setAttribute('y', String(y + 30));
        }
        y += height + 40;
        return position;
      });
      edges.forEach(({ edge, path, from, to, line }, index) => {
        const a = positions[from],
          b = positions[to];
        const down = to > from;
        const adjacent = Math.abs(to - from) === 1;
        const lane = 8 + (index % 3) * 5;
        const d = adjacent
          ? `M 160 ${down ? a.y + a.height + 3 : a.y - 3} V ${down ? b.y - 5 : b.y + b.height + 5}`
          : `M ${a.x - 2} ${a.y + a.height / 2} H ${lane} V ${b.y + b.height / 2} H ${b.x - 5}`;
        path.setAttribute('d', d);
        if (line) {
          edge.style.display = 'none';
          path.style.removeProperty('display');
        }
      });
      svg.setAttribute('viewBox', `0 0 320 ${y - 24}`);
      svg.dataset.mobileLayout = 'vertical';
    };
    mobileMapLayout.addEventListener('change', layout);
    layout();
  });

  session.querySelectorAll('[data-widget="architecture-explorer"]').forEach((explorer) => {
    const controls = [
      ...explorer.querySelectorAll(
        '.node-grid:not(.session-interactive-map) > button, #global-architecture-buttons > button, .node-grid.session-interactive-map .session-map-selector button, .branch.mind-map-controls button[data-node]',
      ),
    ];
    controls.forEach((button) => {
      button.dataset.tone = mapToneFor(button.textContent.trim());
      const select = () => {
        controls.forEach((candidate) => {
          const selected = candidate === button;
          candidate.setAttribute('aria-pressed', String(selected));
          candidate.classList.toggle('active', selected);
        });
      };
      button.addEventListener('click', select);
    });
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    const controlsByContainer = new Map();
    controls.forEach((button) => {
      const container =
        button.closest('.session-map-selector, .mind-map-controls') || button.parentElement;
      if (!controlsByContainer.has(container)) controlsByContainer.set(container, []);
      controlsByContainer.get(container).push(button);
    });
    controlsByContainer.forEach((buttonsInContainer, container) => {
      groupCategorizedControls(container, buttonsInContainer, localized);
    });

    const svg = explorer.querySelector('#global-architecture-svg');
    if (svg) {
      svg.classList.add('architecture-explorer-graph');
      const circles = [...svg.querySelectorAll('circle')];
      const labels = [...svg.querySelectorAll('text')];
      circles.forEach((circle, index) => {
        const tone = controls[index]?.dataset.tone ?? mapToneFor(labels[index]?.textContent ?? '');
        circle.dataset.tone = tone;
        circle.classList.add('architecture-explorer-node');
        labels[index]?.setAttribute('data-tone', tone);
        const sync = () =>
          circle.classList.toggle(
            'is-selected',
            controls[index]?.getAttribute('aria-pressed') === 'true',
          );
        sync();
        controls[index]?.addEventListener('click', sync);
      });
      svg
        .querySelectorAll('path')
        .forEach((path) => path.classList.add('architecture-explorer-edge'));
    }

    if (!controls.length) return;
    const tones = [...new Set(controls.map((button) => button.dataset.tone))];
    if (!explorer.querySelector('.session-map-visual .session-map-legend'))
      addMindMapLegend(
        explorer,
        tones,
        localized === 'es'
          ? 'Las relaciones se explican en el panel'
          : 'Relationships are explained in the panel',
      );
    const legend = explorer.querySelector(':scope > .session-map-legend');
    const panel = explorer.querySelector('.widget-panel');
    if (legend && panel) panel.before(legend);
  });

  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const syncMatrixStickyOffset = () => {
      document.documentElement.style.setProperty(
        '--session-matrix-sticky-top',
        `${Math.ceil(siteHeader.getBoundingClientRect().height) + 8}px`,
      );
    };
    syncMatrixStickyOffset();
    if (globalThis.ResizeObserver) {
      new globalThis.ResizeObserver(syncMatrixStickyOffset).observe(siteHeader);
    } else {
      globalThis.addEventListener('resize', syncMatrixStickyOffset);
    }
  }

  session.querySelectorAll('[data-widget="decision-matrix"]').forEach((matrix) => {
    matrix.classList.add('session-decision-matrix');
    const localized = document.documentElement.lang.startsWith('en') ? 'en' : 'es';
    const matrixPrefix =
      matrix.id ||
      `decision-matrix-${[...session.querySelectorAll('[data-widget="decision-matrix"]')].indexOf(matrix) + 1}`;
    matrix.querySelectorAll('fieldset, .matrix-controls').forEach((group) => {
      group.classList.add('decision-matrix-controls');
    });
    matrix.querySelectorAll('[id$="-matrix-controls"]').forEach((group) => {
      group.classList.add('decision-matrix-controls');
    });
    matrix.querySelectorAll(':scope > .range-control').forEach((control) => {
      if (control.parentElement !== matrix) return;
      const group = document.createElement('div');
      group.className = 'decision-matrix-controls';
      control.before(group);
      let sibling = control;
      while (sibling?.matches('.range-control')) {
        const next = sibling.nextElementSibling;
        group.append(sibling);
        sibling = next;
      }
    });
    matrix.querySelectorAll('table').forEach((table) => {
      table.classList.add('decision-matrix-table');
    });
    const ranges = [...matrix.querySelectorAll('input[type="range"]')];
    ranges.forEach((input) => {
      const label = input.labels?.[0];
      const labelText = label?.textContent.replace(/\s+/g, ' ').trim();
      const pair = document.createElement('span');
      pair.className = 'decision-matrix-range-pair';
      const numeric = document.createElement('input');
      numeric.type = 'number';
      numeric.className = 'decision-matrix-input decision-matrix-number-input';
      numeric.min = input.min;
      numeric.max = input.max;
      numeric.step = input.step || '1';
      numeric.value = input.value;
      numeric.id = `${input.id || `${matrixPrefix}-range-${ranges.indexOf(input) + 1}`}-number`;
      numeric.setAttribute(
        'aria-label',
        `${labelText || (localized === 'es' ? 'Valor del criterio' : 'Criterion value')} (${localized === 'es' ? 'valor numérico' : 'numeric value'})`,
      );
      input.replaceWith(pair);
      pair.append(input, numeric);
      const output = input.id
        ? [...matrix.querySelectorAll('output[for]')].find(
            (candidate) => candidate.htmlFor === input.id,
          )
        : label?.nextElementSibling?.tagName === 'OUTPUT'
          ? label.nextElementSibling
          : null;
      if (output) output.hidden = true;
      const syncNumeric = () => {
        numeric.value = input.value;
      };
      input.addEventListener('input', syncNumeric);
      input.addEventListener('change', syncNumeric);
      numeric.addEventListener('input', () => {
        if (!numeric.value || !numeric.validity.valid) return;
        input.value = numeric.value;
        input.dispatchEvent(new globalThis.Event('input', { bubbles: true }));
      });
      numeric.addEventListener('change', () => {
        if (!numeric.value || !numeric.validity.valid) {
          syncNumeric();
          return;
        }
        input.value = numeric.value;
        input.dispatchEvent(new globalThis.Event('change', { bubbles: true }));
      });
    });
    matrix.querySelectorAll('input[type="range"], input[type="number"]').forEach((input) => {
      input.classList.add('decision-matrix-input');
      const updateValue = () => {
        input.dataset.value = input.value;
        const output = input.id
          ? [...matrix.querySelectorAll('output[for]')].find(
              (candidate) => candidate.htmlFor === input.id,
            )
          : null;
        if (output) output.dataset.value = input.value;
      };
      updateValue();
      input.addEventListener('input', updateValue);
      input.addEventListener('change', updateValue);
    });
    matrix.querySelectorAll('output').forEach((output) => {
      output.classList.add('decision-matrix-value');
      output.dataset.value = output.value ?? output.textContent.trim();
    });
    const liveResults = [...matrix.querySelectorAll('[aria-live="polite"]')];
    liveResults.forEach((result) => {
      result.classList.add('decision-matrix-result');
    });
    const firstControls = matrix.querySelector('.decision-matrix-controls');
    const primaryResult = liveResults[0];
    if (firstControls && primaryResult) {
      const summary = document.createElement('div');
      summary.className = 'decision-matrix-live-summary';
      const heading = document.createElement('span');
      heading.className = 'decision-matrix-summary-label';
      heading.textContent = localized === 'es' ? 'Resultado actual' : 'Current result';
      const value = document.createElement('span');
      value.className = 'decision-matrix-summary-value';
      const scoreValue = document.createElement('span');
      scoreValue.className = 'decision-matrix-summary-score';
      summary.append(heading, value, scoreValue);
      firstControls.before(summary);

      const updateSummary = () => {
        const tieText = liveResults
          .flatMap((result) => [
            ...result.querySelectorAll(':scope > p'),
            ...(result.matches('p') || !result.querySelector('p') ? [result] : []),
          ])
          .map((node) => node.textContent?.trim() || '')
          .find((candidate) => /^(?:empate|empatad[oa]s?|tie|tied)\b/i.test(candidate));
        const sourceResult =
          liveResults.find((result) => result.textContent?.trim()) || primaryResult;
        const leadingText =
          tieText ||
          sourceResult.querySelector(':scope > div > strong')?.textContent?.trim() ||
          sourceResult.querySelector(':scope > div > p')?.textContent?.trim() ||
          sourceResult.querySelector(':scope > p, :scope > strong')?.textContent?.trim() ||
          sourceResult.textContent?.trim() ||
          '';
        const score = leadingText.match(/^.*?(\d+(?:[.,]\d+)?\s*\/\s*\d+(?:[.,]\d+)?\b)/);
        const sentence = leadingText.match(/^.*?(?:[.!?](?=\s|$)|$)/);
        value.textContent = score
          ? leadingText.slice(0, score[0].length - score[1].length).replace(/[\s:(]+$/, '')
          : sentence?.[0] || leadingText;
        scoreValue.textContent = score?.[1] || '';
        scoreValue.hidden = !scoreValue.textContent;
        summary.hidden = !value.textContent && !scoreValue.textContent;
      };
      updateSummary();
      const resultObserver = new globalThis.MutationObserver(updateSummary);
      liveResults.forEach((result) => {
        resultObserver.observe(result, { childList: true, characterData: true, subtree: true });
      });

      const mobile = globalThis.matchMedia('(max-width: 42rem)');
      const syncAnnouncements = () => {
        summary.setAttribute('aria-live', mobile.matches ? 'polite' : 'off');
        liveResults.forEach((result) => {
          result.setAttribute('aria-live', mobile.matches ? 'off' : 'polite');
        });
      };
      syncAnnouncements();
      mobile.addEventListener('change', syncAnnouncements);
    }

    const manualProgressValues = new Map();
    const installProgressEditors = () => {
      matrix
        .querySelectorAll('.decision-matrix-result progress:not([data-manual-editor])')
        .forEach((progress, index) => {
          if (progress.closest('.decision-matrix-progress-control')) {
            progress.dataset.manualEditor = 'true';
            return;
          }
          progress.dataset.manualEditor = 'true';
          const key = progress.id || progress.getAttribute('aria-label') || `score-${index}`;
          if (manualProgressValues.has(key)) progress.value = manualProgressValues.get(key);
          const container = document.createElement('div');
          container.className = 'decision-matrix-progress-control';
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'decision-matrix-progress-toggle';
          button.textContent =
            localized === 'es' ? 'Editar valor manualmente' : 'Edit value manually';
          button.setAttribute('aria-expanded', 'false');
          const editorId = `${matrixPrefix}-score-editor-${index + 1}`;
          button.setAttribute('aria-controls', editorId);
          const editor = document.createElement('div');
          editor.className = 'decision-matrix-progress-editor';
          editor.id = editorId;
          editor.hidden = true;
          const label = document.createElement('label');
          label.htmlFor = `${editorId}-value`;
          label.textContent = localized === 'es' ? 'Valor de la barra' : 'Bar value';
          const input = document.createElement('input');
          input.type = 'number';
          input.className = 'decision-matrix-input decision-matrix-progress-input';
          input.id = `${editorId}-value`;
          input.min = '0';
          input.max = String(progress.max);
          input.step = '0.01';
          input.value = String(progress.value);
          input.setAttribute(
            'aria-label',
            `${label.textContent}: ${progress.getAttribute('aria-label') || ''}`,
          );
          const value = document.createElement('output');
          value.htmlFor = input.id;
          value.textContent = `${Number(progress.value).toFixed(2)} / ${Number(progress.max).toFixed(0)}`;
          const note = document.createElement('p');
          note.className = 'decision-matrix-manual-note';
          note.textContent =
            localized === 'es'
              ? 'Este ajuste cambia solo la barra; al modificar los criterios se restaura el cálculo.'
              : 'This changes the bar only; changing criteria restores the calculated score.';
          editor.append(label, input, value, note);
          button.addEventListener('click', () => {
            const expanded = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded', String(expanded));
            editor.hidden = !expanded;
            if (expanded) input.focus();
          });
          input.addEventListener('input', () => {
            if (!input.value || !input.validity.valid) return;
            progress.value = input.value;
            manualProgressValues.set(key, progress.value);
            value.textContent = `${Number(progress.value).toFixed(2)} / ${Number(progress.max).toFixed(0)}`;
          });
          const parent = progress.parentElement;
          if (parent?.tagName === 'P') {
            parent.after(container);
            progress.remove();
          } else {
            progress.replaceWith(container);
          }
          container.append(progress, button, editor);
        });
    };
    matrix.addEventListener('input', (event) => {
      if (event.target?.matches?.('input') && event.target.closest?.('.decision-matrix-controls')) {
        manualProgressValues.clear();
      }
    });
    installProgressEditors();
    new globalThis.MutationObserver(installProgressEditors).observe(matrix, {
      childList: true,
      subtree: true,
    });
  });

  new globalThis.MutationObserver((records) => {
    for (const record of records)
      for (const node of record.addedNodes)
        if (node instanceof globalThis.Element) {
          if (node.matches('button')) setPressedDefaults(node.parentElement ?? session);
          setPressedDefaults(node);
        }
  }).observe(session, { childList: true, subtree: true });

  const sourceFlashcards = session.querySelectorAll(
    'button[id$="-card-reveal"], button[id$="-card-flip"], button.flashcard-reveal',
  );
  sourceFlashcards.forEach((button) => {
    const targetId = button.id.endsWith('-reveal')
      ? `${button.id.slice(0, -7)}-answer`
      : button.id.endsWith('-flip')
        ? `${button.id.slice(0, -5)}-back`
        : '';
    const target = targetId
      ? document.getElementById(targetId)
      : button.closest('[data-widget-id="s7-flashcards"]')?.querySelector('.flashcard-answer');
    if (!target) return;

    const sync = () => button.setAttribute('aria-expanded', String(!target.hidden));
    sync();
    new globalThis.MutationObserver(sync).observe(target, {
      attributes: true,
      attributeFilter: ['hidden'],
    });
    button.addEventListener(
      'click',
      () => {
        const before = target.hidden;
        globalThis.queueMicrotask(() => {
          if (target.hidden === before) target.hidden = !before;
          sync();
        });
      },
      { capture: true },
    );
  });

  session.querySelectorAll('[data-widget="flashcards"]').forEach((deck) => {
    const front = deck.querySelector(
      '.flashcard-prompt, [id$="-card-front"], [id$="-card-question"], [data-model-widget] > .question, .question',
    );
    const reveal = deck.querySelector(
      '.flashcard-reveal, [id$="-card-flip"], [id$="-card-reveal"], [data-act="flip"]',
    );
    const answer = deck.querySelector(
      '.flashcard-answer, [id$="-card-back"], [id$="-card-answer"], .answer',
    );
    if (!front || !reveal || !answer) return;

    deck.classList.add('session-flashcards');
    const originalParent = front.parentElement;
    const face = document.createElement('div');
    face.className = 'session-flashcard-face';
    face.setAttribute('role', 'group');
    face.setAttribute(
      'aria-label',
      document.documentElement.lang === 'es' ? 'Tarjeta' : 'Flashcard',
    );
    const stage = document.createElement('div');
    stage.className = 'session-flashcard-stage';
    const inner = document.createElement('div');
    inner.className = 'session-flashcard-inner';
    const frontSide = document.createElement('div');
    frontSide.className = 'session-flashcard-side session-flashcard-front';
    const backSide = document.createElement('div');
    backSide.className = 'session-flashcard-side session-flashcard-back';
    const icon = document.createElement('span');
    icon.className = 'session-flashcard-icon';
    icon.setAttribute('aria-hidden', 'true');
    const answerIcon = icon.cloneNode(true);
    originalParent?.insertBefore(face, front);
    frontSide.append(icon, front);
    backSide.append(answerIcon, answer);
    inner.append(frontSide, backSide);
    stage.append(inner);
    face.append(stage, reveal);
    reveal.classList.add('session-flashcard-toggle');
    if (answer.id) reveal.setAttribute('aria-controls', answer.id);
    frontSide.setAttribute('aria-hidden', 'false');
    backSide.setAttribute('aria-hidden', String(answer.hidden));

    const iconForQuestion = () => {
      const question = (front.textContent ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      if (/arquitect|frontera|boundary/.test(question)) return '⌘';
      if (/dependencia|acoplamiento|dependency|coupling|relacion/.test(question)) return '🔗';
      if (/contrato|api|contract/.test(question)) return '📜';
      if (/calidad|quality|escenario|scenario/.test(question)) return '🎯';
      if (/seguridad|security|acceso|permission/.test(question)) return '🔒';
      if (/rendimiento|performance|latencia|velocidad/.test(question)) return '⚡';
      if (/evaluacion|evaluation|ia|inteligencia artificial|modelo/.test(question)) return '🤖';
      if (/plataforma|platform|componente|component/.test(question)) return '🧩';
      if (/sistema|system|ecosistema|ecosystem/.test(question)) return '🌐';
      return '💡';
    };
    const syncCard = () => {
      const expanded = !answer.hidden;
      face.classList.toggle('is-flipped', expanded);
      frontSide.setAttribute('aria-hidden', String(expanded));
      backSide.setAttribute('aria-hidden', String(!expanded));
      reveal.setAttribute('aria-expanded', String(expanded));
      reveal.textContent =
        document.documentElement.lang === 'es'
          ? expanded
            ? 'Ocultar respuesta'
            : 'Revelar respuesta'
          : expanded
            ? 'Hide answer'
            : 'Reveal answer';
      icon.textContent = iconForQuestion();
      answerIcon.textContent = icon.textContent;
    };
    syncCard();
    new globalThis.MutationObserver(syncCard).observe(answer, {
      attributes: true,
      attributeFilter: ['hidden'],
    });
    new globalThis.MutationObserver(syncCard).observe(front, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    face.addEventListener('click', (event) => {
      if (event.target instanceof globalThis.Element && event.target.closest('button')) return;
      reveal.click();
    });

    const previous = deck.querySelector('.flashcard-prev, [id$="-card-prev"], [data-act="prev"]');
    const next = deck.querySelector('.flashcard-next, [id$="-card-next"], [data-act="next"]');
    if (previous && next) {
      deck.classList.add('has-flashcard-navigation');
      const counter = deck.querySelector(
        '.flashcard-count, [id$="-card-count"], [id$="-card-counter"], .counter',
      );
      counter?.classList.add('session-flashcard-count');
      const originalRow = previous.parentElement;
      const controls = document.createElement('div');
      controls.className = 'session-flashcard-controls';
      face.before(controls);
      controls.append(previous);
      if (counter) controls.append(counter);
      controls.append(next);
      [previous, next].forEach((button, index) => {
        button.setAttribute(
          'aria-label',
          document.documentElement.lang === 'es'
            ? index === 0
              ? 'Tarjeta anterior'
              : 'Tarjeta siguiente'
            : index === 0
              ? 'Previous flashcard'
              : 'Next flashcard',
        );
        const label = document.createElement('span');
        label.className = 'sr-only';
        label.textContent = button.textContent.trim();
        button.replaceChildren(label);
        button.dataset.direction = index === 0 ? 'previous' : 'next';
      });
      if (originalRow && !originalRow.textContent.trim() && !originalRow.children.length)
        originalRow.remove();
    }
  });

  session.querySelectorAll('[data-learning-studio]').forEach((studio) => {
    const controls = [...studio.querySelectorAll('[data-mode-control]')];
    const panels = [...studio.querySelectorAll('[data-visual-panel]')];
    if (!controls.length || controls.length !== panels.length) return;
    studio.dataset.enhanced = 'true';
    studio.querySelector('[data-mode-nav]')?.setAttribute('role', 'tablist');

    const select = (selected, moveFocus) => {
      controls.forEach((control, index) => {
        const active = index === selected;
        control.setAttribute('role', 'tab');
        control.setAttribute('aria-selected', String(active));
        control.setAttribute('tabindex', active ? '0' : '-1');
        control.setAttribute('aria-controls', panels[index].id);
        control.classList.toggle('is-active', active);
        panels[index].setAttribute('role', 'tabpanel');
        panels[index].setAttribute('aria-labelledby', control.id);
        panels[index].hidden = !active;
      });
      if (moveFocus) controls[selected].focus();
    };

    controls.forEach((control, index) => {
      control.addEventListener('click', (event) => {
        event.preventDefault();
        select(index, false);
      });
      control.addEventListener('keydown', (event) => {
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % controls.length;
        else if (event.key === 'ArrowLeft') next = (index + controls.length - 1) % controls.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = controls.length - 1;
        else return;
        event.preventDefault();
        select(next, true);
      });
    });
    select(0, false);
  });

  const visualStudioWidgets = new Map();
  session.querySelectorAll('[data-studio-scope]').forEach((element) => {
    const scope = element.dataset.studioScope;
    if (!scope) return;
    if (element.matches('[data-widget]')) {
      if (!visualStudioWidgets.has(scope)) visualStudioWidgets.set(scope, []);
      visualStudioWidgets.get(scope).push(element);
      return;
    }
    const widgets = [...element.children].filter((child) => child.matches('[data-widget]'));
    if (widgets.length > 1) visualStudioWidgets.set(scope, widgets);
  });

  let visualStudioSequence = 0;
  visualStudioWidgets.forEach((widgets, scope) => {
    if (widgets.length < 2) return;
    const first = widgets[0];
    const studio = first.matches('[data-studio-scope]')
      ? document.createElement('div')
      : first.parentElement;
    if (!studio) return;

    if (studio !== first.parentElement) {
      studio.className = 'visual-learning-studio visual-learning-studio-tabs';
      studio.dataset.studioScope = scope;
      first.before(studio);
      widgets.forEach((widget) => studio.append(widget));
    } else {
      studio.classList.add('visual-learning-studio', 'visual-learning-studio-tabs');
    }

    const groupId = `visual-studio-${++visualStudioSequence}`;
    const tablist = document.createElement('div');
    tablist.className = 'visual-learning-studio-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute(
      'aria-label',
      document.documentElement.lang.startsWith('en')
        ? 'Visual learning resources'
        : 'Recursos de aprendizaje visual',
    );

    const tabs = widgets.map((widget, index) => {
      const heading = widget.querySelector(':scope > :is(h3, h4, h5, h6)');
      const english = document.documentElement.lang.startsWith('en');
      const labels = english
        ? {
            'mind-map': 'Mind map',
            flashcards: 'Flashcards',
            simulator: 'Simulator',
            'architecture-explorer': 'Explorer',
            'decision-matrix': 'Decision matrix',
          }
        : {
            'mind-map': 'Mapa mental',
            flashcards: 'Flashcards',
            simulator: 'Simulador',
            'architecture-explorer': 'Explorador',
            'decision-matrix': 'Matriz',
          };
      const headingPrefix = heading?.textContent.trim().split(':', 1)[0] ?? '';
      const shortHeading = headingPrefix
        .replace(/^\s*\d+[.)]?\s*/, '')
        .split(/\s+/)
        .slice(0, 2)
        .join(' ');
      const label =
        labels[widget.dataset.widget] ??
        (shortHeading || (english ? `Resource ${index + 1}` : `Recurso ${index + 1}`));
      const tab = document.createElement('button');
      const tabId = `${groupId}-tab-${index + 1}`;
      const panelId = widget.id || `${groupId}-panel-${index + 1}`;
      widget.id = panelId;
      tab.type = 'button';
      tab.className = 'visual-learning-studio-tab';
      tab.id = tabId;
      tab.textContent = label;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panelId);
      tab.setAttribute('aria-selected', String(index === 0));
      tab.tabIndex = index === 0 ? 0 : -1;
      widget.setAttribute('role', 'tabpanel');
      widget.setAttribute('aria-labelledby', tabId);
      widget.tabIndex = 0;
      widget.hidden = index !== 0;
      tablist.append(tab);
      return tab;
    });
    widgets[0].before(tablist);

    const selectTab = (selected, moveFocus = false) => {
      tabs.forEach((tab, index) => {
        const active = index === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        widgets[index].hidden = !active;
      });
      if (moveFocus) tabs[selected].focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(index));
    });
    tablist.addEventListener('keydown', (event) => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(next, true);
    });
  });

  const areaTabLabels = document.documentElement.lang.startsWith('en')
    ? {
        staff: { full: 'Staff → Principal', short: 'Staff' },
        frontend: { full: 'Frontend Platform Engineer (FPA)', short: 'FPA' },
        ai: { full: 'AI Product Engineer (AIPE)', short: 'AIPE' },
      }
    : {
        staff: { full: 'Staff → Principal', short: 'Staff' },
        frontend: { full: 'Arquitectura de Plataforma Frontend (FPA)', short: 'FPA' },
        ai: { full: 'Ingeniería de Producto con IA (AIPE)', short: 'AIPE' },
      };
  const appendAreaTab = (tablist, panel, area, idPrefix) => {
    const tab = document.createElement('button');
    const fullLabel = document.createElement('span');
    const shortLabel = document.createElement('span');
    const tabId = `${idPrefix}-${area}-tab`;
    const panelId = `${idPrefix}-${area}-panel`;
    tab.type = 'button';
    tab.className = 'professional-area-tab';
    tab.id = tabId;
    tab.setAttribute('aria-label', areaTabLabels[area].full);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    tab.setAttribute('aria-selected', 'false');
    tab.tabIndex = -1;
    fullLabel.className = 'professional-area-tab-full';
    fullLabel.textContent = areaTabLabels[area].full;
    shortLabel.className = 'professional-area-tab-short';
    shortLabel.textContent = areaTabLabels[area].short;
    tab.append(fullLabel, shortLabel);
    panel.className = 'professional-area-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;
    tablist.append(tab);
  };
  const makeProfessionalAreaGroup = (entries, anchor, idPrefix) => {
    const group = document.createElement('div');
    const tablist = document.createElement('nav');
    const panels = new Map();
    group.className = 'professional-area-tabs';
    group.dataset.professionalAreaTabs = '';
    tablist.className = 'professional-area-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute(
      'aria-label',
      document.documentElement.lang.startsWith('en') ? 'Professional areas' : 'Áreas profesionales',
    );
    tablist.hidden = true;
    for (const area of ['staff', 'frontend', 'ai']) {
      const panel = document.createElement('section');
      appendAreaTab(tablist, panel, area, idPrefix);
      panels.set(area, panel);
    }
    anchor.before(group);
    group.append(tablist);
    entries.forEach(({ area, nodes }) => {
      const panel = panels.get(area);
      group.append(panel);
      panel.append(...nodes);
    });
  };

  const paragraphArea = (paragraph) => {
    const lead = paragraph.querySelector(':scope > strong:first-child')?.textContent ?? '';
    const normalized = lead
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (/^staff\s*(→|->)\s*principal\s*:/.test(normalized)) return 'staff';
    if (/^(fpa|plataforma frontend)\s*:/.test(normalized)) return 'frontend';
    if (/^(aipe|producto con ia)\s*:/.test(normalized)) return 'ai';
    return null;
  };
  const groupedParagraphs = new Set();
  let areaGroupNumber = 0;
  for (const paragraph of session.querySelectorAll('.session-source p')) {
    if (groupedParagraphs.has(paragraph) || paragraphArea(paragraph) !== 'staff') continue;
    const next = paragraph.nextElementSibling;
    const last = next?.nextElementSibling;
    if (
      !next?.matches('p') ||
      !last?.matches('p') ||
      paragraphArea(next) !== 'frontend' ||
      paragraphArea(last) !== 'ai'
    )
      continue;
    const entries = [paragraph, next, last].map((node) => ({
      area: paragraphArea(node),
      nodes: [node],
    }));
    makeProfessionalAreaGroup(entries, paragraph, `professional-area-copy-${++areaGroupNumber}`);
    entries.forEach(({ nodes }) => nodes.forEach((node) => groupedParagraphs.add(node)));
  }

  const areaTypeFromHeading = (heading) => {
    const title = heading.textContent
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (/staff.*principal/.test(title)) return 'staff';
    if (/frontend|plataforma.*frontend/.test(title)) return 'frontend';
    if (/producto.*ia|ai product|product engineering/.test(title)) return 'ai';
    return null;
  };
  const areaConceptHeadings = [
    ...session.querySelectorAll('.session-source h3, .session-source h4, .session-source h5'),
  ];
  let areaConceptGroupNumber = 0;
  for (const firstAreaHeading of areaConceptHeadings) {
    if (firstAreaHeading.closest('[data-professional-area-tabs]')) continue;
    if (
      areaTypeFromHeading(firstAreaHeading) !== 'staff' ||
      !firstAreaHeading.nextElementSibling?.matches('dl')
    )
      continue;
    const areaEntries = [
      {
        area: 'staff',
        heading: firstAreaHeading,
        definitionList: firstAreaHeading.nextElementSibling,
      },
    ];
    let next = areaEntries[0].definitionList.nextElementSibling;
    for (const area of ['frontend', 'ai']) {
      if (
        !next?.matches(firstAreaHeading.tagName.toLowerCase()) ||
        areaTypeFromHeading(next) !== area ||
        !next.nextElementSibling?.matches('dl')
      )
        break;
      areaEntries.push({ area, heading: next, definitionList: next.nextElementSibling });
      next = next.nextElementSibling.nextElementSibling;
    }
    if (areaEntries.length !== 3) continue;

    const group = document.createElement('div');
    const tablist = document.createElement('nav');
    group.className = 'professional-area-tabs';
    group.dataset.professionalAreaTabs = '';
    tablist.className = 'professional-area-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute(
      'aria-label',
      document.documentElement.lang.startsWith('en') ? 'Professional areas' : 'Áreas profesionales',
    );
    tablist.hidden = true;
    const panels = new Map();
    for (const area of ['staff', 'frontend', 'ai']) {
      const panel = document.createElement('section');
      appendAreaTab(tablist, panel, area, `professional-area-concepts-${++areaConceptGroupNumber}`);
      panels.set(area, panel);
    }
    firstAreaHeading.before(group);
    group.append(tablist);
    for (const { area, heading, definitionList } of areaEntries) {
      const panel = panels.get(area);
      group.append(panel);
      panel.append(heading, definitionList);
    }
  }

  const mobileProfessionalAreas = globalThis.matchMedia('(max-width: 59.999rem)');
  session.querySelectorAll('[data-professional-area-tabs]').forEach((group) => {
    const tablist = group.querySelector('[role="tablist"]');
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) =>
      document.getElementById(tab.getAttribute('aria-controls') ?? ''),
    );
    if (!tablist || tabs.length !== 3 || panels.some((panel) => !panel)) return;

    let selectedIndex = 0;
    const activate = (selected, moveFocus = false) => {
      selectedIndex = selected;
      tabs.forEach((tab, index) => {
        const active = index === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[index].hidden = !mobileProfessionalAreas.matches && !active;
      });
      if (moveFocus) tabs[selected].focus();
    };
    const syncLayout = () => {
      const mobile = mobileProfessionalAreas.matches;
      const focusedTab = tabs.indexOf(document.activeElement);
      const focusedPanel = panels.findIndex((panel) => panel.contains(document.activeElement));
      // Keep focused content visible when returning to desktop tabs.
      if (!mobile && focusedPanel >= 0) selectedIndex = focusedPanel;
      group.dataset.enhanced = String(!mobile);
      tablist.hidden = mobile;
      panels.forEach((panel, index) => {
        if (mobile) {
          panel.removeAttribute('role');
          panel.removeAttribute('aria-labelledby');
          panel.tabIndex = -1;
        } else {
          panel.setAttribute('role', 'tabpanel');
          panel.setAttribute('aria-labelledby', tabs[index].id);
          panel.tabIndex = 0;
        }
      });
      activate(selectedIndex);
      if (mobile && focusedTab >= 0) {
        panels[focusedTab].focus({ preventScroll: true });
      }
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
    });
    tablist.addEventListener('keydown', (event) => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(next, true);
    });
    mobileProfessionalAreas.addEventListener('change', syncLayout);
    syncLayout();
  });

  session.querySelectorAll('[data-flashcards]').forEach((deck) => {
    const cards = [...deck.querySelectorAll('[data-flashcard]')];
    const counter = deck.querySelector('[data-flashcard-count]');
    if (!cards.length) return;
    let active = 0;
    deck.dataset.enhanced = 'true';

    const flip = (card, expanded) => {
      const button = card.querySelector('[data-flash-flip]');
      card.classList.toggle('is-flipped', expanded);
      button?.setAttribute('aria-pressed', String(expanded));
      button?.setAttribute('aria-expanded', String(expanded));
      if (button)
        button.setAttribute(
          'aria-label',
          expanded ? button.dataset.hideLabel : button.dataset.revealLabel,
        );
    };
    const show = (index) => {
      active = (index + cards.length) % cards.length;
      cards.forEach((card, position) => {
        card.hidden = position !== active;
        flip(card, false);
      });
      if (counter) counter.textContent = `${active + 1} / ${cards.length}`;
    };

    deck.querySelectorAll('[data-flash-flip]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        const card = button.closest('[data-flashcard]');
        if (card) flip(card, !card.classList.contains('is-flipped'));
      });
    });
    deck.querySelector('[data-flash-prev]')?.addEventListener('click', () => show(active - 1));
    deck.querySelector('[data-flash-next]')?.addEventListener('click', () => show(active + 1));
    deck.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        show(active - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        show(active + 1);
      }
    });
    show(0);
  });

  const studioData = document.getElementById('studio-data');
  if (studioData) {
    const scopes = JSON.parse(studioData.textContent ?? '{}');
    const english = document.documentElement.lang === 'en';
    const uiText = english
      ? {
          example: 'Example',
          relation: 'Relationship',
          sharedArea: 'highlighted concepts share this area.',
          question: 'What decision or mechanism explains',
          hide: 'Hide answer',
          reveal: 'Show answer',
          consumer: 'consumer',
          consumers: 'consumers',
          knownConsumers: 'known consumer(s)',
          publicContract:
            'check the public contract and relevant tests; unregistered consumers may still exist even when n=0.',
          migration:
            'require migration or temporary compatibility. Review deployments before retiring the contract.',
          hiddenDependency: 'there is a hidden dependency: the graph of',
          graphIncomplete:
            'known consumer(s) is incomplete. Search for dynamic uses and broaden validation; actual impact is undetermined.',
          incoming: 'Incoming from',
          noConsumers: 'no consumers in this diagram',
          outgoing: 'Outgoing dependencies to',
          noOutgoing: 'no declared outgoing dependency',
          contract:
            'Contract: verify direction and public entry points; highlighted relationships are direct neighbors. Hypothetical diagram.',
          hypotheticalScores: 'Hypothetical scores (coordination, autonomy, boundaries): ',
          adjust: '. Adjust criteria and compare them with real evidence.',
          allZero:
            'All weights are zero: average and ranking are undefined. Set at least one criterion.',
          tied: 'The current weights produce a tie. Review constraints or evidence before deciding.',
          first: 'First choice under these hypothetical scores: ',
          difference: '. Difference: ',
          noProductionEvidence: '; this is not production evidence.',
          editValue: 'Edit value manually',
          visualOnly: 'Visual-only override; calculated ranking is unchanged.',
          displayedValue: 'Displayed bar value',
        }
      : {
          example: 'Ejemplo',
          relation: 'Relación',
          sharedArea: 'conceptos resaltados comparten ámbito.',
          question: '¿Qué decisión o mecanismo explica',
          hide: 'Ocultar respuesta',
          reveal: 'Mostrar respuesta',
          consumer: 'consumidor',
          consumers: 'consumidores',
          knownConsumers: 'consumidor(es) conocidos',
          publicContract:
            'comprobar contrato público y tests pertinentes; si n=0 aún puede haber consumidores no registrados.',
          migration:
            'requieren migración o compatibilidad temporal. Revisar despliegues antes de retirar el contrato.',
          hiddenDependency: 'hay una dependencia oculta: el grafo de',
          graphIncomplete:
            'consumidor(es) conocidos está incompleto. Buscar usos dinámicos y ampliar validación; impacto real indeterminado.',
          incoming: 'Entradas desde',
          noConsumers: 'sin consumidor en este esquema',
          outgoing: 'Salidas/dependencias hacia',
          noOutgoing: 'sin salida declarada',
          contract:
            'Contrato: verificar dirección y entradas públicas; relaciones resaltadas son vecinas directas. Esquema hipotético.',
          hypotheticalScores: 'Puntuaciones hipotéticas (coordinación, autonomía, límites): ',
          adjust: '. Ajusta criterios y contrasta con evidencia real.',
          allZero:
            'Todos los pesos son cero: promedio y ranking indefinidos. Define al menos un criterio.',
          tied: 'Empate con pesos actuales. Revisar restricciones o evidencia antes de decidir.',
          first: 'Primera opción bajo estas puntuaciones hipotéticas: ',
          difference: '. Diferencia ',
          noProductionEvidence: '; no es evidencia de producción.',
          editValue: 'Editar valor manualmente',
          visualOnly: 'Ajuste solo visual; la clasificación calculada no cambia.',
          displayedValue: 'Valor visual de la barra',
        };
    const setPressed = (buttons, selected, related = []) => {
      buttons.forEach((button, index) => {
        const active = index === selected;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('related', related.includes(index) && !active);
      });
    };

    for (const widget of document.querySelectorAll('[data-widget]')) {
      const data = scopes[widget.dataset.studioScope];
      if (!data) continue;
      const mode = widget.dataset.widget;
      if (mode === 'mind-map') {
        const buttons = [...widget.querySelectorAll('.node')];
        const panel = widget.querySelector('.panel');
        buttons.forEach((button, index) =>
          button.addEventListener('click', () => {
            const item = data.terms[index];
            setPressed(
              buttons,
              index,
              data.terms
                .map((_, relatedIndex) => relatedIndex)
                .filter(
                  (relatedIndex) =>
                    relatedIndex !== index && data.terms[relatedIndex].area === item.area,
                ),
            );
            panel.textContent = `${item.term}: ${item.definition}. ${uiText.example}: ${item.example}. ${uiText.relation}: ${item.area}; ${uiText.sharedArea}`;
          }),
        );
      }
      if (mode === 'flashcards') {
        let index = 0;
        let shown = false;
        const question = widget.querySelector('.question');
        const answer = widget.querySelector('.answer');
        const count = widget.querySelector('.counter');
        const flip = widget.querySelector('.flip');
        const previous = widget.querySelector('.prev');
        const next = widget.querySelector('.next');
        const render = () => {
          const item = data.terms[index];
          question.textContent = `${uiText.question} ${item.term}?`;
          answer.textContent = `${item.definition}. ${uiText.example}: ${item.example}.`;
          answer.hidden = !shown;
          count.textContent = `${index + 1} / ${data.terms.length}`;
          previous.disabled = index === 0;
          next.disabled = index === data.terms.length - 1;
          flip.textContent = shown ? uiText.hide : uiText.reveal;
          flip.setAttribute('aria-expanded', String(shown));
        };
        previous.addEventListener('click', () => {
          if (index > 0) {
            index -= 1;
            shown = false;
            render();
          }
        });
        next.addEventListener('click', () => {
          if (index < data.terms.length - 1) {
            index += 1;
            shown = false;
            render();
          }
        });
        flip.addEventListener('click', () => {
          shown = !shown;
          render();
        });
        render();
      }
      if (mode === 'simulator') {
        const range = widget.querySelector('.count');
        const scenario = widget.querySelector('.scenario');
        const result = widget.querySelector('.result');
        const target = widget.querySelector('.sim-target');
        const value = widget.querySelector('.count-value');
        const render = () => {
          const count = Number(range.value);
          const kind = scenario.value;
          value.textContent = String(count);
          target.textContent = `${count} ${count === 1 ? uiText.consumer : uiText.consumers}`;
          target.style.borderColor = kind === 'compatible' ? 'var(--line)' : 'var(--accent)';
          const label = data.scenario;
          result.textContent =
            kind === 'compatible'
              ? `${label}: ${count} ${uiText.knownConsumers}: ${uiText.publicContract}`
              : kind === 'incompatible'
                ? `${label}: ${count} ${uiText.knownConsumers} ${uiText.migration}`
                : `${label}: ${uiText.hiddenDependency} ${count} ${uiText.graphIncomplete}`;
        };
        range.addEventListener('input', render);
        scenario.addEventListener('change', render);
        render();
      }
      if (mode === 'architecture-explorer') {
        const buttons = [...widget.querySelectorAll('.arch-node')];
        const panel = widget.querySelector('.panel');
        buttons.forEach((button, index) =>
          button.addEventListener('click', () => {
            const name = data.nodes[index];
            const related = data.edges.filter((pair) => pair.includes(name));
            const indices = related
              .flat()
              .filter((item) => item !== name)
              .map((item) => data.nodes.indexOf(item));
            setPressed(buttons, index, indices);
            const outgoing = related.filter((pair) => pair[0] === name).map((pair) => pair[1]);
            const incoming = related.filter((pair) => pair[1] === name).map((pair) => pair[0]);
            panel.textContent = `${name}. ${uiText.incoming}: ${incoming.join(', ') || uiText.noConsumers}. ${uiText.outgoing}: ${outgoing.join(', ') || uiText.noOutgoing}. ${uiText.contract}`;
          }),
        );
      }
      if (mode === 'decision-matrix') {
        const inputs = [...widget.querySelectorAll('[data-weight]')];
        const bars = widget.querySelector('.bars');
        const result = widget.querySelector('.result');
        const options = data.matrix.options;
        const labels = widget.querySelectorAll('.weights label');
        labels.forEach((label, index) => {
          label.firstChild.nodeValue = `${data.matrix.criteria[index]} `;
        });
        const note = [...widget.querySelectorAll('p')].find((p) =>
          /Hipótesis de puntuación|Hypothetical scoring/.test(p.textContent),
        );
        if (note)
          note.textContent = `${uiText.hypotheticalScores}${options.map((option) => `${option.name} (${Object.values(option.s).join(', ')})`).join('; ')}${uiText.adjust}`;
        const render = () => {
          const weights = Object.fromEntries(
            inputs.map((input) => [input.dataset.weight, Number(input.value)]),
          );
          inputs.forEach((input) => {
            input.nextElementSibling.textContent = input.value;
          });
          const sum = Object.values(weights).reduce((total, weight) => total + weight, 0);
          bars.replaceChildren();
          if (sum === 0) {
            result.textContent = uiText.allZero;
            return;
          }
          const scored = options
            .map((option) => ({
              name: option.name,
              score:
                Object.keys(weights).reduce(
                  (total, key) => total + weights[key] * option.s[key],
                  0,
                ) / sum,
            }))
            .sort((first, second) => second.score - first.score);
          scored.forEach((option) => {
            const row = document.createElement('div');
            const label = document.createElement('p');
            const progress = document.createElement('progress');
            const controls = document.createElement('div');
            const toggle = document.createElement('button');
            const editor = document.createElement('input');
            const note = document.createElement('p');
            row.className = 'decision-matrix-progress-control';
            label.textContent = `${option.name} ${option.score.toFixed(2)} / 5`;
            progress.max = 5;
            progress.value = option.score;
            progress.setAttribute('aria-label', `${option.name}: ${option.score.toFixed(2)} / 5`);
            toggle.type = 'button';
            toggle.className = 'decision-matrix-progress-toggle';
            toggle.textContent = uiText.editValue;
            toggle.setAttribute('aria-expanded', 'false');
            editor.type = 'number';
            editor.min = '0';
            editor.max = '5';
            editor.step = '0.01';
            editor.value = option.score.toFixed(2);
            editor.hidden = true;
            editor.setAttribute('aria-label', `${uiText.displayedValue}: ${option.name}`);
            note.className = 'decision-matrix-manual-note';
            note.textContent = uiText.visualOnly;
            note.hidden = true;
            toggle.addEventListener('click', () => {
              editor.hidden = !editor.hidden;
              note.hidden = editor.hidden;
              toggle.setAttribute('aria-expanded', String(!editor.hidden));
              if (!editor.hidden) editor.focus();
            });
            editor.addEventListener('input', () => {
              const manual = Math.min(5, Math.max(0, Number(editor.value) || 0));
              progress.value = manual;
              progress.setAttribute(
                'aria-valuetext',
                `${manual.toFixed(2)} / 5. ${uiText.visualOnly}`,
              );
            });
            controls.append(toggle, editor, note);
            row.append(label, progress, controls);
            bars.append(row);
          });
          const tied = Math.abs(scored[0].score - scored[1].score) < 1e-9;
          result.textContent = tied
            ? uiText.tied
            : `${uiText.first}${scored[0].name}${uiText.difference}${(scored[0].score - scored[1].score).toFixed(2)}${uiText.noProductionEvidence}`;
        };
        inputs.forEach((input) => input.addEventListener('input', render));
        render();
      }
    }
  }
})();
(() => {
  if (!globalThis.location.pathname.includes('/sessions/PA-S007/')) return;
  const en = document.documentElement.lang.startsWith('en');
  const graph = (svg, names, links, selected, callback) => {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const ns = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, text) => {
      let el = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      if (text !== undefined) el.textContent = text;
      svg.appendChild(el);
      return el;
    };
    const primary = names[selected],
      neighbors = [
        names[(selected + 1) % names.length],
        names[(selected + names.length - 1) % names.length],
      ];
    const visible = [primary, ...new Set(neighbors)].slice(0, 3),
      positions = [
        [18, 10],
        [18, 90],
        [18, 170],
      ];
    for (let i = 1; i < visible.length; i++) {
      make('path', {
        d: `M160 56 L160 ${positions[i][1] - 7}`,
        stroke: 'var(--accent)',
        'stroke-width': 2,
        fill: 'none',
      });
      make(
        'text',
        { x: 180, y: positions[i][1] - 14, fill: 'var(--accent)', 'font-size': 11 },
        i === 1 ? links[0] : links[1],
      );
    }
    visible.forEach((name, i) => {
      let node = document.createElementNS(ns, 'g');
      node.setAttribute('role', 'button');
      node.setAttribute('tabindex', '0');
      node.setAttribute('aria-label', `${en ? 'Select' : 'Seleccionar'} ${name}`);
      node.setAttribute('aria-pressed', String(i === 0));
      node.setAttribute('data-node', name);
      let rect = document.createElementNS(ns, 'rect');
      let [x, y] = positions[i];
      for (let [key, val] of Object.entries({
        x,
        y,
        width: 284,
        height: 48,
        rx: 8,
        fill: i === 0 ? 'var(--accent)' : 'var(--soft)',
        stroke: 'var(--accent)',
      }))
        rect.setAttribute(key, val);
      node.appendChild(rect);
      let t = document.createElementNS(ns, 'text');
      t.setAttribute('x', '160');
      t.setAttribute('y', String(y + 30));
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', i === 0 ? 'var(--surface)' : 'var(--ink)');
      t.setAttribute('font-size', '13');
      t.textContent = name;
      if (name.length > 35) {
        t.setAttribute('textLength', '260');
        t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
      node.appendChild(t);
      svg.appendChild(node);
      node.addEventListener('click', () => callback(names.indexOf(name)));
      node.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          callback(names.indexOf(name));
          [...svg.querySelectorAll('g[data-node]')]
            .find((candidate) => candidate.getAttribute('data-node') === name)
            ?.focus?.();
        }
      });
    });
  };
  for (const root of document.querySelectorAll('[data-studio-scope]')) {
    const definitions = new Map(
      [...document.querySelectorAll('[data-concept]')].map((el) => [
        el.dataset.conceptId,
        {
          name: el.querySelector('dt')?.textContent ?? '',
          definition: el.querySelector('[data-definition]')?.textContent ?? '',
          example: el.querySelector('[data-example]')?.textContent ?? '',
        },
      ]),
    );
    const ids = [
      ...new Set(
        (root.querySelector('[data-widget="mind-map"]')?.dataset.coverage ?? '')
          .split(' ')
          .filter(Boolean),
      ),
    ];
    const items = ids.map((id) => definitions.get(id)).filter(Boolean);
    for (const w of root.querySelectorAll('[data-widget]')) {
      const kind = w.dataset.widget;
      if (kind === 'mind-map') {
        let sel = w.querySelector('select'),
          panel = w.querySelector('.panel'),
          svg = w.querySelector('svg');
        const render = () => {
          let i = Number(sel.value),
            it = items[i];
          if (!it) return;
          graph(
            svg,
            items.map((a) => a.name.replace(/:$/, '')),
            en ? ['depends on', 'relates to'] : ['depende de', 'se relaciona con'],
            i,
            (j) => {
              sel.value = String(j);
              render();
            },
          );
          panel.textContent = en
            ? `${it.name} ${it.definition} ${it.example} Relations: compare with ${items[(i + 1) % items.length].name} and ${items[(i + items.length - 1) % items.length].name}. See the chapter sources.`
            : `${it.name} ${it.definition} ${it.example} Relaciones: compara con ${items[(i + 1) % items.length].name} y ${items[(i + items.length - 1) % items.length].name}. Consulta las fuentes del capítulo.`;
        };
        sel.addEventListener('change', render);
        render();
      } else if (kind === 'flashcards') {
        let i = 0,
          open = false;
        const p = w.querySelector('.prompt'),
          answer = w.querySelector('.panel'),
          counter = w.querySelector('.counter'),
          prev = w.querySelector('.prev'),
          next = w.querySelector('.next'),
          flip = w.querySelector('.flip');
        const render = () => {
          let it = items[i];
          if (!it) return;
          counter.textContent = `${i + 1} / ${items.length}`;
          p.textContent = en
            ? `What does ${it.name} mean, and what changes in its example?`
            : `¿Qué significa ${it.name} y qué cambia en su ejemplo?`;
          answer.textContent = `${it.definition} ${it.example}`;
          answer.hidden = !open;
          flip.textContent = open
            ? en
              ? 'Hide answer'
              : 'Ocultar respuesta'
            : en
              ? 'Show answer'
              : 'Mostrar respuesta';
          flip.setAttribute('aria-expanded', String(open));
          prev.disabled = i === 0;
          next.disabled = i === items.length - 1;
        };
        prev.addEventListener('click', () => {
          i--;
          open = false;
          render();
        });
        next.addEventListener('click', () => {
          i++;
          open = false;
          render();
        });
        flip.addEventListener('click', () => {
          open = !open;
          render();
        });
        render();
      } else if (kind === 'simulator') {
        const scenario = w.querySelector('.scenario'),
          count = w.querySelector('.count'),
          panel = w.querySelector('.panel'),
          bar = w.querySelector('.mini-graph');
        function render() {
          let n = Number(count.value),
            v = scenario.value;
          let state =
            v === 'failure' ? 'error' : v === 'empty' || n === 0 ? 'sin-fuentes' : 'lista';
          panel.textContent = en
            ? `Input: ${v === 'valid' ? 'valid response' : v === 'empty' ? 'no content' : 'service unavailable'}; verified references: ${n}. Output: ${state === 'lista' ? 'ready' : state === 'sin-fuentes' ? 'no sources' : 'error'}. ${state === 'lista' ? 'The content and at least one verified citation allow the proposal to be presented, not approved.' : state === 'error' ? 'There is no usable response: the contract reports a recoverable failure.' : 'Content or evidence is missing: the suggestion cannot be presented as supported.'}`
            : `Entrada: ${v === 'valid' ? 'respuesta válida' : v === 'empty' ? 'sin contenido' : 'servicio caído'}; referencias verificadas: ${n}. Salida: ${state}. ${state === 'lista' ? 'El contenido y al menos una cita comprobada permiten presentar la propuesta, no aprobarla.' : state === 'error' ? 'No existe respuesta utilizable: el contrato informa fallo recuperable.' : 'Falta contenido o evidencia: se impide presentar una sugerencia como respaldada.'}`;
          bar.style.background = `linear-gradient(90deg,var(--accent) ${v === 'valid' ? (n / 3) * 100 : 0}%,transparent ${v === 'valid' ? (n / 3) * 100 : 0}%)`;
        }
        scenario.addEventListener('change', render);
        count.addEventListener('input', render);
        render();
      } else if (kind === 'architecture-explorer') {
        let sel = w.querySelector('select'),
          svg = w.querySelector('svg'),
          panel = w.querySelector('.panel'),
          names = [...sel.options].map((o) => o.textContent);
        const render = () => {
          let i = Number(sel.value);
          graph(
            svg,
            names,
            en ? ['requests', 'depends on'] : ['solicita', 'depende de'],
            i,
            (j) => {
              sel.value = String(j);
              render();
            },
          );
          panel.textContent = en
            ? `${names[i]}: ${i === 0 ? 'starts the request and presents a state; input: user action; output: accessible view.' : i === names.length - 1 ? 'resolves the final dependency; input: module contract; output: data or error.' : 'protects a transformation; input: previous request; output: validated state or contract.'} Directed relation: ${i < names.length - 1 ? names[i] + ' → ' + names[i + 1] : names[i] + ' receives a request from ' + names[i - 1]}. Hypothetical design.`
            : `${names[i]}: ${i === 0 ? 'inicia la solicitud y presenta un estado; entrada: acción del usuario; salida: vista accesible.' : i === names.length - 1 ? 'resuelve la dependencia final; entrada: contrato del módulo; salida: dato o error.' : 'protege una transformación; entrada: solicitud anterior; salida: estado o contrato validado.'} Relación dirigida: ${i < names.length - 1 ? names[i] + ' → ' + names[i + 1] : names[i] + ' recibe solicitud de ' + names[i - 1]}. Diseño hipotético.`;
        };
        sel.addEventListener('change', render);
        render();
      } else if (kind === 'decision-matrix') {
        let inputs = [...w.querySelectorAll('[data-weight]')],
          panel = w.querySelector('.panel'),
          bars = w.querySelector('.bars'),
          choices = [
            [en ? 'Local function' : 'Función local', [5, 2, 5]],
            [en ? 'Internal module' : 'Módulo interno', [4, 4, 4]],
            [en ? 'Published package' : 'Paquete publicado', [2, 5, 1]],
          ];
        function render() {
          let weights = inputs.map((x) => Number(x.value)),
            total = weights.reduce((a, b) => a + b, 0);
          bars.replaceChildren();
          if (total === 0) {
            panel.textContent = en
              ? 'All weights are zero: there is no ranking. Assign at least one criterion.'
              : 'Todos los pesos son cero: no existe ranking. Asigna al menos un criterio.';
            return;
          }
          let results = choices
              .map(([name, marks]) => ({
                name,
                score: marks.reduce((a, v, i) => a + v * weights[i], 0) / total,
              }))
              .sort((a, b) => b.score - a.score),
            tops = results.filter((r) => Math.abs(r.score - results[0].score) < 1e-10);
          panel.textContent = en
            ? `Weights: ${weights.join(', ')}; ranking: ${results.map((r) => r.name + ' ' + r.score.toFixed(2)).join(' > ')}. ${tops.length > 1 ? 'Tie for first place; review additional constraints.' : results[0].name + ' is the best fit under these assumptions, but the ranking is not empirical evidence.'}`
            : `Pesos: ${weights.join(', ')}; clasificación: ${results.map((r) => r.name + ' ' + r.score.toFixed(2)).join(' > ')}. ${tops.length > 1 ? 'Empate en el primer lugar; revisa restricciones adicionales.' : results[0].name + ' encaja mejor bajo estos supuestos, pero el ranking no es evidencia empírica.'}`;
          results.forEach((r) => {
            let p = document.createElement('p'),
              bar = document.createElement('progress');
            bar.max = 5;
            bar.value = r.score;
            bar.setAttribute(
              'aria-label',
              `${r.name}: ${r.score.toFixed(2)} ${en ? 'out of' : 'de'} 5`,
            );
            p.textContent = `${r.name}: ${r.score.toFixed(2)} / 5`;
            p.appendChild(bar);
            bars.appendChild(p);
          });
        }
        inputs.forEach((x) => x.addEventListener('input', render));
        render();
      }
    }
  }
})();
