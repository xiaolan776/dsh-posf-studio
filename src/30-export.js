    /* ------------------------------------------------------------------ *
     * Export — PNG (plain text) and SVG (HTML layout via foreignObject)
     * ------------------------------------------------------------------ */

    function escapeXml(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    const SVG_ATTR_NAMES = {
      strokeWidth: 'stroke-width',
      strokeDasharray: 'stroke-dasharray',
      strokeLinecap: 'stroke-linecap',
    };

    /** One geometry primitive as an SVG element string, shifted by `offset`. */
    function primitiveToSvg(primitive, offset) {
      const dx = offset ? offset.x : 0;
      const dy = offset ? offset.y : 0;
      const attrs = [];
      for (const [key, raw] of Object.entries(primitive.attrs)) {
        if (raw === undefined || raw === null) continue;
        let value = raw;
        if (typeof value === 'number') {
          if (key === 'x' || key === 'x1' || key === 'x2' || key === 'cx') value += dx;
          else if (key === 'y' || key === 'y1' || key === 'y2' || key === 'cy') value += dy;
          value = Math.round(value * 100) / 100;
        } else if (key === 'points' && (dx || dy)) {
          value = String(raw)
            .split(' ')
            .map((pair) => pair.split(',').map((number, index) => Math.round((Number(number) + (index === 0 ? dx : dy)) * 100) / 100).join(','))
            .join(' ');
        }
        const name = SVG_ATTR_NAMES[key] || key;
        attrs.push(`${name}="${typeof value === 'number' ? value : escapeXml(String(value))}"`);
      }
      return `<${primitive.tag} ${attrs.join(' ')}/>`;
    }

    /** Resolved page paper colour for exports (a transparent page exports white). */
    function paperColor(page) {
      return page.backgroundColor === 'transparent' ? '#ffffff' : page.backgroundColor;
    }

    /** Grid lines for exporters, capped so a huge page cannot freeze the tab. */
    function gridSegments(page) {
      if (!page.showGrid || !(page.gridSize >= 4)) return { xs: [], ys: [] };
      const xs = [];
      const ys = [];
      for (let x = page.gridSize; x < page.width && xs.length < 4000; x += page.gridSize) xs.push(x);
      for (let y = page.gridSize; y < page.height && ys.length < 4000; y += page.gridSize) ys.push(y);
      return { xs, ys };
    }

    function buildSvg(model) {
      const page = pageOf(model);
      const elements = elementsOf(model);
      const parts = [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}">`,
        `<rect width="${page.width}" height="${page.height}" fill="${escapeXml(paperColor(page))}"/>`,
      ];
      const grid = gridSegments(page);
      if (grid.xs.length + grid.ys.length > 0) {
        const lines = [];
        for (const x of grid.xs) {
          const major = Math.round(x / page.gridSize) % 5 === 0;
          lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${page.height}" stroke="${major ? '#d8d8d8' : '#ededed'}" stroke-width="1"/>`);
        }
        for (const y of grid.ys) {
          const major = Math.round(y / page.gridSize) % 5 === 0;
          lines.push(`<line x1="0" y1="${y}" x2="${page.width}" y2="${y}" stroke="${major ? '#d8d8d8' : '#ededed'}" stroke-width="1"/>`);
        }
        parts.push(lines.join('\n'));
      }
      for (const key of Object.keys(elements)) {
        const element = elements[key];
        const look = readStyle(element);
        if (isLinker(element)) {
          const points = Array.isArray(element.points) ? element.points : [];
          if (points.length >= 2) {
            const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${Number(point.x).toFixed(2)},${Number(point.y).toFixed(2)}`).join(' ');
            const width = look.strokeWidth > 0 ? look.strokeWidth : 1.5;
            const dashed = look.strokeStyle === 'dashed' ? ` stroke-dasharray="${width * 4} ${width * 3}"` : '';
            parts.push(`<path d="${path}" fill="none" stroke="${escapeXml(look.stroke)}" stroke-width="${width}"${dashed} stroke-linecap="round" stroke-linejoin="round"/>`);
          }
          continue;
        }
        const rect = rectOf(element);
        const blocks = Array.isArray(element.textBlock) ? element.textBlock : [];
        const html = blocks.map((block) => String((block && block.text) || '')).join('');
        const fontSize = Number((element.fontStyle || {}).size) || 12;
        const textKind = isText(element);
        if (!textKind) {
          const offset = { x: rect.x, y: rect.y };
          for (const primitive of shapePrimitives(element.name || 'rectangle', rect.w, rect.h, look)) {
            parts.push(primitiveToSvg(primitive, offset));
          }
        }
        if (html.trim()) {
          const justify = look.vAlign === 'middle' ? 'center' : look.vAlign === 'bottom' ? 'flex-end' : 'flex-start';
          const decoration = [look.underline ? 'underline' : '', look.strikethrough ? 'line-through' : '']
            .filter(Boolean)
            .join(' ');
          const spacing = look.letterSpacing ? `${(fontSize * look.letterSpacing) / 100}px` : 'normal';
          const innerStyle = `word-break:break-all;overflow:hidden;${look.textBackground === 'none' ? '' : `background:${escapeXml(look.textBackground)};`}`;
          parts.push(
            `<foreignObject x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" style="overflow:hidden">` +
              `<div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;box-sizing:border-box;padding:${look.vAlign === 'top' ? '4px' : '0'} ${rect.w < 40 ? 10 : 6}px 0;display:flex;flex-direction:column;justify-content:${justify};` +
              `font-family:'${escapeXml(look.fontFamily)}',Arial,sans-serif;font-size:${fontSize}px;line-height:${look.lineHeight};letter-spacing:${spacing};` +
              `font-weight:${look.bold ? 700 : 400};font-style:${look.italic ? 'italic' : 'normal'};` +
              `${decoration ? `text-decoration:${decoration};` : ''}text-align:${(element.fontStyle || {}).textAlign || 'center'};color:${escapeXml(look.textColor)};` +
              `word-break:break-all;overflow:hidden;"><span style="${innerStyle}">${html}</span></div>` +
              `</foreignObject>`,
          );
        }
      }
      parts.push('</svg>');
      return parts.join('\n');
    }

    function buildPng(model) {
      const page = pageOf(model);
      const elements = elementsOf(model);
      const canvas = document.createElement('canvas');
      const scale = Math.min(2, Math.max(0.25, 2400 / Math.max(page.width, page.height)));
      canvas.width = Math.round(page.width * scale);
      canvas.height = Math.round(page.height * scale);
      const ctx2d = canvas.getContext('2d');
      ctx2d.fillStyle = paperColor(page);
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);
      ctx2d.scale(scale, scale);

      const grid = gridSegments(page);
      if (grid.xs.length + grid.ys.length > 0) {
        ctx2d.lineWidth = 1;
        for (let index = 0; index < grid.xs.length; index += 1) {
          const x = grid.xs[index];
          ctx2d.strokeStyle = Math.round(x / page.gridSize) % 5 === 0 ? '#d8d8d8' : '#ededed';
          ctx2d.beginPath();
          ctx2d.moveTo(x, 0);
          ctx2d.lineTo(x, page.height);
          ctx2d.stroke();
        }
        for (let index = 0; index < grid.ys.length; index += 1) {
          const y = grid.ys[index];
          ctx2d.strokeStyle = Math.round(y / page.gridSize) % 5 === 0 ? '#d8d8d8' : '#ededed';
          ctx2d.beginPath();
          ctx2d.moveTo(0, y);
          ctx2d.lineTo(page.width, y);
          ctx2d.stroke();
        }
      }

      for (const key of Object.keys(elements)) {
        const element = elements[key];
        const look = readStyle(element);
        if (isLinker(element)) {
          const points = Array.isArray(element.points) ? element.points : [];
          if (points.length < 2) continue;
          const width = look.strokeWidth > 0 ? look.strokeWidth : 1.5;
          ctx2d.strokeStyle = look.stroke;
          ctx2d.lineWidth = width;
          ctx2d.setLineDash(look.strokeStyle === 'dashed' ? [width * 4, width * 3] : []);
          ctx2d.beginPath();
          points.forEach((point, index) => {
            if (index === 0) ctx2d.moveTo(point.x, point.y);
            else ctx2d.lineTo(point.x, point.y);
          });
          ctx2d.stroke();
          ctx2d.setLineDash([]);
          continue;
        }
        const rect = rectOf(element);
        if (!isText(element)) {
          for (const primitive of shapePrimitives(element.name || 'rectangle', rect.w, rect.h, look)) {
            const attrs = primitive.attrs;
            ctx2d.beginPath();
            if (primitive.tag === 'ellipse') {
              ctx2d.ellipse(rect.x + attrs.cx, rect.y + attrs.cy, attrs.rx, attrs.ry, 0, 0, Math.PI * 2);
            } else if (primitive.tag === 'rect') {
              const radius = attrs.rx || 0;
              if (radius > 0 && typeof ctx2d.roundRect === 'function') {
                ctx2d.roundRect(rect.x + attrs.x, rect.y + attrs.y, attrs.width, attrs.height, radius);
              } else {
                ctx2d.rect(rect.x + attrs.x, rect.y + attrs.y, attrs.width, attrs.height);
              }
            } else if (primitive.tag === 'polygon') {
              String(attrs.points)
                .split(' ')
                .forEach((pair, index) => {
                  const [x, y] = pair.split(',').map(Number);
                  if (index === 0) ctx2d.moveTo(rect.x + x, rect.y + y);
                  else ctx2d.lineTo(rect.x + x, rect.y + y);
                });
              ctx2d.closePath();
            } else if (primitive.tag === 'line') {
              ctx2d.moveTo(rect.x + attrs.x1, rect.y + attrs.y1);
              ctx2d.lineTo(rect.x + attrs.x2, rect.y + attrs.y2);
            }
            if (primitive.tag !== 'line' && attrs.fill && attrs.fill !== 'none') {
              ctx2d.fillStyle = attrs.fill;
              ctx2d.fill();
            }
            if (attrs.stroke && attrs.strokeWidth > 0) {
              ctx2d.strokeStyle = attrs.stroke;
              ctx2d.lineWidth = attrs.strokeWidth;
              ctx2d.setLineDash(attrs.strokeDasharray ? String(attrs.strokeDasharray).split(' ').map(Number) : []);
              ctx2d.stroke();
            }
          }
          ctx2d.setLineDash([]);
        }
        const text = plainTextOf(element);
        if (!text) continue;
        const fontSize = Number((element.fontStyle || {}).size) || 12;
        const fontPrefix = `${look.italic ? 'italic ' : ''}${look.bold ? '700 ' : ''}`;
        const fontFamily = `"${look.fontFamily}", "Microsoft YaHei", Arial, sans-serif`;
        const padX = rect.w < 40 ? 10 : 6;
        const padTop = 4;
        const wrapWidth = Math.max(6, rect.w - padX * 2);
        const wrapAt = (size) => {
          ctx2d.font = `${fontPrefix}${size}px ${fontFamily}`;
          const lines = [];
          for (const paragraph of text.split('\n')) {
            let line = '';
            for (const char of paragraph) {
              const candidate = line + char;
              if (ctx2d.measureText(candidate).width > wrapWidth && line) {
                lines.push(line);
                line = char;
              } else {
                line = candidate;
              }
            }
            lines.push(line);
          }
          return lines;
        };
        // Shrink a little to fit the frame; never below 75% of the intended size,
        // so narrow columns keep their typography and just clip at the border.
        let size = fontSize;
        let lines = wrapAt(size);
        const floor = Math.max(6, Math.round(fontSize * 0.75));
        while (size > floor && lines.length * size * look.lineHeight > rect.h - padTop * 2) {
          size -= 1;
          lines = wrapAt(size);
        }
        const lineHeight = size * look.lineHeight;
        const blockHeight = lines.length * lineHeight;
        const startY = look.vAlign === 'middle'
          ? rect.y + Math.max(padTop, (rect.h - blockHeight) / 2)
          : look.vAlign === 'bottom'
            ? rect.y + Math.max(padTop, rect.h - blockHeight - padTop)
            : rect.y + padTop;
        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.rect(rect.x + 1, rect.y + 1, Math.max(1, rect.w - 2), Math.max(1, rect.h - 2));
        ctx2d.clip();
        ctx2d.font = `${fontPrefix}${size}px ${fontFamily}`;
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'top';
        // Chromium exposes letterSpacing on 2D contexts; older engines just ignore it.
        const letterSpacing = look.letterSpacing ? `${(size * look.letterSpacing) / 100}px` : '';
        if (letterSpacing !== '') {
          try {
            ctx2d.letterSpacing = letterSpacing;
          } catch {
            /* unsupported */
          }
        }
        lines.forEach((line, index) => {
          const y = startY + index * lineHeight;
          if (y + lineHeight > rect.y + rect.h) return;
          if (look.textBackground !== 'none') {
            const width = ctx2d.measureText(line).width;
            ctx2d.fillStyle = look.textBackground;
            ctx2d.fillRect(rect.x + rect.w / 2 - width / 2, y, width, size * look.lineHeight);
          }
          ctx2d.fillStyle = look.textColor;
          ctx2d.fillText(line, rect.x + rect.w / 2, y);
        });
        if (letterSpacing !== '') {
          try {
            ctx2d.letterSpacing = '0px';
          } catch {
            /* unsupported */
          }
        }
        ctx2d.restore();
      }
      return canvas.toDataURL('image/png');
    }

    function download(name, href) {
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }

    function toDataUrl(mime, text) {
      return `data:${mime};charset=utf-8,${encodeURIComponent(text)}`;
    }
