    /* ------------------------------------------------------------------ *
     * Model helpers — pure, operate on ProcessOn's own JSON
     * ------------------------------------------------------------------ */

    function elementsOf(model) {
      return (model && model.diagram && model.diagram.elements && model.diagram.elements.elements) || {};
    }

    function pageOf(model) {
      const page = (model && model.diagram && model.diagram.elements && model.diagram.elements.page) || {};
      return {
        width: Number(page.width) > 0 ? Number(page.width) : 1600,
        height: Number(page.height) > 0 ? Number(page.height) : 900,
        gridSize: Number(page.gridSize) > 0 ? Number(page.gridSize) : 30,
        showGrid: page.showGrid !== false,
        backgroundColor:
          typeof page.backgroundColor === 'string' && page.backgroundColor.trim() !== ''
            ? page.backgroundColor.trim()
            : 'transparent',
      };
    }

    function isLinker(element) {
      return Boolean(element) && element.name === 'linker';
    }

    function isText(element) {
      return Boolean(element) && element.title === '文本';
    }

    /** Locked elements are skipped by canvas selection and dragging. */
    function isLocked(element) {
      return Boolean(element) && element.locked === true;
    }

    function rectOf(element) {
      const props = element.props || {};
      return {
        x: Number(props.x) || 0,
        y: Number(props.y) || 0,
        w: Math.max(1, Number(props.w) || 0),
        h: Math.max(1, Number(props.h) || 0),
      };
    }

    /* ------------------------------------------------------------------ *
     * Shape styles — one reader/writer for fill / stroke / text colour.
     * Old ProcessOn files keep whatever keys they already carry; we only
     * add `color`/`type` keys of our own when the user edits a style.
     * ------------------------------------------------------------------ */

    /**
     * Shape presets. `width`/`height` are the default drop size, `fill` marks
     * shapes that are strokes only (arrows, lines).
     */
    const SHAPE_PRESETS = {
      rectangle: { name: 'rectangle', title: '矩形', radius: 0, width: 140, height: 90 },
      roundRect: { name: 'roundRect', title: '矩形', radius: 12, width: 140, height: 90 },
      pill: { name: 'pill', title: '矩形', radius: 0, width: 160, height: 64 },
      ellipse: { name: 'ellipse', title: '椭圆', radius: 0, width: 140, height: 90 },
      circle: { name: 'circle', title: '椭圆', radius: 0, width: 110, height: 110 },
      diamond: { name: 'diamond', title: '菱形', radius: 0, width: 130, height: 100 },
      triangle: { name: 'triangle', title: '三角形', radius: 0, width: 130, height: 110 },
      rightTriangle: { name: 'rightTriangle', title: '三角形', radius: 0, width: 130, height: 110 },
      pentagon: { name: 'pentagon', title: '五边形', radius: 0, width: 120, height: 115 },
      hexagon: { name: 'hexagon', title: '六边形', radius: 0, width: 140, height: 100 },
      octagon: { name: 'octagon', title: '八边形', radius: 0, width: 120, height: 112 },
      star: { name: 'star', title: '星形', radius: 0, width: 125, height: 120 },
      note: { name: 'note', title: '便签', radius: 0, width: 130, height: 120 },
      arrow: { name: 'arrow', title: '箭头', radius: 0, width: 160, height: 28, fill: 'none' },
      straightLine: { name: 'straightLine', title: '直线', radius: 0, width: 160, height: 22, fill: 'none' },
      text: { name: 'text', title: '文本', radius: 0, width: 120, height: 40 },
    };

    const DEFAULT_STYLE = {
      fill: '#ffffff',
      stroke: '#3d3d3d',
      strokeWidth: 1.5,
      strokeStyle: 'solid',
      textColor: '#1a1a1a',
      radius: 12,
    };

    const DEFAULT_TEXT = {
      fontFamily: 'Microsoft YaHei',
      lineHeight: 1.4,
      letterSpacing: 0,
      /** ProcessOn centres text vertically by default; old files keep their own value. */
      vAlign: 'middle',
    };

    function firstColor(...values) {
      for (const value of values) {
        const text = typeof value === 'string' ? value.trim() : '';
        if (text === '' || text === 'none' || text === 'transparent') continue;
        return text;
      }
      return null;
    }

    /** Fill / stroke / text colour of one element, tolerant of old key names. */
    function readStyle(element) {
      const fillStyle = (element && element.fillStyle) || {};
      const lineStyle = (element && element.lineStyle) || {};
      const fontStyle = (element && element.fontStyle) || {};
      const path0 = element && Array.isArray(element.path) && element.path[0] ? element.path[0] : {};
      const pathFill = path0.fillStyle || {};
      const pathLine = path0.lineStyle || {};
      const fillType = String(fillStyle.type || pathFill.type || '');
      const fillColor = firstColor(fillStyle.color, fillStyle.fill, pathFill.color, pathFill.fill);
      const textKind = Boolean(element) && element.title === '文本';
      const lineWidth = Number(lineStyle.lineWidth ?? pathLine.lineWidth);
      return {
        fill: fillType === 'none' || (textKind && !fillColor) ? 'none' : fillColor || DEFAULT_STYLE.fill,
        stroke: firstColor(lineStyle.color, lineStyle.lineColor, lineStyle.strokeColor, pathLine.color, pathLine.lineColor, pathLine.stroke) || DEFAULT_STYLE.stroke,
        strokeWidth: Number.isFinite(lineWidth) ? lineWidth : DEFAULT_STYLE.strokeWidth,
        strokeStyle: String(lineStyle.style || lineStyle.lineStyle || pathLine.style || 'solid') === 'dashed' ? 'dashed' : 'solid',
        textColor: firstColor(fontStyle.color, fontStyle.fontColor, fontStyle.fill) || DEFAULT_STYLE.textColor,
        radius: Number((element && element.props && element.props.radius)) || DEFAULT_STYLE.radius,
        fontFamily: typeof fontStyle.fontFamily === 'string' && fontStyle.fontFamily !== '' ? fontStyle.fontFamily : DEFAULT_TEXT.fontFamily,
        bold: Boolean(fontStyle.bold),
        italic: Boolean(fontStyle.italic),
        underline: Boolean(fontStyle.underline),
        strikethrough: Boolean(fontStyle.strikethrough),
        lineHeight: Number(fontStyle.lineHeight) > 0 ? Number(fontStyle.lineHeight) : DEFAULT_TEXT.lineHeight,
        letterSpacing: Number.isFinite(Number(fontStyle.letterSpacing)) ? Number(fontStyle.letterSpacing) : DEFAULT_TEXT.letterSpacing,
        vAlign: ['top', 'middle', 'bottom'].includes(fontStyle.vAlign) ? fontStyle.vAlign : DEFAULT_TEXT.vAlign,
        textBackground: firstColor(fontStyle.background, fontStyle.backgroundColor) || 'none',
      };
    }

    /** Apply a style patch; keeps `path[0]` in sync like ProcessOn does. */
    function applyStylePatch(element, patch) {
      const next = { ...element };
      const fillStyle = { ...(element.fillStyle || {}) };
      const lineStyle = { ...(element.lineStyle || {}) };
      const fontStyle = { ...(element.fontStyle || {}) };
      const props = { ...(element.props || {}) };

      if ('fill' in patch) {
        if (patch.fill === 'none') {
          fillStyle.type = 'none';
          delete fillStyle.color;
          delete fillStyle.fill;
        } else {
          fillStyle.type = 'solid';
          fillStyle.color = patch.fill;
          delete fillStyle.fill;
        }
      }
      if ('stroke' in patch) {
        lineStyle.color = patch.stroke;
        delete lineStyle.lineColor;
      }
      if ('strokeWidth' in patch) lineStyle.lineWidth = Number(patch.strokeWidth);
      if ('strokeStyle' in patch) lineStyle.style = patch.strokeStyle;
      if ('textColor' in patch) fontStyle.color = patch.textColor;
      if ('textAlign' in patch) fontStyle.textAlign = patch.textAlign;
      if ('bold' in patch) fontStyle.bold = Boolean(patch.bold);
      if ('fontFamily' in patch) fontStyle.fontFamily = String(patch.fontFamily);
      if ('italic' in patch) fontStyle.italic = Boolean(patch.italic);
      if ('underline' in patch) fontStyle.underline = Boolean(patch.underline);
      if ('strikethrough' in patch) fontStyle.strikethrough = Boolean(patch.strikethrough);
      if ('lineHeight' in patch) fontStyle.lineHeight = Number(patch.lineHeight);
      if ('letterSpacing' in patch) fontStyle.letterSpacing = Number(patch.letterSpacing);
      if ('vAlign' in patch) fontStyle.vAlign = patch.vAlign;
      if ('textBackground' in patch) {
        if (patch.textBackground === 'none') delete fontStyle.background;
        else fontStyle.background = patch.textBackground;
      }
      if ('radius' in patch) props.radius = Math.max(0, Number(patch.radius) || 0);

      next.fillStyle = fillStyle;
      next.lineStyle = lineStyle;
      next.fontStyle = fontStyle;
      next.props = props;

      if (Array.isArray(element.path) && element.path.length > 0) {
        const path0 = { ...element.path[0] };
        if ('fill' in patch) {
          path0.fillStyle = { ...(path0.fillStyle || {}), type: fillStyle.type };
          if (fillStyle.color) path0.fillStyle.color = fillStyle.color;
          else delete path0.fillStyle.color;
        }
        if ('stroke' in patch || 'strokeWidth' in patch) {
          path0.lineStyle = { ...(path0.lineStyle || {}), lineWidth: lineStyle.lineWidth };
          if (lineStyle.color) path0.lineStyle.color = lineStyle.color;
        }
        next.path = [path0, ...element.path.slice(1)];
      }
      return next;
    }

    /** Vertices of a regular polygon inscribed in the width × height box. */
    function polygonPoints(sides, width, height, startAngle) {
      const points = [];
      for (let index = 0; index < sides; index += 1) {
        const angle = startAngle + (index * Math.PI * 2) / sides;
        points.push([
          width / 2 + (Math.cos(angle) * width) / 2,
          height / 2 + (Math.sin(angle) * height) / 2,
        ]);
      }
      return points;
    }

    /** Vertices of a star with `spikes` points and an inner radius ratio. */
    function starPoints(width, height, spikes, innerRatio) {
      const points = [];
      for (let index = 0; index < spikes * 2; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / spikes;
        const ratio = index % 2 === 0 ? 1 : innerRatio;
        points.push([
          width / 2 + (Math.cos(angle) * width * ratio) / 2,
          height / 2 + (Math.sin(angle) * height * ratio) / 2,
        ]);
      }
      return points;
    }

    /** Geometry primitives in local 0..width / 0..height coordinates. */
    function shapeParts(name, width, height) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      switch (name) {
        case 'ellipse':
        case 'circle':
          return [{ kind: 'ellipse' }];
        case 'roundRect':
          return [{ kind: 'rect', radius: Math.min(14, w / 2, h / 2) }];
        case 'pill':
          return [{ kind: 'rect', radius: Math.min(w, h) / 2 }];
        case 'diamond':
          return [{ kind: 'poly', points: [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]] }];
        case 'triangle':
          return [{ kind: 'poly', points: [[w / 2, 0], [w, h], [0, h]] }];
        case 'rightTriangle':
          return [{ kind: 'poly', points: [[0, 0], [w, h], [0, h]] }];
        case 'pentagon':
          return [{ kind: 'poly', points: polygonPoints(5, w, h, -Math.PI / 2) }];
        case 'hexagon':
          return [{ kind: 'poly', points: polygonPoints(6, w, h, 0) }];
        case 'octagon':
          return [{ kind: 'poly', points: polygonPoints(8, w, h, Math.PI / 8) }];
        case 'star':
          return [{ kind: 'poly', points: starPoints(w, h, 5, 0.42) }];
        case 'note': {
          const fold = Math.min(w, h) * 0.2;
          return [
            { kind: 'poly', points: [[0, 0], [w - fold, 0], [w, fold], [w, h], [0, h]] },
            { kind: 'line', x1: w - fold, y1: 0, x2: w - fold, y2: fold, thin: true },
            { kind: 'line', x1: w - fold, y1: fold, x2: w, y2: fold, thin: true },
          ];
        }
        case 'arrow': {
          // Like ProcessOn: the stroke shape follows its box — wide box draws a
          // horizontal arrow, tall box a vertical one. The head scales with the
          // line width, so a thin box gets a slim arrow.
          if (w >= h) return [{ kind: 'arrow', x1: 0, y1: h / 2, x2: w, y2: h / 2, head: 'auto' }];
          return [{ kind: 'arrow', x1: w / 2, y1: 0, x2: w / 2, y2: h, head: 'auto' }];
        }
        case 'straightLine':
          if (w >= h) return [{ kind: 'line', x1: 0, y1: h / 2, x2: w, y2: h / 2 }];
          return [{ kind: 'line', x1: w / 2, y1: 0, x2: w / 2, y2: h }];
        default:
          return [{ kind: 'rect', radius: 0 }];
      }
    }

    /**
     * Absolute geometry primitives carrying paint. One source for the canvas
     * renderer, the SVG exporter and the palette glyphs, so a shape can never
     * look different in the three places.
     */
    function shapePrimitives(name, width, height, style) {
      const strokeWidth = Math.max(0.5, style.strokeWidth);
      const inset = strokeWidth / 2;
      const innerW = Math.max(1, width - inset * 2);
      const innerH = Math.max(1, height - inset * 2);
      const dash = style.strokeStyle === 'dashed' ? `${strokeWidth * 4} ${strokeWidth * 3}` : undefined;
      const fill = style.fill === 'none' ? 'none' : style.fill;
      const out = [];
      for (const part of shapeParts(name, innerW, innerH)) {
        if (part.kind === 'ellipse') {
          out.push({
            tag: 'ellipse',
            attrs: {
              cx: inset + innerW / 2,
              cy: inset + innerH / 2,
              rx: innerW / 2,
              ry: innerH / 2,
              fill,
              stroke: style.stroke,
              strokeWidth,
              strokeDasharray: dash,
            },
          });
        } else if (part.kind === 'rect') {
          const radius = Math.max(0, Math.min(part.radius, innerW / 2, innerH / 2));
          out.push({
            tag: 'rect',
            attrs: {
              x: inset,
              y: inset,
              width: innerW,
              height: innerH,
              rx: radius,
              ry: radius,
              fill,
              stroke: style.stroke,
              strokeWidth,
              strokeDasharray: dash,
            },
          });
        } else if (part.kind === 'poly') {
          out.push({
            tag: 'polygon',
            attrs: {
              points: part.points.map((point) => `${inset + point[0]},${inset + point[1]}`).join(' '),
              fill,
              stroke: style.stroke,
              strokeWidth,
              strokeDasharray: dash,
            },
          });
        } else if (part.kind === 'line') {
          out.push({
            tag: 'line',
            attrs: {
              x1: inset + part.x1,
              y1: inset + part.y1,
              x2: inset + part.x2,
              y2: inset + part.y2,
              fill: 'none',
              stroke: style.stroke,
              strokeWidth: part.thin ? Math.max(0.5, strokeWidth * 0.7) : strokeWidth,
              strokeDasharray: dash,
              strokeLinecap: 'round',
            },
          });
        } else if (part.kind === 'arrow') {
          const dx = part.x2 - part.x1;
          const dy = part.y2 - part.y1;
          const length = Math.hypot(dx, dy) || 1;
          const ux = dx / length;
          const uy = dy / length;
          const wanted = part.head === 'auto' ? Math.max(9, strokeWidth * 5.5) : part.head;
          const head = Math.min(wanted, length);
          const baseX = part.x2 - ux * head;
          const baseY = part.y2 - uy * head;
          const half = head * 0.45;
          out.push({
            tag: 'line',
            attrs: {
              x1: inset + part.x1,
              y1: inset + part.y1,
              x2: inset + baseX,
              y2: inset + baseY,
              fill: 'none',
              stroke: style.stroke,
              strokeWidth,
              strokeDasharray: dash,
              strokeLinecap: 'round',
            },
          });
          out.push({
            tag: 'polygon',
            attrs: {
              points: [
                [part.x2, part.y2],
                [baseX - uy * half, baseY + ux * half],
                [baseX + uy * half, baseY - ux * half],
              ].map((point) => `${inset + point[0]},${inset + point[1]}`).join(' '),
              fill: style.stroke,
              stroke: style.stroke,
              strokeWidth: 0,
            },
          });
        }
      }
      return out;
    }

    /** Path actions for the .posf file (geometry only, no paint). */
    function shapePath(name, width, height) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      const round = (value) => Math.round(value * 100) / 100;
      const closed = (points) => [{
        actions: [
          ...points.map(([x, y], index) => (index === 0
            ? { x: round(x), action: 'move', y: round(y) }
            : { x: round(x), action: 'line', y: round(y) })),
          { action: 'close' },
        ],
      }];
      const parts = shapeParts(name, w, h);
      const first = parts[0] || { kind: 'rect', radius: 0 };
      if (first.kind === 'poly') return closed(first.points);
      if (first.kind === 'arrow' || first.kind === 'line') {
        return [{ actions: [
          { x: round(first.x1), action: 'move', y: round(first.y1) },
          { x: round(first.x2), action: 'line', y: round(first.y2) },
        ] }];
      }
      if (first.kind === 'ellipse') {
        const k = 0.5523;
        const cx = w / 2;
        const cy = h / 2;
        const rx = w / 2;
        const ry = h / 2;
        return [{ actions: [
          { x: round(cx), action: 'move', y: 0 },
          { action: 'curve', x1: round(cx + rx * k), y1: 0, x2: w, y2: round(cy - ry * k), x: w, y: round(cy) },
          { action: 'curve', x1: w, y1: round(cy + ry * k), x2: round(cx + rx * k), y2: h, x: round(cx), y: h },
          { action: 'curve', x1: round(cx - rx * k), y1: h, x2: 0, y2: round(cy + ry * k), x: 0, y: round(cy) },
          { action: 'curve', x1: 0, y1: round(cy - ry * k), x2: round(cx - rx * k), y2: 0, x: round(cx), y: 0 },
          { action: 'close' },
        ] }];
      }
      return closed([[0, 0], [w, 0], [w, h], [0, h]]);
    }

    /** SVG geometry for one shape, already carrying fill and stroke. */
    function shapeGeometrySvg(element, rect, style) {
      const width = Math.max(1, rect.w);
      const height = Math.max(1, rect.h);
      const primitives = shapePrimitives(element.name || 'rectangle', width, height, style);
      return h('svg', {
        className: 'dsp-shape-svg',
        width,
        height,
        viewBox: `0 0 ${width} ${height}`,
        preserveAspectRatio: 'none',
      }, primitives.map((primitive, index) => h(primitive.tag, { key: index, ...primitive.attrs })));
    }

    function decodeEntities(text) {
      return String(text)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&amp;/gi, '&');
    }

    /**
     * Plain text of one element. Elements are immutable value objects (edits
     * allocate a new object), so a WeakMap keeps the regex pass off the
     * pointer-move path — the big diagram calls this for every shape on every
     * frame while dragging.
     */
    const PLAIN_TEXT_CACHE = new WeakMap();

    function plainTextOf(element) {
      if (!element || typeof element !== 'object') return '';
      const cached = PLAIN_TEXT_CACHE.get(element);
      if (cached !== undefined) return cached;
      const blocks = Array.isArray(element.textBlock) ? element.textBlock : [];
      const html = blocks.map((block) => String((block && block.text) || '')).join('');
      const text = decodeEntities(
        html
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/(div|p|li)>/gi, '\n')
          .replace(/<[^>]*>/g, ''),
      )
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+$/gm, '')
        .trim();
      PLAIN_TEXT_CACHE.set(element, text);
      return text;
    }

    function htmlOfPlainText(text) {
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
    }

    function withText(element, text) {
      const blocks = Array.isArray(element.textBlock) ? element.textBlock.slice() : [];
      const first = blocks[0] || { position: { w: 'w-20', x: 10, h: 'h', y: 0 }, text: '' };
      blocks[0] = { ...first, text: htmlOfPlainText(text) };
      return { ...element, textBlock: blocks };
    }

    /**
     * Rich text carries its own `font-size` inside inline styles; a container
     * size change would not win against them. Drop those declarations so one
     * font size applies to the whole element.
     */
    function stripInlineFontSize(blocks) {
      if (!Array.isArray(blocks)) return blocks;
      return blocks.map((block) => ({
        ...block,
        text: String((block && block.text) || '').replace(/\s*font-size\s*:\s*[^;"']+;?/gi, ''),
      }));
    }

    let idCounter = 0;
    function nextId(prefix) {
      idCounter += 1;
      return `${prefix}${Date.now().toString(36).slice(-5)}${idCounter.toString(36)}`;
    }

    function shapeElement({ x, y, w, h, zindex, text, kind, size, shape }) {
      const textKind = kind === 'text';
      const preset = SHAPE_PRESETS[shape] || SHAPE_PRESETS.rectangle;
      const width = Math.max(1, w || preset.width || 140);
      const height = Math.max(1, h || preset.height || 90);
      return {
        parent: '',
        link: '',
        shapeStyle: { alpha: 1 },
        textBlock: [{ position: { w: 'w-20', x: 10, h: 'h', y: 0 }, text: text || '' }],
        anchors: [
          { x: 'w/2', y: '0' },
          { x: 'w/2', y: 'h' },
          { x: '0', y: 'h/2' },
          { x: 'w', y: 'h/2' },
        ],
        title: textKind ? '文本' : preset.title,
        fontStyle: { textAlign: 'center', vAlign: 'middle', size: Number(size) > 0 ? Number(size) : 12 },
        dataAttributes: [],
        props: { zindex, w: width, x, h: height, y, angle: 0, ...(preset.radius > 0 ? { radius: preset.radius } : {}) },
        path: shapePath(textKind ? 'rectangle' : preset.name, width, height),
        lineStyle: { lineWidth: textKind ? 0 : 1.5 },
        children: [],
        resizeDir: ['tl', 'tr', 'br', 'bl', 'l', 't', 'r', 'b'],
        name: textKind ? 'text' : preset.name,
        fillStyle: textKind || preset.fill === 'none' ? { type: 'none' } : {},
        theme: {},
        id: nextId('ps'),
        attribute: {},
        category: 'basic',
        locked: false,
        group: '',
      };
    }

    function linkerElement(from, to, zindex) {
      return {
        textBlock: [],
        points: [
          { x: from.x, y: from.y },
          { x: to.x, y: to.y },
        ],
        dataAttributes: [],
        props: { zindex },
        linkerType: 'broken',
        lineStyle: { lineWidth: 1.5 },
        name: 'linker',
        from: { x: from.x, y: from.y, angle: 0, id: from.id || '' },
        to: { x: to.x, y: to.y, angle: 0, id: to.id || '' },
        id: nextId('ln'),
        text: '',
        locked: false,
        group: '',
      };
    }

    function nextZindex(elements) {
      let max = 0;
      for (const key of Object.keys(elements)) {
        const value = Number((elements[key].props || {}).zindex) || 0;
        if (value > max) max = value;
      }
      return max + 1;
    }

    /** Nearest point on the rectangle's border from `towards`. */
    function edgePoint(rect, towards) {
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      const dx = towards.x - cx;
      const dy = towards.y - cy;
      if (dx === 0 && dy === 0) return { x: cx, y: rect.y };
      const scaleX = dx === 0 ? Infinity : rect.w / 2 / Math.abs(dx);
      const scaleY = dy === 0 ? Infinity : rect.h / 2 / Math.abs(dy);
      const scale = Math.min(scaleX, scaleY);
      return { x: cx + dx * scale, y: cy + dy * scale };
    }

    function boundsOf(elements) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const key of Object.keys(elements)) {
        const element = elements[key];
        if (!element || isLinker(element)) continue;
        const rect = rectOf(element);
        if (rect.w <= 1 && rect.h <= 1) continue;
        minX = Math.min(minX, rect.x);
        minY = Math.min(minY, rect.y);
        maxX = Math.max(maxX, rect.x + rect.w);
        maxY = Math.max(maxY, rect.y + rect.h);
      }
      if (!Number.isFinite(minX)) return null;
      return { minX, minY, maxX, maxY };
    }

    /**
     * Re-anchor linkers attached to the given shapes after a move or resize.
     * ProcessOn stores orthogonal routes as several points; moving only the
     * end point would turn the route into a diagonal, so the adjacent bend
     * moves by the same delta.
     */
    function reroute(elements, movedIds) {
      if (movedIds.size === 0) return elements;
      let changed = false;
      const next = { ...elements };
      for (const key of Object.keys(elements)) {
        const linker = elements[key];
        if (!isLinker(linker) || !Array.isArray(linker.points) || linker.points.length < 2) continue;
        const fromId = linker.from && linker.from.id;
        const toId = linker.to && linker.to.id;
        const fromShape = fromId ? elements[fromId] : null;
        const toShape = toId ? elements[toId] : null;
        const points = linker.points.map((point) => ({ ...point }));
        const last = points.length - 1;
        let fromDelta = null;
        let toDelta = null;
        if (fromId && movedIds.has(fromId) && fromShape && !isLinker(fromShape)) {
          const anchor = edgePoint(rectOf(fromShape), points[last]);
          fromDelta = { x: anchor.x - points[0].x, y: anchor.y - points[0].y };
          points[0] = anchor;
          if (points.length > 2) {
            points[1] = { x: points[1].x + fromDelta.x, y: points[1].y + fromDelta.y };
          }
        }
        if (toId && movedIds.has(toId) && toShape && !isLinker(toShape)) {
          const anchor = edgePoint(rectOf(toShape), points[0]);
          toDelta = { x: anchor.x - points[last].x, y: anchor.y - points[last].y };
          points[last] = anchor;
          if (points.length > 2) {
            points[last - 1] = { x: points[last - 1].x + toDelta.x, y: points[last - 1].y + toDelta.y };
          }
        }
        if (!fromDelta && !toDelta) continue;
        next[key] = {
          ...linker,
          points,
          from: fromDelta ? { ...linker.from, x: linker.from.x + fromDelta.x, y: linker.from.y + fromDelta.y } : linker.from,
          to: toDelta ? { ...linker.to, x: linker.to.x + toDelta.x, y: linker.to.y + toDelta.y } : linker.to,
        };
        changed = true;
      }
      return changed ? next : elements;
    }

    function dropLinkersTo(elements, removedIds) {
      const next = {};
      for (const key of Object.keys(elements)) {
        const element = elements[key];
        if (isLinker(element) && ((element.from && removedIds.has(element.from.id)) || (element.to && removedIds.has(element.to.id)))) {
          continue;
        }
        next[key] = element;
      }
      return next;
    }

    function fileNameOf(path) {
      const parts = String(path || '').split(/[\\/]/);
      return parts[parts.length - 1] || path;
    }

    function dirNameOf(path) {
      const match = String(path || '').match(/^(.*)[\\/][^\\/]+$/);
      return match ? match[1] : '';
    }

    /** Join a folder and a bare file name using the separator that folder uses. */
    function joinPath(dir, name) {
      const folder = String(dir || '').replace(/[\\/]+$/, '');
      if (!folder) return String(name || '');
      const separator = folder.includes('\\') ? '\\' : '/';
      return `${folder}${separator}${String(name || '').replace(/^[\\/]+/, '')}`;
    }

    /** `a.posf` exports as `a.png`, never `a.posf.png`. */
    function exportName(path, extension) {
      const name = fileNameOf(path) || 'topology';
      const base = name.replace(/\.(posf|pos)$/i, '') || 'topology';
      return `${base}.${extension}`;
    }

    /** Fullwidth punctuation and stray quotes arrive when a path is pasted. */
    function normalizePathInput(input) {
      let value = String(input || '').replace(/[\u3000]/g, ' ').trim();
      value = value.replace(/^[\s"'“”‘’`]+/, '').replace(/[\s"'“”‘’`]+$/, '');
      value = value.replace(/：/g, ':').replace(/／/g, '/').replace(/＼/g, '\\');
      return value.trim();
    }

    function isAbsolutePath(value) {
      return /^[A-Za-z]:[\\/]/.test(value) || /^\\\\/.test(value) || value.startsWith('//');
    }

    function isDiagramPath(value) {
      return /\.(posf|pos)$/i.test(value);
    }

    async function requestJson(url, options) {
      const response = await fetch(url, { headers: { accept: 'application/json' }, ...options });
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        /* non-JSON body */
      }
      if (!response.ok) throw new Error((payload && payload.error) || `${response.status} ${response.statusText}`);
      return payload;
    }
