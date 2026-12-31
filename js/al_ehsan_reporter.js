/* ==========================================================================
   DEEN Suite - Unified Interactive Error Flag & Complete Screenshot Engine
   v2.0.0 - Rock-Solid, 100% Offline, Zero-Dependency, Cross-App Module
   - Complete Full-Page & Exact Current-View DOM-to-Canvas Screenshot Capture
     with inlined WOFF2 Arabic/Urdu/Icon fonts, images, canvases & form values
   - Seamless Android WebView native fallback + Smart Snapshot fallback + Upload
   - Interactive Markup: Red Arrow, Red Pen, Red Box, Yellow Highlight, Undo,
     Clear, Fullscreen Expand (1:1 aspect-locked canvas = zero coordinate drift)
   - Reliable Delivery: Android Bridge / Native Web Share (with PNG file) /
     PNG Download + Copy Image + Copy Report + 1-Tap Gmail & Email App
   - Stress-hardened: race-safe tokens, memory-capped canvas, corrupt-storage
     resilience, multi-touch pointercancel safety, RTL/LTR & all themes
   ========================================================================== */
(function (global) {
  'use strict';

  const DEFAULT_SUPPORT_EMAIL = 'jamiasupport1@gmail.com';
  const DEFAULT_ORG_NAME = 'Jamia Abi Hurairah';
  const DEFAULT_ORG_NAME_UR = 'جامعہ ابی ہریرہ';
  const DEFAULT_ORG_URL = 'https://www.jamiaabihurairah.com/';
  const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
  const MAX_FULL_CAPTURE_H = 2800;
  const MAX_CANVAS_SIDE = 3600;
  const MAX_CANVAS_PIXELS = (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 2) ? 2000000 : 8000000;
  const MAX_INLINE_ASSET_BYTES = 2500 * 1024;
  const MAX_INLINE_URDU_FONT_BYTES = 6000 * 1024;
  const MAX_MAILTO_ENCODED = 1450;
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4.5;

  const ICONS = {
    flag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11.5l-1.8 4 1.8 4H5"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5"/><path d="M10 5h9v9"/></svg>',
    pen: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    box: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/></svg>',
    hl: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    pan: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.8-5.9-2.2L3.3 17a2 2 0 0 1 2.8-2.8L8 16"/></svg>',
    zoomIn: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg>',
    zoomOut: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
    expand: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    shrink: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
    upload: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
  };

  const QUICK_CATS = [
    { id: 'word',   en: 'Wrong Word / Text', ur: 'غلط لفظ / متن' },
    { id: 'audio',  en: 'Audio',             ur: 'آواز' },
    { id: 'layout', en: 'Screen / Display',  ur: 'ڈیزائن / اسکرین' },
    { id: 'other',  en: 'Other',             ur: 'دیگر' }
  ];

  const _fontDataCache = new Map();
  const _imgDataCache = new Map();
  const _glyphDataCache = new Map();
  let _cssBaseCache = null;
  let _stylesInjected = false;

  function injectScopedStyles() {
    if (_stylesInjected || document.getElementById('def-error-flag-styles')) {
      _stylesInjected = true;
      return;
    }
    const style = document.createElement('style');
    style.id = 'def-error-flag-styles';
    style.textContent = `
      .def-backdrop {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        left: 0;
        inset: 0;
        width: 100%;
        height: 100vh;
        height: 100dvh;
        z-index: 12050;
        background: rgba(6, 10, 22, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding-top: calc(10px + env(safe-area-inset-top, 0px));
        padding-right: calc(10px + env(safe-area-inset-right, 0px));
        padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));
        padding-left: calc(10px + env(safe-area-inset-left, 0px));
        box-sizing: border-box;
        overscroll-behavior: none;
      }
      .def-backdrop[hidden] { display: none !important; }
      .def-modal {
        --def-bg: var(--surface, var(--card, var(--theme-card, #ffffff)));
        --def-surface: var(--surface-alt, var(--surface-2, var(--theme-surface, #f1f5f9)));
        --def-border: var(--border, var(--theme-card-border, rgba(15, 23, 42, 0.16)));
        --def-text: var(--text, var(--theme-text, #0f172a));
        --def-muted: var(--text-muted, var(--muted, var(--theme-text-muted, #475569)));
        --def-accent: var(--accent, var(--theme-accent, #744a04));
        width: 100%;
        max-width: 580px;
        max-height: 92vh;
        max-height: 92dvh;
        background: var(--def-bg);
        color: var(--def-text);
        border: 1.5px solid var(--def-border);
        border-radius: 20px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        overscroll-behavior: contain;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-sizing: border-box;
      }
      .def-modal.is-dark {
        --def-bg: var(--surface, var(--card, var(--theme-card, #111827)));
        --def-surface: var(--surface-alt, var(--surface-2, var(--theme-surface, #1e293b)));
        --def-border: var(--border, var(--theme-card-border, rgba(255, 255, 255, 0.14)));
        --def-text: var(--text, var(--theme-text, #f8fafc));
        --def-muted: var(--text-muted, var(--muted, var(--theme-text-muted, #94a3b8)));
        --def-accent: var(--accent, var(--theme-accent, #e4b85b));
      }
      .def-modal.is-expanded {
        max-width: 100%;
        max-height: 100%;
        width: 100%;
        height: 100%;
      }
      @media (forced-colors: active) {
        .def-mode-btn.active,
        .def-tool-btn.active,
        .def-cat.active {
          border: 2px solid Highlight !important;
          outline: 1px solid Highlight;
        }
      }
      .def-modal[dir="rtl"] .def-title,
      .def-modal[dir="rtl"] .def-mode-btn,
      .def-modal[dir="rtl"] .def-hint,
      .def-modal[dir="rtl"] .def-tool-btn span,
      .def-modal[dir="rtl"] .def-cat,
      .def-modal[dir="rtl"] .def-textarea,
      .def-modal[dir="rtl"] .def-send-cta span,
      .def-modal[dir="rtl"] .def-util-btn span,
      .def-modal[dir="rtl"] .def-ready-banner,
      .def-modal[dir="rtl"] .def-diag summary {
        font-family: 'Jameel Noori Nastaleeq', serif !important;
        font-weight: 400 !important;
        line-height: 1.9 !important;
      }
      .def-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--def-border);
        flex-shrink: 0;
      }
      .def-head-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .def-head-ico {
        width: 36px;
        height: 36px;
        border-radius: 11px;
        background: rgba(239, 68, 68, 0.12);
        border: 1px solid rgba(239, 68, 68, 0.32);
        color: #ef4444;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .def-title {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        line-height: 1.25;
        color: var(--def-text);
      }
      .def-sub {
        font-size: 12px;
        color: var(--def-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 340px;
      }
      .def-close-btn {
        appearance: none;
        width: 40px;
        height: 40px;
        min-width: 40px;
        min-height: 40px;
        border-radius: 12px;
        border: 1px solid var(--def-border);
        background: var(--def-surface);
        color: var(--def-text);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }
      .def-close-btn:hover { border-color: var(--def-accent); }
      .def-body {
        flex: 1 1 auto;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: 12px 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .def-modal.is-expanded .def-body {
        gap: 10px;
      }
      .def-shot-card {
        border: 1.5px solid var(--def-border);
        border-radius: 16px;
        background: var(--def-surface);
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .def-modal.is-expanded .def-shot-card {
        flex: 1 1 auto;
        min-height: 0;
        overflow: hidden;
      }
      .def-modal.is-expanded .def-cats,
      .def-modal.is-expanded .def-textarea,
      .def-modal.is-expanded .def-send-cta,
      .def-modal.is-expanded .def-util-row,
      .def-modal.is-expanded .def-diag,
      .def-modal.is-expanded #def-ready-slot {
        display: none !important;
      }
      .def-shot-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
      }
      .def-shot-bar-right {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .def-zoom-pill {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 999px;
        background: var(--def-bg);
        border: 1px solid var(--def-border);
      }
      .def-zoom-btn {
        appearance: none;
        border: none;
        background: transparent;
        color: var(--def-text);
        min-width: 30px;
        height: 30px;
        padding: 0 6px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.14s ease;
      }
      .def-zoom-btn:hover { background: rgba(128, 128, 128, 0.14); }
      .def-zoom-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      .def-zoom-pct { min-width: 40px; font-variant-numeric: tabular-nums; color: var(--def-muted); }
      .def-bar-ico-btn {
        appearance: none;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1px solid var(--def-border);
        background: var(--def-bg);
        color: var(--def-text);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .def-bar-ico-btn:hover { border-color: var(--def-accent); }
      .def-mode-seg {
        display: inline-flex;
        padding: 3px;
        border-radius: 999px;
        background: var(--def-bg);
        border: 1px solid var(--def-border);
        gap: 2px;
      }
      .def-mode-btn {
        appearance: none;
        border: none;
        background: transparent;
        color: var(--def-muted);
        font-size: 12px;
        font-weight: 700;
        min-height: 30px;
        padding: 3px 10px;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
      }
      .def-mode-btn.active {
        background: var(--def-accent);
        color: #ffffff;
      }
      .def-modal.is-dark .def-mode-btn.active {
        color: #090d16;
      }
      .def-mode-btn:disabled { opacity: 0.5; cursor: wait; }
      .def-shot-meta {
        display: none;
      }
      .def-canvas-scroll {
        position: relative;
        border-radius: 12px;
        border: 1px solid var(--def-border);
        background: var(--def-bg);
        max-height: 46vh;
        overflow: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        text-align: center;
      }
      .def-modal.is-expanded .def-canvas-scroll {
        flex: 1 1 auto;
        max-height: none;
        min-height: 0;
      }
      .def-canvas-stage {
        position: relative;
        display: block;
        width: 100%;
        margin: 0 auto;
        transform-origin: top left;
      }
      .def-canvas {
        display: block;
        width: 100%;
        height: auto;
        margin: 0 auto;
        cursor: crosshair;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .def-canvas.is-pan { cursor: grab; }
      .def-canvas.is-pan:active { cursor: grabbing; }
      .def-capturing-ov {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 180px;
        color: var(--def-muted);
        font-size: 13px;
        font-weight: 700;
      }
      .def-spinner {
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: 3px solid rgba(128, 128, 128, 0.25);
        border-top-color: var(--def-accent);
        animation: defSpin 0.7s linear infinite;
      }
      @keyframes defSpin { to { transform: rotate(360deg); } }
      .def-hint {
        font-size: 11.5px;
        color: var(--def-muted);
        text-align: center;
        margin: 0;
      }
      .def-tools {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        padding-bottom: 1px;
      }
      .def-tools::-webkit-scrollbar { display: none; }
      .def-tool-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-height: 36px;
        min-width: 36px;
        padding: 5px 9px;
        border-radius: 10px;
        border: 1.5px solid var(--def-border);
        background: var(--def-bg);
        color: var(--def-text);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .def-tool-btn.is-pan-tool.active {
        border-color: var(--def-accent);
        background: rgba(var(--theme-accent-rgb, 112, 73, 4), 0.14);
        color: var(--def-accent);
      }
      .def-tool-btn.active {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.12);
        color: #dc2626;
      }
      .def-modal.is-dark .def-tool-btn.active { color: #f87171; }
      .def-tool-btn.is-hl.active {
        border-color: #f59e0b;
        background: rgba(245, 158, 11, 0.15);
        color: #b45309;
      }
      .def-modal.is-dark .def-tool-btn.is-hl.active { color: #fbbf24; }
      .def-tool-btn:disabled { opacity: 0.42; cursor: not-allowed; }
      .def-cats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .def-cat {
        appearance: none;
        min-height: 38px;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1.5px solid var(--def-border);
        background: var(--def-surface);
        color: var(--def-text);
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .def-cat.active {
        border-color: #059669;
        background: rgba(16, 185, 129, 0.14);
        color: #047857;
      }
      .def-modal.is-dark .def-cat.active { color: #34d399; }
      .def-textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1.5px solid var(--def-border);
        background: var(--def-surface);
        color: var(--def-text);
        font-family: inherit;
        font-size: 14px;
        line-height: 1.45;
        resize: vertical;
        min-height: 60px;
      }
      .def-textarea:focus { outline: none; border-color: var(--def-accent); }
      .def-send-cta {
        appearance: none;
        width: 100%;
        min-height: 46px;
        padding: 10px 16px;
        border-radius: 14px;
        border: none;
        background: var(--def-accent);
        color: var(--theme-accent-text, #ffffff);
        font-size: 14.5px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
      }
      .def-modal.is-dark .def-send-cta { color: #090d16; }
      .def-send-cta:hover { filter: brightness(1.06); }
      .def-send-cta:disabled { opacity: 0.6; cursor: wait; }
      .def-util-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }
      .def-util-btn {
        appearance: none;
        min-height: 40px;
        padding: 6px 8px;
        border-radius: 11px;
        border: 1px solid var(--def-border);
        background: var(--def-surface);
        color: var(--def-text);
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
        white-space: nowrap;
      }
      .def-util-btn:hover { border-color: var(--def-accent); }
      .def-ready-banner {
        border-radius: 12px;
        border: 1.5px solid rgba(16, 185, 129, 0.45);
        background: rgba(16, 185, 129, 0.11);
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 12.5px;
      }
      .def-ready-acts {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .def-ready-link {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 36px;
        padding: 5px 12px;
        border-radius: 9px;
        background: var(--def-bg);
        border: 1px solid var(--def-border);
        color: var(--def-text);
        font-size: 12px;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
      }
      .def-ready-link.primary {
        background: var(--def-accent);
        border-color: transparent;
        color: #ffffff;
      }
      .def-modal.is-dark .def-ready-link.primary { color: #090d16; }
      .def-diag {
        border: 1px solid var(--def-border);
        border-radius: 12px;
        padding: 8px 10px;
        background: var(--def-surface);
        font-size: 12px;
      }
      .def-diag summary { cursor: pointer; font-weight: 700; color: var(--def-muted); }
      .def-diag pre {
        margin: 8px 0 0;
        white-space: pre-wrap;
        word-break: break-word;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        color: var(--def-text);
      }
      @media (max-width: 480px) {
        .def-util-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .def-sub { max-width: 210px; }
        .def-tool-btn { padding: 5px 8px; font-size: 11.5px; gap: 3px; }
      }
    `;
    document.head.appendChild(style);
    _stylesInjected = true;
  }

  function safeSlice(str, maxLen) {
    const s = String(str == null ? '' : str);
    if (maxLen <= 0 || s.length <= maxLen) return s;
    let end = maxLen;
    const code = s.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
    return s.slice(0, end);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function nextFrames(count) {
    return new Promise((resolve) => {
      let n = Math.max(1, count || 1);
      const tick = () => {
        if (--n <= 0) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function raceTimeout(promise, ms) {
    return Promise.race([
      Promise.resolve(promise).catch(() => null),
      new Promise((resolve) => setTimeout(() => resolve(null), ms))
    ]);
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      } catch (e) {
        resolve('');
      }
    });
  }

  async function fetchAsDataUrl(url, timeoutMs, maxBytes) {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 2500) : null;
      const res = await fetch(url, { credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      if (!res || !res.ok) return '';
      const blob = await res.blob();
      const limit = maxBytes || MAX_INLINE_ASSET_BYTES;
      if (blob.size > limit) return '';
      return await blobToDataUrl(blob);
    } catch (e) {
      return '';
    }
  }

  async function inlineImageElement(liveImg) {
    if (!liveImg) return '';
    const src = liveImg.currentSrc || liveImg.getAttribute('src') || '';
    if (!src) return '';
    if (src.startsWith('data:')) return src;
    if (_imgDataCache.has(src)) return _imgDataCache.get(src);

    let dataUrl = '';
    try {
      if (liveImg.complete && liveImg.naturalWidth > 0 && liveImg.naturalHeight > 0) {
        const maxSide = 1024;
        let w = liveImg.naturalWidth;
        let h = liveImg.naturalHeight;
        if (w > maxSide || h > maxSide) {
          const s = Math.min(maxSide / w, maxSide / h);
          w = Math.max(1, Math.round(w * s));
          h = Math.max(1, Math.round(h * s));
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');
        g.drawImage(liveImg, 0, 0, w, h);
        dataUrl = c.toDataURL('image/png');
      }
    } catch (e) {
      dataUrl = '';
    }
    if (!dataUrl && !src.startsWith('file:')) {
      dataUrl = await fetchAsDataUrl(src, 1800);
    }
    if (_imgDataCache.size > 120) _imgDataCache.clear();
    _imgDataCache.set(src, dataUrl);
    return dataUrl;
  }

  const COMPUTED_STYLE_PROPS = [
    'display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'float', 'clear',
    'box-sizing', 'min-width', 'min-height', 'max-width', 'max-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-content', 'align-self',
    'flex-grow', 'flex-shrink', 'flex-basis', 'order', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-column', 'grid-row',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat',
    'color', 'opacity', 'box-shadow', 'overflow-x', 'overflow-y', 'transform', 'direction',
    'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
    'text-align', 'text-decoration', 'text-transform', 'white-space', 'text-overflow', 'vertical-align',
    'list-style-type', 'visibility'
  ];

  const PSEUDO_STYLE_PROPS = [
    'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'z-index',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'background-image', 'opacity', 'transform', 'box-sizing', 'pointer-events'
  ];

  function clonePseudoIfVisible(liveEl, cloneEl, pseudo) {
    try {
      const pcs = getComputedStyle(liveEl, pseudo);
      if (!pcs || pcs.content === 'none' || pcs.display === 'none' || pcs.visibility === 'hidden' || pcs.opacity === '0') return;
      const pw = parseFloat(pcs.width) || 0;
      const ph = parseFloat(pcs.height) || 0;
      const hasBorder = (parseFloat(pcs.borderTopWidth) || 0) > 0 || (parseFloat(pcs.borderLeftWidth) || 0) > 0;
      const hasBg = pcs.backgroundColor && pcs.backgroundColor !== 'rgba(0, 0, 0, 0)' && pcs.backgroundColor !== 'transparent';
      if (!hasBorder && !hasBg) return;
      if (pw < 4 || ph < 4 || pw > 160 || ph > 160) return;
      if (pcs.position !== 'absolute') return;
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      let stStr = 'display:block;pointer-events:none;';
      for (let i = 0; i < PSEUDO_STYLE_PROPS.length; i++) {
        const p = PSEUDO_STYLE_PROPS[i];
        const v = pcs.getPropertyValue(p);
        if (!v) continue;
        if (p === 'background-image' && /url\(/i.test(v) && !/url\(['"]?data:/i.test(v)) continue;
        stStr += `${p}:${v};`;
      }
      span.setAttribute('style', stStr);
      if (pseudo === '::before') cloneEl.insertBefore(span, cloneEl.firstChild);
      else cloneEl.appendChild(span);
    } catch (e) { /* ignore */ }
  }

  function rasterizeLiveGlyph(text, cs, rect, forceWeight) {
    const cleanText = String(text || '').trim();
    if (!cleanText || !cs) return '';
    const fs = Math.max(10, Math.min(72, parseFloat(cs.fontSize) || 18));
    const fam = cs.fontFamily || 'sans-serif';
    const fw = forceWeight || cs.fontWeight || '400';
    const col = cs.color || '#1c1914';
    const rw = Math.max(Math.ceil(fs * 1.15), Math.ceil((rect && rect.width) || fs * 1.2));
    const rh = Math.max(Math.ceil(fs * 1.25), Math.ceil((rect && rect.height) || fs * 1.25));
    const cacheKey = `${fam}|${fw}|${fs}|${col}|${rw}x${rh}|${cleanText}`;
    if (_glyphDataCache.has(cacheKey)) return _glyphDataCache.get(cacheKey);
    try {
      const dpr = 2;
      const c = document.createElement('canvas');
      c.width = Math.max(2, Math.min(512, rw * dpr));
      c.height = Math.max(2, Math.min(256, rh * dpr));
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.font = `${fw} ${fs}px ${fam}`;
      g.fillStyle = col;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(cleanText, rw / 2, rh / 2 + 0.5);
      const du = c.toDataURL('image/png');
      if (_glyphDataCache.size > 400) _glyphDataCache.clear();
      _glyphDataCache.set(cacheKey, du);
      return du;
    } catch (e) {
      return '';
    }
  }

  function syncVisibleTreeAndStyles(liveRoot, cloneRoot, inlineComputed, rasterizeIcons) {
    if (!liveRoot || !cloneRoot) return;
    const walk = (liveEl, cloneEl) => {
      if (!liveEl || !cloneEl || liveEl.nodeType !== 1 || cloneEl.nodeType !== 1) return;
      const cs = getComputedStyle(liveEl);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || liveEl.hasAttribute('hidden') || liveEl.id === 'def-backdrop' || liveEl.classList.contains('def-backdrop')) {
        cloneEl.setAttribute('data-def-prune', '1');
        return;
      }

      if (inlineComputed) {
        let styleStr = '';
        const tag = liveEl.tagName ? liveEl.tagName.toLowerCase() : '';
        const isReplaced = tag === 'img' || tag === 'svg' || tag === 'canvas' || tag === 'input' || tag === 'textarea' || tag === 'select';
        const isFixedBox = isReplaced || (cs.position === 'absolute') || (cs.position === 'fixed') ||
          liveEl.classList.contains('surah-number-badge') || liveEl.classList.contains('juz-num') || liveEl.classList.contains('brand-icon') ||
          liveEl.classList.contains('icon-btn') || liveEl.classList.contains('mq-v3-play-ico') ||
          liveEl.classList.contains('progress-bar-fill') || liveEl.classList.contains('progress-bar-track');
        for (let p = 0; p < COMPUTED_STYLE_PROPS.length; p++) {
          const prop = COMPUTED_STYLE_PROPS[p];
          let val = cs.getPropertyValue(prop);
          if (!val) continue;
          if (prop === 'background-image' && /url\(/i.test(val) && !/url\(['"]?data:/i.test(val)) continue;
          if (prop === 'position' && val === 'fixed') val = 'absolute';
          // Avoid pinning subpixel max-width on inline text spans which causes last-letter wrapping in SVG foreignObject
          if ((prop === 'min-width' || prop === 'min-height' || prop === 'max-width' || prop === 'max-height') && (val === 'auto' || val === 'none' || val === '0px')) continue;
          styleStr += `${prop}:${val};`;
        }
        // Only pin explicit width/height on replaced elements, icons, badges, and absolute layers - NEVER on text spans/headings!
        if (isFixedBox) {
          const wv = cs.getPropertyValue('width');
          const hv = cs.getPropertyValue('height');
          if (wv && wv !== 'auto') styleStr += `width:${wv};`;
          if (hv && hv !== 'auto') styleStr += `height:${hv};`;
        }
        if (styleStr) cloneEl.setAttribute('style', styleStr);
        if (liveEl.classList.contains('surah-number-badge') || liveEl.classList.contains('juz-num')) {
          clonePseudoIfVisible(liveEl, cloneEl, '::before');
          clonePseudoIfVisible(liveEl, cloneEl, '::after');
        }
      }

      if (rasterizeIcons) {
        const fam = (cs.fontFamily || '').toLowerCase();
        const isIcon = liveEl.classList.contains('material-symbols-rounded') || fam.includes('material symbols');
        const isCallig = fam.includes('surahcalligraphy') || liveEl.classList.contains('surah-name-ar');
        if ((isIcon || isCallig) && liveEl.children.length === 0) {
          const rect = liveEl.getBoundingClientRect();
          const du = rasterizeLiveGlyph(liveEl.textContent, cs, rect, isIcon ? '400' : null);
          if (du) {
            const w = Math.max(12, Math.round(rect.width || parseFloat(cs.fontSize) || 18));
            const h = Math.max(12, Math.round(rect.height || parseFloat(cs.fontSize) || 18));
            cloneEl.textContent = '';
            const im = document.createElement('img');
            im.setAttribute('src', du);
            im.setAttribute('style', `display:inline-block;width:${w}px;height:${h}px;vertical-align:middle;object-fit:contain;pointer-events:none;`);
            cloneEl.appendChild(im);
            return;
          }
        }
      }

      const liveKids = liveEl.children;
      const cloneKids = cloneEl.children;
      const len = Math.min(liveKids.length, cloneKids.length);
      for (let i = 0; i < len; i++) {
        walk(liveKids[i], cloneKids[i]);
      }
    };

    walk(liveRoot, cloneRoot);
    cloneRoot.querySelectorAll('[data-def-prune="1"]').forEach((n) => n.remove());
  }

  async function getInlinedStylesheetText() {
    const hEl = document.documentElement;
    const hasUrNodes = Boolean(document.querySelector && document.querySelector('.ae-ur, [lang="ur"]'));
    const useJameel = hasUrNodes || hEl.getAttribute('data-ur-font') === 'jameel' || hEl.getAttribute('data-lang') === 'ur' || hEl.dir === 'rtl';
    const sheetSig = (document.styleSheets ? document.styleSheets.length : 0) + ':' +
      (document.getElementById('ae-dsm-styles') ? 'd' : '') +
      (document.getElementById('ae-mz-styles') ? 'm' : '') +
      (document.getElementById('ae-quran-styles') ? 'q' : '');
    const cacheKey = (useJameel ? 'jameel' : 'default') + '|' + sheetSig;
    if (_cssBaseCache && _cssBaseCache.key === cacheKey) return _cssBaseCache;

    const parts = [];
    let hadBlockedSheets = false;
    let hadBlockedFonts = false;
    const sheets = Array.from(document.styleSheets || []);
    for (let i = 0; i < sheets.length; i++) {
      const sheet = sheets[i];
      if (sheet.ownerNode && sheet.ownerNode.id === 'def-error-flag-styles') continue;
      let text = '';
      const baseHref = sheet.href || window.location.href;
      try {
        const rules = sheet.cssRules;
        if (rules && rules.length) {
          const arr = [];
          for (let r = 0; r < rules.length; r++) arr.push(rules[r].cssText);
          text = arr.join('\n');
        }
      } catch (e) {
        hadBlockedSheets = true;
        if (sheet.href && !sheet.href.startsWith('file:')) {
          try {
            const res = await raceTimeout(fetch(sheet.href), 2000);
            if (res && res.ok) {
              text = await res.text();
              hadBlockedSheets = false;
            }
          } catch (e2) { /* ignore */ }
        }
      }
      if (!text) continue;

      const urlRegex = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/g;
      const replacements = [];
      let m;
      while ((m = urlRegex.exec(text)) !== null) {
        const full = m[0];
        const rawUrl = m[2].trim();
        if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('#')) continue;
        let abs = rawUrl;
        try { abs = new URL(rawUrl, baseHref).href; } catch (e) { continue; }
        replacements.push({ full, abs, rawUrl });
      }

      if (replacements.length) {
        const uniqueAbs = Array.from(new Set(replacements.map((x) => x.abs)));
        await Promise.all(uniqueAbs.map(async (absUrl) => {
          const lower = absUrl.toLowerCase();
          const isJameel = lower.includes('jameelnoori');
          const isLowRam = Boolean(typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 2);
          if (isJameel && (!useJameel || isLowRam)) {
            _fontDataCache.set(absUrl, '');
            return;
          }
          if (_fontDataCache.has(absUrl) && !(isJameel && useJameel && !_fontDataCache.get(absUrl))) return;
          if (/\.(woff2?|ttf|otf|png|jpe?g|webp|svg)(\?|$)/i.test(lower)) {
            const du = await fetchAsDataUrl(absUrl, isJameel ? 4500 : 2500, isJameel ? MAX_INLINE_URDU_FONT_BYTES : MAX_INLINE_ASSET_BYTES);
            if (!du && /\.(woff2?|ttf|otf)(\?|$)/i.test(lower) && !isJameel) hadBlockedFonts = true;
            _fontDataCache.set(absUrl, du);
          } else {
            _fontDataCache.set(absUrl, '');
          }
        }));
        text = text.replace(urlRegex, (match, q, rawUrl) => {
          const trimmed = rawUrl.trim();
          if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('#')) return match;
          let abs = trimmed;
          try { abs = new URL(trimmed, baseHref).href; } catch (e) { return 'none'; }
          const du = _fontDataCache.get(abs);
          return du ? `url("${du}")` : 'none';
        });
        text = text.replace(/@font-face\s*\{[^}]*src:\s*none[^}]*\}/gi, '');
      }
      parts.push(text);
    }

    const resObj = { key: cacheKey, css: parts.join('\n'), hadBlockedSheets, hadBlockedFonts };
    _cssBaseCache = resObj;
    return resObj;
  }

  function isCanvasNonBlank(canvas) {
    try {
      const g = canvas.getContext('2d', { willReadFrequently: true });
      const w = canvas.width;
      const h = canvas.height;
      if (w < 10 || h < 10) return false;
      const samples = [
        [0.15, 0.12], [0.5, 0.12], [0.85, 0.12],
        [0.2, 0.35], [0.5, 0.35], [0.8, 0.35],
        [0.2, 0.6], [0.5, 0.6], [0.8, 0.6],
        [0.3, 0.85], [0.7, 0.85]
      ];
      let first = null;
      let variance = 0;
      for (let i = 0; i < samples.length; i++) {
        const px = Math.min(w - 1, Math.max(0, Math.floor(w * samples[i][0])));
        const py = Math.min(h - 1, Math.max(0, Math.floor(h * samples[i][1])));
        const d = g.getImageData(px, py, 1, 1).data;
        if (d[3] < 10) continue;
        if (!first) { first = d; continue; }
        const diff = Math.abs(d[0] - first[0]) + Math.abs(d[1] - first[1]) + Math.abs(d[2] - first[2]);
        if (diff > 14) variance++;
      }
      return variance >= 1;
    } catch (e) {
      return false;
    }
  }

  function detectScrollContainer(root) {
    if (!root) return null;
    const candidates = [
      root.querySelector('#ae-main'),
      root.querySelector('#ats-main'),
      root.querySelector('#ti-main'),
      root.querySelector('#nq-main'),
      root.querySelector('.ats-modal-body'),
      root.querySelector('.ti-modal-body'),
      root.querySelector('.nq-modal-body'),
      root.querySelector('[data-def-scroll="1"]'),
      root
    ].filter(Boolean);
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.scrollHeight > el.clientHeight + 24 && el.clientHeight > 120) return el;
    }
    const se = document.scrollingElement || document.documentElement;
    if (se && se.scrollHeight > window.innerHeight + 24) return se;
    return candidates[0] || se;
  }

  function resolveEffectiveBg(isDark) {
    const candidates = [document.body, document.documentElement];
    for (let i = 0; i < candidates.length; i++) {
      try {
        const bg = getComputedStyle(candidates[i]).backgroundColor;
        if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return bg;
      } catch (e) { /* ignore */ }
    }
    return isDark ? '#0b1120' : '#f8fafc';
  }

  function extractVisibleBlocks(maxBlocks) {
    const blocks = [];
    const seen = new Set();
    const root = document.querySelector('#ae-main, #ats-main, #ti-main, #nq-main, main') || document.body;
    const sels = 'h1, h2, h3, .ar, .ur, .ar-txt, .qa-line, .ayah-ar, .ayah-text, .ats-v5-q-ur, .ats-v5-body-ur, .ats-v5-body-en, .ats-v5-tip-ur, p';
    const nodes = root.querySelectorAll(sels);
    for (let i = 0; i < nodes.length && blocks.length < (maxBlocks || 10); i++) {
      const el = nodes[i];
      if (!el || el.offsetParent === null) continue;
      if (el.closest('#def-backdrop, .def-backdrop, header, nav, footer')) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 8 || r.bottom < 0 || r.top > window.innerHeight + 240) continue;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length < 2 || seen.has(txt)) continue;
      seen.add(txt);
      const isAr = el.classList.contains('ar') || el.getAttribute('lang') === 'ar' || /[\u0600-\u06FF]/.test(txt);
      const isUr = el.classList.contains('ur') || el.getAttribute('lang') === 'ur' || /[ٹڈڑںےہپچگ]/.test(txt);
      blocks.push({
        text: safeSlice(txt, 160),
        kind: isUr ? 'ur' : (isAr ? 'ar' : 'en')
      });
    }
    return blocks;
  }

  function createDeenErrorFlag(rawCfg) {
    const cfg = Object.assign({
      globalName: 'DEEN_ERROR_FLAG',
      appId: 'deen',
      appName: 'Deen App',
      appNameUr: 'دین ایپ',
      appVersion: () => '1.0.0',
      supportEmail: DEFAULT_SUPPORT_EMAIL,
      orgName: DEFAULT_ORG_NAME,
      orgNameUr: DEFAULT_ORG_NAME_UR,
      orgUrl: DEFAULT_ORG_URL,
      historyKey: 'deen_error_reports_v2',
      getLang: () => document.documentElement.getAttribute('data-ui-lang') || document.documentElement.getAttribute('lang') || 'both',
      getTheme: () => document.documentElement.getAttribute('data-theme') || 'default',
      isDark: () => {
        const h = document.documentElement;
        const m = h.getAttribute('data-theme-mode') || h.getAttribute('data-scheme');
        if (m === 'dark') return true;
        if (m === 'light') return false;
        return !h.classList.contains('theme-jamia-royal') && !h.classList.contains('theme-classic-light') && !h.classList.contains('theme-golden-glint');
      },
      getContext: () => ({ locationLabel: document.title || 'Screen' }),
      getCaptureTarget: null,
      getScrollContainer: null,
      getHideDuringCapture: null,
      onToast: null,
      androidCapture: () => {
        if (global.AndroidBridge && typeof global.AndroidBridge.captureScreenPng === 'function') {
          try { return global.AndroidBridge.captureScreenPng() || ''; } catch (e) { return ''; }
        }
        return '';
      },
      androidShare: (b64, subj, body, email) => {
        if (global.AndroidBridge && typeof global.AndroidBridge.shareReportByEmail === 'function') {
          try { return !!global.AndroidBridge.shareReportByEmail(b64, subj, body, email); } catch (e) { return false; }
        }
        return false;
      }
    }, rawCfg || {});

    const st = {
      open: false,
      opening: false,
      capturing: false,
      expanded: false,
      openToken: 0,
      captureToken: 0,
      imgToken: 0,
      sending: false,
      captureMode: 'view', // 'view' | 'full'
      shotSource: 'dom',   // 'dom' | 'native' | 'snapshot' | 'upload'
      ctx: null,
      selectedCat: 'word',
      notes: '',
      tool: 'arrow',       // 'arrow' | 'pen' | 'box' | 'hl' | 'pan'
      zoom: 1,
      pointers: new Map(),
      pinching: false,
      pinchStartDist: 0,
      pinchStartZoom: 1,
      pinchMidX: 0,
      pinchMidY: 0,
      panOriginX: 0,
      panOriginY: 0,
      panScrollLeft: 0,
      panScrollTop: 0,
      strokeStartTime: 0,
      strokes: [],
      curStroke: null,
      activePointerId: null,
      baseImg: null,
      readyToSend: false,
      openerEl: null,
      prevBodyOverflow: '',
      trapHandler: null
    };

    function isUr() {
      const l = String(cfg.getLang() || '').toLowerCase();
      return l === 'ur';
    }

    function showToast(msg) {
      if (typeof cfg.onToast === 'function') {
        try { cfg.onToast(msg); return; } catch (e) { /* ignore */ }
      }
      const tEl = document.getElementById('ae-toast') || document.getElementById('ats-toast') || document.getElementById('ti-toast') || document.getElementById('nq-toast') || document.getElementById('toast');
      if (tEl) {
        tEl.textContent = msg;
        tEl.hidden = false;
        tEl.classList.add('show');
        clearTimeout(tEl._defTimer);
        tEl._defTimer = setTimeout(() => {
          tEl.classList.remove('show');
          tEl.hidden = true;
        }, 2600);
      }
    }

    function makeRefId() {
      const d = new Date();
      const ymd = String(d.getFullYear()).slice(2) +
        String(d.getMonth() + 1).padStart(2, '0') +
        String(d.getDate()).padStart(2, '0');
      const rnd = Math.floor(1000 + Math.random() * 9000);
      const pfx = String(cfg.refPrefix || cfg.appId || 'APP').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'APP';
      return `${pfx}-${ymd}-${rnd}`;
    }

    function collectContext() {
      let appCtx = {};
      try { appCtx = (typeof cfg.getContext === 'function' ? cfg.getContext() : {}) || {}; } catch (e) { appCtx = {}; }
      const ver = appCtx.version || (typeof cfg.appVersion === 'function' ? cfg.appVersion() : cfg.appVersion) || '1.0.0';
      const isApk = !!(global.AndroidBridge && typeof global.AndroidBridge.captureScreenPng === 'function');
      const visBlocks = extractVisibleBlocks(8);
      return {
        refId: makeRefId(),
        timestamp: new Date().toISOString(),
        appName: cfg.appName,
        version: ver,
        platform: isApk ? 'Android APK' : 'Web / PWA',
        locationLabel: String(appCtx.locationLabel || 'Home').trim(),
        tab: appCtx.tab || '',
        uiLang: String(cfg.getLang() || 'both'),
        theme: String(cfg.getTheme() || 'default'),
        isDark: !!cfg.isDark(),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
        extraLines: Array.isArray(appCtx.extraLines) ? appCtx.extraLines : [],
        visBlocks
      };
    }

    async function captureDomScreenshot(mode, ctx) {
      const vw = Math.max(320, Math.min(window.innerWidth || 390, 1440));
      const vh = Math.max(320, window.innerHeight || 780);
      const scrollEl = (typeof cfg.getScrollContainer === 'function' ? cfg.getScrollContainer() : null) || detectScrollContainer(document.body);
      const liveTarget = (typeof cfg.getCaptureTarget === 'function' ? cfg.getCaptureTarget() : null) || document.body;

      // Mark live elements with index markers before cloning so we can copy exact live values/canvases/images
      const liveImgs = Array.from(liveTarget.querySelectorAll('img'));
      const liveCanvases = Array.from(liveTarget.querySelectorAll('canvas'));
      const liveInputs = Array.from(liveTarget.querySelectorAll('input, textarea, select'));

      // Pre-inline visible images in parallel (capped to 40 for speed)
      const imgUrls = new Array(liveImgs.length).fill('');
      const imgJobs = [];
      for (let i = 0; i < liveImgs.length && imgJobs.length < 40; i++) {
        const im = liveImgs[i];
        if (im.offsetParent === null && !im.closest('[data-def-keep]')) continue;
        imgJobs.push(inlineImageElement(im).then((du) => { imgUrls[i] = du; }));
      }
      const [cssInfo] = await Promise.all([
        getInlinedStylesheetText(),
        Promise.all(imgJobs)
      ]);
      const cssText = (cssInfo && cssInfo.css) || '';
      const hadBlockedSheets = !!(cssInfo && cssInfo.hadBlockedSheets);
      const hadBlockedFonts = !!(cssInfo && (cssInfo.hadBlockedFonts || window.location.protocol === 'file:'));

      // Determine capture height (anchored around scroll offset on ultra-tall pages so current section is always captured!)
      const isFull = mode === 'full';
      const winScrollY = window.scrollY || window.pageYOffset || 0;
      const winScrollX = window.scrollX || window.pageXOffset || 0;
      const origScrollTop = (scrollEl && scrollEl !== document.body && scrollEl !== document.documentElement && scrollEl.scrollTop > 0)
        ? scrollEl.scrollTop
        : winScrollY;
      const origScrollLeft = (scrollEl && scrollEl !== document.body && scrollEl !== document.documentElement && scrollEl.scrollLeft > 0)
        ? scrollEl.scrollLeft
        : winScrollX;
      let capH = vh;
      let fullOffsetY = 0;
      if (isFull && scrollEl) {
        const fullScrollH = Math.max(scrollEl.scrollHeight || vh, document.documentElement.scrollHeight || vh);
        const headerEl = document.querySelector('header');
        const extraChrome = (headerEl ? headerEl.offsetHeight : 0) + 24;
        if (fullScrollH <= MAX_FULL_CAPTURE_H) {
          capH = Math.max(vh, Math.min(MAX_FULL_CAPTURE_H, fullScrollH + (scrollEl === document.body || scrollEl === document.documentElement ? 0 : extraChrome)));
          fullOffsetY = 0;
        } else {
          capH = MAX_FULL_CAPTURE_H;
          fullOffsetY = Math.max(0, Math.min(fullScrollH - capH, origScrollTop - 160));
        }
      }

      // Compute safe DPR keeping every canvas dimension <= MAX_CANVAS_SIDE (avoids 4096px GPU texture limit!)
      let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      while ((vw * capH * dpr * dpr > MAX_CANVAS_PIXELS || vw * dpr > MAX_CANVAS_SIDE || capH * dpr > MAX_CANVAS_SIDE) && dpr > 0.75) {
        dpr = Math.max(0.75, dpr - 0.15);
      }

      // Clone target cleanly
      const clone = liveTarget.cloneNode(true);

      // Sync images BEFORE rasterizing live-font glyphs or pruning, so liveImgs[i] maps 1:1 to cloneImgs[i]!
      const cloneImgs = clone.querySelectorAll('img');
      for (let i = 0; i < cloneImgs.length && i < imgUrls.length; i++) {
        if (imgUrls[i]) {
          cloneImgs[i].setAttribute('src', imgUrls[i]);
          cloneImgs[i].removeAttribute('srcset');
          cloneImgs[i].removeAttribute('loading');
        } else {
          cloneImgs[i].removeAttribute('src');
          cloneImgs[i].removeAttribute('srcset');
        }
      }

      // Sync canvases -> img
      const cloneCanvases = clone.querySelectorAll('canvas');
      for (let i = 0; i < cloneCanvases.length && i < liveCanvases.length; i++) {
        try {
          const du = liveCanvases[i].toDataURL('image/png');
          const img = document.createElement('img');
          img.setAttribute('src', du);
          img.setAttribute('style', cloneCanvases[i].getAttribute('style') || '');
          img.className = cloneCanvases[i].className || '';
          img.width = liveCanvases[i].clientWidth || liveCanvases[i].width;
          img.height = liveCanvases[i].clientHeight || liveCanvases[i].height;
          cloneCanvases[i].replaceWith(img);
        } catch (e) {
          cloneCanvases[i].remove();
        }
      }

      // Sync form inputs
      const cloneInputs = clone.querySelectorAll('input, textarea, select');
      for (let i = 0; i < cloneInputs.length && i < liveInputs.length; i++) {
        const srcEl = liveInputs[i];
        const dstEl = cloneInputs[i];
        if (srcEl.tagName === 'TEXTAREA') {
          dstEl.textContent = srcEl.value || '';
        } else if (srcEl.tagName === 'SELECT') {
          Array.from(dstEl.options || []).forEach((opt, oi) => {
            if (oi === srcEl.selectedIndex) opt.setAttribute('selected', 'selected');
            else opt.removeAttribute('selected');
          });
        } else if (srcEl.type === 'checkbox' || srcEl.type === 'radio') {
          if (srcEl.checked) dstEl.setAttribute('checked', 'checked');
          else dstEl.removeAttribute('checked');
        } else {
          dstEl.setAttribute('value', srcEl.value || '');
        }
      }

      // Lockstep prune all display:none / hidden elements & inline computed styles + live-font glyphs whenever external CSS/fonts are blocked (e.g. file://)
      syncVisibleTreeAndStyles(liveTarget, clone, hadBlockedSheets, hadBlockedSheets || hadBlockedFonts);
      // Remove reporter modal, scripts, toasts, media tags (and fixed bottom nav in Full Page mode so it never floats over content!)
      clone.querySelectorAll('#def-backdrop, .def-backdrop, script, noscript, iframe, video, audio, #ae-toast, #ats-toast, #ti-toast, #nq-toast, .ats-toast, .ti-toast').forEach((n) => n.remove());
      if (isFull) {
        clone.querySelectorAll('#ae-bottom-nav, .ae-bottom-nav, #ds-hub-bottom-nav, #ds-reading-footer, #mq-global-mini-player, #mq-tilawat-resume-dock, nav.ats-bottom-nav, nav.ti-bottom-nav, nav#nq-nav, .bottom-nav').forEach((n) => n.remove());
      }

      // Strip external inline url(...) that could taint canvas
      clone.querySelectorAll('[style*="url("]').forEach((el) => {
        const s = el.getAttribute('style') || '';
        const cleaned = s.replace(/url\((?!['"]?data:)[^)]+\)/gi, 'none');
        el.setAttribute('style', cleaned);
      });

      // Handle scroll expansion (Full Page) vs exact viewport offset (Current View)
      const bg = resolveEffectiveBg(ctx.isDark);
      const scopedCss = cssText
        .replace(/url\((?!['"]?data:)[^)]+\)/gi, 'none')
        .replace(/\bhtml(?=[.\[:\s{,>~+])/g, '.def-cap-root')
        .replace(/:root\b/g, '.def-cap-root')
        .replace(/\bbody(?=[.\[:\s{,>~+])/g, '.def-cap-body');

      let extraRules = `
        * { animation: none !important; transition: none !important; }
        #def-backdrop, .def-backdrop { display: none !important; }
      `;
      let bodyScrollTransform = '';
      if (isFull) {
        extraRules += `
          .def-cap-root, .def-cap-body { width: ${vw}px !important; height: ${capH}px !important; max-height: ${capH}px !important; overflow: hidden !important; margin: 0 !important; background: ${bg} !important; }
          #ae-shell, #ats-shell, #ti-shell, #nq-shell, .ats-shell, .ti-shell, .app-shell { height: auto !important; min-height: ${capH}px !important; max-height: none !important; overflow: visible !important; }
          #ae-main, #ats-main, #ti-main, #nq-main, main { height: auto !important; max-height: none !important; overflow: visible !important; }
          header, .ae-header, .ats-header, .ti-header, .nq-header, .app-header { position: relative !important; top: auto !important; }
          #ae-bottom-nav, .ae-bottom-nav, nav.ats-bottom-nav, nav.ti-bottom-nav, nav#nq-nav, .bottom-nav { display: none !important; }
        `;
        if (fullOffsetY > 0) {
          bodyScrollTransform = `translate(0px, ${-fullOffsetY}px)`;
        }
      } else {
        extraRules += `
          .def-cap-root, .def-cap-body { width: ${vw}px !important; height: ${vh}px !important; overflow: hidden !important; margin: 0 !important; background: ${bg} !important; }
        `;
        if (origScrollTop > 0 || origScrollLeft > 0) {
          let cloneScrollEl = null;
          if (scrollEl && scrollEl.id) cloneScrollEl = clone.querySelector('#' + CSS.escape(scrollEl.id));
          if (!cloneScrollEl && scrollEl === document.body) cloneScrollEl = clone;
          if (cloneScrollEl && cloneScrollEl !== clone) {
            const innerWrap = document.createElement('div');
            innerWrap.style.transform = `translate(${-origScrollLeft}px, ${-origScrollTop}px)`;
            innerWrap.style.width = '100%';
            while (cloneScrollEl.firstChild) innerWrap.appendChild(cloneScrollEl.firstChild);
            cloneScrollEl.appendChild(innerWrap);
            cloneScrollEl.style.overflow = 'hidden';
          } else {
            bodyScrollTransform = `translate(${-origScrollLeft}px, ${-origScrollTop}px)`;
          }
        }
      }

      // Build valid XHTML subtree inside <foreignObject> using <div> (Blink skips painting <html>/<body> inside foreignObject!)
      const xhtmlNs = 'http://www.w3.org/1999/xhtml';
      const docEl = document.documentElement;
      const rootDiv = document.createElementNS(xhtmlNs, 'div');
      Array.from(docEl.attributes).forEach((attr) => {
        try { rootDiv.setAttribute(attr.name, attr.value); } catch (e) { /* ignore */ }
      });
      rootDiv.classList.add('def-cap-root');

      const styleNode = document.createElementNS(xhtmlNs, 'style');
      styleNode.textContent = scopedCss + '\n' + extraRules;
      rootDiv.appendChild(styleNode);

      const bodyDiv = document.createElementNS(xhtmlNs, 'div');
      Array.from(document.body.attributes).forEach((attr) => {
        try { bodyDiv.setAttribute(attr.name, attr.value); } catch (e) { /* ignore */ }
      });
      bodyDiv.classList.add('def-cap-body');
      if (clone.tagName && clone.tagName.toLowerCase() === 'body') {
        if (bodyScrollTransform) {
          const shiftWrap = document.createElementNS(xhtmlNs, 'div');
          shiftWrap.setAttribute('style', `transform:${bodyScrollTransform};width:100%;`);
          while (clone.firstChild) shiftWrap.appendChild(clone.firstChild);
          bodyDiv.appendChild(shiftWrap);
        } else {
          while (clone.firstChild) bodyDiv.appendChild(clone.firstChild);
        }
      } else {
        if (bodyScrollTransform) clone.style.transform = bodyScrollTransform;
        bodyDiv.appendChild(clone);
      }
      rootDiv.appendChild(bodyDiv);

      const serializedHtml = new XMLSerializer().serializeToString(rootDiv);
      const svgXml =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${capH}" viewBox="0 0 ${vw} ${capH}">` +
        `<foreignObject x="0" y="0" width="${vw}" height="${capH}">${serializedHtml}</foreignObject>` +
        `</svg>`;

      // Single-encoded UTF-8 SVG data URI (avoids double-base64 bloat on embedded WOFF2 fonts)
      const dataUri = 'data:image/svg+xml;charset=utf-8,' +
        svgXml
          .replace(/%/g, '%25')
          .replace(/#/g, '%23')
          .replace(/\r|\n/g, ' ');
      const svgImg = await new Promise((resolve) => {
        let done = false;
        const finish = (val) => { if (!done) { done = true; resolve(val); } };
        const timer = setTimeout(() => finish(null), 6000);
        const im = new Image();
        im.onload = () => { clearTimeout(timer); finish(im); };
        im.onerror = () => { clearTimeout(timer); finish(null); };
        im.src = dataUri;
      });
      if (!svgImg) return '';

      const cw = Math.max(1, Math.round(vw * dpr));
      const ch = Math.max(1, Math.round(capH * dpr));
      const out = document.createElement('canvas');
      out.width = cw;
      out.height = ch;
      const g = out.getContext('2d');
      g.fillStyle = bg;
      g.fillRect(0, 0, cw, ch);
      g.scale(dpr, dpr);
      try {
        g.drawImage(svgImg, 0, 0, vw, capH);
      } catch (e) {
        return '';
      }

      if (!isCanvasNonBlank(out)) return '';
      try {
        return out.toDataURL('image/png');
      } catch (e) {
        return '';
      }
    }

    function drawFallbackSnapshot(ctx) {
      const dark = !!ctx.isDark;
      const w = 780;
      const blocks = ctx.visBlocks || [];
      const h = Math.max(460, Math.min(1100, 170 + blocks.length * 64));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');

      g.fillStyle = dark ? '#0b1120' : '#f8fafc';
      g.fillRect(0, 0, w, h);

      // Header band
      const grad = g.createLinearGradient(0, 0, w, 86);
      grad.addColorStop(0, dark ? '#102247' : '#0044cb');
      grad.addColorStop(1, '#0f5c47');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, 86);

      g.fillStyle = '#ffffff';
      g.font = '700 20px system-ui, -apple-system, sans-serif';
      g.fillText(`${ctx.appName} v${ctx.version}`, 22, 36);
      g.fillStyle = '#dbeafe';
      g.font = '600 13px system-ui, -apple-system, sans-serif';
      g.fillText(`${ctx.locationLabel}  •  ${ctx.refId}`, 22, 62);

      // Content card
      g.fillStyle = dark ? '#111827' : '#ffffff';
      g.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : '#cbd5e1';
      g.lineWidth = 1.5;
      g.fillRect(18, 102, w - 36, h - 144);
      g.strokeRect(18, 102, w - 36, h - 144);

      let y = 140;
      for (let i = 0; i < blocks.length && y < h - 56; i++) {
        const b = blocks[i];
        if (b.kind === 'ar') {
          g.fillStyle = dark ? '#fef3c7' : '#0f172a';
          g.font = '24px "AlQuran Neo v5x1", serif';
          try { g.direction = 'rtl'; } catch (_) {}
          g.textAlign = 'right';
          g.fillText(safeSlice(b.text, 64), w - 36, y);
          y += 50;
        } else if (b.kind === 'ur') {
          g.fillStyle = dark ? '#e2e8f0' : '#1e293b';
          g.font = '20px "Jameel Noori Nastaleeq", "Noto Nastaliq Urdu", serif';
          try { g.direction = 'rtl'; } catch (_) {}
          g.textAlign = 'right';
          g.fillText(safeSlice(b.text, 68), w - 36, y);
          y += 52;
        } else {
          g.fillStyle = dark ? '#cbd5e1' : '#334155';
          g.font = '600 15px system-ui, -apple-system, sans-serif';
          try { g.direction = 'ltr'; } catch (_) {}
          g.textAlign = 'left';
          g.fillText(safeSlice(b.text, 82), 36, y);
          y += 34;
        }
      }
      try { g.direction = 'ltr'; } catch (_) {}
      g.textAlign = 'left';
      g.fillStyle = dark ? '#94a3b8' : '#64748b';
      g.font = '600 12px system-ui, -apple-system, sans-serif';
      g.fillText(`${cfg.orgName}  •  ${ctx.viewport}  •  ${ctx.theme}  •  ${ctx.uiLang}`, 22, h - 16);
      return c.toDataURL('image/png');
    }

    async function captureScreenshot(mode, ctx) {
      const hiddenRestore = [];
      const hideEl = (item) => {
        if (!item) return;
        const nodes = typeof item === 'string'
          ? Array.from(document.querySelectorAll(item))
          : [item];
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          if (!el || !el.style || el.style.visibility === 'hidden') continue;
          hiddenRestore.push([el, el.style.visibility]);
          el.style.visibility = 'hidden';
        }
      };
      const bd = document.getElementById('def-backdrop');
      if (bd && !bd.hidden) hideEl(bd);
      if (typeof cfg.getHideDuringCapture === 'function') {
        try {
          Array.from(cfg.getHideDuringCapture() || []).forEach(hideEl);
        } catch (e) { /* ignore */ }
      }

      try {
        await nextFrames(2);
        if (document.fonts && document.fonts.ready) {
          await raceTimeout(document.fonts.ready, 1200);
        }

        let dataUrl = '';
        let source = 'dom';
        // Tier 1 (Android APK This View): instant literal native WebView bitmap capture (100% pixel-exact!)
        if (mode === 'view' && typeof cfg.androidCapture === 'function') {
          const nativeData = cfg.androidCapture();
          if (nativeData && nativeData.startsWith('data:image/')) {
            dataUrl = nativeData;
            source = 'native';
          }
        }

        // Tier 2: Upgraded DOM-to-Canvas (Full Page on APK + This View & Full Page on Web/PWA/file:// with hidden-node pruning & computed-style/glyph fallback!)
        if (!dataUrl) {
          dataUrl = await captureDomScreenshot(mode, ctx);
          source = 'dom';
        }

        // Tier 3: Android Native fallback if Full Page DOM capture failed on APK
        if (!dataUrl && typeof cfg.androidCapture === 'function') {
          const nativeData = cfg.androidCapture();
          if (nativeData && nativeData.startsWith('data:image/')) {
            dataUrl = nativeData;
            source = 'native';
          }
        }

        // Tier 4: Rich theme-aware snapshot fallback
        if (!dataUrl) {
          dataUrl = drawFallbackSnapshot(ctx);
          source = 'snapshot';
        }
        return { dataUrl, source };
      } finally {
        for (let i = 0; i < hiddenRestore.length; i++) {
          hiddenRestore[i][0].style.visibility = hiddenRestore[i][1];
        }
      }
    }

    function loadImage(dataUrl) {
      return new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = dataUrl;
      });
    }

    function getCanvasEl() {
      return document.getElementById('def-canvas');
    }

    function drawArrow(g, x1, y1, x2, y2, strokeW) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      g.strokeStyle = '#ef4444';
      g.fillStyle = '#ef4444';
      g.lineWidth = strokeW;
      g.lineCap = 'round';
      g.lineJoin = 'round';

      if (dist < strokeW * 2.2) {
        // Short tap -> crisp target circle pin
        g.beginPath();
        g.arc(x1, y1, strokeW * 2.8, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.arc(x1, y1, strokeW * 0.9, 0, Math.PI * 2);
        g.fill();
        return;
      }

      const headLen = Math.max(strokeW * 3.8, Math.min(34, dist * 0.34));
      const angle = Math.atan2(dy, dx);
      // White halo under arrow for visibility on dark & red backgrounds
      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = strokeW + 3;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2 - Math.cos(angle) * (headLen * 0.6), y2 - Math.sin(angle) * (headLen * 0.6));
      g.stroke();
      g.restore();

      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2 - Math.cos(angle) * (headLen * 0.6), y2 - Math.sin(angle) * (headLen * 0.6));
      g.stroke();

      g.beginPath();
      g.moveTo(x2, y2);
      g.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      g.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      g.closePath();
      g.fill();
    }

    function renderStroke(g, s, w, h) {
      if (!s || !s.pts || !s.pts.length) return;
      const baseW = Math.max(3, Math.round(w * 0.0085));
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      if (s.tool === 'arrow') {
        const p0 = s.pts[0];
        const p1 = s.pts[s.pts.length - 1];
        drawArrow(g, p0.x * w, p0.y * h, p1.x * w, p1.y * h, baseW);
      } else if (s.tool === 'box') {
        const p0 = s.pts[0];
        const p1 = s.pts[s.pts.length - 1];
        const x = Math.min(p0.x, p1.x) * w;
        const y = Math.min(p0.y, p1.y) * h;
        const rw = Math.abs(p1.x - p0.x) * w;
        const rh = Math.abs(p1.y - p0.y) * h;
        if (rw < 8 && rh < 8) {
          drawArrow(g, p0.x * w, p0.y * h, p0.x * w, p0.y * h, baseW);
        } else {
          g.fillStyle = 'rgba(239, 68, 68, 0.10)';
          g.strokeStyle = '#ef4444';
          g.lineWidth = baseW;
          g.fillRect(x, y, rw, rh);
          g.strokeRect(x, y, rw, rh);
        }
      } else if (s.tool === 'hl') {
        g.strokeStyle = 'rgba(250, 204, 21, 0.44)';
        g.lineWidth = Math.max(16, Math.round(w * 0.036));
        g.beginPath();
        g.moveTo(s.pts[0].x * w, s.pts[0].y * h);
        for (let i = 1; i < s.pts.length; i++) g.lineTo(s.pts[i].x * w, s.pts[i].y * h);
        if (s.pts.length === 1) g.lineTo(s.pts[0].x * w + 1, s.pts[0].y * h);
        g.stroke();
      } else {
        g.strokeStyle = '#ef4444';
        g.lineWidth = baseW;
        g.beginPath();
        g.moveTo(s.pts[0].x * w, s.pts[0].y * h);
        for (let i = 1; i < s.pts.length; i++) g.lineTo(s.pts[i].x * w, s.pts[i].y * h);
        if (s.pts.length === 1) {
          g.fillStyle = '#ef4444';
          g.arc(s.pts[0].x * w, s.pts[0].y * h, baseW * 1.1, 0, Math.PI * 2);
          g.fill();
        } else {
          g.stroke();
        }
      }
      g.restore();
    }

    function redrawCanvas() {
      const c = getCanvasEl();
      if (!c || !st.baseImg) return;
      const g = c.getContext('2d');
      const w = c.width;
      const h = c.height;
      g.clearRect(0, 0, w, h);
      g.drawImage(st.baseImg, 0, 0, w, h);
      for (let i = 0; i < st.strokes.length; i++) renderStroke(g, st.strokes[i], w, h);
      if (st.curStroke) renderStroke(g, st.curStroke, w, h);
    }

    function mountImageToCanvas(im) {
      const c = getCanvasEl();
      if (!c || !im) return;
      const maxW = 1080;
      const maxH = 4200;
      let w = im.naturalWidth || im.width || 780;
      let h = im.naturalHeight || im.height || 520;
      const scale = Math.min(1, maxW / w, maxH / h);
      w = Math.max(100, Math.round(w * scale));
      h = Math.max(100, Math.round(h * scale));
      c.width = w;
      c.height = h;
      c.style.aspectRatio = `${w} / ${h}`;
      st.baseImg = im;
      redrawCanvas();
      syncToolbarState();
    }

    function getExportPngDataUrl() {
      const c = getCanvasEl();
      if (!c || !st.baseImg) return '';
      redrawCanvas();
      try { return c.toDataURL('image/png'); } catch (e) { return ''; }
    }

    function dataUrlToBlob(dataUrl) {
      try {
        const parts = dataUrl.split(',');
        const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
        const bin = atob(parts[1]);
        const len = bin.length;
        const arr = new Uint8Array(len);
        for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
        return new Blob([arr], { type: mime });
      } catch (e) {
        return null;
      }
    }

    function buildReportText() {
      const c = st.ctx || collectContext();
      const cat = QUICK_CATS.find((x) => x.id === st.selectedCat) || QUICK_CATS[0];
      const lines = [
        `App: ${c.appName} v${c.version} (${c.platform})`,
        `Ref ID: ${c.refId}`,
        `Screen: ${c.locationLabel}`,
        `Issue Type: ${cat.en}`,
        `Capture Mode: ${st.captureMode === 'full' ? 'Full Page' : 'Current View'} (${st.shotSource})`
      ];
      if (st.notes.trim()) lines.push(`Notes: ${st.notes.trim()}`);
      if (c.extraLines && c.extraLines.length) {
        c.extraLines.forEach((l) => { if (l) lines.push(String(l)); });
      }
      lines.push(`Settings: lang=${c.uiLang}, theme=${c.theme}, viewport=${c.viewport}@${c.dpr}x`);
      lines.push(`Time: ${c.timestamp}`);
      return lines.join('\n');
    }

    function buildSubject() {
      const c = st.ctx || collectContext();
      const cat = QUICK_CATS.find((x) => x.id === st.selectedCat) || QUICK_CATS[0];
      return `[${c.appName} v${c.version}] ${cat.en} - ${c.locationLabel} (${c.refId})`;
    }

    function buildMailtoHref() {
      const subj = encodeURIComponent(buildSubject());
      let body = buildReportText();
      let enc = encodeURIComponent(body);
      if (enc.length > MAX_MAILTO_ENCODED) {
        body = safeSlice(body, 600) + '\n[Full details copied to clipboard]';
        enc = encodeURIComponent(body);
      }
      return `mailto:${cfg.supportEmail}?subject=${subj}&body=${enc}`;
    }

    function buildGmailHref() {
      const subj = encodeURIComponent(buildSubject());
      const body = encodeURIComponent(safeSlice(buildReportText(), 1400));
      return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cfg.supportEmail)}&su=${subj}&body=${body}`;
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (e) { /* fallback */ }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return !!ok;
      } catch (e) {
        return false;
      }
    }

    async function copyImageToClipboard(dataUrl) {
      try {
        if (!navigator.clipboard || !navigator.clipboard.write || typeof ClipboardItem === 'undefined') return false;
        const blob = dataUrlToBlob(dataUrl);
        if (!blob) return false;
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        return true;
      } catch (e) {
        return false;
      }
    }

    function downloadPng(dataUrl, refId) {
      if (!dataUrl) return false;
      const filename = `${refId || 'issue-report'}.png`;
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.saveImageBase64 === 'function') {
          window.AndroidBridge.saveImageBase64(dataUrl, filename);
          return true;
        }
      } catch (e) { /* fall through to anchor download */ }
      try {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => a.remove(), 300);
        return true;
      } catch (e) {
        return false;
      }
    }

    function saveHistory(entry) {
      try {
        const raw = localStorage.getItem(cfg.historyKey);
        const list = raw ? JSON.parse(raw) : [];
        const safe = Array.isArray(list) ? list : [];
        safe.unshift(entry);
        localStorage.setItem(cfg.historyKey, JSON.stringify(safe.slice(0, 12)));
      } catch (e) { /* ignore corrupt or quota-full storage */ }
    }

    async function sendOrShare() {
      if (st.sending) return;
      st.sending = true;
      syncToolbarState();
      try {
        const c = st.ctx || collectContext();
        const png = getExportPngDataUrl();
        const subj = buildSubject();
        const body = buildReportText();

        saveHistory({
          refId: c.refId,
          time: c.timestamp,
          location: c.locationLabel,
          cat: st.selectedCat,
          notes: safeSlice(st.notes.trim(), 140)
        });

        // 1. Android APK Native Bridge
        if (png && typeof cfg.androidShare === 'function') {
          const b64 = png.replace(/^data:image\/\w+;base64,/, '');
          const shared = cfg.androidShare(b64, subj, body, cfg.supportEmail);
          if (shared) {
            showToast(isUr() ? 'رپورٹ اور اسکرین شاٹ شیئر کے لیے تیار!' : 'Report & screenshot ready to send!');
            return;
          }
        }

        // 2. Native Web Share API with PNG File (Mobile Chrome/Safari/Edge)
        if (png && navigator.share && typeof File === 'function') {
          const blob = dataUrlToBlob(png);
          if (blob) {
            const file = new File([blob], `${c.refId}.png`, { type: 'image/png' });
            const shareData = { title: subj, text: body, files: [file] };
            let canShareFiles = false;
            try { canShareFiles = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { canShareFiles = false; }
            if (canShareFiles) {
              try {
                await navigator.share(shareData);
                showToast(isUr() ? 'رپورٹ شیئر ہو گئی!' : 'Report shared!');
                return;
              } catch (err) {
                if (err && err.name === 'AbortError') {
                  showToast(isUr() ? 'شیئر منسوخ کر دیا گیا' : 'Share cancelled');
                  return;
                }
              }
            }
          }
        }

        // 3. Desktop / Universal Fallback: Download PNG + Copy Text + Show 1-Tap Gmail / Mailto Ready Bar
        if (png) downloadPng(png, c.refId);
        await copyText(body);
        st.readyToSend = true;
        renderReadyBanner();
        showToast(isUr() ? 'اسکرین شاٹ محفوظ اور تفصیل کاپی ہو گئی! اب ای میل کھولیں۔' : 'Screenshot saved & report copied! Choose Gmail or Email below.');
      } finally {
        st.sending = false;
        syncToolbarState();
      }
    }

    function applyZoom(nextZoom, anchorClientX, anchorClientY) {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
      const scroller = document.getElementById('def-canvas-scroll');
      const stage = document.getElementById('def-canvas-stage');
      if (!scroller || !stage) { st.zoom = clamped; syncToolbarState(); return; }

      const sr = scroller.getBoundingClientRect();
      const ax = typeof anchorClientX === 'number' ? (anchorClientX - sr.left) : (sr.width / 2);
      const ay = typeof anchorClientY === 'number' ? (anchorClientY - sr.top) : (sr.height / 2);
      const oldW = stage.offsetWidth || sr.width || 1;
      const oldH = stage.offsetHeight || sr.height || 1;
      const relX = (scroller.scrollLeft + ax) / oldW;
      const relY = (scroller.scrollTop + ay) / oldH;

      st.zoom = clamped;
      stage.style.width = `${(clamped * 100).toFixed(2)}%`;

      const newW = stage.offsetWidth || (sr.width * clamped);
      const newH = stage.offsetHeight || (oldH * (newW / oldW));
      scroller.scrollLeft = Math.max(0, relX * newW - ax);
      scroller.scrollTop = Math.max(0, relY * newH - ay);
      syncToolbarState();
    }

    function isTouchPreferred() {
      try {
        return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
          (navigator && navigator.maxTouchPoints > 0 && (window.innerWidth || 999) <= 1024) ||
          ('ontouchstart' in window && (window.innerWidth || 999) <= 1024);
      } catch (e) {
        return false;
      }
    }

    function getHintText() {
      const ur = isUr();
      if (st.tool === 'pan') {
        return ur
          ? 'اسکرول کے لیے سوائپ کریں · زوم کے لیے دو انگلیاں · نشان لگانے کے لیے تیر یا قلم چنیں'
          : 'Swipe to scroll · Pinch to zoom · Tap Arrow/Pen to mark';
      }
      return ur
        ? 'نشان لگانے کے لیے کھینچیں · حرکت کے لیے دو انگلیاں یا اسکرول چنیں'
        : 'Drag to mark · Use 2 fingers or tap Scroll to move';
    }

    function syncToolbarState() {
      const undoBtn = document.getElementById('def-btn-undo');
      const clrBtn = document.getElementById('def-btn-clear');
      const sendBtn = document.getElementById('def-btn-send');
      const zOut = document.getElementById('def-zoom-out');
      const zIn = document.getElementById('def-zoom-in');
      const zPct = document.getElementById('def-zoom-reset');
      const hintEl = document.getElementById('def-hint-txt');
      const c = getCanvasEl();
      if (undoBtn) undoBtn.disabled = st.strokes.length === 0;
      if (clrBtn) clrBtn.disabled = st.strokes.length === 0;
      if (sendBtn) sendBtn.disabled = st.sending || st.capturing;
      if (zOut) zOut.disabled = st.zoom <= MIN_ZOOM + 0.01;
      if (zIn) zIn.disabled = st.zoom >= MAX_ZOOM - 0.01;
      if (zPct) zPct.textContent = `${Math.round(st.zoom * 100)}%`;
      if (hintEl) hintEl.textContent = getHintText();
      if (c) c.classList.toggle('is-pan', st.tool === 'pan');
      document.querySelectorAll('#def-backdrop [data-def-tool]').forEach((b) => {
        const on = b.getAttribute('data-def-tool') === st.tool;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      document.querySelectorAll('#def-backdrop [data-def-mode]').forEach((b) => {
        const on = b.getAttribute('data-def-mode') === st.captureMode;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.disabled = st.capturing;
      });
      document.querySelectorAll('#def-backdrop [data-def-cat]').forEach((b) => {
        const on = b.getAttribute('data-def-cat') === st.selectedCat;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function renderReadyBanner() {
      const slot = document.getElementById('def-ready-slot');
      if (!slot) return;
      if (!st.readyToSend) { slot.innerHTML = ''; return; }
      const ur = isUr();
      slot.innerHTML = `
        <div class="def-ready-banner" role="status">
          <div>${esc(ur ? 'اسکرین شاٹ ڈاؤن لوڈ اور رپورٹ کاپی ہو گئی ہے۔ اسے ای میل کے ساتھ منسلک کر کے بھیجیں:' : 'Screenshot downloaded & report copied. Attach the PNG and send via:')}</div>
          <div class="def-ready-acts">
            <a class="def-ready-link primary" href="${esc(buildGmailHref())}" target="_blank" rel="noopener">${ICONS.mail}<span>${esc(ur ? 'Gmail میں کھولیں' : 'Open in Gmail')}</span></a>
            <a class="def-ready-link" href="${esc(buildMailtoHref())}">${ICONS.mail}<span>${esc(ur ? 'ای میل ایپ' : 'Email App')}</span></a>
            <button type="button" class="def-ready-link" data-def-act="copy-img">${ICONS.copy}<span>${esc(ur ? 'تصویر کاپی کریں' : 'Copy Image')}</span></button>
          </div>
        </div>`;
    }

    function bindCanvasEvents() {
      const c = getCanvasEl();
      const scroller = document.getElementById('def-canvas-scroll');
      if (!c || c._defBound) return;
      c._defBound = true;

      const normPt = (ev) => {
        const r = c.getBoundingClientRect();
        const rw = r.width || 1;
        const rh = r.height || 1;
        return {
          x: Math.max(0, Math.min(1, (ev.clientX - r.left) / rw)),
          y: Math.max(0, Math.min(1, (ev.clientY - r.top) / rh))
        };
      };

      const startPinchIfTwo = () => {
        if (st.pointers.size !== 2) return;
        const pts = Array.from(st.pointers.values());
        if (st.curStroke) {
          st.curStroke = null;
          st.activePointerId = null;
          redrawCanvas();
        }
        st.pinching = true;
        st.pinchStartDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        st.pinchStartZoom = st.zoom;
        st.pinchMidX = (pts[0].x + pts[1].x) / 2;
        st.pinchMidY = (pts[0].y + pts[1].y) / 2;
        if (scroller) {
          st.panScrollLeft = scroller.scrollLeft;
          st.panScrollTop = scroller.scrollTop;
        }
      };

      c.addEventListener('pointerdown', (ev) => {
        if (!st.baseImg || st.capturing) return;
        if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
        st.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        try { c.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }

        if (st.pointers.size >= 2) {
          startPinchIfTwo();
          return;
        }

        if (st.tool === 'pan') {
          st.activePointerId = ev.pointerId;
          st.panOriginX = ev.clientX;
          st.panOriginY = ev.clientY;
          if (scroller) {
            st.panScrollLeft = scroller.scrollLeft;
            st.panScrollTop = scroller.scrollTop;
          }
          return;
        }

        if (st.activePointerId !== null) return;
        st.activePointerId = ev.pointerId;
        st.strokeStartTime = Date.now();
        st.curStroke = { tool: st.tool, pts: [normPt(ev)] };
        redrawCanvas();
      });

      c.addEventListener('pointermove', (ev) => {
        if (st.pointers.has(ev.pointerId)) {
          st.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }

        if (st.pinching && st.pointers.size >= 2) {
          const pts = Array.from(st.pointers.values());
          const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          const targetZoom = st.pinchStartZoom * (dist / st.pinchStartDist);
          applyZoom(targetZoom, midX, midY);
          if (scroller) {
            scroller.scrollLeft -= (midX - st.pinchMidX);
            scroller.scrollTop -= (midY - st.pinchMidY);
          }
          st.pinchMidX = midX;
          st.pinchMidY = midY;
          return;
        }

        if (st.tool === 'pan' && ev.pointerId === st.activePointerId && scroller) {
          scroller.scrollLeft = st.panScrollLeft - (ev.clientX - st.panOriginX);
          scroller.scrollTop = st.panScrollTop - (ev.clientY - st.panOriginY);
          return;
        }

        if (!st.curStroke || ev.pointerId !== st.activePointerId) return;
        const pt = normPt(ev);
        if (st.curStroke.tool === 'arrow' || st.curStroke.tool === 'box') {
          if (st.curStroke.pts.length === 1) st.curStroke.pts.push(pt);
          else st.curStroke.pts[1] = pt;
        } else {
          const last = st.curStroke.pts[st.curStroke.pts.length - 1];
          if (Math.hypot(pt.x - last.x, pt.y - last.y) > 0.0025) {
            st.curStroke.pts.push(pt);
          }
        }
        redrawCanvas();
      });

      const finishPointer = (ev) => {
        if (ev && ev.pointerId !== undefined) {
          st.pointers.delete(ev.pointerId);
          try { c.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        }
        if (st.pinching) {
          if (st.pointers.size < 2) {
            st.pinching = false;
            st.activePointerId = null;
          }
          return;
        }
        if (st.tool === 'pan') {
          if (!ev || ev.pointerId === st.activePointerId) st.activePointerId = null;
          return;
        }
        if (!st.curStroke || (ev && ev.pointerId !== undefined && ev.pointerId !== st.activePointerId)) return;
        st.strokes.push(st.curStroke);
        if (st.strokes.length > 150) st.strokes.shift();
        st.curStroke = null;
        st.activePointerId = null;
        redrawCanvas();
        syncToolbarState();
      };

      c.addEventListener('pointerup', finishPointer);
      c.addEventListener('pointercancel', finishPointer);
      c.addEventListener('lostpointercapture', finishPointer);

      if (scroller && !scroller._defWheelBound) {
        scroller._defWheelBound = true;
        scroller.addEventListener('wheel', (ev) => {
          if (!st.baseImg || st.capturing) return;
          if (!ev.ctrlKey && !ev.metaKey) return;
          ev.preventDefault();
          const factor = ev.deltaY < 0 ? 1.16 : 0.86;
          applyZoom(st.zoom * factor, ev.clientX, ev.clientY);
        }, { passive: false });
      }
    }

    function ensureRoot() {
      injectScopedStyles();
      let bd = document.getElementById('def-backdrop');
      if (bd) return bd;
      bd = document.createElement('div');
      bd.id = 'def-backdrop';
      bd.className = 'def-backdrop';
      bd.hidden = true;
      bd.innerHTML = `<div id="def-modal" class="def-modal" role="dialog" aria-modal="true" aria-labelledby="def-title"></div>`;
      document.body.appendChild(bd);

      bd.addEventListener('click', (ev) => {
        if (ev.target === bd) { close(); return; }
        const btn = ev.target.closest('button');
        if (!btn) return;
        const tool = btn.getAttribute('data-def-tool');
        if (tool) { st.tool = tool; syncToolbarState(); return; }
        const cat = btn.getAttribute('data-def-cat');
        if (cat) {
          st.selectedCat = cat;
          syncToolbarState();
          const diag = document.getElementById('def-diag-pre');
          if (diag) diag.textContent = buildReportText();
          return;
        }
        const mode = btn.getAttribute('data-def-mode');
        if (mode && mode !== st.captureMode && !st.capturing) {
          switchCaptureMode(mode);
          return;
        }
        const act = btn.getAttribute('data-def-act');
        if (act === 'close') close();
        else if (act === 'undo') { st.strokes.pop(); redrawCanvas(); syncToolbarState(); }
        else if (act === 'clear') { st.strokes = []; redrawCanvas(); syncToolbarState(); }
        else if (act === 'zoom-in') { applyZoom(st.zoom + 0.5); }
        else if (act === 'zoom-out') { applyZoom(st.zoom - 0.5); }
        else if (act === 'zoom-reset') { applyZoom(1); }
        else if (act === 'expand') {
          st.expanded = !st.expanded;
          const modal = document.getElementById('def-modal');
          if (modal) modal.classList.toggle('is-expanded', st.expanded);
          btn.innerHTML = st.expanded ? ICONS.shrink : ICONS.expand;
          btn.title = st.expanded ? (isUr() ? 'چھوٹا کریں' : 'Normal View') : (isUr() ? 'پوری اسکرین' : 'Expand');
          btn.setAttribute('aria-label', btn.title);
        } else if (act === 'upload') {
          const inp = document.getElementById('def-file-input');
          if (inp) { inp.value = ''; inp.click(); }
        } else if (act === 'send') sendOrShare();
        else if (act === 'save-png') {
          const png = getExportPngDataUrl();
          if (png && downloadPng(png, st.ctx && st.ctx.refId)) {
            showToast(isUr() ? 'اسکرین شاٹ محفوظ ہو گیا!' : 'Screenshot saved!');
          }
        } else if (act === 'copy-text') {
          copyText(buildReportText()).then((ok) => {
            showToast(ok ? (isUr() ? 'رپورٹ کاپی ہو گئی!' : 'Report copied!') : (isUr() ? 'کاپی نہیں ہو سکا' : 'Copy failed'));
          });
        } else if (act === 'copy-img') {
          const png = getExportPngDataUrl();
          copyImageToClipboard(png).then((ok) => {
            if (ok) showToast(isUr() ? 'اسکرین شاٹ کاپی ہو گیا!' : 'Screenshot image copied!');
            else {
              if (png) downloadPng(png, st.ctx && st.ctx.refId);
              showToast(isUr() ? 'تصویر ڈاؤن لوڈ ہو گئی!' : 'Image downloaded (browser blocked clipboard image)');
            }
          });
        } else if (act === 'gmail') {
          const png = getExportPngDataUrl();
          if (png) downloadPng(png, st.ctx && st.ctx.refId);
          copyText(buildReportText());
          window.open(buildGmailHref(), '_blank', 'noopener');
        }
      });

      bd.addEventListener('input', (ev) => {
        if (ev.target && ev.target.id === 'def-notes') {
          st.notes = ev.target.value || '';
          const diag = document.getElementById('def-diag-pre');
          if (diag) diag.textContent = buildReportText();
        }
      });

      bd.addEventListener('change', (ev) => {
        if (ev.target && ev.target.id === 'def-file-input') {
          const file = ev.target.files && ev.target.files[0];
          if (!file) return;
          if (!file.type || !file.type.startsWith('image/')) {
            showToast(isUr() ? 'صرف تصویر منتخب کریں' : 'Please select an image file');
            return;
          }
          if (file.size > MAX_UPLOAD_BYTES) {
            showToast(isUr() ? 'تصویر 8MB سے کم ہونی چاہیے' : 'Image must be under 8 MB');
            return;
          }
          const myTok = ++st.imgToken;
          blobToDataUrl(file).then((du) => {
            if (!du || myTok !== st.imgToken) return;
            loadImage(du).then((im) => {
              if (!im || myTok !== st.imgToken) return;
              st.shotSource = 'upload';
              st.strokes = [];
              mountImageToCanvas(im);
              const meta = document.getElementById('def-shot-meta');
              if (meta) meta.textContent = isUr() ? 'اپ لوڈ تصویر' : 'Uploaded Photo';
            });
          });
        }
      });

      return bd;
    }

    function renderModal(capturingNow) {
      const bd = ensureRoot();
      const modal = document.getElementById('def-modal');
      if (!modal) return;
      const c = st.ctx || collectContext();
      const ur = isUr();
      modal.classList.toggle('is-dark', !!c.isDark);
      modal.classList.toggle('is-expanded', !!st.expanded);
      modal.setAttribute('dir', ur ? 'rtl' : 'ltr');

      const srcLbl = st.shotSource === 'dom'
        ? (st.captureMode === 'full' ? (ur ? 'مکمل صفحہ' : 'Full Page') : (ur ? 'موجودہ اسکرین' : 'Current View'))
        : (st.shotSource === 'native' ? (ur ? 'اسکرین شاٹ' : 'Screen Capture') : (st.shotSource === 'upload' ? (ur ? 'اپ لوڈ تصویر' : 'Uploaded Photo') : (ur ? 'اسکرین خلاصہ' : 'Snapshot')));

      modal.innerHTML = `
        <div class="def-head">
          <div class="def-head-left">
            <span class="def-head-ico">${ICONS.flag}</span>
            <div style="min-width:0;">
              <h2 class="def-title" id="def-title">${esc(ur ? 'غلطی کی نشاندہی کریں' : 'Flag an Issue')}</h2>
              <div class="def-sub">${esc(c.locationLabel)} • ${esc(c.refId)}</div>
            </div>
          </div>
          <button type="button" class="def-close-btn" data-def-act="close" aria-label="${esc(ur ? 'بند کریں' : 'Close')}">${ICONS.close}</button>
        </div>

        <div class="def-body">
          <div class="def-shot-card">
            <div class="def-shot-bar">
              <div class="def-mode-seg" role="group" aria-label="${esc(ur ? 'اسکرین شاٹ کا دائرہ' : 'Capture Scope')}">
                <button type="button" class="def-mode-btn ${st.captureMode === 'view' ? 'active' : ''}" data-def-mode="view" ${capturingNow ? 'disabled' : ''}>${esc(ur ? 'موجودہ اسکرین' : 'This View')}</button>
                <button type="button" class="def-mode-btn ${st.captureMode === 'full' ? 'active' : ''}" data-def-mode="full" ${capturingNow ? 'disabled' : ''}>${esc(ur ? 'مکمل صفحہ' : 'Full Page')}</button>
              </div>
              <div class="def-shot-bar-right">
                <div class="def-zoom-pill" role="group" aria-label="${esc(ur ? 'زوم کنٹرولز' : 'Zoom controls')}">
                  <button type="button" class="def-zoom-btn" id="def-zoom-out" data-def-act="zoom-out" title="${esc(ur ? 'زوم کم کریں' : 'Zoom out')}" aria-label="${esc(ur ? 'زوم کم کریں' : 'Zoom out')}">${ICONS.zoomOut}</button>
                  <button type="button" class="def-zoom-btn def-zoom-pct" id="def-zoom-reset" data-def-act="zoom-reset" title="${esc(ur ? 'زوم ری سیٹ کریں' : 'Reset zoom')}" aria-label="${esc(ur ? 'زوم ری سیٹ کریں' : 'Reset zoom')}">${Math.round(st.zoom * 100)}%</button>
                  <button type="button" class="def-zoom-btn" id="def-zoom-in" data-def-act="zoom-in" title="${esc(ur ? 'زوم بڑھائیں' : 'Zoom in')}" aria-label="${esc(ur ? 'زوم بڑھائیں' : 'Zoom in')}">${ICONS.zoomIn}</button>
                </div>
                <button type="button" class="def-bar-ico-btn" data-def-act="expand" title="${esc(st.expanded ? (ur ? 'چھوٹا کریں' : 'Normal View') : (ur ? 'پوری اسکرین' : 'Expand'))}" aria-label="${esc(st.expanded ? (ur ? 'چھوٹا کریں' : 'Normal View') : (ur ? 'پوری اسکرین' : 'Expand'))}">${st.expanded ? ICONS.shrink : ICONS.expand}</button>
              </div>
              <span class="def-shot-meta" id="def-shot-meta">${esc(srcLbl)}</span>
            </div>

            <div class="def-canvas-scroll" id="def-canvas-scroll" dir="ltr">
              ${capturingNow
                ? `<div class="def-capturing-ov"><div class="def-spinner"></div><span>${esc(ur ? 'اسکرین شاٹ تیار ہو رہا ہے...' : 'Capturing screenshot...')}</span></div>`
                : `<div class="def-canvas-stage" id="def-canvas-stage" style="width:${(st.zoom * 100).toFixed(2)}%;"><canvas id="def-canvas" class="def-canvas${st.tool === 'pan' ? ' is-pan' : ''}"></canvas></div>`}
            </div>

            <p class="def-hint" id="def-hint-txt">${esc(getHintText())}</p>

            <div class="def-tools">
              <button type="button" class="def-tool-btn is-pan-tool ${st.tool === 'pan' ? 'active' : ''}" data-def-tool="pan" title="${esc(ur ? 'اسکرول / حرکت دیں' : 'Scroll / Pan')}">${ICONS.pan}<span>${esc(ur ? 'اسکرول' : 'Scroll')}</span></button>
              <button type="button" class="def-tool-btn ${st.tool === 'arrow' ? 'active' : ''}" data-def-tool="arrow">${ICONS.arrow}<span>${esc(ur ? 'تیر' : 'Arrow')}</span></button>
              <button type="button" class="def-tool-btn ${st.tool === 'pen' ? 'active' : ''}" data-def-tool="pen">${ICONS.pen}<span>${esc(ur ? 'قلم' : 'Pen')}</span></button>
              <button type="button" class="def-tool-btn ${st.tool === 'box' ? 'active' : ''}" data-def-tool="box">${ICONS.box}<span>${esc(ur ? 'باکس' : 'Box')}</span></button>
              <button type="button" class="def-tool-btn is-hl ${st.tool === 'hl' ? 'active' : ''}" data-def-tool="hl">${ICONS.hl}<span>${esc(ur ? 'ہائی لائٹ' : 'Highlight')}</span></button>
              <button type="button" class="def-tool-btn" id="def-btn-undo" data-def-act="undo" title="${esc(ur ? 'واپس' : 'Undo')}" aria-label="${esc(ur ? 'واپس' : 'Undo')}" disabled>${ICONS.undo}</button>
              <button type="button" class="def-tool-btn" id="def-btn-clear" data-def-act="clear" title="${esc(ur ? 'صاف کریں' : 'Clear')}" aria-label="${esc(ur ? 'صاف کریں' : 'Clear')}" disabled>${ICONS.trash}</button>
              <button type="button" class="def-tool-btn" data-def-act="upload" title="${esc(ur ? 'فوٹو اپ لوڈ' : 'Upload Photo')}">${ICONS.upload}<span>${esc(ur ? 'فوٹو' : 'Photo')}</span></button>
              <input type="file" id="def-file-input" accept="image/*" hidden>
            </div>
          </div>

          <div class="def-cats" role="group" aria-label="${esc(ur ? 'مسئلے کی قسم' : 'Issue Type')}">
            ${QUICK_CATS.map((cat) => `<button type="button" class="def-cat ${st.selectedCat === cat.id ? 'active' : ''}" data-def-cat="${cat.id}">${esc(ur ? cat.ur : cat.en)}</button>`).join('')}
          </div>

          <textarea id="def-notes" class="def-textarea" rows="2" placeholder="${esc(ur ? 'مختصر وضاحت لکھیں (اختیاری)...' : 'What needs fixing? (optional)...')}">${esc(st.notes)}</textarea>

          <button type="button" class="def-send-cta" id="def-btn-send" data-def-act="send" ${capturingNow ? 'disabled' : ''}>
            ${ICONS.send}
            <span>${esc(ur ? 'اسکرین شاٹ اور رپورٹ بھیجیں' : 'Share / Send Report')}</span>
          </button>

          <div id="def-ready-slot"></div>

          <div class="def-util-row">
            <button type="button" class="def-util-btn" data-def-act="save-png">${ICONS.download}<span>${esc(ur ? 'محفوظ PNG' : 'Save PNG')}</span></button>
            <button type="button" class="def-util-btn" data-def-act="copy-text">${ICONS.copy}<span>${esc(ur ? 'کاپی رپورٹ' : 'Copy Text')}</span></button>
            <button type="button" class="def-util-btn" data-def-act="gmail">${ICONS.mail}<span>${esc(ur ? 'Gmail' : 'Gmail')}</span></button>
          </div>

          <details class="def-diag">
            <summary>${esc(ur ? 'خودکار تفصیلات دیکھیں' : 'Auto-attached details')}</summary>
            <pre id="def-diag-pre">${esc(buildReportText())}</pre>
          </details>
        </div>`;

      bd.hidden = false;
      if (!capturingNow) {
        bindCanvasEvents();
        if (st.baseImg) mountImageToCanvas(st.baseImg);
      }
      renderReadyBanner();
      syncToolbarState();
    }

    async function switchCaptureMode(mode) {
      if (st.capturing) return;
      st.captureMode = mode;
      st.capturing = true;
      st.strokes = [];
      st.zoom = 1;
      if (mode === 'full' || isTouchPreferred()) st.tool = 'pan';
      st.pointers.clear();
      st.pinching = false;
      st.readyToSend = false;
      const myCap = ++st.captureToken;
      renderModal(true);
      try {
        const res = await captureScreenshot(mode, st.ctx || collectContext());
        if (myCap !== st.captureToken || !st.open) return;
        st.shotSource = res.source;
        const im = await loadImage(res.dataUrl);
        if (myCap !== st.captureToken || !st.open) return;
        st.baseImg = im;
      } catch (_) {
        // Keep modal interactive even if capture fails
      } finally {
        if (myCap === st.captureToken) {
          st.capturing = false;
          if (st.open) renderModal(false);
        }
      }
    }

    async function open(opts) {
      if (st.opening || st.open) return;
      st.opening = true;
      const myTok = ++st.openToken;
      const myCap = ++st.captureToken;
      st.openerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      st.ctx = collectContext();
      st.captureMode = (opts && opts.mode === 'full') ? 'full' : 'view';
      st.selectedCat = (opts && opts.category) || 'word';
      st.notes = (opts && opts.notes) || '';
      st.tool = (st.captureMode === 'full' || isTouchPreferred()) ? 'pan' : 'arrow';
      st.zoom = 1;
      st.pointers.clear();
      st.pinching = false;
      st.strokes = [];
      st.curStroke = null;
      st.activePointerId = null;
      st.baseImg = null;
      st.expanded = false;
      st.readyToSend = false;

      try {
        // Capture BEFORE showing modal so the backdrop never obstructs the page
        const res = await captureScreenshot(st.captureMode, st.ctx);
        if (myTok !== st.openToken || myCap !== st.captureToken) return;
        st.shotSource = res.source;
        st.baseImg = await loadImage(res.dataUrl);
        if (myTok !== st.openToken) return;

        st.open = true;
        st.histPushed = true;
        if (global.AE && typeof global.AE.pushHistoryStep === 'function') {
          global.AE.pushHistoryStep('reporter');
        }
        st.prevBodyOverflow = document.body.style.overflow || '';
        if (global.AE && typeof global.AE.lockBodyScroll === 'function') {
          global.AE.lockBodyScroll('reporter');
        } else {
          document.body.style.overflow = 'hidden';
        }
        renderModal(false);

        if (!st.trapHandler) {
          st.trapHandler = (ev) => {
            if (!st.open) return;
            if (ev.key === 'Escape') {
              ev.preventDefault();
              ev.stopPropagation();
              close();
              return;
            }
            if (ev.key !== 'Tab') return;
            const modalEl = document.getElementById('def-modal');
            if (!modalEl) return;
            const focusables = Array.from(
              modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')
            ).filter((el) => !el.hidden && el.offsetParent !== null);
            if (!focusables.length) { ev.preventDefault(); return; }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;
            if (ev.shiftKey) {
              if (active === first || !modalEl.contains(active)) {
                ev.preventDefault();
                try { last.focus(); } catch (_) {}
              }
            } else if (active === last || !modalEl.contains(active)) {
              ev.preventDefault();
              try { first.focus(); } catch (_) {}
            }
          };
          document.addEventListener('keydown', st.trapHandler, true);
        }
        const closeBtn = document.querySelector('#def-backdrop .def-close-btn');
        if (closeBtn) closeBtn.focus();
      } finally {
        st.opening = false;
      }
    }

    function close(opts) {
      const hadHist = Boolean(st.histPushed);
      st.histPushed = false;
      st.openToken++;
      st.captureToken++;
      st.imgToken++;
      st.open = false;
      st.opening = false;
      st.capturing = false;
      st.curStroke = null;
      st.activePointerId = null;
      st.baseImg = null;
      const cv = getCanvasEl();
      if (cv) { cv.width = 0; cv.height = 0; }
      _imgDataCache.clear();
      _glyphDataCache.clear();
      _cssBaseCache = null;
      if (_fontDataCache.size > 8) _fontDataCache.clear();
      const bd = document.getElementById('def-backdrop');
      if (bd) bd.hidden = true;
      if (global.AE && typeof global.AE.unlockBodyScroll === 'function') {
        global.AE.unlockBodyScroll('reporter');
      } else {
        document.body.style.overflow = st.prevBodyOverflow;
      }
      st.prevBodyOverflow = '';
      if (hadHist && !(opts && opts.silentHistory) && global.AE && typeof global.AE.popHistoryStep === 'function') {
        global.AE.popHistoryStep(1);
      }
      if (st.openerEl && typeof st.openerEl.focus === 'function' && document.contains(st.openerEl)) {
        try { st.openerEl.focus(); } catch (e) { /* ignore */ }
      }
      st.openerEl = null;
    }

    const api = {
      open,
      close,
      requestClose: close,
      handleBack: (fromPopState) => close({ silentHistory: !!fromPopState }),
      isOpen: () => !!(st.open || st.opening),
      FLAG_SVG: ICONS.flag,
      SUPPORT_EMAIL: cfg.supportEmail,
      ORG_NAME: cfg.orgName,
      ORG_URL: cfg.orgUrl,
      buildReportText,
      _debugState: () => ({
        open: st.open,
        capturing: st.capturing,
        mode: st.captureMode,
        source: st.shotSource,
        zoom: st.zoom,
        strokes: st.strokes.length,
        hasImg: !!st.baseImg,
        imgW: st.baseImg ? (st.baseImg.naturalWidth || st.baseImg.width) : 0,
        imgH: st.baseImg ? (st.baseImg.naturalHeight || st.baseImg.height) : 0
      })
    };

    if (cfg.globalName) global[cfg.globalName] = api;
    global.DEEN_ERROR_FLAG = api;
    return api;
  }

  global.createDeenErrorFlag = createDeenErrorFlag;
})(typeof window !== 'undefined' ? window : this);

/* ==========================================================================
   Al-Ehsan Adapter for DEEN Suite Interactive Error Flag Engine
   Exposes window.AE_REPORTER and aliases window.DEEN_ERROR_FLAG
   ========================================================================== */
(function (global) {
  'use strict';
  if (typeof global.createDeenErrorFlag !== 'function') return;

  function closeOpenDrawers() {
    var closed = false;
    if (global.AlEhsanHelp && typeof global.AlEhsanHelp.isOpen === 'function' && global.AlEhsanHelp.isOpen()) {
      try {
        global.AlEhsanHelp.close({ skipFocusRestore: true });
        closed = true;
      } catch (_) { /* ignore */ }
    }
    if (global.AE) {
      var drawer = document.getElementById('ae-drawer-overlay');
      if (drawer && (!drawer.hidden || drawer.classList.contains('open') || drawer.getAttribute('aria-hidden') === 'false')) {
        closed = true;
      }
      var brand = document.getElementById('ae-brand-menu');
      if (brand && (brand.classList.contains('open') || !brand.hidden)) {
        closed = true;
      }
      if (typeof global.AE.closeDrawer === 'function') {
        try { global.AE.closeDrawer(); } catch (_) { /* ignore */ }
      }
      if (typeof global.AE.closeBrandMenu === 'function') {
        try { global.AE.closeBrandMenu(); } catch (_) { /* ignore */ }
      }
    }
    return closed;
  }

  var api = global.createDeenErrorFlag({
    globalName: 'AE_REPORTER',
    appId: 'alehsan',
    refPrefix: 'AE',
    appName: 'Al-Ehsan',
    appNameUr: 'الاحسان',
    appVersion: function () {
      return (global.AE && global.AE.VERSION) || '1.0.0';
    },
    supportEmail: 'jamiasupport1@gmail.com',
    historyKey: 'ae_error_reports_v1',
    getLang: function () {
      if (global.AE && typeof global.AE.isUr === 'function') {
        try { return global.AE.isUr() ? 'ur' : 'en'; } catch (_) { /* ignore */ }
      }
      var h = document.documentElement;
      return (h.getAttribute('data-lang') === 'ur' || h.dir === 'rtl') ? 'ur' : 'en';
    },
    getTheme: function () {
      if (global.AE && global.AE.state && global.AE.state.theme) {
        return global.AE.state.theme;
      }
      return document.documentElement.getAttribute('data-theme') || 'golden-glint';
    },
    isDark: function () {
      var theme = (global.AE && global.AE.state && global.AE.state.theme) || document.documentElement.getAttribute('data-theme') || 'golden-glint';
      return theme === 'dark-luxury';
    },
    getScrollContainer: function () {
      return document.getElementById('ae-main') || document.scrollingElement || document.documentElement;
    },
    getHideDuringCapture: function () {
      return ['#ae-drawer-overlay', '#ae-brand-menu', '#ae-toast', '#ae-help-modal'];
    },
    closeOpenDrawers: closeOpenDrawers,
    getContext: function () {
      var aeCtx = {};
      if (global.AE && typeof global.AE.getActiveContext === 'function') {
        try { aeCtx = global.AE.getActiveContext() || {}; } catch (_) { aeCtx = {}; }
      }
      var aeState = (global.AE && global.AE.state) || {};
      var qState = (aeState && aeState.quran) || {};
      var ctxParams = (aeCtx && aeCtx.params) || {};
      var route = (aeCtx && (aeCtx.screen || aeCtx.route)) || aeState.route || 'home';
      var screenTitle = aeCtx.screenTitle || aeCtx.title || aeCtx.locationLabel || '';
      if (!screenTitle) {
        var hdr = document.querySelector('#ae-topbar-title, #ae-header-title, .ae-header-title, h1');
        screenTitle = hdr ? (hdr.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 72) : 'Al-Ehsan Home';
      }
      var activeProduct = aeCtx.product || aeCtx.activeProduct || aeCtx.section || '';
      var surah = ctxParams.surah != null ? ctxParams.surah : (aeCtx.surah != null ? aeCtx.surah : (qState.lastSurah != null ? qState.lastSurah : aeState.lastSurah));
      var ayah = ctxParams.ayah != null ? ctxParams.ayah : (aeCtx.ayah != null ? aeCtx.ayah : (qState.lastAyah != null ? qState.lastAyah : aeState.lastAyah));
      var page = ctxParams.page != null ? ctxParams.page : (aeCtx.page != null ? aeCtx.page : (qState.lastPage != null ? qState.lastPage : aeState.lastPage));
      var theme = aeCtx.theme || aeState.theme || document.documentElement.getAttribute('data-theme') || 'golden-glint';
      var lang = aeCtx.lang || ((global.AE && global.AE.isUr && global.AE.isUr()) ? 'ur' : 'en');
      var dsAttr = document.documentElement.getAttribute('data-senior');
      var seniorMode = aeCtx.seniorMode != null ? !!aeCtx.seniorMode : (!!aeState.seniorMode || dsAttr === 'on' || dsAttr === '1' || document.documentElement.classList.contains('senior-mode'));
      var wuduRaw = (aeCtx && aeCtx.wuduGate != null) ? aeCtx.wuduGate : (aeState && aeState.wuduGate);
      var wuduOn = Boolean(wuduRaw && wuduRaw !== 'off');
      var viewport = aeCtx.viewport || (window.innerWidth + 'x' + window.innerHeight);

      var locParts = [screenTitle];
      if (activeProduct && screenTitle.toLowerCase().indexOf(String(activeProduct).toLowerCase()) === -1) {
        locParts.push(activeProduct);
      }
      if (route && route !== 'home') {
        locParts.push('#' + route);
      }

      var extra = [
        'Route: ' + route + (activeProduct ? (' | Product: ' + activeProduct) : ''),
        'Last Position: Surah=' + (surah != null ? surah : '-') + ', Ayah=' + (ayah != null ? ayah : '-') + ', MushafPage=' + (page != null ? page : '-'),
        'Al-Ehsan State: theme=' + theme + ', lang=' + lang + ', seniorMode=' + (seniorMode ? 'ON' : 'OFF') + ', wuduGate=' + (wuduOn ? 'ON' : 'OFF'),
        'Viewport: ' + viewport + ' | Network: ' + ((navigator && navigator.onLine) ? 'Online' : 'Offline')
      ];

      return {
        tab: route,
        locationLabel: locParts.filter(Boolean).join(' - ') || 'Al-Ehsan Home',
        extraLines: extra
      };
    },
    onToast: function (msg) {
      if (global.AE && typeof global.AE.toast === 'function') {
        global.AE.toast(msg);
        return;
      }
      var t = document.getElementById('ae-toast') || document.getElementById('toast');
      if (t) {
        t.textContent = msg;
        t.hidden = false;
        t.classList.add('show');
        clearTimeout(t._defTimer);
        t._defTimer = setTimeout(function () {
          t.classList.remove('show');
          t.hidden = true;
        }, 2600);
      }
    }
  });

  if (api && typeof api.open === 'function') {
    var origOpen = api.open;
    var origClose = api.close;
    var origIsOpen = api.isOpen;
    var pendingOpenTimer = null;
    var pendingOpen = false;
    api.isOpen = function () {
      return Boolean(pendingOpen || (origIsOpen && origIsOpen()));
    };
    api.close = function (opts) {
      if (pendingOpenTimer) {
        clearTimeout(pendingOpenTimer);
        pendingOpenTimer = null;
      }
      pendingOpen = false;
      return origClose ? origClose(opts) : undefined;
    };
    api.handleBack = function (fromPopState) {
      return api.close({ silentHistory: !!fromPopState });
    };
    api.open = function (opts) {
      if (pendingOpen || (origIsOpen && origIsOpen())) return Promise.resolve();
      var closedAny = closeOpenDrawers();
      if (closedAny) {
        pendingOpen = true;
        return new Promise(function (resolve) {
          pendingOpenTimer = setTimeout(function () {
            pendingOpenTimer = null;
            if (!pendingOpen) { resolve(); return; }
            pendingOpen = false;
            resolve(origOpen(opts));
          }, 120);
        });
      }
      return origOpen(opts);
    };
  }

  global.AE_REPORTER = api;
  global.DEEN_ERROR_FLAG = api;
})(typeof window !== 'undefined' ? window : this);
