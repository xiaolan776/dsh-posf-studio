/**
 * dsh-posf-studio — directory listing for the file dialogs.
 *
 * Route A still applies: only `node:*` builtins. This module is read-only:
 * it never creates, moves or deletes anything. It exists so the canvas can
 * offer a real folder browser instead of asking the user for an absolute path.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, parse, resolve } from 'node:path';
import { homedir } from 'node:os';

/** Names Windows keeps at the root of every volume; never useful in a picker. */
const SKIP_NAMES = new Set([
  '$RECYCLE.BIN',
  'System Volume Information',
  'Recovery',
  'Config.Msi',
  'pagefile.sys',
  'hiberfil.sys',
  'swapfile.sys',
]);

const DIAGRAM_RE = /\.(posf|pos)$/i;

/** True when `path` is a diagram file this studio can open. */
export function isDiagramFile(path) {
  return DIAGRAM_RE.test(String(path ?? ''));
}

/** Quick-access locations: desktop/documents/downloads, then every live drive. */
export function listRoots() {
  const home = homedir();
  const roots = [];
  const quick = [
    ['桌面', join(home, 'Desktop')],
    ['文档', join(home, 'Documents')],
    ['下载', join(home, 'Downloads')],
  ];
  for (const [label, path] of quick) {
    if (existsSync(path)) roots.push({ label, path });
  }
  if (process.platform === 'win32') {
    for (let code = 65; code <= 90; code += 1) {
      const letter = String.fromCharCode(code);
      const path = `${letter}:\\`;
      if (existsSync(path)) roots.push({ label: `${letter}:`, path });
    }
  } else {
    roots.push({ label: '/', path: '/' });
  }
  return roots;
}

/** Parent directory, or null at a volume root. */
export function parentOf(dir) {
  const resolved = resolve(dir);
  const root = parse(resolved).root;
  if (resolved === root || resolved === root.replace(/[\\/]+$/u, '')) return null;
  return dirname(resolved);
}

function toIso(date) {
  try {
    return date.toISOString();
  } catch {
    return '';
  }
}

/**
 * List one directory for the picker.
 * @param {string} rawPath - absolute directory (or any file inside it); empty → home.
 * @param {{ all?: boolean }} options - `all` also returns non-diagram files.
 * @returns {{ dir: string, parent: string|null, roots: Array, entries: Array }}
 */
export function browseDirectory(rawPath, options = {}) {
  const showAll = Boolean(options.all);
  let dir = String(rawPath ?? '').trim();
  dir = dir === '' ? homedir() : resolve(dir);

  if (!existsSync(dir)) throw new Error(`目录不存在：${dir}`);
  if (!statSync(dir).isDirectory()) dir = dirname(dir);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`不是目录：${dir}`);

  const entries = [];
  for (const dirent of readdirSync(dir, { withFileTypes: true })) {
    const name = dirent.name;
    if (SKIP_NAMES.has(name)) continue;
    const full = join(dir, name);
    let info;
    try {
      info = statSync(full);
    } catch {
      continue; // vanished or unreadable while listing
    }
    if (info.isDirectory()) {
      entries.push({ name, path: full, kind: 'dir', modified: toIso(info.mtime) });
      continue;
    }
    const diagram = DIAGRAM_RE.test(name);
    if (!diagram && !showAll) continue;
    entries.push({
      name,
      path: full,
      kind: 'file',
      diagram,
      bytes: info.size,
      modified: toIso(info.mtime),
    });
  }

  entries.sort((left, right) => {
    if (left.kind !== right.kind) return left.kind === 'dir' ? -1 : 1;
    return left.name.localeCompare(right.name, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });
  });

  return { dir, parent: parentOf(dir), roots: listRoots(), entries };
}
