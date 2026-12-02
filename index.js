/**
 * dsh-posf-studio — Host half.
 *
 * Route A contract: a bundle installed at runtime has no profile-resolution
 * interception layer, so this module imports only `node:*` builtins (through
 * `./lib/*.mjs`) and relative files, and builds tools through the local
 * `defineTool` equivalent.
 *
 * Responsibilities: read/convert/write ProcessOn `.posf`/`.pos` files for the
 * canvas in `client.js`, expose three model tools, and summarize a diagram so
 * an agent can talk about it without loading 220 KB of JSON.
 */
import { existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineTool } from './lib/define-tool.mjs';
import { browseDirectory } from './lib/fs-browse.mjs';
import {
  blankModel,
  containerOf,
  elementsOf,
  ensureWritablePath,
  isAbsolutePath,
  listDiagrams,
  loadFile,
  normalizePathInput,
  pageOf,
  saveFile,
  summarize,
} from './lib/posf.mjs';

/** Baseline wiring: `tools` is required; `webServer` is injected below. */
export const inject = ['tools'];

/** HTTP surface the client half reads; keep in sync with `client.js`. */
const ROUTE_PREFIX = '/posf-studio';
/** Cap on one canvas document crossing the HTTP boundary. */
const MAX_BODY_BYTES = 64 * 1024 * 1024;

/* ----------------------------------------------------------------- helpers */

