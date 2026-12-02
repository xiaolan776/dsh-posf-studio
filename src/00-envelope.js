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
