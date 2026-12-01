/**
 * dsh-posf-studio — format layer.
 *
 * A ProcessOn `.posf` is a ZIP with `meta.json` plus `files/<canvasId>.pos`;
 * the `.pos` is the diagram JSON itself. This module reads both, writes both,
 * and derives the summaries the tools and the canvas need.
 *
 * Only node:* builtins here: Route A forbids bare package specifiers.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, basename, extname, join } from 'node:path';
import { inflateRawSync } from 'node:zlib';

/* ------------------------------------------------------------------ crc32 */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value;
  }
  return table;
})();

function crc32(buffer) {
  let value = -1;
  for (let index = 0; index < buffer.length; index += 1) {
    value = CRC_TABLE[(value ^ buffer[index]) & 0xff] ^ (value >>> 8);
  }
  return (value ^ -1) >>> 0;
}

/* -------------------------------------------------------------------- zip */

/** Read a ZIP buffer into name → Buffer. Handles stored and deflated entries. */
export function readZip(buffer) {
  let end = -1;
  for (let index = buffer.length - 22; index >= 0 && index >= buffer.length - 65558; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) {
      end = index;
      break;
    }
  }
  if (end < 0) throw new Error('not a zip archive (no end-of-central-directory record)');

  const total = buffer.readUInt16LE(end + 10);
  let pointer = buffer.readUInt32LE(end + 16);
  const files = new Map();

  for (let index = 0; index < total; index += 1) {
    if (buffer.readUInt32LE(pointer) !== 0x02014b50) throw new Error('corrupt zip central directory');
    const method = buffer.readUInt16LE(pointer + 10);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const rawName = buffer.subarray(pointer + 46, pointer + 46 + nameLength);
    const name = rawName.toString('utf8');

    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const raw = buffer.subarray(start, start + compressedSize);
    files.set(name, method === 0 ? Buffer.from(raw) : inflateRawSync(raw));

    pointer += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

/** Write a ZIP buffer from name → Buffer entries, stored (no compression). */
export function writeZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const body = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
    const crc = crc32(body);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt16LE(0, 10); // time
    local.writeUInt16LE(0x21, 12); // 1980-01-01
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);

    chunks.push(local, nameBytes, body);

    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(20, 4);
    record.writeUInt16LE(20, 6);
    record.writeUInt16LE(0x0800, 8);
    record.writeUInt16LE(0, 10);
    record.writeUInt16LE(0, 12);
    record.writeUInt16LE(0x21, 14);
    record.writeUInt32LE(crc, 16);
    record.writeUInt32LE(body.length, 20);
    record.writeUInt32LE(body.length, 24);
    record.writeUInt16LE(nameBytes.length, 28);
    record.writeUInt32LE(offset, 42);
    central.push(record, nameBytes);

    offset += local.length + nameBytes.length + body.length;
  }

  const centralBuffer = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuffer.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...chunks, centralBuffer, end]);
}

/* ------------------------------------------------------------------- text */

