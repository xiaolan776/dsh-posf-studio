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
