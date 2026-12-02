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
