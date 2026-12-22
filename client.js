/**
 * dsh-memory-strata-view — browser half.
 *
 * Registers the independent Memory strata sidebar entry and its main page.
 * The page is a read-only view of memory-manager's next-call injection plan:
 * a proportional "memory core" of included entries, a tray for the entries
 * left outside, an inspector explaining each status, and a keyboard-readable
 * list of every live memory.
 *
 * Styling uses host theme tokens except for the stratum pigments, which are
 * artwork. All visible copy goes through ctx.locale.
 */
window.__ModuleLoader__.load({
  id: 'dsh-memory-strata-view',
  factory(require) {
    'use strict'
    var React = require('react')
    var h = React.createElement
    var useState = React.useState
    var useEffect = React.useEffect
    var useMemo = React.useMemo
    var useCallback = React.useCallback
    var useRef = React.useRef

    var NS = 'memoryStrata'
    var PANEL_ID = 'memory-strata'
    var PKG = 'dsh-memory-strata-view'

    // ---------------------------------------------------------------------
    // Hand-written strict descriptors for the Host's SRC-mode Remote method.
    // The Host validates every argument; the client parser is a pass-through.
    // ---------------------------------------------------------------------
    function codec(typeSymbol) {
      return {
        mode: 'strict',
        typeSymbol: typeSymbol,
        create: function () { return { parse: function (v) { return v } } },
      }
    }
    function param(name, typeSymbol) {
      return { name: name, wire: name, source: 'json', codec: codec(typeSymbol) }
    }
    var TYPERT_REMOTE = {
      package: PKG,
      descriptors: [
        {
          id: PKG + '#memoryStrata/strataSnapshot',
          service: 'memoryStrata',
          namespace: 'memoryStrata',
          method: 'strataSnapshot',
          invocation: { kind: 'direct' },
          parameters: [param('sessionId', PKG + '/types#SessionId')],
          result: codec(PKG + '/types#MemoryStrataSnapshot'),
        },
        {
          id: PKG + '#memoryStrata/strataSimulate',
          service: 'memoryStrata',
          namespace: 'memoryStrata',
          method: 'strataSimulate',
          invocation: { kind: 'direct' },
          parameters: [
            param('sessionId', PKG + '/types#SessionId'),
            param('excludedId', PKG + '/types#MemoryId'),
          ],
          result: codec(PKG + '/types#MemoryStrataSnapshot'),
        },
        {
          id: PKG + '#memoryStrata/strataChanges',
          service: 'memoryStrata',
          namespace: 'memoryStrata',
          method: 'strataChanges',
          invocation: { kind: 'direct' },
          parameters: [
            param('sessionId', PKG + '/types#SessionId'),
            param('afterRevision', PKG + '/types#number'),
          ],
          result: codec(PKG + '/types#MemoryStrataChanges'),
        },
      ],
    }

    // ---------------------------------------------------------------------
    // Styles. Theme chrome uses --dsw-alias-* tokens only. The stratum
    // pigments are deliberate artwork colors and never carry text by
    // themselves; every state also has a word label.
    // ---------------------------------------------------------------------
    var CSS = [
      '.ms-page{height:100%;min-height:0;overflow:auto;container-type:inline-size;container-name:ms-page;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base)}',
      '.ms-canvas{box-sizing:border-box;max-width:1180px;margin:0 auto;padding:28px 32px 48px}',
      '.ms-header{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap}',
      '.ms-heading{min-width:0;flex:1 1 420px}',
      '.ms-eyebrow{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0 0 9px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.4}',
      '.ms-eyebrow-mark{width:8px;height:8px;border-radius:50%;flex:none;background:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-success-primary) 15%,transparent)}',
      '.ms-eyebrow-time{margin-left:2px;font-variant-numeric:tabular-nums}',
      '.ms-title{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif;font-size:32px;font-weight:600;line-height:1.2;letter-spacing:.01em;color:var(--dsw-alias-label-primary)}',
      '.ms-subtitle{margin:10px 0 0;max-width:62ch;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.65}',
      '.ms-controls{display:flex;align-items:flex-end;flex-wrap:wrap;gap:8px}',
      '.ms-field{display:flex;flex-direction:column;gap:4px;min-width:0;flex:0 1 270px}',
      '.ms-field-label{font-size:11px;line-height:1.3;color:var(--dsw-alias-label-secondary)}',
      '.ms-select{box-sizing:border-box;width:100%;height:34px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}',
      '.ms-button{height:34px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}',
      '.ms-button:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-1))}',
      '.ms-button:disabled{opacity:.55;cursor:default}',
      '.ms-button[data-variant="quiet"]{padding:0 6px;border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px}',
      '.ms-button[data-variant="quiet"]:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);color:var(--dsw-alias-label-primary)}',
      '.ms-button[data-size="small"]{height:28px;padding:0 10px;font-size:12px}',
      '.ms-insp-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px}',
      '.ms-select:focus-visible,.ms-button:focus-visible,.ms-band:focus-visible,.ms-tray-item:focus-visible,.ms-row:focus-visible,.ms-filter:focus-visible,.ms-search:focus-visible,.ms-tool-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.ms-card{box-sizing:border-box;min-width:0;padding:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-ledger{display:grid;grid-template-columns:repeat(3,minmax(0,auto)) minmax(250px,1fr);gap:1px;margin:18px 0 20px;overflow:hidden;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-border-l1)}',
      '.ms-ledger-cell{min-width:0;padding:14px 18px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-ledger-label{display:block;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-ledger-value{margin-top:4px;font-size:23px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}',
      '.ms-ledger-small{margin-left:4px;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary)}',
      '.ms-ledger-sub{display:block;margin-top:3px;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-budget-cell{display:flex;flex-direction:column;justify-content:center;gap:7px;min-width:0;padding:14px 18px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-budget-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.ms-budget-figure{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}',
      '.ms-meter{height:6px;overflow:hidden;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent)}',
      '.ms-meter-fill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary);transition:width 240ms ease}',
      '.ms-budget-note{display:block;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-compare{display:flex;align-items:flex-start;gap:12px;margin:0 0 20px;padding:14px 18px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-compare-mark{width:9px;height:9px;margin-top:6px;border-radius:50%;flex:none;background:var(--dsw-alias-label-secondary)}',
      '.ms-compare[data-state="match"] .ms-compare-mark{background:var(--dsw-alias-state-success-primary)}',
      '.ms-compare[data-state="diff"] .ms-compare-mark{background:var(--dsw-alias-state-warn-primary)}',
      '.ms-compare-body{display:flex;flex-direction:column;gap:4px;flex:1;min-width:0}',
      '.ms-compare-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}',
      '.ms-compare-title{margin:0;font-size:13px;font-weight:600;line-height:1.45;color:var(--dsw-alias-label-primary)}',
      '.ms-compare-meta{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.ms-compare-text{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-primary)}',
      '.ms-compare-note{margin:0;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.ms-compare-groups{display:flex;flex-direction:column;gap:6px;margin-top:2px}',
      '.ms-compare-group-title{margin:0 0 2px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-compare-lines{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}',
      '.ms-compare-lines li{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
      '.ms-compare-more{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-compare-more summary{cursor:pointer;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-compare-more[open] summary{margin-bottom:2px}',
      '.ms-health-summary{display:flex;align-items:flex-start;gap:10px;margin:0 0 16px;padding:9px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 40%,var(--dsw-alias-border-l1));border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 5%,transparent)}',
      '.ms-health-mark{width:7px;height:7px;margin-top:6px;border-radius:50%;flex:none;background:var(--dsw-alias-state-warn-primary)}',
      '.ms-health-summary-text{margin:0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary)}',
      '.ms-health-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}',
      '.ms-health-chip{padding:0 6px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l1));border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent);font-size:10px;line-height:1.6;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.ms-health-block{margin-top:2px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l1));border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 4%,transparent)}',
      '.ms-health-block h3{margin:0 0 6px;font-size:12px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-health-list{margin:0;padding-left:16px;display:flex;flex-direction:column;gap:4px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-primary)}',
      '.ms-health-list li{overflow-wrap:anywhere}',
      '.ms-prov{margin:-6px 0 0;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.ms-timeline-card{margin-top:20px}',
      '.ms-timeline-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column}',
      '.ms-timeline-item{display:grid;grid-template-columns:88px minmax(0,1fr);gap:12px;padding:10px 2px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.ms-timeline-item:first-child{border-top:0}',
      '.ms-timeline-time{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}',
      '.ms-timeline-body{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.ms-timeline-title{margin:0;font-size:12px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary)}',
      '.ms-timeline-detail{margin:0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
      '.ms-timeline-meta{margin:0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.ms-timeline-extra{margin-top:2px}',
      '.ms-stage{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(280px,.92fr);grid-template-areas:"core inspector" "tray inspector";gap:16px 20px;align-items:start}',
      '.ms-core-card{grid-area:core;min-width:0}',
      '.ms-card-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;flex-wrap:wrap;margin-bottom:12px}',
      '.ms-card-title{margin:0;font-size:15px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary)}',
      '.ms-card-hint{font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-legend{display:flex;align-items:center;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.ms-legend-item{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.ms-swatch{display:inline-block;width:9px;height:9px;border-radius:2px;flex:none}',
      '.ms-swatch[data-scope="global"],.ms-tray-dot[data-scope="global"]{background:#2d8076}',
      '.ms-swatch[data-scope="session"],.ms-tray-dot[data-scope="session"]{background:#b57536}',
      '.ms-swatch[data-scope="paused"],.ms-tray-dot[data-scope="paused"]{background:#83779d}',
      '.ms-core{box-sizing:border-box;display:flex;flex-direction:column;gap:4px;height:clamp(300px,48vh,420px);min-height:190px;padding:6px;overflow-y:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-base);scrollbar-width:thin}',
      '.ms-band{box-sizing:border-box;display:flex;align-items:center;gap:10px;flex:var(--ms-grow) 1 0;min-height:44px;width:100%;padding:8px 12px 8px 10px;overflow:hidden;border:1px solid color-mix(in srgb,var(--ms-pigment) 48%,var(--dsw-alias-border-l1));border-left:5px solid var(--ms-pigment);border-radius:9px;background:color-mix(in srgb,var(--ms-pigment) 23%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;flex-shrink:1}',
      '.ms-band[data-scope="global"]{--ms-pigment:#2d8076}',
      '.ms-band[data-scope="session"]{--ms-pigment:#b57536}',
      '.ms-band:hover{background:color-mix(in srgb,var(--ms-pigment) 31%,var(--dsw-alias-bg-layer-1))}',
      '.ms-band[aria-pressed="true"]{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.ms-band:focus-visible{outline-offset:-2px}',
      '.ms-band-order{flex:none;width:21px;font-size:11px;line-height:1.4;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}',
      '.ms-band-scope{flex:none;padding:1px 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 72%,transparent);font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.ms-band-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:1.45}',
      '.ms-band-chars{flex:none;font-size:11px;line-height:1.4;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.ms-core-empty{display:flex;align-items:center;justify-content:center;height:100%;padding:24px;text-align:center;font-size:13px;line-height:1.65;color:var(--dsw-alias-label-secondary)}',
      '.ms-tray{box-sizing:border-box;grid-area:tray;min-width:0;padding:18px 20px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-tray-groups{display:flex;flex-direction:column;gap:14px}',
      '.ms-tray-group-title{margin:0 0 6px;font-size:12px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-tray-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:8px}',
      '.ms-tray-item{display:flex;align-items:flex-start;gap:10px;min-width:0;width:100%;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}',
      '.ms-tray-item:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent)}',
      '.ms-tray-item[aria-pressed="true"]{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.ms-tray-dot{width:8px;height:8px;margin-top:6px;border-radius:50%;flex:none}',
      '.ms-tray-copy{display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.ms-tray-text{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:13px;line-height:1.5;overflow-wrap:anywhere}',
      '.ms-tray-reason{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-tray-empty{margin:0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.ms-inspector{grid-area:inspector;position:sticky;top:18px;display:flex;flex-direction:column;gap:14px;border-radius:18px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-inspector-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.ms-insp-position{font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.ms-insp-label{margin:2px 0 0;font-size:12px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-insp-text{margin:0;max-height:205px;padding:14px 16px;overflow:hidden;border:0;border-left:3px solid var(--dsw-alias-brand-primary);border-radius:0 10px 10px 0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:15px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.ms-insp-text[data-status="budget"]{border-left-color:var(--dsw-alias-state-warn-primary)}',
      '.ms-insp-text[data-status="paused"]{border-left-color:var(--dsw-alias-state-idle-primary)}',
      '.ms-insp-text[data-expanded="true"]{max-height:none;overflow:visible}',
      '.ms-facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0;font-size:12px;line-height:1.55}',
      '.ms-facts dt{color:var(--dsw-alias-label-secondary)}',
      '.ms-facts dd{margin:0;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
      '.ms-why{padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}',
      '.ms-why h3{margin:0 0 6px;font-size:12px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-why p{margin:0;font-size:13px;line-height:1.65;color:var(--dsw-alias-label-primary)}',
      '.ms-sim{margin-top:2px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}',
      '.ms-sim-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}',
      '.ms-sim-title{margin:0;font-size:12px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary)}',
      '.ms-sim p{margin:0 0 6px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary)}',
      '.ms-sim p.ms-sim-note{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.ms-sim-group{margin-top:6px}',
      '.ms-sim-group-title{margin:0 0 3px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-sim-lines{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px}',
      '.ms-sim-lines li{position:relative;padding-left:10px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
      '.ms-sim-lines li::before{position:absolute;left:0;top:.65em;width:4px;height:4px;border-radius:50%;background:var(--dsw-alias-state-success-primary);content:""}',
      '.ms-insp-empty{margin:0;padding:28px 0 18px;font-size:13px;line-height:1.65;color:var(--dsw-alias-label-secondary)}',
      '.ms-list-card{margin-top:20px}',
      '.ms-list-head{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:12px}',
      '.ms-list-tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}',
      '.ms-search{box-sizing:border-box;flex:1 1 220px;min-width:0;height:32px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}',
      '.ms-search::placeholder{color:var(--dsw-alias-label-secondary);opacity:1}',
      '.ms-tool-select{box-sizing:border-box;height:32px;min-width:120px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}',
      '.ms-filters{display:flex;flex-wrap:wrap;gap:4px}',
      '.ms-filter{padding:5px 10px;border:1px solid transparent;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}',
      '.ms-filter:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);color:var(--dsw-alias-label-primary)}',
      '.ms-filter[aria-pressed="true"]{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-label-primary)}',
      '.ms-rows{display:flex;flex-direction:column}',
      '.ms-row-wrap{display:flex;flex-direction:column;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.ms-row-wrap:first-child{border-top-color:transparent}',
      '.ms-row{box-sizing:border-box;display:grid;grid-template-columns:96px 36px minmax(0,1fr);align-items:start;gap:10px;width:100%;padding:12px 10px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}',
      '.ms-inline-detail{display:none;box-sizing:border-box;margin:0 4px 12px 10px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-left:3px solid var(--dsw-alias-brand-primary);border-radius:0 12px 12px 0;background:var(--dsw-alias-bg-base)}',
      '.ms-inline-title{margin:0 0 10px;font-size:12px;font-weight:500;line-height:1.4;color:var(--dsw-alias-label-secondary)}',
      '.ms-row:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent)}',
      '.ms-row[aria-pressed="true"]{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);box-shadow:inset 3px 0 0 var(--dsw-alias-brand-primary)}',
      '.ms-row-index{padding-top:2px;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}',
      '.ms-row-main{display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.ms-row-text{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:13px;line-height:1.55;overflow-wrap:anywhere}',
      '.ms-row-sub{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.ms-empty-inline{margin:0;padding:18px 4px 6px;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}',
      '.ms-badge{display:inline-flex;align-items:center;gap:6px;width:max-content;max-width:100%;padding:2px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;color:var(--dsw-alias-label-primary);font-size:11px;line-height:1.5;white-space:nowrap}',
      '.ms-badge-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--dsw-alias-label-secondary)}',
      '.ms-badge[data-status="injected"] .ms-badge-dot{background:var(--dsw-alias-state-success-primary)}',
      '.ms-badge[data-status="budget"] .ms-badge-dot{background:var(--dsw-alias-state-warn-primary)}',
      '.ms-badge[data-status="paused"] .ms-badge-dot{background:var(--dsw-alias-state-idle-primary)}',
      '.ms-state{box-sizing:border-box;max-width:720px;margin:34px auto 0;padding:28px;border:1px solid var(--dsw-alias-border-l1);border-radius:18px;background:var(--dsw-alias-bg-layer-1)}',
      '.ms-state h2{margin:0 0 9px;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif;font-size:24px;font-weight:600;line-height:1.3}',
      '.ms-state p{margin:0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.75}',
      '.ms-state-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}',
      '.ms-state-detail{margin-top:12px !important;font-size:12px !important;line-height:1.6 !important;overflow-wrap:anywhere;white-space:pre-wrap}',
      '.ms-notice{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 16px;padding:10px 12px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 5%,transparent);color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.5}',
      '.ms-notice[data-tone="muted"]{border-color:var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}',
      '.ms-notice-detail{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.ms-footnote{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px 24px;margin:18px 2px 0;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}',
      '@container ms-page (max-width:920px){.ms-stage{grid-template-columns:minmax(0,1fr);grid-template-areas:"core" "tray";gap:16px}.ms-inspector{display:none}.ms-inline-detail{display:block}.ms-ledger{grid-template-columns:repeat(3,minmax(0,1fr))}.ms-budget-cell{grid-column:1 / -1}}',
      '@container ms-page (max-width:640px){.ms-canvas{padding:20px 16px 36px}.ms-title{font-size:27px}.ms-ledger{grid-template-columns:repeat(2,minmax(0,1fr))}.ms-ledger-cell{padding:12px 14px}.ms-budget-cell{grid-column:auto;padding:12px 14px}.ms-compare{padding:12px 14px}.ms-controls{width:100%}.ms-field{flex:1 1 210px}.ms-core{height:clamp(260px,44vh,360px)}.ms-band{gap:7px;padding-right:9px}.ms-band-scope{display:none}.ms-row{grid-template-columns:auto minmax(0,1fr);gap:8px}.ms-row-index{display:none}.ms-insp-text{max-height:190px}.ms-search{flex-basis:100%}.ms-tool-select{flex:1 1 130px}.ms-button{flex:none}.ms-timeline-item{grid-template-columns:minmax(0,1fr);gap:2px}.ms-inline-detail{padding:10px 12px;margin-right:0}}',
      '@media (prefers-reduced-motion:reduce){.ms-meter-fill{transition:none}}',
    ].join('\n')

    // ---------------------------------------------------------------------
    // Dictionaries
    // ---------------------------------------------------------------------
    var en = {
      title: 'Memory strata',
      eyebrow: 'Next-call preview',
      eyebrowTime: 'Previewed {time}',
      subtitle: 'See which memories the model will carry into its next call, and why the others stayed behind.',
      sessionLabel: 'Session',
      followCurrent: 'Follow current',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      connecting: 'Connecting to the Host…',
      mountErrorTitle: 'Memory strata could not connect to the Host.',
      loadErrorTitle: 'The preview could not be loaded',
      refreshError: 'Preview refresh failed',
      subscriptionFallback: 'Live change subscription is unavailable from memory-manager; using a low-frequency polling fallback.',
      loadingTitle: 'Reading the injection plan…',
      retry: 'Retry',
      unavailableTitle: 'Memory strata is temporarily unavailable',
      unavailableMissingTitle: 'Memory manager is not available',
      unavailableMissingBody: 'Memory strata reads the injection plan from memory-manager. Enable that plugin, then refresh this page.',
      unavailableOutdatedTitle: 'Memory manager needs an update',
      unavailableOutdatedBody: 'The installed memory-manager does not provide an injection plan yet. Update and reload it, then try again.',
      unavailableGenericBody: 'The Host could not provide an injection preview right now.',
      noSessionsTitle: 'No session to preview yet',
      noSessionsBody: 'Open a session first, then come back to see which memories its next call would carry.',
      summaryLabel: 'Injection preview summary',
      statInjected: 'In the request',
      statInjectedSub: 'of {active} enabled',
      statBudget: 'Didn’t fit',
      statBudgetSub: 'still enabled, text left out',
      statPaused: 'Paused',
      statPausedSub: 'stored, takes no budget',
      budgetLabel: 'Memory budget',
      budgetFigure: '{used} / {limit} characters',
      budgetNote: '{remaining} characters left; this budget only counts entry lines.',
      promptNotice: 'The prompt also carries a note that {count} enabled entries were left out.',
      coreTitle: 'The memory core',
      coreHint: 'Actual injection order; each layer shows its character count, with exact values in the list',
      legendGlobal: 'Global',
      legendSession: 'Session',
      coreEmptyNone: 'No memories have been saved for this session yet.',
      coreEmptyNoInjected: 'No memory enters the next call from this set. See the entries outside the core for why they were left out.',
      trayTitle: 'Outside the next call',
      trayHint: 'Saved, but not part of the prompt body',
      trayBudget: 'Didn’t fit ({count})',
      trayPaused: 'Paused ({count})',
      trayBudgetReason: '{remaining} characters left; needs {needed}',
      trayPausedReason: 'Not injected and not searchable',
      trayNone: 'Every enabled memory fits in the next call.',
      trayEmptyAll: 'Nothing is outside the next call.',
      inspectorTitle: 'Selected memory',
      inspectorLabel: 'Memory details',
      inspectorEmpty: 'Select a layer or a list row to read the full text and the reason for its status.',
      injectedTextLabel: 'Text that will enter the request',
      storedTextLabel: 'Stored text, not entering the request',
      scopeFact: 'Scope',
      sourceFact: 'Source',
      updatedFact: 'Updated',
      scopeGlobal: 'Global memory',
      scopeSession: 'Session memory',
      scopeGlobalLong: 'Global memory · shared by every session',
      scopeSessionLong: 'Session memory · only this session',
      sourceUser: 'You',
      sourceAgent: 'Agent',
      positionValue: 'Position {position} in the request',
      notInRequest: 'Not in the request',
      statusInjected: 'In the request',
      statusBudget: 'Didn’t fit',
      statusPaused: 'Paused',
      whyTitle: 'Why this status',
      whyInjected: 'When checked, {remaining} characters remained and this entry needed {needed}. It fits, so it enters the request in position {position}.',
      whyBudget: 'When checked, only {remaining} characters remained and this entry needed {needed}, so its text is not included. The model sees only that {count} enabled entries were left out and can call memory_search; a shorter entry later can still fit.',
      whyPaused: 'Paused entries are kept, but use no budget, are not injected, and are not returned by memory_search.',
      listTitle: 'All memory',
      filterLabel: 'Filter the memory list by status',
      filterAll: 'All {count}',
      filterInjected: 'In request {count}',
      filterBudget: 'Didn’t fit {count}',
      filterPaused: 'Paused {count}',
      listEmpty: 'No memory matches the current search and filters.',
      rowMeta: '{scope} · {chars} characters',
      charsShort: '{count} chars',
      readOnlyNote: 'Read-only. To add, edit, pause, or delete memory, open the Memory page.',
      previewNote: 'Computed from the current memory and injection rules. The real request is assembled again when it is sent.',
      expandText: 'Show full text',
      collapseText: 'Collapse',
      copyText: 'Copy text',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      searchLabel: 'Search memory text',
      searchPlaceholder: 'Search memory text…',
      scopeFilterLabel: 'Filter the memory list by scope',
      scopeAll: 'All scopes',
      openMemory: 'Open Memory',
      actualTitle: 'Actual vs preview',
      actualNoneTitle: 'No current actual snapshot',
      actualNoneBody: 'After the next model step admits its runtime context, the memory block actually sent will appear here. A snapshot removed by compaction also returns to this state until it is rewritten.',
      actualMatch: 'Consistent with the latest actual snapshot.',
      actualDiff: 'Different from the latest actual snapshot.',
      actualPromptDiff: 'Entry lines match, but the full prompt text differs — check the omitted-count note.',
      actualAt: 'Snapshot {time}',
      actualCounts: 'Actual {actual} entries · preview {planned} entries',
      actualAdded: 'In preview only ({count})',
      actualRemoved: 'In actual only ({count})',
      actualOrder: 'The same entries, but in a different order.',
      actualNote: 'Actual is read from the committed runtime-context message; the preview is computed from current memory.',
      actualMore: 'and {count} more',
      simulate: 'Preview pausing this entry',
      simulating: 'Simulating…',
      stopSimulation: 'End simulation',
      simTitle: 'If this entry were paused',
      simNote: 'Read-only what-if. No memory is changed.',
      simBudgetFreed: 'This entry costs {cost} characters. Pausing it changes budget use from {before} to {after}, freeing {freed} net.',
      simBudgetMore: 'This entry costs {cost} characters. Pausing it lets other memory fill the room: budget use rises from {before} to {after}, {extra} more than before.',
      simBudgetSame: 'This entry costs {cost} characters. Pausing it leaves budget use at {used} characters because other memory takes its place.',
      simNewTitle: 'Entries that would newly fit ({count})',
      simNewNone: 'No other enabled memory would newly fit. {remaining} characters remain unused.',
      simError: 'The simulation could not be loaded',
      simTargetChanged: 'This entry changed before the simulation ran. Select it again.',
      provFromSession: 'From session {session}',
      provFromCall: 'Tool call {call}',
      provUnknown: 'Origin unknown (legacy record)',
      eventCreated: 'Added',
      eventUpdated: 'Updated',
      eventPaused: 'Paused',
      eventResumed: 'Resumed',
      eventTrashed: 'Moved to trash',
      eventRestored: 'Restored from trash',
      eventPurged: 'Deleted permanently',
      eventBudget: 'Budget changed',
      timelineTitle: 'Change timeline',
      timelineHint: 'Recent changes for this session; global memory changes are included.',
      timelineEmpty: 'No memory changes have been recorded for this session yet.',
      timelineMore: 'Older changes ({count})',
      timelineBudget: 'Included {includedBefore}→{includedAfter} · used {usedBefore}→{usedAfter} / {limit} chars · omitted {omittedBefore}→{omittedAfter}',
      healthTitle: 'Memory health hints',
      healthSummary: 'Similar or duplicate pairs: {pairs}. At or beyond the update threshold ({days} days): {stale}. Hints only; nothing is changed.',
      healthDuplicate: 'Duplicate',
      healthSimilar: 'Similar {score}%',
      healthStale: '{days} days stale',
      healthDuplicateDetail: 'Same as “{text}” except for formatting.',
      healthSimilarDetail: 'Similar to “{text}” ({score}% match).',
      healthStaleDetail: 'Last updated {days} days ago.',
    }
    var zh = {
      title: '记忆剖面',
      eyebrow: '下一次模型调用预演',
      eyebrowTime: '预演于 {time}',
      subtitle: '看清模型下一次会带着哪些记忆，以及其余记忆为什么停在门外。',
      sessionLabel: '会话',
      followCurrent: '跟随当前会话',
      refresh: '刷新',
      refreshing: '刷新中…',
      connecting: '正在连接 Host…',
      mountErrorTitle: '记忆剖面无法连接 Host 服务。',
      loadErrorTitle: '注入预演加载失败',
      refreshError: '预演刷新失败',
      subscriptionFallback: 'memory-manager 当前不提供变更订阅，页面已降级为低频轮询。',
      loadingTitle: '正在读取注入计划…',
      retry: '重试',
      unavailableTitle: '记忆剖面暂时不可用',
      unavailableMissingTitle: '还没有检测到记忆管理',
      unavailableMissingBody: '记忆剖面读取的是记忆管理（memory-manager）给出的注入计划。请先启用该插件，再刷新此页。',
      unavailableOutdatedTitle: '记忆管理需要更新',
      unavailableOutdatedBody: '当前安装的 memory-manager 还没有提供注入计划接口。请更新并重新加载它，再试一次。',
      unavailableGenericBody: 'Host 暂时无法给出注入预演。',
      noSessionsTitle: '还没有可预览的会话',
      noSessionsBody: '先打开一个会话，再回来看看它下一次调用会带上哪些记忆。',
      summaryLabel: '注入预演概览',
      statInjected: '带入正文',
      statInjectedSub: '共 {active} 条启用',
      statBudget: '未带入（放不下）',
      statBudgetSub: '仍启用，正文未带入',
      statPaused: '已暂停',
      statPausedSub: '保留，不占预算',
      budgetLabel: '记忆预算',
      budgetFigure: '{used} / {limit} 字符',
      budgetNote: '还剩 {remaining} 字符；预算只计条目正文行。',
      promptNotice: '提示词里还会附一句：还有 {count} 条启用记忆未带入。',
      coreTitle: '记忆岩芯',
      coreHint: '按实际注入顺序 · 每层标有字符数，精确值见清单',
      legendGlobal: '全局',
      legendSession: '会话',
      coreEmptyNone: '这个会话还没有保存任何记忆。',
      coreEmptyNoInjected: '这次没有记忆进入正文。看看岩芯外条目未带入的原因。',
      trayTitle: '未进入下一次调用',
      trayHint: '仍然保存着，但不进入提示词正文',
      trayBudget: '放不下（{count}）',
      trayPaused: '已暂停（{count}）',
      trayBudgetReason: '检查到这条时剩 {remaining} 字符，它需要 {needed} 字符',
      trayPausedReason: '不参与注入，也搜不到',
      trayNone: '所有启用的记忆都放得下了。',
      trayEmptyAll: '没有条目留在下一次调用之外。',
      inspectorTitle: '选中记忆',
      inspectorLabel: '记忆详情',
      inspectorEmpty: '选一层岩芯或清单里的一行，查看完整正文和状态原因。',
      injectedTextLabel: '即将带入的正文',
      storedTextLabel: '未带入的保存原文',
      scopeFact: '作用域',
      sourceFact: '来源',
      updatedFact: '更新时间',
      scopeGlobal: '全局记忆',
      scopeSession: '会话记忆',
      scopeGlobalLong: '全局记忆 · 所有会话共享',
      scopeSessionLong: '会话记忆 · 仅此会话',
      sourceUser: '你',
      sourceAgent: 'Agent',
      positionValue: '带入顺序第 {position} 位',
      notInRequest: '未带入正文',
      statusInjected: '带入正文',
      statusBudget: '未带入（放不下）',
      statusPaused: '已暂停',
      whyTitle: '为什么是这个状态',
      whyInjected: '按顺序检查到这条时还剩 {remaining} 字符，本条需要 {needed} 字符，放得下，因此排在第 {position} 位进入正文。',
      whyBudget: '按顺序检查到这条时只剩 {remaining} 字符，本条需要 {needed} 字符，所以正文没有带入。模型只知道还有 {count} 条启用记忆未带入，可调用 memory_search 取回；排在后面的短条目仍可能放得下。',
      whyPaused: '暂停的条目会继续保存，但不占用预算、不进入正文，memory_search 也不会返回它。',
      listTitle: '记忆清单',
      filterLabel: '按状态筛选记忆清单',
      filterAll: '全部 {count}',
      filterInjected: '带入 {count}',
      filterBudget: '放不下 {count}',
      filterPaused: '已暂停 {count}',
      listEmpty: '没有记忆符合当前搜索和筛选。',
      rowMeta: '{scope} · {chars} 字符',
      charsShort: '{count} 字符',
      readOnlyNote: '本页只读。要新增、编辑、暂停或删除记忆，请前往「记忆」页。',
      previewNote: '按当前记忆与注入规则计算；真正的请求发出时会重新组装。',
      expandText: '展开全文',
      collapseText: '收起',
      copyText: '复制正文',
      copied: '已复制',
      copyFailed: '复制失败',
      searchLabel: '搜索记忆正文',
      searchPlaceholder: '搜索记忆正文…',
      scopeFilterLabel: '按作用域筛选记忆清单',
      scopeAll: '全部作用域',
      openMemory: '打开记忆管理',
      actualTitle: '实际与预演',
      actualNoneTitle: '暂无可对照的实际快照',
      actualNoneBody: '下一次模型步骤写入运行时上下文后，这里会出现实际带入的记忆；旧快照被压缩移除后也会暂时回到这个状态。',
      actualMatch: '与最近一次实际快照一致。',
      actualDiff: '与最近一次实际快照不一致。',
      actualPromptDiff: '带入条目相同，但完整提示词文本不同——请留意“还有 N 条未带入”的提示。',
      actualAt: '快照于 {time}',
      actualCounts: '实际 {actual} 条 · 预演 {planned} 条',
      actualAdded: '仅预演有（{count}）',
      actualRemoved: '仅实际有（{count}）',
      actualOrder: '条目相同，但顺序不同。',
      actualNote: '实际来自已提交的运行时上下文消息；预演按当前记忆计算。',
      actualMore: '还有 {count} 条',
      simulate: '模拟暂停这条',
      simulating: '模拟中…',
      stopSimulation: '结束模拟',
      simTitle: '如果暂停这条',
      simNote: '只读模拟，不会改动任何记忆。',
      simBudgetFreed: '本条占 {cost} 字符。暂停后预算占用从 {before} 变为 {after}，净腾出 {freed} 字符。',
      simBudgetMore: '本条占 {cost} 字符。暂停后其他记忆会补位，预算占用从 {before} 增至 {after}，比原来多占 {extra} 字符。',
      simBudgetSame: '本条占 {cost} 字符。暂停后预算占用仍为 {used} 字符，空出的位置被其他记忆补上了。',
      simNewTitle: '因此新进入正文（{count}）',
      simNewNone: '没有其他启用记忆能因此替补进入；还剩 {remaining} 字符预算。',
      simError: '模拟加载失败',
      simTargetChanged: '这条记忆在模拟运行前已发生变化，请重新选择。',
      provFromSession: '来自会话 {session}',
      provFromCall: '工具调用 {call}',
      provUnknown: '来源未知（旧记录）',
      eventCreated: '新增',
      eventUpdated: '更新',
      eventPaused: '暂停',
      eventResumed: '恢复',
      eventTrashed: '移入回收站',
      eventRestored: '从回收站恢复',
      eventPurged: '永久删除',
      eventBudget: '预算变化',
      timelineTitle: '变化时间线',
      timelineHint: '此会话最近的记忆变化；全局记忆的事件也会列出。',
      timelineEmpty: '这个会话还没有记录到记忆变化。',
      timelineMore: '更早的变化（{count}）',
      timelineBudget: '带入 {includedBefore}→{includedAfter} 条 · 占用 {usedBefore}→{usedAfter} / {limit} 字符 · 未带入 {omittedBefore}→{omittedAfter} 条',
      healthTitle: '记忆健康提示',
      healthSummary: '重复/相近记忆：{pairs} 组；达到更新阈值（{days} 天）未更新：{stale} 条。仅作提示，不会自动修改。',
      healthDuplicate: '重复',
      healthSimilar: '相近 {score}%',
      healthStale: '{days} 天未更新',
      healthDuplicateDetail: '与「{text}」内容相同（仅格式可能不同）。',
      healthSimilarDetail: '与「{text}」相近（相似度 {score}%）。',
      healthStaleDetail: '已 {days} 天未更新。',
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------
    function fallbackTable() {
      try {
        return (typeof navigator !== 'undefined' && navigator.language &&
          String(navigator.language).toLowerCase().indexOf('zh') === 0) ? zh : en
      } catch (e) { return zh }
    }
    function makeT(props) {
      if (typeof props.t === 'function') return props.t
      return function (key, params) {
        var table = fallbackTable()
        var template = table[key] !== undefined ? table[key] : (en[key] !== undefined ? en[key] : key)
        if (!params) return template
        return template.replace(/\{(\w+)\}/g, function (m, name) {
          return Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m
        })
      }
    }
    function fmtNumber(value) {
      var n = Number(value)
      return Number.isFinite(n) ? n.toLocaleString() : '—'
    }
    function fmtTime(iso) {
      if (typeof iso !== 'string') return ''
      try {
        var d = new Date(iso)
        if (Number.isNaN(d.getTime())) return iso
        return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      } catch (e) { return iso }
    }
    function fmtDate(iso) {
      if (typeof iso !== 'string') return ''
      try {
        var d = new Date(iso)
        if (Number.isNaN(d.getTime())) return iso
        return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
      } catch (e) { return iso }
    }
    function unwrap(result) {
      if (!result.ok) throw new Error(result.error.code + ': ' + result.error.message)
      return result.value
    }
    function cleanError(error) {
      var message = error instanceof Error ? error.message : String(error)
      return message || 'Unknown error'
    }
    function statusKey(status) {
      if (status === 'injected') return 'statusInjected'
      if (status === 'budget') return 'statusBudget'
      return 'statusPaused'
    }
    function scopeKey(scope) { return scope === 'session' ? 'scopeSession' : 'scopeGlobal' }
    function scopeLongKey(scope) { return scope === 'session' ? 'scopeSessionLong' : 'scopeGlobalLong' }
    function sourceKey(source) { return source === 'agent' ? 'sourceAgent' : 'sourceUser' }
    function textFor(entry) {
      return (entry.status === 'injected' && typeof entry.injectedText === 'string') ? entry.injectedText : entry.text
    }
    function statusLabel(t, status) { return t(statusKey(status)) }
    function scopeLabel(t, scope) { return t(scopeKey(scope)) }
    function sourceLabel(t, source) { return t(sourceKey(source)) }
    function originText(t, source, sessionId, callId) {
      if (source !== 'agent') return ''
      var parts = []
      if (sessionId) parts.push(t('provFromSession', { session: sessionId }))
      if (callId) parts.push(t('provFromCall', { call: callId }))
      return parts.length > 0 ? parts.join(' · ') : t('provUnknown')
    }
    function eventTitle(t, type) {
      if (type === 'created') return t('eventCreated')
      if (type === 'updated') return t('eventUpdated')
      if (type === 'paused') return t('eventPaused')
      if (type === 'resumed') return t('eventResumed')
      if (type === 'trashed') return t('eventTrashed')
      if (type === 'restored') return t('eventRestored')
      if (type === 'purged') return t('eventPurged')
      return t('eventBudget')
    }
    function healthChipLabel(t, hint) {
      if (hint.kind === 'duplicate') return t('healthDuplicate')
      if (hint.kind === 'similar') return t('healthSimilar', { score: hint.score })
      return t('healthStale', { days: hint.days })
    }
    function healthDetail(t, hint) {
      if (hint.kind === 'duplicate') return t('healthDuplicateDetail', { text: hint.otherText })
      if (hint.kind === 'similar') return t('healthSimilarDetail', { text: hint.otherText, score: hint.score })
      return t('healthStaleDetail', { days: hint.days })
    }
    function orderText(position) {
      return position === null || position === undefined ? '—' : String(position).padStart(2, '0')
    }
    /** Apply the list's search, scope and status filters in one place. */
    function filterEntries(list, status, scope, query) {
      var q = String(query || '').trim().toLowerCase()
      var rows = Array.isArray(list) ? list : []
      return rows.filter(function (entry) {
        if (status && status !== 'all' && entry.status !== status) return false
        if (scope && scope !== 'all' && entry.scope !== scope) return false
        if (q === '') return true
        var haystack = String(entry.text || '') + '\n' + String(entry.injectedText || '')
        return haystack.toLowerCase().indexOf(q) >= 0
      })
    }

    /**
     * Multiset diff of the memory lines in the last admitted snapshot and the
     * current preview. Entry order is also compared when the sets match.
     */
    function diffTextLines(actualLines, plannedLines) {
      var actual = Array.isArray(actualLines) ? actualLines.map(String) : []
      var planned = Array.isArray(plannedLines) ? plannedLines.map(String) : []
      var pool = Object.create(null)
      var i
      for (i = 0; i < actual.length; i++) pool[actual[i]] = (pool[actual[i]] || 0) + 1
      var added = []
      for (i = 0; i < planned.length; i++) {
        if (pool[planned[i]] > 0) pool[planned[i]] -= 1
        else added.push(planned[i])
      }
      var plannedPool = Object.create(null)
      for (i = 0; i < planned.length; i++) plannedPool[planned[i]] = (plannedPool[planned[i]] || 0) + 1
      var removed = []
      for (i = 0; i < actual.length; i++) {
        if (plannedPool[actual[i]] > 0) plannedPool[actual[i]] -= 1
        else removed.push(actual[i])
      }
      var same = actual.length === planned.length
      if (same) for (i = 0; i < actual.length; i++) if (actual[i] !== planned[i]) { same = false; break }
      var orderChanged = added.length === 0 && removed.length === 0 && !same
      return { added: added, removed: removed, orderChanged: orderChanged, same: same }
    }

    function shortSnippet(text, max) {
      var compact = String(text || '').replace(/\s+/g, ' ').trim()
      return compact.length > max ? compact.slice(0, max - 1) + '…' : compact
    }

    function Styles() { return h('style', null, CSS) }

    // Sidebar glyph: a small vertical core sample in currentColor, distinct
    // from Memory's closed-book icon. It inherits the selected row's color.
    function StrataIcon(props) {
      var size = typeof props.size === 'number' ? props.size : 20
      var dim = props.active === false ? 0.75 : 1
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', 'aria-hidden': true,
        style: { display: 'block', opacity: dim },
      },
        h('rect', { x: 11, y: 5, width: 14, height: 26, rx: 4, fill: 'currentColor', fillOpacity: 0.16 }),
        h('rect', { x: 11, y: 5, width: 14, height: 26, rx: 4, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M11 12.5h14M11 19h14M11 25h14', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
        h('path', { d: 'M15 8.2h6', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', opacity: 0.55 }),
      )
    }

    function StatusBadge(props) {
      return h('span', { className: 'ms-badge', 'data-status': props.status },
        h('span', { className: 'ms-badge-dot', 'aria-hidden': true }),
        h('span', null, statusLabel(props.t, props.status)))
    }

    function EmptyState(props) {
      return h('div', { className: 'ms-state', role: props.role || undefined },
        h('h2', null, props.title),
        props.body ? h('p', null, props.body) : null,
        props.detail ? h('p', { className: 'ms-state-detail' }, props.detail) : null,
        props.action ? h('div', { className: 'ms-state-actions' }, props.action) : null,
      )
    }

    function DiffGroup(props) {
      if (!Array.isArray(props.lines) || props.lines.length === 0) return null
      var shown = props.lines.slice(0, 3)
      var rest = props.lines.length - shown.length
      return h('div', { className: 'ms-compare-group' },
        h('p', { className: 'ms-compare-group-title' }, props.title),
        h('ul', { className: 'ms-compare-lines' }, shown.map(function (line, index) {
          return h('li', { key: index }, line)
        })),
        rest > 0
          ? h('details', { className: 'ms-compare-more' },
            h('summary', null, props.t('actualMore', { count: rest })),
            h('ul', { className: 'ms-compare-lines' }, props.lines.slice(3).map(function (line, index) {
              return h('li', { key: index }, line)
            })))
          : null,
      )
    }

    /** Minimal observable for the Remote mount, so the page appears first. */
    function createMountState() {
      var snapshot = { ns: null, error: null }
      var listeners = new Set()
      return {
        get: function () { return snapshot },
        set: function (patch) {
          snapshot = { ns: snapshot.ns, error: snapshot.error }
          if (Object.prototype.hasOwnProperty.call(patch, 'ns')) snapshot.ns = patch.ns
          if (Object.prototype.hasOwnProperty.call(patch, 'error')) snapshot.error = patch.error
          listeners.forEach(function (fn) { try { fn() } catch (e) { /* keep mount state private */ } })
        },
        subscribe: function (fn) {
          listeners.add(fn)
          return function () { listeners.delete(fn) }
        },
      }
    }

    // ---------------------------------------------------------------------
    // Page
    // ---------------------------------------------------------------------
    function MemoryStrataPage(props) {
      var t = makeT(props)
      var mount = props.mount
      var mountSnap = mount ? mount.get() : { ns: props.ns || null, error: props.mountError || null }
      var ns = props.ns || mountSnap.ns
      var bumpState = useState(0)
      var bump = bumpState[1]
      var pageNodeState = useState(null)
      var pageNode = pageNodeState[0]
      var setPageNode = pageNodeState[1]
      var inlineState = useState(false)
      var inlineMode = inlineState[0]
      var setInlineMode = inlineState[1]
      useEffect(function () {
        if (!mount) return undefined
        return mount.subscribe(function () { bump(function (n) { return n + 1 }) })
      }, [])
      useEffect(function () {
        if (!pageNode || typeof ResizeObserver === 'undefined') return undefined
        var applyWidth = function (width) {
          var next = width > 0 && width <= 920
          setInlineMode(function (old) { return old === next ? old : next })
        }
        applyWidth(pageNode.getBoundingClientRect().width)
        var observer = new ResizeObserver(function (entries) {
          if (entries && entries[0] && entries[0].contentRect) applyWidth(entries[0].contentRect.width)
        })
        observer.observe(pageNode)
        return function () { observer.disconnect() }
      }, [pageNode])

      var useSessions = typeof props.useSessions === 'function'
        ? props.useSessions
        : function (select) { return select ? select({ ids: [], byId: {} }) : { ids: [], byId: {} } }
      var sessionsSnap = useSessions(function (s) { return s })
      var currentId = useMemo(function () {
        var byId = (sessionsSnap && sessionsSnap.byId) || {}
        var rows = Object.keys(byId).map(function (id) { return byId[id] })
        var current = null
        for (var i = 0; i < rows.length; i++) {
          if (rows[i] && rows[i].retainedBy && (rows[i].retainedBy.mainView || 0) > 0) { current = rows[i]; break }
        }
        if (!current) return undefined
        // A subagent or side view resolves to its top-level ancestor, matching
        // the Workspace row that highlights the active conversation.
        var seen = {}
        while (current && (current.origin === 'subagent' || current.origin === 'side') && current.parentId && !seen[current.id]) {
          seen[current.id] = true
          var parent = (sessionsSnap && sessionsSnap.byId) ? sessionsSnap.byId[current.parentId] : undefined
          if (!parent) break
          current = parent
        }
        return current ? current.id : undefined
      }, [sessionsSnap])
      var sessionRows = useMemo(function () {
        var s = sessionsSnap || {}
        var ids = Array.isArray(s.ids) ? s.ids : []
        var byId = s.byId || {}
        var rows = ids.map(function (id) { return byId[id] }).filter(Boolean)
        if (currentId !== undefined && !rows.some(function (row) { return row.id === currentId }) && byId[currentId]) {
          rows.push(byId[currentId])
        }
        // Ordinary forks stay listed. Only subagent/side children and blank
        // sessions other than the current one are hidden, as in Workspace.
        return rows.filter(function (row) {
          return row.origin !== 'subagent' && row.origin !== 'side' && (!row.blank || row.id === currentId)
        }).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0) })
      }, [sessionsSnap, currentId])
      var fallbackId = sessionRows.length > 0 ? sessionRows[0].id : undefined
      var pickedState = useState(undefined)
      var pickedId = pickedState[0]
      var setPickedId = pickedState[1]
      var pickedValid = pickedId !== undefined && sessionRows.some(function (row) { return row.id === pickedId })
      var activeSessionId = pickedValid ? pickedId : (currentId || fallbackId)
      var showFollow = currentId !== undefined && pickedValid && pickedId !== currentId

      var selectedState = useState(undefined)
      var selectedId = selectedState[0]
      var setSelectedId = selectedState[1]
      var filterState = useState('all')
      var filter = filterState[0]
      var setFilter = filterState[1]
      var queryState = useState('')
      var query = queryState[0]
      var setQuery = queryState[1]
      var scopeState = useState('all')
      var scopeFilter = scopeState[0]
      var setScopeFilter = scopeState[1]
      var expandedState = useState(false)
      var expanded = expandedState[0]
      var setExpanded = expandedState[1]
      var copyState = useState('idle')
      var copyStatus = copyState[0]
      var setCopyStatus = copyState[1]
      var simIdState = useState(undefined)
      var simId = simIdState[0]
      var setSimId = simIdState[1]
      var simDataState = useState(null)
      var simData = simDataState[0]
      var setSimData = simDataState[1]
      var simLoadingState = useState(false)
      var setSimLoading = simLoadingState[1]
      var simErrorState = useState(null)
      var simError = simErrorState[0]
      var setSimError = simErrorState[1]
      var simGenRef = useRef(0)
      var copyGenRef = useRef(0)
      var copyTimerRef = useRef(null)
      var dataState = useState(null)
      var data = dataState[0]
      var setData = dataState[1]
      var loadingState = useState(true)
      var loading = loadingState[0]
      var setLoading = loadingState[1]
      var errorState = useState(null)
      var error = errorState[0]
      var setError = errorState[1]
      var subscriptionState = useState(null)
      var subscriptionWarning = subscriptionState[0]
      var setSubscriptionWarning = subscriptionState[1]
      var reloadState = useState(0)
      var reloadNonce = reloadState[0]
      var setReloadKey = reloadState[1]
      var genRef = useRef(0)
      var revisionRef = useRef(0)
      var contentHashRef = useRef(null)

      var load = useCallback(function (silent) {
        if (!ns || activeSessionId === undefined) {
          setLoading(false)
          return Promise.resolve()
        }
        var gen = ++genRef.current
        if (!silent) setLoading(true)
        return ns.strataSnapshot(activeSessionId).then(unwrap).then(function (value) {
          if (gen !== genRef.current) return
          setError(null)
          var nextHash = value && typeof value.contentHash === 'string' ? value.contentHash : null
          var nextRevision = value && Number.isFinite(Number(value.revision)) ? Number(value.revision) : 0
          revisionRef.current = nextRevision
          if (value && value.available === true && nextHash !== null && nextHash === contentHashRef.current) {
            // Same content: keep the rendered tree and just remember the newer
            // revision for the change subscription.
            return
          }
          contentHashRef.current = nextHash
          setData(value)
        }).catch(function (e) {
          if (gen !== genRef.current) return
          setError(cleanError(e))
        }).finally(function () {
          if (gen === genRef.current) setLoading(false)
        })
      }, [ns, activeSessionId])

      // A different session (or a newly-mounted namespace) starts clean, so
      // the previous session's entries never flash under the new title.
      useEffect(function () {
        genRef.current += 1
        revisionRef.current = 0
        contentHashRef.current = null
        setData(null)
        setSelectedId(undefined)
        setError(null)
        setSubscriptionWarning(null)
        setLoading(true)
        setFilter('all')
        setQuery('')
        setScopeFilter('all')
        setExpanded(false)
        setCopyStatus('idle')
        copyGenRef.current += 1
        if (copyTimerRef.current) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null }
        setSimId(undefined)
        setSimData(null)
        setSimError(null)
        setSimLoading(false)
      }, [ns, activeSessionId])

      useEffect(function () {
        void load(false)
      }, [load, reloadNonce])

      useEffect(function () {
        if (!data || data.available !== true || data.sessionId !== activeSessionId) return
        var list = Array.isArray(data.entries) ? data.entries : []
        var candidates = filterEntries(list, filter, scopeFilter, query)
        // Keep the inspector and the visible list in agreement: switching a
        // filter or searching either keeps a matching selection or picks the
        // first visible entry, and clears it when nothing matches.
        if (selectedId !== undefined && candidates.some(function (entry) { return entry.id === selectedId })) return
        var first = null
        for (var i = 0; i < candidates.length; i++) if (candidates[i].status === 'injected') { first = candidates[i]; break }
        if (!first && candidates.length > 0) first = candidates[0]
        setSelectedId(first ? first.id : undefined)
      }, [data, selectedId, activeSessionId, filter, scopeFilter, query])

      var dataFresh = data !== null && data !== undefined && data.sessionId === activeSessionId
      var entries = (dataFresh && data.available === true && Array.isArray(data.entries)) ? data.entries : []
      var injected = entries.filter(function (entry) { return entry.status === 'injected' })
      var budget = entries.filter(function (entry) { return entry.status === 'budget' })
      var paused = entries.filter(function (entry) { return entry.status === 'paused' })
      var activeTotal = injected.length + budget.length
      var selected = null
      for (var si = 0; si < entries.length; si++) if (entries[si].id === selectedId) { selected = entries[si]; break }
      var scopedEntries = filterEntries(entries, 'all', scopeFilter, query)
      var filtered = filterEntries(entries, filter, scopeFilter, query)
      var available = dataFresh && data.available === true
      var limit = available && Number.isFinite(Number(data.limit)) ? Number(data.limit) : 0
      var used = available && Number.isFinite(Number(data.used)) ? Number(data.used) : 0
      var remaining = available && Number.isFinite(Number(data.remaining)) ? Number(data.remaining) : Math.max(0, limit - used)
      var meterPct = limit > 0 ? Math.max(0, Math.min(100, (used / limit) * 100)) : 0
      var budgetCount = (data && data.counts && Number.isFinite(Number(data.counts.budget))) ? Number(data.counts.budget) : budget.length
      var actual = available && data.actual && typeof data.actual === 'object' ? data.actual : null
      var plannedLines = injected.map(function (entry) { return entry.injectedText || entry.text })
      var actualDiff = actual ? diffTextLines(actual.lines || [], plannedLines) : null
      var actualText = actual && typeof actual.text === 'string' ? actual.text : null
      var currentContextText = available && typeof data.contextText === 'string' ? data.contextText : null
      var actualSameText = actualDiff ? actualDiff.same : false
      if (actual !== null && actualText !== null && currentContextText !== null) actualSameText = actualText === currentContextText
      var actualCount = actual
        ? (Number.isFinite(Number(actual.count)) ? Number(actual.count) : (Array.isArray(actual.lines) ? actual.lines.length : 0))
        : 0
      var baselineSignature = available
        ? entries.map(function (entry) {
          return [entry.id, entry.status, entry.chars || 0, entry.updatedAt || '', entry.needed || 0,
            entry.remainingBefore == null ? '' : entry.remainingBefore, entry.injectedText || ''].join('~')
        }).join('|')
        : ''
      var health = available && data.health && typeof data.health === 'object' ? data.health : null
      var healthMap = {}
      if (health) {
        var entryById = {}
        for (var hi = 0; hi < entries.length; hi++) entryById[entries[hi].id] = entries[hi]
        if (Array.isArray(health.stale)) {
          for (var hs = 0; hs < health.stale.length; hs++) {
            var staleItem = health.stale[hs]
            if (!staleItem || entryById[staleItem.id] === undefined) continue
            if (!healthMap[staleItem.id]) healthMap[staleItem.id] = []
            healthMap[staleItem.id].push({ kind: 'stale', days: Number(staleItem.days) || 0 })
          }
        }
        if (Array.isArray(health.pairs)) {
          for (var hp = 0; hp < health.pairs.length; hp++) {
            var pair = health.pairs[hp]
            if (!pair || entryById[pair.leftId] === undefined || entryById[pair.rightId] === undefined) continue
            var score = Math.round((Number(pair.score) || 0) * 100)
            if (!healthMap[pair.leftId]) healthMap[pair.leftId] = []
            if (!healthMap[pair.rightId]) healthMap[pair.rightId] = []
            healthMap[pair.leftId].push({
              kind: pair.kind, score: score, otherId: pair.rightId,
              otherText: shortSnippet(entryById[pair.rightId].text, 90),
            })
            healthMap[pair.rightId].push({
              kind: pair.kind, score: score, otherId: pair.leftId,
              otherText: shortSnippet(entryById[pair.leftId].text, 90),
            })
          }
        }
      }
      var healthPairs = health && health.counts && Number.isFinite(Number(health.counts.pairs))
        ? Number(health.counts.pairs)
        : (health && Array.isArray(health.pairs) ? health.pairs.length : 0)
      var healthStale = health && health.counts && Number.isFinite(Number(health.counts.stale))
        ? Number(health.counts.stale)
        : (health && Array.isArray(health.stale) ? health.stale.length : 0)

      // Change subscription: wait on memory-manager's revision, fetch one
      // snapshot only when it moves, and let contentHash suppress re-rendering
      // when another session's write did not change this session's preview.
      useEffect(function () {
        if (!ns || activeSessionId === undefined) return undefined
        var refresh = function () {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          void load(true)
        }
        window.addEventListener('focus', refresh)
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', refresh)
        var cancelled = false
        var sleep = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms) }) }
        if (available) {
          void (async function () {
            var retryDelay = 2000
            while (!cancelled) {
              if (typeof ns.strataChanges !== 'function') {
                setSubscriptionWarning('no-watch')
                await sleep(3000)
                if (!cancelled) await load(true)
                continue
              }
              var result
              try {
                result = unwrap(await ns.strataChanges(activeSessionId, revisionRef.current))
              } catch (e) {
                if (cancelled) return
                setSubscriptionWarning('unavailable')
                await sleep(4000)
                if (!cancelled) await load(true)
                continue
              }
              if (cancelled) return
              if (!result || result.available !== true) {
                setSubscriptionWarning(result && result.reason ? result.reason : 'unavailable')
                await sleep(3000)
                if (!cancelled) await load(true)
                continue
              }
              setSubscriptionWarning(null)
              var targetRevision = Number(result.revision)
              if (targetRevision !== revisionRef.current) {
                // Await the snapshot so revisionRef advances before the next
                // wait; otherwise the same pending revision spins the loop.
                await load(true)
                if (cancelled) return
              }
              if (targetRevision === revisionRef.current) {
                retryDelay = 2000
                continue
              }
              // Snapshot failed or fell behind: back off instead of polling
              // every couple of seconds while the error banner is visible.
              await sleep(retryDelay)
              retryDelay = Math.min(retryDelay * 2, 30000)
            }
          })()
        }
        return function () {
          cancelled = true
          window.removeEventListener('focus', refresh)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', refresh)
        }
      }, [ns, activeSessionId, load, available])

      // A different selected entry starts with its own clean controls.
      useEffect(function () {
        simGenRef.current += 1
        copyGenRef.current += 1
        if (copyTimerRef.current) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null }
        setExpanded(false)
        setCopyStatus('idle')
        setSimId(undefined)
        setSimData(null)
        setSimError(null)
        setSimLoading(false)
      }, [selectedId])

      useEffect(function () {
        return function () { if (copyTimerRef.current) clearTimeout(copyTimerRef.current) }
      }, [])

      // The what-if is valid only while its target is still an injected entry
      // in the current preview; otherwise drop it instead of showing stale math.
      useEffect(function () {
        if (simId === undefined) return
        var target = null
        for (var i = 0; i < entries.length; i++) if (entries[i].id === simId) { target = entries[i]; break }
        if (target === null || target.status !== 'injected') {
          simGenRef.current += 1
          setSimId(undefined)
          setSimData(null)
          setSimError(null)
          setSimLoading(false)
        }
      }, [entries, simId])

      // Re-run the read-only simulation when its target or baseline changes;
      // unchanged polls keep the same baselineSignature and do not refetch it.
      useEffect(function () {
        if (simId === undefined || !ns || activeSessionId === undefined || !available) {
          setSimLoading(false)
          return undefined
        }
        var gen = ++simGenRef.current
        setSimLoading(true)
        setSimError(null)
        setSimData(null)
        ns.strataSimulate(activeSessionId, simId).then(unwrap).then(function (value) {
          if (gen !== simGenRef.current) return
          if (!value || value.available !== true) {
            setSimError(value && value.reason ? value.reason : 'unavailable')
            return
          }
          if (value.simulated !== true || !Array.isArray(value.simulatedPausedIds) || value.simulatedPausedIds.indexOf(simId) < 0) {
            setSimError('target-changed')
            return
          }
          setSimData(Object.assign({}, value, { __baselineSignature: baselineSignature }))
        }).catch(function (e) {
          if (gen !== simGenRef.current) return
          setSimError(cleanError(e))
        }).finally(function () {
          if (gen === simGenRef.current) setSimLoading(false)
        })
        return function () { if (simGenRef.current === gen) simGenRef.current += 1 }
      }, [simId, ns, activeSessionId, available, baselineSignature])

      function pickSession(e) {
        var value = e.target.value
        setPickedId(value !== '' && value !== currentId ? value : undefined)
      }
      function refreshNow() {
        setReloadKey(function (n) { return n + 1 })
      }
      function selectEntry(entry) {
        setSelectedId(entry.id)
      }
      function copySelected() {
        if (!selected) return
        var gen = ++copyGenRef.current
        if (copyTimerRef.current) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null }
        function finish(status) {
          if (gen !== copyGenRef.current) return
          setCopyStatus(status)
          copyTimerRef.current = setTimeout(function () {
            copyTimerRef.current = null
            if (gen === copyGenRef.current) setCopyStatus('idle')
          }, 2000)
        }
        try {
          if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
            finish('error')
            return
          }
          navigator.clipboard.writeText(textFor(selected)).then(function () {
            finish('copied')
          }).catch(function () {
            finish('error')
          })
        } catch (e) {
          finish('error')
        }
      }
      function toggleSimulation() {
        if (!selected || selected.status !== 'injected') return
        if (simId === selected.id) {
          setSimId(undefined)
          setSimData(null)
          setSimError(null)
          setSimLoading(false)
        } else {
          setSimId(selected.id)
          setSimData(null)
          setSimError(null)
          setSimLoading(true)
        }
      }
      function openMemoryPage() {
        if (typeof props.openMemory === 'function') props.openMemory()
      }
      function bandStyle(entry) {
        // Flex-grow is the budget character weight; the minimum height keeps
        // very small entries clickable. The list below remains the exact view.
        return { '--ms-grow': Math.max(1, Number(entry.chars) || 1) }
      }

      var header = h('header', { key: 'hd', className: 'ms-header' },
        h('div', { className: 'ms-heading' },
          h('p', { className: 'ms-eyebrow' },
            h('span', { className: 'ms-eyebrow-mark', 'aria-hidden': true }),
            h('span', null, t('eyebrow')),
            available && data.generatedAt
              ? h('span', { className: 'ms-eyebrow-time' }, t('eyebrowTime', { time: fmtTime(data.generatedAt) }))
              : null),
          h('h1', { className: 'ms-title' }, t('title')),
          h('p', { className: 'ms-subtitle' }, t('subtitle')),
        ),
        h('div', { className: 'ms-controls' },
          h('label', { className: 'ms-field' },
            h('span', { className: 'ms-field-label' }, t('sessionLabel')),
            h('select', {
              className: 'ms-select', value: activeSessionId || '', onChange: pickSession,
              disabled: sessionRows.length === 0, 'aria-label': t('sessionLabel'),
            },
              sessionRows.length === 0
                ? h('option', { value: '' }, t('noSessionsTitle'))
                : sessionRows.map(function (row) {
                  return h('option', { key: row.id, value: row.id }, row.displayTitle || row.title || row.id)
                }))),
          showFollow
            ? h('button', { type: 'button', className: 'ms-button', 'data-variant': 'quiet', onClick: function () { setPickedId(undefined) } }, t('followCurrent'))
            : null,
          h('button', {
            type: 'button', className: 'ms-button', onClick: refreshNow,
            disabled: loading || !available || activeSessionId === undefined,
          }, loading ? t('refreshing') : t('refresh')),
        ),
      )

      function renderStateBody() {
        if (!ns) {
          if (mountSnap.error) {
            return h(EmptyState, { key: 'mount-error', role: 'alert', title: t('mountErrorTitle'), detail: String(mountSnap.error) })
          }
          return h('div', { key: 'connecting', className: 'ms-state', role: 'status' },
            h('p', null, t('connecting')))
        }
        if (sessionRows.length === 0) {
          return h(EmptyState, { key: 'no-sessions', title: t('noSessionsTitle'), body: t('noSessionsBody') })
        }
        if (!dataFresh && loading) {
          return h('div', { key: 'loading', className: 'ms-state', role: 'status' },
            h('p', null, t('loadingTitle')))
        }
        if (!dataFresh && error) {
          return h(EmptyState, {
            key: 'load-error', role: 'alert', title: t('loadErrorTitle'), detail: error,
            action: h('button', { type: 'button', className: 'ms-button', onClick: refreshNow }, t('retry')),
          })
        }
        if (dataFresh && data.available !== true) {
          var reason = data.reason
          var title = reason === 'memory-manager-missing' ? t('unavailableMissingTitle')
            : reason === 'memory-manager-outdated' ? t('unavailableOutdatedTitle')
              : t('unavailableTitle')
          var body = reason === 'memory-manager-missing' ? t('unavailableMissingBody')
            : reason === 'memory-manager-outdated' ? t('unavailableOutdatedBody')
              : t('unavailableGenericBody')
          return h(EmptyState, {
            key: 'unavailable', title: title, body: body,
            detail: data.detail || undefined,
            action: h('button', { type: 'button', className: 'ms-button', onClick: refreshNow }, t('retry')),
          })
        }
        if (!dataFresh) {
          return h('div', { key: 'no-data', className: 'ms-state', role: 'status' },
            h('p', null, t('loadingTitle')))
        }
        return null
      }

      var stateBody = renderStateBody()
      if (stateBody) {
        return h('div', { className: 'ms-page', ref: setPageNode },
          h(Styles, { key: 'css' }),
          h('div', { className: 'ms-canvas' }, header, stateBody))
      }

      var scopedInjected = scopedEntries.filter(function (entry) { return entry.status === 'injected' }).length
      var scopedBudget = scopedEntries.filter(function (entry) { return entry.status === 'budget' }).length
      var scopedPaused = scopedEntries.filter(function (entry) { return entry.status === 'paused' }).length
      var rowsForFilter = [
        { id: 'all', label: t('filterAll', { count: scopedEntries.length }) },
        { id: 'injected', label: t('filterInjected', { count: scopedInjected }) },
        { id: 'budget', label: t('filterBudget', { count: scopedBudget }) },
        { id: 'paused', label: t('filterPaused', { count: scopedPaused }) },
      ]

      var ledger = h('section', { key: 'ledger', className: 'ms-ledger', 'aria-label': t('summaryLabel') },
        h('div', { className: 'ms-ledger-cell' },
          h('span', { className: 'ms-ledger-label' }, t('statInjected')),
          h('div', { className: 'ms-ledger-value' }, String(injected.length), h('span', { className: 'ms-ledger-small' }, t('statInjectedSub', { active: activeTotal }))),
        ),
        h('div', { className: 'ms-ledger-cell' },
          h('span', { className: 'ms-ledger-label' }, t('statBudget')),
          h('div', { className: 'ms-ledger-value' }, String(budget.length)),
          h('span', { className: 'ms-ledger-sub' }, t('statBudgetSub', { count: budget.length })),
        ),
        h('div', { className: 'ms-ledger-cell' },
          h('span', { className: 'ms-ledger-label' }, t('statPaused')),
          h('div', { className: 'ms-ledger-value' }, String(paused.length)),
          h('span', { className: 'ms-ledger-sub' }, t('statPausedSub')),
        ),
        h('div', { className: 'ms-budget-cell' },
          h('div', { className: 'ms-budget-head' },
            h('span', null, t('budgetLabel')),
            h('span', { className: 'ms-budget-figure' }, t('budgetFigure', { used: fmtNumber(used), limit: fmtNumber(limit) })),
          ),
          h('div', {
            className: 'ms-meter', role: 'progressbar', 'aria-label': t('budgetLabel'),
            'aria-valuemin': 0, 'aria-valuemax': limit, 'aria-valuenow': used,
          }, h('span', { className: 'ms-meter-fill', style: { width: meterPct + '%' } })),
          h('span', { className: 'ms-budget-note' }, t('budgetNote', { remaining: fmtNumber(remaining) })),
          budgetCount > 0 ? h('span', { className: 'ms-budget-note' }, t('promptNotice', { count: budgetCount })) : null,
        ),
      )

      var actualCard = h('section', {
        key: 'actual', className: 'ms-compare',
        'data-state': actual === null ? 'none' : (actualSameText ? 'match' : 'diff'),
        'aria-label': t('actualTitle'),
      },
        h('span', { className: 'ms-compare-mark', 'aria-hidden': true }),
        h('div', { className: 'ms-compare-body' },
          h('div', { className: 'ms-compare-head' },
            h('h2', { className: 'ms-compare-title' }, t('actualTitle')),
            actual ? h('span', { className: 'ms-compare-meta' }, t('actualAt', { time: fmtDate(actual.at) })) : null,
          ),
          actual === null
            ? h(React.Fragment, null,
              h('p', { className: 'ms-compare-text' }, t('actualNoneTitle')),
              h('p', { className: 'ms-compare-note' }, t('actualNoneBody')))
            : h(React.Fragment, null,
              h('p', { className: 'ms-compare-text' }, actualSameText ? t('actualMatch') : (actualDiff.same ? t('actualPromptDiff') : t('actualDiff'))),
              h('p', { className: 'ms-compare-note' }, t('actualCounts', { actual: actualCount, planned: injected.length })),
              actualDiff.same
                ? null
                : h('div', { className: 'ms-compare-groups' },
                  h(DiffGroup, { title: t('actualAdded', { count: actualDiff.added.length }), lines: actualDiff.added, t: t }),
                  h(DiffGroup, { title: t('actualRemoved', { count: actualDiff.removed.length }), lines: actualDiff.removed, t: t }),
                  actualDiff.orderChanged ? h('p', { className: 'ms-compare-text' }, t('actualOrder')) : null,
                ),
              h('p', { className: 'ms-compare-note' }, t('actualNote'))),
        ),
      )

      var healthCard = health && (healthPairs + healthStale > 0)
        ? h('section', { key: 'health', className: 'ms-health-summary', 'aria-label': t('healthTitle') },
          h('span', { className: 'ms-health-mark', 'aria-hidden': true }),
          h('p', { className: 'ms-health-summary-text' }, t('healthSummary', {
            pairs: healthPairs, stale: healthStale, days: health.staleAfterDays || 30,
          })))
        : null

      var core = h('section', { key: 'core-card', className: 'ms-card ms-core-card' },
        h('div', { className: 'ms-card-head' },
          h('h2', { className: 'ms-card-title' }, t('coreTitle')),
          h('div', { className: 'ms-legend', 'aria-label': t('legendGlobal') + ' / ' + t('legendSession') },
            h('span', { className: 'ms-legend-item' }, h('i', { className: 'ms-swatch', 'data-scope': 'global', 'aria-hidden': true }), t('legendGlobal')),
            h('span', { className: 'ms-legend-item' }, h('i', { className: 'ms-swatch', 'data-scope': 'session', 'aria-hidden': true }), t('legendSession')),
          ),
        ),
        h('p', { className: 'ms-card-hint', style: { margin: '-6px 0 10px' } }, t('coreHint')),
        injected.length === 0
          ? h('div', { className: 'ms-core' }, h('div', { className: 'ms-core-empty' }, t(entries.length === 0 ? 'coreEmptyNone' : 'coreEmptyNoInjected')))
          : h('div', { className: 'ms-core' }, injected.map(function (entry) {
            return h('button', {
              key: entry.id, type: 'button', className: 'ms-band', 'data-scope': entry.scope,
              'aria-pressed': selectedId === entry.id, style: bandStyle(entry),
              onClick: function () { selectEntry(entry) },
            },
              h('span', { className: 'ms-band-order', 'aria-hidden': true }, orderText(entry.position)),
              h('span', { className: 'ms-band-scope' }, scopeLabel(t, entry.scope)),
              h('span', { className: 'ms-band-text' }, entry.injectedText || entry.text),
              h('span', { className: 'ms-band-chars' }, t('charsShort', { count: fmtNumber(entry.chars) })),
            )
          })),
      )

      function trayItem(entry) {
        var isPaused = entry.status === 'paused'
        var reason = isPaused
          ? t('trayPausedReason')
          : t('trayBudgetReason', { remaining: fmtNumber(entry.remainingBefore), needed: fmtNumber(entry.needed) })
        return h('button', {
          key: entry.id, type: 'button', className: 'ms-tray-item',
          'aria-pressed': selectedId === entry.id, onClick: function () { selectEntry(entry) },
        },
          h('span', { className: 'ms-tray-dot', 'data-scope': isPaused ? 'paused' : entry.scope, 'aria-hidden': true }),
          h('span', { className: 'ms-tray-copy' },
            h('span', { className: 'ms-tray-text' }, entry.text),
            h('span', { className: 'ms-tray-reason' }, reason)),
        )
      }

      var tray = h('section', { key: 'tray', className: 'ms-tray' },
        h('div', { className: 'ms-card-head', style: { marginBottom: '8px' } },
          h('h2', { className: 'ms-card-title' }, t('trayTitle')),
          h('span', { className: 'ms-card-hint' }, t('trayHint')),
        ),
        (budget.length === 0 && paused.length === 0)
          ? h('p', { className: 'ms-tray-empty' }, t(entries.length === 0 ? 'trayEmptyAll' : 'trayNone'))
          : h('div', { className: 'ms-tray-groups' },
            budget.length > 0
              ? h('div', null,
                h('h3', { className: 'ms-tray-group-title' }, t('trayBudget', { count: budget.length })),
                h('div', { className: 'ms-tray-list' }, budget.map(trayItem)))
              : null,
            paused.length > 0
              ? h('div', null,
                h('h3', { className: 'ms-tray-group-title' }, t('trayPaused', { count: paused.length })),
                h('div', { className: 'ms-tray-list' }, paused.map(trayItem)))
              : null,
          ),
      )

      var whyText = ''
      if (selected) {
        if (selected.status === 'injected') {
          whyText = t('whyInjected', {
            remaining: fmtNumber(selected.remainingBefore), needed: fmtNumber(selected.needed), position: selected.position,
          })
        } else if (selected.status === 'budget') {
          whyText = t('whyBudget', {
            remaining: fmtNumber(selected.remainingBefore), needed: fmtNumber(selected.needed), count: budgetCount,
          })
        } else {
          whyText = t('whyPaused')
        }
      }
      var selectedText = selected ? String(textFor(selected) || '') : ''
      var canExpand = selectedText.length > 120 || selectedText.indexOf('\n') >= 0
      var selectedIsSimulated = Boolean(selected && simId === selected.id)
      var simViewData = simData && simData.__baselineSignature === baselineSignature ? simData : null
      var simNew = []
      var simUsed = null
      var simRemaining = null
      if (simViewData && Array.isArray(simViewData.entries)) {
        var baselineInjectedIds = {}
        for (var bi = 0; bi < injected.length; bi++) baselineInjectedIds[injected[bi].id] = true
        for (var sj = 0; sj < simViewData.entries.length; sj++) {
          var simEntry = simViewData.entries[sj]
          if (simEntry.status === 'injected' && !baselineInjectedIds[simEntry.id]) simNew.push(simEntry)
        }
        simUsed = Number.isFinite(Number(simViewData.used)) ? Number(simViewData.used) : null
        simRemaining = Number.isFinite(Number(simViewData.remaining)) ? Number(simViewData.remaining) : null
      }
      var copyLabel = copyStatus === 'copied' ? t('copied') : copyStatus === 'error' ? t('copyFailed') : t('copyText')
      var simButtonLabel = selectedIsSimulated ? t('stopSimulation') : t('simulate')
      var simBudgetText = null
      if (selected && selectedIsSimulated && simViewData && simUsed !== null) {
        var entryCost = fmtNumber(selected.chars)
        if (simUsed < used) {
          simBudgetText = t('simBudgetFreed', {
            cost: entryCost, before: fmtNumber(used), after: fmtNumber(simUsed), freed: fmtNumber(used - simUsed),
          })
        } else if (simUsed > used) {
          simBudgetText = t('simBudgetMore', {
            cost: entryCost, before: fmtNumber(used), after: fmtNumber(simUsed), extra: fmtNumber(simUsed - used),
          })
        } else {
          simBudgetText = t('simBudgetSame', { cost: entryCost, used: fmtNumber(used) })
        }
      }
      var simErrorText = simError
        ? (simError === 'target-changed' ? t('simTargetChanged') : t('simError') + ': ' + simError)
        : null
      var simPanel = selectedIsSimulated
        ? h('div', { className: 'ms-sim' },
          h('div', { className: 'ms-sim-head' },
            h('h3', { className: 'ms-sim-title' }, t('simTitle')),
          ),
          simErrorText
            ? h('p', { className: 'ms-sim-note', role: 'alert' }, simErrorText)
            : null,
          !simViewData && !simErrorText ? h('p', { className: 'ms-sim-note' }, t('simulating')) : null,
          simViewData
            ? h(React.Fragment, null,
              h('p', { className: 'ms-sim-note' }, t('simNote')),
              simBudgetText ? h('p', null, simBudgetText) : null,
              simNew.length > 0
                ? h('div', { className: 'ms-sim-group' },
                  h('p', { className: 'ms-sim-group-title' }, t('simNewTitle', { count: simNew.length })),
                  h('ul', { className: 'ms-sim-lines' }, simNew.slice(0, 4).map(function (entry, index) {
                    return h('li', { key: entry.id || index }, entry.injectedText || entry.text)
                  })),
                  simNew.length > 4
                    ? h('details', { className: 'ms-compare-more' },
                      h('summary', null, t('actualMore', { count: simNew.length - 4 })),
                      h('ul', { className: 'ms-sim-lines' }, simNew.slice(4).map(function (entry, index) {
                        return h('li', { key: entry.id || index }, entry.injectedText || entry.text)
                      })))
                    : null)
                : h('p', { className: 'ms-sim-note' }, t('simNewNone', { remaining: fmtNumber(simRemaining == null ? 0 : simRemaining) })),
            )
            : null,
        )
        : null

      var selectedHealth = selected ? (healthMap[selected.id] || []) : []
      var selectedOrigin = selected ? originText(t, selected.source, selected.sourceSessionId, selected.callId) : ''
      var detailBody = selected
        ? h(React.Fragment, null,
          h('div', { className: 'ms-inspector-top' },
            h(StatusBadge, { status: selected.status, t: t }),
            h('span', { className: 'ms-insp-position' }, selected.status === 'injected'
              ? t('positionValue', { position: selected.position })
              : t('notInRequest')),
          ),
          h('h3', { className: 'ms-insp-label' }, selected.status === 'injected' ? t('injectedTextLabel') : t('storedTextLabel')),
          h('p', {
            className: 'ms-insp-text', 'data-status': selected.status,
            'data-expanded': expanded && canExpand ? 'true' : 'false',
          }, selectedText),
          h('dl', { className: 'ms-facts' },
            h('dt', null, t('scopeFact')), h('dd', null, t(scopeLongKey(selected.scope))),
            h('dt', null, t('sourceFact')), h('dd', null, sourceLabel(t, selected.source)),
            h('dt', null, t('updatedFact')), h('dd', null, fmtDate(selected.updatedAt)),
          ),
          selectedOrigin ? h('p', { className: 'ms-prov' }, selectedOrigin) : null,
          h('div', { className: 'ms-why' },
            h('h3', null, t('whyTitle')),
            h('p', null, whyText),
          ),
          selectedHealth.length > 0
            ? h('div', { className: 'ms-health-block' },
              h('h3', null, t('healthTitle')),
              h('ul', { className: 'ms-health-list' }, selectedHealth.map(function (hint, index) {
                return h('li', { key: index }, healthDetail(t, hint))
              })))
            : null,
          h('div', { className: 'ms-insp-actions' },
            h('button', {
              type: 'button', className: 'ms-button', 'data-size': 'small', 'aria-live': 'polite',
              onClick: copySelected,
            }, copyLabel),
            canExpand
              ? h('button', {
                type: 'button', className: 'ms-button', 'data-size': 'small', 'aria-expanded': expanded,
                onClick: function () { setExpanded(function (value) { return !value }) },
              }, expanded ? t('collapseText') : t('expandText'))
              : null,
            selected.status === 'injected'
              ? h('button', {
                type: 'button', className: 'ms-button', 'data-size': 'small', 'aria-pressed': selectedIsSimulated,
                onClick: toggleSimulation,
              }, simButtonLabel)
              : null,
            typeof props.openMemory === 'function'
              ? h('button', { type: 'button', className: 'ms-button', 'data-size': 'small', onClick: openMemoryPage }, t('openMemory'))
              : null,
          ),
          simPanel,
        )
        : h('p', { className: 'ms-insp-empty' }, t('inspectorEmpty'))

      var inspector = inlineMode
        ? null
        : h('aside', { key: 'inspector', className: 'ms-card ms-inspector', 'aria-label': t('inspectorLabel') },
          h('h2', { className: 'ms-card-title' }, t('inspectorTitle')),
          detailBody,
        )

      var list = h('section', { key: 'list', className: 'ms-card ms-list-card' },
        h('div', { className: 'ms-list-head' },
          h('h2', { className: 'ms-card-title' }, t('listTitle')),
          h('div', { className: 'ms-filters', role: 'group', 'aria-label': t('filterLabel') },
            rowsForFilter.map(function (item) {
              return h('button', {
                key: item.id, type: 'button', className: 'ms-filter', 'aria-pressed': filter === item.id,
                onClick: function () { setFilter(item.id) },
              }, item.label)
            })),
        ),
        h('div', { className: 'ms-list-tools' },
          h('input', {
            className: 'ms-search', type: 'search', value: query,
            placeholder: t('searchPlaceholder'), 'aria-label': t('searchLabel'),
            onChange: function (e) { setQuery(e.target.value) },
          }),
          h('select', {
            className: 'ms-tool-select', value: scopeFilter, 'aria-label': t('scopeFilterLabel'),
            onChange: function (e) { setScopeFilter(e.target.value) },
          },
            h('option', { value: 'all' }, t('scopeAll')),
            h('option', { value: 'global' }, t('scopeGlobal')),
            h('option', { value: 'session' }, t('scopeSession')),
          ),
        ),
        filtered.length === 0
          ? h('p', { className: 'ms-empty-inline' }, t('listEmpty'))
          : h('div', { className: 'ms-rows' }, filtered.map(function (entry) {
            var hints = healthMap[entry.id] || []
            var row = h('button', {
              type: 'button', className: 'ms-row',
              'aria-pressed': selectedId === entry.id, onClick: function () { selectEntry(entry) },
            },
              h('span', { className: 'ms-row-status' }, h(StatusBadge, { status: entry.status, t: t })),
              h('span', { className: 'ms-row-index', 'aria-hidden': true }, entry.status === 'injected' ? '#' + entry.position : '—'),
              h('span', { className: 'ms-row-main' },
                h('span', { className: 'ms-row-text' }, entry.text),
                h('span', { className: 'ms-row-sub' }, t('rowMeta', {
                  scope: scopeLabel(t, entry.scope), chars: fmtNumber(entry.chars),
                })),
                hints.length > 0
                  ? h('span', { className: 'ms-health-chips' }, hints.map(function (hint, index) {
                    return h('span', { key: index, className: 'ms-health-chip', title: healthDetail(t, hint) }, healthChipLabel(t, hint))
                  }))
                  : null),
            )
            return h('div', { key: entry.id, className: 'ms-row-wrap' },
              row,
              inlineMode && selectedId === entry.id
                ? h('div', { className: 'ms-inline-detail', role: 'region', 'aria-label': t('inspectorLabel') },
                  h('h3', { className: 'ms-inline-title' }, t('inspectorTitle')),
                  detailBody)
                : null,
            )
          })),
      )

      function timelineRow(event) {
        var isBudget = event.type === 'budget'
        var detailText = isBudget
          ? t('timelineBudget', {
            includedBefore: fmtNumber(event.includedBefore), includedAfter: fmtNumber(event.includedAfter),
            usedBefore: fmtNumber(event.usedBefore), usedAfter: fmtNumber(event.usedAfter), limit: fmtNumber(event.limit),
            omittedBefore: fmtNumber(event.omittedBefore), omittedAfter: fmtNumber(event.omittedAfter),
          })
          : event.text
        var origin = !isBudget ? originText(t, event.source, event.actorSessionId, event.callId) : ''
        return h('li', { key: event.id, className: 'ms-timeline-item', 'data-type': event.type },
          h('time', { className: 'ms-timeline-time', dateTime: event.at }, fmtDate(event.at)),
          h('div', { className: 'ms-timeline-body' },
            h('h3', { className: 'ms-timeline-title' }, eventTitle(t, event.type)),
            detailText ? h('p', { className: 'ms-timeline-detail' }, detailText) : null,
            origin ? h('p', { className: 'ms-timeline-meta' }, origin) : null,
          ))
      }
      var timelineEvents = available && Array.isArray(data.timeline) ? data.timeline : []
      var timelineItems = timelineEvents.map(timelineRow)
      var olderTimeline = timelineItems.slice(8)
      var timelineCard = h('section', { key: 'timeline', className: 'ms-card ms-timeline-card' },
        h('div', { className: 'ms-card-head' },
          h('h2', { className: 'ms-card-title' }, t('timelineTitle')),
          h('span', { className: 'ms-card-hint' }, t('timelineHint')),
        ),
        timelineItems.length === 0
          ? h('p', { className: 'ms-empty-inline' }, t('timelineEmpty'))
          : h(React.Fragment, null,
            h('ol', { className: 'ms-timeline-list' }, timelineItems.slice(0, 8)),
            olderTimeline.length > 0
              ? h('details', { className: 'ms-compare-more ms-timeline-extra' },
                h('summary', null, t('timelineMore', { count: olderTimeline.length })),
                h('ol', { className: 'ms-timeline-list' }, olderTimeline))
              : null),
      )

      var notice = error
        ? h('div', { className: 'ms-notice', role: 'alert' },
          h('span', null, t('refreshError')), h('span', { className: 'ms-notice-detail' }, error),
          h('button', { type: 'button', className: 'ms-button', onClick: refreshNow }, t('retry')),
        )
        : null
      var subscriptionNotice = subscriptionWarning
        ? h('div', { className: 'ms-notice', 'data-tone': 'muted', role: 'status' }, t('subscriptionFallback'))
        : null

      return h('div', { className: 'ms-page', ref: setPageNode },
        h(Styles, { key: 'css' }),
        h('div', { className: 'ms-canvas' },
          header,
          notice,
          subscriptionNotice,
          ledger,
          actualCard,
          healthCard,
          h('div', { className: 'ms-stage' },
            core,
            inspector,
            tray,
          ),
          list,
          timelineCard,
          h('footer', { className: 'ms-footnote' },
            h('span', null, t('previewNote')),
            h('span', null, t('readOnlyNote')),
          ),
        ),
      )
    }

    // ---------------------------------------------------------------------
    // Plugin
    // ---------------------------------------------------------------------
    async function apply(ctx) {
      try {
        ctx.effect(function () { return ctx.locale.register(NS, { en: en, zh: zh }) }, 'memory-strata: dictionaries')
      } catch (e) {
        try { console.error('[memory-strata] locale registration failed:', e && e.message ? e.message : e) } catch (_e) { /* guarded */ }
      }

      var mount = createMountState()
      var layoutService = null
      try {
        layoutService = (typeof ctx.get === 'function' ? ctx.get('layout') : undefined) || ctx.layout || null
      } catch (e) { layoutService = null }
      var openMemory = layoutService && typeof layoutService.selectPanel === 'function'
        ? function () {
          try { layoutService.selectPanel('memory') } catch (e) {
            try { console.error('[memory-strata] open Memory failed:', e && e.message ? e.message : e) } catch (_e) { /* guarded */ }
          }
        }
        : undefined

      // Contribute the UI before the Remote mount resolves, so a slow or
      // failing namespace never hides the entry or the page's error message.
      ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 16, locale: NS,
          label: function () {
            try {
              var text = ctx.locale.bind(NS)('title')
              return text || 'Memory strata'
            } catch (e) {
              return 'Memory strata'
            }
          },
        }, StrataIcon)
      })
      ctx.slots.inject('main', function () {
        return ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
          inject: function () { return { mount: mount, openMemory: openMemory } },
        }, MemoryStrataPage)
      })

      try {
        // This package both mounts and consumes its namespace, so it reads the
        // namespace through ctx.get instead of declaring it in inject.
        var dispose = await ctx.remote.$mount(TYPERT_REMOTE)
        ctx.effect(function () { return function () { return dispose() } }, 'memory-strata: remote mount')
        var ns = ctx.get('remote.memoryStrata')
        if (ns === undefined) throw new Error('ctx.get("remote.memoryStrata") returned undefined after $mount')
        mount.set({ ns: ns })
      } catch (e) {
        var message = (e && e.message) ? e.message : String(e)
        try { console.error('[memory-strata] remote mount failed:', message) } catch (_e) { /* guarded */ }
        mount.set({ error: message })
      }
    }

    return { inject: ['remote', 'slots', 'locale'], apply: apply }
  },
})
