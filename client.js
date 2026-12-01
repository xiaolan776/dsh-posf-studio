/**
 * dsh-posf-studio — browser half.
 *
 * Executing this file only registers a lazy factory; the module body runs at
 * materialization, per the client module protocol. No build step: the bundle
 * hand-writes the `window.__ModuleLoader__.load({ id, factory })` envelope.
 *
 * Contributions:
 *   sidebar.panellist — the 「拓扑」icon entry
 *   main              — the canvas page it opens (key: 'posf-studio')
 *
 * The canvas edits ProcessOn's own JSON: rectangles, text elements and
 * linkers, exactly the three kinds the exported diagrams contain. Everything
 * is read from and written through the host half's HTTP routes under
 * `/posf-studio`; styles use host theme tokens only and are rendered inside
 * the tree, so light/dark follow the app and unmounting removes them.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-posf-studio',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const PREFIX = '/posf-studio';
    const LAST_PATH_KEY = 'dsposf-last-path';
    const HISTORY_MAX = 20;
    const MIN_SIZE = 8;
    const DEFAULT_W = 130;
    const DEFAULT_H = 90;

    /* ------------------------------------------------------------------ *
     * Strings
     * ------------------------------------------------------------------ */

    const STRINGS = {
      zh: {
        label: '拓扑',
        title: 'POSF 绘图台',
        subtitle: 'ProcessOn 拓扑图',
        open: '打开',
        openPlaceholder: '文件绝对路径，例如 F:\\cyg\\MP\\xxx.posf',
        browse: '浏览目录',
        save: '保存',
        saveAs: '另存为',
        saveAsPlaceholder: '另存为 .posf / .pos 的绝对路径',
        saveAsConfirm: '保存',
        cancel: '取消',
        newCanvas: '新建',
        undo: '撤销',
        redo: '重做',
        fit: '适应窗口',
        exportPng: '导出 PNG',
        exportSvg: '导出 SVG',
        tools: '工具',
        toolSelect: '选择',
        toolRect: '矩形',
        toolText: '文本',
        toolLine: '连线',
        toolPoly: '折线',
        snap: '吸附网格',
        elements: '元素',
        noModel: '还没有打开文件',
        emptyHint: '在顶部填写 .posf 路径后点「打开」，或点「浏览目录」选 F:\\cyg\\MP 这类文件夹。',
        properties: '属性',
        nothingSelected: '未选中元素',
        textContent: '文字',
        textHint: '编辑会转成纯文本（换行保留），原图的字号/下标等富文本格式在保存后不再保留。',
        position: '位置',
        size: '尺寸',
        x: 'X',
        y: 'Y',
        width: '宽',
        height: '高',
        delete: '删除',
        toFront: '置顶',
        counts: '图形 {shapes} · 连线 {lines}',
        saved: '已保存 {path}（{format}，{bytes} 字节）',
        loaded: '已打开 {name}',
        failed: '失败：{message}',
        dirty: '未保存的修改',
        needPath: '先填写保存路径',
        needModel: '先打开或新建一张画布',
        selectionHint: '拖动移动，四角缩放，Delete 删除；Shift+点击加选，空白处拖出选框可多选',
        multiSelected: '已选 {count} 个元素',
        alignLeft: '左对齐',
        alignCenterX: '水平居中',
        alignRight: '右对齐',
        alignTop: '上对齐',
        alignCenterY: '垂直居中',
        alignBottom: '下对齐',
        multiHint: 'Shift+点击加选/减选，Ctrl+A 全选；对齐以选区整体边界为基准。',
        fontSize: '字号',
        fontSizeAll: '全局字号',
        apply: '应用',
        fontSizeHint: '应用到整个框，并会去掉文本框里内联的字号（原图的 10px 小字等）；Ctrl+Z 可撤销。',
        copy: '复制',
        paste: '粘贴',
        copyHint: '复制选中元素（Ctrl+C）',
        pasteHint: '粘贴（Ctrl+V）；重复粘贴会依次错开 24px',
        copied: '已复制 {count} 个元素',
        cut: '已剪切 {count} 个元素',
        pasted: '已粘贴',
        pastedText: '剪贴板内容不是图形，已作为文本粘贴',
        nothingToPaste: '剪贴板里没有可粘贴的内容',
        files: '目录中的文件',
        noFiles: '这个目录没有 .posf/.pos 文件',
        station: '工位',
        shape: '图形',
        textNode: '文本',
        line: '连线',
        points: '个节点',
        zoom: '缩放',
        zoomIn: '放大（Ctrl + +）',
        zoomOut: '缩小（Ctrl + -）',
        zoomReset: '点击恢复 100%（Ctrl + 0）',
        canvasHint: '滚轮缩放 · 空白拖动框选 · Shift+点击加选 · 空格+拖动平移',
        polyHint: '折线：逐点点击落点，Enter 或双击结束，Esc 取消；点在框上会自动吸附到边框',
        exportHint: 'PNG 使用纯文本渲染（富文本会退化），SVG 在浏览器里保留 HTML 排版。',
        needFilePath: '这是文件夹路径；请填到具体的 .posf/.pos 文件，或点「浏览目录」。',
        pathAbsolute: '路径要以盘符开头（例如 F:\\cyg\\MP\\拓扑图.posf），收到的是「{value}」。',
        discardConfirm: '当前有未保存的修改，继续会丢弃它们。要继续吗？',
        formatHint: '扩展名决定格式：.posf 是 zip 包（含 meta.json），.pos 是纯 JSON；两者都能存。',
      },
      en: {
        label: 'Topology',
        title: 'POSF studio',
        subtitle: 'ProcessOn diagrams',
        open: 'Open',
        openPlaceholder: 'Absolute path, e.g. F:\\cyg\\MP\\diagram.posf',
        browse: 'Browse folder',
        save: 'Save',
        saveAs: 'Save as',
        saveAsPlaceholder: 'Absolute .posf / .pos path',
        saveAsConfirm: 'Save',
        cancel: 'Cancel',
        newCanvas: 'New',
        undo: 'Undo',
        redo: 'Redo',
        fit: 'Fit',
        exportPng: 'Export PNG',
        exportSvg: 'Export SVG',
        tools: 'Tools',
        toolSelect: 'Select',
        toolRect: 'Rectangle',
        toolText: 'Text',
        toolLine: 'Connector',
        toolPoly: 'Polyline',
        snap: 'Snap to grid',
        elements: 'Elements',
        noModel: 'No file open',
        emptyHint: 'Paste a .posf path above and press Open, or browse a folder.',
        properties: 'Properties',
        nothingSelected: 'Nothing selected',
        textContent: 'Text',
        textHint: 'Editing becomes plain text (line breaks kept); rich formatting such as font size and subscripts is not preserved after saving.',
        position: 'Position',
        size: 'Size',
        x: 'X',
        y: 'Y',
        width: 'W',
        height: 'H',
        delete: 'Delete',
        toFront: 'Bring to front',
        counts: '{shapes} shapes · {lines} connectors',
        saved: 'Saved {path} ({format}, {bytes} bytes)',
        loaded: 'Opened {name}',
        failed: 'Failed: {message}',
        dirty: 'Unsaved changes',
        needPath: 'Enter a save path first',
        needModel: 'Open or create a canvas first',
        selectionHint: 'Drag to move, corners to resize, Delete to remove; Shift+click adds, drag empty space to marquee-select',
        multiSelected: '{count} elements selected',
        alignLeft: 'Align left',
        alignCenterX: 'Center horizontally',
        alignRight: 'Align right',
        alignTop: 'Align top',
        alignCenterY: 'Center vertically',
        alignBottom: 'Align bottom',
        multiHint: 'Shift+click adds or removes, Ctrl+A selects all; alignment uses the selection bounding box.',
        fontSize: 'Font size',
        fontSizeAll: 'Global font size',
        apply: 'Apply',
        fontSizeHint: 'Applies to the whole element and strips inline sizes such as the 10px lines in the source; Ctrl+Z undoes it.',
        copy: 'Copy',
        paste: 'Paste',
        copyHint: 'Copy the selection (Ctrl+C)',
        pasteHint: 'Paste (Ctrl+V); repeated pastes cascade by 24px',
        copied: 'Copied {count} elements',
        cut: 'Cut {count} elements',
        pasted: 'Pasted',
        pastedText: 'Clipboard held no shapes, so it was pasted as text',
        nothingToPaste: 'Nothing to paste',
        files: 'Files in folder',
        noFiles: 'No .posf/.pos files here',
        station: 'Station',
        shape: 'Shape',
        textNode: 'Text',
        line: 'Connector',
        points: 'points',
        zoom: 'Zoom',
        zoomIn: 'Zoom in (Ctrl + +)',
        zoomOut: 'Zoom out (Ctrl + -)',
        zoomReset: 'Reset to 100% (Ctrl + 0)',
        canvasHint: 'Wheel to zoom · drag empty space to marquee · Shift+click adds · Space+drag pans',
        polyHint: 'Polyline: click each vertex, Enter or double-click to finish, Esc cancels; clicking a box snaps to its edge',
        exportHint: 'PNG renders plain text (rich formatting degrades); SVG keeps HTML layout in browsers.',
        needFilePath: 'That looks like a folder path. Point to a .posf/.pos file, or use Browse folder.',
        pathAbsolute: 'Use an absolute path such as F:\\cyg\\MP\\diagram.posf; received "{value}".',
        discardConfirm: 'There are unsaved changes. Continue and discard them?',
        formatHint: 'The extension decides the format: .posf is a zip with meta.json, .pos is plain JSON. Both save.',
      },
    };

    function makeTranslator(ctx) {
      let id = 'zh';
      try {
        const snapshot = ctx.get?.('locale')?.getLocale?.();
        const candidate = snapshot && (snapshot.id || snapshot.locale);
        if (typeof candidate === 'string' && candidate.toLowerCase().startsWith('en')) id = 'en';
      } catch {
        /* keep the default */
      }
      const table = STRINGS[id] ?? STRINGS.zh;
      return (key, values) => {
        const template = table[key] ?? STRINGS.zh[key] ?? key;
        if (!values) return template;
        return template.replace(/\{(\w+)\}/g, (_match, name) => String(values[name] ?? ''));
      };
    }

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
      };
    }

    function isLinker(element) {
      return Boolean(element) && element.name === 'linker';
    }

    function isText(element) {
      return Boolean(element) && element.title === '文本';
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

    function decodeEntities(text) {
      return String(text)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&amp;/gi, '&');
    }

    function plainTextOf(element) {
      const blocks = Array.isArray(element.textBlock) ? element.textBlock : [];
      const html = blocks.map((block) => String((block && block.text) || '')).join('');
      return decodeEntities(
        html
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/(div|p|li)>/gi, '\n')
          .replace(/<[^>]*>/g, ''),
      )
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+$/gm, '')
        .trim();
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

    function shapeElement({ x, y, w, h, zindex, text, kind, size }) {
      const textKind = kind === 'text';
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
        title: textKind ? '文本' : '矩形',
        fontStyle: { textAlign: 'center', vAlign: 'top', size: Number(size) > 0 ? Number(size) : 12 },
        dataAttributes: [],
        props: { zindex, w, x, h, y, angle: 0 },
        path: [
          {
            actions: [
              { x: '0', action: 'move', y: '0' },
              { x: 'w', action: 'line', y: '0' },
              { x: 'w', action: 'line', y: 'h' },
              { x: '0', action: 'line', y: 'h' },
              { action: 'close' },
            ],
          },
        ],
        lineStyle: { lineWidth: textKind ? 0 : 1.5 },
        children: [],
        resizeDir: ['tl', 'tr', 'br', 'bl', 'l', 't', 'r', 'b'],
        name: 'rectangle',
        fillStyle: {},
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

    function buildSvg(model) {
      const page = pageOf(model);
      const elements = elementsOf(model);
      const parts = [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}">`,
        `<rect width="${page.width}" height="${page.height}" fill="#ffffff"/>`,
      ];
      for (const key of Object.keys(elements)) {
        const element = elements[key];
        if (isLinker(element)) {
          const points = Array.isArray(element.points) ? element.points : [];
          if (points.length >= 2) {
            const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${Number(point.x).toFixed(2)},${Number(point.y).toFixed(2)}`).join(' ');
            const width = Number((element.lineStyle || {}).lineWidth) || 1.5;
            parts.push(`<path d="${path}" fill="none" stroke="#3d3d3d" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
          }
          continue;
        }
        const rect = rectOf(element);
        const blocks = Array.isArray(element.textBlock) ? element.textBlock : [];
        const html = blocks.map((block) => String((block && block.text) || '')).join('');
        const fontSize = Number((element.fontStyle || {}).size) || 12;
        if (!isText(element)) {
          parts.push(`<rect x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" fill="#ffffff" stroke="#3d3d3d" stroke-width="1"/>`);
        }
        if (html.trim()) {
          parts.push(
            `<foreignObject x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" style="overflow:hidden">` +
              `<div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;box-sizing:border-box;padding:4px ${rect.w < 40 ? 10 : 6}px 0;` +
              `font-family:'Microsoft YaHei',Arial,sans-serif;font-size:${fontSize}px;line-height:1.4;text-align:center;color:#1a1a1a;` +
              `word-break:break-all;overflow:hidden;">${html}</div>` +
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
      const scale = Math.min(2, Math.max(1, 2400 / Math.max(page.width, page.height)));
      canvas.width = Math.round(page.width * scale);
      canvas.height = Math.round(page.height * scale);
      const ctx2d = canvas.getContext('2d');
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);
      ctx2d.scale(scale, scale);

      for (const key of Object.keys(elements)) {
        const element = elements[key];
        if (isLinker(element)) {
          const points = Array.isArray(element.points) ? element.points : [];
          if (points.length < 2) continue;
          ctx2d.strokeStyle = '#3d3d3d';
          ctx2d.lineWidth = Number((element.lineStyle || {}).lineWidth) || 1.5;
          ctx2d.beginPath();
          points.forEach((point, index) => {
            if (index === 0) ctx2d.moveTo(point.x, point.y);
            else ctx2d.lineTo(point.x, point.y);
          });
          ctx2d.stroke();
          continue;
        }
        const rect = rectOf(element);
        if (!isText(element)) {
          ctx2d.fillStyle = '#ffffff';
          ctx2d.fillRect(rect.x, rect.y, rect.w, rect.h);
          ctx2d.strokeStyle = '#3d3d3d';
          ctx2d.lineWidth = 1;
          ctx2d.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
        }
        const text = plainTextOf(element);
        if (!text) continue;
        const fontSize = Number((element.fontStyle || {}).size) || 12;
        const padX = rect.w < 40 ? 10 : 6;
        const padTop = 4;
        const wrapWidth = Math.max(6, rect.w - padX * 2);
        const wrapAt = (size) => {
          ctx2d.font = `${size}px "Microsoft YaHei", Arial, sans-serif`;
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
        while (size > floor && lines.length * size * 1.4 > rect.h - padTop * 2) {
          size -= 1;
          lines = wrapAt(size);
        }
        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.rect(rect.x + 1, rect.y + 1, Math.max(1, rect.w - 2), Math.max(1, rect.h - 2));
        ctx2d.clip();
        ctx2d.fillStyle = '#1a1a1a';
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'top';
        const lineHeight = size * 1.4;
        lines.forEach((line, index) => {
          const y = rect.y + padTop + index * lineHeight;
          if (y + lineHeight > rect.y + rect.h) return;
          ctx2d.fillText(line, rect.x + rect.w / 2, y);
        });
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

    /* ------------------------------------------------------------------ *
     * Page
     * ------------------------------------------------------------------ */

    function StudioPage(props) {
      const t = props.t;
      const [model, setModel] = useState(null);
      const [path, setPath] = useState(() => {
        try {
          return window.localStorage?.getItem(LAST_PATH_KEY) || '';
        } catch {
          return '';
        }
      });
      const [pathDraft, setPathDraft] = useState(path);
      const [files, setFiles] = useState([]);
      const [dir, setDir] = useState('');
      const [busy, setBusy] = useState('');
      const [message, setMessage] = useState(null);
      const [dirty, setDirty] = useState(false);
      /** Selected element ids. `setSelection` still takes one id, an array or null. */
      const [selection, setSelectionState] = useState([]);
      const setSelection = useCallback((value) => {
        setSelectionState(value == null ? [] : Array.isArray(value) ? value : [value]);
      }, []);
      const [tool, setTool] = useState('select');
      const [snap, setSnap] = useState(true);
      /** Pan and zoom stay in one state so one gesture is one pure update. */
      const [view, setView] = useState({ zoom: 0.4, pan: { x: 60, y: 60 } });
      const zoom = view.zoom;
      const pan = view.pan;
      const [history, setHistory] = useState([]);
      const [future, setFuture] = useState([]);
      const [saveAsOpen, setSaveAsOpen] = useState(false);
      const [saveAsPath, setSaveAsPath] = useState('');
      /** Font size used by the "apply to everything" control. */
      const [allFontSize, setAllFontSize] = useState(12);
      const [draft, setDraft] = useState({ from: null, cursor: null });
      /** Polyline being drawn: `{ points: [{x,y,id?}], cursor }`. */
      const [poly, setPoly] = useState(null);

      const canvasRef = useRef(null);
      const pageRef = useRef(null);
      const worldRef = useRef(null);
      const dragRef = useRef(null);
      const editRef = useRef(false);
      const textAreaRef = useRef(null);
      /** Space held: drag anywhere pans instead of selecting. */
      const spaceRef = useRef(false);
      const fontSizeInputRef = useRef(null);
      /** Internal clipboard; the same payload is mirrored to the system clipboard. */
      const clipboardRef = useRef(null);
      const clipboardTextRef = useRef('');

      const page = model ? pageOf(model) : { width: 1600, height: 900, gridSize: 30 };
      const elements = model ? elementsOf(model) : {};

      const shapes = useMemo(() => {
        const rows = [];
        for (const key of Object.keys(elements)) {
          const element = elements[key];
          if (isLinker(element)) continue;
          rows.push({ id: key, element, rect: rectOf(element), text: plainTextOf(element) });
        }
        rows.sort((left, right) => left.rect.y - right.rect.y || left.rect.x - right.rect.x);
        return rows;
      }, [elements]);

      const linkers = useMemo(() => {
        const rows = [];
        for (const key of Object.keys(elements)) {
          if (isLinker(elements[key])) rows.push({ id: key, element: elements[key] });
        }
        return rows;
      }, [elements]);

      const selectedSet = useMemo(() => new Set(selection), [selection]);
      /** The inspector only edits one element at a time. */
      const primaryId = selection.length === 1 && elements[selection[0]] ? selection[0] : null;
      const selected = primaryId ? elements[primaryId] : null;
      const selectedShapes = useMemo(
        () => selection.map((id) => elements[id]).filter((element) => element && !isLinker(element)),
        [selection, elements],
      );
      /** Common font size of the selection, or '' when they differ. */
      const selectionFontSize = useMemo(() => {
        const sizes = selection.map((id) => Number((elements[id] && elements[id].fontStyle && elements[id].fontStyle.size) || 12));
        if (sizes.length === 0) return 12;
        return sizes.every((size) => size === sizes[0]) ? sizes[0] : '';
      }, [selection, elements]);

      const notify = useCallback((text, tone) => {
        setMessage({ text, tone: tone || 'info' });
      }, []);

      useEffect(() => {
        if (!message) return undefined;
        const timer = window.setTimeout(() => setMessage(null), 5200);
        return () => window.clearTimeout(timer);
      }, [message]);

      useEffect(() => {
        const onDown = (event) => {
          if (event.code === 'Space') spaceRef.current = true;
        };
        const onUp = (event) => {
          if (event.code === 'Space') spaceRef.current = false;
        };
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        return () => {
          window.removeEventListener('keydown', onDown);
          window.removeEventListener('keyup', onUp);
        };
      }, []);

      /* ---- history ---- */

      const pushHistory = useCallback(() => {
        setHistory((previous) => (model ? [...previous.slice(-(HISTORY_MAX - 1)), model] : previous));
        setFuture([]);
      }, [model]);

      const commit = useCallback(
        (next) => {
          pushHistory();
          setModel(next);
          setDirty(true);
        },
        [pushHistory],
      );

      const undo = useCallback(() => {
        if (history.length === 0) return;
        const previous = history[history.length - 1];
        setHistory(history.slice(0, -1));
        setFuture([model, ...future].slice(0, HISTORY_MAX));
        setModel(previous);
        setDirty(true);
        setSelection(null);
      }, [history, future, model]);

      const redo = useCallback(() => {
        if (future.length === 0) return;
        const next = future[0];
        setFuture(future.slice(1));
        setHistory([...history.slice(-(HISTORY_MAX - 1)), model]);
        setModel(next);
        setDirty(true);
        setSelection(null);
      }, [future, history, model]);

      /* ---- geometry helpers ---- */

      const fitTo = useCallback((targetModel) => {
        const node = canvasRef.current;
        if (!node || !targetModel) return;
        const viewW = node.clientWidth || 900;
        const viewH = node.clientHeight || 600;
        const targetPage = pageOf(targetModel);
        const bounds = boundsOf(elementsOf(targetModel)) || {
          minX: 0,
          minY: 0,
          maxX: targetPage.width,
          maxY: targetPage.height,
        };
        const width = Math.max(120, bounds.maxX - bounds.minX);
        const height = Math.max(120, bounds.maxY - bounds.minY);
        const nextZoom = Math.min(1.6, Math.max(0.08, Math.min((viewW - 80) / width, (viewH - 80) / height)));
        setView({ zoom: nextZoom, pan: { x: 40 - bounds.minX * nextZoom, y: 40 - bounds.minY * nextZoom } });
      }, []);

      /** Zoom by `factor` keeping the point (localX, localY) anchored. */
      const zoomAt = useCallback((localX, localY, factor) => {
        setView((current) => {
          const next = Math.min(3, Math.max(0.08, current.zoom * factor));
          if (next === current.zoom) return current;
          const ratio = next / current.zoom;
          return {
            zoom: next,
            pan: {
              x: localX - (localX - current.pan.x) * ratio,
              y: localY - (localY - current.pan.y) * ratio,
            },
          };
        });
      }, []);

      /** Toolbar zoom: anchor at the middle of the viewport. */
      const zoomBy = useCallback(
        (factor) => {
          const node = canvasRef.current;
          zoomAt(node ? node.clientWidth / 2 : 400, node ? node.clientHeight / 2 : 300, factor);
        },
        [zoomAt],
      );

      const resetZoom = useCallback(() => {
        const node = canvasRef.current;
        zoomAt(
          node ? node.clientWidth / 2 : 400,
          node ? node.clientHeight / 2 : 300,
          1 / Math.max(0.08, zoom),
        );
      }, [zoom, zoomAt]);

      const loadPath = useCallback(
        async (targetPath) => {
          const target = normalizePathInput(targetPath);
          if (!target) {
            notify(t('needPath'), 'warn');
            return;
          }
          if (!isDiagramPath(target)) {
            setPathDraft(target);
            notify(t('needFilePath'), 'warn');
            return;
          }
          if (!isAbsolutePath(target)) {
            notify(t('pathAbsolute', { value: target }), 'warn');
            return;
          }
          if (dirty && typeof window.confirm === 'function' && !window.confirm(t('discardConfirm'))) return;
          setBusy('load');
          try {
            const payload = await requestJson(`${PREFIX}/load?path=${encodeURIComponent(target)}`);
            setModel(payload.model);
            setPath(payload.path);
            setPathDraft(payload.path);
            setDirty(false);
            setSelection(null);
            setHistory([]);
            setFuture([]);
            try {
              window.localStorage?.setItem(LAST_PATH_KEY, payload.path);
            } catch {
              /* storage is optional */
            }
            notify(t('loaded', { name: fileNameOf(payload.path) }), 'ok');
            fitTo(payload.model);
          } catch (error) {
            notify(t('failed', { message: error.message }), 'error');
          } finally {
            setBusy('');
          }
        },
        [fitTo, notify, t],
      );

      const browse = useCallback(
        async (targetDir) => {
          const raw = normalizePathInput(targetDir) || normalizePathInput(pathDraft);
          const folder = isDiagramPath(raw) ? dirNameOf(raw) : raw || dirNameOf(pathDraft);
          if (!folder) {
            notify(t('needPath'), 'warn');
            return;
          }
          if (!isAbsolutePath(folder)) {
            notify(t('pathAbsolute', { value: folder }), 'warn');
            return;
          }
          setBusy('browse');
          try {
            const payload = await requestJson(`${PREFIX}/browse?dir=${encodeURIComponent(folder)}`);
            setFiles(payload.files || []);
            setDir(payload.dir || folder);
          } catch (error) {
            notify(t('failed', { message: error.message }), 'error');
          } finally {
            setBusy('');
          }
        },
        [dirNameOf, notify, pathDraft, t],
      );

      const save = useCallback(
        async (targetPath) => {
          if (!model) {
            notify(t('needModel'), 'warn');
            return;
          }
          const target = normalizePathInput(targetPath) || normalizePathInput(path);
          if (!target) {
            setSaveAsPath(path || '');
            setSaveAsOpen(true);
            notify(t('needPath'), 'warn');
            return;
          }
          if (!isDiagramPath(target) || !isAbsolutePath(target)) {
            setSaveAsPath(target);
            setSaveAsOpen(true);
            notify(t('pathAbsolute', { value: target }), 'warn');
            return;
          }
          setBusy('save');
          try {
            const payload = await requestJson(`${PREFIX}/save`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ path: target, model, sourcePath: path && path !== target ? path : '' }),
            });
            setPath(payload.path);
            setPathDraft(payload.path);
            setDirty(false);
            setSaveAsOpen(false);
            try {
              window.localStorage?.setItem(LAST_PATH_KEY, payload.path);
            } catch {
              /* storage is optional */
            }
            notify(t('saved', { path: payload.path, format: payload.format, bytes: payload.bytes }), 'ok');
          } catch (error) {
            notify(t('failed', { message: error.message }), 'error');
          } finally {
            setBusy('');
          }
        },
        [model, notify, path, t],
      );

      const createBlank = useCallback(async () => {
        if (dirty && typeof window.confirm === 'function' && !window.confirm(t('discardConfirm'))) return;
        setBusy('new');
        try {
          const payload = await requestJson(`${PREFIX}/new`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ width: 1600, height: 900 }),
          });
          setModel(payload.model);
          setPath('');
          setPathDraft('');
          setDirty(true);
          setSelection(null);
          setHistory([]);
          setFuture([]);
          notify(t('newCanvas'), 'ok');
          fitTo(payload.model);
        } catch (error) {
          notify(t('failed', { message: error.message }), 'error');
        } finally {
          setBusy('');
        }
      }, [fitTo, notify, t]);

      /* ---- mutations ---- */

      const mutate = useCallback(
        (updater, options) => {
          setModel((current) => {
            if (!current) return current;
            const next = updater(current);
            return next === current ? current : next;
          });
          if (!(options && options.silent)) setDirty(true);
        },
        [],
      );

      const moveShape = useCallback(
        (id, x, y) => {
          mutate((current) => {
            const all = elementsOf(current);
            const element = all[id];
            if (!element) return current;
            const nextElements = { ...all, [id]: { ...element, props: { ...element.props, x, y } } };
            return { ...current, diagram: { ...current.diagram, elements: { ...current.diagram.elements, elements: reroute(nextElements, new Set([id])) } } };
          }, { silent: true });
        },
        [mutate],
      );

      const resizeShape = useCallback(
        (id, rect) => {
          mutate((current) => {
            const all = elementsOf(current);
            const element = all[id];
            if (!element) return current;
            const nextElements = {
              ...all,
              [id]: { ...element, props: { ...element.props, x: rect.x, y: rect.y, w: rect.w, h: rect.h } },
            };
            return { ...current, diagram: { ...current.diagram, elements: { ...current.diagram.elements, elements: reroute(nextElements, new Set([id])) } } };
          }, { silent: true });
        },
        [mutate],
      );

      const deleteSelection = useCallback(() => {
        if (selection.length === 0) return;
        const removed = new Set(selection);
        commit(
          (() => {
            const all = elementsOf(model);
            const kept = dropLinkersTo(all, removed);
            for (const id of removed) delete kept[id];
            return { ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: kept } } };
          })(),
        );
        setSelection(null);
      }, [commit, model, selection]);

      const addShape = useCallback(
        (kind, rect) => {
          if (!model) return;
          const all = elementsOf(model);
          const element = shapeElement({
            x: rect.x,
            y: rect.y,
            w: Math.max(MIN_SIZE, rect.w),
            h: Math.max(MIN_SIZE, rect.h),
            zindex: nextZindex(all),
            text: kind === 'text' ? '文本' : '设备',
            kind,
            size: Number(allFontSize) || 12,
          });
          commit({
            ...model,
            diagram: {
              ...model.diagram,
              elements: { ...model.diagram.elements, elements: { ...all, [element.id]: element } },
            },
          });
          setSelection(element.id);
          setTool('select');
        },
        [commit, model],
      );

      const addLinker = useCallback(
        (fromId, toId) => {
          if (!fromId || !toId || fromId === toId) return;
          const all = elementsOf(model);
          const fromShape = all[fromId];
          const toShape = all[toId];
          if (!fromShape || !toShape) return;
          const fromRect = rectOf(fromShape);
          const toRect = rectOf(toShape);
          const fromCenter = { x: fromRect.x + fromRect.w / 2, y: fromRect.y + fromRect.h / 2 };
          const toCenter = { x: toRect.x + toRect.w / 2, y: toRect.y + toRect.h / 2 };
          const element = linkerElement(
            { ...edgePoint(fromRect, toCenter), id: fromId },
            { ...edgePoint(toRect, fromCenter), id: toId },
            nextZindex(all),
          );
          commit({
            ...model,
            diagram: {
              ...model.diagram,
              elements: { ...model.diagram.elements, elements: { ...all, [element.id]: element } },
            },
          });
        },
        [commit, model],
      );

      /**
       * Append a vertex to the polyline being drawn. `attach` is the shape the
       * click landed on, so the finished connector keeps its endpoints wired.
       */
      const addPolyPoint = useCallback(
        (point, attach) => {
          setPoly((current) => {
            const next = current ? { ...current, points: [...current.points], cursor: point } : { points: [], cursor: point };
            const previous = next.points[next.points.length - 1];
            if (previous && Math.abs(previous.x - point.x) < 1 && Math.abs(previous.y - point.y) < 1) return next;
            next.points.push({ x: point.x, y: point.y, ...(attach ? { id: attach } : {}) });
            return next;
          });
        },
        [],
      );

      const cancelPoly = useCallback(() => setPoly(null), []);

      /** Turn the drawn polyline into a linker element with its own vertices. */
      const finishPoly = useCallback(() => {
        if (!poly || !model) {
          setPoly(null);
          return;
        }
        const points = [];
        for (const point of poly.points) {
          const previous = points[points.length - 1];
          if (previous && Math.abs(previous.x - point.x) < 4 && Math.abs(previous.y - point.y) < 4) continue;
          points.push({ x: point.x, y: point.y, ...(point.id ? { id: point.id } : {}) });
        }
        if (points.length < 2) {
          setPoly(null);
          return;
        }
        const first = points[0];
        const last = points[points.length - 1];
        const all = elementsOf(model);
        const element = linkerElement(
          { x: first.x, y: first.y, id: first.id || '' },
          { x: last.x, y: last.y, id: last.id || '' },
          nextZindex(all),
        );
        element.points = points.map((point) => ({ x: point.x, y: point.y }));
        element.linkerType = 'broken';
        commit({
          ...model,
          diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: { ...all, [element.id]: element } } },
        });
        setPoly(null);
        setSelection(element.id);
        setTool('select');
      }, [commit, model, poly]);

      const updateSelectedText = useCallback(
        (text) => {
          if (!primaryId || !model) return;
          mutate((current) => {
            const all = elementsOf(current);
            const element = all[primaryId];
            if (!element) return current;
            return {
              ...current,
              diagram: {
                ...current.diagram,
                elements: { ...current.diagram.elements, elements: { ...all, [primaryId]: withText(element, text) } },
              },
            };
          });
        },
        [model, mutate, primaryId],
      );

      const updateSelectedRect = useCallback(
        (patch) => {
          if (!primaryId || !model) return;
          const element = elements[primaryId];
          if (!element) return;
          const rect = { ...rectOf(element), ...patch };
          const clean = {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            w: Math.max(MIN_SIZE, Math.round(rect.w)),
            h: Math.max(MIN_SIZE, Math.round(rect.h)),
          };
          mutate((current) => {
            const all = elementsOf(current);
            const currentElement = all[primaryId];
            if (!currentElement) return current;
            const nextElements = {
              ...all,
              [primaryId]: { ...currentElement, props: { ...currentElement.props, ...clean } },
            };
            return {
              ...current,
              diagram: {
                ...current.diagram,
                elements: { ...current.diagram.elements, elements: reroute(nextElements, new Set([primaryId])) },
              },
            };
          });
        },
        [elements, model, mutate, primaryId],
      );

      /**
       * Copy the selection: shapes plus the connectors whose two ends are both
       * inside it. The payload also goes to the system clipboard as JSON so a
       * paste still works after a page reload, and so plain text paste can be
       * told apart from our own payload.
       */
      const copySelection = useCallback(
        (options) => {
          if (!model || selection.length === 0) return null;
          const all = elementsOf(model);
          const shapes = {};
          for (const id of selection) {
            const element = all[id];
            if (!element || isLinker(element)) continue;
            shapes[id] = JSON.parse(JSON.stringify(element));
          }
          const count = Object.keys(shapes).length;
          if (count === 0) return null;
          const linkers = [];
          for (const key of Object.keys(all)) {
            const element = all[key];
            if (!isLinker(element)) continue;
            const from = element.from && element.from.id;
            const to = element.to && element.to.id;
            if (from && to && shapes[from] && shapes[to]) linkers.push(JSON.parse(JSON.stringify(element)));
          }
          clipboardRef.current = { shapes, linkers, pastes: 0 };
          clipboardTextRef.current = JSON.stringify({ dshPosf: 1, shapes, linkers });
          try {
            const write = navigator.clipboard?.writeText?.(clipboardTextRef.current);
            if (write && typeof write.catch === 'function') write.catch(() => {});
          } catch {
            /* clipboard permission is optional */
          }
          if (!(options && options.silent)) notify(t('copied', { count }), 'ok');
          return clipboardRef.current;
        },
        [model, notify, selection, t],
      );

      /** Paste shapes with fresh ids, keeping internal connectors wired. */
      const pastePayload = useCallback(
        (payload) => {
          if (!model || !payload || !payload.shapes) return false;
          const all = elementsOf(model);
          payload.pastes = (payload.pastes || 0) + 1;
          const offset = 24 * payload.pastes;
          let zindex = nextZindex(all);
          const next = { ...all };
          const idMap = new Map();
          const created = [];
          for (const oldId of Object.keys(payload.shapes)) {
            const source = payload.shapes[oldId];
            const copy = JSON.parse(JSON.stringify(source));
            const id = nextId('cp');
            idMap.set(oldId, id);
            copy.id = id;
            copy.props = {
              ...(copy.props || {}),
              x: (Number((copy.props || {}).x) || 0) + offset,
              y: (Number((copy.props || {}).y) || 0) + offset,
              zindex,
            };
            zindex += 1;
            next[id] = copy;
            created.push(id);
          }
          for (const source of payload.linkers || []) {
            const copy = JSON.parse(JSON.stringify(source));
            const from = copy.from && copy.from.id;
            const to = copy.to && copy.to.id;
            if (!from || !to || !idMap.has(from) || !idMap.has(to)) continue;
            const id = nextId('cl');
            copy.id = id;
            copy.from = { ...copy.from, id: idMap.get(from) };
            copy.to = { ...copy.to, id: idMap.get(to) };
            copy.points = (copy.points || []).map((point) => ({ x: point.x + offset, y: point.y + offset }));
            copy.props = { ...(copy.props || {}), zindex };
            zindex += 1;
            next[id] = copy;
          }
          if (created.length === 0) return false;
          commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
          setSelection(created);
          return true;
        },
        [commit, model],
      );

      const pasteAsText = useCallback(
        (text) => {
          if (!model) return;
          const node = canvasRef.current;
          const center = node
            ? { x: (node.clientWidth / 2 - pan.x) / zoom, y: (node.clientHeight / 2 - pan.y) / zoom }
            : { x: 80, y: 80 };
          const element = shapeElement({
            x: Math.round(center.x),
            y: Math.round(center.y),
            w: 200,
            h: 60,
            zindex: nextZindex(elementsOf(model)),
            text: htmlOfPlainText(text),
            kind: 'text',
          });
          commit({
            ...model,
            diagram: {
              ...model.diagram,
              elements: { ...model.diagram.elements, elements: { ...elementsOf(model), [element.id]: element } },
            },
          });
          setSelection(element.id);
        },
        [commit, model, pan.x, pan.y, zoom],
      );

      const pasteSelection = useCallback(async () => {
        if (!model) return;
        if (clipboardRef.current && clipboardRef.current.shapes && Object.keys(clipboardRef.current.shapes).length > 0) {
          if (pastePayload(clipboardRef.current)) notify(t('pasted'), 'ok');
          return;
        }
        let text = '';
        try {
          text = (await navigator.clipboard?.readText?.()) || '';
        } catch {
          text = '';
        }
        if (!text.trim()) {
          notify(t('nothingToPaste'), 'warn');
          return;
        }
        try {
          const parsed = JSON.parse(text);
          if (parsed && parsed.dshPosf === 1 && parsed.shapes && Object.keys(parsed.shapes).length > 0) {
            const payload = { shapes: parsed.shapes, linkers: parsed.linkers || [], pastes: 0 };
            if (pastePayload(payload)) {
              notify(t('pasted'), 'ok');
              return;
            }
          }
        } catch {
          /* not our payload: fall through to plain text */
        }
        pasteAsText(text);
        notify(t('pastedText'), 'ok');
      }, [model, notify, pasteAsText, pastePayload, t]);

      const cutSelection = useCallback(() => {
        const payload = copySelection({ silent: true });
        if (payload) {
          deleteSelection();
          notify(t('cut', { count: Object.keys(payload.shapes).length }), 'ok');
        }
      }, [copySelection, deleteSelection, notify, t]);

      /** Set one font size on the given elements and flatten inline sizes. */
      const applyFontSize = useCallback(
        (ids, size) => {
          if (!model || !Number.isFinite(Number(size)) || Number(size) <= 0) return;
          const clamped = Math.min(200, Math.max(4, Math.round(Number(size))));
          const all = elementsOf(model);
          const next = { ...all };
          let changed = false;
          for (const id of ids) {
            const element = next[id];
            if (!element || isLinker(element)) continue;
            next[id] = {
              ...element,
              fontStyle: { ...(element.fontStyle || {}), size: clamped },
              textBlock: stripInlineFontSize(element.textBlock),
            };
            changed = true;
          }
          if (!changed) return;
          commit({
            ...model,
            diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } },
          });
        },
        [commit, model],
      );

      /** Move the whole selection by a world-space delta, in one update. */
      const moveSelection = useCallback(
        (origins, dx, dy) => {
          mutate((current) => {
            const all = elementsOf(current);
            const nextElements = { ...all };
            const moved = new Set();
            for (const origin of origins) {
              const element = all[origin.id];
              if (!element) continue;
              nextElements[origin.id] = {
                ...element,
                props: { ...element.props, x: origin.x + dx, y: origin.y + dy },
              };
              moved.add(origin.id);
            }
            if (moved.size === 0) return current;
            return {
              ...current,
              diagram: {
                ...current.diagram,
                elements: { ...current.diagram.elements, elements: reroute(nextElements, moved) },
              },
            };
          }, { silent: true });
        },
        [mutate],
      );

      /** Align the selection inside its own bounding box. */
      const alignSelection = useCallback(
        (axis, mode) => {
          if (selection.length < 2 || !model) return;
          const all = elementsOf(model);
          const rects = selection
            .map((id) => (all[id] && !isLinker(all[id]) ? { id, rect: rectOf(all[id]) } : null))
            .filter(Boolean);
          if (rects.length < 2) return;
          const minX = Math.min(...rects.map((row) => row.rect.x));
          const maxX = Math.max(...rects.map((row) => row.rect.x + row.rect.w));
          const minY = Math.min(...rects.map((row) => row.rect.y));
          const maxY = Math.max(...rects.map((row) => row.rect.y + row.rect.h));
          commit({
            ...model,
            diagram: {
              ...model.diagram,
              elements: {
                ...model.diagram.elements,
                elements: (() => {
                  const next = { ...all };
                  for (const row of rects) {
                    const element = next[row.id];
                    const props = { ...element.props };
                    if (axis === 'x') {
                      if (mode === 'start') props.x = minX;
                      else if (mode === 'end') props.x = maxX - row.rect.w;
                      else props.x = (minX + maxX) / 2 - row.rect.w / 2;
                    } else if (mode === 'start') props.y = minY;
                    else if (mode === 'end') props.y = maxY - row.rect.h;
                    else props.y = (minY + maxY) / 2 - row.rect.h / 2;
                    next[row.id] = { ...element, props };
                  }
                  return next;
                })(),
              },
            },
          });
        },
        [commit, model, selection],
      );

      const bringToFront = useCallback(() => {
        if (selection.length === 0 || !model) return;
        const all = elementsOf(model);
        let zindex = nextZindex(all);
        const next = { ...all };
        for (const id of selection) {
          const element = next[id];
          if (!element) continue;
          next[id] = { ...element, props: { ...element.props, zindex } };
          zindex += 1;
        }
        commit({
          ...model,
          diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } },
        });
      }, [commit, model, selection]);

      /* ---- pointer interaction ---- */

      const pointToWorld = useCallback(
        (clientX, clientY) => {
          const node = canvasRef.current;
          if (!node) return { x: 0, y: 0 };
          const rect = node.getBoundingClientRect();
          return { x: (clientX - rect.left - pan.x) / zoom, y: (clientY - rect.top - pan.y) / zoom };
        },
        [pan.x, pan.y, zoom],
      );

      const snapValue = useCallback(
        (value) => (snap ? Math.round(value / page.gridSize) * page.gridSize : Math.round(value)),
        [page.gridSize, snap],
      );

      const onCanvasPointerDown = useCallback(
        (event) => {
          if (event.button !== 0 && event.button !== 1) return;
          const node = canvasRef.current;
          if (!node) return;
          const world = pointToWorld(event.clientX, event.clientY);
          if (event.button === 0 && (tool === 'rect' || tool === 'text')) {
            dragRef.current = { mode: 'draw', start: world, current: world };
            node.setPointerCapture(event.pointerId);
            setDraft({ mode: 'draw', from: world, cursor: world });
            return;
          }
          if (event.button === 0 && tool === 'poly') {
            addPolyPoint({ x: snapValue(world.x), y: snapValue(world.y) });
            return;
          }
          const additive = event.shiftKey || event.metaKey || event.ctrlKey;
          if (event.button === 1 || spaceRef.current) {
            dragRef.current = { mode: 'pan', startClient: { x: event.clientX, y: event.clientY }, startPan: { ...pan } };
            node.setPointerCapture(event.pointerId);
            return;
          }
          if (tool === 'select') {
            dragRef.current = { mode: 'marquee', start: world, current: world, additive, base: selection };
            node.setPointerCapture(event.pointerId);
            setDraft({ mode: 'marquee', from: world, cursor: world });
            if (!additive) setSelection(null);
            return;
          }
          dragRef.current = { mode: 'pan', startClient: { x: event.clientX, y: event.clientY }, startPan: { ...pan } };
          node.setPointerCapture(event.pointerId);
        },
        [addPolyPoint, pan, pointToWorld, selection, snapValue, tool],
      );

      const onShapePointerDown = useCallback(
        (event, id) => {
          if (event.button !== 0) return;
          const node = canvasRef.current;
          const element = elements[id];
          if (!element) return;
          if (tool === 'poly') {
            event.stopPropagation();
            const anchor = edgePoint(rectOf(element), pointToWorld(event.clientX, event.clientY));
            addPolyPoint({ x: snapValue(anchor.x), y: snapValue(anchor.y) }, id);
            return;
          }
          if (tool === 'line') {
            event.stopPropagation();
            dragRef.current = { mode: 'link', fromId: id };
            if (node) node.setPointerCapture(event.pointerId);
            const anchor = edgePoint(rectOf(element), pointToWorld(event.clientX, event.clientY));
            setDraft({ mode: 'link', from: anchor, cursor: anchor });
            return;
          }
          if (tool !== 'select' || spaceRef.current) return;
          event.stopPropagation();
          const additive = event.shiftKey || event.metaKey || event.ctrlKey;
          let next = selection;
          if (additive) {
            next = selection.includes(id) ? selection.filter((entry) => entry !== id) : [...selection, id];
            setSelection(next);
            if (!next.includes(id)) return;
          } else if (!selection.includes(id)) {
            next = [id];
            setSelection(next);
          }
          const origins = next
            .map((entry) => {
              const target = elements[entry];
              if (!target || isLinker(target)) return null;
              const rect = rectOf(target);
              return { id: entry, x: rect.x, y: rect.y };
            })
            .filter(Boolean);
          dragRef.current = {
            mode: 'move',
            start: pointToWorld(event.clientX, event.clientY),
            origins,
            moved: false,
          };
          if (node) node.setPointerCapture(event.pointerId);
        },
        [addPolyPoint, elements, pointToWorld, selection, snapValue, tool],
      );

      const onHandlePointerDown = useCallback(
        (event, id, corner) => {
          if (event.button !== 0) return;
          event.stopPropagation();
          const node = canvasRef.current;
          const element = elements[id];
          if (!element || !node) return;
          node.setPointerCapture(event.pointerId);
          setSelection(id);
          dragRef.current = {
            mode: 'resize',
            id,
            corner,
            moved: false,
            start: pointToWorld(event.clientX, event.clientY),
            origin: rectOf(element),
          };
        },
        [elements, pointToWorld],
      );

      const onCanvasPointerMove = useCallback(
        (event) => {
          const drag = dragRef.current;
          if (!drag) {
            if (poly) {
              const point = pointToWorld(event.clientX, event.clientY);
              setPoly((current) => (current ? { ...current, cursor: point } : current));
            }
            return;
          }
          if (drag.mode === 'pan') {
            setView((current) => ({
              ...current,
              pan: {
                x: drag.startPan.x + (event.clientX - drag.startClient.x),
                y: drag.startPan.y + (event.clientY - drag.startClient.y),
              },
            }));
            return;
          }
          const world = pointToWorld(event.clientX, event.clientY);
          if (drag.mode === 'draw') {
            drag.current = world;
            setDraft({ mode: 'draw', from: drag.start, cursor: world });
            return;
          }
          if (drag.mode === 'link') {
            setDraft((previous) => (previous ? { ...previous, cursor: world } : { mode: 'link', from: world, cursor: world }));
            return;
          }
          if (drag.mode === 'marquee') {
            drag.current = world;
            setDraft({ mode: 'marquee', from: drag.start, cursor: world });
            return;
          }
          if (drag.mode === 'move') {
            const dx = world.x - drag.start.x;
            const dy = world.y - drag.start.y;
            if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 1) return;
            if (!drag.moved) {
              drag.moved = true;
              setDirty(true);
              pushHistory();
            }
            const anchor = drag.origins[0];
            if (!anchor) return;
            const snappedX = snap ? snapValue(anchor.x + dx) - anchor.x : Math.round(dx);
            const snappedY = snap ? snapValue(anchor.y + dy) - anchor.y : Math.round(dy);
            moveSelection(drag.origins, snappedX, snappedY);
            return;
          }
          if (drag.mode === 'resize') {
            const dx = world.x - drag.start.x;
            const dy = world.y - drag.start.y;
            if (!drag.moved) {
              if (Math.abs(dx) + Math.abs(dy) < 1) return;
              drag.moved = true;
              setDirty(true);
              pushHistory();
            }
            const origin = drag.origin;
            let x = origin.x;
            let y = origin.y;
            let w = origin.w;
            let h = origin.h;
            if (drag.corner.includes('w')) {
              x = origin.x + dx;
              w = origin.w - dx;
            }
            if (drag.corner.includes('e')) {
              w = origin.w + dx;
            }
            if (drag.corner.includes('n')) {
              y = origin.y + dy;
              h = origin.h - dy;
            }
            if (drag.corner.includes('s')) {
              h = origin.h + dy;
            }
            if (w < MIN_SIZE) w = MIN_SIZE;
            if (h < MIN_SIZE) h = MIN_SIZE;
            resizeShape(drag.id, {
              x: snapValue(x),
              y: snapValue(y),
              w: Math.max(MIN_SIZE, snapValue(w)),
              h: Math.max(MIN_SIZE, snapValue(h)),
            });
          }
        },
        [moveSelection, pointToWorld, poly, pushHistory, resizeShape, snapValue],
      );

      const onCanvasPointerUp = useCallback(
        (event) => {
          const drag = dragRef.current;
          dragRef.current = null;
          setDraft({ from: null, cursor: null });
          if (!drag) return;
          if (drag.mode === 'draw') {
            const start = drag.start;
            const end = drag.current || drag.start;
            const x = Math.min(start.x, end.x);
            const y = Math.min(start.y, end.y);
            const w = Math.abs(end.x - start.x);
            const h = Math.abs(end.y - start.y);
            addShape(tool === 'text' ? 'text' : 'rect', {
              x: snapValue(x),
              y: snapValue(y),
              w: Math.max(MIN_SIZE, snapValue(w < 20 ? (tool === 'text' ? 120 : DEFAULT_W) : w)),
              h: Math.max(MIN_SIZE, snapValue(h < 12 ? (tool === 'text' ? 40 : DEFAULT_H) : h)),
            });
            return;
          }
          if (drag.mode === 'link') {
            const target = document.elementFromPoint(event.clientX, event.clientY);
            const holder = target && target.closest ? target.closest('[data-shape-id]') : null;
            const toId = holder ? holder.getAttribute('data-shape-id') : null;
            if (toId) addLinker(drag.fromId, toId);
            return;
          }
          if (drag.mode === 'marquee') {
            const start = drag.start;
            const end = drag.current || drag.start;
            const box = {
              x: Math.min(start.x, end.x),
              y: Math.min(start.y, end.y),
              w: Math.abs(end.x - start.x),
              h: Math.abs(end.y - start.y),
            };
            if (box.w < 4 && box.h < 4) return;
            const hits = [];
            for (const key of Object.keys(elements)) {
              const element = elements[key];
              if (!element || isLinker(element)) continue;
              const rect = rectOf(element);
              const overlap =
                rect.x < box.x + box.w && rect.x + rect.w > box.x && rect.y < box.y + box.h && rect.y + rect.h > box.y;
              if (overlap) hits.push(key);
            }
            const merged = drag.additive ? Array.from(new Set([...drag.base, ...hits])) : hits;
            setSelection(merged);
          }
        },
        [addLinker, addShape, elements, snapValue, tool],
      );

      /* ---- wheel: zoom with ctrl/meta, pan otherwise ---- */

      useEffect(() => {
        const node = canvasRef.current;
        if (!node) return undefined;
        const onWheel = (event) => {
          event.preventDefault();
          const rect = node.getBoundingClientRect();
          const localX = event.clientX - rect.left;
          const localY = event.clientY - rect.top;
          if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
            // Shift + wheel scrolls the canvas sideways, the usual escape hatch.
            const delta = event.deltaX !== 0 ? event.deltaX : event.deltaY;
            setView((current) => ({ ...current, pan: { x: current.pan.x - delta, y: current.pan.y } }));
            return;
          }
          // Wheel and trackpad pinch both zoom at the pointer.
          const factor = Math.exp(-event.deltaY * 0.0018);
          zoomAt(localX, localY, factor);
        };
        node.addEventListener('wheel', onWheel, { passive: false });
        return () => node.removeEventListener('wheel', onWheel);
      }, [zoomAt]);

      /* ---- keyboard ---- */

      useEffect(() => {
        const onKeyDown = (event) => {
          const page = pageRef.current;
          const target = event.target;
          const insidePage = Boolean(page && target && (page === target || page.contains(target)));
          const onBody = !target || target === document.body || target === document.documentElement;
          if (!insidePage && !onBody) return;
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
          const meta = event.ctrlKey || event.metaKey;
          if (meta && event.key.toLowerCase() === 's') {
            event.preventDefault();
            void save(path);
            return;
          }
          if (meta && event.key.toLowerCase() === 'c') {
            event.preventDefault();
            copySelection();
            return;
          }
          if (meta && event.key.toLowerCase() === 'x') {
            event.preventDefault();
            cutSelection();
            return;
          }
          if (meta && event.key.toLowerCase() === 'v') {
            event.preventDefault();
            void pasteSelection();
            return;
          }
          if (meta && event.key.toLowerCase() === 'd') {
            event.preventDefault();
            const payload = copySelection({ silent: true });
            if (payload) pastePayload(payload);
            return;
          }
          if (meta && event.key.toLowerCase() === 'z') {
            event.preventDefault();
            if (event.shiftKey) redo();
            else undo();
            return;
          }
          if (meta && event.key === '0') {
            event.preventDefault();
            resetZoom();
            return;
          }
          if (meta && (event.key === '+' || event.key === '=')) {
            event.preventDefault();
            zoomBy(1.25);
            return;
          }
          if (meta && event.key === '-') {
            event.preventDefault();
            zoomBy(1 / 1.25);
            return;
          }
          if (meta && event.key.toLowerCase() === 'a') {
            event.preventDefault();
            setSelection(
              Object.keys(elements).filter((id) => elements[id] && !isLinker(elements[id])),
            );
            return;
          }
          if (event.key === 'Delete' || event.key === 'Backspace') {
            if (selection.length > 0) {
              event.preventDefault();
              deleteSelection();
            }
            return;
          }
          if (event.key === 'Escape') {
            if (poly) {
              setPoly(null);
              return;
            }
            if (saveAsOpen) {
              setSaveAsOpen(false);
              return;
            }
            setTool('select');
            setSelection(null);
            return;
          }
          if (event.key === 'Enter' && poly) {
            event.preventDefault();
            finishPoly();
            return;
          }
          if (meta || event.altKey) return;
          if (event.key === 'v') setTool('select');
          if (event.key === 'r') setTool('rect');
          if (event.key === 't') setTool('text');
          if (event.key === 'l') setTool('line');
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [copySelection, cutSelection, deleteSelection, elements, finishPoly, pastePayload, pasteSelection, path, poly, redo, resetZoom, save, saveAsOpen, selection, undo, zoomBy]);

      /* ---- export ---- */

      const exportPng = useCallback(() => {
        if (!model) return;
        const dataUrl = buildPng(model);
        download(exportName(path, 'png'), dataUrl);
      }, [model, path]);

      const exportSvg = useCallback(() => {
        if (!model) return;
        download(exportName(path, 'svg'), toDataUrl('image/svg+xml', buildSvg(model)));
      }, [model, path]);

      /* ---- render pieces ---- */

      const selectionRect = selected && !isLinker(selected) ? rectOf(selected) : null;

      const styleTag = h('style', { dangerouslySetInnerHTML: { __html: CSS } });

      const header = h(
        'div',
        { className: 'dsp-head' },
        h('div', { className: 'dsp-brand' },
          h('span', { className: 'dsp-title' }, t('title')),
          model ? h('span', { className: 'dsp-file' }, `${fileNameOf(path) || t('newCanvas')}${dirty ? ' •' : ''}`) : null,
        ),
        h('div', { className: 'dsp-spacer' }),
        h('input', {
          className: 'dsp-input path',
          value: pathDraft,
          placeholder: t('openPlaceholder'),
          onChange: (event) => setPathDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') void loadPath(pathDraft);
          },
        }),
        h('button', { className: 'dsp-btn', disabled: busy === 'load', onClick: () => void loadPath(pathDraft) }, t('open')),
        h('button', { className: 'dsp-btn ghost', disabled: busy === 'browse', onClick: () => void browse(pathDraft) }, t('browse')),
        h('button', { className: 'dsp-btn', disabled: !model, onClick: () => { setSaveAsPath(path || ''); setSaveAsOpen(true); } }, t('saveAs')),
        h('button', { className: 'dsp-btn primary', disabled: busy === 'save' || !model, onClick: () => void save(path) }, t('save')),
        h('button', { className: 'dsp-btn ghost', onClick: () => void createBlank() }, t('newCanvas')),
      );

      const toolbar = h(
        'div',
        { className: 'dsp-tools' },
        h('div', { className: 'dsp-group' },
          ['select', 'rect', 'text', 'line', 'poly'].map((name) =>
            h(
              'button',
              {
                key: name,
                className: `dsp-tool${tool === name ? ' on' : ''}`,
                disabled: !model && name !== 'select',
                onClick: () => {
                  setTool(name);
                  if (name !== 'poly') setPoly(null);
                  if (name !== 'select') setSelection(null);
                },
                title: t(`tool${name.charAt(0).toUpperCase()}${name.slice(1)}`),
              },
              t(`tool${name.charAt(0).toUpperCase()}${name.slice(1)}`),
            ),
          ),
        ),
        h('span', { className: 'dsp-sep' }),
        h('div', { className: 'dsp-group' },
          h('button', { className: 'dsp-btn ghost', disabled: history.length === 0, onClick: undo }, t('undo')),
          h('button', { className: 'dsp-btn ghost', disabled: future.length === 0, onClick: redo }, t('redo')),
          h('button', { className: 'dsp-btn ghost', disabled: selection.length === 0, onClick: () => copySelection(), title: t('copyHint') }, t('copy')),
          h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: () => void pasteSelection(), title: t('pasteHint') }, t('paste')),
        ),
        h('label', { className: 'dsp-check' },
          h('input', { type: 'checkbox', checked: snap, onChange: (event) => setSnap(event.target.checked) }),
          t('snap'),
        ),
        h('span', { className: 'dsp-sep' }),
        h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: () => fitTo(model) }, t('fit')),
        h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: exportPng }, t('exportPng')),
        h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: exportSvg }, t('exportSvg')),
        h('div', { className: 'dsp-spacer' }),
        h('div', { className: 'dsp-group dsp-zoombar' },
          h('button', { className: 'dsp-btn ghost square', title: t('zoomOut'), onClick: () => zoomBy(1 / 1.25) }, '−'),
          h('button', { className: 'dsp-btn ghost zoomval', title: t('zoomReset'), onClick: resetZoom }, `${Math.round(zoom * 100)}%`),
          h('button', { className: 'dsp-btn ghost square', title: t('zoomIn'), onClick: () => zoomBy(1.25) }, '+'),
        ),
        model ? h('span', { className: 'dsp-counts' }, t('counts', { shapes: shapes.length, lines: linkers.length })) : null,
      );

      const fileList = h(
        'div',
        { className: 'dsp-files' },
        h('div', { className: 'dsp-colhead' }, dir ? fileNameOf(dir) || dir : t('files')),
        files.length === 0
          ? h('div', { className: 'dsp-muted pad' }, t('noFiles'))
          : files.map((file) =>
              h(
                'button',
                {
                  key: file.path,
                  className: `dsp-file-row${path === file.path ? ' on' : ''}`,
                  onClick: () => void loadPath(file.path),
                  title: file.path,
                },
                h('span', { className: 'name' }, file.name),
                h('span', { className: 'size' }, `${Math.max(1, Math.round(file.bytes / 1024))} KB`),
              ),
            ),
      );

      const treeRows = useMemo(() => {
        const rows = [];
        let index = 0;
        for (const key of Object.keys(elements)) {
          const element = elements[key];
          if (isLinker(element)) {
            index += 1;
            rows.push({ id: key, kind: 'line', label: `${t('line')} ${index}` });
            continue;
          }
          rows.push({
            id: key,
            kind: isText(element) ? 'text' : 'shape',
            label: plainTextOf(element) || element.title || key,
          });
        }
        return rows;
      }, [elements, t]);

      const tree = h(
        'div',
        { className: 'dsp-tree' },
        h('div', { className: 'dsp-colhead' }, `${t('elements')} ${treeRows.length}`),
        treeRows.length === 0
          ? h('div', { className: 'dsp-muted pad' }, model ? t('emptyHint') : t('noModel'))
          : treeRows.map((row) =>
              h(
                'button',
                {
                  key: row.id,
                  className: `dsp-tree-row${selectedSet.has(row.id) ? ' on' : ''}`,
                  onClick: (event) => {
                    if (event.shiftKey || event.metaKey || event.ctrlKey) {
                      setSelection(
                        selectedSet.has(row.id) ? selection.filter((id) => id !== row.id) : [...selection, row.id],
                      );
                      return;
                    }
                    setSelection([row.id]);
                  },
                  title: row.label,
                },
                h(
                  'span',
                  { className: `kind ${row.kind}` },
                  row.kind === 'text' ? t('textNode') : row.kind === 'line' ? t('line') : t('shape'),
                ),
                h('span', { className: 'label' }, row.label),
              ),
            ),
      );

      const numberField = (label, key, value) =>
        h(
          'label',
          { key: `${primaryId}-${key}` },
          label,
          h('input', {
            className: 'dsp-input',
            type: 'number',
            defaultValue: value,
            key: `${primaryId}-${key}-${value}`,
            onBlur: (event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next) && next !== value) updateSelectedRect({ [key]: next });
            },
            onKeyDown: (event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            },
          }),
        );

      const inspector = h(
        'div',
        { className: 'dsp-inspector' },
        h('div', { className: 'dsp-colhead' }, t('properties')),
        selection.length === 0
          ? h(
              'div',
              { className: 'dsp-fields' },
              h('div', { className: 'dsp-muted' }, t('nothingSelected')),
              h(
                'div',
                { className: 'dsp-field' },
                h('span', null, t('fontSizeAll')),
                h('div', { className: 'dsp-row' },
                  h('input', {
                    className: 'dsp-input',
                    type: 'number',
                    min: 4,
                    max: 200,
                    value: allFontSize,
                    disabled: !model,
                    onChange: (event) => setAllFontSize(event.target.value),
                    onKeyDown: (event) => {
                      if (event.key === 'Enter') {
                        applyFontSize(
                          Object.keys(elements).filter((id) => elements[id] && !isLinker(elements[id])),
                          Number(allFontSize),
                        );
                      }
                    },
                  }),
                  h('button', {
                    className: 'dsp-btn primary',
                    disabled: !model,
                    onClick: () =>
                      applyFontSize(
                        Object.keys(elements).filter((id) => elements[id] && !isLinker(elements[id])),
                        Number(allFontSize),
                      ),
                  }, t('apply')),
                ),
                h('p', { className: 'dsp-hint' }, t('fontSizeHint')),
              ),
            )
          : !selected
            ? h(
                'div',
                { className: 'dsp-fields' },
                h('div', { className: 'dsp-field' }, h('span', null, t('multiSelected', { count: selection.length }))),
                h('div', { className: 'dsp-row wrap' },
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('x', 'start') }, t('alignLeft')),
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('x', 'center') }, t('alignCenterX')),
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('x', 'end') }, t('alignRight')),
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('y', 'start') }, t('alignTop')),
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('y', 'center') }, t('alignCenterY')),
                  h('button', { className: 'dsp-btn ghost', onClick: () => alignSelection('y', 'end') }, t('alignBottom')),
                ),
                h('div', { className: 'dsp-field' },
                  h('span', null, t('fontSize')),
                  h('div', { className: 'dsp-row' },
                    h('input', {
                      className: 'dsp-input',
                      type: 'number',
                      min: 4,
                      max: 200,
                      step: 1,
                      ref: fontSizeInputRef,
                      key: `fs-multi-${selection.length}-${selectionFontSize}`,
                      defaultValue: selectionFontSize,
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') event.currentTarget.blur();
                      },
                      onBlur: (event) => {
                        const next = Number(event.target.value);
                        if (Number.isFinite(next)) applyFontSize(selection, next);
                      },
                    }),
                    h('button', { className: 'dsp-btn', onClick: () => { const next = Number(fontSizeInputRef.current ? fontSizeInputRef.current.value : selectionFontSize); if (Number.isFinite(next) && next > 0) applyFontSize(selection, next); } }, t('apply')),
                  ),
                ),
                h('div', { className: 'dsp-row' },
                  h('button', { className: 'dsp-btn', onClick: deleteSelection }, t('delete')),
                  h('button', { className: 'dsp-btn ghost', onClick: bringToFront }, t('toFront')),
                ),
                h('p', { className: 'dsp-hint' }, t('multiHint')),
              )
            : h(
              'div',
              { className: 'dsp-fields' },
              isLinker(selected)
                ? h(
                    'div',
                    { className: 'dsp-field' },
                    h('span', null, t('line')),
                    h('span', { className: 'dsp-muted' }, `${(selected.points || []).length} ${t('points')}`),
                  )
                : h(
                    'div',
                    { className: 'dsp-field full' },
                    h('span', null, t('textContent')),
                    h('textarea', {
                      ref: textAreaRef,
                      key: `text-${primaryId}`,
                      className: 'dsp-textarea',
                      defaultValue: plainTextOf(selected),
                      rows: 6,
                      onFocus: () => {
                        if (!editRef.current) {
                          editRef.current = true;
                          pushHistory();
                        }
                      },
                      onBlur: (event) => {
                        editRef.current = false;
                        if (event.target.value !== plainTextOf(selected)) updateSelectedText(event.target.value);
                      },
                    }),
                    h('p', { className: 'dsp-hint' }, t('textHint')),
                  ),
              !isLinker(selected) && selectionRect
                ? h(
                    'div',
                    { className: 'dsp-grid2' },
                    numberField(t('x'), 'x', Math.round(selectionRect.x)),
                    numberField(t('y'), 'y', Math.round(selectionRect.y)),
                    numberField(t('width'), 'w', Math.round(selectionRect.w)),
                    numberField(t('height'), 'h', Math.round(selectionRect.h)),
                  )
                : null,
              !isLinker(selected)
                ? h(
                    'div',
                    { className: 'dsp-field' },
                    h('span', null, t('fontSize')),
                    h('input', {
                      className: 'dsp-input',
                      type: 'number',
                      min: 4,
                      max: 200,
                      step: 1,
                      key: `fs-${primaryId}-${selectionFontSize}`,
                      defaultValue: selectionFontSize,
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') event.currentTarget.blur();
                      },
                      onBlur: (event) => {
                        const next = Number(event.target.value);
                        if (Number.isFinite(next) && next !== selectionFontSize) applyFontSize([primaryId], next);
                      },
                    }),
                    h('p', { className: 'dsp-hint' }, t('fontSizeHint')),
                  )
                : null,
              h('div', { className: 'dsp-row' },
                h('button', { className: 'dsp-btn', onClick: deleteSelection }, t('delete')),
                h('button', { className: 'dsp-btn ghost', onClick: bringToFront }, t('toFront')),
              ),
              h('p', { className: 'dsp-hint' }, t('selectionHint')),
            ),
      );

      const worldChildren = [];
      worldChildren.push(
        h(
          'svg',
          { key: 'linkers', className: 'dsp-linkers', width: page.width, height: page.height, viewBox: `0 0 ${page.width} ${page.height}` },
          linkers.map((row) => {
            const points = Array.isArray(row.element.points) ? row.element.points : [];
            if (points.length < 2) return null;
            return h('polyline', {
              key: row.id,
              points: points.map((point) => `${point.x},${point.y}`).join(' '),
              fill: 'none',
              stroke: '#3d3d3d',
              strokeWidth: Number((row.element.lineStyle || {}).lineWidth) || 1.5,
            });
          }),
        ),
      );

      for (const row of shapes) {
        const element = row.element;
        const html = (Array.isArray(element.textBlock) ? element.textBlock : []).map((block) => String((block && block.text) || '')).join('');
        const fontSize = Number((element.fontStyle || {}).size) || 12;
        const textKind = isText(element);
        const isSelected = selectedSet.has(row.id);
        worldChildren.push(
          h(
            'div',
            {
              key: row.id,
              'data-shape-id': row.id,
              className: `dsp-shape${textKind ? ' textonly' : ''}${isSelected ? ' on' : ''}`,
              style: {
                left: `${row.rect.x}px`,
                top: `${row.rect.y}px`,
                width: `${row.rect.w}px`,
                height: `${row.rect.h}px`,
                zIndex: Number((element.props || {}).zindex) || 0,
              },
              onPointerDown: (event) => onShapePointerDown(event, row.id),
              onDoubleClick: () => {
                setSelection(row.id);
                if (textAreaRef.current) textAreaRef.current.focus();
              },
            },
            h('div', {
              className: 'dsp-text',
              style: {
                left: `${row.rect.w < 40 ? 10 : 6}px`,
                right: `${row.rect.w < 40 ? 10 : 6}px`,
                fontSize: `${fontSize}px`,
                textAlign: (element.fontStyle || {}).textAlign || 'center',
              },
              dangerouslySetInnerHTML: { __html: html },
            }),
            isSelected && selection.length === 1
              ? ['nw', 'ne', 'se', 'sw'].map((corner) =>
                  h('span', {
                    key: corner,
                    className: `dsp-handle ${corner}`,
                    onPointerDown: (event) => onHandlePointerDown(event, row.id, corner),
                  }),
                )
              : null,
          ),
        );
      }

      if (poly && poly.points.length > 0) {
        const preview = poly.cursor ? [...poly.points, poly.cursor] : poly.points;
        worldChildren.push(
          h(
            'svg',
            {
              key: 'poly-preview',
              className: 'dsp-linkers',
              width: page.width,
              height: page.height,
              viewBox: `0 0 ${page.width} ${page.height}`,
            },
            h('polyline', {
              points: preview.map((point) => `${point.x},${point.y}`).join(' '),
              fill: 'none',
              stroke: 'var(--dsw-alias-brand-primary)',
              strokeWidth: 1.5,
              strokeDasharray: '5 3',
            }),
            poly.points.map((point, index) =>
              h('circle', {
                key: `vertex-${index}`,
                cx: point.x,
                cy: point.y,
                r: 3.2,
                fill: '#fff',
                stroke: 'var(--dsw-alias-brand-primary)',
                strokeWidth: 1.5,
              }),
            ),
          ),
        );
      }

      if (draft.from && draft.cursor) {
        if (draft.mode === 'link') {
          worldChildren.push(
            h(
              'svg',
              { key: 'draft-line', className: 'dsp-linkers', width: page.width, height: page.height, viewBox: `0 0 ${page.width} ${page.height}` },
              h('line', {
                x1: draft.from.x,
                y1: draft.from.y,
                x2: draft.cursor.x,
                y2: draft.cursor.y,
                stroke: 'var(--dsw-alias-brand-primary)',
                strokeWidth: 1.5,
                strokeDasharray: '4 3',
              }),
            ),
          );
        } else {
          const x = Math.min(draft.from.x, draft.cursor.x);
          const y = Math.min(draft.from.y, draft.cursor.y);
          const w = Math.abs(draft.cursor.x - draft.from.x);
          const hh = Math.abs(draft.cursor.y - draft.from.y);
          worldChildren.push(
            h('div', {
              key: 'draft',
              className: 'dsp-draft',
              style: { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` },
            }),
          );
        }
      }

      const canvas = h(
        'div',
        {
          ref: canvasRef,
          className: `dsp-canvas tool-${tool}`,
          onPointerDown: onCanvasPointerDown,
          onPointerMove: onCanvasPointerMove,
          onPointerUp: onCanvasPointerUp,
          onPointerCancel: onCanvasPointerUp,
          onDoubleClick: () => {
            if (poly) finishPoly();
          },
        },
        model
          ? h(
              'div',
              {
                ref: worldRef,
                className: 'dsp-world',
                style: {
                  width: `${page.width}px`,
                  height: `${page.height}px`,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  backgroundSize: `${page.gridSize * 5}px ${page.gridSize * 5}px, ${page.gridSize * 5}px ${page.gridSize * 5}px, ${page.gridSize}px ${page.gridSize}px, ${page.gridSize}px ${page.gridSize}px`,
                },
              },
              worldChildren,
            )
          : h('div', { className: 'dsp-empty' }, h('p', null, t('emptyHint'))),
        h('div', { className: 'dsp-canvas-hint' }, t(tool === 'poly' ? 'polyHint' : 'canvasHint')),
      );

      const saveAsDialog = saveAsOpen
        ? h(
            'div',
            { className: 'dsp-dialog' },
            h('div', { className: 'dsp-dialog-card' },
              h('div', { className: 'dsp-dialog-title' }, t('saveAs')),
              h('input', {
                className: 'dsp-input',
                value: saveAsPath,
                placeholder: t('saveAsPlaceholder'),
                onChange: (event) => setSaveAsPath(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') void save(saveAsPath);
                },
              }),
              h('p', { className: 'dsp-hint' }, t('formatHint')),
              h('div', { className: 'dsp-row end' },
                h('button', { className: 'dsp-btn ghost', onClick: () => setSaveAsOpen(false) }, t('cancel')),
                h('button', { className: 'dsp-btn primary', onClick: () => void save(saveAsPath) }, t('saveAsConfirm')),
              ),
            ),
          )
        : null;

      return h(
        'div',
        { className: 'dsp-page', ref: pageRef },
        styleTag,
        header,
        toolbar,
        h('div', { className: 'dsp-body' },
          h('div', { className: 'dsp-left' }, fileList, tree),
          canvas,
          inspector,
        ),
        message ? h('div', { className: `dsp-toast ${message.tone}` }, message.text) : null,
        saveAsDialog,
      );
    }

    /* ------------------------------------------------------------------ *
     * Styles — host theme tokens only; rendered in the tree
     * ------------------------------------------------------------------ */

    const CSS = `
.dsp-page,.dsp-page *{box-sizing:border-box}
.dsp-page{display:flex;flex-direction:column;height:100%;min-height:0;width:100%;
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);position:relative}
.dsp-head{display:flex;align-items:center;gap:8px;flex:none;padding:10px 14px;
  border-bottom:.5px solid var(--dsw-alias-border-l1);flex-wrap:nowrap}
.dsp-brand{display:flex;align-items:baseline;gap:8px;min-width:0}
.dsp-title{font-size:14px;font-weight:600;white-space:nowrap}
.dsp-file{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}
.dsp-spacer{flex:1;min-width:8px}
.dsp-input{height:28px;padding:0 8px;font:inherit;font-size:12px;border-radius:var(--dsw-radius-sm);
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);
  border:.5px solid var(--dsw-alias-border-l2);min-width:0;width:100%}
.dsp-input.path{width:min(420px,36vw);flex:0 1 auto}
.dsp-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 10px;
  font:inherit;font-size:12px;border-radius:var(--dsw-radius-sm);cursor:pointer;white-space:nowrap;flex:0 0 auto;
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);
  border:.5px solid var(--dsw-alias-border-l2)}
.dsp-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-btn:disabled{opacity:.45;cursor:default}
.dsp-btn.primary{color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-brand-primary);border-color:transparent}
.dsp-btn.ghost{background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary)}
.dsp-tools{display:flex;align-items:center;gap:8px;flex:none;padding:6px 14px;
  border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-wrap:wrap}
