/*!
 * Al-Ehsan Super Admin - Frontend Feature Manager
 * Interactive drill-down live phone preview, drag-and-drop sorting, pre-filled
 * bilingual title editing, show/hide, time scheduling, cross-group search,
 * optimistic concurrency conflict recovery, undo/redo, persisted version history,
 * and sub-group / group-wise / complete frontend restore defaults.
 * Exposes window.AEAdminFeatures
 */
(function (global) {
  'use strict';

  var GUIDE_COLLAPSED_KEY = 'ae_admin_fm_guide_collapsed_v1';
  var MAX_UNDO = 40;
  var DRILLABLE_MODULES = {
    quran: true,
    mamulat: true,
    zikr: true,
    duas: true,
    salat: true,
    masaail: true
  };

  var fmState = {
    loaded: false,
    loading: false,
    saving: false,
    error: '',
    conflict: null, // { currentRevision, featureConfig, history }
    serverConfig: null,
    draftConfig: null,
    history: [],
    undoStack: [],
    redoStack: [],
    localEditSeq: 0,
    activeGroup: 'sections',
    activeSubgroup: 'quran',
    previewScreen: 'home', // home | module | section | menu
    previewModuleId: '',
    highlightedId: '',
    searchQuery: '',
    statusFilter: 'all',
    simMode: 'now', // now | morning | friday | night | custom
    simCustomIso: '',
    guideOpen: true,
    kbdGrabId: '',
    liveAnnouncement: '',
    hostEl: null
  };

  try {
    if (global.localStorage && global.localStorage.getItem(GUIDE_COLLAPSED_KEY) === '1') {
      fmState.guideOpen = false;
    }
  } catch (_err) {
    // Storage unavailable in private browsing
  }

  function AE() { return global.AE; }
  function F() { return global.AEFeatures; }
  function auth() { return global.AEAuth || null; }
  function isUr() { return Boolean(AE() && AE().isUr && AE().isUr()); }
  function T(en, ur) { return AE() ? AE().t(en, ur) : en; }
  function esc(v) { return AE() ? AE().esc(v) : String(v || ''); }

  var FM_SVGS = {
    drag_indicator: '<circle cx="9" cy="5.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="5.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18.5" r="1.4" fill="currentColor" stroke="none"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    restart_alt: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    help_outline: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/>',
    help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/>',
    help_center: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/>',
    close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    auto_awesome: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>',
    search: '<circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"/>',
    arrow_upward: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/>',
    arrow_downward: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="6 13 12 19 18 13"/>',
    arrow_back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    chevron_right: '<polyline points="9 6 15 12 9 18"/>',
    schedule: '<circle cx="12" cy="12" r="9.5"/><polyline points="12 7 12 12 15.5 14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    smartphone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><line x1="10.5" y1="18" x2="13.5" y2="18"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
    menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
    grid_view: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    dashboard: '<rect x="3" y="3" width="8" height="10" rx="1.8"/><rect x="13" y="3" width="8" height="6" rx="1.8"/><rect x="13" y="11" width="8" height="10" rx="1.8"/><rect x="3" y="15" width="8" height="6" rx="1.8"/>',
    tune: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2" fill="var(--surface,#fff)"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2" fill="var(--surface,#fff)"/>',
    layers: '<polygon points="12 3 2 8.5 12 14 22 8.5 12 3"/><polyline points="2 13.5 12 19 22 13.5"/>',
    menu_book: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v16H4.5A2.5 2.5 0 0 0 2 21.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v16h7.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
    auto_stories: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v16H4.5A2.5 2.5 0 0 0 2 21.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v16h7.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
    spa: '<path d="M12 21c4.5-2.5 7-6.3 7-11a7 7 0 0 0-7-7 7 7 0 0 0-7 7c0 4.7 2.5 8.5 7 11z"/><path d="M12 21V9"/>',
    brightness_7: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    volunteer_activism: '<path d="M12 20.5s-7-4.4-7-9.5a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 11c0 5.1-7 9.5-7 9.5z"/>',
    balance: '<line x1="12" y1="4" x2="12" y2="20"/><line x1="5" y1="8" x2="19" y2="8"/><path d="M3 14h6l-3-6-3 6z"/><path d="M15 14h6l-3-6-3 6z"/><line x1="8" y1="20" x2="16" y2="20"/>',
    podcasts: '<circle cx="12" cy="10" r="2.2"/><path d="M12 12.5V21"/><path d="M8.5 14a5 5 0 1 1 7 0"/><path d="M5.5 16.5a9 9 0 1 1 13 0"/>',
    campaign: '<path d="M3 11v2a1 1 0 0 0 1 1h2l4.5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M10.5 9l8.5-4v14l-8.5-4"/>',
    savings: '<rect x="3" y="7" width="18" height="12" rx="2.5"/><path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/><circle cx="12" cy="13" r="2.2"/>',
    wb_sunny: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
    insights: '<polyline points="3 17 9 11 13 15 21 7"/><polyline points="16 7 21 7 21 12"/>',
    play_circle: '<circle cx="12" cy="12" r="9.5"/><polygon points="10 8.5 16 12 10 15.5" fill="currentColor" stroke="none"/>',
    bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>',
    school: '<polygon points="12 3 2 8.5 12 14 22 8.5 12 3"/><path d="M6 11v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
    forum: '<path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 18 0z"/>',
    quiz: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none"/>',
    cloud_download: '<path d="M12 11v8"/><polyline points="8.5 15.5 12 19 15.5 15.5"/><path d="M18.5 16a4 4 0 0 0-.5-7.9A5.5 5.5 0 0 0 7.2 7a4.2 4.2 0 0 0-.7 8.3"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4.5L16 13H5"/>',
    waving_hand: '<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5"/><path d="M10 11V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M13 11V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M16 12V8.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1.5a5.5 5.5 0 0 1-5-3.2L4.2 12a1.5 1.5 0 0 1 2.6-1.4L7 12"/>',
    format_list_numbered: '<line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
    view_module: '<rect x="3" y="4" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="7" rx="1.5"/><rect x="3" y="13" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="13" width="7.5" height="7" rx="1.5"/>',
    bookmarks: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
    self_improvement: '<circle cx="12" cy="5.5" r="2.2"/><path d="M6 18c2-2 4-3 6-3s4 1 6 3"/><path d="M8 12l4-2 4 2"/>',
    favorite: '<path d="M12 20.5s-7-4.4-7-9.5a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 11c0 5.1-7 9.5-7 9.5z"/>',
    account_tree: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.5 6h7M12 6v9.5"/>',
    assignment: '<rect x="5" y="4" width="14" height="17" rx="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="12" y2="17"/>',
    description: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    touch_app: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>',
    bedtime: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    dark_mode: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    verified: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/><polyline points="9 12 11.2 14.2 15.5 9.8"/>',
    shield: '<path d="M12 2.5l7.5 3v6.2c0 4.6-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5.2-7.5-9.8V5.5l7.5-3z"/>',
    mosque: '<path d="M4 20h16"/><path d="M6 20v-7c0-3.5 3-6 6-8 3 2 6 4.5 6 8v7"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/>',
    flight: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>',
    flight_takeoff: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>',
    groups: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1.5a4.5 4.5 0 0 1 9 0V20"/><circle cx="16.5" cy="9" r="2.3"/><path d="M15 20v-1.2a3.8 3.8 0 0 1 6 0V20"/>',
    explore: '<circle cx="12" cy="12" r="9.5"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/>',
    calendar_month: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/>',
    water_drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'
  };

  function mi(name, extraCls) {
    var sz = extraCls === 'sm' ? 16 : (extraCls === 'lg' ? 22 : 19);
    var pathStr = FM_SVGS[name] || FM_SVGS.grid_view;
    return '<svg class="ae-adm-svg' + (extraCls ? (' ' + extraCls) : '') + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pathStr + '</svg>';
  }

  function apiCall(path, opts) {
    var a = auth();
    if (!a || typeof a.apiFetch !== 'function') {
      return Promise.resolve({ ok: false, status: 0, data: { error: 'unavailable' } });
    }
    var reqOpts = Object.assign({}, opts || {});
    if (reqOpts.body && typeof reqOpts.body === 'object') {
      reqOpts.body = JSON.stringify(reqOpts.body);
      reqOpts.headers = Object.assign({ 'Content-Type': 'application/json' }, reqOpts.headers || {});
    }
    return Promise.resolve().then(function () {
      return a.apiFetch(path, reqOpts);
    }).catch(function () {
      return { ok: false, status: 0, data: { error: 'network_error' } };
    });
  }

  function ensureConfigs() {
    if (!F()) return;
    if (!fmState.serverConfig) {
      fmState.serverConfig = F().cloneConfig(F().getConfig());
    }
    if (!fmState.draftConfig) {
      fmState.draftConfig = F().cloneConfig(fmState.serverConfig);
    }
  }

  function hasSubfeatures(sectionId) {
    return Boolean(sectionId && DRILLABLE_MODULES[sectionId]);
  }

  function getSubfeatureMetas(parentId) {
    if (!F() || !parentId) return [];
    return F().CATALOG.filter(function (c) {
      return c.group === 'subfeatures' && c.parent === parentId;
    });
  }

  function countUnsavedChanges() {
    if (!fmState.serverConfig || !fmState.draftConfig || !F()) return 0;
    var count = 0;
    var cat = F().CATALOG;
    var sf = fmState.serverConfig.features || {};
    var df = fmState.draftConfig.features || {};
    for (var i = 0; i < cat.length; i++) {
      var id = cat[i].id;
      if (JSON.stringify(sf[id]) !== JSON.stringify(df[id])) count++;
    }
    if (fmState.serverConfig.defaultTimezone !== fmState.draftConfig.defaultTimezone) count++;
    return count;
  }

  function describeDraftChangesBrief() {
    if (!fmState.serverConfig || !fmState.draftConfig || !F()) return '';
    var sf = fmState.serverConfig.features || {};
    var df = fmState.draftConfig.features || {};
    var lang = isUr() ? 'ur' : 'en';
    var notes = [];
    var cat = F().CATALOG;
    for (var i = 0; i < cat.length; i++) {
      var meta = cat[i];
      var b = sf[meta.id];
      var a = df[meta.id];
      if (!b || !a || JSON.stringify(b) === JSON.stringify(a)) continue;
      var nm = F().getTitle(meta.id, meta.titleEn, meta.titleUr, { config: fmState.draftConfig, lang: lang });
      if (b.visible !== a.visible) {
        notes.push(a.visible ? T('Showed ' + nm, nm + ' ظاہر') : T('Hid ' + nm, nm + ' پوشیدہ'));
      } else if (b.titleEn !== a.titleEn || b.titleUr !== a.titleUr || b.subEn !== a.subEn || b.subUr !== a.subUr) {
        notes.push(T('Renamed ' + nm, nm + ' کا نام بدلا'));
      } else if (JSON.stringify(b.schedule) !== JSON.stringify(a.schedule)) {
        notes.push(T('Timed ' + nm, nm + ' کا وقت بدلا'));
      } else if (b.order !== a.order) {
        notes.push(T('Moved ' + nm, nm + ' کی ترتیب بدلی'));
      } else {
        notes.push(T('Updated ' + nm, nm + ' اپ ڈیٹ'));
      }
      if (notes.length >= 2) break;
    }
    return notes.join(', ');
  }

  function pushUndo(labelEn, labelUr) {
    if (!fmState.draftConfig || !F()) return;
    fmState.localEditSeq++;
    fmState.undoStack.push({
      labelEn: labelEn || 'Change',
      labelUr: labelUr || 'تبدیلی',
      config: F().cloneConfig(fmState.draftConfig)
    });
    if (fmState.undoStack.length > MAX_UNDO) {
      fmState.undoStack.shift();
    }
    fmState.redoStack = [];
  }

  function doUndo() {
    if (!fmState.undoStack.length || !F()) return;
    fmState.localEditSeq++;
    var prev = fmState.undoStack.pop();
    fmState.redoStack.push({
      labelEn: prev.labelEn,
      labelUr: prev.labelUr,
      config: F().cloneConfig(fmState.draftConfig)
    });
    fmState.draftConfig = F().cloneConfig(prev.config);
    fmState.liveAnnouncement = T('Undid: ' + prev.labelEn, 'واپس لیا گیا: ' + prev.labelUr);
    if (AE() && AE().toast) AE().toast(fmState.liveAnnouncement);
    rerenderHost();
  }

  function doRedo() {
    if (!fmState.redoStack.length || !F()) return;
    fmState.localEditSeq++;
    var next = fmState.redoStack.pop();
    fmState.undoStack.push({
      labelEn: next.labelEn,
      labelUr: next.labelUr,
      config: F().cloneConfig(fmState.draftConfig)
    });
    fmState.draftConfig = F().cloneConfig(next.config);
    fmState.liveAnnouncement = T('Redid: ' + next.labelEn, 'دوبارہ لاگو کیا گیا: ' + next.labelUr);
    if (AE() && AE().toast) AE().toast(fmState.liveAnnouncement);
    rerenderHost();
  }

  // ---- Bidirectional Navigation Between Left Panel & Live Phone Preview ----
  function syncPreviewForLeftGroup(groupId, subId) {
    if (groupId === 'subfeatures') {
      var validSub = (subId && hasSubfeatures(subId)) ? subId : (fmState.activeSubgroup || 'quran');
      fmState.previewScreen = 'module';
      fmState.previewModuleId = validSub;
    } else if (groupId === 'tools') {
      fmState.previewScreen = 'menu';
      fmState.previewModuleId = '';
    } else {
      fmState.previewScreen = 'home';
      fmState.previewModuleId = '';
    }
  }

  function enterModulePreview(sectionId, opts) {
    ensureConfigs();
    if (!sectionId || !F() || !F().BY_ID[sectionId]) return;
    var meta = F().BY_ID[sectionId];
    var lang = isUr() ? 'ur' : 'en';
    var title = F().getTitle(sectionId, meta.titleEn, meta.titleUr, { config: fmState.draftConfig, lang: lang });
    fmState.searchQuery = '';
    fmState.statusFilter = 'all';
    fmState.kbdGrabId = '';

    if (hasSubfeatures(sectionId)) {
      fmState.activeGroup = 'subfeatures';
      fmState.activeSubgroup = sectionId;
      fmState.previewScreen = 'module';
      fmState.previewModuleId = sectionId;
      fmState.highlightedId = '';
      fmState.liveAnnouncement = T('Opened ' + title + ' inner options', title + ' کے اندرونی حصے کھل گئے');
    } else {
      fmState.activeGroup = 'sections';
      fmState.previewScreen = 'section';
      fmState.previewModuleId = sectionId;
      fmState.highlightedId = sectionId;
      fmState.liveAnnouncement = T('Selected ' + title, title + ' منتخب کیا گیا');
    }
    rerenderHost();
    if (opts && opts.scrollCard && fmState.highlightedId) {
      scrollCardIntoView(fmState.highlightedId);
    }
  }

  function exitPhoneToHome(opts) {
    fmState.previewScreen = 'home';
    fmState.previewModuleId = '';
    fmState.highlightedId = '';
    fmState.kbdGrabId = '';
    if (!(opts && opts.keepLeftGroup) && (fmState.activeGroup === 'subfeatures' || fmState.activeGroup === 'tools')) {
      fmState.activeGroup = 'sections';
      fmState.searchQuery = '';
      fmState.statusFilter = 'all';
    }
    fmState.liveAnnouncement = T('Returned to Home screen preview', 'ہوم اسکرین پیش نظارہ پر واپس آ گئے');
    rerenderHost();
  }

  function switchPhoneToMenu() {
    fmState.previewScreen = 'menu';
    fmState.previewModuleId = '';
    fmState.highlightedId = '';
    fmState.kbdGrabId = '';
    fmState.activeGroup = 'tools';
    fmState.searchQuery = '';
    fmState.statusFilter = 'all';
    fmState.liveAnnouncement = T('Opened App Menu preview', 'ایپ مینو پیش نظارہ کھل گیا');
    rerenderHost();
  }

  function scrollCardIntoView(featureId) {
    if (!fmState.hostEl || !featureId) return;
    setTimeout(function () {
      var card = fmState.hostEl && fmState.hostEl.querySelector('[data-fm-card="' + featureId + '"]');
      if (card && typeof card.scrollIntoView === 'function') {
        try {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (_err) {
          card.scrollIntoView();
        }
      }
    }, 30);
  }

  function makeDateInTimezone(tz, targetDow, targetHour, targetMinute) {
    var base = new Date();
    if (!tz || tz === 'local') {
      var d = new Date(base.getTime());
      if (targetDow !== null && targetDow !== undefined) {
        var diff = (targetDow - d.getDay() + 7) % 7;
        d.setDate(d.getDate() + diff);
      }
      d.setHours(targetHour, targetMinute, 0, 0);
      return d;
    }
    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });
      var wkMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      function readParts(dt) {
        var mp = {};
        fmt.formatToParts(dt).forEach(function (p) { mp[p.type] = p.value; });
        var hh = parseInt(mp.hour, 10);
        if (isNaN(hh) || hh === 24) hh = 0;
        return {
          y: parseInt(mp.year, 10),
          mo: parseInt(mp.month, 10),
          da: parseInt(mp.day, 10),
          dow: Object.prototype.hasOwnProperty.call(wkMap, mp.weekday) ? wkMap[mp.weekday] : dt.getUTCDay(),
          h: hh,
          mi: parseInt(mp.minute, 10) || 0
        };
      }
      var cur = readParts(base);
      var dayShift = (targetDow !== null && targetDow !== undefined) ? ((targetDow - cur.dow + 7) % 7) : 0;
      var guessMs = Date.UTC(cur.y, cur.mo - 1, cur.da + dayShift, targetHour, targetMinute, 0, 0);
      for (var iter = 0; iter < 2; iter++) {
        var actual = readParts(new Date(guessMs));
        var actualAsUtc = Date.UTC(actual.y, actual.mo - 1, actual.da, actual.h, actual.mi, 0, 0);
        var desiredAsUtc = Date.UTC(cur.y, cur.mo - 1, cur.da + dayShift, targetHour, targetMinute, 0, 0);
        var deltaMs = desiredAsUtc - actualAsUtc;
        if (deltaMs === 0) break;
        guessMs += deltaMs;
      }
      return new Date(guessMs);
    } catch (_err) {
      return base;
    }
  }

  function getSimulatedDate() {
    var now = new Date();
    if (fmState.simMode === 'now') return now;
    var tz = (fmState.draftConfig && fmState.draftConfig.defaultTimezone) || (F() && F().DEFAULT_TIMEZONE) || 'Asia/Kolkata';
    if (fmState.simMode === 'morning') return makeDateInTimezone(tz, null, 7, 0);
    if (fmState.simMode === 'night') return makeDateInTimezone(tz, null, 21, 30);
    if (fmState.simMode === 'friday') return makeDateInTimezone(tz, 5, 13, 0);
    if (fmState.simMode === 'custom' && fmState.simCustomIso) {
      var c = new Date(fmState.simCustomIso);
      if (!isNaN(c.getTime())) return c;
    }
    return now;
  }

  function rowMatchesSearchAndStatus(row, q, st, simDate) {
    if (q) {
      var hay = [
        row.meta.titleEn, row.meta.titleUr, row.meta.subEn, row.meta.subUr,
        row.entry.titleEn, row.entry.titleUr, row.entry.subEn, row.entry.subUr
      ].join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (st === 'visible') {
      return row.entry.visible !== false && !(row.entry.schedule && row.entry.schedule.enabled);
    }
    if (st === 'scheduled') {
      return row.entry.visible !== false && Boolean(row.entry.schedule && row.entry.schedule.enabled);
    }
    if (st === 'hidden') {
      if (row.entry.visible === false) return true;
      if (row.entry.schedule && row.entry.schedule.enabled) {
        return !F().evaluateSchedule(row.entry.schedule, simDate).active;
      }
      return false;
    }
    return true;
  }

  function getItemsForCurrentView(opts) {
    ensureConfigs();
    var ignoreFilters = Boolean(opts && opts.ignoreFilters);
    var cat = F().CATALOG;
    var df = fmState.draftConfig.features;
    var list = [];
    for (var i = 0; i < cat.length; i++) {
      var meta = cat[i];
      if (meta.group !== fmState.activeGroup) continue;
      if (fmState.activeGroup === 'subfeatures' && meta.parent !== fmState.activeSubgroup) continue;
      var entry = df[meta.id] || F().defaultEntry(meta);
      list.push({ meta: meta, entry: entry });
    }
    list.sort(function (a, b) {
      if (a.entry.order !== b.entry.order) return a.entry.order - b.entry.order;
      return a.meta.order - b.meta.order;
    });

    if (ignoreFilters) return list;

    var q = fmState.searchQuery.trim().toLowerCase();
    var st = fmState.statusFilter;
    var simDate = getSimulatedDate();

    return list.filter(function (row) {
      return rowMatchesSearchAndStatus(row, q, st, simDate);
    });
  }

  function getCrossGroupSearchMatches() {
    var q = fmState.searchQuery.trim().toLowerCase();
    if (!q || !F()) return { rows: [], scopes: [] };
    ensureConfigs();
    var df = fmState.draftConfig.features;
    var st = fmState.statusFilter;
    var simDate = getSimulatedDate();
    var rows = [];
    var scopeMap = {};
    var scopes = [];

    for (var i = 0; i < F().CATALOG.length; i++) {
      var meta = F().CATALOG[i];
      var inCurrent = meta.group === fmState.activeGroup &&
        (fmState.activeGroup !== 'subfeatures' || meta.parent === fmState.activeSubgroup);
      if (inCurrent) continue;
      var entry = df[meta.id] || F().defaultEntry(meta);
      var row = { meta: meta, entry: entry };
      if (!rowMatchesSearchAndStatus(row, q, st, simDate)) continue;
      rows.push(row);

      var key = meta.group === 'subfeatures' ? ('sub:' + meta.parent) : ('grp:' + meta.group);
      if (!scopeMap[key]) {
        var gm = getGroupMeta(meta.group);
        var sm = meta.group === 'subfeatures' ? getSubgroupMeta(meta.parent) : null;
        scopeMap[key] = {
          group: meta.group,
          parent: meta.parent || '',
          labelEn: sm ? sm.labelEn : gm.labelEn,
          labelUr: sm ? sm.labelUr : gm.labelUr,
          count: 0
        };
        scopes.push(scopeMap[key]);
      }
      scopeMap[key].count++;
    }
    return { rows: rows, scopes: scopes };
  }

  function applyOrderedIds(orderedIds, labelEn, labelUr) {
    ensureConfigs();
    var df = fmState.draftConfig.features;
    var changed = false;
    for (var i = 0; i < orderedIds.length; i++) {
      var id = orderedIds[i];
      if (df[id] && df[id].order !== i + 1) {
        changed = true;
        break;
      }
    }
    if (!changed) return false;
    pushUndo(labelEn || 'Reordered items', labelUr || 'ترتیب تبدیل کی');
    for (var j = 0; j < orderedIds.length; j++) {
      var fid = orderedIds[j];
      if (df[fid]) df[fid].order = j + 1;
    }
    return true;
  }

  function moveItemByOffset(featureId, delta) {
    var allRows = getItemsForCurrentView({ ignoreFilters: true });
    var ids = allRows.map(function (r) { return r.meta.id; });
    var idx = ids.indexOf(featureId);
    if (idx === -1) return false;
    var nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= ids.length) return false;
    var moved = ids.splice(idx, 1)[0];
    ids.splice(nextIdx, 0, moved);
    var title = F().getTitle(featureId, '', '', { config: fmState.draftConfig });
    applyOrderedIds(
      ids,
      'Moved ' + title + ' to position ' + (nextIdx + 1),
      title + ' کو نمبر ' + (nextIdx + 1) + ' پر منتقل کیا'
    );
    fmState.liveAnnouncement = T(
      title + ' moved to position ' + (nextIdx + 1) + ' of ' + ids.length,
      title + ' اب نمبر ' + (nextIdx + 1) + ' پر ہے'
    );
    rerenderHost();
    return true;
  }

  function toggleVisibility(featureId) {
    ensureConfigs();
    var entry = fmState.draftConfig.features[featureId];
    if (!entry) return;
    var title = F().getTitle(featureId, '', '', { config: fmState.draftConfig });
    var nextVis = entry.visible === false;
    pushUndo(
      (nextVis ? 'Showed ' : 'Hid ') + title,
      title + (nextVis ? ' ظاہر کیا' : ' پوشیدہ کیا')
    );
    entry.visible = nextVis;
    fmState.liveAnnouncement = T(
      title + (nextVis ? ' is now visible' : ' is now hidden'),
      title + (nextVis ? ' اب ظاہر ہے' : ' اب پوشیدہ ہے')
    );
    rerenderHost();
  }

  function loadFromServer(force) {
    if (fmState.loading) return Promise.resolve();
    if (fmState.loaded && !force) return Promise.resolve();
    var startEditSeq = fmState.localEditSeq;
    fmState.loading = true;
    fmState.error = '';

    return apiCall('/api/admin/features', { method: 'GET' }).then(function (res) {
      fmState.loading = false;
      if (res && res.ok && res.data && res.data.featureConfig) {
        var latestServer = F().normalizeConfig(res.data.featureConfig);
        var userEditedDuringFetch = !force && (
          fmState.localEditSeq !== startEditSeq ||
          fmState.undoStack.length > 0 ||
          countUnsavedChanges() > 0
        );
        fmState.serverConfig = latestServer;
        if (!userEditedDuringFetch) {
          fmState.draftConfig = F().cloneConfig(latestServer);
          fmState.undoStack = [];
          fmState.redoStack = [];
        }
        fmState.conflict = null;
        fmState.history = Array.isArray(res.data.history) ? res.data.history : [];
        fmState.loaded = true;
        F().setConfig(fmState.serverConfig, { reason: 'admin_load' });
      } else {
        fmState.error = (res && res.data && res.data.message) || T('Could not load app feature settings.', 'ایپ سہولیات کی ترتیبات لوڈ نہ ہو سکیں۔');
      }
      rerenderHost();
    });
  }

  function saveDraftToServer(opts) {
    if (fmState.saving || !fmState.draftConfig) return Promise.resolve(false);
    var forceOverwrite = Boolean(opts && opts.forceOverwrite === true);
    var baseRevision = fmState.serverConfig ? fmState.serverConfig.revision : undefined;
    fmState.saving = true;
    fmState.error = '';
    fmState.conflict = null;
    rerenderHost();

    return apiCall('/api/admin/features', {
      method: 'PUT',
      body: {
        baseRevision: baseRevision,
        forceOverwrite: forceOverwrite,
        featureConfig: fmState.draftConfig
      }
    }).then(function (res) {
      fmState.saving = false;
      if (res && res.ok && res.data && res.data.featureConfig) {
        fmState.serverConfig = F().normalizeConfig(res.data.featureConfig);
        fmState.draftConfig = F().cloneConfig(fmState.serverConfig);
        fmState.history = Array.isArray(res.data.history) ? res.data.history : fmState.history;
        fmState.undoStack = [];
        fmState.redoStack = [];
        fmState.conflict = null;
        F().setConfig(fmState.serverConfig, { reason: 'admin_save', forceNotify: true });
        if (AE() && AE().toast) {
          AE().toast(T('All feature changes saved and live now.', 'تمام تبدیلیاں محفوظ ہو گئیں اور اب لائیو ہیں۔'));
        }
        rerenderHost();
        return true;
      }

      if (res && res.status === 409 && res.data && res.data.error === 'version_conflict') {
        fmState.conflict = {
          currentRevision: res.data.currentRevision || (res.data.featureConfig && res.data.featureConfig.revision) || 0,
          featureConfig: res.data.featureConfig ? F().normalizeConfig(res.data.featureConfig) : null,
          history: Array.isArray(res.data.history) ? res.data.history : fmState.history
        };
        if (AE() && AE().toast) {
          AE().toast(T('Another Super Admin saved newer changes. Choose to reload or save yours.', 'کسی اور سپر ایڈمن نے نئی تبدیلیاں محفوظ کی ہیں۔'));
        }
        rerenderHost();
        return false;
      }

      fmState.error = (res && res.data && res.data.message) || T('Could not save changes. Please try again.', 'تبدیلیاں محفوظ نہ ہو سکیں۔ براہِ کرم دوبارہ کوشش کریں۔');
      if (AE() && AE().toast) AE().toast(fmState.error);
      rerenderHost();
      return false;
    });
  }

  function applyServerRestore(payload, successEn, successUr) {
    if (fmState.saving) return Promise.resolve(false);
    var prevDraft = F().cloneConfig(fmState.draftConfig);
    fmState.saving = true;
    fmState.error = '';
    fmState.conflict = null;
    rerenderHost();

    return apiCall('/api/admin/features', {
      method: 'POST',
      body: payload
    }).then(function (res) {
      fmState.saving = false;
      if (res && res.ok && res.data && res.data.featureConfig) {
        fmState.localEditSeq++;
        fmState.undoStack.push({
          labelEn: successEn,
          labelUr: successUr,
          config: prevDraft
        });
        fmState.redoStack = [];
        fmState.serverConfig = F().normalizeConfig(res.data.featureConfig);
        fmState.draftConfig = F().cloneConfig(fmState.serverConfig);
        fmState.history = Array.isArray(res.data.history) ? res.data.history : fmState.history;
        F().setConfig(fmState.serverConfig, { reason: 'admin_restore', forceNotify: true });
        if (AE() && AE().toast) AE().toast(T(successEn, successUr));
        rerenderHost();
        return true;
      }
      fmState.error = (res && res.data && res.data.message) || T('Could not restore defaults.', 'اصل حالت بحال نہ ہو سکی۔');
      if (AE() && AE().toast) AE().toast(fmState.error);
      rerenderHost();
      return false;
    });
  }

  function formatSimpleDate(raw) {
    if (!raw) return '';
    var d = new Date(String(raw).indexOf('T') !== -1 ? raw : (String(raw).replace(' ', 'T') + 'Z'));
    if (isNaN(d.getTime())) return String(raw);
    try {
      return d.toLocaleString(isUr() ? 'ur-PK' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (_err) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function getGroupMeta(gid) {
    var gs = F().GROUPS;
    for (var i = 0; i < gs.length; i++) {
      if (gs[i].id === gid) return gs[i];
    }
    return gs[0];
  }

  function getSubgroupMeta(sid) {
    var ss = F().SUBGROUPS;
    for (var i = 0; i < ss.length; i++) {
      if (ss[i].id === sid) return ss[i];
    }
    return ss[0];
  }

  // =========================================================================
  // RENDERING: VISUAL GUIDE, FEATURE CARDS & INTERACTIVE DRILL-DOWN PHONE
  // =========================================================================

  function renderVisualGuideHtml() {
    if (!fmState.guideOpen) return '';
    var urCls = isUr() ? ' ae-ur' : '';
    var steps = [
      {
        num: '1',
        img: 'art/admin/guide_drag_sort.webp',
        tEn: 'Drag to Reorder',
        tUr: 'کھینچ کر ترتیب بدلیں',
        dEn: 'Hold the 6 dots on any card and drag up or down, or tap the arrow buttons.',
        dUr: 'کسی بھی کارڈ کے 6 نقطوں کو پکڑ کر اوپر نیچے لے جائیں یا تیر کے بٹن دبائیں۔'
      },
      {
        num: '2',
        img: 'art/admin/guide_title_visibility.webp',
        tEn: 'Tap Phone or Edit Cards',
        tUr: 'فون پر کلک کریں یا کارڈ بدلیں',
        dEn: 'Tap any section inside the Live Preview phone to open and manage its inner options.',
        dUr: 'اندرونی حصے دیکھنے اور ترتیب بدلنے کے لیے لائیو فون میں کسی بھی حصے پر کلک کریں۔'
      },
      {
        num: '3',
        img: 'art/admin/guide_time_schedule.webp',
        tEn: 'Show Based on Time',
        tUr: 'وقت کے مطابق دکھائیں',
        dEn: 'Tap the clock icon to show a feature only in the morning, on Fridays, or on selected dates.',
        dUr: 'صبح، جمعہ یا مخصوص تاریخوں میں خودکار دکھانے کے لیے گھڑی کے آئیکن پر کلک کریں۔'
      }
    ];
    return (
      '<section class="ae-fm-guide" aria-label="' + esc(T('Quick Visual Guide', 'مختصر تصویری رہنمائی')) + '">' +
        '<div class="ae-fm-guide-head">' +
          '<div class="ae-fm-guide-title' + urCls + '">' + mi('auto_awesome', 'sm') + ' <span>' + esc(T('How It Works (3 Simple Steps)', 'استعمال کا آسان طریقہ (3 سادہ مراحل)')) + '</span></div>' +
          '<button type="button" class="ae-fm-tool-btn" id="ae-fm-guide-hide">' + mi('close', 'sm') + ' <span>' + esc(T('Hide Guide', 'رہنمائی چھپائیں')) + '</span></button>' +
        '</div>' +
        '<div class="ae-fm-guide-grid">' +
          steps.map(function (s, idx) {
            return (
              '<div class="ae-fm-guide-card">' +
                '<img class="ae-fm-guide-img" src="' + s.img + '" alt="" width="320" height="213" decoding="async"' + (idx === 0 ? ' fetchpriority="high"' : '') + '>' +
                '<div class="ae-fm-guide-step">' +
                  '<span class="ae-fm-guide-num">' + s.num + '</span>' +
                  '<div class="ae-fm-guide-copy">' +
                    '<div class="ae-fm-guide-step-title' + urCls + '">' + esc(T(s.tEn, s.tUr)) + '</div>' +
                    '<div class="ae-fm-guide-step-desc' + urCls + '">' + esc(T(s.dEn, s.dUr)) + '</div>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</section>'
    );
  }

  function renderConflictBannerHtml() {
    if (!fmState.conflict) return '';
    var urCls = isUr() ? ' ae-ur' : '';
    return (
      '<div class="ae-fm-conflict-banner" role="alert" id="ae-fm-conflict-banner">' +
        '<div class="ae-fm-conflict-copy">' +
          '<div class="ae-fm-conflict-title' + urCls + '">' + esc(T('Newer Changes Found From Another Admin', 'کسی اور سپر ایڈمن نے نئی تبدیلیاں محفوظ کی ہیں')) + '</div>' +
          '<div class="ae-fm-conflict-desc' + urCls + '">' + esc(T('Someone else saved updates while you were editing. Reload their latest version so nothing is overwritten, or save your version anyway.', 'آپ کی ترمیم کے دوران کسی اور نے نئی تبدیلیاں محفوظ کیں۔ بہتر ہے تازہ ترین حالت لوڈ کریں تاکہ کسی کی تبدیلی ضائع نہ ہو، یا اپنی تبدیلیاں محفوظ کر لیں۔')) + '</div>' +
        '</div>' +
        '<div class="ae-fm-conflict-actions">' +
          '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-fm-conflict-reload">' + mi('restart_alt', 'sm') + ' <span>' + esc(T('Load Latest Changes', 'تازہ حالت لوڈ کریں')) + '</span></button>' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-fm-conflict-force">' + esc(T('Save My Changes Anyway', 'اپنی تبدیلیاں محفوظ کریں')) + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderFeatureCardHtml(row, idx, total, canDrag, extraOpts) {
    var meta = row.meta;
    var entry = row.entry;
    var urCls = isUr() ? ' ae-ur' : '';
    var lang = isUr() ? 'ur' : 'en';
    var simDate = getSimulatedDate();
    var title = F().getTitle(meta.id, meta.titleEn, meta.titleUr, { config: fmState.draftConfig, lang: lang });
    var sub = F().getSubtitle(meta.id, meta.subEn, meta.subUr, { config: fmState.draftConfig, lang: lang });
    var desc = F().describeSchedule(entry, lang, simDate);
    var isHidden = entry.visible === false;
    var isRenamed = Boolean(entry.titleEn || entry.titleUr || entry.subEn || entry.subUr);
    var statusCls = 'is-' + desc.tone;
    var grabbed = fmState.kbdGrabId === meta.id;
    var highlighted = fmState.highlightedId === meta.id;
    var isCrossResult = Boolean(extraOpts && extraOpts.crossGroup);

    var areaTagHtml = '';
    if (isCrossResult) {
      var gm = getGroupMeta(meta.group);
      var sm = meta.group === 'subfeatures' ? getSubgroupMeta(meta.parent) : null;
      var areaLbl = sm ? T(sm.labelEn, sm.labelUr) : T(gm.labelEn, gm.labelUr);
      areaTagHtml =
        '<button type="button" class="ae-fm-area-jump' + urCls + '" data-fm-jump-group="' + esc(meta.group) + '" data-fm-jump-sub="' + esc(meta.parent || '') + '">' +
          esc(areaLbl) + ' ' + mi('chevron_right', 'sm') +
        '</button>';
    }

    var drillBtnHtml = '';
    if (!isCrossResult && meta.group === 'sections' && hasSubfeatures(meta.id)) {
      var subCnt = getSubfeatureMetas(meta.id).length;
      drillBtnHtml =
        '<button type="button" class="ae-fm-open-inner' + urCls + '" data-fm-open-inside="' + esc(meta.id) + '" aria-label="' + esc(T('Open inner options of ' + title, title + ' کے اندرونی حصے کھولیں')) + '">' +
          '<span>' + esc(T('Options (' + subCnt + ')', 'اندرونی حصے (' + subCnt + ')')) + '</span>' +
          mi('chevron_right', 'sm') +
        '</button>';
    }

    return (
      '<div class="ae-fm-card' + (isHidden ? ' is-hidden-feat' : '') + (grabbed ? ' is-kbd-grabbed' : '') + (highlighted ? ' is-highlighted' : '') + '" data-fm-card="' + esc(meta.id) + '" role="listitem">' +
        '<button type="button" class="ae-fm-grip" data-fm-grip="' + esc(meta.id) + '" ' +
          'aria-label="' + esc(T('Drag to reorder ' + title + '. Press Enter to move with arrow keys.', title + ' کی ترتیب بدلنے کے لیے کھینچیں')) + '" ' +
          'title="' + esc(T('Drag to reorder', 'کھینچ کر ترتیب بدلیں')) + '"' + (canDrag ? '' : ' disabled') + '>' +
          mi('drag_indicator') +
        '</button>' +
        '<span class="ae-fm-order-num"><bdi dir="ltr">' + (idx + 1) + '</bdi></span>' +
        '<span class="ae-fm-icon-tile" aria-hidden="true">' + mi(meta.icon) + '</span>' +
        '<div class="ae-fm-card-body">' +
          '<div class="ae-fm-card-title-row">' +
            '<span class="ae-fm-card-title' + urCls + '">' + esc(title) + '</span>' +
            (isRenamed ? '<span class="ae-fm-custom-dot">' + esc(T('Edited', 'ترمیم شدہ')) + '</span>' : '') +
            areaTagHtml +
          '</div>' +
          '<div class="ae-fm-card-sub' + urCls + '">' + esc(sub) + '</div>' +
        '</div>' +
        '<span class="ae-fm-status ' + statusCls + urCls + '" title="' + esc(desc.detail) + '">' +
          esc(desc.pill) +
        '</span>' +
        '<div class="ae-fm-card-controls">' +
          drillBtnHtml +
          '<div class="ae-fm-move-pair">' +
            '<button type="button" class="ae-fm-icon-act" data-fm-up="' + esc(meta.id) + '" aria-label="' + esc(T('Move ' + title + ' up', 'اوپر لے جائیں')) + '" title="' + esc(T('Move up', 'اوپر')) + '"' + (idx === 0 || !canDrag ? ' disabled' : '') + '>' + mi('arrow_upward', 'sm') + '</button>' +
            '<button type="button" class="ae-fm-icon-act" data-fm-down="' + esc(meta.id) + '" aria-label="' + esc(T('Move ' + title + ' down', 'نیچے لے جائیں')) + '" title="' + esc(T('Move down', 'نیچے')) + '"' + (idx >= total - 1 || !canDrag ? ' disabled' : '') + '>' + mi('arrow_downward', 'sm') + '</button>' +
          '</div>' +
          '<button type="button" class="ae-fm-icon-act" data-fm-sched="' + esc(meta.id) + '" aria-label="' + esc(T('Set time schedule for ' + title, 'وقت مقرر کریں')) + '" title="' + esc(T('Show based on time', 'وقت کے مطابق دکھائیں')) + '">' + mi('schedule', 'sm') + '</button>' +
          '<button type="button" class="ae-fm-icon-act" data-fm-edit="' + esc(meta.id) + '" aria-label="' + esc(T('Edit ' + title, 'ترمیم کریں')) + '" title="' + esc(T('Edit name and settings', 'نام اور ترتیبات')) + '">' + mi('edit', 'sm') + '</button>' +
          '<label class="ae-switch" title="' + esc(isHidden ? T('Turn on to show in app', 'دکھانے کے لیے آن کریں') : T('Turn off to hide from app', 'چھپانے کے لیے آف کریں')) + '">' +
            '<input type="checkbox" data-fm-toggle="' + esc(meta.id) + '"' + (isHidden ? '' : ' checked') + ' aria-label="' + esc(T('Show ' + title + ' in app', title + ' دکھائیں')) + '">' +
            '<span class="ae-switch-track"></span>' +
          '</label>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPhoneScreenContentHtml(simDate) {
    var urCls = isUr() ? ' ae-ur' : '';
    var lang = isUr() ? 'ur' : 'en';
    var evalOpts = { config: fmState.draftConfig, now: simDate, ignoreAudience: true };
    var cat = F().CATALOG;

    // 1. MODULE INNER OPTIONS SCREEN (e.g., inside Naqshbandi Ma'mulat, Zikr, Quran, Salat, Duas, Masaail)
    if (fmState.previewScreen === 'module' && hasSubfeatures(fmState.previewModuleId)) {
      var modId = fmState.previewModuleId;
      var modMeta = F().BY_ID[modId];
      var modEntry = fmState.draftConfig.features[modId] || F().defaultEntry(modMeta);
      var modTitle = F().getTitle(modId, modMeta.titleEn, modMeta.titleUr, { config: fmState.draftConfig, lang: lang });
      var parentVisibleNow = F().isVisible(modId, evalOpts);
      var subMetas = getSubfeatureMetas(modId);
      var visibleSubs = F().applyList(subMetas, 'id', Object.assign({}, evalOpts, { skipParent: true }));

      var parentNoticeHtml = '';
      if (!parentVisibleNow) {
        var manuallyHidden = modEntry.visible === false;
        parentNoticeHtml =
          '<div class="ae-fm-phone-alert' + urCls + '">' +
            '<span>' + esc(manuallyHidden
              ? T('This section is hidden on Home right now.', 'یہ حصہ اس وقت ہوم اسکرین پر پوشیدہ ہے۔')
              : T('Hidden at this preview time by schedule.', 'اس وقت کے جدول کے مطابق یہ حصہ پوشیدہ ہے۔')) +
            '</span>' +
            (manuallyHidden
              ? '<button type="button" class="ae-fm-phone-mini-btn" data-fm-phone-unhide-parent="' + esc(modId) + '">' + esc(T('Show', 'ظاہر کریں')) + '</button>'
              : '<button type="button" class="ae-fm-phone-mini-btn" data-fm-phone-edit-parent="' + esc(modId) + '">' + esc(T('Time', 'وقت')) + '</button>') +
          '</div>';
      }

      var subGridHtml = visibleSubs.length
        ? '<div class="ae-fm-phone-grid' + (parentVisibleNow ? '' : ' is-parent-dim') + '">' +
            visibleSubs.map(function (s, idx) {
              var st = F().getTitle(s.id, s.titleEn, s.titleUr, { config: fmState.draftConfig, lang: lang });
              var ssub = F().getSubtitle(s.id, s.subEn, s.subUr, { config: fmState.draftConfig, lang: lang });
              var spanFull = (visibleSubs.length % 2 === 1 && idx === visibleSubs.length - 1);
              return (
                '<button type="button" class="ae-fm-phone-tile is-inner' + (spanFull ? ' is-span-full' : '') + (fmState.highlightedId === s.id ? ' is-selected' : '') + '" data-fm-phone-inner="' + esc(s.id) + '" aria-label="' + esc(T('Edit ' + st, st + ' میں ترمیم کریں')) + '">' +
                  '<span class="ae-fm-phone-tile-ico" aria-hidden="true">' + mi(s.icon, 'sm') + '</span>' +
                  '<span class="ae-fm-phone-tile-text">' +
                    '<span class="ae-fm-phone-tile-name' + urCls + '">' + esc(st) + '</span>' +
                    (ssub ? '<span class="ae-fm-phone-tile-sub' + urCls + '">' + esc(ssub) + '</span>' : '') +
                  '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>'
        : '<div class="ae-fm-phone-empty' + urCls + '">' +
            '<div>' + esc(T('All options inside ' + modTitle + ' are hidden at this time.', modTitle + ' کے تمام اندرونی حصے اس وقت پوشیدہ ہیں۔')) + '</div>' +
            '<button type="button" class="ae-fm-phone-mini-btn" data-fm-phone-restore-sub="' + esc(modId) + '">' + esc(T('Restore Defaults', 'اصل حالت بحال کریں')) + '</button>' +
          '</div>';

      return {
        badgeText: T(visibleSubs.length + ' of ' + subMetas.length + ' shown', visibleSubs.length + ' از ' + subMetas.length + ' ظاہر'),
        hintText: T('Tap any inner option on the phone to edit it, or drag cards on the left to sort.', 'اندرونی حصے میں ترمیم کے لیے فون پر کلک کریں، یا بائیں جانب کارڈ کھینچ کر ترتیب بدلیں۔'),
        screenHtml:
          '<div class="ae-fm-phone-subbar">' +
            '<button type="button" class="ae-fm-phone-back" data-fm-phone-back="1" aria-label="' + esc(T('Back to Home preview', 'ہوم پیش نظارہ پر واپس جائیں')) + '">' +
              mi('arrow_back', 'sm') + ' <span>' + esc(T('Back', 'واپس')) + '</span>' +
            '</button>' +
            '<span class="ae-fm-phone-subtitle' + urCls + '">' + esc(modTitle) + '</span>' +
            '<button type="button" class="ae-fm-phone-edit-head" data-fm-phone-edit-parent="' + esc(modId) + '" aria-label="' + esc(T('Edit ' + modTitle + ' section', modTitle + ' میں ترمیم کریں')) + '">' +
              mi('edit', 'sm') +
            '</button>' +
          '</div>' +
          parentNoticeHtml +
          subGridHtml
      };
    }

    // 2. STANDALONE SECTION SCREEN (Bayanaat, Announcements, Digital Hundi)
    if (fmState.previewScreen === 'section' && fmState.previewModuleId && F().BY_ID[fmState.previewModuleId]) {
      var secId = fmState.previewModuleId;
      var secMeta = F().BY_ID[secId];
      var secEntry = fmState.draftConfig.features[secId] || F().defaultEntry(secMeta);
      var secTitle = F().getTitle(secId, secMeta.titleEn, secMeta.titleUr, { config: fmState.draftConfig, lang: lang });
      var secSub = F().getSubtitle(secId, secMeta.subEn, secMeta.subUr, { config: fmState.draftConfig, lang: lang });
      var secDesc = F().describeSchedule(secEntry, lang, simDate);

      return {
        badgeText: secDesc.pill,
        hintText: T('This section opens directly without inner tiles. Tap below to rename or schedule it.', 'اس حصے کے اندر ذیلی کارڈز نہیں ہیں۔ نام یا وقت بدلنے کے لیے نیچے کلک کریں۔'),
        screenHtml:
          '<div class="ae-fm-phone-subbar">' +
            '<button type="button" class="ae-fm-phone-back" data-fm-phone-back="1" aria-label="' + esc(T('Back to Home preview', 'ہوم پیش نظارہ پر واپس جائیں')) + '">' +
              mi('arrow_back', 'sm') + ' <span>' + esc(T('Back', 'واپس')) + '</span>' +
            '</button>' +
            '<span class="ae-fm-phone-subtitle' + urCls + '">' + esc(secTitle) + '</span>' +
          '</div>' +
          '<div class="ae-fm-phone-detail-card">' +
            '<span class="ae-fm-phone-detail-ico" aria-hidden="true">' + mi(secMeta.icon, 'lg') + '</span>' +
            '<div class="ae-fm-phone-detail-title' + urCls + '">' + esc(secTitle) + '</div>' +
            (secSub ? '<div class="ae-fm-phone-detail-sub' + urCls + '">' + esc(secSub) + '</div>' : '') +
            '<span class="ae-fm-status is-' + secDesc.tone + urCls + '">' + esc(secDesc.pill) + '</span>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm ae-btn-block" data-fm-phone-edit-parent="' + esc(secId) + '" style="margin-top:8px;">' +
              mi('edit', 'sm') + ' <span>' + esc(T('Edit Section Settings', 'حصے کی ترتیبات بدلیں')) + '</span>' +
            '</button>' +
          '</div>'
      };
    }

    // 3. APP MENU / DRAWER SCREEN (Menu & Tools live order)
    if (fmState.previewScreen === 'menu') {
      var toolMetas = cat.filter(function (c) { return c.group === 'tools'; });
      var visibleTools = F().applyList(toolMetas, 'id', evalOpts);
      var menuListHtml = visibleTools.length
        ? '<div class="ae-fm-phone-menu-list">' +
            visibleTools.map(function (tm) {
              var tt = F().getTitle(tm.id, tm.titleEn, tm.titleUr, { config: fmState.draftConfig, lang: lang });
              return (
                '<button type="button" class="ae-fm-phone-menu-row' + (fmState.highlightedId === tm.id ? ' is-selected' : '') + '" data-fm-phone-menu-item="' + esc(tm.id) + '" aria-label="' + esc(T('Edit ' + tt, tt + ' میں ترمیم کریں')) + '">' +
                  '<span class="ae-fm-phone-tile-ico" aria-hidden="true">' + mi(tm.icon, 'sm') + '</span>' +
                  '<span class="ae-fm-phone-menu-name' + urCls + '">' + esc(tt) + '</span>' +
                  mi('edit', 'sm') +
                '</button>'
              );
            }).join('') +
          '</div>'
        : '<div class="ae-fm-phone-empty' + urCls + '">' + esc(T('All menu tools are hidden at this time.', 'اس وقت تمام مینو سہولیات پوشیدہ ہیں۔')) + '</div>';

      return {
        badgeText: T(visibleTools.length + ' of ' + toolMetas.length + ' shown', visibleTools.length + ' از ' + toolMetas.length + ' ظاہر'),
        hintText: T('Tap any menu item on the phone to edit it, or drag cards on the left to sort.', 'ترمیم کے لیے مینو آئٹم پر کلک کریں، یا بائیں جانب کارڈ کھینچ کر ترتیب بدلیں۔'),
        screenHtml:
          '<div class="ae-fm-phone-subbar">' +
            '<button type="button" class="ae-fm-phone-back" data-fm-phone-back="1" aria-label="' + esc(T('Back to Home preview', 'ہوم پیش نظارہ پر واپس جائیں')) + '">' +
              mi('arrow_back', 'sm') + ' <span>' + esc(T('Home', 'ہوم')) + '</span>' +
            '</button>' +
            '<span class="ae-fm-phone-subtitle' + urCls + '">' + esc(T('App Menu & Tools', 'ایپ مینو اور سہولیات')) + '</span>' +
          '</div>' +
          menuListHtml
      };
    }

    // 4. DEFAULT HOME SCREEN (Interactive Sections + All Visible Home Widgets)
    var secMetas = cat.filter(function (c) { return c.group === 'sections'; });
    var visibleSections = F().applyList(secMetas, 'id', evalOpts);
    var widgetMetas = cat.filter(function (c) { return c.group === 'home_widgets'; });
    var visibleWidgets = F().applyList(widgetMetas, 'id', evalOpts);
    var topIds = { home_namaz_widget: true, home_hundi_banner: true, home_ayah_crest: true };
    var topWidgets = visibleWidgets.filter(function (w) { return Boolean(topIds[w.id]); });
    var bottomWidgets = visibleWidgets.filter(function (w) { return !topIds[w.id]; });

    var showInbox = F().isVisible('inbox', evalOpts);
    var showSearch = F().isVisible('search', evalOpts);
    var showHelp = F().isVisible('help_center', evalOpts);

    function renderPhoneWidgetBtn(w) {
      var wt = F().getTitle(w.id, w.titleEn, w.titleUr, { config: fmState.draftConfig, lang: lang });
      return (
        '<button type="button" class="ae-fm-phone-widget' + (w.id === 'home_namaz_widget' ? ' is-emerald' : '') + (fmState.highlightedId === w.id ? ' is-selected' : '') + urCls + '" data-fm-phone-widget="' + esc(w.id) + '" aria-label="' + esc(T('Edit widget ' + wt, wt + ' میں ترمیم کریں')) + '">' +
          mi(w.icon, 'sm') + ' <span class="ae-fm-phone-widget-lbl">' + esc(wt) + '</span>' +
        '</button>'
      );
    }

    var gridHtml = visibleSections.length
      ? '<div class="ae-fm-phone-grid">' +
          visibleSections.map(function (s, idx) {
            var st = F().getTitle(s.id, s.titleEn, s.titleUr, { config: fmState.draftConfig, lang: lang });
            var drillable = hasSubfeatures(s.id);
            var subCnt = drillable ? getSubfeatureMetas(s.id).length : 0;
            var spanFull = (visibleSections.length % 2 === 1 && idx === visibleSections.length - 1);
            var ariaLbl = drillable
              ? T('Open ' + st + ' inner options (' + subCnt + ')', st + ' کے اندرونی حصے کھولیں')
              : T('Inspect ' + st + ' section', st + ' دیکھیں');
            return (
              '<button type="button" class="ae-fm-phone-tile' + (drillable ? ' is-drillable' : '') + (spanFull ? ' is-span-full' : '') + '" data-fm-phone-sec="' + esc(s.id) + '" aria-label="' + esc(ariaLbl) + '">' +
                '<span class="ae-fm-phone-tile-ico" aria-hidden="true">' + mi(s.icon, 'sm') + '</span>' +
                '<span class="ae-fm-phone-tile-name' + urCls + '">' + esc(st) + '</span>' +
                (drillable ? '<span class="ae-fm-phone-drill-cue" aria-hidden="true">' + subCnt + ' ' + mi('chevron_right', 'sm') + '</span>' : '') +
              '</button>'
            );
          }).join('') +
        '</div>'
      : '<div class="ae-fm-phone-empty' + urCls + '">' + esc(T('All main sections are hidden at this time.', 'اس وقت تمام مرکزی حصے پوشیدہ ہیں۔')) + '</div>';

    return {
      badgeText: T(visibleSections.length + ' of 9 shown', visibleSections.length + ' از 9 ظاہر'),
      hintText: T('Tap any section on the phone to open, sort, and edit its inner options.', 'اندرونی حصے دیکھنے، ترتیب دینے اور ترمیم کے لیے فون میں کسی بھی حصے پر کلک کریں۔'),
      screenHtml:
        '<div class="ae-fm-phone-bar">' +
          '<span class="ae-fm-phone-brand"><img src="icons/icon-192.png" alt="" width="18" height="18"> <span>' + esc(T('Al-Ehsan', 'الاحسان')) + '</span></span>' +
          '<span class="ae-fm-phone-icons" aria-hidden="true">' +
            (showInbox ? mi('mail', 'sm') : '') +
            (showSearch ? mi('search', 'sm') : '') +
            (showHelp ? mi('help', 'sm') : '') +
          '</span>' +
        '</div>' +
        topWidgets.map(renderPhoneWidgetBtn).join('') +
        gridHtml +
        bottomWidgets.map(renderPhoneWidgetBtn).join('')
    };
  }

  function renderPhonePreviewHtml() {
    ensureConfigs();
    var urCls = isUr() ? ' ae-ur' : '';
    var simDate = getSimulatedDate();
    var cat = F().CATALOG;

    var visCnt = 0;
    var schedCnt = 0;
    var hidCnt = 0;
    for (var i = 0; i < cat.length; i++) {
      var e = fmState.draftConfig.features[cat[i].id];
      if (!e || e.visible === false) hidCnt++;
      else if (e.schedule && e.schedule.enabled) schedCnt++;
      else visCnt++;
    }

    var simButtons = [
      { id: 'now', en: 'Now', ur: 'ابھی' },
      { id: 'morning', en: '7:00 AM', ur: 'صبح 7' },
      { id: 'friday', en: 'Fri 1 PM', ur: 'جمعہ 1' },
      { id: 'night', en: '9:30 PM', ur: 'رات 9:30' }
    ];

    var phoneData = renderPhoneScreenContentHtml(simDate);
    var unsaved = countUnsavedChanges();

    return (
      '<aside class="ae-fm-preview-col" aria-label="' + esc(T('Live App Preview', 'لائیو ایپ پیش نظارہ')) + '">' +
        '<div class="ae-fm-preview-head">' +
          '<div class="ae-fm-preview-title' + urCls + '">' + mi('smartphone', 'sm') + ' <span>' + esc(T('Live Preview', 'لائیو پیش نظارہ')) + '</span></div>' +
          '<span class="ae-badge ae-badge-emerald" id="ae-fm-preview-badge">' + esc(phoneData.badgeText) + '</span>' +
        '</div>' +

        '<div class="ae-fm-preview-nav" role="group" aria-label="' + esc(T('Preview Screen', 'اسکرین پیش نظارہ')) + '">' +
          '<button type="button" class="ae-fm-sim-pill' + (fmState.previewScreen === 'home' ? ' is-active' : '') + urCls + '" data-fm-phone-nav="home">' + mi('home', 'sm') + ' <span>' + esc(T('Home', 'ہوم')) + '</span></button>' +
          '<button type="button" class="ae-fm-sim-pill' + (fmState.previewScreen === 'menu' ? ' is-active' : '') + urCls + '" data-fm-phone-nav="menu">' + mi('menu', 'sm') + ' <span>' + esc(T('Menu', 'مینو')) + '</span></button>' +
        '</div>' +

        '<div>' +
          '<div class="ae-admin-field-hint' + urCls + '" style="margin-bottom:5px;">' + esc(T('Check how the app looks at different times:', 'مختلف اوقات میں ایپ کی جھلک دیکھیں:')) + '</div>' +
          '<div class="ae-fm-sim-pills" role="group" aria-label="' + esc(T('Preview Time', 'وقت کا پیش نظارہ')) + '">' +
            simButtons.map(function (sb) {
              return '<button type="button" class="ae-fm-sim-pill' + (fmState.simMode === sb.id ? ' is-active' : '') + urCls + '" data-fm-sim="' + sb.id + '">' + esc(T(sb.en, sb.ur)) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="ae-fm-phone-hint' + urCls + '">' + esc(phoneData.hintText) + '</div>' +

        '<div class="ae-fm-phone-frame" id="ae-fm-phone-frame" data-preview-screen="' + esc(fmState.previewScreen) + '">' +
          '<div class="ae-fm-phone-notch" aria-hidden="true"></div>' +
          '<div class="ae-fm-phone-screen" id="ae-fm-phone-screen">' +
            phoneData.screenHtml +
          '</div>' +
        '</div>' +

        '<div class="ae-fm-preview-stats">' +
          '<div class="ae-fm-pstat"><div class="ae-fm-pstat-num">' + visCnt + '</div><div class="ae-fm-pstat-lbl' + urCls + '">' + esc(T('Visible', 'ظاہر')) + '</div></div>' +
          '<div class="ae-fm-pstat"><div class="ae-fm-pstat-num" style="color:var(--accent);">' + schedCnt + '</div><div class="ae-fm-pstat-lbl' + urCls + '">' + esc(T('Scheduled', 'مقررہ وقت')) + '</div></div>' +
          '<div class="ae-fm-pstat"><div class="ae-fm-pstat-num" style="color:var(--text-muted);">' + hidCnt + '</div><div class="ae-fm-pstat-lbl' + urCls + '">' + esc(T('Hidden', 'پوشیدہ')) + '</div></div>' +
        '</div>' +

        '<button type="button" class="ae-btn ae-btn-emerald ae-btn-block" id="ae-fm-preview-save"' + (unsaved === 0 || fmState.saving ? ' disabled' : '') + '>' +
          mi('check', 'sm') + ' <span>' + esc(fmState.saving ? T('Saving...', 'محفوظ ہو رہا ہے...') : (unsaved > 0 ? T('Save Changes (' + unsaved + ')', 'تبدیلیاں محفوظ کریں (' + unsaved + ')') : T('All Changes Saved', 'تمام تبدیلیاں محفوظ ہیں'))) + '</span>' +
        '</button>' +
      '</aside>'
    );
  }

  function renderHtml() {
    if (!F()) {
      return '<div class="ae-admin-panel"><div class="ae-admin-empty">' + esc(T('Feature controls are loading...', 'ایپ سہولیات لوڈ ہو رہی ہیں...')) + '</div></div>';
    }
    ensureConfigs();
    var urCls = isUr() ? ' ae-ur' : '';
    var unsaved = countUnsavedChanges();
    var briefChange = unsaved > 0 ? describeDraftChangesBrief() : '';
    var canDrag = !fmState.searchQuery.trim() && fmState.statusFilter === 'all';
    var items = getItemsForCurrentView({ ignoreFilters: false });
    var cross = fmState.searchQuery.trim() ? getCrossGroupSearchMatches() : { rows: [], scopes: [] };
    var showCrossInline = !items.length && cross.rows.length > 0;
    var curGroup = getGroupMeta(fmState.activeGroup);
    var curSub = fmState.activeGroup === 'subfeatures' ? getSubgroupMeta(fmState.activeSubgroup) : null;

    var scopeModCount = curSub
      ? F().countModifiedInScope(fmState.draftConfig, { scope: 'subgroup', parent: curSub.id })
      : F().countModifiedInScope(fmState.draftConfig, { scope: 'group', group: curGroup.id });

    var allSectionsHidden = F().CATALOG.filter(function (c) { return c.group === 'sections'; }).every(function (c) {
      return fmState.draftConfig.features[c.id] && fmState.draftConfig.features[c.id].visible === false;
    });

    var groupsHtml = F().GROUPS.map(function (g) {
      var cnt = F().CATALOG.filter(function (c) { return c.group === g.id; }).length;
      var active = fmState.activeGroup === g.id;
      return (
        '<button type="button" class="ae-fm-group-btn' + (active ? ' is-active' : '') + '" data-fm-group="' + g.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<span class="ae-fm-group-ico">' + mi(g.icon) + '</span>' +
          '<span class="ae-fm-group-copy">' +
            '<span class="ae-fm-group-name' + urCls + '">' + esc(T(g.labelEn, g.labelUr)) + '</span>' +
            '<span class="ae-fm-group-count' + urCls + '">' + esc(T(cnt + ' items', cnt + ' حصے')) + '</span>' +
          '</span>' +
        '</button>'
      );
    }).join('');

    var subgroupsHtml = '';
    if (fmState.activeGroup === 'subfeatures') {
      subgroupsHtml =
        '<div class="ae-fm-subgroups" role="tablist" aria-label="' + esc(T('Choose Module', 'حصہ منتخب کریں')) + '">' +
          F().SUBGROUPS.map(function (sg) {
            var active = fmState.activeSubgroup === sg.id;
            return '<button type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" class="ae-fm-sub-pill' + (active ? ' is-active' : '') + urCls + '" data-fm-sub="' + sg.id + '">' + esc(T(sg.labelEn, sg.labelUr)) + '</button>';
          }).join('') +
        '</div>';
    }

    var statusFilters = [
      { id: 'all', en: 'All', ur: 'سب' },
      { id: 'visible', en: 'Visible', ur: 'ظاہر' },
      { id: 'scheduled', en: 'Scheduled', ur: 'مقررہ وقت' },
      { id: 'hidden', en: 'Hidden', ur: 'پوشیدہ' }
    ];

    var crossHintHtml = '';
    if (items.length > 0 && cross.scopes.length > 0) {
      crossHintHtml =
        '<div class="ae-fm-cross-strip">' +
          '<span class="ae-admin-field-hint' + urCls + '">' + esc(T('Also found in:', 'دیگر حصوں میں بھی ملا:')) + '</span>' +
          cross.scopes.map(function (sc) {
            return '<button type="button" class="ae-fm-area-jump' + urCls + '" data-fm-jump-group="' + esc(sc.group) + '" data-fm-jump-sub="' + esc(sc.parent) + '">' + esc(T(sc.labelEn, sc.labelUr)) + ' (' + sc.count + ')</button>';
          }).join('') +
        '</div>';
    }

    var listHtml = '';
    if (showCrossInline) {
      listHtml =
        '<div class="ae-fm-cross-banner' + urCls + '">' +
          esc(T('Showing ' + cross.rows.length + ' match' + (cross.rows.length > 1 ? 'es' : '') + ' found across all app areas:', 'پوری ایپ کے دیگر حصوں میں ' + cross.rows.length + ' نتائج ملے:')) +
        '</div>' +
        '<div class="ae-fm-list" id="ae-fm-sortable-list" role="list">' +
          cross.rows.map(function (row, idx) {
            return renderFeatureCardHtml(row, idx, cross.rows.length, false, { crossGroup: true });
          }).join('') +
        '</div>';
    } else if (!items.length) {
      listHtml = '<div class="ae-admin-empty">' + esc(T('No features match this filter.', 'اس فلٹر کے مطابق کوئی حصہ نہیں ملا۔')) + '</div>';
    } else {
      listHtml =
        '<div class="ae-fm-list" id="ae-fm-sortable-list" role="list">' +
          items.map(function (row, idx) {
            return renderFeatureCardHtml(row, idx, items.length, canDrag);
          }).join('') +
        '</div>' +
        (cross.rows.length > 0
          ? '<div class="ae-fm-cross-banner' + urCls + '" style="margin-top:8px;">' +
              esc(T('Also matching in other areas (' + cross.rows.length + '):', 'دیگر حصوں میں ملتے جلتے نتائج (' + cross.rows.length + '):')) +
            '</div>' +
            '<div class="ae-fm-list" role="list">' +
              cross.rows.map(function (row, idx) {
                return renderFeatureCardHtml(row, idx, cross.rows.length, false, { crossGroup: true });
              }).join('') +
            '</div>'
          : '');
    }

    return (
      '<div class="ae-fm-root">' +
        '<div class="ae-fm-sr-only" aria-live="polite" id="ae-fm-live-region">' + esc(fmState.liveAnnouncement) + '</div>' +

        // Calm Top Bar with Semantic H1 + Undo / Redo / History / Restore Defaults / Guide
        '<section class="ae-fm-topbar">' +
          '<div class="ae-fm-heading-group">' +
            '<h1 class="ae-fm-heading' + urCls + '">' + esc(T('Feature Manager', 'ایپ سہولیات کا انتظام')) + '</h1>' +
            '<p class="ae-fm-sub' + urCls + '">' + esc(T('Reorder, rename, hide, or schedule every section of Al-Ehsan from one place.', 'الاحسان کے ہر حصے کی ترتیب، نام، ظہور اور اوقات ایک جگہ سے ترتیب دیں۔')) + '</p>' +
          '</div>' +
          '<div class="ae-fm-top-actions">' +
            '<button type="button" class="ae-fm-tool-btn' + urCls + '" id="ae-fm-undo"' + (fmState.undoStack.length ? '' : ' disabled') + ' title="' + esc(T('Undo last change', 'آخری تبدیلی واپس لیں')) + '">' +
              mi('undo', 'sm') + ' <span>' + esc(T('Undo', 'واپس')) + (fmState.undoStack.length ? (' (' + fmState.undoStack.length + ')') : '') + '</span>' +
            '</button>' +
            '<button type="button" class="ae-fm-tool-btn' + urCls + '" id="ae-fm-redo"' + (fmState.redoStack.length ? '' : ' disabled') + ' title="' + esc(T('Redo change', 'دوبارہ لاگو کریں')) + '">' +
              mi('redo', 'sm') + ' <span>' + esc(T('Redo', 'دوبارہ')) + '</span>' +
            '</button>' +
            '<button type="button" class="ae-fm-tool-btn' + urCls + '" id="ae-fm-history-btn">' +
              mi('history', 'sm') + ' <span>' + esc(T('History', 'تاریخچہ')) + (fmState.history.length ? (' (' + fmState.history.length + ')') : '') + '</span>' +
            '</button>' +
            '<button type="button" class="ae-fm-tool-btn' + urCls + '" id="ae-fm-restore-btn">' +
              mi('restart_alt', 'sm') + ' <span>' + esc(T('Restore Defaults', 'اصل حالت بحال کریں')) + '</span>' +
            '</button>' +
            '<button type="button" class="ae-fm-tool-btn' + (fmState.guideOpen ? ' is-active' : '') + urCls + '" id="ae-fm-guide-toggle">' +
              mi('help_outline', 'sm') + ' <span>' + esc(T('Guide', 'رہنمائی')) + '</span>' +
            '</button>' +
          '</div>' +
        '</section>' +

        renderConflictBannerHtml() +
        (fmState.error ? '<div class="ae-auth-alert is-danger" role="alert">' + esc(fmState.error) + '</div>' : '') +
        (allSectionsHidden ? '<div class="ae-auth-alert is-warn" role="status">' + esc(T('Heads up: all 9 Main Sections are currently hidden. Members will see an empty Home grid until at least one is enabled.', 'توجہ: اس وقت تمام 9 مرکزی حصے پوشیدہ ہیں۔ کم از کم ایک حصہ ظاہر رکھیں۔')) + '</div>' : '') +

        renderVisualGuideHtml() +

        '<div class="ae-fm-workspace">' +
          '<div class="ae-fm-main-col">' +
            '<div class="ae-fm-groups" role="group" aria-label="' + esc(T('App Areas', 'ایپ کے حصے')) + '">' + groupsHtml + '</div>' +
            subgroupsHtml +

            '<div class="ae-fm-filter-bar">' +
              '<div class="ae-fm-search-wrap">' +
                mi('search', 'sm') +
                '<input type="search" id="ae-fm-search" class="ae-fm-search-input" value="' + esc(fmState.searchQuery) + '" placeholder="' + esc(T('Find any feature across the app...', 'کوئی بھی حصہ تلاش کریں...')) + '" aria-label="' + esc(T('Find any feature across the app', 'کوئی بھی حصہ تلاش کریں')) + '">' +
              '</div>' +
              '<div class="ae-fm-status-pills" role="group" aria-label="' + esc(T('Filter by status', 'حالت کے مطابق فلٹر')) + '">' +
                statusFilters.map(function (sf) {
                  var active = fmState.statusFilter === sf.id;
                  return '<button type="button" class="ae-fm-filter-pill' + (active ? ' is-active' : '') + urCls + '" data-fm-filter="' + sf.id + '">' + esc(T(sf.en, sf.ur)) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            crossHintHtml +

            '<div class="ae-fm-group-bar">' +
              '<div class="ae-fm-group-hint' + urCls + '">' +
                mi('drag_indicator', 'sm') + ' <span>' +
                esc(canDrag
                  ? T('Drag the 6 dots or tap arrows to change order in ' + (curSub ? curSub.labelEn : curGroup.labelEn), (curSub ? curSub.labelUr : curGroup.labelUr) + ' میں ترتیب بدلنے کے لیے 6 نقطے کھینچیں یا تیر دبائیں')
                  : T('Clear search and filter to drag and reorder', 'ترتیب بدلنے کے لیے تلاش یا فلٹر صاف کریں')) +
                '</span>' +
              '</div>' +
              (scopeModCount > 0
                ? '<button type="button" class="ae-fm-inline-restore' + urCls + '" id="ae-fm-quick-restore-scope">' +
                    mi('restart_alt', 'sm') + ' <span>' +
                    esc(curSub
                      ? T('Restore "' + curSub.labelEn + '" Defaults', '"' + curSub.labelUr + '" اصل حالت پر بحال کریں')
                      : T('Restore "' + curGroup.labelEn + '" Defaults', '"' + curGroup.labelUr + '" اصل حالت پر بحال کریں')) +
                  '</span></button>'
                : '') +
            '</div>' +

            listHtml +
          '</div>' +

          renderPhonePreviewHtml() +
        '</div>' +

        // Floating Sticky Save Bar with plain-language summary
        '<div class="ae-fm-savebar" id="ae-fm-savebar"' + (unsaved > 0 ? '' : ' hidden') + ' role="region" aria-label="' + esc(T('Unsaved Changes', 'غیر محفوظ تبدیلیاں')) + '">' +
          '<div class="ae-fm-savebar-msg' + urCls + '">' +
            '<span class="ae-fm-savebar-dot" aria-hidden="true"></span>' +
            '<span>' +
              esc(T(unsaved + ' unsaved change' + (unsaved > 1 ? 's' : ''), unsaved + ' غیر محفوظ تبدیلیاں')) +
              (briefChange ? (' · ' + esc(briefChange)) : '') +
            '</span>' +
          '</div>' +
          '<div class="ae-fm-savebar-btns">' +
            '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-fm-discard"' + (fmState.saving ? ' disabled' : '') + '>' + esc(T('Discard', 'منسوخ کریں')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-emerald ae-btn-sm" id="ae-fm-save"' + (fmState.saving ? ' disabled' : '') + '>' +
              mi('check', 'sm') + ' <span>' + esc(fmState.saving ? T('Saving...', 'محفوظ ہو رہا ہے...') : T('Save Changes', 'تبدیلیاں محفوظ کریں')) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // =========================================================================
  // EDIT FEATURE & TIME SCHEDULE SHEET (PRE-FILLED EDITABLE TEXT, ZERO JARGON)
  // =========================================================================
  function openFeatureEditorSheet(featureId, focusSchedule) {
    ensureConfigs();
    var meta = F().BY_ID[featureId];
    var orig = fmState.draftConfig.features[featureId];
    if (!meta || !orig) return;

    var working = JSON.parse(JSON.stringify(orig));
    var urCls = isUr() ? ' ae-ur' : '';

    var sheetTitle = T('Edit: ' + (orig.titleEn || meta.titleEn), 'ترمیم: ' + (orig.titleUr || meta.titleUr));

    function buildSheetBody() {
      var sched = working.schedule || F().defaultSchedule(fmState.draftConfig.defaultTimezone);
      var liveDesc = F().describeSchedule(working, isUr() ? 'ur' : 'en', new Date());
      var tzOpts = F().TIMEZONES.map(function (tz) {
        return '<option value="' + esc(tz.value) + '"' + (sched.timezone === tz.value ? ' selected' : '') + '>' + esc(T(tz.labelEn, tz.labelUr)) + '</option>';
      }).join('');
      var dayNames = isUr() ? F().DAY_NAMES_UR : F().DAY_NAMES_EN;

      // Pre-fill real editable values so Super Admin can tweak a word without retyping!
      var valTitleEn = working.titleEn || meta.titleEn || '';
      var valTitleUr = working.titleUr || meta.titleUr || '';
      var valSubEn = working.subEn || meta.subEn || '';
      var valSubUr = working.subUr || meta.subUr || '';

      return (
        '<div id="ae-fm-edit-root">' +
          // 1. Display Name & Subtitle (Pre-filled real editable text!)
          '<div class="ae-fm-sheet-sec">' +
            '<div class="ae-fm-sheet-sec-title' + urCls + '">' +
              '<span>' + esc(T('1. Name & Subtitle', '1. نام اور ذیلی عنوان')) + '</span>' +
              '<button type="button" class="ae-fm-inline-restore" id="ae-fme-reset-text" style="padding:4px 8px;">' + esc(T('Use Default Name', 'اصل نام بحال کریں')) + '</button>' +
            '</div>' +
            '<div class="ae-fm-form-grid2">' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-ten">' + esc(T('Title (English)', 'عنوان (انگریزی)')) + '</label>' +
                '<input id="ae-fme-ten" class="ae-input ae-fm-text-inp" type="text" maxlength="80" value="' + esc(valTitleEn) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-tur">' + esc(T('Title (Urdu)', 'عنوان (اردو)')) + '</label>' +
                '<input id="ae-fme-tur" class="ae-input ae-fm-text-inp ae-ur" dir="rtl" type="text" maxlength="100" value="' + esc(valTitleUr) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-sen">' + esc(T('Subtitle (English)', 'ذیلی عبارت (انگریزی)')) + '</label>' +
                '<input id="ae-fme-sen" class="ae-input ae-fm-text-inp" type="text" maxlength="120" value="' + esc(valSubEn) + '"></div>' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-sur">' + esc(T('Subtitle (Urdu)', 'ذیلی عبارت (اردو)')) + '</label>' +
                '<input id="ae-fme-sur" class="ae-input ae-fm-text-inp ae-ur" dir="rtl" type="text" maxlength="140" value="' + esc(valSubUr) + '"></div>' +
            '</div>' +
            '<div class="ae-admin-field-hint' + urCls + '">' + esc(T('Edit any text directly above, or tap Use Default Name to restore the original wording.', 'اوپر موجود عبارت میں براہِ راست ترمیم کریں، یا اصل نام واپس لانے کے لیے بٹن دبائیں۔')) + '</div>' +
          '</div>' +

          // 2. Visibility & Who Can See It
          '<div class="ae-fm-sheet-sec">' +
            '<div class="ae-fm-sheet-sec-title' + urCls + '"><span>' + esc(T('2. Visibility & Access', '2. ظہور اور رسائی')) + '</span></div>' +
            '<label class="ae-adm-switch-card" for="ae-fme-vis">' +
              '<span class="ae-adm-switch-copy">' +
                '<span class="ae-adm-switch-title' + urCls + '">' + esc(T('Show in App', 'ایپ میں دکھائیں')) + '</span>' +
                '<span class="ae-adm-switch-desc' + urCls + '">' + esc(T('Turn off to immediately hide this feature from everyone.', 'فوری طور پر سب سے چھپانے کے لیے اسے بند کر دیں۔')) + '</span>' +
              '</span>' +
              '<span class="ae-switch"><input id="ae-fme-vis" type="checkbox"' + (working.visible !== false ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
            '</label>' +
            '<div class="ae-form-field">' +
              '<label class="ae-label" for="ae-fme-aud">' + esc(T('Who Can See It', 'کون دیکھ سکتا ہے')) + '</label>' +
              '<select id="ae-fme-aud" class="ae-select">' +
                '<option value="all"' + (working.audience === 'all' ? ' selected' : '') + '>' + esc(T('Everyone (All Members)', 'تمام صارفین')) + '</option>' +
                '<option value="mashaikh"' + (working.audience === 'mashaikh' ? ' selected' : '') + '>' + esc(T('Mashaikh & Guides Only', 'صرف مشائخ اور رہنما')) + '</option>' +
                '<option value="admin"' + (working.audience === 'admin' ? ' selected' : '') + '>' + esc(T('Admins Only', 'صرف ایڈمنز')) + '</option>' +
              '</select>' +
            '</div>' +
          '</div>' +

          // 3. Show Based on Time
          '<div class="ae-fm-sheet-sec" id="ae-fme-sched-sec">' +
            '<div class="ae-fm-sheet-sec-title' + urCls + '"><span>' + esc(T('3. Show Based on Time', '3. وقت کے مطابق دکھائیں')) + '</span></div>' +
            '<label class="ae-adm-switch-card" for="ae-fme-sched-on">' +
              '<span class="ae-adm-switch-copy">' +
                '<span class="ae-adm-switch-title' + urCls + '">' + esc(T('Use a Time Schedule', 'مقررہ وقت استعمال کریں')) + '</span>' +
                '<span class="ae-adm-switch-desc' + urCls + '">' + esc(T('Automatically show or hide this feature by time of day, weekday, or dates.', 'دن کے اوقات، ہفتے کے دن یا مخصوص تاریخوں کے مطابق خودکار دکھائیں یا چھپائیں۔')) + '</span>' +
              '</span>' +
              '<span class="ae-switch"><input id="ae-fme-sched-on" type="checkbox"' + (sched.enabled ? ' checked' : '') + '><span class="ae-switch-track"></span></span>' +
            '</label>' +

            '<div id="ae-fme-sched-fields"' + (sched.enabled ? '' : ' hidden') + ' style="display:flex;flex-direction:column;gap:10px;">' +
              '<div>' +
                '<div class="ae-admin-field-hint' + urCls + '" style="margin-bottom:6px;">' + esc(T('Quick Presets (1 Tap):', 'فوری انتخاب (ایک کلک):')) + '</div>' +
                '<div class="ae-fm-presets">' +
                  '<button type="button" class="ae-fm-preset-btn" data-fme-preset="morning">' + esc(T('Morning (5 AM - 12 PM)', 'صبح (5 تا 12)')) + '</button>' +
                  '<button type="button" class="ae-fm-preset-btn" data-fme-preset="evening">' + esc(T('Evening (5 PM - 11 PM)', 'شام (5 تا 11)')) + '</button>' +
                  '<button type="button" class="ae-fm-preset-btn" data-fme-preset="night">' + esc(T('Night (8 PM - 4 AM)', 'رات (8 تا 4)')) + '</button>' +
                  '<button type="button" class="ae-fm-preset-btn" data-fme-preset="friday">' + esc(T('Fridays Only', 'صرف جمعہ')) + '</button>' +
                  '<button type="button" class="ae-fm-preset-btn" data-fme-preset="alldays">' + esc(T('Every Day', 'ہر روز')) + '</button>' +
                '</div>' +
              '</div>' +

              '<div class="ae-fm-form-grid2">' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-mode">' + esc(T('Schedule Action', 'وقت کا اصول')) + '</label>' +
                  '<select id="ae-fme-mode" class="ae-select">' +
                    '<option value="show_during"' + (sched.mode !== 'hide_during' ? ' selected' : '') + '>' + esc(T('Show ONLY during this time', 'صرف اس وقت دکھائیں')) + '</option>' +
                    '<option value="hide_during"' + (sched.mode === 'hide_during' ? ' selected' : '') + '>' + esc(T('Hide during this time', 'اس وقت چھپائیں')) + '</option>' +
                  '</select></div>' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-tz">' + esc(T('Time Zone', 'ٹائم زون')) + '</label>' +
                  '<select id="ae-fme-tz" class="ae-select">' + tzOpts + '</select></div>' +
              '</div>' +

              '<div>' +
                '<div class="ae-label" style="margin-bottom:6px;">' + esc(T('Days of the Week', 'ہفتے کے دن')) + '</div>' +
                '<div class="ae-fm-days">' +
                  dayNames.map(function (dn, di) {
                    var on = (sched.daysOfWeek || []).indexOf(di) !== -1;
                    return '<button type="button" class="ae-fm-day-btn' + (on ? ' is-on' : '') + '" data-fme-day="' + di + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(dn) + '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +

              '<div class="ae-fm-form-grid2">' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-dstart">' + esc(T('Daily Start Time (Optional)', 'روزانہ شروع وقت (اختیاری)')) + '</label>' +
                  '<input id="ae-fme-dstart" class="ae-input" type="time" value="' + esc(sched.dailyStart || '') + '"></div>' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-dend">' + esc(T('Daily End Time (Optional)', 'روزانہ اختتام وقت (اختیاری)')) + '</label>' +
                  '<input id="ae-fme-dend" class="ae-input" type="time" value="' + esc(sched.dailyEnd || '') + '"></div>' +
              '</div>' +

              '<div class="ae-fm-form-grid2">' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-sdate">' + esc(T('Start Date & Time (Optional)', 'شروع تاریخ اور وقت (اختیاری)')) + '</label>' +
                  '<input id="ae-fme-sdate" class="ae-input" type="datetime-local" value="' + esc(sched.startAt || '') + '"></div>' +
                '<div class="ae-form-field"><label class="ae-label" for="ae-fme-edate">' + esc(T('End Date & Time (Optional)', 'اختتام تاریخ اور وقت (اختیاری)')) + '</label>' +
                  '<input id="ae-fme-edate" class="ae-input" type="datetime-local" value="' + esc(sched.endAt || '') + '"></div>' +
              '</div>' +

              '<div class="ae-fm-sched-live" id="ae-fme-live-summary">' + mi('schedule', 'sm') + ' <span>' + esc(liveDesc.detail) + '</span></div>' +
            '</div>' +
          '</div>' +

          // 4. Optional Calm Notice Message
          '<details class="ae-fm-sheet-sec" style="cursor:default;">' +
            '<summary class="ae-fm-sheet-sec-title' + urCls + '" style="cursor:pointer;"><span>' + esc(T('Optional Message When Hidden', 'پوشیدہ ہونے پر اختیاری پیغام')) + '</span></summary>' +
            '<div class="ae-fm-form-grid2" style="margin-top:10px;">' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-nen">' + esc(T('Message (English)', 'پیغام (انگریزی)')) + '</label>' +
                '<input id="ae-fme-nen" class="ae-input ae-fm-text-inp" type="text" maxlength="200" value="' + esc(working.noticeEn || 'This section is not available right now.') + '"></div>' +
              '<div class="ae-form-field"><label class="ae-label" for="ae-fme-nur">' + esc(T('Message (Urdu)', 'پیغام (اردو)')) + '</label>' +
                '<input id="ae-fme-nur" class="ae-input ae-fm-text-inp ae-ur" dir="rtl" type="text" maxlength="240" value="' + esc(working.noticeUr || 'یہ حصہ اس وقت دستیاب نہیں ہے۔') + '"></div>' +
            '</div>' +
          '</details>' +

          '<div class="ae-auth-alert is-danger" id="ae-fme-err" hidden></div>' +

          '<div class="ae-admin-sheet-actions">' +
            '<button type="button" class="ae-btn ae-btn-outline" id="ae-fme-reset-one">' + mi('restart_alt', 'sm') + ' <span>' + esc(T('Reset This Feature', 'اصل حالت')) + '</span></button>' +
            '<button type="button" class="ae-btn ae-btn-ghost" id="ae-fme-cancel">' + esc(T('Cancel', 'منسوخ')) + '</button>' +
            '<button type="button" class="ae-btn ae-btn-emerald" id="ae-fme-apply">' + mi('check', 'sm') + ' <span>' + esc(T('Apply Changes', 'تبدیلیاں لاگو کریں')) + '</span></button>' +
          '</div>' +
        '</div>'
      );
    }

    AE().openSheet(sheetTitle, buildSheetBody(), function (body) {
      var DEF_NOTICE_EN = 'This section is not available right now.';
      var DEF_NOTICE_UR = 'یہ حصہ اس وقت دستیاب نہیں ہے۔';

      function readOverride(id, defaultVal) {
        var el = body.querySelector('#' + id);
        var val = (el && el.value || '').trim();
        if (!val || val === (defaultVal || '')) return '';
        return val;
      }

      function syncFromInputs() {
        var g = function (id) { return body.querySelector('#' + id); };
        working.titleEn = readOverride('ae-fme-ten', meta.titleEn);
        working.titleUr = readOverride('ae-fme-tur', meta.titleUr);
        working.subEn = readOverride('ae-fme-sen', meta.subEn);
        working.subUr = readOverride('ae-fme-sur', meta.subUr);
        working.visible = Boolean(g('ae-fme-vis') && g('ae-fme-vis').checked);
        working.audience = (g('ae-fme-aud') && g('ae-fme-aud').value) || 'all';
        working.noticeEn = readOverride('ae-fme-nen', DEF_NOTICE_EN);
        working.noticeUr = readOverride('ae-fme-nur', DEF_NOTICE_UR);
        var s = working.schedule || F().defaultSchedule(fmState.draftConfig.defaultTimezone);
        s.enabled = Boolean(g('ae-fme-sched-on') && g('ae-fme-sched-on').checked);
        s.mode = (g('ae-fme-mode') && g('ae-fme-mode').value) === 'hide_during' ? 'hide_during' : 'show_during';
        s.timezone = (g('ae-fme-tz') && g('ae-fme-tz').value) || F().DEFAULT_TIMEZONE;
        s.dailyStart = (g('ae-fme-dstart') && g('ae-fme-dstart').value || '').trim();
        s.dailyEnd = (g('ae-fme-dend') && g('ae-fme-dend').value || '').trim();
        s.startAt = (g('ae-fme-sdate') && g('ae-fme-sdate').value || '').trim().slice(0, 16);
        s.endAt = (g('ae-fme-edate') && g('ae-fme-edate').value || '').trim().slice(0, 16);
        working.schedule = s;
      }

      function refreshLiveSummary() {
        syncFromInputs();
        var fieldsWrap = body.querySelector('#ae-fme-sched-fields');
        if (fieldsWrap) fieldsWrap.hidden = !working.schedule.enabled;
        var sumEl = body.querySelector('#ae-fme-live-summary');
        if (sumEl) {
          var d = F().describeSchedule(working, isUr() ? 'ur' : 'en', new Date());
          sumEl.innerHTML = mi('schedule', 'sm') + ' <span>' + esc(d.detail) + '</span>';
        }
      }

      function syncDayButtons() {
        var days = (working.schedule && working.schedule.daysOfWeek) || [];
        body.querySelectorAll('[data-fme-day]').forEach(function (b) {
          var di = parseInt(b.getAttribute('data-fme-day'), 10);
          var on = days.indexOf(di) !== -1;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }

      var editRoot = body.querySelector('#ae-fm-edit-root') || body;
      editRoot.addEventListener('input', refreshLiveSummary);
      editRoot.addEventListener('change', refreshLiveSummary);

      body.querySelectorAll('[data-fme-day]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var di = parseInt(btn.getAttribute('data-fme-day'), 10);
          var days = (working.schedule.daysOfWeek || []).slice();
          var pos = days.indexOf(di);
          if (pos !== -1) {
            if (days.length > 1) days.splice(pos, 1);
          } else {
            days.push(di);
            days.sort(function (a, b) { return a - b; });
          }
          working.schedule.daysOfWeek = days;
          syncDayButtons();
          refreshLiveSummary();
        });
      });

      body.querySelectorAll('[data-fme-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = btn.getAttribute('data-fme-preset');
          var dStart = body.querySelector('#ae-fme-dstart');
          var dEnd = body.querySelector('#ae-fme-dend');
          var modeEl = body.querySelector('#ae-fme-mode');
          if (modeEl) modeEl.value = 'show_during';
          if (p === 'morning') {
            if (dStart) dStart.value = '05:00';
            if (dEnd) dEnd.value = '12:00';
            working.schedule.daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
          } else if (p === 'evening') {
            if (dStart) dStart.value = '17:00';
            if (dEnd) dEnd.value = '23:00';
            working.schedule.daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
          } else if (p === 'night') {
            if (dStart) dStart.value = '20:00';
            if (dEnd) dEnd.value = '04:00';
            working.schedule.daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
          } else if (p === 'friday') {
            working.schedule.daysOfWeek = [5];
          } else if (p === 'alldays') {
            working.schedule.daysOfWeek = [0, 1, 2, 3, 4, 5, 6];
            if (dStart) dStart.value = '';
            if (dEnd) dEnd.value = '';
          }
          syncDayButtons();
          refreshLiveSummary();
        });
      });

      var resetTxt = body.querySelector('#ae-fme-reset-text');
      if (resetTxt) {
        resetTxt.addEventListener('click', function () {
          var defaults = {
            'ae-fme-ten': meta.titleEn || '',
            'ae-fme-tur': meta.titleUr || '',
            'ae-fme-sen': meta.subEn || '',
            'ae-fme-sur': meta.subUr || ''
          };
          Object.keys(defaults).forEach(function (id) {
            var el = body.querySelector('#' + id);
            if (el) el.value = defaults[id];
          });
          refreshLiveSummary();
        });
      }

      var resetOne = body.querySelector('#ae-fme-reset-one');
      if (resetOne) {
        resetOne.addEventListener('click', function () {
          pushUndo('Reset ' + meta.titleEn + ' to default', meta.titleUr + ' اصل حالت پر بحال کیا');
          fmState.draftConfig.features[featureId] = F().defaultEntry(meta);
          AE().closeSheet();
          if (AE().toast) AE().toast(T(meta.titleEn + ' reset to default (click Save Changes to publish).', meta.titleUr + ' اصل حالت پر آ گیا۔'));
          rerenderHost();
        });
      }

      var cancelBtn = body.querySelector('#ae-fme-cancel');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { AE().closeSheet(); });

      var applyBtn = body.querySelector('#ae-fme-apply');
      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          syncFromInputs();
          var errBox = body.querySelector('#ae-fme-err');
          function showErr(msg) {
            if (errBox) { errBox.textContent = msg; errBox.hidden = false; }
          }
          if (errBox) errBox.hidden = true;

          if (working.schedule.enabled) {
            var ds = working.schedule.dailyStart;
            var de = working.schedule.dailyEnd;
            if ((ds && !de) || (!ds && de)) {
              showErr(T('Please enter both a start time and an end time, or leave both blank.', 'براہِ کرم شروع اور اختتام دونوں وقت درج کریں یا دونوں خالی چھوڑ دیں۔'));
              return;
            }
            if (working.schedule.startAt && working.schedule.endAt && working.schedule.endAt < working.schedule.startAt) {
              showErr(T('End date must be after start date.', 'اختتامی تاریخ ابتدائی تاریخ کے بعد ہونی چاہیے۔'));
              return;
            }
            if (!working.schedule.daysOfWeek || !working.schedule.daysOfWeek.length) {
              showErr(T('Please select at least one day of the week.', 'براہِ کرم ہفتے کا کم از کم ایک دن منتخب کریں۔'));
              return;
            }
          }

          var label = working.titleEn || meta.titleEn;
          pushUndo('Updated ' + label, label + ' میں ترمیم کی');
          fmState.draftConfig.features[featureId] = JSON.parse(JSON.stringify(working));
          AE().closeSheet();
          rerenderHost();
        });
      }

      if (focusSchedule) {
        var schedChk = body.querySelector('#ae-fme-sched-on');
        if (schedChk && !schedChk.checked) {
          schedChk.checked = true;
          refreshLiveSummary();
        }
        var sec = body.querySelector('#ae-fme-sched-sec');
        if (sec && typeof sec.scrollIntoView === 'function') {
          setTimeout(function () { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
        }
      }
    });
  }

  // =========================================================================
  // RESTORE DEFAULTS SHEET (SUB-GROUP + GROUP-WISE + COMPLETE FRONTEND)
  // =========================================================================
  function openRestoreDefaultsSheet() {
    ensureConfigs();
    var urCls = isUr() ? ' ae-ur' : '';
    var curGroup = getGroupMeta(fmState.activeGroup);
    var curSub = fmState.activeGroup === 'subfeatures' ? getSubgroupMeta(fmState.activeSubgroup) : null;

    var subMod = curSub ? F().countModifiedInScope(fmState.draftConfig, { scope: 'subgroup', parent: curSub.id }) : 0;
    var grpMod = F().countModifiedInScope(fmState.draftConfig, { scope: 'group', group: curGroup.id });
    var allMod = F().countModifiedInScope(fmState.draftConfig, { scope: 'all' });

    var html =
      '<p class="ae-admin-field-hint' + urCls + '" style="margin:0 0 12px;">' +
        esc(T('Choose what you want to restore to original default settings. Previous settings are kept in History so you can always go back.', 'منتخب کریں کہ آپ کون سا حصہ اصل حالت پر بحال کرنا چاہتے ہیں۔ پچھلی تمام ترتیبات تاریخچے میں محفوظ رہتی ہیں۔')) +
      '</p>';

    if (curSub) {
      html +=
        '<div class="ae-fm-choice-card">' +
          '<div class="ae-adm-switch-copy">' +
            '<div class="ae-adm-switch-title' + urCls + '">' + esc(T('Restore "' + curSub.labelEn + '" Sub-Section', '"' + curSub.labelUr + '" کا اندرونی حصہ بحال کریں')) + '</div>' +
            '<div class="ae-adm-switch-desc' + urCls + '">' + esc(T('Resets order, names, visibility, and schedules for ' + curSub.labelEn + ' only.' + (subMod ? (' (' + subMod + ' customized)') : ''), 'صرف ' + curSub.labelUr + ' کے اندرونی کارڈز اصل حالت پر واپس آئیں گے۔')) + '</div>' +
          '</div>' +
          '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-fm-do-restore-sub">' + esc(T('Restore', 'بحال کریں')) + '</button>' +
        '</div>';
    }

    html +=
      '<div class="ae-fm-choice-card">' +
        '<div class="ae-adm-switch-copy">' +
          '<div class="ae-adm-switch-title' + urCls + '">' + esc(T('Restore "' + curGroup.labelEn + '" Group', '"' + curGroup.labelUr + '" گروپ بحال کریں')) + '</div>' +
          '<div class="ae-adm-switch-desc' + urCls + '">' + esc(T('Resets all items in ' + curGroup.labelEn + ' back to original order and names.' + (grpMod ? (' (' + grpMod + ' customized)') : ''), '"' + curGroup.labelUr + '" کے تمام حصے اصل ترتیب اور نام پر واپس آئیں گے۔')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" id="ae-fm-do-restore-group">' + esc(T('Restore Group', 'گروپ بحال کریں')) + '</button>' +
      '</div>' +

      '<div class="ae-fm-choice-card is-danger">' +
        '<div class="ae-adm-switch-copy">' +
          '<div class="ae-adm-switch-title' + urCls + '">' + esc(T('Restore Complete Frontend (All ' + F().CATALOG.length + ' Features)', 'مکمل ایپ اصل حالت پر بحال کریں (تمام ' + F().CATALOG.length + ' حصے)')) + '</div>' +
          '<div class="ae-adm-switch-desc' + urCls + '">' + esc(T('Restores every section, Home widget, menu item, and module tile across the entire app.' + (allMod ? (' (' + allMod + ' customized)') : ''), 'پوری ایپ کے تمام مرکزی حصے، ہوم کارڈز، مینو اور اندرونی حصے اصل حالت پر بحال ہو جائیں گے۔')) + '</div>' +
        '</div>' +
        '<button type="button" class="ae-btn ae-btn-danger ae-btn-sm" id="ae-fm-do-restore-all">' + esc(T('Restore All', 'مکمل بحال کریں')) + '</button>' +
      '</div>' +

      '<div class="ae-fm-sheet-sec" style="margin-top:12px;">' +
        '<div class="ae-fm-sheet-sec-title' + urCls + '"><span>' + esc(T('Restore Another Group', 'کسی اور گروپ کو بحال کریں')) + '</span></div>' +
        '<div class="ae-fm-presets">' +
          F().GROUPS.map(function (g) {
            return '<button type="button" class="ae-fm-preset-btn" data-fm-restore-any-group="' + g.id + '">' + esc(T(g.labelEn, g.labelUr)) + '</button>';
          }).join('') +
        '</div>' +
      '</div>';

    AE().openSheet(T('Restore Default Settings', 'اصل ترتیبات بحال کریں'), html, function (body) {
      var subBtn = body.querySelector('#ae-fm-do-restore-sub');
      if (subBtn && curSub) {
        subBtn.addEventListener('click', function () {
          AE().closeSheet();
          applyServerRestore(
            { action: 'restore_defaults', scope: 'subgroup', parent: curSub.id },
            'Restored "' + curSub.labelEn + '" defaults.',
            '"' + curSub.labelUr + '" اصل حالت پر بحال ہو گیا۔'
          );
        });
      }

      var grpBtn = body.querySelector('#ae-fm-do-restore-group');
      if (grpBtn) {
        grpBtn.addEventListener('click', function () {
          AE().closeSheet();
          applyServerRestore(
            { action: 'restore_defaults', scope: 'group', group: curGroup.id },
            'Restored "' + curGroup.labelEn + '" group to defaults.',
            '"' + curGroup.labelUr + '" گروپ اصل حالت پر بحال ہو گیا۔'
          );
        });
      }

      body.querySelectorAll('[data-fm-restore-any-group]').forEach(function (b) {
        b.addEventListener('click', function () {
          var gid = b.getAttribute('data-fm-restore-any-group');
          var gm = getGroupMeta(gid);
          AE().closeSheet();
          applyServerRestore(
            { action: 'restore_defaults', scope: 'group', group: gid },
            'Restored "' + gm.labelEn + '" group to defaults.',
            '"' + gm.labelUr + '" گروپ اصل حالت پر بحال ہو گیا۔'
          );
        });
      });

      var allBtn = body.querySelector('#ae-fm-do-restore-all');
      if (allBtn) {
        allBtn.addEventListener('click', function () {
          AE().closeSheet();
          applyServerRestore(
            { action: 'restore_defaults', scope: 'all' },
            'Restored complete app frontend to defaults.',
            'پوری ایپ کی ترتیبات اصل حالت پر بحال ہو گئیں۔'
          );
        });
      }
    });
  }

  // =========================================================================
  // SAVED VERSION HISTORY SHEET (PERSISTED D1 SNAPSHOTS + 1-CLICK RESTORE)
  // =========================================================================
  function openHistorySheet() {
    ensureConfigs();
    var urCls = isUr() ? ' ae-ur' : '';
    var list = fmState.history || [];

    var html =
      '<p class="ae-admin-field-hint' + urCls + '" style="margin:0 0 12px;">' +
        esc(T('Every time you save or restore defaults, a copy is saved here so you can safely return to any earlier version.', 'ہر محفوظ کردہ تبدیلی یہاں ریکارڈ ہوتی ہے تاکہ آپ کسی بھی پرانی حالت پر آسانی سے واپس جا سکیں۔')) +
      '</p>';

    if (!list.length) {
      html += '<div class="ae-admin-empty">' + esc(T('No saved versions yet. Make a change and click Save Changes to start your history.', 'ابھی کوئی محفوظ شدہ تاریخچہ موجود نہیں ہے۔')) + '</div>';
    } else {
      html += list.map(function (h, i) {
        var isCurrent = fmState.serverConfig && h.revision === fmState.serverConfig.revision && i === 0;
        return (
          '<div class="ae-fm-history-row">' +
            '<div class="ae-fm-history-copy">' +
              '<div class="ae-fm-history-label' + urCls + '">' +
                esc(T(h.labelEn || 'Saved changes', h.labelUr || h.labelEn || 'محفوظ تبدیلیاں')) +
                (isCurrent ? ' <span class="ae-badge ae-badge-emerald">' + esc(T('Current', 'موجودہ')) + '</span>' : '') +
              '</div>' +
              '<div class="ae-fm-history-meta">' +
                esc(formatSimpleDate(h.savedAt)) + ' · ' + esc(h.actorName || T('Super Admin', 'سپر ایڈمن')) +
                ' · <bdi dir="ltr">#' + esc(h.revision) + '</bdi>' +
              '</div>' +
            '</div>' +
            (isCurrent
              ? ''
              : '<button type="button" class="ae-btn ae-btn-outline ae-btn-sm" data-fm-restore-hist="' + esc(h.id) + '" data-fm-restore-rev="' + esc(h.revision) + '">' +
                  mi('history', 'sm') + ' <span>' + esc(T('Restore', 'بحال کریں')) + '</span>' +
                '</button>') +
          '</div>'
        );
      }).join('');
    }

    AE().openSheet(T('Change History', 'تبدیلیوں کا تاریخچہ'), html, function (body) {
      body.querySelectorAll('[data-fm-restore-hist]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var hid = btn.getAttribute('data-fm-restore-hist');
          var rev = parseInt(btn.getAttribute('data-fm-restore-rev'), 10);
          AE().closeSheet();
          applyServerRestore(
            { action: 'restore_history', historyId: hid, revision: rev },
            'Restored saved version #' + rev + '.',
            'محفوظ شدہ ورژن #' + rev + ' بحال ہو گیا۔'
          );
        });
      });
    });
  }

  // =========================================================================
  // POINTER-EVENTS 60FPS DRAG-AND-DROP (MOUSE + MOBILE TOUCH + KEYBOARD)
  // =========================================================================
  function bindPointerDrag(root) {
    var listEl = root.querySelector('#ae-fm-sortable-list');
    if (!listEl) return;

    listEl.querySelectorAll('[data-fm-grip]').forEach(function (grip) {
      grip.addEventListener('keydown', function (e) {
        var fid = grip.getAttribute('data-fm-grip');
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (fmState.kbdGrabId === fid) {
            fmState.kbdGrabId = '';
            fmState.liveAnnouncement = T('Dropped item.', 'ترتیب محفوظ کر لی گئی۔');
          } else {
            fmState.kbdGrabId = fid;
            fmState.liveAnnouncement = T('Grabbed item. Use Up or Down arrow keys to reorder, then press Enter.', 'اوپر یا نیچے تیر سے ترتیب بدلیں، پھر اینٹر دبائیں۔');
          }
          rerenderHost();
          setTimeout(function () {
            var nextGrip = fmState.hostEl && fmState.hostEl.querySelector('[data-fm-grip="' + fid + '"]');
            if (nextGrip) nextGrip.focus();
          }, 0);
        } else if (fmState.kbdGrabId === fid && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          var delta = e.key === 'ArrowUp' ? -1 : 1;
          moveItemByOffset(fid, delta);
          setTimeout(function () {
            var nextGrip = fmState.hostEl && fmState.hostEl.querySelector('[data-fm-grip="' + fid + '"]');
            if (nextGrip) nextGrip.focus();
          }, 0);
        } else if (fmState.kbdGrabId === fid && e.key === 'Escape') {
          e.preventDefault();
          fmState.kbdGrabId = '';
          rerenderHost();
        }
      });

      grip.addEventListener('pointerdown', function (e) {
        if (grip.disabled) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        var card = grip.closest('[data-fm-card]');
        if (!card) return;
        e.preventDefault();
        var featureId = card.getAttribute('data-fm-card');
        var pointerId = e.pointerId;
        var startY = e.clientY;
        var startRect = card.getBoundingClientRect();
        var started = false;
        var placeholder = null;
        var rafId = 0;
        var latestY = startY;
        var prevUserSelect = document.body ? document.body.style.userSelect : '';

        function activateDrag() {
          started = true;
          if (document.body) document.body.style.userSelect = 'none';
          placeholder = document.createElement('div');
          placeholder.className = 'ae-fm-placeholder';
          placeholder.style.height = startRect.height + 'px';
          listEl.insertBefore(placeholder, card);

          card.classList.add('is-dragging');
          card.style.left = startRect.left + 'px';
          card.style.top = startRect.top + 'px';
          card.style.width = startRect.width + 'px';
          if (global.navigator && typeof global.navigator.vibrate === 'function') {
            try {
              global.navigator.vibrate(10);
            } catch (_err) {
              // Haptic feedback optional
            }
          }
        }

        function updatePosition() {
          rafId = 0;
          if (!started || !placeholder) return;
          var dy = latestY - startY;
          card.style.transform = 'translate3d(0,' + dy + 'px,0) scale(1.012)';

          if (latestY < 80) global.scrollBy(0, -10);
          else if (latestY > global.innerHeight - 80) global.scrollBy(0, 10);

          var cardMid = startRect.top + dy + (startRect.height / 2);
          var siblings = Array.prototype.slice.call(listEl.querySelectorAll('[data-fm-card]:not(.is-dragging)'));
          var inserted = false;
          for (var i = 0; i < siblings.length; i++) {
            var sib = siblings[i];
            var r = sib.getBoundingClientRect();
            if (cardMid < r.top + (r.height / 2)) {
              if (placeholder.nextSibling !== sib) {
                listEl.insertBefore(placeholder, sib);
              }
              inserted = true;
              break;
            }
          }
          if (!inserted) {
            listEl.appendChild(placeholder);
          }
        }

        function onMove(ev) {
          if (ev.pointerId !== pointerId) return;
          latestY = ev.clientY;
          if (!started) {
            if (Math.abs(latestY - startY) < 5) return;
            activateDrag();
          }
          ev.preventDefault();
          if (!rafId) {
            rafId = global.requestAnimationFrame(updatePosition);
          }
        }

        function cleanup(commit) {
          global.removeEventListener('pointermove', onMove);
          global.removeEventListener('pointerup', onUp);
          global.removeEventListener('pointercancel', onCancel);
          if (document.body) document.body.style.userSelect = prevUserSelect;
          if (rafId) global.cancelAnimationFrame(rafId);
          if (!started) return;

          updatePosition();

          if (placeholder && placeholder.parentNode) {
            listEl.insertBefore(card, placeholder);
            placeholder.parentNode.removeChild(placeholder);
          }
          card.classList.remove('is-dragging');
          card.style.left = '';
          card.style.top = '';
          card.style.width = '';
          card.style.transform = '';

          if (commit) {
            var orderedIds = Array.prototype.slice.call(listEl.querySelectorAll('[data-fm-card]'))
              .map(function (el) { return el.getAttribute('data-fm-card'); });
            var title = F().getTitle(featureId, '', '', { config: fmState.draftConfig });
            var newPos = orderedIds.indexOf(featureId) + 1;
            if (applyOrderedIds(orderedIds, 'Moved ' + title + ' to #' + newPos, title + ' کو نمبر ' + newPos + ' پر منتقل کیا')) {
              fmState.liveAnnouncement = T(title + ' moved to position ' + newPos, title + ' اب نمبر ' + newPos + ' پر ہے');
            }
          }
          rerenderHost();
        }

        function onUp(ev) { if (ev.pointerId === pointerId) cleanup(true); }
        function onCancel(ev) { if (ev.pointerId === pointerId) cleanup(false); }

        global.addEventListener('pointermove', onMove, { passive: false });
        global.addEventListener('pointerup', onUp);
        global.addEventListener('pointercancel', onCancel);
      });
    });
  }

  // =========================================================================
  // EVENT BINDING & MOUNTING
  // =========================================================================
  function bindEvents(root) {
    if (!root) return;

    var guideHide = root.querySelector('#ae-fm-guide-hide');
    if (guideHide) {
      guideHide.addEventListener('click', function () {
        fmState.guideOpen = false;
        try {
          global.localStorage.setItem(GUIDE_COLLAPSED_KEY, '1');
        } catch (_err) {
          // Storage blocked in private browsing
        }
        rerenderHost();
      });
    }

    var guideToggle = root.querySelector('#ae-fm-guide-toggle');
    if (guideToggle) {
      guideToggle.addEventListener('click', function () {
        fmState.guideOpen = !fmState.guideOpen;
        try {
          global.localStorage.setItem(GUIDE_COLLAPSED_KEY, fmState.guideOpen ? '0' : '1');
        } catch (_err) {
          // Storage blocked in private browsing
        }
        rerenderHost();
      });
    }

    var undoBtn = root.querySelector('#ae-fm-undo');
    if (undoBtn) undoBtn.addEventListener('click', doUndo);

    var redoBtn = root.querySelector('#ae-fm-redo');
    if (redoBtn) redoBtn.addEventListener('click', doRedo);

    var histBtn = root.querySelector('#ae-fm-history-btn');
    if (histBtn) histBtn.addEventListener('click', openHistorySheet);

    var restoreBtn = root.querySelector('#ae-fm-restore-btn');
    if (restoreBtn) restoreBtn.addEventListener('click', openRestoreDefaultsSheet);

    // Conflict resolution controls
    var conflictReload = root.querySelector('#ae-fm-conflict-reload');
    if (conflictReload) {
      conflictReload.addEventListener('click', function () {
        if (fmState.conflict && fmState.conflict.featureConfig) {
          pushUndo('Before reloading latest version', 'تازہ حالت لوڈ کرنے سے پہلے');
          fmState.serverConfig = F().cloneConfig(fmState.conflict.featureConfig);
          fmState.draftConfig = F().cloneConfig(fmState.conflict.featureConfig);
          fmState.history = Array.isArray(fmState.conflict.history) ? fmState.conflict.history : fmState.history;
          fmState.conflict = null;
          F().setConfig(fmState.serverConfig, { reason: 'admin_conflict_reload', forceNotify: true });
          if (AE() && AE().toast) AE().toast(T('Loaded the latest changes from server.', 'سرور سے تازہ ترین تبدیلیاں لوڈ ہو گئیں۔'));
          rerenderHost();
        } else {
          loadFromServer(true);
        }
      });
    }

    var conflictForce = root.querySelector('#ae-fm-conflict-force');
    if (conflictForce) {
      conflictForce.addEventListener('click', function () {
        saveDraftToServer({ forceOverwrite: true });
      });
    }

    var quickRestoreScope = root.querySelector('#ae-fm-quick-restore-scope');
    if (quickRestoreScope) {
      quickRestoreScope.addEventListener('click', function () {
        var curGroup = getGroupMeta(fmState.activeGroup);
        var curSub = fmState.activeGroup === 'subfeatures' ? getSubgroupMeta(fmState.activeSubgroup) : null;
        if (curSub) {
          applyServerRestore(
            { action: 'restore_defaults', scope: 'subgroup', parent: curSub.id },
            'Restored "' + curSub.labelEn + '" defaults.',
            '"' + curSub.labelUr + '" اصل حالت پر بحال ہو گیا۔'
          );
        } else {
          applyServerRestore(
            { action: 'restore_defaults', scope: 'group', group: curGroup.id },
            'Restored "' + curGroup.labelEn + '" group to defaults.',
            '"' + curGroup.labelUr + '" گروپ اصل حالت پر بحال ہو گیا۔'
          );
        }
      });
    }

    root.querySelectorAll('[data-fm-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextGroup = btn.getAttribute('data-fm-group');
        fmState.activeGroup = nextGroup;
        fmState.searchQuery = '';
        fmState.statusFilter = 'all';
        fmState.kbdGrabId = '';
        fmState.highlightedId = '';
        syncPreviewForLeftGroup(nextGroup, fmState.activeSubgroup);
        rerenderHost();
      });
    });

    root.querySelectorAll('[data-fm-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextSub = btn.getAttribute('data-fm-sub');
        fmState.activeSubgroup = nextSub;
        fmState.kbdGrabId = '';
        fmState.highlightedId = '';
        fmState.previewScreen = 'module';
        fmState.previewModuleId = nextSub;
        rerenderHost();
      });
    });

    root.querySelectorAll('[data-fm-jump-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var gid = btn.getAttribute('data-fm-jump-group');
        var sid = btn.getAttribute('data-fm-jump-sub');
        fmState.activeGroup = gid;
        if (gid === 'subfeatures' && sid) fmState.activeSubgroup = sid;
        fmState.searchQuery = '';
        fmState.statusFilter = 'all';
        fmState.highlightedId = '';
        syncPreviewForLeftGroup(gid, sid || fmState.activeSubgroup);
        rerenderHost();
      });
    });

    root.querySelectorAll('[data-fm-open-inside]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        enterModulePreview(btn.getAttribute('data-fm-open-inside'));
      });
    });

    root.querySelectorAll('[data-fm-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        fmState.statusFilter = btn.getAttribute('data-fm-filter');
        rerenderHost();
      });
    });

    var searchInp = root.querySelector('#ae-fm-search');
    if (searchInp) {
      searchInp.addEventListener('input', function () {
        fmState.searchQuery = searchInp.value || '';
        rerenderHost({ preserveSearchFocus: true });
      });
    }

    root.querySelectorAll('[data-fm-up]').forEach(function (btn) {
      btn.addEventListener('click', function () { moveItemByOffset(btn.getAttribute('data-fm-up'), -1); });
    });

    root.querySelectorAll('[data-fm-down]').forEach(function (btn) {
      btn.addEventListener('click', function () { moveItemByOffset(btn.getAttribute('data-fm-down'), 1); });
    });

    root.querySelectorAll('[data-fm-toggle]').forEach(function (chk) {
      chk.addEventListener('change', function () { toggleVisibility(chk.getAttribute('data-fm-toggle')); });
    });

    root.querySelectorAll('[data-fm-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () { openFeatureEditorSheet(btn.getAttribute('data-fm-edit'), false); });
    });

    root.querySelectorAll('[data-fm-sched]').forEach(function (btn) {
      btn.addEventListener('click', function () { openFeatureEditorSheet(btn.getAttribute('data-fm-sched'), true); });
    });

    // ---- Interactive Live Phone Preview Bindings ----
    root.querySelectorAll('[data-fm-phone-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dest = btn.getAttribute('data-fm-phone-nav');
        if (dest === 'menu') switchPhoneToMenu();
        else exitPhoneToHome();
      });
    });

    root.querySelectorAll('[data-fm-phone-back]').forEach(function (btn) {
      btn.addEventListener('click', function () { exitPhoneToHome(); });
    });

    root.querySelectorAll('[data-fm-phone-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        enterModulePreview(btn.getAttribute('data-fm-phone-sec'), { scrollCard: true });
      });
    });

    root.querySelectorAll('[data-fm-phone-inner]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var fid = btn.getAttribute('data-fm-phone-inner');
        fmState.highlightedId = fid;
        rerenderHost();
        scrollCardIntoView(fid);
        openFeatureEditorSheet(fid, false);
      });
    });

    root.querySelectorAll('[data-fm-phone-widget]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var wid = btn.getAttribute('data-fm-phone-widget');
        fmState.activeGroup = 'home_widgets';
        fmState.searchQuery = '';
        fmState.statusFilter = 'all';
        fmState.highlightedId = wid;
        rerenderHost();
        scrollCardIntoView(wid);
        openFeatureEditorSheet(wid, false);
      });
    });

    root.querySelectorAll('[data-fm-phone-menu-item]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-fm-phone-menu-item');
        fmState.activeGroup = 'tools';
        fmState.searchQuery = '';
        fmState.statusFilter = 'all';
        fmState.highlightedId = tid;
        rerenderHost();
        scrollCardIntoView(tid);
        openFeatureEditorSheet(tid, false);
      });
    });

    root.querySelectorAll('[data-fm-phone-edit-parent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openFeatureEditorSheet(btn.getAttribute('data-fm-phone-edit-parent'), false);
      });
    });

    root.querySelectorAll('[data-fm-phone-unhide-parent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pid = btn.getAttribute('data-fm-phone-unhide-parent');
        var entry = fmState.draftConfig && fmState.draftConfig.features[pid];
        if (entry && entry.visible === false) {
          toggleVisibility(pid);
        }
      });
    });

    root.querySelectorAll('[data-fm-phone-restore-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var subId = btn.getAttribute('data-fm-phone-restore-sub');
        var sm = getSubgroupMeta(subId);
        applyServerRestore(
          { action: 'restore_defaults', scope: 'subgroup', parent: subId },
          'Restored "' + sm.labelEn + '" defaults.',
          '"' + sm.labelUr + '" اصل حالت پر بحال ہو گیا۔'
        );
      });
    });

    root.querySelectorAll('[data-fm-sim]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        fmState.simMode = btn.getAttribute('data-fm-sim');
        rerenderHost();
      });
    });

    var saveBtn = root.querySelector('#ae-fm-save');
    if (saveBtn) saveBtn.addEventListener('click', function () { saveDraftToServer(); });

    var previewSaveBtn = root.querySelector('#ae-fm-preview-save');
    if (previewSaveBtn) previewSaveBtn.addEventListener('click', function () { saveDraftToServer(); });

    var discardBtn = root.querySelector('#ae-fm-discard');
    if (discardBtn) {
      discardBtn.addEventListener('click', function () {
        pushUndo('Discarded unsaved edits', 'غیر محفوظ تبدیلیاں منسوخ کیں');
        fmState.draftConfig = F().cloneConfig(fmState.serverConfig);
        fmState.conflict = null;
        if (AE() && AE().toast) AE().toast(T('Unsaved changes discarded.', 'غیر محفوظ تبدیلیاں منسوخ کر دی گئیں۔'));
        rerenderHost();
      });
    }

    bindPointerDrag(root);
  }

  function rerenderHost(opts) {
    if (!fmState.hostEl || !document.body.contains(fmState.hostEl)) return;
    var preserveSearch = Boolean(opts && opts.preserveSearchFocus);
    var prevCaret = null;
    if (preserveSearch) {
      var curInp = fmState.hostEl.querySelector('#ae-fm-search');
      if (curInp && document.activeElement === curInp) {
        prevCaret = [curInp.selectionStart || 0, curInp.selectionEnd || 0];
      }
    }
    fmState.hostEl.innerHTML = renderHtml();
    bindEvents(fmState.hostEl);
    if (preserveSearch && prevCaret) {
      var nextInp = fmState.hostEl.querySelector('#ae-fm-search');
      if (nextInp) {
        try {
          nextInp.focus({ preventScroll: true });
          nextInp.setSelectionRange(prevCaret[0], prevCaret[1]);
        } catch (_err) {
          // Focus restoration optional
        }
      }
    }
  }

  // Global Ctrl+Z / Ctrl+Shift+Z keyboard shortcut when viewing App Features tab
  document.addEventListener('keydown', function (e) {
    if (!fmState.hostEl || !document.body.contains(fmState.hostEl)) return;
    var tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    }
  });

  // Gentle browser-leave guard when unsaved changes exist in Feature Manager
  global.addEventListener('beforeunload', function (e) {
    if (fmState.hostEl && document.body.contains(fmState.hostEl) && countUnsavedChanges() > 0) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  function resetState() {
    fmState.loaded = false;
    fmState.loading = false;
    fmState.saving = false;
    fmState.error = '';
    fmState.conflict = null;
    fmState.serverConfig = null;
    fmState.draftConfig = null;
    fmState.history = [];
    fmState.undoStack = [];
    fmState.redoStack = [];
    fmState.localEditSeq = 0;
    fmState.previewScreen = 'home';
    fmState.previewModuleId = '';
    fmState.highlightedId = '';
    fmState.kbdGrabId = '';
  }

  global.AEAdminFeatures = {
    mount: function (hostEl) {
      fmState.hostEl = hostEl;
      rerenderHost();
      if (!fmState.loaded && !fmState.loading) {
        loadFromServer(false);
      }
    },
    refresh: function () {
      return loadFromServer(true);
    },
    reset: resetState,
    enterModule: enterModulePreview,
    exitToHome: exitPhoneToHome,
    hasUnsavedChanges: function () { return countUnsavedChanges() > 0; },
    getState: function () {
      return {
        loaded: fmState.loaded,
        activeGroup: fmState.activeGroup,
        activeSubgroup: fmState.activeSubgroup,
        previewScreen: fmState.previewScreen,
        previewModuleId: fmState.previewModuleId,
        unsavedCount: countUnsavedChanges(),
        undoCount: fmState.undoStack.length,
        redoCount: fmState.redoStack.length,
        historyCount: fmState.history.length,
        hasConflict: Boolean(fmState.conflict)
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
