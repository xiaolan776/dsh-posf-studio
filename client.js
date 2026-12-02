/* ===== src/00-envelope.js ===== */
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
    const LAST_DIR_KEY = 'dsposf-last-dir';
    const HISTORY_MAX = 20;
    const MIN_SIZE = 8;
    const DEFAULT_W = 130;
    const DEFAULT_H = 90;

/* ===== src/10-strings.js ===== */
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
        cutAction: '剪切',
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
        dialogOpen: '打开图形文件',
        dialogSave: '另存为',
        dialogDir: '选择文件夹',
        dialogNew: '新建画布',
        fsUp: '上一级',
        fsSearch: '搜索当前文件夹…',
        fsShowAll: '显示全部文件',
        fsEmpty: '这个文件夹里没有 .posf/.pos 文件',
        fsLoading: '读取中…',
        fsFileName: '文件名',
        fsLocation: '位置',
        fsBrowse: '浏览…',
        fsOpen: '打开',
        fsCreate: '创建',
        fsSelect: '选择',
        fsNeedDir: '先选择文件夹',
        fsNeedName: '先填写文件名',
        fsNeedExt: '文件名要以 .posf 或 .pos 结尾',
        fsHint: '双击文件夹进入，双击文件打开；也可以直接把绝对路径填进文件名框。',
        sizePreset: '尺寸',
        customSize: '自定义',
        newFileDefault: '画布1.posf',
        menuFile: '文件',
        menuEdit: '编辑',
        menuSelect: '选择',
        menuView: '视图',
        menuInsert: '插入',
        menuCanvas: '画布',
        menuArrange: '排列',
        groupAction: '组合',
        ungroupAction: '取消组合',
        selAll: '全选',
        selShapes: '所有图形',
        selLines: '所有连线',
        selInvert: '反选',
        showGrid: '显示网格',
        printGuides: '显示打印分隔线',
        pageSize: '页面尺寸',
        bgColor: '背景颜色',
        toBack: '置于底层',
        raise: '上移一层',
        lower: '下移一层',
        lockLabel: '锁定',
        unlockLabel: '解锁',
        distributeH: '水平等距',
        distributeV: '垂直等距',
        gridSmall: '小',
        gridNormal: '正常',
        gridLarge: '大',
        gridHuge: '很大',
        gridCustom: '自定义',
        gridBucket: '网格大小',
        gridCell: '网格尺寸',
        pageCustom: '自定义尺寸',
        pageA3: 'A3 尺寸(1500*2100px)',
        pageA4: 'A4 尺寸(1050*1500px)',
        pageA5: 'A5 尺寸(750*1050px)',
        transparentColor: '透明',
        shapesTab: '图形',
        layersTab: '图层',
        pageStyleTab: '页面样式',
        shapeStyleTab: '图形样式',
        paletteBasic: '基础图形',
        paletteHint: '把形状从图形库拖到画布，或点一下再在画布上拖出大小；右侧「图形样式」可改填充、线条和文字。',
        shapeRound: '圆角矩形',
        shapePill: '胶囊',
        shapeEllipse: '椭圆',
        shapeCircle: '圆形',
        shapeDiamond: '菱形',
        shapeTriangle: '三角形',
        shapeRightTriangle: '直角三角形',
        shapePentagon: '五边形',
        shapeHexagon: '六边形',
        shapeOctagon: '八边形',
        shapeStar: '星形',
        shapeNote: '便签',
        shapeArrow: '箭头',
        shapeLine: '直线',
        paletteConnector: '连线',
        paletteDragHint: '拖到画布',
        fillLabel: '填充',
        noFill: '无填充',
        strokeLabel: '线条颜色',
        styleLine: '连线样式',
        strokeWidth: '线条粗细',
        lineNone: '无',
        lineSolid: '实线',
        lineDashed: '虚线',
        textColorLabel: '文字颜色',
        textSection: '文本',
        textAlignLabel: '水平对齐',
        vAlignLabel: '垂直对齐',
        boldLabel: '加粗',
        italicLabel: '斜体',
        underlineLabel: '下划线',
        strikeLabel: '删除线',
        fontFamilyLabel: '字体',
        lineHeightLabel: '行高',
        letterSpacingLabel: '字距',
        textBgLabel: '文字背景',
        vTop: '上',
        vMiddle: '中',
        vBottom: '下',
        radiusLabel: '圆角',
        swapWH: '交换宽高',
        canvasTab: '画布1',
        zoomFit: '适应窗口',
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
        cutAction: 'Cut',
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
        dialogOpen: 'Open diagram',
        dialogSave: 'Save as',
        dialogDir: 'Choose folder',
        dialogNew: 'New canvas',
        fsUp: 'Up one level',
        fsSearch: 'Filter this folder…',
        fsShowAll: 'Show all files',
        fsEmpty: 'No .posf/.pos files in this folder',
        fsLoading: 'Loading…',
        fsFileName: 'File name',
        fsLocation: 'Location',
        fsBrowse: 'Browse…',
        fsOpen: 'Open',
        fsCreate: 'Create',
        fsSelect: 'Select',
        fsNeedDir: 'Choose a folder first',
        fsNeedName: 'Enter a file name first',
        fsNeedExt: 'The name must end with .posf or .pos',
        fsHint: 'Double-click a folder to enter, a file to open; an absolute path also works in the name box.',
        sizePreset: 'Size',
        customSize: 'Custom',
        newFileDefault: 'canvas1.posf',
        menuFile: 'File',
        menuEdit: 'Edit',
        menuSelect: 'Select',
        menuView: 'View',
        menuInsert: 'Insert',
        menuCanvas: 'Canvas',
        menuArrange: 'Arrange',
        groupAction: 'Group',
        ungroupAction: 'Ungroup',
        selAll: 'Select all',
        selShapes: 'All shapes',
        selLines: 'All connectors',
        selInvert: 'Invert',
        showGrid: 'Show grid',
        printGuides: 'Print page guides',
        pageSize: 'Page size',
        bgColor: 'Background',
        toBack: 'Send to back',
        raise: 'Bring forward',
        lower: 'Send backward',
        lockLabel: 'Lock',
        unlockLabel: 'Unlock',
        distributeH: 'Distribute horizontally',
        distributeV: 'Distribute vertically',
        gridSmall: 'Small',
        gridNormal: 'Normal',
        gridLarge: 'Large',
        gridHuge: 'Huge',
        gridCustom: 'Custom',
        gridBucket: 'Grid size',
        gridCell: 'Grid step',
        pageCustom: 'Custom size',
        pageA3: 'A3 (1500*2100px)',
        pageA4: 'A4 (1050*1500px)',
        pageA5: 'A5 (750*1050px)',
        transparentColor: 'Transparent',
        shapesTab: 'Shapes',
        layersTab: 'Layers',
        pageStyleTab: 'Page style',
        shapeStyleTab: 'Shape style',
        paletteBasic: 'Basic shapes',
        paletteHint: 'Drag a shape onto the canvas, or click it and drag out a size; the Shape style tab edits fill, stroke and text.',
        shapeRound: 'Rounded',
        shapePill: 'Pill',
        shapeEllipse: 'Ellipse',
        shapeCircle: 'Circle',
        shapeDiamond: 'Diamond',
        shapeTriangle: 'Triangle',
        shapeRightTriangle: 'Right triangle',
        shapePentagon: 'Pentagon',
        shapeHexagon: 'Hexagon',
        shapeOctagon: 'Octagon',
        shapeStar: 'Star',
        shapeNote: 'Note',
        shapeArrow: 'Arrow',
        shapeLine: 'Line',
        paletteConnector: 'Connectors',
        paletteDragHint: 'drag to canvas',
        fillLabel: 'Fill',
        noFill: 'No fill',
        strokeLabel: 'Stroke colour',
        styleLine: 'Connector line',
        strokeWidth: 'Stroke width',
        lineNone: 'None',
        lineSolid: 'Solid',
        lineDashed: 'Dashed',
        textColorLabel: 'Text colour',
        textSection: 'Text',
        textAlignLabel: 'Horizontal align',
        vAlignLabel: 'Vertical align',
        boldLabel: 'Bold',
        italicLabel: 'Italic',
        underlineLabel: 'Underline',
        strikeLabel: 'Strikethrough',
        fontFamilyLabel: 'Font',
        lineHeightLabel: 'Line height',
        letterSpacingLabel: 'Letter spacing',
        textBgLabel: 'Text background',
        vTop: 'Top',
        vMiddle: 'Middle',
        vBottom: 'Bottom',
        radiusLabel: 'Corner radius',
        swapWH: 'Swap width and height',
        canvasTab: 'Canvas 1',
        zoomFit: 'Fit',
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

/* ===== src/20-model.js ===== */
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

/* ===== src/30-export.js ===== */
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