.dsp-group{display:flex;align-items:center;gap:4px}
.dsp-tool{height:26px;padding:0 10px;font:inherit;font-size:12px;cursor:pointer;
  color:var(--dsw-alias-label-secondary);background:transparent;border:.5px solid transparent;border-radius:var(--dsw-radius-sm)}
.dsp-tool:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-tool:disabled{opacity:.4;cursor:default}
.dsp-tool.on{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);
  border-color:var(--dsw-alias-border-l2);font-weight:600}
.dsp-sep{width:.5px;height:18px;background:var(--dsw-alias-border-l1);margin:0 4px}
.dsp-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dsp-zoom,.dsp-counts{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dsp-btn.square{width:26px;padding:0;font-size:14px;line-height:1}
.dsp-btn.zoomval{min-width:52px;padding:0 6px;font-variant-numeric:tabular-nums}
.dsp-body{display:flex;flex:1;min-height:0;min-width:0}
.dsp-left{width:230px;flex:none;display:flex;flex-direction:column;min-height:0;
  border-right:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.dsp-files{flex:none;max-height:38%;min-height:0;overflow:auto;display:flex;flex-direction:column;
  border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dsp-tree{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}
.dsp-colhead{flex:none;padding:8px 12px;font-size:11px;font-weight:600;letter-spacing:.4px;
  color:var(--dsw-alias-label-secondary);border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dsp-files .dsp-colhead{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsp-muted{color:var(--dsw-alias-label-secondary);font-size:12px}
.dsp-muted.pad{padding:10px 12px;line-height:1.6}
.dsp-file-row,.dsp-tree-row{display:flex;align-items:center;gap:8px;width:100%;text-align:left;
  padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;color:var(--dsw-alias-label-primary);
  background:transparent;border:0;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dsp-file-row:hover,.dsp-tree-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-file-row.on,.dsp-tree-row.on{background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover))}
.dsp-file-row .name,.dsp-tree-row .label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsp-file-row .size{font-size:10px;color:var(--dsw-alias-label-secondary)}
.dsp-tree-row .kind{flex:none;font-size:9px;padding:1px 5px;border-radius:999px;
  border:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}
.dsp-canvas{flex:1;min-width:0;position:relative;overflow:hidden;cursor:default;user-select:none;touch-action:none;
  background-color:var(--dsw-alias-bg-base);
  background-image:radial-gradient(circle at 1px 1px,var(--dsw-alias-border-l1) 1px,transparent 1.2px);
  background-size:22px 22px;background-position:0 0}
.dsp-canvas.tool-select{cursor:grab}
.dsp-canvas.tool-rect,.dsp-canvas.tool-text{cursor:crosshair}
.dsp-canvas.tool-line{cursor:cell}
.dsp-world{position:absolute;left:0;top:0;transform-origin:0 0;background-color:#fff;
  box-shadow:0 0 0 1px rgba(15,23,42,.14),0 10px 30px rgba(0,0,0,.16);
  background-image:linear-gradient(to right,rgba(15,23,42,.16) 1px,transparent 1px),
    linear-gradient(to bottom,rgba(15,23,42,.16) 1px,transparent 1px),
    linear-gradient(to right,rgba(15,23,42,.07) 1px,transparent 1px),
    linear-gradient(to bottom,rgba(15,23,42,.07) 1px,transparent 1px)}
.dsp-canvas-hint{position:absolute;left:12px;bottom:10px;padding:4px 9px;border-radius:999px;
  font-size:10px;line-height:1.6;pointer-events:none;white-space:nowrap;
  color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);
  border:.5px solid var(--dsw-alias-border-l1);opacity:.92}
.dsp-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center;padding:24px}
.dsp-linkers{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.dsp-shape{position:absolute;background:#fff;border:.5px solid #3d3d3d;cursor:move;overflow:visible}
.dsp-shape.textonly{background:transparent;border:0}
.dsp-shape.on{outline:1.5px solid var(--dsw-alias-brand-primary);outline-offset:0}
.dsp-text{position:absolute;top:0;bottom:0;padding-top:4px;font-family:"Microsoft YaHei",Arial,sans-serif;
  line-height:1.4;color:#1a1a1a;word-break:break-all;overflow:hidden;pointer-events:none}
.dsp-handle{position:absolute;width:9px;height:9px;background:#fff;border:1.5px solid var(--dsw-alias-brand-primary);border-radius:2px}
.dsp-handle.nw{left:-5px;top:-5px;cursor:nwse-resize}
.dsp-handle.ne{right:-5px;top:-5px;cursor:nesw-resize}
.dsp-handle.se{right:-5px;bottom:-5px;cursor:nwse-resize}
.dsp-handle.sw{left:-5px;bottom:-5px;cursor:nesw-resize}
.dsp-draft{position:absolute;border:1px dashed var(--dsw-alias-brand-primary);background:rgba(59,130,246,.08)}
.dsp-inspector{width:262px;flex:none;display:flex;flex-direction:column;min-height:0;overflow:auto;
  border-left:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.dsp-fields{display:flex;flex-direction:column;gap:10px;padding:12px}
.dsp-field{display:flex;flex-direction:column;gap:6px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsp-textarea{width:100%;padding:6px 8px;font:inherit;font-size:12px;line-height:1.5;resize:vertical;
  border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary);
  background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l2)}
.dsp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dsp-grid2 label{display:flex;flex-direction:column;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsp-row{display:flex;gap:8px;align-items:center}
.dsp-row.wrap{flex-wrap:wrap;gap:6px}
.dsp-row.wrap .dsp-btn{height:26px;padding:0 8px;font-size:11px}
.dsp-row.end{justify-content:flex-end}
.dsp-hint{margin:0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.dsp-toast{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);max-width:min(720px,80%);
  padding:8px 14px;border-radius:var(--dsw-radius-md, 8px);font-size:12px;line-height:1.5;
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1));
  border:.5px solid var(--dsw-alias-border-l2);box-shadow:0 8px 24px rgba(0,0,0,.18);z-index:40}
.dsp-toast.error{border-color:var(--dsw-alias-state-error-primary,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-error-primary,var(--dsw-alias-label-primary))}
.dsp-dialog{position:absolute;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:center;
  justify-content:center;z-index:50}
.dsp-dialog-card{width:min(520px,86vw);display:flex;flex-direction:column;gap:10px;padding:16px;
  border-radius:var(--dsw-radius-md, 8px);background:var(--dsw-alias-bg-layer-1);
  border:.5px solid var(--dsw-alias-border-l2);box-shadow:0 18px 48px rgba(0,0,0,.3)}
.dsp-dialog-title{font-size:13px;font-weight:600}
`;

    /* ------------------------------------------------------------------ *
     * Sidebar icon
     * ------------------------------------------------------------------ */

    function TopologyGlyph(props) {
      const size = (props && props.size) || 18;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M5 6.5h14M5 6.5v11M5 17.5h14M19 6.5v11', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('rect', { x: 3.6, y: 4, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.9 }),
        h('rect', { x: 16, y: 4, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 3.6, y: 15.6, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 16, y: 15.6, width: 4.4, height: 4.4, rx: 1, fill: 'currentColor', opacity: 0.9 }),
      );
    }

    function PanelIcon(props) {
      const size = (props && props.size) || 18;
      return h(
        'span',
        { style: { display: 'inline-flex', color: props && props.active ? 'var(--dsw-alias-brand-primary)' : 'inherit' } },
        h(TopologyGlyph, { size }),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const t = makeTranslator(ctx);

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: 'posf-studio', order: 14, label: () => t('label') },
            PanelIcon,
          ),
        );
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: 'posf-studio' }, () => h(StudioPage, { t })),
        );
      },
    };
  },
});