export function textOf(element) {
  const blocks = Array.isArray(element?.textBlock) ? element.textBlock : [];
  const joined = blocks.map((block) => String(block?.text ?? '')).join(' ');
  return joined
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(div|p|li)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/* ------------------------------------------------------------------- paths */

/**
 * Paths pasted from chat or typed under a Chinese IME arrive with fullwidth
 * punctuation, stray quotes or an ideographic space. Normalize them instead of
 * resolving `F：\cyg` against the process directory.
 */
export function normalizePathInput(input) {
  let value = String(input ?? '').replace(/[\u3000]/g, ' ').trim();
  value = value.replace(/^[\s"'“”‘’`]+/u, '').replace(/[\s"'“”‘’`]+$/u, '');
  value = value.replace(/：/g, ':').replace(/／/g, '/').replace(/＼/g, '\\');
  value = value.replace(/[。]+$/u, '');
  return value.trim();
}

/** True for `C:\…`, `C:/…`, `\\server\…` and `//server/…`. */
export function isAbsolutePath(value) {
  const text = String(value ?? '');
  return /^[A-Za-z]:[\\/]/u.test(text) || /^\\\\/u.test(text) || text.startsWith('//');
}

/* ------------------------------------------------------------------ model */

export function elementsOf(model) {
  const container = model?.diagram?.elements?.elements;
  if (!container || typeof container !== 'object' || Array.isArray(container)) {
    throw new Error('不是有效的 ProcessOn 图形数据：缺少 diagram.elements.elements');
  }
  return container;
}

export function pageOf(model) {
  return model?.diagram?.elements?.page ?? {};
}

function round(value, digits = 2) {
  const scale = 10 ** digits;
  return Math.round(Number(value) * scale) / scale;
}

function idFactory() {
  let counter = 0;
  return (prefix) => {
    counter += 1;
    return `${prefix}${Date.now().toString(36).slice(-6)}${counter.toString(36)}`;
  };
}

export const nextId = idFactory();

export function shapeTemplate(id, { x, y, w, h, zindex, text, kind = 'rect' }) {
  const isText = kind === 'text';
  return {
    parent: '',
    link: '',
    shapeStyle: { alpha: 1 },
    textBlock: [{ position: { w: 'w-20', x: 10, h: 'h', y: 0 }, text: text ?? '' }],
    anchors: [
      { x: 'w/2', y: '0' },
      { x: 'w/2', y: 'h' },
      { x: '0', y: 'h/2' },
      { x: 'w', y: 'h/2' },
    ],
    title: isText ? '文本' : '矩形',
    fontStyle: { textAlign: 'center', vAlign: 'top', size: 12 },
    dataAttributes: [],
    props: { zindex, w: round(w), x: round(x), h: round(h), y: round(y), angle: 0 },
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
    lineStyle: { lineWidth: isText ? 0 : 1.5 },
    children: [],
    resizeDir: ['tl', 'tr', 'br', 'bl', 'l', 't', 'r', 'b'],
    name: '',
    fillStyle: {},
    theme: {},
    id,
    attribute: {},
    category: 'basic',
    locked: false,
    group: '',
  };
}

export function linkerTemplate(id, from, to, zindex) {
  const points = [
    { x: round(from.x), y: round(from.y) },
    { x: round(to.x), y: round(to.y) },
  ];
  return {
    textBlock: [],
    points,
    dataAttributes: [],
    props: { zindex },
    linkerType: 'broken',
    lineStyle: { lineWidth: 1.5 },
    name: 'linker',
    from: { x: round(from.x), y: round(from.y), angle: 0, id: from.id ?? '' },
    id,
    text: '',
    to: { x: round(to.x), y: round(to.y), angle: 0, id: to.id ?? '' },
    locked: false,
    group: '',
  };
}

export function blankModel({ width = 1600, height = 900, title = '画布1' } = {}) {
  const canvasId = String(Date.now()).slice(-9) + Math.floor(Math.random() * 100).toString().padStart(2, '0');
  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  return {
    diagram: {
      elements: {
        comments: [],
        plugins: {},
        elements: {},
        theme: { page: { backgroundColor: 'transparent' } },
        page: {
          padding: 60,
          orientation: width >= height ? 'landscape' : 'portrait',
          backgroundColor: 'transparent',
          gridSize: 30,
          watermark: '',
          width,
          height,
          showWatermark: false,
          showGrid: true,
          lineJumps: true,
          richText: true,
          version: 1274,
        },
      },
    },
    meta: {
      mainCanvasId: canvasId,
      exportTime: stamp,
      member: '',
      diagramInfo: { creator: '', created: '', modified: '', title, category: 'flow' },
      id: canvasId,
      type: 'ProcessOn Schema File',
      version: '5.0',
      pages: [{ canvasId, definitionId: canvasId, title }],
    },
  };
}

/* -------------------------------------------------------------- summarize */

export function summarize(model) {
  const elements = elementsOf(model);
  const page = pageOf(model);
  const all = Object.entries(elements);
  const shapes = [];
  const linkers = [];

  for (const [key, element] of all) {
    if (element?.name === 'linker') {
      linkers.push({ id: key, points: element.points ?? [] });
      continue;
    }
    const props = element?.props ?? {};
    const w = Number(props.w) || 0;
    const h = Number(props.h) || 0;
    if (w <= 0 || h <= 0) continue;
    shapes.push({
      id: key,
      title: element?.title ?? '',
      text: textOf(element),
      x: round(props.x ?? 0),
      y: round(props.y ?? 0),
      w: round(w),
      h: round(h),
    });
  }

  const stations = shapes
    .filter((shape) => shape.title === '文本')
    .sort((left, right) => left.y - right.y)
    .map((shape) => ({ id: shape.id, text: shape.text, y: shape.y }));

  const devices = shapes.filter(
    (shape) => shape.title !== '文本' && shape.w >= 40 && shape.w <= 160 && shape.h >= 60 && shape.h <= 320,
  );

  const stationRows = stations.map((station, index) => ({
    station: station.text || `工位 ${index + 1}`,
    y: station.y,
    devices: [],
  }));
  for (const device of devices) {
    let nearest = stationRows[0] ?? null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const row of stationRows) {
      const distance = Math.abs(device.y - row.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = row;
      }
    }
    if (nearest) nearest.devices.push(device.text);
  }

  return {
    page: {
      width: Number(page.width) || 0,
      height: Number(page.height) || 0,
      gridSize: Number(page.gridSize) || 30,
    },
    counts: { shapes: shapes.length, linkers: linkers.length, texts: stations.length, devices: devices.length },
    stations: stationRows,
    devices: devices.map((device) => ({ id: device.id, text: device.text, x: device.x, y: device.y })),
    shapes,
  };
}

/* ------------------------------------------------------------------- load */

function parseJson(text, label) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${label} 不是有效的 JSON：${error.message}`);
  }
}

/** Read a .posf or .pos file into { model, meta, kind }. */
export function loadFile(path) {
  const buffer = readFileSync(path);
  const isZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

  if (isZip) {
    const files = readZip(buffer);
    const names = [...files.keys()];
    const posName =
      names.find((name) => /^files\/[^/]+\.pos$/i.test(name)) ??
      names.find((name) => /\.pos$/i.test(name));
    if (!posName) throw new Error('这个 .posf 里没有 .pos 图形数据');
    const metaName = names.find((name) => /(^|\/)meta\.json$/i.test(name)) ?? null;
    const meta = metaName ? parseJson(files.get(metaName).toString('utf8'), metaName) : null;
    const model = parseJson(files.get(posName).toString('utf8'), posName);
    return { kind: 'posf', model, meta, posEntry: posName, entries: names };
  }

  const model = parseJson(buffer.toString('utf8'), basename(path));
  return { kind: 'pos', model, meta: model?.meta ?? null, posEntry: null, entries: [] };
}

/* ------------------------------------------------------------------- save */

/**
 * What a container file carries besides the diagram JSON: which entry holds the
 * `.pos`, the original `meta.json` text, and every other entry (ProcessOn 5.0
 * exports also ship `chartObj.json`). Saving reuses this so an edited file keeps
 * the layout ProcessOn produced.
 */
export function containerOf(path) {
  let buffer;
  try {
    buffer = readFileSync(path);
  } catch {
    return null;
  }
  if (!(buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b)) {
    return { kind: 'pos', posEntry: null, metaText: null, extras: [] };
  }
  let files;
  try {
    files = readZip(buffer);
  } catch {
    return null;
  }
  const names = [...files.keys()];
  const posEntry = names.find((name) => /\.pos$/i.test(name) && !name.endsWith('/')) ?? null;
  const metaEntry = names.find((name) => /(^|\/)meta\.json$/i.test(name)) ?? null;
  const extras = [];
  let total = 0;
  for (const name of names) {
    if (name.endsWith('/')) continue;
    if (name === posEntry || name === metaEntry) continue;
    const data = files.get(name);
    if (!data) continue;
    if (total + data.length > 4 * 1024 * 1024) continue;
    total += data.length;
    extras.push({ name, data });
  }
  return {
    kind: 'posf',
    posEntry,
    metaText: metaEntry ? files.get(metaEntry).toString('utf8') : null,
    extras,
  };
}

function metaDocument(model, previousText) {
  const page = pageOf(model);
  const canvasId = String(model?.meta?.mainCanvasId ?? model?.meta?.id ?? '');
  let base = {};
  if (previousText) {
    try {
      const parsed = JSON.parse(previousText);
      if (parsed && typeof parsed === 'object') base = parsed;
    } catch {
      /* a corrupt meta.json is replaced, not propagated */
    }
  }
  const title = model?.meta?.diagramInfo?.title || base?.diagramInfo?.title || '画布1';
  return {
    ...base,
    pages: [{ canvasId, definitionId: canvasId, title }],
    mainCanvasId: canvasId,
    exportTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
    member: base.member ?? '',
    diagramInfo: { ...(base.diagramInfo ?? {}), title },
    id: base.id ?? canvasId,
    type: 'ProcessOn Schema File',
    version: base.version ?? '5.0',
  };
}

/** Write model to `path`; `.posf` becomes a ZIP, anything else plain JSON. */
export function saveFile(path, model, container = null) {
  const extension = extname(path).toLowerCase();
  mkdirSync(dirname(path), { recursive: true });
  const json = JSON.stringify(model);

  if (extension === '.posf') {
    const canvasId = String(model?.meta?.mainCanvasId ?? model?.meta?.id ?? 'canvas');
    const posEntry =
      container && typeof container.posEntry === 'string' && /\.pos$/i.test(container.posEntry)
        ? container.posEntry
        : `files/${canvasId}.pos`;
    const entries = [['attachment/', '']];
    if (posEntry.startsWith('files/')) entries.push(['files/', '']);
    entries.push(['meta.json', JSON.stringify(metaDocument(model, container?.metaText ?? null))]);
    for (const extra of container?.extras ?? []) {
      if (extra && extra.name && extra.data && !extra.name.startsWith('attachment/')) {
        entries.push([extra.name, extra.data]);
      }
    }
    entries.push([posEntry, json]);
    const buffer = writeZip(entries);
    writeFileSync(path, buffer);
    return { path, format: 'posf', bytes: buffer.length, posEntry };
  }

  writeFileSync(path, json, 'utf8');
  return { path, format: 'pos', bytes: Buffer.byteLength(json) };
}

/* ------------------------------------------------------------------ files */

export function listDiagrams(dir) {
  if (!existsSync(dir)) throw new Error(`目录不存在：${dir}`);
  if (!statSync(dir).isDirectory()) throw new Error(`不是目录：${dir}`);
  return readdirSync(dir)
    .filter((name) => /\.(posf|pos)$/i.test(name))
    .map((name) => {
      const full = join(dir, name);
      const stat = statSync(full);
      return { name, path: full, bytes: stat.size, modified: stat.mtime.toISOString() };
    })
    .sort((left, right) => left.name.localeCompare(right.name, 'zh-Hans-CN'));
}

export function ensureWritablePath(path) {
  if (!/\.(posf|pos)$/i.test(path)) throw new Error('导出路径必须以 .posf 或 .pos 结尾');
  return path;
}