function isLoopback(req) {
  const address = req?.socket?.remoteAddress ?? '';
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function requireAbsolute(path) {
  const raw = String(path ?? '');
  const cleaned = normalizePathInput(raw);
  if (cleaned === '') throw new Error('缺少文件路径');
  if (!isAbsolutePath(cleaned)) {
    throw new Error(`路径必须是绝对路径（例如 F:\\cyg\\MP\\拓扑图.posf），收到的是「${raw}」`);
  }
  return resolve(cleaned);
}

function requireReadableFile(path) {
  const full = requireAbsolute(path);
  if (!existsSync(full)) throw new Error(`文件不存在：${full}`);
  if (!statSync(full).isFile()) throw new Error(`不是文件：${full}`);
  return full;
}

function validateModel(model, limits) {
  if (!model || typeof model !== 'object') throw new Error('缺少图形数据');
  const elements = elementsOf(model);
  const page = pageOf(model);
  const width = Number(page.width);
  const height = Number(page.height);
  if (!(width > 0) || !(height > 0)) throw new Error('页面尺寸无效');
  if (width > limits.maxPageWidth || height > limits.maxPageHeight) {
    throw new Error(`页面尺寸超出上限 ${limits.maxPageWidth}×${limits.maxPageHeight}`);
  }
  return { elements, page };
}

/* ------------------------------------------------------------------- render */

function renderSummary(path, kind, summary) {
  const lines = [
    `${path}`,
    `格式 ${kind} · 画布 ${summary.page.width}×${summary.page.height} · 网格 ${summary.page.gridSize}`,
    `图形 ${summary.counts.shapes} · 连线 ${summary.counts.linkers} · 工位标签 ${summary.counts.texts} · 设备框 ${summary.counts.devices}`,
  ];
  if (summary.stations.length > 0) {
    lines.push('', '工位与设备：');
    for (const row of summary.stations) {
      const devices = row.devices.length > 0 ? row.devices.join('、') : '（无设备框）';
      lines.push(`· ${row.station}：${devices}`);
    }
  }
  return lines.join('\n');
}

/* -------------------------------------------------------------------- apply */

export function apply(ctx, config = {}) {
  const limits = {
    maxPageWidth: Number(config?.maxPageWidth) > 0 ? Number(config.maxPageWidth) : 20000,
    maxPageHeight: Number(config?.maxPageHeight) > 0 ? Number(config.maxPageHeight) : 20000,
  };

  /* ---- posf_open --------------------------------------------------------- */
  ctx.effect(
    () =>
      ctx.tools.register(
        defineTool({
          name: 'posf_open',
          description:
            '读取一个 ProcessOn 导出的 .posf（或 .pos）拓扑图，返回画布尺寸、图形/连线数量、工位标签与每个工位下的设备框。只读，不改文件。用它先弄清图里有什么，再决定是否用画布编辑。',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: '文件的绝对路径，例如 F:\\cyg\\MP\\冲压MP总线网络拓扑图.posf' },
            },
            required: ['path'],
          },
          output: { schema: { type: 'object' }, render: (args, value) => [{ type: 'text', text: value.text }] },
          async execute(args) {
            const full = requireReadableFile(args.path);
            const loaded = loadFile(full);
            const summary = summarize(loaded.model);
            return { path: full, kind: loaded.kind, summary, text: renderSummary(full, loaded.kind, summary) };
          },
        }),
      ),
    'posf-studio: posf_open',
  );

  /* ---- posf_devices ------------------------------------------------------ */
  ctx.effect(
    () =>
      ctx.tools.register(
        defineTool({
          name: 'posf_devices',
          description:
            '把 .posf/.pos 里的设备框和端子文字抽成表格（工位、设备名、坐标），便于核对 BOM 或导出到 Excel。只读。',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: '文件的绝对路径' },
              format: {
                type: 'string',
                enum: ['text', 'csv'],
                description: 'text 返回对齐文本，csv 返回逗号分隔（默认 text）',
              },
            },
            required: ['path'],
          },
          output: { schema: { type: 'object' }, render: (args, value) => [{ type: 'text', text: value.text }] },
          async execute(args) {
            const full = requireReadableFile(args.path);
            const summary = summarize(loadFile(full).model);
            const rows = [];
            for (const station of summary.stations) {
              for (const device of station.devices) rows.push({ station: station.station, device });
            }
            if (args.format === 'csv') {
              const csv = ['工位,设备', ...rows.map((row) => `${row.station.replace(/,/g, '，')},${row.device.replace(/,/g, '，')}`)].join('\n');
              return { path: full, rows: rows.length, csv, text: csv };
            }
            const lines = [`${full}`, `设备框 ${rows.length} 个`];
            let station = null;
            for (const row of rows) {
              if (row.station !== station) {
                station = row.station;
                lines.push('', `【${station}】`);
              }
              lines.push(`  ${row.device}`);
            }
            return { path: full, rows: rows.length, text: lines.join('\n') };
          },
        }),
      ),
    'posf-studio: posf_devices',
  );

  /* ---- posf_convert ------------------------------------------------------ */
  ctx.effect(
    () =>
      ctx.tools.register(
        defineTool({
          name: 'posf_convert',
          description:
            '在 .posf 与 .pos 之间转换（ProcessOn 的导入格式列表里只写了 .pos，所以从 .posf 取出的 .pos 更容易导入）。目标扩展名决定输出格式；已存在的目标会被覆盖。',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: '源文件绝对路径（.posf 或 .pos）' },
              out: { type: 'string', description: '目标文件绝对路径，必须以 .posf 或 .pos 结尾' },
            },
            required: ['path', 'out'],
          },
          output: { schema: { type: 'object' }, render: (args, value) => [{ type: 'text', text: value.text }] },
          async execute(args) {
            const source = requireReadableFile(args.path);
            const target = ensureWritablePath(requireAbsolute(args.out));
            const loaded = loadFile(source);
            validateModel(loaded.model, limits);
            const written = saveFile(target, loaded.model);
            return {
              source,
              target: written.path,
              format: written.format,
              bytes: written.bytes,
              text: `已写出 ${written.path}\n格式 ${written.format} · ${written.bytes} 字节\n源 ${source}`,
            };
          },
        }),
      ),
    'posf-studio: posf_convert',
  );

  /* ---- posf_new ---------------------------------------------------------- */
  ctx.effect(
    () =>
      ctx.tools.register(
        defineTool({
          name: 'posf_new',
          description:
            '新建一张空白画布并保存为 .posf 或 .pos（默认 1600×900）。之后可在 POSF 绘图台里画矩形、文本和连线，或由 agent 继续写图形数据。',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: '目标文件绝对路径，必须以 .posf 或 .pos 结尾' },
              width: { type: 'number', description: '画布宽度，默认 1600' },
              height: { type: 'number', description: '画布高度，默认 900' },
              title: { type: 'string', description: '画布标题，默认“画布1”' },
            },
            required: ['path'],
          },
          output: { schema: { type: 'object' }, render: (args, value) => [{ type: 'text', text: value.text }] },
          async execute(args) {
            const target = ensureWritablePath(requireAbsolute(args.path));
            const model = blankModel({
              width: Number(args.width) > 0 ? Number(args.width) : 1600,
              height: Number(args.height) > 0 ? Number(args.height) : 900,
              title: typeof args.title === 'string' && args.title.trim() ? args.title.trim() : '画布1',
            });
            validateModel(model, limits);
            const written = saveFile(target, model);
            return {
              target: written.path,
              format: written.format,
              bytes: written.bytes,
              text: `已新建 ${written.path}\n格式 ${written.format} · ${model.diagram.elements.page.width}×${model.diagram.elements.page.height}`,
            };
          },
        }),
      ),
    'posf-studio: posf_new',
  );

  /* ---- client carrier: HTTP routes --------------------------------------- */
  ctx.inject(['webServer'], (webCtx) => {
    const webServer = webCtx.webServer;
    if (!webServer || typeof webServer.register !== 'function') {
      webCtx.logger?.warn?.('dsh-posf-studio: webServer has no register(); the canvas page has no data route');
      return;
    }
    const route = (path, handler) => ({ kind: 'exact', path, handler });

    const health = (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      return sendJson(res, 200, { ok: true, plugin: '@local/dsh-posf-studio', prefix: ROUTE_PREFIX, rev: 2 });
    };

    /** GET /load?path=… — the whole diagram model plus its meta document. */
    const load = (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const full = requireReadableFile(url.searchParams.get('path') ?? '');
        const loaded = loadFile(full);
        const summary = summarize(loaded.model);
        return sendJson(res, 200, {
          path: full,
          kind: loaded.kind,
          posEntry: loaded.posEntry,
          model: loaded.model,
          meta: loaded.meta,
          summary: {
            page: summary.page,
            counts: summary.counts,
            stations: summary.stations.map((row) => row.station),
          },
        });
      } catch (error) {
        return sendJson(res, 400, { error: String((error && error.message) || error) });
      }
    };

    /** POST /save { path, model } — writes .posf (zip) or .pos (json). */
    const save = async (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'POST only' });
      let payload;
      try {
        payload = JSON.parse((await readBody(req)) || '{}');
      } catch {
        return sendJson(res, 400, { error: '请求体不是有效 JSON' });
      }
      try {
        const target = ensureWritablePath(requireAbsolute(payload.path));
        validateModel(payload.model, limits);
        let container = null;
        try {
          container = existsSync(target) ? containerOf(target) : null;
          if (!container && typeof payload.sourcePath === 'string' && payload.sourcePath.trim() !== '') {
            const source = requireAbsolute(payload.sourcePath);
            if (existsSync(source)) container = containerOf(source);
          }
        } catch {
          container = null;
        }
        const written = saveFile(target, payload.model, container);
        return sendJson(res, 200, written);
      } catch (error) {
        return sendJson(res, 400, { error: String((error && error.message) || error) });
      }
    };

    /** GET /browse?dir=… — `.posf`/`.pos` files in a folder. */
    const browse = (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const rawDir = normalizePathInput(url.searchParams.get('dir') ?? '');
        if (rawDir === '') throw new Error('缺少目录路径');
        if (!isAbsolutePath(rawDir)) throw new Error(`目录必须是绝对路径，收到的是「${rawDir}」`);
        let dir = resolve(rawDir);
        if (existsSync(dir) && statSync(dir).isFile()) dir = dirname(dir);
        return sendJson(res, 200, { dir, files: listDiagrams(dir) });
      } catch (error) {
        return sendJson(res, 400, { error: String((error && error.message) || error) });
      }
    };

    /** POST /new { path?, width, height, title } — a blank model (not saved). */
    const create = async (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'POST only' });
      let payload = {};
      try {
        payload = JSON.parse((await readBody(req)) || '{}');
      } catch {
        return sendJson(res, 400, { error: '请求体不是有效 JSON' });
      }
      const model = blankModel({
        width: Number(payload.width) > 0 ? Number(payload.width) : 1600,
        height: Number(payload.height) > 0 ? Number(payload.height) : 900,
        title: typeof payload.title === 'string' && payload.title.trim() ? payload.title.trim() : '画布1',
      });
      return sendJson(res, 200, { model, summary: summarize(model) });
    };

    /** GET /fs?path=…&all=1 — directory listing for the open/save/new dialogs. */
    const fsBrowse = (req, res) => {
      if (!isLoopback(req)) return sendJson(res, 403, { error: 'loopback only' });
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'GET only' });
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        const rawPath = normalizePathInput(url.searchParams.get('path') ?? '');
        if (rawPath !== '' && !isAbsolutePath(rawPath)) {
          throw new Error(`目录必须是绝对路径，收到的是「${rawPath}」`);
        }
        return sendJson(res, 200, browseDirectory(rawPath, { all: url.searchParams.get('all') === '1' }));
      } catch (error) {
        return sendJson(res, 400, { error: String((error && error.message) || error) });
      }
    };

    webCtx.effect(() => {
      const disposers = [
        webServer.register(route(`${ROUTE_PREFIX}/health`, health)),
        webServer.register(route(`${ROUTE_PREFIX}/load`, load)),
        webServer.register(route(`${ROUTE_PREFIX}/save`, (req, res) => void save(req, res))),
        webServer.register(route(`${ROUTE_PREFIX}/browse`, browse)),
        webServer.register(route(`${ROUTE_PREFIX}/fs`, fsBrowse)),
        webServer.register(route(`${ROUTE_PREFIX}/new`, (req, res) => void create(req, res))),
      ];
      return () => {
        for (const dispose of disposers) dispose();
      };
    }, 'posf-studio: client routes');
    webCtx.logger?.info?.(`dsh-posf-studio: canvas routes mounted at ${ROUTE_PREFIX}/*`);
  });
}