/* ===== src/40-app.js ===== */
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
      /** Which shape the rectangle tool creates: rectangle | roundRect | ellipse | diamond. */
      const [shapeKind, setShapeKind] = useState('rectangle');
      const [snap, setSnap] = useState(true);
      /** Pan and zoom stay in one state so one gesture is one pure update. */
      const [view, setView] = useState({ zoom: 0.4, pan: { x: 60, y: 60 } });
      const zoom = view.zoom;
      const pan = view.pan;
      const [history, setHistory] = useState([]);
      const [future, setFuture] = useState([]);
      /** Folder browser: null when closed. `mode` is 'open' | 'save' | 'dir'. */
      const [browser, setBrowser] = useState(null);
      /** New-canvas dialog: null when closed. */
      const [creator, setCreator] = useState(null);
      /** Font size used by the "apply to everything" control. */
      const [allFontSize, setAllFontSize] = useState(12);
      const [draft, setDraft] = useState({ from: null, cursor: null });
      /** Polyline being drawn: `{ points: [{x,y,id?}], cursor }`. */
      const [poly, setPoly] = useState(null);
      /** Inline text editor rendered over one shape: `{ id, value }` or null. */
      const [editing, setEditing] = useState(null);
      /** Expanded top menu, or null. */
      const [openMenu, setOpenMenu] = useState(null);
      const [leftTab, setLeftTab] = useState('shapes');
      const [rightTab, setRightTab] = useState('page');
      /** Background-colour popover under the swatch. */
      const [colorOpen, setColorOpen] = useState(false);
      /** Which shape-style colour popover is open: 'fill' | 'stroke' | 'textColor' | null. */
      const [stylePopover, setStylePopover] = useState(null);
      /** Right-click menu: `{ x, y, onShape }` in page coordinates, or null. */
      const [contextMenu, setContextMenu] = useState(null);
      /** A4 print guides are an editor aid, so they live outside the document. */
      const [printGuides, setPrintGuides] = useState(() => {
        try {
          return window.localStorage?.getItem('dsposf-print-guides') === '1';
        } catch {
          return false;
        }
      });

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

      /** Jump to an absolute zoom percentage, anchored at the viewport centre. */
      const zoomToPercent = useCallback(
        (percent) => {
          const target = Math.min(300, Math.max(8, Number(percent) || 100)) / 100;
          const node = canvasRef.current;
          zoomAt(
            node ? node.clientWidth / 2 : 400,
            node ? node.clientHeight / 2 : 300,
            target / Math.max(0.08, zoom),
          );
        },
        [zoom, zoomAt],
      );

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

      /** Load one folder into the picker (and mirror it into the left file list). */
      const readDir = useCallback(async (target, all, mode) => {
        const patchState = (extra) =>
          setBrowser((current) => (current
            ? {
                ...current,
                mode: current.mode || mode || 'open',
                all: Boolean(all),
                ...extra,
              }
            : current));
        patchState({ loading: true, error: '' });
        try {
          const params = new URLSearchParams();
          if (target) params.set('path', target);
          if (all) params.set('all', '1');
          const payload = await requestJson(`${PREFIX}/fs?${params.toString()}`);
          setBrowser((current) => (current
            ? {
                ...current,
                ...payload,
                loading: false,
                error: '',
                selected: '',
                search: '',
                mode: current.mode || mode || 'open',
                all: Boolean(all),
              }
            : current));
          setDir(payload.dir || '');
          setFiles((payload.entries || []).filter((entry) => entry.kind === 'file'));
          try {
            window.localStorage?.setItem(LAST_DIR_KEY, payload.dir || '');
          } catch {
            /* storage is optional */
          }
        } catch (error) {
          patchState({ loading: false, error: error.message });
        }
      }, []);

      /** Open the picker at a folder, or at the folder `start` belongs to. */
      const openBrowser = useCallback(
        (mode, start) => {
          let initial = normalizePathInput(start || '');
          if (initial && isDiagramPath(initial)) initial = dirNameOf(initial);
          if (!initial) {
            try {
              initial = window.localStorage?.getItem(LAST_DIR_KEY) || '';
            } catch {
              initial = '';
            }
          }
          setBrowser({
            mode,
            dir: initial,
            parent: null,
            roots: [],
            entries: [],
            loading: true,
            error: '',
            selected: '',
            search: '',
            all: false,
            filename: mode === 'save' ? fileNameOf(path) || (model ? t('newFileDefault') : '') : '',
          });
          void readDir(initial, false, mode);
        },
        [model, path, readDir, t],
      );

      const save = useCallback(
        async (targetPath) => {
          if (!model) {
            notify(t('needModel'), 'warn');
            return;
          }
          const target = normalizePathInput(targetPath) || normalizePathInput(path);
          if (!target) {
            notify(t('needPath'), 'warn');
            openBrowser('save', path);
            return;
          }
          if (!isDiagramPath(target) || !isAbsolutePath(target)) {
            notify(t('pathAbsolute', { value: target }), 'warn');
            openBrowser('save', path);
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
            setBrowser(null);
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
        [model, notify, openBrowser, path, t],
      );

      /* ---- picker: entries, confirm, new canvas ---- */

      /** Double-click an entry: folders navigate, diagram files open, others fill the name. */
      const enterEntry = useCallback(
        (entry) => {
          if (!entry) return;
          if (entry.kind === 'dir') {
            void readDir(entry.path, Boolean(browser && browser.all));
            return;
          }
          if (browser && browser.mode === 'open') {
            setBrowser(null);
            void loadPath(entry.path);
            return;
          }
          setBrowser((current) => (current ? { ...current, filename: entry.name, selected: entry.path } : current));
        },
        [browser, loadPath, readDir],
      );

      /** The bottom-right button of the picker: open, save, or hand the folder back. */
      const confirmBrowser = useCallback(() => {
        if (!browser) return;
        if (browser.mode === 'dir') {
          const folder = browser.dir;
          setBrowser(null);
          setCreator((current) => (current ? { ...current, dir: folder } : current));
          return;
        }
        const typed = String(browser.filename || '').trim();
        const chosen = browser.selected && browser.entries.some((entry) => entry.path === browser.selected && entry.kind === 'file')
          ? browser.selected
          : '';
        if (browser.mode === 'open') {
          const target = isAbsolutePath(normalizePathInput(typed))
            ? normalizePathInput(typed)
            : chosen || (typed ? joinPath(browser.dir, typed) : '');
          if (!target) {
            notify(t('needPath'), 'warn');
            return;
          }
          setBrowser(null);
          void loadPath(target);
          return;
        }
        const target = isAbsolutePath(normalizePathInput(typed))
          ? normalizePathInput(typed)
          : typed
            ? joinPath(browser.dir, typed)
            : '';
        if (!target) {
          notify(t('fsNeedName'), 'warn');
          return;
        }
        if (!isDiagramPath(target)) {
          notify(t('fsNeedExt'), 'warn');
          return;
        }
        setBrowser(null);
        void save(target);
      }, [browser, loadPath, notify, save, t]);

      const openCreator = useCallback(() => {
        let dir = dirNameOf(path);
        if (!dir) {
          try {
            dir = window.localStorage?.getItem(LAST_DIR_KEY) || '';
          } catch {
            dir = '';
          }
        }
        setCreator({ dir, filename: t('newFileDefault'), width: 1600, height: 900 });
      }, [path, t]);

      const createCanvas = useCallback(async () => {
        if (!creator) return;
        const dir = normalizePathInput(creator.dir);
        if (!dir || !isAbsolutePath(dir)) {
          notify(t('fsNeedDir'), 'warn');
          return;
        }
        let name = String(creator.filename || '').trim() || t('newFileDefault');
        if (!isDiagramPath(name)) name = `${name}.posf`;
        const target = joinPath(dir, name);
        const width = Number(creator.width) > 0 ? Number(creator.width) : 1600;
        const height = Number(creator.height) > 0 ? Number(creator.height) : 900;
        if (dirty && typeof window.confirm === 'function' && !window.confirm(t('discardConfirm'))) return;
        setBusy('new');
        try {
          const created = await requestJson(`${PREFIX}/new`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ width, height, title: name.replace(/\.[^.]+$/u, '') }),
          });
          const saved = await requestJson(`${PREFIX}/save`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target, model: created.model }),
          });
          setModel(created.model);
          setPath(saved.path);
          setPathDraft(saved.path);
          setDirty(false);
          setSelection(null);
          setHistory([]);
          setFuture([]);
          setCreator(null);
          try {
            window.localStorage?.setItem(LAST_PATH_KEY, saved.path);
            window.localStorage?.setItem(LAST_DIR_KEY, dir);
          } catch {
            /* storage is optional */
          }
          notify(t('saved', { path: saved.path, format: saved.format, bytes: saved.bytes }), 'ok');
          fitTo(created.model);
        } catch (error) {
          notify(t('failed', { message: error.message }), 'error');
        } finally {
          setBusy('');
        }
      }, [creator, dirty, fitTo, notify, t]);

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
        (kind, rect, shapeOverride) => {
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
            shape: kind === 'text' ? 'text' : shapeOverride || shapeKind,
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
        [commit, model, shapeKind],
      );

      /** Item dragged from the palette and dropped on the canvas. */
      const dropPaletteItem = useCallback(
        (key, world) => {
          if (!model || !key) return;
          const snapTo = (value) => (snap ? Math.round(value / page.gridSize) * page.gridSize : Math.round(value));
          if (key === 'line' || key === 'poly') {
            setTool(key);
            return;
          }
          if (key === 'text') {
            addShape('text', {
              x: snapTo(world.x - 60),
              y: snapTo(world.y - 20),
              w: 120,
              h: 40,
            });
            return;
          }
          const preset = SHAPE_PRESETS[key] || SHAPE_PRESETS.rectangle;
          addShape('rect', {
            x: snapTo(world.x - preset.width / 2),
            y: snapTo(world.y - preset.height / 2),
            w: preset.width,
            h: preset.height,
          }, key);
        },
        [addShape, model, page.gridSize, snap],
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

      /** Replace one element's text (plain text in, ProcessOn HTML out). */
      const updateTextById = useCallback(
        (id, text) => {
          if (!id || !model) return;
          mutate((current) => {
            const all = elementsOf(current);
            const element = all[id];
            if (!element) return current;
            return {
              ...current,
              diagram: {
                ...current.diagram,
                elements: { ...current.diagram.elements, elements: { ...all, [id]: withText(element, text) } },
              },
            };
          });
        },
        [model, mutate],
      );

      const updateSelectedText = useCallback(
        (text) => {
          if (!primaryId) return;
          updateTextById(primaryId, text);
        },
        [primaryId, updateTextById],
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

      /** Patch fill / stroke / text style on every selected shape. */
      const applyStyle = useCallback(
        (patch) => {
          if (!model) return;
          const strokeOnly = 'stroke' in patch || 'strokeWidth' in patch || 'strokeStyle' in patch;
          const targets = selection.filter((id) => {
            const element = elements[id];
            if (!element) return false;
            return isLinker(element) ? strokeOnly : true;
          });
          if (targets.length === 0) return;
          const all = elementsOf(model);
          const next = { ...all };
          for (const id of targets) next[id] = applyStylePatch(all[id], patch);
          commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
        },
        [commit, elements, model, selection],
      );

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

      /* ---- page + layer helpers ---- */

      /** Patch `diagram.elements.page` through the undo stack. */
      const patchPage = useCallback(
        (patch) => {
          if (!model) return;
          const currentPage = (model.diagram && model.diagram.elements && model.diagram.elements.page) || {};
          commit({
            ...model,
            diagram: {
              ...model.diagram,
              elements: { ...model.diagram.elements, page: { ...currentPage, ...patch } },
            },
          });
        },
        [commit, model],
      );

      const setPageSize = useCallback(
        (width, height) => {
          const w = Math.max(100, Math.min(20000, Math.round(Number(width) || 0)));
          const h = Math.max(100, Math.min(20000, Math.round(Number(height) || 0)));
          patchPage({ width: w, height: h, orientation: w >= h ? 'landscape' : 'portrait' });
        },
        [patchPage],
      );

      /** Move the selection in the z-order: 'back' | 'up' | 'down'. */
      const shiftLayers = useCallback(
        (mode) => {
          if (!model || selection.length === 0) return;
          const all = elementsOf(model);
          const selectedSet = new Set(selection);
          const list = Object.keys(all).map((id) => ({ id, z: Number((all[id].props || {}).zindex) || 0 }));
          const next = { ...all };
          const write = (id, zindex) => {
            next[id] = { ...all[id], props: { ...all[id].props, zindex } };
          };
          if (mode === 'back') {
            const lowest = Math.min(...list.map((row) => row.z));
            const ordered = list.filter((row) => selectedSet.has(row.id)).sort((a, b) => a.z - b.z);
            let zindex = lowest - 1;
            for (const row of ordered.reverse()) write(row.id, zindex--);
          } else {
            const step = mode === 'up' ? 1 : -1;
            const ordered = list
              .filter((row) => selectedSet.has(row.id))
              .sort((a, b) => (step > 0 ? b.z - a.z : a.z - b.z));
            for (const row of ordered) {
              const currentZ = Number((next[row.id].props || {}).zindex) || 0;
              const others = list.filter((entry) => !selectedSet.has(entry.id));
              const neighbour = step > 0
                ? others.filter((entry) => entry.z > currentZ).sort((a, b) => a.z - b.z)[0]
                : others.filter((entry) => entry.z < currentZ).sort((a, b) => b.z - a.z)[0];
              if (!neighbour) continue;
              const neighbourZ = Number((all[neighbour.id].props || {}).zindex) || 0;
              write(row.id, neighbourZ);
              write(neighbour.id, currentZ);
            }
          }
          commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
        },
        [commit, model, selection],
      );

      /** Menu selections: all editable shapes, connectors only, or the complement. */
      const selectByKind = useCallback(
        (kind) => {
          const ids = Object.keys(elements).filter((id) => elements[id]);
          if (kind === 'all') setSelection(ids.filter((id) => !isLinker(elements[id])));
          else if (kind === 'shapes') setSelection(ids.filter((id) => !isLinker(elements[id]) && !isText(elements[id])));
          else if (kind === 'lines') setSelection(ids.filter((id) => isLinker(elements[id])));
          else if (kind === 'invert') setSelection(ids.filter((id) => !selection.includes(id)));
        },
        [elements, selection],
      );

      const togglePrintGuides = useCallback(() => {
        setPrintGuides((current) => {
          const next = !current;
          try {
            window.localStorage?.setItem('dsposf-print-guides', next ? '1' : '0');
          } catch {
            /* storage is optional */
          }
          return next;
        });
      }, []);

      /* ---- grouping, nudging, inline text ---- */

      /** Group the selection under one fresh id (ProcessOn stores it in `element.group`). */
      const groupSelection = useCallback(() => {
        if (!model || selection.length < 2) return;
        const all = elementsOf(model);
        const groupId = nextId('gp');
        const next = { ...all };
        for (const id of selection) {
          if (!next[id]) continue;
          next[id] = { ...next[id], group: groupId };
        }
        commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
      }, [commit, model, selection]);

      const ungroupSelection = useCallback(() => {
        if (!model || selection.length === 0) return;
        const all = elementsOf(model);
        const next = { ...all };
        for (const id of selection) {
          if (!next[id] || !next[id].group) continue;
          next[id] = { ...next[id], group: '' };
        }
        commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
      }, [commit, model, selection]);

      /** Arrow keys: move the selection by 1px (10px with Shift), one undo step each. */
      const nudgeSelection = useCallback(
        (dx, dy) => {
          if (!model || selection.length === 0) return;
          const all = elementsOf(model);
          const origins = selection
            .map((id) => {
              const element = all[id];
              if (!element || isLinker(element) || isLocked(element)) return null;
              const rect = rectOf(element);
              return { id, x: rect.x, y: rect.y };
            })
            .filter(Boolean);
          if (origins.length === 0) return;
          pushHistory();
          moveSelection(origins, dx, dy);
          setDirty(true);
        },
        [model, moveSelection, pushHistory, selection],
      );

      /** Spread three or more shapes evenly between the outermost two. */
      const distributeSelection = useCallback(
        (axis) => {
          if (!model || selection.length < 3) return;
          const all = elementsOf(model);
          const rows = selection
            .map((id) => {
              const element = all[id];
              if (!element || isLinker(element) || isLocked(element)) return null;
              return { id, rect: rectOf(element) };
            })
            .filter(Boolean)
            .sort((left, right) =>
              axis === 'x' ? left.rect.x - right.rect.x : left.rect.y - right.rect.y);
          if (rows.length < 3) return;
          const first = rows[0];
          const last = rows[rows.length - 1];
          const span = axis === 'x'
            ? last.rect.x + last.rect.w - first.rect.x
            : last.rect.y + last.rect.h - first.rect.y;
          const used = rows.reduce((sum, row) => sum + (axis === 'x' ? row.rect.w : row.rect.h), 0);
          const gap = (span - used) / (rows.length - 1);
          const next = { ...all };
          let cursor = axis === 'x' ? first.rect.x : first.rect.y;
          for (const row of rows) {
            const element = next[row.id];
            const size = axis === 'x' ? row.rect.w : row.rect.h;
            next[row.id] = {
              ...element,
              props: axis === 'x'
                ? { ...element.props, x: Math.round(cursor) }
                : { ...element.props, y: Math.round(cursor) },
            };
            cursor += size + gap;
          }
          commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
        },
        [commit, model, selection],
      );

      /** Lock / unlock the selection (`element.locked`, as ProcessOn stores it). */
      const setSelectionLocked = useCallback(
        (locked) => {
          if (!model || selection.length === 0) return;
          const all = elementsOf(model);
          const next = { ...all };
          let changed = false;
          for (const id of selection) {
            if (!next[id] || Boolean(next[id].locked) === locked) continue;
            next[id] = { ...next[id], locked };
            changed = true;
          }
          if (!changed) return;
          commit({ ...model, diagram: { ...model.diagram, elements: { ...model.diagram.elements, elements: next } } });
          setSelection(null);
        },
        [commit, model, selection],
      );

      /** Double-click a shape: edit its text in place, like ProcessOn. */
      const beginInlineEdit = useCallback(
        (id) => {
          const element = elements[id];
          if (!element || isLinker(element)) return;
          setSelection(id);
          setEditing({ id, value: plainTextOf(element) });
        },
        [elements],
      );

      const commitInlineEdit = useCallback(() => {
        if (!editing) return;
        const element = elements[editing.id];
        if (element && plainTextOf(element) !== editing.value) updateTextById(editing.id, editing.value);
        setEditing(null);
      }, [editing, elements, updateTextById]);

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
          if (!element || isLocked(element)) return;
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
          /** ProcessOn stores grouping in `element.group`; a click selects the whole group. */
          const groupIds = element.group
            ? Object.keys(elements).filter((key) => elements[key] && elements[key].group === element.group)
            : [id];
          let next = selection;
          if (additive) {
            const missing = groupIds.filter((entry) => !selection.includes(entry));
            next = missing.length > 0 ? [...selection, ...missing] : selection.filter((entry) => !groupIds.includes(entry));
            setSelection(next);
            if (!next.includes(id)) return;
          } else if (!selection.includes(id)) {
            next = groupIds;
            setSelection(next);
          }
          const origins = next
            .map((entry) => {
              const target = elements[entry];
              if (!target || isLinker(target) || isLocked(target)) return null;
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
            const strokeShape = shapeKind === 'arrow' || shapeKind === 'straightLine';
            let drawW = w;
            let drawH = h;
            if (tool === 'text') {
              drawW = w < 20 ? 120 : w;
              drawH = h < 12 ? 40 : h;
            } else if (strokeShape) {
              // A dragged line keeps the drag's direction: wide → horizontal,
              // tall → vertical; a click without dragging uses the preset size.
              if (w < 12 && h < 12) {
                const preset = SHAPE_PRESETS[shapeKind];
                drawW = preset.width;
                drawH = preset.height;
              } else if (w >= h) {
                drawW = Math.max(48, w);
                drawH = Math.max(16, Math.min(h, 24));
              } else {
                drawH = Math.max(48, h);
                drawW = Math.max(16, Math.min(w, 24));
              }
            } else {
              drawW = w < 20 ? DEFAULT_W : w;
              drawH = h < 12 ? DEFAULT_H : h;
            }
            addShape(tool === 'text' ? 'text' : 'rect', {
              x: snapValue(x),
              y: snapValue(y),
              w: Math.max(MIN_SIZE, snapValue(drawW)),
              h: Math.max(MIN_SIZE, snapValue(drawH)),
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
              if (!element || isLinker(element) || isLocked(element)) continue;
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
          // A dialog owns the keyboard while it is open: Esc closes it, nothing else leaks through.
          if (browser || creator) {
            if (event.key === 'Escape') {
              event.preventDefault();
              setBrowser(null);
              setCreator(null);
            }
            return;
          }
          const meta = event.ctrlKey || event.metaKey;
          if (contextMenu) {
            if (event.key === 'Escape') {
              event.preventDefault();
              setContextMenu(null);
            }
            return;
          }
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
            setTool('select');
            setSelection(null);
            return;
          }
          if (event.key === 'Enter' && poly) {
            event.preventDefault();
            finishPoly();
            return;
          }
          if (meta && event.key.toLowerCase() === 'g') {
            event.preventDefault();
            if (event.shiftKey) ungroupSelection();
            else groupSelection();
            return;
          }
          if (meta && event.key.toLowerCase() === 'l') {
            event.preventDefault();
            if (event.shiftKey) setSelectionLocked(false);
            else setSelectionLocked(true);
            return;
          }
          if (!meta && !event.altKey && selection.length > 0 && event.key.startsWith('Arrow')) {
            const step = event.shiftKey ? 10 : 1;
            const deltas = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const delta = deltas[event.key];
            if (delta) {
              event.preventDefault();
              nudgeSelection(delta[0], delta[1]);
              return;
            }
          }
          if (meta || event.altKey) return;
          if (event.key === 'v') setTool('select');
          if (event.key === 'r') setTool('rect');
          if (event.key === 't') setTool('text');
          if (event.key === 'l') setTool('line');
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [browser, contextMenu, copySelection, creator, cutSelection, deleteSelection, elements, finishPoly, groupSelection, nudgeSelection, pastePayload, pasteSelection, path, poly, redo, resetZoom, save, selection, setSelectionLocked, undo, ungroupSelection, zoomBy]);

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

      const TOOL_NAMES = ['select', 'rect', 'text', 'line', 'poly'];
      const TOOL_GLYPHS = { select: '⌖', rect: '▭', text: 'T', line: '╱', poly: '⟋' };

      /** Everything the menu bar can run. `checked` marks toggles, `sep` draws a divider. */
      const menuItems = {
        file: [
          { label: t('newCanvas'), action: openCreator },
          { label: t('open'), action: () => openBrowser('open', pathDraft) },
          { label: t('save'), shortcut: 'Ctrl+S', disabled: !model, action: () => void save(path) },
          { label: t('saveAs'), disabled: !model, action: () => openBrowser('save', path) },
          { sep: true },
          { label: t('exportPng'), disabled: !model, action: exportPng },
          { label: t('exportSvg'), disabled: !model, action: exportSvg },
        ],
        edit: [
          { label: t('undo'), shortcut: 'Ctrl+Z', disabled: history.length === 0, action: undo },
          { label: t('redo'), shortcut: 'Ctrl+Shift+Z', disabled: future.length === 0, action: redo },
          { sep: true },
          { label: t('cutAction'), shortcut: 'Ctrl+X', disabled: selection.length === 0, action: cutSelection },
          { label: t('copy'), shortcut: 'Ctrl+C', disabled: selection.length === 0, action: () => copySelection() },
          { label: t('paste'), shortcut: 'Ctrl+V', disabled: !model, action: () => void pasteSelection() },
          { label: t('delete'), shortcut: 'Del', disabled: selection.length === 0, action: deleteSelection },
        ],
        select: [
          { label: t('selAll'), shortcut: 'Ctrl+A', disabled: !model, action: () => selectByKind('all') },
          { label: t('selShapes'), disabled: !model, action: () => selectByKind('shapes') },
          { label: t('selLines'), disabled: !model, action: () => selectByKind('lines') },
          { label: t('selInvert'), disabled: !model, action: () => selectByKind('invert') },
        ],
        view: [
          { label: t('zoomIn'), shortcut: 'Ctrl++', disabled: !model, action: () => zoomBy(1.25) },
          { label: t('zoomOut'), shortcut: 'Ctrl+-', disabled: !model, action: () => zoomBy(1 / 1.25) },
          { label: '100%', disabled: !model, action: resetZoom },
          { label: t('fit'), disabled: !model, action: () => fitTo(model) },
          { sep: true },
          { label: t('showGrid'), checked: page.showGrid, disabled: !model, action: () => patchPage({ showGrid: !page.showGrid }) },
          { label: t('snap'), checked: snap, action: () => setSnap(!snap) },
          { label: t('printGuides'), checked: printGuides, action: togglePrintGuides },
        ],
        insert: [
          { label: t('toolText'), disabled: !model, action: () => setTool('text') },
          { label: t('toolRect'), disabled: !model, action: () => setTool('rect') },
          { label: t('toolLine'), disabled: !model, action: () => setTool('line') },
          { label: t('toolPoly'), disabled: !model, action: () => setTool('poly') },
        ],
        canvas: [
          { label: t('pageSize'), action: () => setRightTab('page') },
          { label: t('bgColor'), action: () => { setRightTab('page'); setColorOpen(true); } },
          { label: t('showGrid'), checked: page.showGrid, disabled: !model, action: () => patchPage({ showGrid: !page.showGrid }) },
        ],
        arrange: [
          { label: t('toFront'), disabled: selection.length === 0, action: bringToFront },
          { label: t('toBack'), disabled: selection.length === 0, action: () => shiftLayers('back') },
          { label: t('raise'), disabled: selection.length === 0, action: () => shiftLayers('up') },
          { label: t('lower'), disabled: selection.length === 0, action: () => shiftLayers('down') },
          { sep: true },
          { label: t('alignLeft'), disabled: selection.length < 2, action: () => alignSelection('x', 'start') },
          { label: t('alignCenterX'), disabled: selection.length < 2, action: () => alignSelection('x', 'center') },
          { label: t('alignRight'), disabled: selection.length < 2, action: () => alignSelection('x', 'end') },
          { label: t('alignTop'), disabled: selection.length < 2, action: () => alignSelection('y', 'start') },
          { label: t('alignCenterY'), disabled: selection.length < 2, action: () => alignSelection('y', 'center') },
          { label: t('alignBottom'), disabled: selection.length < 2, action: () => alignSelection('y', 'end') },
          { sep: true },
          { label: t('groupAction'), shortcut: 'Ctrl+G', disabled: selection.length < 2, action: groupSelection },
          { label: t('ungroupAction'), shortcut: 'Ctrl+Shift+G', disabled: selection.length === 0, action: ungroupSelection },
          { sep: true },
          { label: t('distributeH'), disabled: selection.length < 3, action: () => distributeSelection('x') },
          { label: t('distributeV'), disabled: selection.length < 3, action: () => distributeSelection('y') },
          { sep: true },
          { label: t('lockLabel'), shortcut: 'Ctrl+L', disabled: selection.length === 0, action: () => setSelectionLocked(true) },
          { label: t('unlockLabel'), disabled: selection.length === 0, action: () => setSelectionLocked(false) },
        ],
      };

      const MENU_TITLES = [
        ['file', t('menuFile')],
        ['edit', t('menuEdit')],
        ['select', t('menuSelect')],
        ['view', t('menuView')],
        ['insert', t('menuInsert')],
        ['canvas', t('menuCanvas')],
        ['arrange', t('menuArrange')],
      ];

      const menuBar = h(
        'div',
        { className: 'dsp-menubar' },
        h('div', { className: 'dsp-brand' },
          h('span', { className: 'dsp-title' }, t('title')),
          model ? h('span', { className: 'dsp-file' }, `${fileNameOf(path) || t('newCanvas')}${dirty ? ' •' : ''}`) : null,
        ),
        h('div', { className: 'dsp-menus' },
          MENU_TITLES.map(([key, label]) =>
            h('div', { key, className: 'dsp-menu' },
              h('button', {
                className: `dsp-menu-btn${openMenu === key ? ' on' : ''}`,
                onMouseDown: (event) => event.stopPropagation(),
                onClick: () => setOpenMenu((current) => (current === key ? null : key)),
                onMouseEnter: () => {
                  if (openMenu) setOpenMenu(key);
                },
              }, label),
              openMenu === key
                ? h('div', { className: 'dsp-menu-panel', onMouseDown: (event) => event.stopPropagation() },
                    (menuItems[key] || []).map((item, index) =>
                      item.sep
                        ? h('div', { key: `sep-${index}`, className: 'dsp-menu-sep' })
                        : h('button', {
                            key: `${item.label}-${index}`,
                            className: 'dsp-menu-item',
                            disabled: item.disabled,
                            onClick: () => {
                              setOpenMenu(null);
                              if (item.action) item.action();
                            },
                          },
                          h('span', { className: 'lbl' }, item.checked ? `✓ ${item.label}` : item.label),
                          item.shortcut ? h('span', { className: 'sc' }, item.shortcut) : null,
                        ),
                    ),
                  )
                : null,
            ),
          ),
        ),
        h('div', { className: 'dsp-spacer' }),
        h('button', { className: 'dsp-btn ghost', onClick: () => openBrowser('open', pathDraft) }, t('open')),
        h('button', { className: 'dsp-btn', disabled: !model, onClick: () => openBrowser('save', path) }, t('saveAs')),
        h('button', { className: 'dsp-btn primary', disabled: busy === 'save' || !model, onClick: () => void save(path) }, t('save')),
      );

      const toolbar = h(
        'div',
        { className: 'dsp-toolrow' },
        h('div', { className: 'dsp-group' },
          h('button', { className: 'dsp-icon-btn', disabled: history.length === 0, title: `${t('undo')} (Ctrl+Z)`, onClick: undo }, '↶'),
          h('button', { className: 'dsp-icon-btn', disabled: future.length === 0, title: `${t('redo')} (Ctrl+Shift+Z)`, onClick: redo }, '↷'),
        ),
        h('span', { className: 'dsp-sep' }),
        h('div', { className: 'dsp-group' },
          TOOL_NAMES.map((name) => {
            const key = `tool${name.charAt(0).toUpperCase()}${name.slice(1)}`;
            return h('button', {
              key: name,
              className: `dsp-tool${tool === name ? ' on' : ''}`,
              disabled: !model && name !== 'select',
              title: t(key),
              onClick: () => {
                setTool(name);
                if (name === 'rect') setShapeKind('rectangle');
                if (name !== 'poly') setPoly(null);
                if (name !== 'select') setSelection(null);
              },
            }, `${TOOL_GLYPHS[name]}  ${t(key)}`);
          }),
        ),
        h('span', { className: 'dsp-sep' }),
        h('div', { className: 'dsp-group' },
          h('button', { className: 'dsp-icon-btn', disabled: selection.length === 0, title: `${t('copy')} (Ctrl+C)`, onClick: () => copySelection() }, '⧉'),
          h('button', { className: 'dsp-icon-btn', disabled: !model, title: `${t('paste')} (Ctrl+V)`, onClick: () => void pasteSelection() }, '⎘'),
          h('button', { className: 'dsp-icon-btn', disabled: selection.length === 0, title: `${t('delete')} (Del)`, onClick: deleteSelection }, '🗑'),
        ),
        h('div', { className: 'dsp-spacer' }),
        h('label', { className: 'dsp-check' },
          h('input', { type: 'checkbox', checked: snap, onChange: (event) => setSnap(event.target.checked) }),
          t('snap'),
        ),
        h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: () => fitTo(model) }, t('fit')),
      );

      const treeRows = useMemo(() => {
        const rows = [];
        let index = 0;
        for (const key of Object.keys(elements)) {
          const element = elements[key];
          if (isLinker(element)) {
            index += 1;
            rows.push({ id: key, kind: 'line', label: `${t('line')} ${index}`, locked: Boolean(element.locked) });
            continue;
          }
          rows.push({
            id: key,
            kind: isText(element) ? 'text' : 'shape',
            label: plainTextOf(element) || element.title || key,
            locked: Boolean(element.locked),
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
                row.locked ? h('span', { className: 'lock', title: t('lockLabel') }, '🔒') : null,
              ),
            ),
      );

      /** Miniature of a shape, drawn from the same primitives as the canvas. */
      const paletteGlyph = (shapeName) => {
        const width = 26;
        const height = 18;
        const primitives = shapePrimitives(shapeName, width, height, {
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeStyle: 'solid',
        });
        return h('svg', { className: 'dsp-palette-svg', viewBox: `0 0 ${width} ${height}`, width, height },
          primitives.map((primitive, index) =>
            h(primitive.tag, { key: index, ...primitive.attrs, fill: primitive.attrs.fill === 'none' ? 'none' : 'currentColor' })),
        );
      };

      /** Left sidebar: shape palette and the layer list. */
      const SHAPE_ITEMS = [
        ['rectangle', 'toolRect'],
        ['roundRect', 'shapeRound'],
        ['pill', 'shapePill'],
        ['ellipse', 'shapeEllipse'],
        ['circle', 'shapeCircle'],
        ['diamond', 'shapeDiamond'],
        ['triangle', 'shapeTriangle'],
        ['rightTriangle', 'shapeRightTriangle'],
        ['pentagon', 'shapePentagon'],
        ['hexagon', 'shapeHexagon'],
        ['octagon', 'shapeOctagon'],
        ['star', 'shapeStar'],
        ['note', 'shapeNote'],
        ['arrow', 'shapeArrow'],
        ['straightLine', 'shapeLine'],
      ];
      const PALETTE_ITEMS = SHAPE_ITEMS.map(([shape, labelKey]) => ({ key: shape, tool: 'rect', shape, label: t(labelKey) }))
        .concat([{ key: 'text', tool: 'text', label: t('toolText') }]);
      const CONNECTOR_ITEMS = [
        { key: 'connector', tool: 'line', label: t('toolLine'), glyph: '╱' },
        { key: 'polyline', tool: 'poly', label: t('toolPoly'), glyph: '⟋' },
      ];

      const shapePalette = h(
        'div',
        { className: 'dsp-palette' },
        h('div', { className: 'dsp-palette-group' }, t('paletteBasic')),
        h('div', { className: 'dsp-palette-grid' },
          PALETTE_ITEMS.map((item) => {
            const active = tool === item.tool && (!item.shape || shapeKind === item.shape);
            return h('button', {
              key: item.key,
              className: `dsp-palette-item${active ? ' on' : ''}`,
              disabled: !model,
              title: `${item.label} · ${t('paletteDragHint')}`,
              draggable: true,
              onDragStart: (event) => {
                event.dataTransfer.setData('application/x-posf-item', item.shape || item.tool);
                event.dataTransfer.effectAllowed = 'copy';
              },
              onClick: () => {
                setTool(item.tool);
                if (item.shape) setShapeKind(item.shape);
                if (item.tool !== 'poly') setPoly(null);
                setSelection(null);
              },
            },
            item.shape ? paletteGlyph(item.shape) : h('span', { className: 'glyph' }, 'T'),
            h('span', { className: 'name' }, item.label),
            );
          }),
        ),
        h('div', { className: 'dsp-palette-group' }, t('paletteConnector')),
        h('div', { className: 'dsp-palette-grid' },
          CONNECTOR_ITEMS.map((item) =>
            h('button', {
              key: item.key,
              className: `dsp-palette-item${tool === item.tool ? ' on' : ''}`,
              disabled: !model,
              title: item.label,
              onClick: () => {
                setTool(item.tool);
                if (item.tool !== 'poly') setPoly(null);
                setSelection(null);
              },
            },
            h('span', { className: 'glyph' }, item.glyph),
            h('span', { className: 'name' }, item.label),
            ),
          ),
        ),
        h('p', { className: 'dsp-hint pad' }, t('paletteHint')),
      );

      const leftPanel = h(
        'div',
        { className: 'dsp-left' },
        h('div', { className: 'dsp-tabs' },
          h('button', { className: `dsp-tab${leftTab === 'shapes' ? ' on' : ''}`, onClick: () => setLeftTab('shapes') }, t('shapesTab')),
          h('button', { className: `dsp-tab${leftTab === 'layers' ? ' on' : ''}`, onClick: () => setLeftTab('layers') }, t('layersTab')),
        ),
        leftTab === 'shapes' ? shapePalette : tree,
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

      /* ---- shape style controls (fill / stroke / text) ---- */

      const STYLE_PALETTE = [
        'none',
        '#ffffff',
        '#f8fafc',
        '#e0f2fe',
        '#dbeafe',
        '#dcfce7',
        '#fef9c3',
        '#fee2e2',
        '#f3e8ff',
        '#e5e7eb',
        '#111827',
        '#e11d48',
        '#1d4ed8',
        '#16a34a',
      ];

      const styleTarget = selection
        .map((id) => elements[id])
        .find((element) => element && !isLinker(element)) || null;
      const styleLook = styleTarget ? readStyle(styleTarget) : null;
      const styleFontSize = Number(styleTarget && styleTarget.fontStyle && styleTarget.fontStyle.size) || 12;
      const styleAlign = (styleTarget && styleTarget.fontStyle && styleTarget.fontStyle.textAlign) || 'center';
      const FONT_CHOICES = [
        { value: 'Microsoft YaHei', label: '微软雅黑' },
        { value: 'SimSun', label: '宋体' },
        { value: 'SimHei', label: '黑体' },
        { value: 'KaiTi', label: '楷体' },
        { value: 'Arial', label: 'Arial' },
        { value: 'Times New Roman', label: 'Times New Roman' },
      ];
      const FONT_SIZES = [10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48];
      /** One square toggle: `action` overrides the default "flip this boolean" behaviour. */
      const textToggle = (glyph, title, key, active, extraClass, action) =>
        h('button', {
          className: `dsp-btn ghost dsp-toggle${active ? ' on' : ''}${extraClass ? ` ${extraClass}` : ''}`,
          title,
          onClick: () => (action ? action() : applyStyle({ [key]: !active })),
        }, glyph);

      const styleColorField = (labelKey, kind, value, allowNone) =>
        h('div', { className: 'dsp-field' },
          h('span', null, t(labelKey)),
          h('div', { className: 'dsp-row' },
            h('button', {
              className: `dsp-swatch${value === 'none' ? ' transparent' : ''}`,
              style: value === 'none' ? undefined : { background: value },
              title: value === 'none' ? t('noFill') : String(value),
              onClick: () => setStylePopover((current) => (current === kind ? null : kind)),
            }),
          ),
          stylePopover === kind
            ? h('div', { className: 'dsp-colors' },
                STYLE_PALETTE.filter((color) => (allowNone ? true : color !== 'none')).map((color) =>
                  h('button', {
                    key: color,
                    className: `dsp-color${color === 'none' ? ' transparent' : ''}${String(color) === String(value) ? ' on' : ''}`,
                    style: color === 'none' ? undefined : { background: color },
                    title: color === 'none' ? t('noFill') : color,
                    onClick: () => {
                      applyStyle({ [kind]: color });
                      setStylePopover(null);
                    },
                  }),
                ),
                h('label', { className: 'dsp-color pick', title: t(labelKey) },
                  '🎨',
                  h('input', {
                    type: 'color',
                    value: value === 'none' ? '#ffffff' : value,
                    onChange: (event) => {
                      applyStyle({ [kind]: event.target.value });
                      setStylePopover(null);
                    },
                  }),
                ),
              )
            : null,
        );

      const styleSection = styleLook
        ? h('div', { className: 'dsp-style-section' },
            h('div', { className: 'dsp-colhead' }, t('shapeStyleTab')),
            h('div', { className: 'dsp-fields' },
              styleColorField('fillLabel', 'fill', styleLook.fill, true),
              styleColorField('strokeLabel', 'stroke', styleLook.stroke, false),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('strokeWidth')),
                h('select', {
                  className: 'dsp-input',
                  value: String(styleLook.strokeWidth),
                  onChange: (event) => applyStyle({ strokeWidth: Number(event.target.value) }),
                },
                [0, 0.5, 1, 1.5, 2, 3, 4, 6].map((width) =>
                  h('option', { key: width, value: String(width) }, width === 0 ? t('lineNone') : `${width}px`))),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('lineSolid')),
                h('div', { className: 'dsp-row' },
                  h('button', {
                    className: `dsp-btn ghost${styleLook.strokeStyle === 'solid' ? ' on' : ''}`,
                    onClick: () => applyStyle({ strokeStyle: 'solid' }),
                  }, t('lineSolid')),
                  h('button', {
                    className: `dsp-btn ghost${styleLook.strokeStyle === 'dashed' ? ' on' : ''}`,
                    onClick: () => applyStyle({ strokeStyle: 'dashed' }),
                  }, t('lineDashed')),
                ),
              ),
              h('div', { className: 'dsp-colhead sub' }, t('textSection')),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('fontFamilyLabel')),
                h('select', {
                  className: 'dsp-input',
                  value: styleLook.fontFamily,
                  onChange: (event) => applyStyle({ fontFamily: event.target.value }),
                }, FONT_CHOICES.map((font) => h('option', { key: font.value, value: font.value }, font.label))),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('fontSize')),
                h('select', {
                  className: 'dsp-input',
                  value: String(styleFontSize),
                  onChange: (event) => applyFontSize(selection, Number(event.target.value)),
                }, (FONT_SIZES.includes(styleFontSize) ? FONT_SIZES : [styleFontSize, ...FONT_SIZES])
                  .map((size) => h('option', { key: size, value: String(size) }, `${size}px`))),
              ),
              h('div', { className: 'dsp-row wrap dsp-text-toggles' },
                textToggle('B', t('boldLabel'), 'bold', styleLook.bold, 'dsp-toggle-bold'),
                textToggle('I', t('italicLabel'), 'italic', styleLook.italic, 'dsp-toggle-italic'),
                textToggle('U', t('underlineLabel'), 'underline', styleLook.underline, 'dsp-toggle-underline'),
                textToggle('S', t('strikeLabel'), 'strikethrough', styleLook.strikethrough, 'dsp-toggle-strike'),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('lineHeightLabel')),
                h('select', {
                  className: 'dsp-input',
                  value: String(styleLook.lineHeight),
                  onChange: (event) => applyStyle({ lineHeight: Number(event.target.value) }),
                }, [1, 1.15, 1.25, 1.4, 1.5, 1.75, 2].map((value) =>
                  h('option', { key: value, value: String(value) }, String(value)))),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('letterSpacingLabel')),
                h('select', {
                  className: 'dsp-input',
                  value: String(styleLook.letterSpacing),
                  onChange: (event) => applyStyle({ letterSpacing: Number(event.target.value) }),
                }, [0, 0.5, 1, 2, 5].map((value) => h('option', { key: value, value: String(value) }, `${value}%`))),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('textAlignLabel')),
                h('div', { className: 'dsp-row' },
                  textToggle('⇤', t('alignLeft'), 'textAlign', styleAlign === 'left', 'align', () => applyStyle({ textAlign: 'left' })),
                  textToggle('↔', t('alignCenterX'), 'textAlign', styleAlign === 'center', 'align', () => applyStyle({ textAlign: 'center' })),
                  textToggle('⇥', t('alignRight'), 'textAlign', styleAlign === 'right', 'align', () => applyStyle({ textAlign: 'right' })),
                ),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('vAlignLabel')),
                h('div', { className: 'dsp-row' },
                  textToggle('⤒', t('vTop'), 'vAlign', styleLook.vAlign === 'top', 'align', () => applyStyle({ vAlign: 'top' })),
                  textToggle('↕', t('vMiddle'), 'vAlign', styleLook.vAlign === 'middle', 'align', () => applyStyle({ vAlign: 'middle' })),
                  textToggle('⤓', t('vBottom'), 'vAlign', styleLook.vAlign === 'bottom', 'align', () => applyStyle({ vAlign: 'bottom' })),
                ),
              ),
              styleColorField('textColorLabel', 'textColor', styleLook.textColor, false),
              styleColorField('textBgLabel', 'textBackground', styleLook.textBackground, true),
              styleTarget && styleTarget.name === 'roundRect'
                ? h('div', { className: 'dsp-field-row' },
                    h('span', null, t('radiusLabel')),
                    h('input', {
                      className: 'dsp-input',
                      type: 'number',
                      min: 0,
                      max: 200,
                      key: `radius-${styleTarget.id}-${Math.round(styleLook.radius)}`,
                      defaultValue: Math.round(styleLook.radius),
                      onBlur: (event) => applyStyle({ radius: Number(event.target.value) }),
                    }),
                  )
                : null,
            ),
          )
        : null;

      const linkerLook = selected && isLinker(selected) ? readStyle(selected) : null;
      const linkerStyleSection = linkerLook
        ? h('div', { className: 'dsp-style-section' },
            h('div', { className: 'dsp-colhead' }, t('styleLine')),
            h('div', { className: 'dsp-fields' },
              styleColorField('strokeLabel', 'stroke', linkerLook.stroke, false),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('strokeWidth')),
                h('select', {
                  className: 'dsp-input',
                  value: String(linkerLook.strokeWidth),
                  onChange: (event) => applyStyle({ strokeWidth: Number(event.target.value) }),
                },
                [0.5, 1, 1.5, 2, 3, 4, 6].map((width) =>
                  h('option', { key: width, value: String(width) }, `${width}px`))),
              ),
              h('div', { className: 'dsp-field-row' },
                h('span', null, t('lineSolid')),
                h('div', { className: 'dsp-row' },
                  h('button', {
                    className: `dsp-btn ghost${linkerLook.strokeStyle === 'solid' ? ' on' : ''}`,
                    onClick: () => applyStyle({ strokeStyle: 'solid' }),
                  }, t('lineSolid')),
                  h('button', {
                    className: `dsp-btn ghost${linkerLook.strokeStyle === 'dashed' ? ' on' : ''}`,
                    onClick: () => applyStyle({ strokeStyle: 'dashed' }),
                  }, t('lineDashed')),
                ),
              ),
            ),
          )
        : null;

      const inspector = h(
        'div',
        { className: 'dsp-tabbody' },        selection.length === 0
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
                styleSection,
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
                : null,
              linkerStyleSection,
              !isLinker(selected)
                ? h(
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
                  )
                : null,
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
              styleSection,
              h('div', { className: 'dsp-row' },
                h('button', { className: 'dsp-btn', onClick: deleteSelection }, t('delete')),
                h('button', { className: 'dsp-btn ghost', onClick: bringToFront }, t('toFront')),
              ),
              h('p', { className: 'dsp-hint' }, t('selectionHint')),
            ),
      );

      /* ---- page styles ---- */

      const GRID_BUCKETS = [
        { key: 'small', label: t('gridSmall'), size: 10 },
        { key: 'normal', label: t('gridNormal'), size: 15 },
        { key: 'large', label: t('gridLarge'), size: 20 },
        { key: 'huge', label: t('gridHuge'), size: 30 },
      ];
      const gridBucket = GRID_BUCKETS.find((bucket) => bucket.size === page.gridSize) || null;
      const PAGE_PRESETS = [
        { key: 'custom', label: `${t('pageCustom')}(${page.width}*${page.height}px)` },
        { key: 'a3', label: t('pageA3'), width: 1500, height: 2100 },
        { key: 'a4', label: t('pageA4'), width: 1050, height: 1500 },
        { key: 'a5', label: t('pageA5'), width: 750, height: 1050 },
      ];
      const pagePresetKey =
        (PAGE_PRESETS.find((preset) => preset.width === page.width && preset.height === page.height) || {}).key || 'custom';
      const BG_SWATCHES = [
        'transparent',
        '#ffffff',
        '#fdf6e3',
        '#f1f5f9',
        '#dbeafe',
        '#e0f2fe',
        '#dcfce7',
        '#fef9c3',
        '#fee2e2',
        '#f3e8ff',
        '#e5e7eb',
        '#111827',
      ];

      const pageStylePanel = h(
        'div',
        { className: 'dsp-tabbody' },
        h('div', { className: 'dsp-fields' },
          h('div', { className: 'dsp-field-row' },
            h('span', null, t('bgColor')),
            h('button', {
              className: `dsp-swatch${page.backgroundColor === 'transparent' ? ' transparent' : ''}`,
              style: page.backgroundColor === 'transparent' ? undefined : { background: page.backgroundColor },
              title: page.backgroundColor,
              onClick: () => setColorOpen((current) => !current),
            }),
          ),
          colorOpen
            ? h('div', { className: 'dsp-colors' },
                BG_SWATCHES.map((color) =>
                  h('button', {
                    key: color,
                    className: `dsp-color${page.backgroundColor === color ? ' on' : ''}${color === 'transparent' ? ' transparent' : ''}`,
                    style: color === 'transparent' ? undefined : { background: color },
                    title: color === 'transparent' ? t('transparentColor') : color,
                    onClick: () => {
                      patchPage({ backgroundColor: color });
                      setColorOpen(false);
                    },
                  }),
                ),
                h('label', { className: 'dsp-color pick', title: t('bgColor') },
                  '🎨',
                  h('input', {
                    type: 'color',
                    value: page.backgroundColor === 'transparent' ? '#ffffff' : page.backgroundColor,
                    onChange: (event) => {
                      patchPage({ backgroundColor: event.target.value });
                      setColorOpen(false);
                    },
                  }),
                ),
              )
            : null,
          h('div', { className: 'dsp-field' },
            h('span', null, t('pageSize')),
            h('select', {
              className: 'dsp-input',
              value: pagePresetKey,
              disabled: !model,
              onChange: (event) => {
                const preset = PAGE_PRESETS.find((row) => row.key === event.target.value);
                if (preset && preset.width) setPageSize(preset.width, preset.height);
              },
            }, PAGE_PRESETS.map((preset) => h('option', { key: preset.key, value: preset.key }, preset.label))),
            h('div', { className: 'dsp-row' },
              h('input', {
                key: `page-w-${Math.round(page.width)}`,
                className: 'dsp-input',
                type: 'number',
                min: 100,
                max: 20000,
                defaultValue: Math.round(page.width),
                disabled: !model,
                onBlur: (event) => setPageSize(event.target.value, page.height),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                },
              }),
              h('button', {
                className: 'dsp-btn ghost square',
                title: t('swapWH'),
                disabled: !model,
                onClick: () => setPageSize(page.height, page.width),
              }, '⇄'),
              h('input', {
                key: `page-h-${Math.round(page.height)}`,
                className: 'dsp-input',
                type: 'number',
                min: 100,
                max: 20000,
                defaultValue: Math.round(page.height),
                disabled: !model,
                onBlur: (event) => setPageSize(page.width, event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                },
              }),
            ),
          ),
          h('label', { className: 'dsp-check' },
            h('input', { type: 'checkbox', checked: printGuides, onChange: togglePrintGuides }),
            t('printGuides'),
          ),
          h('label', { className: 'dsp-check' },
            h('input', {
              type: 'checkbox',
              checked: page.showGrid,
              disabled: !model,
              onChange: (event) => patchPage({ showGrid: event.target.checked }),
            }),
            t('showGrid'),
          ),
          h('div', { className: 'dsp-field-row' },
            h('span', null, t('gridBucket')),
            h('select', {
              className: 'dsp-input',
              value: gridBucket ? gridBucket.key : 'custom',
              disabled: !model,
              onChange: (event) => {
                const bucket = GRID_BUCKETS.find((row) => row.key === event.target.value);
                if (bucket) patchPage({ gridSize: bucket.size });
              },
            },
            GRID_BUCKETS.map((bucket) => h('option', { key: bucket.key, value: bucket.key }, bucket.label)),
            gridBucket ? null : h('option', { value: 'custom' }, t('gridCustom')),
            ),
          ),
          h('div', { className: 'dsp-field-row' },
            h('span', null, t('gridCell')),
            h('input', {
              className: 'dsp-input',
              type: 'number',
              min: 5,
              max: 200,
              step: 5,
              value: page.gridSize,
              disabled: !model,
              onChange: (event) => patchPage({ gridSize: Math.max(5, Math.min(200, Math.round(Number(event.target.value) || 30))) }),
            }),
          ),
        ),
      );

      const rightPanel = h(
        'div',
        { className: 'dsp-right' },
        h('div', { className: 'dsp-tabs' },
          h('button', { className: `dsp-tab${rightTab === 'page' ? ' on' : ''}`, onClick: () => setRightTab('page') }, t('pageStyleTab')),
          h('button', { className: `dsp-tab${rightTab === 'shape' ? ' on' : ''}`, onClick: () => setRightTab('shape') }, t('shapeStyleTab')),
        ),
        rightTab === 'page' ? pageStylePanel : inspector,
      );

      const statusBar = h(
        'div',
        { className: 'dsp-status' },
        h('div', { className: 'dsp-pagetabs' },
          h('span', { className: 'dsp-pagetab on' }, t('canvasTab')),
          h('button', { className: 'dsp-pagetab add', disabled: !model, title: t('newCanvas'), onClick: openCreator }, '+'),
        ),
        h('div', { className: 'dsp-status-mid' },
          model
            ? `${t('counts', { shapes: shapes.length, lines: linkers.length })}${selection.length > 1 ? ` · ${t('multiSelected', { count: selection.length })}` : ''}`
            : t('noModel'),
        ),
        h('div', { className: 'dsp-status-right' },
          h('button', { className: 'dsp-icon-btn', title: t('zoomOut'), onClick: () => zoomBy(1 / 1.25) }, '−'),
          h('input', {
            className: 'dsp-zoom-range',
            type: 'range',
            min: 8,
            max: 300,
            step: 1,
            value: Math.round(zoom * 100),
            onChange: (event) => zoomToPercent(Number(event.target.value)),
          }),
          h('button', { className: 'dsp-icon-btn', title: t('zoomIn'), onClick: () => zoomBy(1.25) }, '+'),
          h('button', { className: 'dsp-btn ghost zoomval', title: t('zoomReset'), onClick: resetZoom }, `${Math.round(zoom * 100)}%`),
          h('button', { className: 'dsp-btn ghost', disabled: !model, onClick: () => fitTo(model) }, t('zoomFit')),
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
            const look = readStyle(row.element);
            const width = look.strokeWidth > 0 ? look.strokeWidth : 1.5;
            return h('polyline', {
              key: row.id,
              points: points.map((point) => `${point.x},${point.y}`).join(' '),
              fill: 'none',
              stroke: look.stroke,
              strokeWidth: width,
              strokeDasharray: look.strokeStyle === 'dashed' ? `${width * 4} ${width * 3}` : undefined,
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
        const look = readStyle(element);
        worldChildren.push(
          h(
            'div',
            {
              key: row.id,
              'data-shape-id': row.id,
              className: `dsp-shape${textKind ? ' textonly' : ''}${isSelected ? ' on' : ''}${isLocked(element) ? ' locked' : ''}`,
              style: {
                left: `${row.rect.x}px`,
                top: `${row.rect.y}px`,
                width: `${row.rect.w}px`,
                height: `${row.rect.h}px`,
                zIndex: Number((element.props || {}).zindex) || 0,
              },
              onPointerDown: (event) => onShapePointerDown(event, row.id),
              onDoubleClick: () => beginInlineEdit(row.id),
            },
            textKind ? null : shapeGeometrySvg(element, row.rect, look),
            h('div', {
              className: `dsp-text v-${look.vAlign}`,
              style: {
                left: `${row.rect.w < 40 ? 10 : 6}px`,
                right: `${row.rect.w < 40 ? 10 : 6}px`,
                paddingTop: look.vAlign === 'top' ? '4px' : 0,
                fontSize: `${fontSize}px`,
                fontFamily: look.fontFamily,
                lineHeight: String(look.lineHeight),
                letterSpacing: look.letterSpacing ? `${(fontSize * look.letterSpacing) / 100}px` : undefined,
                textAlign: (element.fontStyle || {}).textAlign || 'center',
                fontWeight: look.bold ? 700 : undefined,
                fontStyle: look.italic ? 'italic' : undefined,
                textDecoration: [look.underline ? 'underline' : '', look.strikethrough ? 'line-through' : '']
                  .filter(Boolean)
                  .join(' ') || undefined,
                color: look.textColor,
              },
            },
            h('span', {
              className: 'dsp-text-inner',
              style: look.textBackground === 'none' ? undefined : { background: look.textBackground },
              dangerouslySetInnerHTML: { __html: html },
            })),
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

      /* Inline text editor: a textarea laid over the shape, in world coordinates. */
      if (editing && elements[editing.id]) {
        const target = elements[editing.id];
        const editRect = rectOf(target);
        const editFontSize = Number((target.fontStyle || {}).size) || 12;
        worldChildren.push(
          h('textarea', {
            key: 'inline-edit',
            className: 'dsp-inline-edit',
            value: editing.value,
            autoFocus: true,
            style: {
              left: `${editRect.x}px`,
              top: `${editRect.y}px`,
              width: `${Math.max(60, editRect.w)}px`,
              height: `${Math.max(28, editRect.h)}px`,
              fontSize: `${editFontSize}px`,
              textAlign: (target.fontStyle || {}).textAlign || 'center',
            },
            onPointerDown: (event) => event.stopPropagation(),
            onChange: (event) => setEditing((current) => (current ? { ...current, value: event.target.value } : current)),
            onBlur: commitInlineEdit,
            onKeyDown: (event) => {
              event.stopPropagation();
              if (event.key === 'Escape') {
                event.preventDefault();
                setEditing(null);
              }
            },
          }),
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
        const draftStrokeShape = draft.mode === 'draw' && (shapeKind === 'arrow' || shapeKind === 'straightLine');
        if (draft.mode === 'link' || draftStrokeShape) {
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

      /* A4 print guides are an editor aid: drawn on top, never written to the file. */
      if (model && printGuides) {
        const guides = [];
        for (let y = 0; y < page.height; y += 1500) {
          for (let x = 0; x < page.width; x += 1050) guides.push({ x, y });
        }
        worldChildren.push(
          h(
            'svg',
            {
              key: 'print-guides',
              className: 'dsp-guides',
              width: page.width,
              height: page.height,
              viewBox: `0 0 ${page.width} ${page.height}`,
            },
            guides.map((guide, index) =>
              h('rect', {
                key: `guide-${index}`,
                x: guide.x + 0.5,
                y: guide.y + 0.5,
                width: Math.max(1, Math.min(1050, page.width - guide.x) - 1),
                height: Math.max(1, Math.min(1500, page.height - guide.y) - 1),
                fill: 'none',
                stroke: 'var(--dsw-alias-brand-primary)',
                strokeWidth: 1,
                strokeDasharray: '6 4',
                opacity: 0.55,
              }),
            ),
          ),
        );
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
          onDragOver: (event) => {
            if (!model) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
          },
          onDrop: (event) => {
            const key = event.dataTransfer ? event.dataTransfer.getData('application/x-posf-item') : '';
            if (!key) return;
            event.preventDefault();
            dropPaletteItem(key, pointToWorld(event.clientX, event.clientY));
          },
          onDoubleClick: () => {
            if (poly) finishPoly();
          },
          onContextMenu: (event) => {
            event.preventDefault();
            const pageNode = pageRef.current;
            if (!pageNode) return;
            const holder = event.target && event.target.closest ? event.target.closest('[data-shape-id]') : null;
            const shapeId = holder ? holder.getAttribute('data-shape-id') : null;
            if (shapeId && !selection.includes(shapeId)) setSelection([shapeId]);
            const pageRect = pageNode.getBoundingClientRect();
            setContextMenu({
              x: Math.max(4, Math.min(event.clientX - pageRect.left, pageRect.width - 180)),
              y: Math.max(4, Math.min(event.clientY - pageRect.top, pageRect.height - 240)),
              onShape: Boolean(shapeId),
            });
          },
        },
        model
          ? h(
              'div',
              {
                ref: worldRef,
                className: `dsp-world${page.showGrid ? '' : ' nogrid'}`,
                style: {
                  width: `${page.width}px`,
                  height: `${page.height}px`,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  backgroundColor: page.backgroundColor === 'transparent' ? undefined : page.backgroundColor,
                  backgroundSize: page.showGrid
                    ? `${page.gridSize * 5}px ${page.gridSize * 5}px, ${page.gridSize * 5}px ${page.gridSize * 5}px, ${page.gridSize}px ${page.gridSize}px, ${page.gridSize}px ${page.gridSize}px`
                    : undefined,
                },
              },
              worldChildren,
            )
          : h('div', { className: 'dsp-empty' }, h('p', null, t('emptyHint'))),
        h('div', { className: 'dsp-canvas-hint' }, t(tool === 'poly' ? 'polyHint' : 'canvasHint')),
      );

      /* ---- dialogs: folder picker + new canvas ---- */

      const browserEntries = browser
        ? (() => {
            const rows = browser.entries || [];
            const query = String(browser.search || '').trim().toLowerCase();
            return query ? rows.filter((entry) => entry.name.toLowerCase().includes(query)) : rows;
          })()
        : [];

      const browserCrumbs = browser && browser.dir
        ? (() => {
            const dir = browser.dir;
            const parts = dir.split(/[\\/]+/).filter(Boolean);
            const rows = [];
            let acc = '';
            if (/^[A-Za-z]:$/.test(parts[0] || '')) {
              acc = `${parts[0]}\\`;
              rows.push({ label: parts[0], path: acc });
            } else if (dir.startsWith('\\\\')) {
              acc = `\\\\${parts[0] || ''}`;
              rows.push({ label: `\\\\${parts[0] || ''}`, path: acc });
            }
            for (let index = 1; index < parts.length; index += 1) {
              acc = acc.endsWith('\\') || acc.endsWith('/') ? `${acc}${parts[index]}` : `${acc}\\${parts[index]}`;
              rows.push({ label: parts[index], path: acc });
            }
            return rows;
          })()
        : [];

      const fileBrowserDialog = browser
        ? h(
            'div',
            {
              className: 'dsp-dialog',
              onMouseDown: (event) => {
                if (event.target === event.currentTarget) setBrowser(null);
              },
            },
            h('div', { className: 'dsp-dialog-card wide' },
              h('div', { className: 'dsp-dialog-title' },
                t(browser.mode === 'save' ? 'dialogSave' : browser.mode === 'dir' ? 'dialogDir' : 'dialogOpen')),
              h('div', { className: 'dsp-fs-roots' },
                (browser.roots || []).map((root) =>
                  h('button', {
                    key: root.path,
                    className: `dsp-chip${browser.dir === root.path ? ' on' : ''}`,
                    title: root.path,
                    onClick: () => void readDir(root.path, Boolean(browser.all)),
                  }, root.label),
                ),
              ),
              h('div', { className: 'dsp-fs-pathbar' },
                h('button', {
                  className: 'dsp-btn ghost square',
                  disabled: !browser.parent,
                  title: t('fsUp'),
                  onClick: () => {
                    if (browser.parent) void readDir(browser.parent, Boolean(browser.all));
                  },
                }, '↑'),
                h('div', { className: 'dsp-fs-crumbs' },
                  browserCrumbs.map((crumb, index) =>
                    h('span', { key: crumb.path, className: 'dsp-crumb-wrap' },
                      index > 0 ? h('span', { className: 'dsp-crumb-sep' }, '›') : null,
                      h('button', {
                        className: 'dsp-crumb',
                        title: crumb.path,
                        onClick: () => void readDir(crumb.path, Boolean(browser.all)),
                      }, crumb.label),
                    ),
                  ),
                ),
              ),
              h('div', { className: 'dsp-fs-toolbar' },
                h('input', {
                  className: 'dsp-input',
                  value: browser.search || '',
                  placeholder: t('fsSearch'),
                  onChange: (event) => setBrowser((current) => (current ? { ...current, search: event.target.value } : current)),
                }),
                h('label', { className: 'dsp-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: Boolean(browser.all),
                    onChange: (event) => void readDir(browser.dir, event.target.checked),
                  }),
                  t('fsShowAll'),
                ),
              ),
              h('div', { className: 'dsp-fs-list' },
                browser.loading
                  ? h('div', { className: 'dsp-muted pad' }, t('fsLoading'))
                  : browser.error
                    ? h('div', { className: 'dsp-fs-error' }, browser.error)
                    : browserEntries.length === 0
                      ? h('div', { className: 'dsp-muted pad' }, t('fsEmpty'))
                      : browserEntries.map((entry) =>
                          h(
                            'button',
                            {
                              key: entry.path,
                              className: `dsp-fs-row${browser.selected === entry.path ? ' on' : ''}${entry.kind === 'dir' ? ' dir' : ''}`,
                              title: entry.path,
                              onClick: () => setBrowser((current) => (current
                                ? {
                                    ...current,
                                    selected: entry.path,
                                    filename: entry.kind === 'file' && current.mode !== 'dir' ? entry.name : current.filename,
                                  }
                                : current)),
                              onDoubleClick: () => enterEntry(entry),
                            },
                            h('span', { className: 'ico' }, entry.kind === 'dir' ? '📁' : '📄'),
                            h('span', { className: 'name' }, entry.name),
                            h('span', { className: 'meta' },
                              entry.kind === 'dir'
                                ? ''
                                : `${Math.max(1, Math.round((entry.bytes || 0) / 1024))} KB · ${String(entry.modified || '').slice(0, 10)}`),
                          ),
                        ),
              ),
              h('div', { className: 'dsp-fs-foot' },
                h('input', {
                  className: 'dsp-input',
                  value: browser.filename || '',
                  placeholder: t('fsFileName'),
                  onChange: (event) => setBrowser((current) => (current ? { ...current, filename: event.target.value } : current)),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') confirmBrowser();
                  },
                }),
                h('button', { className: 'dsp-btn ghost', onClick: () => setBrowser(null) }, t('cancel')),
                h('button', { className: 'dsp-btn primary', disabled: browser.loading, onClick: confirmBrowser },
                  browser.mode === 'save' ? t('saveAsConfirm') : browser.mode === 'dir' ? t('fsSelect') : t('fsOpen')),
              ),
              h('p', { className: 'dsp-hint' }, t('fsHint')),
            ),
          )
        : null;

      const SIZE_PRESETS = [
        { label: '1600×900', width: 1600, height: 900 },
        { label: '2330×1500', width: 2330, height: 1500 },
        { label: 'A4 1050×1500', width: 1050, height: 1500 },
      ];

      const creatorDialog = creator
        ? h('div', {
            className: 'dsp-dialog',
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) setCreator(null);
            },
          },
          h('div', { className: 'dsp-dialog-card' },
            h('div', { className: 'dsp-dialog-title' }, t('dialogNew')),
            h('div', { className: 'dsp-field' },
              h('span', null, t('fsLocation')),
              h('div', { className: 'dsp-row' },
                h('input', {
                  className: 'dsp-input',
                  value: creator.dir,
                  onChange: (event) => setCreator({ ...creator, dir: event.target.value }),
                }),
                h('button', { className: 'dsp-btn ghost', onClick: () => openBrowser('dir', creator.dir) }, t('fsBrowse')),
              ),
            ),
            h('div', { className: 'dsp-field' },
              h('span', null, t('fsFileName')),
              h('input', {
                className: 'dsp-input',
                value: creator.filename,
                onChange: (event) => setCreator({ ...creator, filename: event.target.value }),
              }),
            ),
            h('div', { className: 'dsp-field' },
              h('span', null, t('sizePreset')),
              h('div', { className: 'dsp-row wrap' },
                SIZE_PRESETS.map((preset) =>
                  h('button', {
                    key: preset.label,
                    className: `dsp-chip${Number(creator.width) === preset.width && Number(creator.height) === preset.height ? ' on' : ''}`,
                    onClick: () => setCreator({ ...creator, width: preset.width, height: preset.height }),
                  }, preset.label),
                ),
              ),
              h('div', { className: 'dsp-row' },
                h('input', {
                  className: 'dsp-input',
                  type: 'number',
                  min: 100,
                  max: 20000,
                  value: creator.width,
                  onChange: (event) => setCreator({ ...creator, width: event.target.value }),
                }),
                h('span', { className: 'dsp-muted' }, '×'),
                h('input', {
                  className: 'dsp-input',
                  type: 'number',
                  min: 100,
                  max: 20000,
                  value: creator.height,
                  onChange: (event) => setCreator({ ...creator, height: event.target.value }),
                }),
              ),
            ),
            h('div', { className: 'dsp-row end' },
              h('button', { className: 'dsp-btn ghost', onClick: () => setCreator(null) }, t('cancel')),
              h('button', { className: 'dsp-btn primary', disabled: busy === 'new', onClick: () => void createCanvas() }, t('fsCreate')),
            ),
          ),
        )
        : null;

      const CONTEXT_ITEMS = [
        { label: t('copy'), disabled: selection.length === 0, action: () => copySelection() },
        { label: t('paste'), disabled: !model, action: () => void pasteSelection() },
        { label: t('delete'), disabled: selection.length === 0, action: deleteSelection },
        { sep: true },
        { label: t('toFront'), disabled: selection.length === 0, action: bringToFront },
        { label: t('toBack'), disabled: selection.length === 0, action: () => shiftLayers('back') },
        { label: t('raise'), disabled: selection.length === 0, action: () => shiftLayers('up') },
        { label: t('lower'), disabled: selection.length === 0, action: () => shiftLayers('down') },
        { sep: true },
        { label: t('groupAction'), disabled: selection.length < 2, action: groupSelection },
        { label: t('ungroupAction'), disabled: selection.length === 0, action: ungroupSelection },
        { sep: true },
        { label: t('lockLabel'), disabled: selection.length === 0, action: () => setSelectionLocked(true) },
        { label: t('unlockLabel'), disabled: selection.length === 0, action: () => setSelectionLocked(false) },
      ];

      const contextMenuEl = contextMenu
        ? h('div', {
            className: 'dsp-context',
            style: { left: `${contextMenu.x}px`, top: `${contextMenu.y}px` },
            onMouseDown: (event) => event.stopPropagation(),
            onContextMenu: (event) => event.preventDefault(),
          },
          CONTEXT_ITEMS.map((item, index) =>
            item.sep
              ? h('div', { key: `ctx-sep-${index}`, className: 'dsp-menu-sep' })
              : h('button', {
                  key: `ctx-${index}`,
                  className: 'dsp-menu-item',
                  disabled: item.disabled,
                  onClick: () => {
                    setContextMenu(null);
                    item.action();
                  },
                }, h('span', { className: 'lbl' }, item.label)),
          ),
        )
        : null;

      return h(
        'div',
        {
          className: 'dsp-page',
          ref: pageRef,
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) {
              setOpenMenu(null);
              setColorOpen(false);
              setStylePopover(null);
              setContextMenu(null);
            }
            const holder = event.target && event.target.closest
              ? event.target.closest('.dsp-menu, .dsp-colors, .dsp-swatch, .dsp-context')
              : null;
            if (!holder) {
              if (openMenu || colorOpen || stylePopover) {
                setOpenMenu(null);
                setColorOpen(false);
                setStylePopover(null);
              }
              if (contextMenu) setContextMenu(null);
            }
          },
        },
        styleTag,
        menuBar,
        toolbar,
        h('div', { className: 'dsp-body' },
          leftPanel,
          canvas,
          rightPanel,
        ),
        statusBar,
        message ? h('div', { className: `dsp-toast ${message.tone}` }, message.text) : null,
        contextMenuEl,
        fileBrowserDialog,
        creatorDialog,
      );
    }

/* ===== src/50-css.js ===== */
    /* ------------------------------------------------------------------ *
     * Styles — host theme tokens only; rendered in the tree
     * ------------------------------------------------------------------ */

    const CSS = `
.dsp-page,.dsp-page *{box-sizing:border-box}
.dsp-page{display:flex;flex-direction:column;height:100%;min-height:0;width:100%;
  color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);position:relative}
.dsp-menubar{display:flex;align-items:center;gap:10px;flex:none;padding:6px 12px;
  border-bottom:.5px solid var(--dsw-alias-border-l1);flex-wrap:nowrap;position:relative;z-index:20}
.dsp-menus{display:flex;align-items:center;gap:2px;position:relative}
.dsp-menu{position:relative}
.dsp-menu-btn{height:26px;padding:0 10px;font:inherit;font-size:12px;cursor:pointer;border:0;
  color:var(--dsw-alias-label-primary);background:transparent;border-radius:var(--dsw-radius-sm)}
.dsp-menu-btn:hover,.dsp-menu-btn.on{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-menu-panel{position:absolute;left:0;top:30px;min-width:190px;padding:4px;display:flex;flex-direction:column;
  background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l2);
  border-radius:var(--dsw-radius-md,8px);box-shadow:0 12px 32px rgba(0,0,0,.22);z-index:60}
.dsp-menu-item{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;
  padding:6px 10px;font:inherit;font-size:12px;text-align:left;cursor:pointer;border:0;
  border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary);background:transparent}
.dsp-menu-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsp-menu-item:disabled{opacity:.45;cursor:default}
.dsp-menu-item .sc{font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dsp-menu-sep{height:.5px;background:var(--dsw-alias-border-l1);margin:4px 6px}
.dsp-context{position:absolute;z-index:70;min-width:168px;padding:4px;display:flex;flex-direction:column;
  background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l2);
  border-radius:var(--dsw-radius-md,8px);box-shadow:0 12px 32px rgba(0,0,0,.22)}
.dsp-shape.locked{pointer-events:none;opacity:.92}
.dsp-tree-row .lock{flex:none;font-size:10px;opacity:.8}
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
.dsp-toolrow{display:flex;align-items:center;gap:8px;flex:none;padding:5px 12px;
  border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-wrap:wrap}
.dsp-icon-btn{width:28px;height:26px;display:inline-flex;align-items:center;justify-content:center;
  font:inherit;font-size:13px;cursor:pointer;border-radius:var(--dsw-radius-sm);
  color:var(--dsw-alias-label-secondary);background:transparent;border:.5px solid transparent}
.dsp-icon-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsp-icon-btn:disabled{opacity:.4;cursor:default}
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
.dsp-left,.dsp-right{width:230px;flex:none;display:flex;flex-direction:column;min-height:0;
  background:var(--dsw-alias-bg-layer-1)}
.dsp-left{border-right:.5px solid var(--dsw-alias-border-l1)}
.dsp-right{width:262px;border-left:.5px solid var(--dsw-alias-border-l1)}
.dsp-tabs{display:flex;align-items:center;gap:2px;flex:none;padding:6px 8px 0;
  border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dsp-tab{height:28px;padding:0 10px;font:inherit;font-size:12px;cursor:pointer;background:transparent;
  border:0;border-bottom:2px solid transparent;color:var(--dsw-alias-label-secondary)}
.dsp-tab.on{color:var(--dsw-alias-label-primary);font-weight:600;border-bottom-color:var(--dsw-alias-brand-primary)}
.dsp-tabbody{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column}
.dsp-palette{flex:1;min-height:0;overflow:auto;padding:10px}
.dsp-palette-group{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:8px}
.dsp-palette-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.dsp-palette-item{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;
  padding:8px 2px 6px;cursor:grab;font:inherit;font-size:9px;color:var(--dsw-alias-label-secondary);
  background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l1);
  border-radius:var(--dsw-radius-sm);min-width:0;overflow:hidden}
.dsp-palette-item:active{cursor:grabbing}
.dsp-palette-item .glyph{font-size:17px;line-height:1;color:var(--dsw-alias-label-primary)}
.dsp-palette-svg{color:var(--dsw-alias-label-primary);display:block}
.dsp-palette-item .name{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.1}
.dsp-palette-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-palette-item.on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary)}
.dsp-swatch{width:56px;height:24px;border-radius:var(--dsw-radius-sm);cursor:pointer;
  border:.5px solid var(--dsw-alias-border-l2)}
.dsp-swatch.transparent,.dsp-color.transparent{background-color:#fff;
  background-image:linear-gradient(45deg,#cfcfcf 25%,transparent 25%),linear-gradient(-45deg,#cfcfcf 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#cfcfcf 75%),linear-gradient(-45deg,transparent 75%,#cfcfcf 75%);
  background-size:10px 10px;background-position:0 0,0 5px,5px -5px,-5px 0}
.dsp-colors{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px}
.dsp-color{width:22px;height:22px;border-radius:4px;cursor:pointer;position:relative;
  border:.5px solid var(--dsw-alias-border-l2)}
.dsp-color.on{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsp-color.pick{display:inline-flex;align-items:center;justify-content:center;font-size:12px;overflow:hidden}
.dsp-color.pick input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.dsp-field-row{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsp-field-row>span{flex:0 0 60px}
.dsp-field-row .dsp-input{flex:1}
.dsp-status{display:flex;align-items:center;gap:12px;flex:none;height:34px;padding:0 10px;
  border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);
  font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsp-pagetabs{display:flex;align-items:center;gap:4px}
.dsp-pagetab{height:24px;padding:0 10px;font-size:11px;color:var(--dsw-alias-label-secondary);
  background:transparent;border:.5px solid transparent;border-bottom:0;cursor:pointer;
  border-radius:var(--dsw-radius-sm) var(--dsw-radius-sm) 0 0}
.dsp-pagetab.on{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);
  border-color:var(--dsw-alias-border-l1)}
.dsp-pagetab.add{font-size:14px;line-height:1;cursor:pointer}
.dsp-status-mid{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsp-status-right{display:flex;align-items:center;gap:6px}
.dsp-zoom-range{width:120px;accent-color:var(--dsw-alias-brand-primary)}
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
.dsp-world.nogrid{background-image:none}
.dsp-guides{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.dsp-inline-edit{position:absolute;z-index:30;resize:none;box-sizing:border-box;padding:4px 6px;
  border:1.5px solid var(--dsw-alias-brand-primary);border-radius:2px;outline:none;
  background:#fff;color:#1a1a1a;font-family:"Microsoft YaHei",Arial,sans-serif;line-height:1.4;overflow:hidden}
.dsp-canvas-hint{position:absolute;left:12px;bottom:10px;padding:4px 9px;border-radius:999px;
  font-size:10px;line-height:1.6;pointer-events:none;white-space:nowrap;
  color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);
  border:.5px solid var(--dsw-alias-border-l1);opacity:.92}
.dsp-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center;padding:24px}
.dsp-linkers{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.dsp-shape{position:absolute;background:transparent;border:0;cursor:move;overflow:visible}
.dsp-shape-svg{position:absolute;left:0;top:0;display:block;pointer-events:none;overflow:visible}
.dsp-shape.textonly{background:transparent;border:0}
.dsp-style-section{border-top:.5px solid var(--dsw-alias-border-l1);margin-top:4px}
.dsp-style-section .dsp-colhead{border-bottom:0;padding:8px 12px 2px}
.dsp-btn.on{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover));
  border-color:var(--dsw-alias-border-l2)}
.dsp-shape.on{outline:1.5px solid var(--dsw-alias-brand-primary);outline-offset:0}
.dsp-text{position:absolute;top:0;bottom:0;display:flex;flex-direction:column;
  font-family:"Microsoft YaHei",Arial,sans-serif;line-height:1.4;color:#1a1a1a;word-break:break-all;
  overflow:hidden;pointer-events:none}
.dsp-text.v-middle{justify-content:center}
.dsp-text.v-bottom{justify-content:flex-end}
.dsp-text-inner{display:block;width:100%}
.dsp-text-toggles{gap:4px;padding-top:2px}
.dsp-toggle{width:28px;height:26px;padding:0;font-size:13px;line-height:1}
.dsp-toggle.dsp-toggle-bold{font-weight:700}
.dsp-toggle.dsp-toggle-italic{font-style:italic;font-family:Georgia,serif}
.dsp-toggle.dsp-toggle-underline{text-decoration:underline}
.dsp-toggle.dsp-toggle-strike{text-decoration:line-through}
.dsp-toggle.align{font-size:14px}
.dsp-fields .dsp-colhead.sub{padding:6px 0 0;border-bottom:0;background:transparent}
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
.dsp-dialog-card.wide{width:min(760px,92vw);max-height:84vh;min-height:0}
.dsp-chip{height:24px;padding:0 10px;font:inherit;font-size:11px;cursor:pointer;white-space:nowrap;
  color:var(--dsw-alias-label-secondary);background:transparent;
  border:.5px solid var(--dsw-alias-border-l2);border-radius:999px}
.dsp-chip:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-chip.on{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary)}
.dsp-fs-roots{display:flex;flex-wrap:wrap;gap:6px;flex:none}
.dsp-fs-pathbar{display:flex;align-items:center;gap:6px;flex:none;min-width:0}
.dsp-fs-crumbs{display:flex;align-items:center;flex-wrap:nowrap;overflow:auto;min-width:0;flex:1;height:28px;
  padding:0 8px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);
  border:.5px solid var(--dsw-alias-border-l1)}
.dsp-crumb-wrap{display:inline-flex;align-items:center;gap:4px;flex:none}
.dsp-crumb{font:inherit;font-size:12px;color:var(--dsw-alias-label-primary);background:transparent;
  border:0;cursor:pointer;padding:0 2px;white-space:nowrap}
.dsp-crumb:hover{color:var(--dsw-alias-brand-primary)}
.dsp-crumb-sep{color:var(--dsw-alias-label-secondary);font-size:11px}
.dsp-fs-toolbar{display:flex;align-items:center;gap:10px;flex:none}
.dsp-fs-toolbar .dsp-input{flex:1}
.dsp-fs-list{flex:1;min-height:0;max-height:44vh;overflow:auto;display:flex;flex-direction:column;
  border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}
.dsp-fs-row{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:6px 10px;
  font:inherit;font-size:12px;cursor:pointer;color:var(--dsw-alias-label-primary);
  background:transparent;border:0;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dsp-fs-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsp-fs-row.on{background:var(--dsw-alias-interactive-bg-selected,var(--dsw-alias-interactive-bg-hover))}
.dsp-fs-row .ico{flex:none;width:16px;text-align:center;font-size:12px}
.dsp-fs-row .name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsp-fs-row .meta{flex:none;font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dsp-fs-row.dir .name{font-weight:600}
.dsp-fs-error{padding:10px 12px;font-size:12px;color:var(--dsw-alias-state-error-primary,var(--dsw-alias-label-primary))}
.dsp-fs-foot{display:flex;align-items:center;gap:8px;flex:none}
.dsp-fs-foot .dsp-input{flex:1}
`;

/* ===== src/60-register.js ===== */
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
