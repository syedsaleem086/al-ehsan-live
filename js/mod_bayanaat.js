/*!
 * Al-Ehsan Bayanaat Module - Peer Talha Qasmi Naqshbandi Official (@hmstalhaqasmi)
 * Registers: bayanaat, bayanaat-watch, bayanaat-shorts + window.AEBayanaat
 */
(function (global) {
  'use strict';

  var AE = global.AE;
  if (!AE || typeof AE.registerView !== 'function') return;

  function fmVis(id) { var F = global.AEFeatures; return !F || typeof F.isVisible !== 'function' || F.isVisible(id); }
  function fmTitle(id, en, ur) { var F = global.AEFeatures; return F && typeof F.getTitle === 'function' ? F.getTitle(id, en, ur) : AE.t(en, ur); }
  function fmOrder(list, idKey) { var F = global.AEFeatures; return F && typeof F.applyList === 'function' ? F.applyList(list, idKey || 'fid') : list; }

  var BAY_TAB_FID = {
    home: 'bayanaat_home',
    videos: 'bayanaat_videos',
    shorts: 'bayanaat_shorts',
    live: 'bayanaat_live',
    playlists: 'bayanaat_playlists',
    library: 'bayanaat_library'
  };

  var CHANNEL_ID = 'UCth8_gG-1vSyWVfE1WmKX2Q';
  var VALID_YT_ID = /^[A-Za-z0-9_-]{11}$/;
  var LOCAL_VIDEO_ART = 'art/bayanaat_banner.jpg';
  var RTL_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var URDU_SPECIFIC_RE = /[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1\u06C2\u06C3\u06CC\u06D2\u06D3]/;
  var ARABIC_DIACRITIC_RE = /[\u064B-\u065F\u0670\u06E4]/;
  var LTR_LATIN_RE = /[A-Za-z]/;
  var FALLBACK_FEED_URL = 'https://al-ehsan-live.pages.dev/api/bayanaat/feed';
  var SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
  var SLEEP_OPTS = [0, 15, 30, 45, 60, -1];
  var PAGE_SIZE = 24;

  var TOPIC_FILTERS = [
    { fid: '',                   id: 'all',      en: 'All',              ur: 'تمام',           re: null },
    { fid: 'bay_topic_juma',     id: 'juma',     en: 'Juma Bayanat',     ur: 'جمعہ بیانات',     re: /\b(juma|jumuah|jummah|khitaab|friday)\b/i },
    { fid: 'bay_topic_ramzan',   id: 'ramzan',   en: "Ramzan & I'tikaf", ur: 'رمضان و اعتکاف', re: /\b(ramzan|ramadhan|ramadan|itikaf|i'tikaf|taraweeh|shab-e-qadr|laylatul|roza)\b/i },
    { fid: 'bay_topic_tasawwuf', id: 'tasawwuf', en: 'Tasawwuf & Islah', ur: 'تصوف و اصلاح',   re: /\b(tasawwuf|islah|sulook|naqshband|qalb|dil|nafs|muhabbat|taqwa|shajrah|murid|peer|shaykh|sheikh|zulfiqar)\b/i },
    { fid: 'bay_topic_dua',      id: 'dua',      en: 'Dua & Zikr',       ur: 'دعا و ذکر',      re: /\b(dua|zikr|dhikr|tahajjud|khatm|khwaj|istighfar|durood|salawat|wazifa|muraqaba)\b/i },
    { fid: 'bay_topic_safar',    id: 'safar',    en: 'Safar Series',     ur: 'سفر کے بیانات',  re: /\b(safar|malaysia|maharashtra|mau|bhiwandi|mumbai|hyderabad|deoband|uk|london|dubai)\b/i },
    { fid: 'bay_topic_english',  id: 'english',  en: 'English',          ur: 'انگریزی',        re: /\b(english|spirituality|heart|patience|forgiveness|relationship with allah|self-reflection)\b/i }
  ];

  var BAY_LIB_FID = {
    history: 'bay_lib_history',
    watchLater: 'bay_lib_watchlater',
    liked: 'bay_lib_liked',
    queue: 'bay_lib_queue'
  };

  // Crisp self-contained inline SVGs
  var BAY_ICONS = {
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    play_circle: '<circle cx="12" cy="12" r="10" fill="rgba(0,0,0,0.48)" stroke="currentColor" stroke-width="1.6"/><polygon points="10 8 16.5 12 10 16 10 8" fill="currentColor" stroke="none"/>',
    prev: '<rect x="5" y="5" width="2.5" height="14" rx="1" fill="currentColor" stroke="none"/><polygon points="18 5 9 12 18 19 18 5" fill="currentColor" stroke="none"/>',
    next: '<polygon points="6 5 15 12 6 19 6 5" fill="currentColor" stroke="none"/><rect x="16.5" y="5" width="2.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
    chev_left: '<polyline points="15 18 9 12 15 6"/>',
    chev_right: '<polyline points="9 18 15 12 9 6"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    bell_active: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" fill="currentColor" fill-opacity="0.22"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M2 8c0-2.2.8-4.3 2.2-5.8M22 8c0-2.2-.8-4.3-2.2-5.8"/>',
    verified: '<circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity="0.18"/><path d="M8.5 12.2l2.3 2.3 4.8-4.8" stroke-width="2.2"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4"/><circle cx="12" cy="8.2" r="0.9" fill="currentColor" stroke="none"/>',
    search: '<circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/>',
    search_off: '<circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/><path d="M8.5 8.5l5 5M13.5 8.5l-5 5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    more_vert: '<circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    sparkle: '<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z" fill="currentColor" fill-opacity="0.18"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.2 2"/>',
    bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fill="currentColor" fill-opacity="0.22"/>',
    live: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
    trending: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    playlist: '<path d="M4 6h14M4 11h14M4 16h9"/><polygon points="16 14 21 17 16 20 16 14" fill="currentColor" stroke="none"/>',
    queue_add: '<path d="M4 6h12M4 11h12M4 16h7"/><path d="M17 13v6M14 16h6"/>',
    queue_remove: '<path d="M4 6h12M4 11h12M4 16h7"/><path d="M14 16h6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 13.3l7.4 4.4M15.7 6.3l-7.4 4.4"/>',
    sleep: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    autoplay: '<rect x="2.5" y="6.5" width="19" height="11" rx="5.5"/><polygon points="10.5 9.2 15.2 12 10.5 14.8 10.5 9.2" fill="currentColor" stroke="none"/>',
    theater: '<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M6 9.5h12M6 14.5h12" stroke-opacity="0.35"/>',
    mini: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><rect x="11.5" y="11" width="8" height="6" rx="1" fill="currentColor" fill-opacity="0.35"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    expand: '<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>',
    arrow_back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    arrow_up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrow_down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    library: '<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M7 3h10"/><polygon points="10.5 10 15 12.5 10.5 15 10.5 10" fill="currentColor" stroke="none"/>',
    tree: '<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="19" r="2.2"/><path d="M12 7.2V12M12 12H6v4.8M12 12h6v4.8"/>',
    wifi_off: '<path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.6M16.5 11.4A10 10 0 0 1 19 13M12 20h.01"/>',
    globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5a14 14 0 0 1 0 19M12 2.5a14 14 0 0 0 0 19"/>',
    open_ext: '<path d="M14 4h6v6M10 14L20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/>',
    youtube: '<rect x="2" y="5" width="20" height="14" rx="4.2" fill="currentColor" fill-opacity="0.16"/><polygon points="10 9 15.5 12 10 15 10 9" fill="currentColor" stroke="none"/>',
    vol_on: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    vol_off: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    diary_note: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M8 8h7M8 12h5"/><path d="M16.2 13.8l3-3a1.4 1.4 0 0 1 2 2l-3 3-2.6.6.6-2.6z"/>'
  };

  function ico(name, size, extraCls) {
    var sz = size || 18;
    var body = BAY_ICONS[name] || BAY_ICONS.play;
    return '<svg class="ae-bay-svg' + (extraCls ? ' ' + extraCls : '') + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  // Runtime memory state
  var catalogCache = null;
  var itemsById = Object.create(null);
  var playlistsById = Object.create(null);
  var runtime = {
    tab: 'home',
    sort: 'latest',
    topic: 'all',
    searchQuery: '',
    searchOpen: false,
    libTab: 'history',
    activePlaylistId: null,
    pageCount: 1,
    liveStatus: { live: false, id: '', title: '' },
    feedCheckedAt: 0,
    feedInFlight: false,
    newBannerDismissed: false,
    watchId: null,
    watchPlaylistId: null,
    watchIframe: null,
    playerState: -1,
    currentTime: 0,
    duration: 0,
    speed: 1,
    muted: false,
    theater: false,
    upNextFilter: 'all',
    sleepMode: 0,
    sleepEndTs: 0,
    sleepTimerId: null,
    lastProgressSaveTs: 0,
    miniActive: false,
    miniId: null,
    miniPlaylistId: null,
    miniStartSec: 0,
    miniPaused: false,
    shortsIdx: 0,
    shortsIds: [],
    shortsIframe: null,
    shortsPlaying: false,
    shortsMuted: false,
    shortsCurTime: 0,
    shortsDur: 0
  };

  // =========================================================================
  // STATE HELPERS (persisted inside AE.state.bayanaat -> ae_state_v1)
  // =========================================================================
  function getBayState() {
    if (!AE.state.bayanaat || typeof AE.state.bayanaat !== 'object' || Array.isArray(AE.state.bayanaat)) {
      AE.state.bayanaat = {};
    }
    var b = AE.state.bayanaat;
    if (!Array.isArray(b.history)) b.history = [];
    if (!Array.isArray(b.watchLater)) b.watchLater = [];
    if (!Array.isArray(b.liked)) b.liked = [];
    if (!Array.isArray(b.queue)) b.queue = [];
    if (!b.progress || typeof b.progress !== 'object' || Array.isArray(b.progress)) {
      b.progress = {};
    } else {
      var pKeys = Object.keys(b.progress);
      for (var pi = 0; pi < pKeys.length; pi++) {
        var pk = pKeys[pi];
        var pe = b.progress[pk];
        if (!pe || typeof pe !== 'object' || Array.isArray(pe)) {
          delete b.progress[pk];
          continue;
        }
        pe.t = (typeof pe.t === 'number' && isFinite(pe.t) && pe.t >= 0) ? pe.t : 0;
        pe.d = (typeof pe.d === 'number' && isFinite(pe.d) && pe.d >= 0) ? pe.d : 0;
        pe.ts = (typeof pe.ts === 'number' && isFinite(pe.ts)) ? pe.ts : 0;
        pe.done = Boolean(pe.done);
      }
    }
    if (typeof b.autoplay !== 'boolean') b.autoplay = true;
    if (typeof b.notifyEnabled !== 'boolean') b.notifyEnabled = false;
    if (!Array.isArray(b.unreadIds)) b.unreadIds = [];
    if (!Array.isArray(b.liveItems)) b.liveItems = [];
    if (!Array.isArray(b.seenFeedIds)) b.seenFeedIds = [];
    if (typeof b.lastNotifiedId !== 'string') b.lastNotifiedId = '';
    if (typeof b.lastBgFeedCheckAt !== 'number' || !isFinite(b.lastBgFeedCheckAt)) b.lastBgFeedCheckAt = 0;
    if (typeof b.speed !== 'number' || !isFinite(b.speed) || SPEEDS.indexOf(b.speed) === -1) b.speed = 1;
    return b;
  }

  function saveBayState() {
    try { AE.save(); } catch (_) {}
  }

  function isValidId(id) {
    return typeof id === 'string' && VALID_YT_ID.test(id);
  }

  function countVideosLabel(n) {
    return n + ' ' + AE.t(n === 1 ? 'Bayan' : 'Bayanaat', 'بیانات');
  }

  function scriptAttrs(text, extraCls) {
    var s = String(text || '');
    var cls = String(extraCls || '').trim();
    // Ignore standalone honorific ligatures (U+FDFA/U+FDFB) when classifying Roman-Urdu/English titles
    var cleaned = s.replace(/[\uFDFA\uFDFB]/g, '');
    if (!RTL_SCRIPT_RE.test(cleaned)) {
      return { cls: cls, attrs: '' };
    }
    var hasLatin = LTR_LATIN_RE.test(cleaned);
    var dir = hasLatin ? 'auto' : 'rtl';
    var isArabicScript = ARABIC_DIACRITIC_RE.test(cleaned) && !URDU_SPECIFIC_RE.test(cleaned) && !hasLatin;
    if (isArabicScript) {
      return {
        cls: (cls ? cls + ' ' : '') + 'ae-ar',
        attrs: ' dir="rtl" lang="ar"'
      };
    }
    return {
      cls: (cls ? cls + ' ' : '') + 'ae-ur',
      attrs: ' dir="' + dir + '" lang="ur"'
    };
  }

  // =========================================================================
  // CATALOG NORMALIZATION & MERGE
  // =========================================================================
  function normalizeCatalog() {
    if (catalogCache) return catalogCache;
    var raw = global.AE_BAYANAAT_CATALOG;
    var ch = (raw && raw.channel) ? raw.channel : {
      id: CHANNEL_ID,
      handle: '@hmstalhaqasmi',
      name: 'Peer Talha Qasmi Naqshbandi Official',
      nameUr: 'پیر طلحہ قاسمی نقشبندی آفیشل',
      subs: '87.1K',
      desc: '',
      avatar: 'art/bayanaat_avatar.jpg',
      banner: 'art/bayanaat_banner.jpg',
      totalCount: 0,
      counts: { v: 0, l: 0, s: 0, pl: 0 }
    };

    itemsById = Object.create(null);
    playlistsById = Object.create(null);

    var items = [];
    var rawItems = (raw && Array.isArray(raw.items)) ? raw.items : [];
    for (var i = 0; i < rawItems.length; i++) {
      var r = rawItems[i];
      if (!Array.isArray(r) || !isValidId(r[0])) continue;
      var item = {
        id: r[0],
        t: String(r[1] || ''),
        d: Number(r[2]) || 0,
        v: Number(r[3]) || 0,
        vs: String(r[4] || ''),
        p: String(r[5] || ''),
        k: r[6] === 's' ? 's' : (r[6] === 'l' ? 'l' : 'v'),
        desc: '',
        idx: i,
        isNew: false
      };
      itemsById[item.id] = item;
      items.push(item);
    }

    var playlists = [];
    var rawPls = (raw && Array.isArray(raw.playlists)) ? raw.playlists : [];
    for (var j = 0; j < rawPls.length; j++) {
      var rp = rawPls[j];
      if (!Array.isArray(rp) || !rp[0]) continue;
      var vids = Array.isArray(rp[3]) ? rp[3].filter(isValidId) : [];
      if (!vids.length) continue;
      var pl = {
        id: String(rp[0]),
        t: String(rp[1] || ''),
        tv: isValidId(rp[2]) ? rp[2] : vids[0],
        vids: vids
      };
      playlistsById[pl.id] = pl;
      playlists.push(pl);
    }

    catalogCache = { channel: ch, items: items, playlists: playlists };
    var bs = getBayState();
    if (bs.liveItems.length) {
      mergeFeedItems(bs.liveItems, false);
    }
    return catalogCache;
  }

  function formatRelativeFromIso(isoStr) {
    if (!isoStr) return '';
    var ts = Date.parse(isoStr);
    if (!isFinite(ts)) return '';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 3600) {
      var m = Math.max(1, Math.floor(diffSec / 60));
      return m + (m === 1 ? ' minute ago' : ' minutes ago');
    }
    if (diffSec < 86400) {
      var h = Math.floor(diffSec / 3600);
      return h + (h === 1 ? ' hour ago' : ' hours ago');
    }
    var d = Math.floor(diffSec / 86400);
    if (d < 30) return d + (d === 1 ? ' day ago' : ' days ago');
    var mo = Math.floor(d / 30);
    return mo + (mo === 1 ? ' month ago' : ' months ago');
  }

  function formatViewsShort(n) {
    var num = Number(n) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(num >= 10000000 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return num > 0 ? String(num) : '';
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    if (!s) return '';
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    var mm = h > 0 ? (m < 10 ? '0' + m : String(m)) : String(m);
    var ss = r < 10 ? '0' + r : String(r);
    return h > 0 ? (h + ':' + mm + ':' + ss) : (mm + ':' + ss);
  }

  function mergeFeedItems(feedEntries, markUnread) {
    var cat = normalizeCatalog();
    var bs = getBayState();
    var newlyAdded = [];
    var baseOrder = -1;

    for (var i = feedEntries.length - 1; i >= 0; i--) {
      var fe = feedEntries[i];
      if (!fe || !isValidId(fe.id)) continue;
      var ex = itemsById[fe.id];
      if (ex) {
        if (fe.desc && !ex.desc) ex.desc = fe.desc;
        if (fe.v && fe.v > ex.v) {
          ex.v = fe.v;
          ex.vs = formatViewsShort(fe.v);
        }
        if (fe.pub && !ex.p) ex.p = formatRelativeFromIso(fe.pub);
      } else {
        var newItem = {
          id: fe.id,
          t: String(fe.t || 'New Bayan'),
          d: 0,
          v: Number(fe.v) || 0,
          vs: formatViewsShort(fe.v),
          p: formatRelativeFromIso(fe.pub) || 'Just now',
          k: fe.k === 'l' ? 'l' : 'v',
          desc: String(fe.desc || ''),
          idx: baseOrder--,
          isNew: true
        };
        itemsById[newItem.id] = newItem;
        cat.items.unshift(newItem);
        newlyAdded.push(newItem);
      }
    }

    if (markUnread && newlyAdded.length) {
      var seenSet = Object.create(null);
      for (var s = 0; s < bs.seenFeedIds.length; s++) seenSet[bs.seenFeedIds[s]] = true;
      var unseenNew = [];
      for (var n = 0; n < newlyAdded.length; n++) {
        var id = newlyAdded[n].id;
        if (!seenSet[id]) {
          unseenNew.push(newlyAdded[n]);
          if (bs.unreadIds.indexOf(id) === -1) bs.unreadIds.unshift(id);
        }
      }
      if (bs.unreadIds.length > 30) bs.unreadIds = bs.unreadIds.slice(0, 30);
      if (unseenNew.length) {
        runtime.newBannerDismissed = false;
        saveBayState();
        notifyNewBayans(unseenNew);
      }
    }
    return newlyAdded;
  }

  // =========================================================================
  // THUMBNAIL & EMBED URL BUILDERS
  // =========================================================================
  function isEdgeProxyAvailable() {
    try {
      var loc = global.location;
      if (!loc || loc.protocol !== 'https:') return false;
      var host = String(loc.hostname || '').toLowerCase();
      if (!host || host === 'localhost' || host === '127.0.0.1' || host === 'appassets.androidplatform.net') return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function thumbUrl() {
    // Serve bundled local artwork by default for 100% offline readiness and zero external egress on browse.
    return LOCAL_VIDEO_ART;
  }

  function thumbFallbackAttr() {
    return LOCAL_VIDEO_ART;
  }

  function buildEmbedUrl(videoId, startSec, isShort, opts) {
    var enc = encodeURIComponent(videoId);
    var options = opts || {};
    var origin = '';
    try {
      if (global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:')) {
        origin = global.location.origin;
      }
    } catch (_) {}
    var url = 'https://www.youtube.com/embed/' + enc +
      '?playsinline=1&rel=0&fs=1&iv_load_policy=3&enablejsapi=1';
    if (isShort) {
      url += '&controls=1';
    } else if (options.handoffAutoplay) {
      url += '&autoplay=1';
    }
    var st = Math.floor(Number(startSec) || 0);
    if (st > 5) {
      url += '&start=' + st;
    }
    if (origin) {
      url += '&origin=' + encodeURIComponent(origin);
    }
    return url;
  }

  // =========================================================================
  // LIVE FEED POLLING & NEW BAYAN NOTIFICATIONS
  // =========================================================================
  function getFeedEndpoint() {
    if (isEdgeProxyAvailable()) return '/api/bayanaat/feed';
    return FALLBACK_FEED_URL;
  }

  function dispatchSystemNotification(item, isLive) {
    if (!item || !isValidId(item.id)) return;
    var bs = getBayState();
    if (!bs.notifyEnabled) return;
    if (bs.lastNotifiedId === item.id && !isLive) return;

    bs.lastNotifiedId = item.id;
    saveBayState();

    var heading = isLive
      ? AE.t('Live Majlis Started', 'لائیو مجلس شروع ہو گئی')
      : AE.t('New Bayan Available', 'نیا بیان دستیاب ہے');
    var body = item.t || AE.t('Peer Talha Qasmi Naqshbandi Official', 'پیر طلحہ قاسمی نقشبندی آفیشل');

    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.showBayanaatNotification === 'function') {
        global.AndroidBridge.showBayanaatNotification(item.id, heading, body, Boolean(isLive));
        return;
      }
    } catch (_) {}

    if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'granted') {
      var opts = {
        body: body,
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-192.png',
        tag: 'ae-bayan-' + item.id,
        renotify: Boolean(isLive),
        data: { videoId: item.id, url: './#bayanaat-watch?v=' + encodeURIComponent(item.id) }
      };
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) {
            if (reg && typeof reg.showNotification === 'function') {
              reg.showNotification(heading, opts).catch(function () {});
            }
          }).catch(function () {});
          return;
        }
      } catch (_) {}
      try {
        var n = new global.Notification(heading, opts);
        n.onclick = function () {
          try { global.focus(); } catch (_) {}
          AE.navigate('bayanaat-watch', { id: item.id });
        };
      } catch (_) {}
    }
  }

  function notifyNewBayans(newItems) {
    if (!newItems || !newItems.length) return;
    var top = newItems[0];
    AE.toast(AE.t('New Bayan: ', 'نیا بیان: ') + (top.t || '').slice(0, 68));
    dispatchSystemNotification(top, top.k === 'l');
    updateNavBadges();
  }

  function syncAndroidNotificationPref(enabled) {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setBayanaatNotifications === 'function') {
        global.AndroidBridge.setBayanaatNotifications(Boolean(enabled));
      }
    } catch (_) {}
  }

  function registerPeriodicFeedSync() {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg && 'periodicSync' in reg && reg.periodicSync && typeof reg.periodicSync.register === 'function') {
            reg.periodicSync.register('ae-bayanaat-check', { minInterval: 30 * 60 * 1000 }).catch(function () {});
          }
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function toggleNotifications() {
    var bs = getBayState();
    if (bs.notifyEnabled) {
      bs.notifyEnabled = false;
      saveBayState();
      syncAndroidNotificationPref(false);
      AE.toast(AE.t('New bayan notifications paused', 'نئے بیانات کی اطلاع موقوف کر دی گئی'));
      var sc = AE.getActiveContext().screen;
      if (sc === 'bayanaat' || sc === 'bayanaat-watch') syncNotifyButtonsUi();
      return;
    }

    var finalizeEnable = function () {
      bs.notifyEnabled = true;
      saveBayState();
      syncAndroidNotificationPref(true);
      registerPeriodicFeedSync();
      AE.toast(AE.t('Notifications enabled for new bayans', 'نئے بیانات کی اطلاع فعال ہو گئی'));
      syncNotifyButtonsUi();
      checkLiveFeed(true);
    };

    if (global.AndroidBridge && typeof global.AndroidBridge.setBayanaatNotifications === 'function') {
      finalizeEnable();
      return;
    }

    if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'default') {
      try {
        var res = global.Notification.requestPermission(function () { finalizeEnable(); });
        if (res && typeof res.then === 'function') {
          res.then(function () { finalizeEnable(); }).catch(function () { finalizeEnable(); });
        }
        return;
      } catch (_) {}
    }
    finalizeEnable();
  }

  function syncNotifyButtonsUi() {
    var bs = getBayState();
    var btns = document.querySelectorAll('[data-ae-notify-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-active', bs.notifyEnabled);
      var lbl = btns[i].querySelector('[data-ae-notify-lbl]');
      if (lbl) lbl.textContent = bs.notifyEnabled ? AE.t('Notifying', 'اطلاع فعال') : AE.t('Notify Me', 'اطلاع پائیں');
      var svgWrap = btns[i].querySelector('[data-ae-notify-ico]');
      if (svgWrap) svgWrap.innerHTML = ico(bs.notifyEnabled ? 'bell_active' : 'bell', 18);
    }
  }

  function isBayanaatScreen() {
    try {
      var sc = AE.getActiveContext && AE.getActiveContext().screen;
      return typeof sc === 'string' && sc.indexOf('bayanaat') === 0;
    } catch (_) {
      return false;
    }
  }

  function isLocalOrFileHost() {
    try {
      var loc = global.location;
      if (!loc) return false;
      if (loc.protocol === 'file:') return true;
      var host = String(loc.hostname || '').toLowerCase();
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
    } catch (_) {
      return false;
    }
  }

  var BG_FEED_THROTTLE_MS = 15 * 60 * 1000;

  function checkLiveFeed(force, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var isBackground = Boolean(o.background);
    if (runtime.feedInFlight) return Promise.resolve();
    var bsCheck = getBayState();
    if (isBackground) {
      if (!bsCheck.notifyEnabled) return Promise.resolve();
    } else if (!force && !isBayanaatScreen()) {
      return Promise.resolve();
    }
    if (!force && !isEdgeProxyAvailable() && isLocalOrFileHost()) return Promise.resolve();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve();
    var now = Date.now();
    var lastCheck = isBackground
      ? Math.max(runtime.feedCheckedAt || 0, Number(bsCheck.lastBgFeedCheckAt) || 0)
      : (runtime.feedCheckedAt || 0);
    var minGap = isBackground ? BG_FEED_THROTTLE_MS : 180000;
    if (!force && (now - lastCheck) < minGap) return Promise.resolve();

    runtime.feedInFlight = true;
    runtime.feedCheckedAt = now;
    if (isBackground) {
      bsCheck.lastBgFeedCheckAt = now;
      saveBayState();
    }
    var url = getFeedEndpoint();

    try {
      return fetch(url, { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          runtime.feedInFlight = false;
          if (!data || !data.ok) return;

          var prevLiveId = runtime.liveStatus.live ? runtime.liveStatus.id : '';
          if (data.live && data.live.live && isValidId(data.live.id)) {
            runtime.liveStatus = {
              live: true,
              id: data.live.id,
              title: String(data.live.title || 'Live Majlis')
            };
            if (prevLiveId !== data.live.id) {
              dispatchSystemNotification({ id: data.live.id, t: runtime.liveStatus.title }, true);
            }
          } else {
            runtime.liveStatus = { live: false, id: '', title: '' };
          }

          if (Array.isArray(data.items) && data.items.length) {
            var bs = getBayState();
            bs.liveItems = data.items.slice(0, 15);
            saveBayState();
            var added = mergeFeedItems(data.items, true);
            if ((added.length || runtime.liveStatus.live) && AE.getActiveContext().screen === 'bayanaat') {
              AE.rerender(true);
            }
          }
          updateNavBadges();
        })
        .catch(function () {
          runtime.feedInFlight = false;
        });
    } catch (_) {
      runtime.feedInFlight = false;
      return Promise.resolve();
    }
  }

  function runBackgroundReminderCheck() {
    var bs = getBayState();
    if (!bs.notifyEnabled) return Promise.resolve();
    return checkLiveFeed(false, { background: true });
  }

  function markAllUnreadSeen() {
    var bs = getBayState();
    if (!bs.unreadIds.length) return;
    for (var i = 0; i < bs.unreadIds.length; i++) {
      if (bs.seenFeedIds.indexOf(bs.unreadIds[i]) === -1) {
        bs.seenFeedIds.unshift(bs.unreadIds[i]);
      }
    }
    if (bs.seenFeedIds.length > 80) bs.seenFeedIds = bs.seenFeedIds.slice(0, 80);
    bs.unreadIds = [];
    runtime.newBannerDismissed = true;
    saveBayState();
    updateNavBadges();
  }

  function markSingleSeen(videoId) {
    var bs = getBayState();
    var idx = bs.unreadIds.indexOf(videoId);
    if (idx !== -1) {
      bs.unreadIds.splice(idx, 1);
      if (bs.seenFeedIds.indexOf(videoId) === -1) bs.seenFeedIds.unshift(videoId);
      saveBayState();
      updateNavBadges();
    }
  }

  function getUnreadCount() {
    var bs = getBayState();
    return bs.unreadIds.length + (runtime.liveStatus.live ? 1 : 0);
  }

  function updateNavBadges() {
    var cnt = getUnreadCount();
    var els = document.querySelectorAll('[data-ae-bay-badge]');
    for (var i = 0; i < els.length; i++) {
      if (cnt > 0) {
        els[i].textContent = cnt > 9 ? '9+' : String(cnt);
        els[i].hidden = false;
      } else {
        els[i].hidden = true;
      }
    }
  }

  // =========================================================================
  // WATCH HISTORY, PROGRESS, LIKES, WATCH LATER & QUEUE
  // =========================================================================
  function recordHistory(videoId) {
    if (!isValidId(videoId)) return;
    var bs = getBayState();
    var idx = bs.history.indexOf(videoId);
    if (idx !== -1) bs.history.splice(idx, 1);
    bs.history.unshift(videoId);
    if (bs.history.length > 100) bs.history = bs.history.slice(0, 100);
    markSingleSeen(videoId);
    saveBayState();
  }

  function saveVideoProgress(videoId, curSec, durSec) {
    if (!isValidId(videoId)) return;
    var c = Math.floor(Number(curSec) || 0);
    var d = Math.floor(Number(durSec) || 0);
    if (c < 3) return;
    var bs = getBayState();
    if (d > 30 && (d - c) <= 12) {
      bs.progress[videoId] = { t: 0, d: d, done: true, ts: Date.now() };
    } else {
      bs.progress[videoId] = { t: c, d: d, done: false, ts: Date.now() };
    }
    var keys = Object.keys(bs.progress);
    if (keys.length > 150) {
      keys.sort(function (a, b) {
        var ta = (bs.progress[a] && typeof bs.progress[a].ts === 'number') ? bs.progress[a].ts : 0;
        var tb = (bs.progress[b] && typeof bs.progress[b].ts === 'number') ? bs.progress[b].ts : 0;
        return ta - tb;
      });
      for (var i = 0; i < keys.length - 150; i++) delete bs.progress[keys[i]];
    }
    saveBayState();
  }

  function getProgressPct(videoId) {
    var bs = getBayState();
    var pr = bs.progress[videoId];
    if (!pr) return 0;
    if (pr.done) return 100;
    var item = itemsById[videoId];
    var dur = pr.d || (item ? item.d : 0);
    if (!dur || !pr.t) return 0;
    return Math.min(98, Math.max(4, Math.round((pr.t / dur) * 100)));
  }

  function toggleListId(listName, videoId, addMsgEn, addMsgUr, remMsgEn, remMsgUr) {
    var bs = getBayState();
    var arr = bs[listName];
    var idx = arr.indexOf(videoId);
    if (idx === -1) {
      arr.unshift(videoId);
      saveBayState();
      AE.toast(AE.t(addMsgEn, addMsgUr));
      return true;
    }
    arr.splice(idx, 1);
    saveBayState();
    AE.toast(AE.t(remMsgEn, remMsgUr));
    return false;
  }

  function shareVideo(videoId) {
    var item = itemsById[videoId];
    var title = item ? item.t : 'Peer Talha Qasmi Naqshbandi Official';
    var url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId);
    var shareText = title + '\n' + url;
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.shareText === 'function') {
        global.AndroidBridge.shareText(title, shareText);
        return;
      }
    } catch (_) {}
    if (navigator.share) {
      navigator.share({ title: title, text: title, url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        AE.toast(AE.t('Link copied', 'لنک کاپی ہو گیا'));
      }).catch(function () { AE.toast(url); });
    } else {
      AE.toast(url);
    }
  }

  // =========================================================================
  // YOUTUBE POSTMESSAGE BRIDGE
  // =========================================================================
  function sendPlayerCmd(iframe, func, args) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify({
        event: 'command',
        func: func,
        args: args || []
      }), 'https://www.youtube.com');
    } catch (_) {}
  }

  function initPlayerHandshake(iframe) {
    if (!iframe) return;
    var started = false;
    var startPing = function () {
      if (started) return;
      started = true;
      var tries = 0;
      var ping = function () {
        if (!iframe || !iframe.contentWindow || !document.body.contains(iframe)) return;
        try {
          iframe.contentWindow.postMessage(JSON.stringify({
            event: 'listening',
            id: 1,
            channel: 'widget'
          }), 'https://www.youtube.com');
        } catch (_) {}
        tries++;
        if (tries < 5) setTimeout(ping, 650);
      };
      setTimeout(ping, 250);
    };
    iframe.addEventListener('load', startPing, { once: true });
    setTimeout(startPing, 2200);
  }

  function claimBayanaatAudioFocus() {
    try {
      if (typeof AE.stopAudio === 'function') AE.stopAudio();
    } catch (_) {}
    try {
      document.dispatchEvent(new CustomEvent('ae:audio-change', {
        detail: { playing: true, source: 'bayanaat' }
      }));
    } catch (_) {}
  }

  function handlePlayerMessage(ev) {
    if (!ev || (ev.origin !== 'https://www.youtube.com' && ev.origin !== 'https://www.youtube-nocookie.com')) return;
    var miniIframe = document.querySelector('#ae-yt-miniplayer iframe');
    var shortsWin = (runtime.shortsIframe && document.body.contains(runtime.shortsIframe)) ? runtime.shortsIframe.contentWindow : null;
    var watchWin = (runtime.watchIframe && document.body.contains(runtime.watchIframe)) ? runtime.watchIframe.contentWindow : null;
    var miniWin = (miniIframe && document.body.contains(miniIframe)) ? miniIframe.contentWindow : null;
    if (!ev.source || (ev.source !== shortsWin && ev.source !== watchWin && ev.source !== miniWin)) return;
    if (typeof ev.data !== 'string' || ev.data.charAt(0) !== '{') return;
    var msg;
    try { msg = JSON.parse(ev.data); } catch (_) { return; }
    if (!msg || !msg.info) return;

    var info = msg.info;
    // Update active Shorts reel player state & live progress bar if on bayanaat-shorts
    if (shortsWin && ev.source === shortsWin) {
      if (typeof info.currentTime === 'number' && isFinite(info.currentTime)) runtime.shortsCurTime = info.currentTime;
      if (typeof info.duration === 'number' && isFinite(info.duration) && info.duration > 0) runtime.shortsDur = info.duration;
      if (typeof info.muted === 'boolean') {
        runtime.shortsMuted = info.muted;
        var mBtn = document.querySelector('.ae-bay-reel-slide.is-active-slide [data-reel="mute"]');
        if (mBtn) mBtn.innerHTML = ico(runtime.shortsMuted ? 'vol_off' : 'vol_on', 20);
      }
      if (typeof info.playerState === 'number') {
        runtime.shortsPlaying = (info.playerState === 1 || info.playerState === 3);
        if (info.playerState === 1) claimBayanaatAudioFocus();
      }
      if (runtime.shortsDur > 0) {
        var fill = document.querySelector('.ae-bay-reel-slide.is-active-slide .ae-bay-reel-prog-fill');
        if (fill) fill.style.width = Math.min(100, Math.round((runtime.shortsCurTime / runtime.shortsDur) * 100)) + '%';
      }
      return;
    }

    var expectedWin = runtime.miniActive ? miniWin : watchWin;
    if (!expectedWin || ev.source !== expectedWin) return;
    var activeId = runtime.miniActive ? runtime.miniId : runtime.watchId;
    if (!activeId) return;

    if (typeof info.currentTime === 'number' && isFinite(info.currentTime)) {
      runtime.currentTime = info.currentTime;
    }
    if (typeof info.duration === 'number' && isFinite(info.duration) && info.duration > 0) {
      runtime.duration = info.duration;
    }
    if (typeof info.playbackRate === 'number' && isFinite(info.playbackRate)) {
      runtime.speed = info.playbackRate;
    }
    if (typeof info.muted === 'boolean') {
      runtime.muted = info.muted;
    }
    if (typeof info.playerState === 'number') {
      runtime.playerState = info.playerState;
      if (info.playerState === 1) {
        claimBayanaatAudioFocus();
        runtime.miniPaused = false;
      } else if (info.playerState === 2) {
        runtime.miniPaused = true;
      } else if (info.playerState === 0) {
        saveVideoProgress(activeId, runtime.duration || runtime.currentTime, runtime.duration);
        if (runtime.sleepMode === -1) {
          clearSleepTimer();
          AE.toast(AE.t('Sleep timer ended', 'ٹائمر مکمل ہو گیا'));
          return;
        }
        var bs = getBayState();
        if (bs.autoplay && !runtime.miniActive && AE.getActiveContext().screen === 'bayanaat-watch') {
          var nextId = getNextVideoId(activeId, runtime.watchPlaylistId);
          if (nextId) {
            AE.navigate('bayanaat-watch', { id: nextId, playlist: runtime.watchPlaylistId || '' });
          }
        }
      }
      syncControlBarUi();
      syncMiniPlayerUi();
    }

    var now = Date.now();
    if (runtime.currentTime > 3 && (now - runtime.lastProgressSaveTs) > 5000) {
      runtime.lastProgressSaveTs = now;
      saveVideoProgress(activeId, runtime.currentTime, runtime.duration);
    }

    updateTimeReadoutUi();
    updateMiniProgressUi();
  }

  global.addEventListener('message', handlePlayerMessage);

  document.addEventListener('ae:audio-change', function (ev) {
    if (ev && ev.detail && ev.detail.source === 'bayanaat') return;
    var otherPlaying = Boolean((ev && ev.detail && ev.detail.playing) || (AE.audioState && AE.audioState.playing));
    if (otherPlaying) {
      pauseActivePlayback();
    }
  });

  function pauseActivePlayback() {
    if (runtime.watchIframe && document.body.contains(runtime.watchIframe)) {
      sendPlayerCmd(runtime.watchIframe, 'pauseVideo');
    }
    if (runtime.shortsIframe && document.body.contains(runtime.shortsIframe)) {
      sendPlayerCmd(runtime.shortsIframe, 'pauseVideo');
      runtime.shortsPlaying = false;
    }
    var miniFrame = document.querySelector('#ae-yt-miniplayer iframe');
    if (miniFrame) {
      sendPlayerCmd(miniFrame, 'pauseVideo');
      runtime.miniPaused = true;
      syncMiniPlayerUi();
    }
  }

  // =========================================================================
  // SLEEP TIMER
  // =========================================================================
  function clearSleepTimer() {
    if (runtime.sleepTimerId) {
      clearInterval(runtime.sleepTimerId);
      runtime.sleepTimerId = null;
    }
    runtime.sleepMode = 0;
    runtime.sleepEndTs = 0;
    syncControlBarUi();
  }

  function setSleepTimer(minutes) {
    clearSleepTimer();
    if (!minutes) {
      AE.toast(AE.t('Sleep timer off', 'ٹائمر بند'));
      return;
    }
    runtime.sleepMode = minutes;
    if (minutes === -1) {
      AE.toast(AE.t('Stops after this bayan', 'اس بیان کے بعد رک جائے گا'));
      syncControlBarUi();
      return;
    }
    runtime.sleepEndTs = Date.now() + minutes * 60000;
    AE.toast(AE.t('Sleep timer: ' + minutes + ' min', 'ٹائمر: ' + minutes + ' منٹ'));
    runtime.sleepTimerId = setInterval(function () {
      var rem = runtime.sleepEndTs - Date.now();
      if (rem <= 0) {
        pauseActivePlayback();
        clearSleepTimer();
        AE.toast(AE.t('Sleep timer ended', 'ٹائمر مکمل، ویڈیو روک دی گئی'));
      } else {
        syncControlBarUi();
      }
    }, 5000);
    syncControlBarUi();
  }

  // =========================================================================
  // PERSISTENT MINI-PLAYER (Desktop 340px Floating Card / Mobile 64px Bar!)
  // =========================================================================
  function ensureMiniPlayerEl() {
    var el = document.getElementById('ae-yt-miniplayer');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'ae-yt-miniplayer';
    el.className = 'ae-yt-miniplayer';
    el.hidden = true;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', AE.t('Now Playing', 'بیان چل رہا ہے'));
    document.body.appendChild(el);
    return el;
  }

  function closeMiniPlayer() {
    var el = document.getElementById('ae-yt-miniplayer');
    if (el) {
      el.innerHTML = '';
      el.hidden = true;
    }
    document.body.classList.remove('ae-has-miniplayer');
    runtime.miniActive = false;
    runtime.miniId = null;
    runtime.miniPlaylistId = null;
    runtime.miniStartSec = 0;
    runtime.miniPaused = false;
    runtime.playerState = -1;
    runtime.currentTime = 0;
    runtime.duration = 0;
  }

  function syncMiniPlayerUi() {
    var btn = document.querySelector('#ae-yt-miniplayer [data-mini-act="toggle"]');
    if (btn) btn.innerHTML = ico(runtime.miniPaused ? 'play' : 'pause', 18);
  }

  function updateMiniProgressUi() {
    var fill = document.querySelector('#ae-yt-miniplayer .ae-yt-mini-prog-fill');
    if (!fill || !runtime.duration) return;
    var pct = Math.min(100, Math.max(0, Math.round((runtime.currentTime / runtime.duration) * 100)));
    fill.style.width = pct + '%';
  }

  function openMiniPlayer(videoId, startSec, playlistId, handoffAutoplay) {
    if (!isValidId(videoId)) return;
    var cat = normalizeCatalog();
    var item = itemsById[videoId];
    var el = ensureMiniPlayerEl();
    var autoHandoff = Boolean(handoffAutoplay);
    runtime.miniActive = true;
    runtime.miniId = videoId;
    runtime.miniPlaylistId = playlistId || null;
    runtime.miniStartSec = Math.floor(Number(startSec) || 0);
    runtime.miniPaused = !autoHandoff;
    runtime.playerState = -1;
    runtime.currentTime = runtime.miniStartSec;
    runtime.duration = item ? (item.d || 0) : 0;
    var pct = getProgressPct(videoId);
    var miniTitleText = item ? item.t : 'Now Playing';
    var miniTitleSa = scriptAttrs(miniTitleText, 'ae-yt-mini-title');
    var miniChText = AE.t(cat.channel.name, cat.channel.nameUr || cat.channel.name);
    var miniChSa = scriptAttrs(miniChText, 'ae-yt-mini-ch');

    var src = buildEmbedUrl(videoId, runtime.miniStartSec, false, { handoffAutoplay: autoHandoff });
    el.innerHTML =
      '<div class="ae-yt-mini-prog"><div class="ae-yt-mini-prog-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="ae-yt-mini-stage">' +
        '<iframe src="' + AE.esc(src) + '" ' +
          'referrerpolicy="strict-origin-when-cross-origin" ' +
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
          'allowfullscreen ' +
          'title="' + AE.esc(item ? item.t : 'Bayan') + '"></iframe>' +
      '</div>' +
      '<div class="ae-yt-mini-bar">' +
        '<div class="ae-yt-mini-meta" data-mini-act="expand" role="button" tabindex="0" aria-label="' + AE.esc(AE.t('Expand player', 'پلیئر بڑا کریں')) + '">' +
          '<div class="' + miniTitleSa.cls + '"' + miniTitleSa.attrs + '>' + AE.esc(miniTitleText) + '</div>' +
          '<div class="' + miniChSa.cls + '"' + miniChSa.attrs + '>' + AE.esc(miniChText) + '</div>' +
        '</div>' +
        '<div class="ae-yt-mini-btns">' +
          '<button type="button" class="ae-yt-mini-btn" data-mini-act="toggle" aria-label="Play / Pause">' + ico(runtime.miniPaused ? 'play' : 'pause', 18) + '</button>' +
          '<button type="button" class="ae-yt-mini-btn" data-mini-act="next" aria-label="Next">' + ico('next', 18) + '</button>' +
          '<button type="button" class="ae-yt-mini-btn" data-mini-act="expand" aria-label="Expand">' + ico('expand', 17) + '</button>' +
          '<button type="button" class="ae-yt-mini-btn" data-mini-act="close" aria-label="Close">' + ico('close', 18) + '</button>' +
        '</div>' +
      '</div>';
    el.hidden = false;
    document.body.classList.add('ae-has-miniplayer');
    if (autoHandoff) claimBayanaatAudioFocus();

    var ifr = el.querySelector('iframe');
    initPlayerHandshake(ifr);

    el.onkeydown = function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        var meta = ev.target && ev.target.closest && ev.target.closest('.ae-yt-mini-meta[data-mini-act]');
        if (meta) {
          ev.preventDefault();
          meta.click();
        }
      }
    };
    el.onclick = function (ev) {
      var btn = ev.target.closest('[data-mini-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-mini-act');
      if (act === 'close') {
        saveVideoProgress(runtime.miniId, runtime.currentTime, runtime.duration);
        closeMiniPlayer();
      } else if (act === 'expand') {
        var vid = runtime.miniId;
        var pl = runtime.miniPlaylistId;
        var cur = Math.floor(runtime.currentTime || runtime.miniStartSec || 0);
        var wasPlaying = (!runtime.miniPaused && runtime.playerState === 1);
        if (cur > 3) saveVideoProgress(vid, cur, runtime.duration);
        closeMiniPlayer();
        AE.navigate('bayanaat-watch', { id: vid, playlist: pl || '', start: cur, handoffAutoplay: wasPlaying });
      } else if (act === 'toggle') {
        var f = el.querySelector('iframe');
        if (runtime.miniPaused) {
          claimBayanaatAudioFocus();
          sendPlayerCmd(f, 'playVideo');
          runtime.miniPaused = false;
        } else {
          sendPlayerCmd(f, 'pauseVideo');
          runtime.miniPaused = true;
        }
        syncMiniPlayerUi();
      } else if (act === 'next') {
        var nid = getNextVideoId(runtime.miniId, runtime.miniPlaylistId);
        if (nid) openMiniPlayer(nid, 0, runtime.miniPlaylistId, false);
      }
    };
  }

  function minimizeToBayanaatFeed(vid, startSec, plId) {
    var wasPlaying = (runtime.playerState === 1);
    var liveDur = runtime.duration;
    if (startSec > 3) saveVideoProgress(vid, startSec, liveDur);
    openMiniPlayer(vid, startSec, plId, wasPlaying);
    // Always land on Bayanaat channel feed so user can keep browsing videos
    var prev = (AE.navStack && AE.navStack.length >= 2) ? AE.navStack[AE.navStack.length - 2] : null;
    if (prev && prev.route === 'bayanaat') {
      AE.back();
    } else {
      AE.navigate('bayanaat', {}, { replace: true });
    }
  }

  // =========================================================================
  // FILTERING, SORTING, RECOMMENDATIONS & UP NEXT
  // =========================================================================
  function getItemsByKind(kind) {
    var cat = normalizeCatalog();
    return cat.items.filter(function (it) { return it.k === kind; });
  }

  function applySort(list, sortKey) {
    var arr = list.slice();
    if (sortKey === 'popular') {
      arr.sort(function (a, b) { return (b.v || 0) - (a.v || 0); });
    } else if (sortKey === 'oldest') {
      arr.sort(function (a, b) { return (b.idx || 0) - (a.idx || 0); });
    } else {
      arr.sort(function (a, b) { return (a.idx || 0) - (b.idx || 0); });
    }
    return arr;
  }

  function applyTopic(list, topicId) {
    if (!topicId || topicId === 'all') return list;
    var tf = null;
    for (var i = 0; i < TOPIC_FILTERS.length; i++) {
      if (TOPIC_FILTERS[i].id === topicId) { tf = TOPIC_FILTERS[i]; break; }
    }
    if (!tf || !tf.re || (tf.fid && !fmVis(tf.fid))) return list;
    return list.filter(function (it) { return tf.re.test(it.t); });
  }

  function searchCatalog(query) {
    var cat = normalizeCatalog();
    var rawQ = String(query || '').trim().slice(0, 200);
    var q = rawQ.toLowerCase();
    if (!q) return { items: [], playlists: [] };
    var tokens = q.split(/\s+/).filter(Boolean);
    var eng = global.AESearchEngine;
    var hasSmartScore = !!(eng && typeof eng.scoreSmartOffline === 'function');
    var hasSmartMatch = !!(eng && typeof eng.matchesSmartOffline === 'function');

    var matchedItems = [];
    for (var i = 0; i < cat.items.length; i++) {
      var it = cat.items[i];
      var hayRaw = it.t + ' ' + it.p + ' ' + it.desc;
      var hay = hayRaw.toLowerCase();
      var ok = true;
      var score = 0;
      for (var t = 0; t < tokens.length; t++) {
        var pos = hay.indexOf(tokens[t]);
        if (pos === -1) { ok = false; break; }
        score += (pos < 40 ? 4 : 2);
      }
      if (ok) {
        if (hay.indexOf(q) !== -1) score += 8;
        matchedItems.push({ item: it, score: 100 + score });
      } else if (hasSmartScore) {
        var sSc = eng.scoreSmartOffline(hayRaw, rawQ);
        if (sSc > 0) matchedItems.push({ item: it, score: sSc });
      } else if (hasSmartMatch && eng.matchesSmartOffline(hayRaw, rawQ)) {
        matchedItems.push({ item: it, score: 1 });
      }
    }
    matchedItems.sort(function (a, b) { return b.score - a.score || (b.item.v - a.item.v); });

    var matchedPls = [];
    for (var j = 0; j < cat.playlists.length; j++) {
      var pl = cat.playlists[j];
      var phay = pl.t.toLowerCase();
      var pok = true;
      for (var k = 0; k < tokens.length; k++) {
        if (phay.indexOf(tokens[k]) === -1) { pok = false; break; }
      }
      if (pok) {
        matchedPls.push({ pl: pl, score: 100 + (phay.indexOf(q) !== -1 ? 10 : 0) });
      } else if (hasSmartScore) {
        var pSc = eng.scoreSmartOffline(pl.t, rawQ);
        if (pSc > 0) matchedPls.push({ pl: pl, score: pSc });
      } else if (hasSmartMatch && eng.matchesSmartOffline(pl.t, rawQ)) {
        matchedPls.push({ pl: pl, score: 1 });
      }
    }
    matchedPls.sort(function (a, b) { return b.score - a.score; });

    return {
      items: matchedItems.map(function (x) { return x.item; }),
      playlists: matchedPls.map(function (x) { return x.pl; })
    };
  }

  function getActiveQueueList(playlistId) {
    normalizeCatalog();
    var bs = getBayState();
    if (playlistId && playlistsById[playlistId]) {
      return {
        title: playlistsById[playlistId].t,
        ids: playlistsById[playlistId].vids.slice()
      };
    }
    if (bs.queue.length) {
      return {
        title: AE.t('Play Next', 'اگلی فہرست'),
        ids: bs.queue.slice()
      };
    }
    return null;
  }

  function getNextVideoId(currentId, playlistId) {
    var qObj = getActiveQueueList(playlistId);
    if (qObj && qObj.ids.length) {
      var i = qObj.ids.indexOf(currentId);
      if (i !== -1 && i + 1 < qObj.ids.length) return qObj.ids[i + 1];
      if (i === -1 && qObj.ids[0] !== currentId) return qObj.ids[0];
    }
    var recs = getUpNextRecommendations(currentId, 'all');
    return recs.length ? recs[0].id : null;
  }

  function getPrevVideoId(currentId, playlistId) {
    var qObj = getActiveQueueList(playlistId);
    if (qObj && qObj.ids.length) {
      var i = qObj.ids.indexOf(currentId);
      if (i > 0) return qObj.ids[i - 1];
    }
    return null;
  }

  function getUpNextRecommendations(currentId, filter) {
    var cat = normalizeCatalog();
    var cur = itemsById[currentId];
    var pool = cat.items.filter(function (it) { return it.id !== currentId && it.k !== 's'; });

    if (filter === 'latest') return applySort(pool, 'latest').slice(0, 20);
    if (filter === 'popular') return applySort(pool, 'popular').slice(0, 20);

    var stopWords = { peer: 1, talha: 1, qasmi: 1, naqshbandi: 1, mujaddidi: 1, official: 1, bayan: 1, live: 1, the: 1, and: 1, ki: 1, ka: 1, ke: 1, se: 1, ko: 1, aur: 1, hai: 1, mein: 1, par: 1 };
    var words = cur ? cur.t.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff\s]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length > 2 && !stopWords[w];
    }) : [];

    var scored = [];
    for (var i = 0; i < pool.length; i++) {
      var it = pool[i];
      var sc = 0;
      if (cur && it.k === cur.k) sc += 2;
      if (words.length) {
        var low = it.t.toLowerCase();
        for (var w = 0; w < words.length; w++) {
          if (low.indexOf(words[w]) !== -1) sc += 5;
        }
      }
      if (filter === 'related' && sc < 5) continue;
      sc += Math.min(3, Math.log10((it.v || 10) + 1) * 0.5);
      scored.push({ it: it, sc: sc });
    }
    scored.sort(function (a, b) { return b.sc - a.sc || (a.it.idx - b.it.idx); });
    return scored.slice(0, 20).map(function (x) { return x.it; });
  }

  // =========================================================================
  // RENDER HELPERS (Cards, Carousels, Sheets)
  // =========================================================================
  function renderVideoCardHtml(it, opts) {
    opts = opts || {};
    var cat = normalizeCatalog();
    var dur = formatDuration(it.d);
    var pct = getProgressPct(it.id);
    var metaParts = [];
    if (it.p) metaParts.push(it.p);
    var bs = getBayState();
    var isUnread = bs.unreadIds.indexOf(it.id) !== -1;
    var inWL = bs.watchLater.indexOf(it.id) !== -1;
    var inQ = bs.queue.indexOf(it.id) !== -1;
    var wlLbl = inWL ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں');
    var qLbl = inQ ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست');
    var titleSa = scriptAttrs(it.t, 'ae-bay-card-title');
    var chText = AE.t('Peer Talha Qasmi Naqshbandi', 'پیر طلحہ قاسمی نقشبندی');
    var chSa = scriptAttrs(chText, 'ae-bay-card-ch');
    var metaText = metaParts.join(' · ');
    var metaSa = scriptAttrs(metaText, 'ae-bay-card-meta');

    return (
      '<article class="ae-bay-card" data-bay-play="' + AE.esc(it.id) + '" ' +
        (opts.playlistId ? ('data-bay-pl="' + AE.esc(opts.playlistId) + '" ') : '') +
        'tabindex="0" role="button">' +
        '<div class="ae-bay-thumb is-local-art">' +
          '<img src="' + AE.esc(thumbUrl(it.id, 'mq')) + '" ' +
            'alt="' + AE.esc(it.t) + '" decoding="async">' +
          (isUnread ? '<span class="ae-bay-new-tag">' + AE.esc(AE.t('NEW', 'نیا')) + '</span>' : '') +
          '<div class="ae-bay-hover-acts">' +
            '<button type="button" class="ae-bay-hover-btn' + (inWL ? ' is-saved' : '') + '" data-quick-wl="' + AE.esc(it.id) + '" title="' + AE.esc(wlLbl) + '" aria-label="' + AE.esc(wlLbl) + '">' + ico('clock', 16) + '</button>' +
            '<button type="button" class="ae-bay-hover-btn' + (inQ ? ' is-saved' : '') + '" data-quick-q="' + AE.esc(it.id) + '" title="' + AE.esc(qLbl) + '" aria-label="' + AE.esc(qLbl) + '">' + ico('queue_add', 16) + '</button>' +
          '</div>' +
          (dur ? '<span class="ae-bay-dur">' + AE.esc(dur) + '</span>'
               : (it.k === 'l' ? '<span class="ae-bay-dur">' + AE.esc(AE.t('Majlis', 'مجلس')) + '</span>' : '')) +
          '<div class="ae-bay-card-hover-play">' + ico('play_circle', 42) + '</div>' +
          (pct > 0 ? '<div class="ae-bay-prog-bar"><div class="ae-bay-prog-fill" style="width:' + pct + '%"></div></div>' : '') +
        '</div>' +
        '<div class="ae-bay-card-body">' +
          (opts.showAvatar ? '<img class="ae-bay-card-av" src="' + AE.esc(cat.channel.avatar) + '" alt="" decoding="async">' : '') +
          '<div class="ae-bay-card-text">' +
            '<h4 class="' + titleSa.cls + '"' + titleSa.attrs + '>' + AE.esc(it.t) + '</h4>' +
            (opts.showAvatar ? '<div class="' + chSa.cls + '"' + chSa.attrs + '>' + AE.esc(chText) + '</div>' : '') +
            (metaParts.length ? '<div class="' + metaSa.cls + '"' + metaSa.attrs + '>' + AE.esc(metaText) + '</div>' : '') +
          '</div>' +
          '<button type="button" class="ae-bay-card-menu" data-bay-more="' + AE.esc(it.id) + '" aria-label="More options">' + ico('more_vert', 19) + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderShortCardHtml(it) {
    var stSa = scriptAttrs(it.t, 'ae-bay-short-title');
    return (
      '<article class="ae-bay-short-card" data-bay-short="' + AE.esc(it.id) + '" tabindex="0" role="button">' +
        '<div class="ae-bay-short-thumb is-local-art">' +
          '<img src="' + AE.esc(thumbUrl(it.id, 'hq')) + '" ' +
            'alt="' + AE.esc(it.t) + '" decoding="async">' +
          '<div class="ae-bay-card-hover-play">' + ico('play_circle', 36) + '</div>' +
        '</div>' +
        '<h4 class="' + stSa.cls + '"' + stSa.attrs + '>' + AE.esc(it.t) + '</h4>' +
      '</article>'
    );
  }

  function renderPlaylistCardHtml(pl) {
    var cntLabel = countVideosLabel(pl.vids.length);
    var plTitleSa = scriptAttrs(pl.t, 'ae-bay-card-title');
    var plMetaText = AE.t('Series · ' + cntLabel, 'سلسلہ · ' + cntLabel);
    var plMetaSa = scriptAttrs(plMetaText, 'ae-bay-card-meta');
    return (
      '<article class="ae-bay-pl-card" data-bay-open-pl="' + AE.esc(pl.id) + '" tabindex="0" role="button">' +
        '<div class="ae-bay-pl-stack">' +
          '<div class="ae-bay-pl-thumb is-local-art">' +
            '<img src="' + AE.esc(thumbUrl(pl.tv, 'mq')) + '" ' +
              'alt="' + AE.esc(pl.t) + '" decoding="async">' +
            '<div class="ae-bay-pl-playall">' + ico('play', 17) + '<span>' + AE.esc(AE.t('View Series', 'سلسلہ دیکھیں')) + '</span></div>' +
            '<span class="ae-bay-pl-count">' + ico('playlist', 15) + AE.esc(cntLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="ae-bay-card-text">' +
          '<h4 class="' + plTitleSa.cls + '"' + plTitleSa.attrs + '>' + AE.esc(pl.t) + '</h4>' +
          '<div class="' + plMetaSa.cls + '"' + plMetaSa.attrs + '>' + AE.esc(plMetaText) + '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function wrapShelfCarousel(innerHtml, isShorts) {
    return (
      '<div class="ae-bay-carousel-wrap' + (isShorts ? ' is-shorts' : '') + '">' +
        '<button type="button" class="ae-bay-scroll-arrow is-prev" data-carousel-dir="-1" aria-label="Scroll left" hidden>' + ico('chev_left', 20) + '</button>' +
        '<div class="' + (isShorts ? 'ae-bay-shorts-row' : 'ae-bay-row') + '" data-carousel-track="1">' + innerHtml + '</div>' +
        '<button type="button" class="ae-bay-scroll-arrow is-next" data-carousel-dir="1" aria-label="Scroll right">' + ico('chev_right', 20) + '</button>' +
      '</div>'
    );
  }

  function wireCarousels(root) {
    if (!root) return;
    var wraps = root.querySelectorAll('.ae-bay-carousel-wrap');
    for (var i = 0; i < wraps.length; i++) {
      (function (wrap) {
        var track = wrap.querySelector('[data-carousel-track]');
        var prev = wrap.querySelector('.is-prev');
        var next = wrap.querySelector('.is-next');
        if (!track || !prev || !next) return;
        var updateArrows = function () {
          var maxScroll = track.scrollWidth - track.clientWidth;
          prev.hidden = track.scrollLeft <= 8;
          next.hidden = maxScroll <= 8 || track.scrollLeft >= (maxScroll - 8);
        };
        track.addEventListener('scroll', updateArrows, { passive: true });
        prev.addEventListener('click', function (ev) {
          ev.stopPropagation();
          track.scrollBy({ left: -Math.round(track.clientWidth * 0.78), behavior: 'smooth' });
        });
        next.addEventListener('click', function (ev) {
          ev.stopPropagation();
          track.scrollBy({ left: Math.round(track.clientWidth * 0.78), behavior: 'smooth' });
        });
        setTimeout(updateArrows, 60);
      })(wraps[i]);
    }
  }

  function wireImageFallbacks(root) {
    if (!root) return;
    var imgs = root.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        var applyFallback = function () {
          var fb = img.getAttribute('data-fb');
          if (fb && img.getAttribute('src') !== fb && img.src !== fb) {
            img.removeAttribute('data-fb');
            img.src = fb;
            return;
          }
          var host = img.closest('.ae-bay-thumb, .ae-bay-short-thumb, .ae-bay-pl-thumb, .ae-bay-upnext-thumb, .ae-bay-track-thumb, .ae-bay-reel-stage');
          if (host) {
            host.classList.add('is-poster-fallback');
            img.style.display = 'none';
            if (!host.querySelector('.ae-bay-poster-fallback-badge')) {
              var badge = document.createElement('div');
              badge.className = 'ae-bay-poster-fallback-badge';
              badge.setAttribute('aria-hidden', 'true');
              badge.innerHTML = ico('play_circle', 42) + '<span>Al-Ehsan Bayanaat</span>';
              host.appendChild(badge);
            }
          }
        };
        img.addEventListener('error', applyFallback);
        if (img.complete && img.naturalWidth === 0) applyFallback();
      })(imgs[i]);
    }
  }

  function formatChannelNameWithVerified(name) {
    var parts = String(name || '').trim().split(/\s+/);
    if (parts.length <= 1) {
      return '<span class="ae-bay-name-tail">' + AE.esc(name) + ico('verified', 18, 'ae-bay-verified') + '</span>';
    }
    var last = parts.pop();
    return AE.esc(parts.join(' ')) + ' <span class="ae-bay-name-tail">' + AE.esc(last) + ico('verified', 18, 'ae-bay-verified') + '</span>';
  }

  function openVideoOptionsSheet(videoId) {
    var it = itemsById[videoId];
    if (!it) return;
    var bs = getBayState();
    var inWL = bs.watchLater.indexOf(videoId) !== -1;
    var inQ = bs.queue.indexOf(videoId) !== -1;
    var inLike = bs.liked.indexOf(videoId) !== -1;

    var sheetTitleSa = scriptAttrs(it.t, '');
    var html =
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<div' + (sheetTitleSa.cls ? ' class="' + sheetTitleSa.cls + '"' : '') + sheetTitleSa.attrs + ' style="font-weight:700;font-size:0.95rem;margin-bottom:4px;line-height:1.4;">' + AE.esc(it.t) + '</div>' +
        '<button type="button" class="ae-btn ae-btn-block" data-opt="play">' + ico('play', 18) + '<span>' + AE.esc(AE.t('Play Now', 'ابھی چلائیں')) + '</span></button>' +
        '<button type="button" class="ae-btn ae-btn-block" data-opt="queue">' + ico(inQ ? 'queue_remove' : 'queue_add', 18) + '<span>' + AE.esc(inQ ? AE.t('Remove from Play Next', 'اگلی فہرست سے ہٹائیں') : AE.t('Add to Play Next', 'اگلی فہرست میں شامل کریں')) + '</span></button>' +
        '<button type="button" class="ae-btn ae-btn-block" data-opt="wl">' + ico('clock', 18) + '<span>' + AE.esc(inWL ? AE.t('Remove from Saved', 'محفوظ سے ہٹائیں') : AE.t('Save', 'محفوظ کریں')) + '</span></button>' +
        '<button type="button" class="ae-btn ae-btn-block" data-opt="like">' + ico('heart', 18) + '<span>' + AE.esc(inLike ? AE.t('Remove from Favorites', 'پسندیدہ سے ہٹائیں') : AE.t('Add to Favorites', 'پسندیدہ میں شامل کریں')) + '</span></button>' +
        '<button type="button" class="ae-btn ae-btn-block" data-opt="share">' + ico('share', 18) + '<span>' + AE.esc(AE.t('Share Link', 'لنک شیئر کریں')) + '</span></button>' +
      '</div>';

    AE.openSheet(AE.t('Bayan Options', 'بیان کے اختیارات'), html, function (body) {
      body.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-opt]');
        if (!btn) return;
        var opt = btn.getAttribute('data-opt');
        AE.closeSheet();
        if (opt === 'play') {
          AE.navigate('bayanaat-watch', { id: videoId });
        } else if (opt === 'queue') {
          toggleListId('queue', videoId, 'Added to Play Next', 'اگلی فہرست میں شامل ہو گیا', 'Removed from Play Next', 'اگلی فہرست سے ہٹا دیا گیا');
        } else if (opt === 'wl') {
          toggleListId('watchLater', videoId, 'Saved', 'محفوظ ہو گیا', 'Removed from Saved', 'محفوظ سے ہٹا دیا گیا');
        } else if (opt === 'like') {
          toggleListId('liked', videoId, 'Added to Favorites', 'پسندیدہ میں شامل ہو گیا', 'Removed from Favorites', 'پسندیدہ سے ہٹا دیا گیا');
        } else if (opt === 'share') {
          shareVideo(videoId);
        }
      });
    });
  }

  function openNotificationsSheet() {
    var cat = normalizeCatalog();
    var bs = getBayState();
    var recent = bs.unreadIds.map(function (id) { return itemsById[id]; }).filter(Boolean);
    if (!recent.length) {
      recent = cat.items.filter(function (x) { return x.k !== 's'; }).slice(0, 6);
    }

    var permInfo = '';
    if (typeof global.Notification !== 'undefined' && global.Notification.permission === 'denied') {
      permInfo = '<p class="ae-muted" style="font-size:0.82rem;margin:6px 0 0;">' +
        AE.esc(AE.t('Notifications are turned off in your device settings.', 'اطلاعات آپ کے فون کی سیٹنگز میں بند ہیں۔')) +
      '</p>';
    }

    var html =
      '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">' +
          '<div>' +
            '<div style="font-weight:700;font-size:0.92rem;">' + AE.esc(AE.t('New Bayan Notifications', 'نئے بیانات کی اطلاع')) + '</div>' +
            '<div class="ae-muted" style="font-size:0.8rem;">' + AE.esc(AE.t('Get alerted whenever a new bayan or Live Majlis begins', 'نیا بیان یا لائیو مجلس شروع ہونے پر اطلاع پائیں')) + '</div>' +
            permInfo +
          '</div>' +
          '<button type="button" class="ae-bay-bell-btn ' + (bs.notifyEnabled ? 'is-active' : '') + '" id="ae-sheet-bell-toggle">' +
            ico(bs.notifyEnabled ? 'bell_active' : 'bell', 18) +
            '<span>' + AE.esc(bs.notifyEnabled ? AE.t('On', 'فعال') : AE.t('Enable', 'فعال کریں')) + '</span>' +
          '</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;">' +
          '<strong style="font-size:0.88rem;">' + AE.esc(bs.unreadIds.length ? AE.t('New Bayanaat (' + bs.unreadIds.length + ')', 'نئے بیانات (' + bs.unreadIds.length + ')') : AE.t('Latest Bayanaat', 'تازہ ترین بیانات')) + '</strong>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="ae-bay-chip" id="ae-sheet-check-now">' + AE.esc(AE.t('Check Now', 'ابھی چیک کریں')) + '</button>' +
            (bs.unreadIds.length ? '<button type="button" class="ae-bay-chip" id="ae-sheet-mark-read">' + AE.esc(AE.t('Mark Read', 'پڑھا ہوا')) + '</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="ae-bay-pl-tracklist">' +
          recent.map(function (it) {
            var ntSa = scriptAttrs(it.t, 'ae-bay-track-title');
            return (
              '<div class="ae-bay-track" data-notif-play="' + AE.esc(it.id) + '">' +
                '<div class="ae-bay-track-thumb is-local-art"><img src="' + AE.esc(thumbUrl(it.id, 'mq')) + '" alt="">' +
                  (formatDuration(it.d) ? '<span class="ae-bay-dur" style="font-size:10px;padding:1px 4px;">' + AE.esc(formatDuration(it.d)) + '</span>' : '') +
                '</div>' +
                '<div class="ae-bay-track-info">' +
                  '<div class="' + ntSa.cls + '"' + ntSa.attrs + '>' + AE.esc(it.t) + '</div>' +
                  (it.p ? '<div class="ae-bay-track-meta">' + AE.esc(it.p) + '</div>' : '') +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Bayanaat Notifications', 'بیانات کی اطلاعات'), html, function (body) {
      wireImageFallbacks(body);
      var tog = body.querySelector('#ae-sheet-bell-toggle');
      if (tog) tog.addEventListener('click', function () {
        toggleNotifications();
        AE.closeSheet();
      });
      var chk = body.querySelector('#ae-sheet-check-now');
      if (chk) chk.addEventListener('click', function () {
        AE.toast(AE.t('Checking for new bayans...', 'نئے بیانات چیک کیے جا رہے ہیں...'));
        checkLiveFeed(true).then(function () {
          if (!getBayState().unreadIds.length) {
            AE.toast(AE.t('No new bayans right now', 'ابھی کوئی نیا بیان نہیں ہے'));
          }
        }).catch(function () {});
      });
      var mr = body.querySelector('#ae-sheet-mark-read');
      if (mr) mr.addEventListener('click', function () {
        markAllUnreadSeen();
        AE.closeSheet();
        if (AE.getActiveContext().screen === 'bayanaat') AE.rerender(true);
      });
      body.addEventListener('click', function (ev) {
        var row = ev.target.closest('[data-notif-play]');
        if (!row) return;
        var vid = row.getAttribute('data-notif-play');
        AE.closeSheet();
        AE.navigate('bayanaat-watch', { id: vid });
      });
    });
  }

  function openChannelAboutSheet() {
    var cat = normalizeCatalog();
    var ch = cat.channel;
    var html =
      '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<img class="ae-bay-avatar" style="width:56px;height:56px;" src="' + AE.esc(ch.avatar) + '" alt="">' +
          '<div>' +
            '<div style="font-weight:700;font-size:1.02rem;">' + AE.esc(AE.t(ch.name, ch.nameUr || ch.name)) + '</div>' +
            '<div class="ae-muted" style="font-size:0.84rem;">' + AE.esc(countVideosLabel(cat.items.length)) + '</div>' +
          '</div>' +
        '</div>' +
        '<p style="margin:0;white-space:pre-line;font-size:0.9rem;line-height:1.65;">' + AE.esc(ch.desc) + '</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-bay-open-silsilah">' +
            ico('tree', 18) +
            '<span>' + AE.esc(AE.t('View Shajrah Tayyibah', 'شجرہ طیبہ دیکھیں')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('About Channel', 'چینل کے بارے میں'), html, function (body) {
      var sb = body.querySelector('#ae-bay-open-silsilah');
      if (sb) sb.addEventListener('click', function () {
        AE.closeSheet();
        AE.navigate('mamulat-rabt');
      });
    });
  }

  // =========================================================================
  // VIEW 1: CHANNEL HOME / VIDEOS / SHORTS / LIVE / PLAYLISTS / LIBRARY
  // =========================================================================
  AE.registerView('bayanaat', function (container, params) {
    params = params || {};
    var hasExplicitParams = Boolean(params.tab || params.playlist || typeof params.query === 'string');
    if (params.tab) {
      runtime.tab = params.tab;
      runtime.pageCount = 1;
    }
    if (params.playlist) {
      runtime.tab = 'playlists';
      runtime.activePlaylistId = params.playlist;
      runtime.pageCount = 1;
    } else if (params.tab && params.tab !== 'playlists') {
      runtime.activePlaylistId = null;
    }
    if (typeof params.query === 'string') {
      runtime.searchQuery = params.query;
      runtime.searchOpen = Boolean(params.query);
    } else if (params.tab || params.playlist || !hasExplicitParams) {
      runtime.searchQuery = '';
      runtime.searchOpen = false;
      if (!hasExplicitParams) runtime.topic = 'all';
    }

    var cat = normalizeCatalog();
    var ch = cat.channel;
    var bs = getBayState();
    var urCls = AE.isUr() ? ' ae-ur' : '';

    var inPlaylistDetail = (runtime.tab === 'playlists' && fmVis('bayanaat_playlists') && runtime.activePlaylistId && playlistsById[runtime.activePlaylistId] && !runtime.searchQuery.trim());

    AE.setTopbar({
      title: inPlaylistDetail ? playlistsById[runtime.activePlaylistId].t : AE.t('Bayanaat', 'بیانات'),
      productKey: null,
      showSearch: true,
      showLang: true
    });

    checkLiveFeed(false);

    // Dedicated Playlist Detail Screen (starts immediately at top of screen, just like YouTube!)
    if (inPlaylistDetail) {
      container.innerHTML = '<div class="ae-bay" id="ae-bay-root">' + renderPlaylistDetailHtml(cat, playlistsById[runtime.activePlaylistId]) + '</div>';
      var plRoot = container.querySelector('#ae-bay-root');
      wireImageFallbacks(plRoot);
      wireChannelEvents(plRoot);
      return;
    }

    var liveStripHtml = '';
    if (runtime.liveStatus.live && isValidId(runtime.liveStatus.id)) {
      var liveTitleSa = scriptAttrs(runtime.liveStatus.title, 'ae-bay-live-title');
      liveStripHtml =
        '<div class="ae-bay-live-strip" data-bay-play="' + AE.esc(runtime.liveStatus.id) + '" role="button" tabindex="0">' +
          '<div class="ae-bay-live-strip-left">' +
            '<span class="ae-bay-live-dot"></span>' +
            '<span class="ae-bay-live-badge">' + AE.esc(AE.t('LIVE NOW', 'ابھی لائیو')) + '</span>' +
            '<span class="' + liveTitleSa.cls + '"' + liveTitleSa.attrs + '>' + AE.esc(runtime.liveStatus.title) + '</span>' +
          '</div>' +
          '<span class="ae-bay-icon-pill" style="min-height:32px;background:var(--bay-live);color:#fff;border-color:var(--bay-live);">' +
            AE.esc(AE.t('Join Live', 'لائیو دیکھیں')) +
          '</span>' +
        '</div>';
    }

    var newBannerHtml = '';
    if (!runtime.newBannerDismissed && bs.unreadIds.length) {
      var newest = itemsById[bs.unreadIds[0]];
      if (newest) {
        var newestSa = scriptAttrs(newest.t, '');
        newBannerHtml =
          '<div class="ae-bay-new-banner">' +
            '<div class="ae-bay-new-banner-body">' +
              ico('bell_active', 20) +
              '<div class="ae-bay-new-banner-text">' +
                '<strong>' + AE.esc(AE.t('New Bayan', 'نیا بیان')) + '</strong>' +
                '<span' + (newestSa.cls ? ' class="' + newestSa.cls + '"' : '') + newestSa.attrs + '>' + AE.esc(newest.t) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="ae-bay-new-banner-actions">' +
              '<button type="button" class="ae-bay-bell-btn is-compact" data-bay-play="' + AE.esc(newest.id) + '">' + AE.esc(AE.t('Watch', 'دیکھیں')) + '</button>' +
              '<button type="button" class="ae-bay-card-menu" id="ae-bay-dismiss-new" aria-label="Dismiss">' + ico('close', 18) + '</button>' +
            '</div>' +
          '</div>';
      }
    }

    var unreadCnt = getUnreadCount();
    var videosList = getItemsByKind('v');
    var streamsList = getItemsByKind('l');
    var shortsList = getItemsByKind('s');

    var headerHtml =
      '<section class="ae-bay-channel">' +
        '<div class="ae-bay-banner">' +
          '<img src="' + AE.esc(ch.banner) + '" alt="' + AE.esc(ch.name) + '" decoding="async">' +
        '</div>' +
        '<div class="ae-bay-channel-body">' +
          '<div class="ae-bay-channel-id">' +
            '<img class="ae-bay-avatar" src="' + AE.esc(ch.avatar) + '" alt="' + AE.esc(ch.name) + '" decoding="async">' +
            '<div class="ae-bay-channel-meta">' +
              '<h1 class="ae-bay-channel-name' + urCls + '">' +
                formatChannelNameWithVerified(AE.t(ch.name, ch.nameUr || ch.name)) +
              '</h1>' +
              '<div class="ae-bay-channel-stats">' +
                '<span>' + AE.esc(countVideosLabel(cat.items.length)) + '</span>' +
              '</div>' +
              '<div class="ae-bay-channel-desc-row" id="ae-bay-about-snip" role="button" tabindex="0">' +
                '<p class="ae-bay-channel-desc-snip">' + AE.esc(ch.desc) + '</p>' +
                '<span class="ae-bay-channel-more-lnk">' + AE.esc(AE.t('more', 'مزید')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-channel-actions">' +
                '<button type="button" class="ae-bay-bell-btn ' + (bs.notifyEnabled ? 'is-active' : '') + '" id="ae-bay-bell-btn" data-ae-notify-btn="1">' +
                  '<span data-ae-notify-ico="1">' + ico(bs.notifyEnabled ? 'bell_active' : 'bell', 18) + '</span>' +
                  '<span data-ae-notify-lbl="1">' + AE.esc(bs.notifyEnabled ? AE.t('Notifying', 'اطلاع فعال') : AE.t('Notify Me', 'اطلاع پائیں')) + '</span>' +
                  (unreadCnt > 0 ? '<span class="ae-bay-bell-badge" data-ae-bay-badge="1">' + (unreadCnt > 9 ? '9+' : unreadCnt) + '</span>' : '<span class="ae-bay-bell-badge" data-ae-bay-badge="1" hidden></span>') +
                '</button>' +
                '<a class="ae-bay-yt-sub-btn" href="https://www.youtube.com/@hmstalhaqasmi?sub_confirmation=1" target="_blank" rel="noopener noreferrer">' +
                  ico('youtube', 18) +
                  '<span>' + AE.esc(AE.t('Subscribe on YouTube', 'یوٹیوب چینل سبسکرائب کریں')) + '</span>' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';

    var tabsDef = fmOrder([
      { fid: 'bayanaat_home',      id: 'home',      en: 'Home',      ur: 'ہوم',        cnt: '' },
      { fid: 'bayanaat_videos',    id: 'videos',    en: 'Videos',    ur: 'ویڈیوز',     cnt: videosList.length },
      { fid: 'bayanaat_shorts',    id: 'shorts',    en: 'Shorts',    ur: 'مختصر کلپس', cnt: shortsList.length },
      { fid: 'bayanaat_live',      id: 'live',      en: 'Live',      ur: 'لائیو',      cnt: streamsList.length },
      { fid: 'bayanaat_playlists', id: 'playlists', en: 'Series',    ur: 'سلسلے',      cnt: cat.playlists.length },
      { fid: 'bayanaat_library',   id: 'library',   en: 'Library',   ur: 'محفوظ',      cnt: (bs.watchLater.length + bs.history.length) || '' }
    ], 'fid');

    var hasVisibleTabs = tabsDef.length > 0;
    if (hasVisibleTabs && !tabsDef.some(function (tb) { return tb.id === runtime.tab; })) {
      runtime.tab = tabsDef[0].id;
      if (runtime.tab !== 'playlists') runtime.activePlaylistId = null;
    }

    var navHtml =
      '<div class="ae-bay-nav-wrap">' +
        '<div class="ae-bay-nav-row">' +
          '<div class="ae-bay-tabs-scroller">' +
            '<div class="ae-bay-tabs" id="ae-bay-tabs" role="tablist">' +
              tabsDef.map(function (tb) {
                var act = runtime.tab === tb.id && !runtime.searchQuery;
                return (
                  '<button type="button" class="ae-bay-tab' + (act ? ' is-active' : '') + urCls + '" data-bay-tab="' + tb.id + '" role="tab" aria-selected="' + (act ? 'true' : 'false') + '">' +
                    '<span>' + AE.esc(fmTitle(tb.fid, tb.en, tb.ur)) + '</span>' +
                    (tb.cnt ? '<span class="ae-bay-tab-count">' + AE.esc(String(tb.cnt)) + '</span>' : '') +
                  '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="ae-bay-inline-search' + ((runtime.searchOpen || runtime.searchQuery) ? ' is-open' : '') + '" id="ae-bay-inline-search">' +
            '<button type="button" class="ae-bay-search-toggle" id="ae-bay-search-toggle" aria-label="Search bayanaat">' + ico('search', 19) + '</button>' +
            ((runtime.searchOpen || runtime.searchQuery)
              ? '<input type="search" id="ae-bay-search-input" class="ae-bay-search-input" value="' + AE.esc(runtime.searchQuery) + '" placeholder="' + AE.esc(AE.t('Search bayanaat...', 'تلاش کریں...')) + '">' +
                '<button type="button" class="ae-bay-search-clear" id="ae-bay-search-clear" aria-label="Close search">' + ico('close', 16) + '</button>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>';

    var bodyHtml = '';
    if (runtime.searchQuery.trim()) {
      bodyHtml = renderSearchResultsHtml(runtime.searchQuery.trim());
    } else if (!hasVisibleTabs) {
      bodyHtml = '<div class="ae-bay-empty">' + ico('library', 40) + '<div>' + AE.esc(AE.t('No Bayanaat sections are currently visible.', 'اس وقت بیانات کا کوئی حصہ ظاہر نہیں ہے۔')) + '</div></div>';
    } else if (runtime.tab === 'home') {
      bodyHtml = renderHomeTabHtml(cat, videosList, streamsList, shortsList, bs);
    } else if (runtime.tab === 'videos') {
      bodyHtml = renderFeedGridTabHtml(videosList, 'v');
    } else if (runtime.tab === 'live') {
      bodyHtml = renderFeedGridTabHtml(streamsList, 'l');
    } else if (runtime.tab === 'shorts') {
      bodyHtml = renderShortsTabHtml(shortsList);
    } else if (runtime.tab === 'playlists') {
      bodyHtml = renderPlaylistsGridHtml(cat);
    } else if (runtime.tab === 'library') {
      bodyHtml = renderLibraryTabHtml(bs);
    }

    container.innerHTML =
      '<div class="ae-bay" id="ae-bay-root">' +
        liveStripHtml +
        newBannerHtml +
        headerHtml +
        navHtml +
        '<div id="ae-bay-body">' + bodyHtml + '</div>' +
      '</div>';

    var root = container.querySelector('#ae-bay-root');
    wireImageFallbacks(root);
    wireCarousels(root);
    wireChannelEvents(root);

    // Ensure active tab is scrolled cleanly into view on narrow mobile screens
    var actTab = root ? root.querySelector('.ae-bay-tab.is-active') : null;
    if (actTab && typeof actTab.scrollIntoView === 'function') {
      try { actTab.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (_) {}
    }
  });

  function renderHomeTabHtml(cat, videosList, streamsList, shortsList, bs) {
    var shelves = fmOrder([
      {
        fid: 'bay_home_continue',
        render: function () {
          var inProg = [];
          for (var h = 0; h < bs.history.length && inProg.length < 10; h++) {
            var hid = bs.history[h];
            var pr = bs.progress[hid];
            var hit = itemsById[hid];
            if (hit && pr && !pr.done && pr.t > 5) inProg.push(hit);
          }
          if (!inProg.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_continue">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('history', 20) + AE.esc(fmTitle('bay_home_continue', 'Continue Watching', 'دیکھنا جاری رکھیں')) + '</h3>' +
                (fmVis('bayanaat_library') ? '<button type="button" class="ae-bay-shelf-more" data-bay-tab="library">' + AE.esc(AE.t('Recent', 'حالیہ')) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(inProg.map(function (it) { return renderVideoCardHtml(it); }).join(''), false) +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_featured',
        render: function () {
          var feat = videosList[0] || streamsList[0] || cat.items[0];
          if (!feat) return '';
          var featDur = formatDuration(feat.d);
          var featTitleSa = scriptAttrs(feat.t, 'ae-bay-featured-title');
          var featMetaText = [feat.p, featDur].filter(Boolean).join(' · ');
          var featMetaSa = scriptAttrs(featMetaText, 'ae-bay-featured-meta');
          return (
            '<section class="ae-bay-featured" data-bay-shelf="bay_home_featured" data-bay-play="' + AE.esc(feat.id) + '" role="button" tabindex="0">' +
              '<div class="ae-bay-thumb is-local-art is-featured-art">' +
                '<img src="' + AE.esc(thumbUrl(feat.id, 'hq')) + '" alt="' + AE.esc(feat.t) + '" decoding="async">' +
                (featDur ? '<span class="ae-bay-dur">' + AE.esc(featDur) + '</span>' : '') +
                '<div class="ae-bay-card-hover-play">' + ico('play_circle', 50) + '</div>' +
              '</div>' +
              '<div class="ae-bay-featured-info">' +
                '<div class="ae-bay-featured-kicker">' + ico('sparkle', 15) + AE.esc(fmTitle('bay_home_featured', 'Latest Bayan', 'تازہ ترین بیان')) + '</div>' +
                '<h2 class="' + featTitleSa.cls + '"' + featTitleSa.attrs + '>' + AE.esc(feat.t) + '</h2>' +
                '<div class="' + featMetaSa.cls + '"' + featMetaSa.attrs + '>' + AE.esc(featMetaText) + '</div>' +
                '<div class="ae-bay-featured-cta">' +
                  '<button type="button" class="ae-btn ae-btn-emerald" style="min-height:36px;padding:0 16px;" data-bay-play="' + AE.esc(feat.id) + '">' + ico('play', 17) + '<span>' + AE.esc(AE.t('Watch Now', 'ابھی دیکھیں')) + '</span></button>' +
                  '<button type="button" class="ae-bay-pill-btn" data-bay-more="' + AE.esc(feat.id) + '">' + ico('queue_add', 17) + '<span>' + AE.esc(AE.t('Save', 'محفوظ کریں')) + '</span></button>' +
                '</div>' +
              '</div>' +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_latest',
        render: function () {
          var startIdx = fmVis('bay_home_featured') ? 1 : 0;
          var latestSlice = videosList.slice(startIdx, startIdx + 12);
          if (!latestSlice.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_latest">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('clock', 20) + AE.esc(fmTitle('bay_home_latest', 'Latest Bayanaat', 'تازہ ترین بیانات')) + '</h3>' +
                (fmVis('bayanaat_videos') ? '<button type="button" class="ae-bay-shelf-more" data-bay-tab="videos">' + AE.esc(AE.t('View all', 'سب دیکھیں')) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(latestSlice.map(function (it) { return renderVideoCardHtml(it); }).join(''), false) +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_shorts',
        render: function () {
          if (!shortsList.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_shorts">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('bolt', 20) + AE.esc(fmTitle('bay_home_shorts', 'Shorts', 'مختصر کلپس')) + '</h3>' +
                (fmVis('bayanaat_shorts') ? '<button type="button" class="ae-bay-shelf-more" data-bay-tab="shorts">' + AE.esc(AE.t('View all', 'سب دیکھیں')) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(shortsList.slice(0, 12).map(renderShortCardHtml).join(''), true) +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_live',
        render: function () {
          if (!streamsList.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_live">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('live', 20) + AE.esc(fmTitle('bay_home_live', 'Live Majalis', 'لائیو مجالس')) + '</h3>' +
                (fmVis('bayanaat_live') ? '<button type="button" class="ae-bay-shelf-more" data-bay-tab="live">' + AE.esc(AE.t('View all', 'سب دیکھیں')) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(streamsList.slice(0, 12).map(function (it) { return renderVideoCardHtml(it); }).join(''), false) +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_popular',
        render: function () {
          var popular = applySort(videosList.concat(streamsList), 'popular').slice(0, 12);
          if (!popular.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_popular">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('trending', 20) + AE.esc(fmTitle('bay_home_popular', 'Popular Bayanaat', 'مقبول بیانات')) + '</h3>' +
                (fmVis('bayanaat_videos') ? '<button type="button" class="ae-bay-shelf-more" data-bay-go-pop="1">' + AE.esc(AE.t('Explore', 'مزید دیکھیں')) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(popular.map(function (it) { return renderVideoCardHtml(it); }).join(''), false) +
            '</section>'
          );
        }
      },
      {
        fid: 'bay_home_series',
        render: function () {
          if (!cat.playlists.length) return '';
          return (
            '<section class="ae-bay-shelf" data-bay-shelf="bay_home_series">' +
              '<div class="ae-bay-shelf-head">' +
                '<h3 class="ae-bay-shelf-title">' + ico('playlist', 20) + AE.esc(fmTitle('bay_home_series', 'Featured Series', 'منتخب سلسلے')) + '</h3>' +
                (fmVis('bayanaat_playlists') ? '<button type="button" class="ae-bay-shelf-more" data-bay-tab="playlists">' + AE.esc(AE.t('All ' + cat.playlists.length, 'تمام ' + cat.playlists.length)) + '</button>' : '') +
              '</div>' +
              wrapShelfCarousel(cat.playlists.slice(0, 10).map(renderPlaylistCardHtml).join(''), false) +
            '</section>'
          );
        }
      }
    ], 'fid');

    if (!shelves.length) {
      return '<div class="ae-bay-empty">' + ico('library', 40) + '<div>' + AE.esc(AE.t('No Home shelves are currently visible.', 'اس وقت ہوم اسکرین کی کوئی پٹی ظاہر نہیں ہے۔')) + '</div></div>';
    }

    var parts = [];
    for (var s = 0; s < shelves.length; s++) {
      var html = shelves[s].render();
      if (html) parts.push(html);
    }
    return parts.join('');
  }

  function renderFeedGridTabHtml(sourceList) {
    var topicChoices = fmOrder(TOPIC_FILTERS.slice(1), 'fid');
    var visibleTopics = topicChoices.length ? [TOPIC_FILTERS[0]].concat(topicChoices) : [];
    if (runtime.topic !== 'all' && !topicChoices.some(function (tf) { return tf.id === runtime.topic; })) {
      runtime.topic = 'all';
    }

    var filtered = applyTopic(sourceList, runtime.topic);
    var sorted = applySort(filtered, runtime.sort);
    var limit = runtime.pageCount * PAGE_SIZE;
    var slice = sorted.slice(0, limit);

    // Combined compact single-row Sort + Topic strip (reclaims vertical space!)
    var chipsBar =
      '<div class="ae-bay-chips-bar" style="margin-bottom:10px;">' +
        ['latest', 'popular', 'oldest'].map(function (sk) {
          var lbl = sk === 'latest' ? AE.t('Latest', 'تازہ ترین') : (sk === 'popular' ? AE.t('Popular', 'مقبول ترین') : AE.t('Oldest', 'قدیم ترین'));
          return '<button type="button" class="ae-bay-chip' + (runtime.sort === sk ? ' is-active' : '') + '" data-bay-sort="' + sk + '">' + AE.esc(lbl) + '</button>';
        }).join('') +
        (visibleTopics.length
          ? '<span class="ae-bay-chips-sep" aria-hidden="true"></span>' +
            visibleTopics.map(function (tf) {
              var lbl = tf.fid ? fmTitle(tf.fid, tf.en, tf.ur) : AE.t(tf.en, tf.ur);
              return '<button type="button" class="ae-bay-chip' + (runtime.topic === tf.id ? ' is-active' : '') + '" data-bay-topic="' + tf.id + '">' + AE.esc(lbl) + '</button>';
            }).join('')
          : '') +
      '</div>';

    if (!slice.length) {
      return chipsBar +
        '<div class="ae-bay-empty">' + ico('library', 40) + '<div>' + AE.esc(AE.t('No bayans match this filter.', 'اس فلٹر کے مطابق کوئی بیان نہیں ملا۔')) + '</div></div>';
    }

    var moreHtml = sorted.length > limit
      ? '<div class="ae-bay-more-wrap"><button type="button" class="ae-btn ae-btn-primary" id="ae-bay-load-more">' +
          AE.esc(AE.t('Show More', 'مزید دیکھیں')) +
        '</button></div>'
      : '';

    return chipsBar +
      '<div class="ae-bay-grid">' + slice.map(function (it) { return renderVideoCardHtml(it, { showAvatar: true }); }).join('') + '</div>' +
      moreHtml;
  }

  function renderShortsTabHtml(shortsList) {
    var sorted = applySort(shortsList, runtime.sort);
    var limit = runtime.pageCount * 30;
    var slice = sorted.slice(0, limit);

    var sortHtml =
      '<div class="ae-bay-chips" style="margin-bottom:10px;">' +
        ['latest', 'popular', 'oldest'].map(function (sk) {
          var lbl = sk === 'latest' ? AE.t('Latest', 'تازہ ترین') : (sk === 'popular' ? AE.t('Popular', 'مقبول ترین') : AE.t('Oldest', 'قدیم ترین'));
          return '<button type="button" class="ae-bay-chip' + (runtime.sort === sk ? ' is-active' : '') + '" data-bay-sort="' + sk + '">' + AE.esc(lbl) + '</button>';
        }).join('') +
      '</div>';

    var moreHtml = sorted.length > limit
      ? '<div class="ae-bay-more-wrap"><button type="button" class="ae-btn ae-btn-primary" id="ae-bay-load-more">' +
          AE.esc(AE.t('Show More', 'مزید دیکھیں')) +
        '</button></div>'
      : '';

    return sortHtml +
      '<div class="ae-bay-shorts-grid">' + slice.map(renderShortCardHtml).join('') + '</div>' +
      moreHtml;
  }

  function renderPlaylistsGridHtml(cat) {
    if (!cat.playlists.length) {
      return '<div class="ae-bay-empty">' + ico('playlist', 40) + '<div>' + AE.esc(AE.t('No series found.', 'کوئی سلسلہ نہیں ملا۔')) + '</div></div>';
    }
    return '<div class="ae-bay-pl-grid">' + cat.playlists.map(renderPlaylistCardHtml).join('') + '</div>';
  }

  function renderPlaylistDetailHtml(cat, pl) {
    var plItems = pl.vids.map(function (vid) { return itemsById[vid]; }).filter(Boolean);
    var plHeroTitleSa = scriptAttrs(pl.t, '');
    return (
      '<div class="ae-bay-pl-detail">' +
        '<section class="ae-bay-pl-hero">' +
          '<button type="button" class="ae-bay-pl-hero-back" id="ae-bay-pl-back">' + ico('arrow_back', 16) + '<span>' + AE.esc(AE.t('All Series', 'تمام سلسلے')) + '</span></button>' +
          '<div class="ae-bay-thumb is-local-art"><img src="' + AE.esc(thumbUrl(pl.tv, 'hq')) + '" alt="' + AE.esc(pl.t) + '"><div class="ae-bay-card-hover-play">' + ico('play_circle', 44) + '</div></div>' +
          '<h2' + (plHeroTitleSa.cls ? ' class="' + plHeroTitleSa.cls + '"' : '') + plHeroTitleSa.attrs + '>' + AE.esc(pl.t) + '</h2>' +
          '<div class="ae-bay-pl-hero-sub">' + AE.esc(AE.t(cat.channel.name, cat.channel.nameUr || cat.channel.name) + ' · ' + countVideosLabel(plItems.length)) + '</div>' +
          '<div class="ae-bay-pl-hero-actions">' +
            (plItems.length ? '<button type="button" class="ae-bay-pl-btn-primary" data-bay-play="' + AE.esc(plItems[0].id) + '" data-bay-pl="' + AE.esc(pl.id) + '">' + ico('play', 17) + '<span>' + AE.esc(AE.t('Play all', 'سب چلائیں')) + '</span></button>' : '') +
            (plItems.length > 1 ? '<button type="button" class="ae-bay-pl-btn-secondary" id="ae-bay-pl-shuffle">' + ico('shuffle', 17) + '<span>' + AE.esc(AE.t('Random', 'بے ترتیب')) + '</span></button>' : '') +
          '</div>' +
        '</section>' +
        '<div class="ae-bay-pl-tracklist">' +
          plItems.map(function (it, idx) {
            var pct = getProgressPct(it.id);
            var dur = formatDuration(it.d);
            var trSa = scriptAttrs(it.t, 'ae-bay-track-title');
            return (
              '<div class="ae-bay-track" data-bay-play="' + AE.esc(it.id) + '" data-bay-pl="' + AE.esc(pl.id) + '">' +
                '<div class="ae-bay-track-num">' + (idx + 1) + '</div>' +
                '<div class="ae-bay-track-thumb is-local-art">' +
                  '<img src="' + AE.esc(thumbUrl(it.id, 'mq')) + '" alt="" decoding="async">' +
                  (dur ? '<span class="ae-bay-dur" style="font-size:10px;padding:1px 4px;">' + AE.esc(dur) + '</span>' : '') +
                  (pct > 0 ? '<div class="ae-bay-prog-bar"><div class="ae-bay-prog-fill" style="width:' + pct + '%"></div></div>' : '') +
                '</div>' +
                '<div class="ae-bay-track-info">' +
                  '<div class="' + trSa.cls + '"' + trSa.attrs + '>' + AE.esc(it.t) + '</div>' +
                  (it.p ? '<div class="ae-bay-track-meta">' + AE.esc(it.p) + '</div>' : '') +
                '</div>' +
                '<button type="button" class="ae-bay-card-menu" data-bay-more="' + AE.esc(it.id) + '" aria-label="More">' + ico('more_vert', 19) + '</button>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderLibraryTabHtml(bs) {
    var subTabs = fmOrder([
      { fid: 'bay_lib_history',    id: 'history',    en: 'Recent',    ur: 'حالیہ',      cnt: bs.history.length },
      { fid: 'bay_lib_watchlater', id: 'watchLater', en: 'Saved',     ur: 'محفوظ',      cnt: bs.watchLater.length },
      { fid: 'bay_lib_liked',      id: 'liked',      en: 'Favorites', ur: 'پسندیدہ',    cnt: bs.liked.length },
      { fid: 'bay_lib_queue',      id: 'queue',      en: 'Play Next', ur: 'اگلی فہرست', cnt: bs.queue.length }
    ], 'fid');

    if (!subTabs.length) {
      return '<div class="ae-bay-empty">' + ico('library', 40) +
        '<div>' + AE.esc(AE.t('No library lists are currently visible.', 'اس وقت محفوظ فہرست کا کوئی حصہ ظاہر نہیں ہے۔')) + '</div>' +
      '</div>';
    }

    if (!subTabs.some(function (st) { return st.id === runtime.libTab; })) {
      runtime.libTab = subTabs[0].id;
    }

    var ids = bs[runtime.libTab] || [];
    var items = ids.map(function (id) { return itemsById[id]; }).filter(Boolean);

    var chips =
      '<div class="ae-bay-chips" style="margin-bottom:12px;">' +
        subTabs.map(function (st) {
          return '<button type="button" class="ae-bay-chip' + (runtime.libTab === st.id ? ' is-active' : '') + '" data-bay-lib="' + st.id + '">' +
            AE.esc(fmTitle(st.fid, st.en, st.ur) + (st.cnt ? ' (' + st.cnt + ')' : '')) +
          '</button>';
        }).join('') +
        (items.length ? '<button type="button" class="ae-bay-chip" id="ae-bay-lib-clear" style="margin-inline-start:auto;">' + AE.esc(AE.t('Clear List', 'فہرست صاف کریں')) + '</button>' : '') +
      '</div>';

    if (!items.length) {
      return chips +
        '<div class="ae-bay-empty">' + ico('library', 40) +
          '<div>' + AE.esc(AE.t('Nothing saved in this list yet.', 'اس فہرست میں ابھی کچھ محفوظ نہیں ہے۔')) + '</div>' +
        '</div>';
    }

    return chips + '<div class="ae-bay-grid">' + items.map(function (it) { return renderVideoCardHtml(it, { showAvatar: true }); }).join('') + '</div>';
  }

  function renderSearchResultsHtml(q) {
    var res = searchCatalog(q);
    var total = res.items.length + res.playlists.length;
    if (!total) {
      return '<div class="ae-bay-empty">' + ico('search_off', 40) + '<div>' +
        AE.esc(AE.t('No bayans found for "' + q + '"', '"' + q + '" کے لیے کوئی بیان نہیں ملا')) +
      '</div></div>';
    }
    var out = '<div class="ae-muted" style="font-size:0.84rem;margin-bottom:10px;">' +
      AE.esc(total + ' ' + AE.t('results for', 'نتائج برائے') + ' "' + q + '"') +
    '</div>';

    if (res.playlists.length) {
      out +=
        '<section class="ae-bay-shelf" style="margin-bottom:16px;">' +
          '<div class="ae-bay-shelf-head"><h3 class="ae-bay-shelf-title">' + ico('playlist', 19) + AE.esc(AE.t('Matching Series', 'متعلقہ سلسلے')) + '</h3></div>' +
          wrapShelfCarousel(res.playlists.slice(0, 8).map(renderPlaylistCardHtml).join(''), false) +
        '</section>';
    }
    if (res.items.length) {
      out += '<div class="ae-bay-grid">' + res.items.slice(0, 48).map(function (it) { return renderVideoCardHtml(it, { showAvatar: true }); }).join('') + '</div>';
    }
    return out;
  }

  function wireChannelEvents(root) {
    if (!root) return;

    var bellBtn = root.querySelector('#ae-bay-bell-btn');
    if (bellBtn) bellBtn.addEventListener('click', openNotificationsSheet);

    var aboutSnip = root.querySelector('#ae-bay-about-snip');
    if (aboutSnip) aboutSnip.addEventListener('click', openChannelAboutSheet);

    var dismissNew = root.querySelector('#ae-bay-dismiss-new');
    if (dismissNew) dismissNew.addEventListener('click', function () {
      markAllUnreadSeen();
      AE.rerender(true);
    });

    var searchToggle = root.querySelector('#ae-bay-search-toggle');
    if (searchToggle) {
      searchToggle.addEventListener('click', function () {
        if (!runtime.searchOpen && !runtime.searchQuery) {
          runtime.searchOpen = true;
          AE.rerender(true);
          setTimeout(function () {
            var inp = document.getElementById('ae-bay-search-input');
            if (inp) inp.focus();
          }, 30);
        } else {
          var inp2 = document.getElementById('ae-bay-search-input');
          if (inp2) inp2.focus();
        }
      });
    }

    var searchInput = root.querySelector('#ae-bay-search-input');
    if (searchInput) {
      if (!searchInput.getAttribute('aria-label')) {
        searchInput.setAttribute('aria-label', AE.t('Search Bayanaat', 'بیانات تلاش کریں'));
      }
      var debounce = null;
      searchInput.addEventListener('input', function () {
        var val = searchInput.value;
        clearTimeout(debounce);
        debounce = setTimeout(function () {
          runtime.searchQuery = val;
          var body = root.querySelector('#ae-bay-body');
          if (body) {
            body.innerHTML = val.trim() ? renderSearchResultsHtml(val.trim()) : getCurrentTabHtml();
            wireImageFallbacks(body);
            wireCarousels(body);
          }
        }, 150);
      });
      searchInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          runtime.searchQuery = '';
          runtime.searchOpen = false;
          AE.rerender(false);
        }
      });
    }

    var clearBtn = root.querySelector('#ae-bay-search-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      runtime.searchQuery = '';
      runtime.searchOpen = false;
      AE.rerender(false);
    });

    // Keyboard activation for role="button" cards + roving arrows on [role="tab"]
    root.addEventListener('keydown', function (ev) {
      var tabEl = ev.target && ev.target.closest && ev.target.closest('[role="tab"][data-bay-tab]');
      if (tabEl && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
        var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"][data-bay-tab]'));
        var idx = tabs.indexOf(tabEl);
        if (idx !== -1 && tabs.length > 1) {
          ev.preventDefault();
          var dir = (document.documentElement.dir === 'rtl' ? -1 : 1) * (ev.key === 'ArrowRight' ? 1 : -1);
          var nextTab = tabs[(idx + dir + tabs.length) % tabs.length];
          if (nextTab) {
            nextTab.focus();
            nextTab.click();
          }
        }
        return;
      }
      if (ev.key === 'Enter' || ev.key === ' ') {
        var roleBtn = ev.target && ev.target.closest && ev.target.closest('[role="button"]');
        if (roleBtn && ev.target === roleBtn) {
          ev.preventDefault();
          roleBtn.click();
        }
      }
    });

    // Attach delegation strictly on view root (never reused #ae-main!)
    root.addEventListener('click', function (ev) {
      var quickWl = ev.target.closest('[data-quick-wl]');
      if (quickWl) {
        ev.stopPropagation();
        var on = toggleListId('watchLater', quickWl.getAttribute('data-quick-wl'), 'Saved', 'محفوظ ہو گیا', 'Removed from Saved', 'محفوظ سے ہٹا دیا گیا');
        quickWl.classList.toggle('is-saved', on);
        var wlT = on ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں');
        quickWl.title = wlT;
        quickWl.setAttribute('aria-label', wlT);
        return;
      }

      var quickQ = ev.target.closest('[data-quick-q]');
      if (quickQ) {
        ev.stopPropagation();
        var on2 = toggleListId('queue', quickQ.getAttribute('data-quick-q'), 'Added to Play Next', 'اگلی فہرست میں شامل ہو گیا', 'Removed from Play Next', 'اگلی فہرست سے ہٹا دیا گیا');
        quickQ.classList.toggle('is-saved', on2);
        var qT = on2 ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست');
        quickQ.title = qT;
        quickQ.setAttribute('aria-label', qT);
        return;
      }

      var moreBtn = ev.target.closest('[data-bay-more]');
      if (moreBtn) {
        ev.stopPropagation();
        openVideoOptionsSheet(moreBtn.getAttribute('data-bay-more'));
        return;
      }

      var tabBtn = ev.target.closest('[data-bay-tab]');
      if (tabBtn) {
        var nextTab = tabBtn.getAttribute('data-bay-tab');
        if (BAY_TAB_FID[nextTab] && !fmVis(BAY_TAB_FID[nextTab])) return;
        runtime.tab = nextTab;
        runtime.searchQuery = '';
        runtime.searchOpen = false;
        runtime.pageCount = 1;
        if (runtime.tab !== 'playlists') runtime.activePlaylistId = null;
        AE.rerender(false);
        return;
      }

      var popBtn = ev.target.closest('[data-bay-go-pop]');
      if (popBtn) {
        if (!fmVis('bayanaat_videos')) return;
        runtime.tab = 'videos';
        runtime.sort = 'popular';
        runtime.topic = 'all';
        runtime.searchQuery = '';
        runtime.searchOpen = false;
        runtime.pageCount = 1;
        AE.rerender(false);
        return;
      }

      var sortBtn = ev.target.closest('[data-bay-sort]');
      if (sortBtn) {
        runtime.sort = sortBtn.getAttribute('data-bay-sort');
        runtime.pageCount = 1;
        AE.rerender(true);
        return;
      }

      var topicBtn = ev.target.closest('[data-bay-topic]');
      if (topicBtn) {
        var nextTopic = topicBtn.getAttribute('data-bay-topic') || 'all';
        var tDef = null;
        for (var ti = 0; ti < TOPIC_FILTERS.length; ti++) {
          if (TOPIC_FILTERS[ti].id === nextTopic) { tDef = TOPIC_FILTERS[ti]; break; }
        }
        runtime.topic = (tDef && tDef.fid && !fmVis(tDef.fid)) ? 'all' : nextTopic;
        runtime.pageCount = 1;
        AE.rerender(true);
        return;
      }

      var libBtn = ev.target.closest('[data-bay-lib]');
      if (libBtn) {
        var nextLib = libBtn.getAttribute('data-bay-lib');
        if (BAY_LIB_FID[nextLib] && !fmVis(BAY_LIB_FID[nextLib])) return;
        runtime.libTab = nextLib;
        AE.rerender(true);
        return;
      }

      if (ev.target.closest('#ae-bay-lib-clear')) {
        if (BAY_LIB_FID[runtime.libTab] && !fmVis(BAY_LIB_FID[runtime.libTab])) return;
        var bs = getBayState();
        bs[runtime.libTab] = [];
        saveBayState();
        AE.toast(AE.t('List cleared', 'فہرست صاف ہو گئی'));
        AE.rerender(true);
        return;
      }

      if (ev.target.closest('#ae-bay-load-more')) {
        runtime.pageCount++;
        AE.rerender(true);
        return;
      }

      if (ev.target.closest('#ae-bay-pl-back')) {
        runtime.activePlaylistId = null;
        runtime.searchQuery = '';
        runtime.searchOpen = false;
        AE.rerender(false);
        return;
      }

      if (ev.target.closest('#ae-bay-pl-shuffle')) {
        var pl = playlistsById[runtime.activePlaylistId];
        if (pl && pl.vids.length) {
          var rand = pl.vids[Math.floor(Math.random() * pl.vids.length)];
          AE.navigate('bayanaat-watch', { id: rand, playlist: pl.id });
        }
        return;
      }

      var openPl = ev.target.closest('[data-bay-open-pl]');
      if (openPl) {
        if (!fmVis('bayanaat_playlists')) return;
        runtime.tab = 'playlists';
        runtime.activePlaylistId = openPl.getAttribute('data-bay-open-pl');
        runtime.searchQuery = '';
        runtime.searchOpen = false;
        AE.rerender(false);
        return;
      }

      var shortEl = ev.target.closest('[data-bay-short]');
      if (shortEl) {
        AE.navigate('bayanaat-shorts', { id: shortEl.getAttribute('data-bay-short') });
        return;
      }

      var playEl = ev.target.closest('[data-bay-play]');
      if (playEl) {
        AE.navigate('bayanaat-watch', {
          id: playEl.getAttribute('data-bay-play'),
          playlist: playEl.getAttribute('data-bay-pl') || ''
        });
      }
    });
  }

  function getCurrentTabHtml() {
    var cat = normalizeCatalog();
    var bs = getBayState();
    var v = getItemsByKind('v');
    var l = getItemsByKind('l');
    var s = getItemsByKind('s');
    var visTabs = fmOrder([
      { fid: 'bayanaat_home',      id: 'home' },
      { fid: 'bayanaat_videos',    id: 'videos' },
      { fid: 'bayanaat_shorts',    id: 'shorts' },
      { fid: 'bayanaat_live',      id: 'live' },
      { fid: 'bayanaat_playlists', id: 'playlists' },
      { fid: 'bayanaat_library',   id: 'library' }
    ], 'fid');
    if (!visTabs.length) {
      return '<div class="ae-bay-empty">' + ico('library', 40) + '<div>' + AE.esc(AE.t('No Bayanaat sections are currently visible.', 'اس وقت بیانات کا کوئی حصہ ظاہر نہیں ہے۔')) + '</div></div>';
    }
    if (!visTabs.some(function (t) { return t.id === runtime.tab; })) {
      runtime.tab = visTabs[0].id;
    }
    if (runtime.tab === 'home') return renderHomeTabHtml(cat, v, l, s, bs);
    if (runtime.tab === 'videos') return renderFeedGridTabHtml(v);
    if (runtime.tab === 'live') return renderFeedGridTabHtml(l);
    if (runtime.tab === 'shorts') return renderShortsTabHtml(s);
    if (runtime.tab === 'playlists') return renderPlaylistsGridHtml(cat);
    return renderLibraryTabHtml(bs);
  }

  // =========================================================================
  // VIEW 2: WATCH PAGE (bayanaat-watch) - 100% YouTube Desktop & Mobile
  // =========================================================================
  function syncControlBarUi() {
    var playBtn = document.getElementById('ae-bay-ctrl-play');
    if (playBtn) {
      playBtn.innerHTML = ico(runtime.playerState === 1 ? 'pause' : 'play', 17);
    }
    var spdBtn = document.getElementById('ae-bay-ctrl-speed');
    if (spdBtn) spdBtn.textContent = runtime.speed + 'x';
    var slpBtn = document.getElementById('ae-bay-ctrl-sleep');
    if (slpBtn) {
      if (runtime.sleepMode === -1) {
        slpBtn.classList.add('is-on');
        slpBtn.innerHTML = ico('sleep', 16) + '<span>' + AE.esc(AE.t('End', 'اختتام')) + '</span>';
      } else if (runtime.sleepMode > 0 && runtime.sleepEndTs > Date.now()) {
        var mins = Math.max(1, Math.ceil((runtime.sleepEndTs - Date.now()) / 60000));
        slpBtn.classList.add('is-on');
        slpBtn.innerHTML = ico('sleep', 16) + '<span>' + mins + 'm</span>';
      } else {
        slpBtn.classList.remove('is-on');
        slpBtn.innerHTML = ico('sleep', 16) + '<span>' + AE.esc(AE.t('Sleep', 'ٹائمر')) + '</span>';
      }
    }
  }

  function updateTimeReadoutUi() {
    var el = document.getElementById('ae-bay-time-readout');
    if (!el) return;
    if (runtime.duration > 0) {
      el.textContent = formatDuration(runtime.currentTime) + ' / ' + formatDuration(runtime.duration);
    }
  }

  AE.registerView('bayanaat-watch', function (container, params) {
    params = params || {};
    var cat = normalizeCatalog();
    var vid = isValidId(params.id) ? params.id : (cat.items[0] ? cat.items[0].id : '');
    if (!vid) {
      AE.navigate('bayanaat');
      return;
    }

    closeMiniPlayer();
    claimBayanaatAudioFocus();

    var bs = getBayState();
    var item = itemsById[vid] || { id: vid, t: 'Peer Talha Qasmi Naqshbandi Official', d: 0, v: 0, vs: '', p: '', k: 'v', desc: '' };
    var plId = params.playlist || '';

    runtime.watchId = vid;
    runtime.watchPlaylistId = plId || null;
    runtime.playerState = -1;
    runtime.currentTime = 0;
    runtime.duration = item.d || 0;
    runtime.speed = bs.speed || 1;
    recordHistory(vid);

    AE.setTopbar({
      title: AE.t('Now Playing', 'بیان چل رہا ہے'),
      productKey: null,
      showSearch: true,
      showLang: true
    });

    var resumeSec = 0;
    if (typeof params.start === 'number' && params.start > 3) {
      resumeSec = Math.floor(params.start);
    } else if (bs.progress[vid] && !bs.progress[vid].done && bs.progress[vid].t > 10) {
      resumeSec = Math.floor(bs.progress[vid].t);
    }

    var isLiked = bs.liked.indexOf(vid) !== -1;
    var isWL = bs.watchLater.indexOf(vid) !== -1;
    var inQueue = bs.queue.indexOf(vid) !== -1;
    var qObj = getActiveQueueList(plId);
    var upNext = getUpNextRecommendations(vid, runtime.upNextFilter);
    var prevId = getPrevVideoId(vid, plId);
    var nextId = getNextVideoId(vid, plId);

    var isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    var isFileProto = (global.location && global.location.protocol === 'file:');
    var embedUrl = buildEmbedUrl(vid, resumeSec, false, { handoffAutoplay: Boolean(params.handoffAutoplay) });

    var stageInner = isOffline
      ? '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;padding:24px;text-align:center;">' +
          ico('wifi_off', 44) +
          '<div style="font-weight:700;">' + AE.esc(AE.t('Connect to internet to watch this bayan', 'اس بیان کو دیکھنے کے لیے انٹرنیٹ سے منسلک ہوں')) + '</div>' +
        '</div>'
      : (isFileProto
          ? '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;padding:24px;text-align:center;">' +
              ico('globe', 44) +
              '<div style="font-weight:700;">' + AE.esc(AE.t('Video unavailable in this mode', 'ویڈیو یہاں نہیں چل سکتی')) + '</div>' +
            '</div>'
          : '<iframe id="ae-bay-player-iframe" src="' + AE.esc(embedUrl) + '" ' +
              'referrerpolicy="strict-origin-when-cross-origin" ' +
              'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
              'allowfullscreen ' +
              'title="' + AE.esc(item.t) + '"></iframe>');

    var queueHtml = '';
    if (qObj && qObj.ids.length > 1) {
      var curPos = qObj.ids.indexOf(vid);
      queueHtml =
        '<div class="ae-bay-queue-box">' +
          '<div class="ae-bay-queue-head">' +
            '<div><h3>' + AE.esc(qObj.title) + '</h3><div class="ae-bay-queue-sub">' + AE.esc((curPos >= 0 ? (curPos + 1) + ' / ' : '') + countVideosLabel(qObj.ids.length)) + '</div></div>' +
            ico('playlist', 20) +
          '</div>' +
          '<div class="ae-bay-queue-list">' +
            qObj.ids.map(function (qid, idx) {
              var qit = itemsById[qid];
              if (!qit) return '';
              var qSa = scriptAttrs(qit.t, 'ae-bay-upnext-title');
              return (
                '<div class="ae-bay-upnext-item' + (qid === vid ? ' is-active' : '') + '" data-watch-id="' + AE.esc(qid) + '" data-watch-pl="' + AE.esc(plId) + '">' +
                  '<div class="ae-bay-upnext-thumb is-local-art" style="width:110px;">' +
                    '<img src="' + AE.esc(thumbUrl(qid, 'mq')) + '" alt="" decoding="async">' +
                    (formatDuration(qit.d) ? '<span class="ae-bay-dur" style="font-size:10px;padding:1px 4px;">' + AE.esc(formatDuration(qit.d)) + '</span>' : '') +
                  '</div>' +
                  '<div class="ae-bay-upnext-info">' +
                    '<div class="' + qSa.cls + '"' + qSa.attrs + '>' + (idx + 1) + '. ' + AE.esc(qit.t) + '</div>' +
                    (qit.p ? '<div class="ae-bay-upnext-meta">' + AE.esc(qit.p) + '</div>' : '') +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    }

    var descBody = item.desc || cat.channel.desc;
    var resumeBadge = resumeSec > 10
      ? '<span class="ae-bay-resume-tag">' + AE.esc(AE.t('Resumed at ', 'جاری رکھا: ') + formatDuration(resumeSec)) + '</span>'
      : '';

    var watchTitleSa = scriptAttrs(item.t, 'ae-bay-watch-title');
    container.innerHTML =
      '<div class="ae-bay-watch' + (runtime.theater ? ' is-theater' : '') + '" id="ae-bay-watch-root">' +
        '<div class="ae-bay-stage-wrap has-ambient" id="ae-bay-stage-wrap">' +
          '<div class="ae-bay-stage" id="ae-bay-stage">' + stageInner + '</div>' +
          '<div class="ae-bay-ctrl-bar" dir="ltr">' +
            '<div class="ae-bay-ctrl-group">' +
              (prevId ? '<button type="button" class="ae-bay-ctrl-btn" data-wact="prev" title="' + AE.esc(AE.t('Previous', 'پچھلا')) + '" aria-label="' + AE.esc(AE.t('Previous', 'پچھلا')) + '">' + ico('prev', 16) + '</button>' : '') +
              '<button type="button" class="ae-bay-ctrl-btn" id="ae-bay-ctrl-play" data-wact="toggle" title="' + AE.esc(AE.t('Play / Pause', 'چلائیں / روکیں')) + '" aria-label="' + AE.esc(AE.t('Play / Pause', 'چلائیں / روکیں')) + '">' + ico(params.handoffAutoplay ? 'pause' : 'play', 16) + '</button>' +
              '<button type="button" class="ae-bay-ctrl-btn" data-wact="back10" title="' + AE.esc(AE.t('Back 10s', '10 سیکنڈ پیچھے')) + '" aria-label="' + AE.esc(AE.t('Back 10 seconds', '10 سیکنڈ پیچھے')) + '">-10s</button>' +
              '<button type="button" class="ae-bay-ctrl-btn" data-wact="fwd10" title="' + AE.esc(AE.t('Forward 10s', '10 سیکنڈ آگے')) + '" aria-label="' + AE.esc(AE.t('Forward 10 seconds', '10 سیکنڈ آگے')) + '">+10s</button>' +
              (nextId ? '<button type="button" class="ae-bay-ctrl-btn" data-wact="next" title="' + AE.esc(AE.t('Next', 'اگلا')) + '" aria-label="' + AE.esc(AE.t('Next', 'اگلا')) + '">' + ico('next', 16) + '</button>' : '') +
              '<span class="ae-bay-time-readout" id="ae-bay-time-readout">' + (item.d ? '0:00 / ' + AE.esc(formatDuration(item.d)) : '') + '</span>' +
            '</div>' +
            '<div class="ae-bay-ctrl-group">' +
              '<button type="button" class="ae-bay-ctrl-btn" id="ae-bay-ctrl-speed" data-wact="speed" title="' + AE.esc(AE.t('Speed', 'رفتار')) + '" aria-label="' + AE.esc(AE.t('Playback speed', 'رفتار')) + '">' + AE.esc(runtime.speed + 'x') + '</button>' +
              '<button type="button" class="ae-bay-ctrl-btn" id="ae-bay-ctrl-sleep" data-wact="sleep" title="' + AE.esc(AE.t('Sleep Timer', 'ٹائمر')) + '" aria-label="' + AE.esc(AE.t('Sleep Timer', 'ٹائمر')) + '">' + ico('sleep', 16) + '<span>' + AE.esc(AE.t('Sleep', 'ٹائمر')) + '</span></button>' +
              '<button type="button" class="ae-bay-ctrl-btn' + (bs.autoplay ? ' is-on' : '') + '" id="ae-bay-ctrl-auto" data-wact="autoplay" title="' + AE.esc(AE.t('Auto-next', 'اگلا بیان خودکار')) + '" aria-label="' + AE.esc(AE.t('Auto-next', 'اگلا بیان خودکار')) + '" aria-pressed="' + (bs.autoplay ? 'true' : 'false') + '">' + ico('autoplay', 17) + '</button>' +
              '<button type="button" class="ae-bay-ctrl-btn ae-bay-theater-btn' + (runtime.theater ? ' is-on' : '') + '" id="ae-bay-ctrl-theater" data-wact="theater" title="' + AE.esc(AE.t('Wide View', 'وسیع منظر')) + '" aria-label="' + AE.esc(AE.t('Wide View', 'وسیع منظر')) + '" aria-pressed="' + (runtime.theater ? 'true' : 'false') + '">' + ico('theater', 17) + '</button>' +
              '<button type="button" class="ae-bay-ctrl-btn" data-wact="mini" title="' + AE.esc(AE.t('Minimize', 'چھوٹا کریں')) + '" aria-label="' + AE.esc(AE.t('Minimize player', 'پلیئر چھوٹا کریں')) + '">' + ico('mini', 17) + '</button>' +
              '<button type="button" class="ae-bay-ctrl-btn" data-wact="fullscreen" title="' + AE.esc(AE.t('Full Screen', 'مکمل اسکرین')) + '" aria-label="' + AE.esc(AE.t('Full Screen', 'مکمل اسکرین')) + '">' + ico('fullscreen', 16) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ae-bay-watch-main">' +
          '<h1 class="' + watchTitleSa.cls + '"' + watchTitleSa.attrs + '>' + AE.esc(item.t) + '</h1>' +
          '<div class="ae-bay-watch-bar">' +
            '<div class="ae-bay-watch-ch-wrap">' +
              '<div class="ae-bay-watch-ch" id="ae-bay-watch-ch">' +
                '<img src="' + AE.esc(cat.channel.avatar) + '" alt="">' +
                '<div class="ae-bay-watch-ch-text">' +
                  '<div class="ae-bay-watch-ch-name">' + AE.esc(AE.t(cat.channel.name, cat.channel.nameUr || cat.channel.name)) + '</div>' +
                  '<div class="ae-bay-watch-ch-sub">' + AE.esc(countVideosLabel(cat.items.length)) + '</div>' +
                '</div>' +
              '</div>' +
              '<button type="button" class="ae-bay-bell-btn is-compact ' + (bs.notifyEnabled ? 'is-active' : '') + '" id="ae-bay-watch-bell" data-ae-notify-btn="1">' +
                '<span data-ae-notify-ico="1">' + ico(bs.notifyEnabled ? 'bell_active' : 'bell', 16) + '</span>' +
                '<span data-ae-notify-lbl="1">' + AE.esc(bs.notifyEnabled ? AE.t('Notifying', 'اطلاع فعال') : AE.t('Notify Me', 'اطلاع پائیں')) + '</span>' +
              '</button>' +
            '</div>' +
            '<div class="ae-bay-action-pills">' +
              '<button type="button" class="ae-bay-pill-btn" id="ae-bay-act-diary" data-bay-diary="1">' + ico('diary_note', 17) + '<span>' + AE.esc(AE.t('Jot Note to Diary', 'ڈائری میں نوٹ لکھیں')) + '</span></button>' +
              '<a class="ae-bay-pill-btn ae-bay-pill-yt" id="ae-bay-act-yt" href="https://www.youtube.com/watch?v=' + AE.esc(encodeURIComponent(vid)) + '" target="_blank" rel="noopener noreferrer">' + ico('youtube', 17) + '<span>' + AE.esc(AE.t('Open on YouTube', 'یوٹیوب پر کھولیں')) + '</span></a>' +
              '<button type="button" class="ae-bay-pill-btn' + (isLiked ? ' is-active' : '') + '" id="ae-bay-act-like">' + ico('heart', 17) + '<span>' + AE.esc(isLiked ? AE.t('Favorited', 'پسندیدہ') : AE.t('Favorite', 'پسند')) + '</span></button>' +
              '<button type="button" class="ae-bay-pill-btn' + (isWL ? ' is-active' : '') + '" id="ae-bay-act-wl">' + ico('clock', 17) + '<span>' + AE.esc(isWL ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں')) + '</span></button>' +
              '<button type="button" class="ae-bay-pill-btn' + (inQueue ? ' is-active' : '') + '" id="ae-bay-act-queue">' + ico('queue_add', 17) + '<span>' + AE.esc(inQueue ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست')) + '</span></button>' +
              '<button type="button" class="ae-bay-pill-btn" id="ae-bay-act-share">' + ico('share', 17) + '<span>' + AE.esc(AE.t('Share', 'شیئر')) + '</span></button>' +
            '</div>' +
          '</div>' +

          '<div class="ae-bay-desc-box">' +
            '<div class="ae-bay-desc-stats">' +
              (item.p ? '<span>' + AE.esc(item.p) + '</span>' : '') +
              (item.d ? '<span>' + AE.esc(formatDuration(item.d)) + '</span>' : '') +
              resumeBadge +
            '</div>' +
            '<div class="ae-bay-desc-text is-collapsed" id="ae-bay-desc-text">' + AE.esc(descBody) + '</div>' +
            '<button type="button" class="ae-bay-desc-toggle" id="ae-bay-desc-toggle">' + AE.esc(AE.t('Show more', 'مزید دکھائیں')) + '</button>' +
          '</div>' +
        '</div>' +

        '<aside class="ae-bay-watch-side">' +
          queueHtml +
          '<div>' +
            '<div class="ae-bay-chips" style="margin-bottom:8px;">' +
              ['all', 'related', 'latest', 'popular'].map(function (fk) {
                var lbl = fk === 'all' ? AE.t('Up Next', 'اگلا بیان')
                  : (fk === 'related' ? AE.t('Related', 'متعلقہ')
                  : (fk === 'latest' ? AE.t('Latest', 'تازہ ترین') : AE.t('Popular', 'مقبول')));
                return '<button type="button" class="ae-bay-chip' + (runtime.upNextFilter === fk ? ' is-active' : '') + '" data-upnext-filter="' + fk + '">' + AE.esc(lbl) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="ae-bay-upnext-list" id="ae-bay-upnext-list">' +
              renderUpNextListHtml(upNext) +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>';

    var watchRoot = container.querySelector('#ae-bay-watch-root');
    wireImageFallbacks(watchRoot);

    var ifr = watchRoot.querySelector('#ae-bay-player-iframe');
    runtime.watchIframe = ifr;
    if (ifr) {
      initPlayerHandshake(ifr);
      if (runtime.speed !== 1) {
        setTimeout(function () { sendPlayerCmd(ifr, 'setPlaybackRate', [runtime.speed]); }, 1500);
      }
    }
    syncControlBarUi();

    var descToggle = watchRoot.querySelector('#ae-bay-desc-toggle');
    var descText = watchRoot.querySelector('#ae-bay-desc-text');
    if (descToggle && descText) {
      descToggle.addEventListener('click', function () {
        var col = descText.classList.toggle('is-collapsed');
        descToggle.textContent = col ? AE.t('Show more', 'مزید دکھائیں') : AE.t('Show less', 'کم دکھائیں');
      });
    }

    var chBtn = watchRoot.querySelector('#ae-bay-watch-ch');
    if (chBtn) chBtn.addEventListener('click', function () { AE.navigate('bayanaat', { tab: 'home' }); });

    var watchBell = watchRoot.querySelector('#ae-bay-watch-bell');
    if (watchBell) watchBell.addEventListener('click', openNotificationsSheet);

    var likeBtn = watchRoot.querySelector('#ae-bay-act-like');
    if (likeBtn) likeBtn.addEventListener('click', function () {
      var on = toggleListId('liked', vid, 'Added to Favorites', 'پسندیدہ میں شامل ہو گیا', 'Removed from Favorites', 'پسندیدہ سے ہٹا دیا گیا');
      likeBtn.classList.toggle('is-active', on);
      likeBtn.querySelector('span:last-child').textContent = on ? AE.t('Favorited', 'پسندیدہ') : AE.t('Favorite', 'پسند');
    });

    var wlBtn = watchRoot.querySelector('#ae-bay-act-wl');
    if (wlBtn) wlBtn.addEventListener('click', function () {
      var on = toggleListId('watchLater', vid, 'Saved', 'محفوظ ہو گیا', 'Removed from Saved', 'محفوظ سے ہٹا دیا گیا');
      wlBtn.classList.toggle('is-active', on);
      wlBtn.querySelector('span:last-child').textContent = on ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں');
    });

    var qBtn = watchRoot.querySelector('#ae-bay-act-queue');
    if (qBtn) qBtn.addEventListener('click', function () {
      var on = toggleListId('queue', vid, 'Added to Play Next', 'اگلی فہرست میں شامل ہو گیا', 'Removed from Play Next', 'اگلی فہرست سے ہٹا دیا گیا');
      qBtn.classList.toggle('is-active', on);
      qBtn.querySelector('span:last-child').textContent = on ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست');
    });

    var shareBtn = watchRoot.querySelector('#ae-bay-act-share');
    if (shareBtn) shareBtn.addEventListener('click', function () { shareVideo(vid); });

    var diaryBtn = watchRoot.querySelector('#ae-bay-act-diary');
    if (diaryBtn) diaryBtn.addEventListener('click', function () {
      openBayanDiarySheet(item, vid);
    });

    // Attach delegation strictly on watchRoot (never #ae-main!) so listeners NEVER stack!
    watchRoot.addEventListener('click', function (ev) {
      var quickWl = ev.target.closest('[data-quick-wl]');
      if (quickWl) {
        ev.stopPropagation();
        var on = toggleListId('watchLater', quickWl.getAttribute('data-quick-wl'), 'Saved', 'محفوظ ہو گیا', 'Removed from Saved', 'محفوظ سے ہٹا دیا گیا');
        quickWl.classList.toggle('is-saved', on);
        var wlT = on ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں');
        quickWl.title = wlT;
        quickWl.setAttribute('aria-label', wlT);
        return;
      }

      var quickQ = ev.target.closest('[data-quick-q]');
      if (quickQ) {
        ev.stopPropagation();
        var on2 = toggleListId('queue', quickQ.getAttribute('data-quick-q'), 'Added to Play Next', 'اگلی فہرست میں شامل ہو گیا', 'Removed from Play Next', 'اگلی فہرست سے ہٹا دیا گیا');
        quickQ.classList.toggle('is-saved', on2);
        var qT = on2 ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست');
        quickQ.title = qT;
        quickQ.setAttribute('aria-label', qT);
        return;
      }

      var moreBtn = ev.target.closest('[data-bay-more]');
      if (moreBtn) {
        ev.stopPropagation();
        openVideoOptionsSheet(moreBtn.getAttribute('data-bay-more'));
        return;
      }

      var wact = ev.target.closest('[data-wact]');
      if (wact) {
        var act = wact.getAttribute('data-wact');
        if (act === 'toggle') {
          sendPlayerCmd(ifr, runtime.playerState === 1 ? 'pauseVideo' : 'playVideo');
        } else if (act === 'back10') {
          sendPlayerCmd(ifr, 'seekTo', [Math.max(0, runtime.currentTime - 10), true]);
        } else if (act === 'fwd10') {
          sendPlayerCmd(ifr, 'seekTo', [runtime.currentTime + 10, true]);
        } else if (act === 'prev' && prevId) {
          AE.navigate('bayanaat-watch', { id: prevId, playlist: plId });
        } else if (act === 'next' && nextId) {
          AE.navigate('bayanaat-watch', { id: nextId, playlist: plId });
        } else if (act === 'speed') {
          var sidx = SPEEDS.indexOf(runtime.speed);
          runtime.speed = SPEEDS[(sidx + 1) % SPEEDS.length];
          bs.speed = runtime.speed;
          saveBayState();
          sendPlayerCmd(ifr, 'setPlaybackRate', [runtime.speed]);
          syncControlBarUi();
          AE.toast(AE.t('Speed: ', 'رفتار: ') + runtime.speed + 'x');
        } else if (act === 'sleep') {
          var slIdx = SLEEP_OPTS.indexOf(runtime.sleepMode);
          setSleepTimer(SLEEP_OPTS[(slIdx + 1) % SLEEP_OPTS.length]);
        } else if (act === 'autoplay') {
          bs.autoplay = !bs.autoplay;
          saveBayState();
          wact.classList.toggle('is-on', bs.autoplay);
          AE.toast(bs.autoplay ? AE.t('Auto-next on', 'اگلا بیان خودکار چالو') : AE.t('Auto-next off', 'اگلا بیان خودکار بند'));
        } else if (act === 'theater') {
          runtime.theater = !runtime.theater;
          watchRoot.classList.toggle('is-theater', runtime.theater);
          wact.classList.toggle('is-on', runtime.theater);
        } else if (act === 'mini') {
          minimizeToBayanaatFeed(vid, Math.floor(runtime.currentTime || resumeSec || 0), plId);
        } else if (act === 'fullscreen') {
          toggleStageFullscreen(watchRoot.querySelector('#ae-bay-stage-wrap'));
        }
        return;
      }

      var flt = ev.target.closest('[data-upnext-filter]');
      if (flt) {
        runtime.upNextFilter = flt.getAttribute('data-upnext-filter');
        var allF = watchRoot.querySelectorAll('[data-upnext-filter]');
        for (var i = 0; i < allF.length; i++) allF[i].classList.toggle('is-active', allF[i] === flt);
        var ulist = watchRoot.querySelector('#ae-bay-upnext-list');
        if (ulist) {
          ulist.innerHTML = renderUpNextListHtml(getUpNextRecommendations(vid, runtime.upNextFilter));
          wireImageFallbacks(ulist);
        }
        return;
      }

      var witem = ev.target.closest('[data-watch-id]');
      if (witem) {
        AE.navigate('bayanaat-watch', {
          id: witem.getAttribute('data-watch-id'),
          playlist: witem.getAttribute('data-watch-pl') || ''
        });
      }
    });

    function onKeyDown(ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable)) return;
      var k = (ev.key || '').toLowerCase();
      if (k === 'k' || (k === ' ' && tag !== 'button')) {
        ev.preventDefault();
        sendPlayerCmd(ifr, runtime.playerState === 1 ? 'pauseVideo' : 'playVideo');
      } else if (k === 'j') {
        sendPlayerCmd(ifr, 'seekTo', [Math.max(0, runtime.currentTime - 10), true]);
      } else if (k === 'l') {
        sendPlayerCmd(ifr, 'seekTo', [runtime.currentTime + 10, true]);
      } else if (k === 'm') {
        sendPlayerCmd(ifr, runtime.muted ? 'unMute' : 'mute');
      } else if (k === 't') {
        runtime.theater = !runtime.theater;
        watchRoot.classList.toggle('is-theater', runtime.theater);
        var tb = watchRoot.querySelector('#ae-bay-ctrl-theater');
        if (tb) tb.classList.toggle('is-on', runtime.theater);
      } else if (k === 'i') {
        minimizeToBayanaatFeed(vid, Math.floor(runtime.currentTime || resumeSec || 0), plId);
      } else if (k === 'f') {
        toggleStageFullscreen(watchRoot.querySelector('#ae-bay-stage-wrap'));
      } else if (k === 'escape' && watchRoot.querySelector('#ae-bay-stage-wrap.is-app-fullscreen')) {
        exitAppFullscreen(watchRoot.querySelector('#ae-bay-stage-wrap'));
      } else if (ev.shiftKey && k === 'n' && nextId) {
        AE.navigate('bayanaat-watch', { id: nextId, playlist: plId });
      } else if (ev.shiftKey && k === 'p' && prevId) {
        AE.navigate('bayanaat-watch', { id: prevId, playlist: plId });
      }
    }
    document.addEventListener('keydown', onKeyDown);

    return function () {
      document.removeEventListener('keydown', onKeyDown);
      exitAppFullscreen(watchRoot.querySelector('#ae-bay-stage-wrap'), true);
      if (runtime.watchId && runtime.currentTime > 3 && !(runtime.miniActive && runtime.miniId === runtime.watchId)) {
        saveVideoProgress(runtime.watchId, runtime.currentTime, runtime.duration);
      }
      runtime.watchId = null;
      runtime.watchIframe = null;
      if (!runtime.miniActive) {
        runtime.playerState = -1;
        runtime.currentTime = 0;
        runtime.duration = 0;
      }
    };
  });

  var fsHistPushed = false;
  var fsPrevFocus = null;
  var fsTrapHandler = null;

  function exitAppFullscreen(stageWrap, fromPopState) {
    var wasFs = Boolean(stageWrap && stageWrap.classList.contains('is-app-fullscreen'));
    if (stageWrap) {
      stageWrap.classList.remove('is-app-fullscreen');
      stageWrap.removeAttribute('role');
      stageWrap.removeAttribute('aria-modal');
    }
    document.body.classList.remove('ae-bay-fs-lock');
    if (fsTrapHandler) {
      document.removeEventListener('keydown', fsTrapHandler);
      fsTrapHandler = null;
    }
    if (typeof AE.unlockBodyScroll === 'function') AE.unlockBodyScroll('bay-fs');
    if (wasFs && typeof AE.clearBackHandler === 'function') AE.clearBackHandler();
    if (fsHistPushed) {
      fsHistPushed = false;
      if (!fromPopState && typeof AE.popHistoryStep === 'function') AE.popHistoryStep(1);
    }
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.setImmersiveFullscreen === 'function') {
        global.AndroidBridge.setImmersiveFullscreen(false);
      }
    } catch (_) {}
    if (wasFs && fsPrevFocus && typeof fsPrevFocus.focus === 'function') {
      try { fsPrevFocus.focus(); } catch (_) {}
    }
    fsPrevFocus = null;
  }

  function toggleStageFullscreen(stageWrap) {
    if (!stageWrap) return;
    // On mobile/touch viewports or Android APK: zero-toast app cinema fullscreen
    if (global.innerWidth <= 1020 || Boolean(global.AndroidBridge)) {
      var entering = !stageWrap.classList.contains('is-app-fullscreen');
      if (entering) {
        fsPrevFocus = document.activeElement;
        stageWrap.classList.add('is-app-fullscreen');
        stageWrap.setAttribute('role', 'dialog');
        stageWrap.setAttribute('aria-modal', 'true');
        stageWrap.setAttribute('aria-label', AE.t('Full screen video player', 'مکمل اسکرین ویڈیو پلیئر'));
        document.body.classList.add('ae-bay-fs-lock');
        if (typeof AE.lockBodyScroll === 'function') AE.lockBodyScroll('bay-fs');
        if (!fsHistPushed && typeof AE.pushHistoryStep === 'function') {
          fsHistPushed = true;
          AE.pushHistoryStep('bay-fs');
        }
        try {
          if (global.AndroidBridge && typeof global.AndroidBridge.setImmersiveFullscreen === 'function') {
            global.AndroidBridge.setImmersiveFullscreen(true);
          }
        } catch (_) {}
        if (typeof AE.registerBackHandler === 'function') {
          AE.registerBackHandler(function (fromPopState) {
            if (stageWrap.classList.contains('is-app-fullscreen')) {
              exitAppFullscreen(stageWrap, Boolean(fromPopState));
              return true;
            }
            return false;
          });
        }
        fsTrapHandler = function (ev) {
          if (ev.key !== 'Tab' || !stageWrap.classList.contains('is-app-fullscreen')) return;
          var list = stageWrap.querySelectorAll('button:not([disabled]),[href],iframe,[tabindex]:not([tabindex="-1"])');
          if (!list.length) return;
          var first = list[0], last = list[list.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        };
        document.addEventListener('keydown', fsTrapHandler);
        var fsBtn = stageWrap.querySelector('[data-wact="fullscreen"]');
        if (fsBtn && fsBtn.focus) { try { fsBtn.focus(); } catch (_) {} }
      } else {
        exitAppFullscreen(stageWrap, false);
      }
      return;
    }
    // On desktop: requestFullscreen on Al-Ehsan's own stage wrapper
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    } else if (stageWrap.requestFullscreen) {
      stageWrap.requestFullscreen().catch(function () {});
    }
  }

  function renderUpNextListHtml(list) {
    var bs = getBayState();
    return list.map(function (it) {
      var pct = getProgressPct(it.id);
      var dur = formatDuration(it.d);
      var inWL = bs.watchLater.indexOf(it.id) !== -1;
      var inQ = bs.queue.indexOf(it.id) !== -1;
      var wlLbl = inWL ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں');
      var qLbl = inQ ? AE.t('In Play Next', 'اگلی فہرست میں') : AE.t('Play Next', 'اگلی فہرست');
      var upSa = scriptAttrs(it.t, 'ae-bay-upnext-title');
      var upChText = AE.t('Peer Talha Qasmi Naqshbandi', 'پیر طلحہ قاسمی نقشبندی');
      var upChSa = scriptAttrs(upChText, 'ae-bay-upnext-ch');
      return (
        '<div class="ae-bay-upnext-item" data-watch-id="' + AE.esc(it.id) + '">' +
          '<div class="ae-bay-upnext-thumb is-local-art">' +
            '<img src="' + AE.esc(thumbUrl(it.id, 'mq')) + '" alt="" decoding="async">' +
            '<div class="ae-bay-hover-acts">' +
              '<button type="button" class="ae-bay-hover-btn' + (inWL ? ' is-saved' : '') + '" data-quick-wl="' + AE.esc(it.id) + '" title="' + AE.esc(wlLbl) + '" aria-label="' + AE.esc(wlLbl) + '">' + ico('clock', 15) + '</button>' +
              '<button type="button" class="ae-bay-hover-btn' + (inQ ? ' is-saved' : '') + '" data-quick-q="' + AE.esc(it.id) + '" title="' + AE.esc(qLbl) + '" aria-label="' + AE.esc(qLbl) + '">' + ico('queue_add', 15) + '</button>' +
            '</div>' +
            (dur ? '<span class="ae-bay-dur" style="font-size:10.5px;padding:1px 5px;">' + AE.esc(dur) + '</span>' : '') +
            (pct > 0 ? '<div class="ae-bay-prog-bar"><div class="ae-bay-prog-fill" style="width:' + pct + '%"></div></div>' : '') +
          '</div>' +
          '<div class="ae-bay-upnext-info">' +
            '<h4 class="' + upSa.cls + '"' + upSa.attrs + '>' + AE.esc(it.t) + '</h4>' +
            '<div class="' + upChSa.cls + '"' + upChSa.attrs + '>' + AE.esc(upChText) + '</div>' +
            (it.p ? '<div class="ae-bay-upnext-meta">' + AE.esc(it.p) + '</div>' : '') +
          '</div>' +
          '<button type="button" class="ae-bay-card-menu" data-bay-more="' + AE.esc(it.id) + '" aria-label="More options">' + ico('more_vert', 18) + '</button>' +
        '</div>'
      );
    }).join('');
  }

  // =========================================================================
  // VIEW 3: FULL-VIEWPORT NATIVE SCROLL-SNAP SHORTS REEL (100% YouTube Feel!)
  // =========================================================================
  AE.registerView('bayanaat-shorts', function (container, params) {
    params = params || {};
    var cat = normalizeCatalog();
    var shorts = getItemsByKind('s');
    if (!shorts.length) {
      AE.navigate('bayanaat', { tab: 'home' });
      return;
    }

    closeMiniPlayer();
    claimBayanaatAudioFocus();

    runtime.shortsIds = shorts.map(function (s) { return s.id; });
    var startIdx = params.id ? runtime.shortsIds.indexOf(params.id) : 0;
    if (startIdx < 0) startIdx = 0;
    runtime.shortsIdx = startIdx;
    runtime.shortsIframe = null;
    runtime.shortsPlaying = false;
    runtime.shortsCurTime = 0;
    runtime.shortsDur = 0;

    AE.setTopbar({
      title: AE.t('Shorts', 'مختصر کلپس'),
      productKey: null,
      showSearch: true,
      showLang: true
    });

    // Build sliding window of native scroll-snap slides (pre-rendered posters slide smoothly at 60fps!)
    var winStart = Math.max(0, startIdx - 4);
    var winEnd = Math.min(runtime.shortsIds.length, startIdx + 20);

    function buildSlideHtml(idx) {
      var sid = runtime.shortsIds[idx];
      var it = itemsById[sid] || { id: sid, t: 'Short', vs: '' };
      var bs = getBayState();
      var isLiked = bs.liked.indexOf(sid) !== -1;
      var isWL = bs.watchLater.indexOf(sid) !== -1;
      var reelTitleSa = scriptAttrs(it.t, 'ae-bay-reel-title');
      return (
        '<section class="ae-bay-reel-slide" data-slide-idx="' + idx + '" data-slide-id="' + AE.esc(sid) + '">' +
          '<div class="ae-bay-reel-center">' +
            '<div class="ae-bay-reel-stage">' +
              '<img class="ae-bay-reel-poster" src="' + AE.esc(thumbUrl(sid, 'hq')) + '" alt="" decoding="async">' +
              '<div class="ae-bay-reel-iframe-host"></div>' +
              '<div class="ae-bay-reel-pulse" data-reel-pulse="1"></div>' +
              '<div class="ae-bay-reel-overlay-meta">' +
                '<div class="ae-bay-reel-ch-row">' +
                  '<img src="' + AE.esc(cat.channel.avatar) + '" alt="">' +
                  '<span class="ae-bay-reel-ch-handle">' + AE.esc(AE.t('Peer Talha Qasmi Naqshbandi', 'پیر طلحہ قاسمی نقشبندی')) + '</span>' +
                '</div>' +
                '<h2 class="' + reelTitleSa.cls + '"' + reelTitleSa.attrs + '>' + AE.esc(it.t) + '</h2>' +
                '<div class="ae-bay-reel-count">' + AE.esc((idx + 1) + ' / ' + runtime.shortsIds.length) + '</div>' +
              '</div>' +
              '<div class="ae-bay-reel-prog" data-reel-prog="1"><div class="ae-bay-reel-prog-fill"></div></div>' +
            '</div>' +
            '<div class="ae-bay-reel-rail">' +
              '<div class="ae-bay-reel-act">' +
                '<button type="button" class="ae-bay-reel-btn' + (isLiked ? ' is-active' : '') + '" data-reel="like" aria-label="Favorite">' + ico('heart', 20) + '</button>' +
                '<span>' + AE.esc(AE.t('Like', 'پسند')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-reel-act">' +
                '<button type="button" class="ae-bay-reel-btn' + (isWL ? ' is-active' : '') + '" data-reel="wl" aria-label="' + AE.esc(isWL ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں')) + '">' + ico('clock', 20) + '</button>' +
                '<span>' + AE.esc(isWL ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-reel-act">' +
                '<button type="button" class="ae-bay-reel-btn" data-reel="mute" aria-label="Mute / Unmute">' + ico(runtime.shortsMuted ? 'vol_off' : 'vol_on', 20) + '</button>' +
                '<span>' + AE.esc(AE.t('Sound', 'آواز')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-reel-act">' +
                '<button type="button" class="ae-bay-reel-btn" data-reel="share" aria-label="Share">' + ico('share', 20) + '</button>' +
                '<span>' + AE.esc(AE.t('Share', 'شیئر')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-reel-act">' +
                '<a class="ae-bay-reel-btn ae-bay-reel-yt" href="https://www.youtube.com/shorts/' + AE.esc(encodeURIComponent(sid)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + AE.esc(AE.t('Open on YouTube', 'یوٹیوب پر کھولیں')) + '" title="' + AE.esc(AE.t('Open on YouTube', 'یوٹیوب پر کھولیں')) + '">' + ico('youtube', 20) + '</a>' +
                '<span>' + AE.esc(AE.t('YouTube', 'یوٹیوب')) + '</span>' +
              '</div>' +
              '<div class="ae-bay-reel-act">' +
                '<button type="button" class="ae-bay-reel-btn" data-reel="watch" aria-label="Full Watch">' + ico('open_ext', 20) + '</button>' +
                '<span>' + AE.esc(AE.t('Watch', 'کھولیں')) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>'
      );
    }

    var slidesHtml = '';
    for (var si = winStart; si < winEnd; si++) {
      slidesHtml += buildSlideHtml(si);
    }

    container.innerHTML =
      '<div class="ae-bay-reel-shell" id="ae-bay-reel-shell">' +
        '<div class="ae-bay-reel-feed" id="ae-bay-reel-feed">' + slidesHtml + '</div>' +
        '<div class="ae-bay-reel-nav-float">' +
          '<button type="button" class="ae-bay-reel-btn" id="ae-reel-prev-btn" data-reel-nav="prev" aria-label="Previous Short">' + ico('arrow_up', 22) + '</button>' +
          '<button type="button" class="ae-bay-reel-btn" id="ae-reel-next-btn" data-reel-nav="next" aria-label="Next Short">' + ico('arrow_down', 22) + '</button>' +
        '</div>' +
      '</div>';

    var shell = container.querySelector('#ae-bay-reel-shell');
    var feed = container.querySelector('#ae-bay-reel-feed');
    var prevNavBtn = container.querySelector('#ae-reel-prev-btn');
    var nextNavBtn = container.querySelector('#ae-reel-next-btn');
    wireImageFallbacks(feed);

    var activeSlideIdx = -1;
    var pulseTimer = null;

    function flashPulse(slideEl, iconName, isHeart) {
      if (!slideEl) return;
      var p = slideEl.querySelector('[data-reel-pulse]');
      if (!p) return;
      p.innerHTML = ico(iconName, 30);
      p.classList.toggle('is-heart', Boolean(isHeart));
      p.classList.add('is-show');
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(function () { p.classList.remove('is-show'); }, 520);
    }

    function updateFloatButtons() {
      if (prevNavBtn) prevNavBtn.disabled = (runtime.shortsIdx <= 0);
      if (nextNavBtn) nextNavBtn.disabled = (runtime.shortsIdx >= runtime.shortsIds.length - 1);
    }

    function extendWindowIfNeeded(idx) {
      // Append more slides smoothly when nearing bottom
      if (idx >= winEnd - 4 && winEnd < runtime.shortsIds.length) {
        var newEnd = Math.min(runtime.shortsIds.length, winEnd + 16);
        var frag = document.createElement('div');
        var extra = '';
        for (var k = winEnd; k < newEnd; k++) extra += buildSlideHtml(k);
        frag.innerHTML = extra;
        while (frag.firstChild) {
          var node = frag.firstChild;
          feed.appendChild(node);
          wireImageFallbacks(node);
          if (io) io.observe(node);
        }
        winEnd = newEnd;
      }
      // Prepend earlier slides when nearing top (preserving exact scrollTop!)
      if (idx <= winStart + 2 && winStart > 0) {
        var newStart = Math.max(0, winStart - 8);
        var slideH = feed.clientHeight || 600;
        var added = winStart - newStart;
        var frag2 = document.createElement('div');
        var pre = '';
        for (var j = newStart; j < winStart; j++) pre += buildSlideHtml(j);
        frag2.innerHTML = pre;
        var firstRef = feed.firstChild;
        while (frag2.firstChild) {
          var pnode = frag2.firstChild;
          feed.insertBefore(pnode, firstRef);
          wireImageFallbacks(pnode);
          if (io) io.observe(pnode);
        }
        feed.scrollTop += added * slideH;
        winStart = newStart;
      }
    }

    function activateSlide(idx) {
      if (idx === activeSlideIdx) return;
      var slideEl = feed.querySelector('.ae-bay-reel-slide[data-slide-idx="' + idx + '"]');
      if (!slideEl) return;

      // Unmount previous iframe cleanly so zero double-audio ever happens
      var prevSlides = feed.querySelectorAll('.ae-bay-reel-slide.is-active-slide');
      for (var p = 0; p < prevSlides.length; p++) {
        prevSlides[p].classList.remove('is-active-slide');
        var oldHost = prevSlides[p].querySelector('.ae-bay-reel-iframe-host');
        if (oldHost) oldHost.innerHTML = '';
        var oldFill = prevSlides[p].querySelector('.ae-bay-reel-prog-fill');
        if (oldFill) oldFill.style.width = '0%';
      }

      activeSlideIdx = idx;
      runtime.shortsIdx = idx;
      runtime.shortsCurTime = 0;
      runtime.shortsDur = 0;
      runtime.shortsPlaying = false;
      slideEl.classList.add('is-active-slide');

      var sid = runtime.shortsIds[idx];
      recordHistory(sid);
      updateFloatButtons();
      extendWindowIfNeeded(idx);

      var host = slideEl.querySelector('.ae-bay-reel-iframe-host');
      if (host) {
        var it = itemsById[sid] || { t: 'Short' };
        var src = buildEmbedUrl(sid, 0, true) + (runtime.shortsMuted ? '&mute=1' : '');
        host.innerHTML =
          '<iframe src="' + AE.esc(src) + '" ' +
            'referrerpolicy="strict-origin-when-cross-origin" ' +
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
            'allowfullscreen ' +
            'title="' + AE.esc(it.t) + '"></iframe>';
        var ifr = host.querySelector('iframe');
        runtime.shortsIframe = ifr;
        initPlayerHandshake(ifr);
      }
    }

    function scrollToIdx(targetIdx, instant) {
      if (targetIdx < 0 || targetIdx >= runtime.shortsIds.length) return;
      extendWindowIfNeeded(targetIdx);
      var target = feed.querySelector('.ae-bay-reel-slide[data-slide-idx="' + targetIdx + '"]');
      if (target) {
        feed.scrollTo({
          top: target.offsetTop,
          behavior: instant ? 'auto' : 'smooth'
        });
        if (instant) activateSlide(targetIdx);
      }
    }

    // IntersectionObserver swaps active Short automatically on EVERY native swipe / snap!
    var io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting && entries[i].intersectionRatio >= 0.65) {
            var idx = parseInt(entries[i].target.getAttribute('data-slide-idx'), 10);
            if (!isNaN(idx)) activateSlide(idx);
          }
        }
      }, { root: feed, threshold: [0.65] });
      var allS = feed.querySelectorAll('.ae-bay-reel-slide');
      for (var i = 0; i < allS.length; i++) io.observe(allS[i]);
    }

    // Scroll fallback for older WebViews where IntersectionObserver fires late
    var scrollEndTimer = null;
    function onFeedScroll() {
      clearTimeout(scrollEndTimer);
      scrollEndTimer = setTimeout(function () {
        var h = feed.clientHeight || 1;
        var approx = Math.round(feed.scrollTop / h);
        var slides = feed.querySelectorAll('.ae-bay-reel-slide');
        var slide = slides[approx];
        if (slide) {
          var idx = parseInt(slide.getAttribute('data-slide-idx'), 10);
          if (!isNaN(idx)) activateSlide(idx);
        }
      }, 120);
    }
    feed.addEventListener('scroll', onFeedScroll, { passive: true });

    // Jump straight to initial slide immediately (instant, no animation)
    requestAnimationFrame(function () {
      scrollToIdx(startIdx, true);
    });

    // Desktop Mouse Wheel / Trackpad smooth 1-Short-per-flick snapping
    var wheelLockUntil = 0;
    function onWheel(ev) {
      if (Math.abs(ev.deltaY) < 18) return;
      ev.preventDefault();
      var now = Date.now();
      if (now < wheelLockUntil) return;
      wheelLockUntil = now + 420;
      if (ev.deltaY > 0 && runtime.shortsIdx < runtime.shortsIds.length - 1) {
        scrollToIdx(runtime.shortsIdx + 1, false);
      } else if (ev.deltaY < 0 && runtime.shortsIdx > 0) {
        scrollToIdx(runtime.shortsIdx - 1, false);
      }
    }
    shell.addEventListener('wheel', onWheel, { passive: false });

    // Rail Actions, Floating Nav & Progress Seek (player center stays directly clickable!)
    shell.addEventListener('click', function (ev) {
      // Progress bar scrub
      var prog = ev.target.closest('[data-reel-prog]');
      if (prog && runtime.shortsIframe && runtime.shortsDur > 0) {
        var r = prog.getBoundingClientRect();
        var ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / (r.width || 1)));
        sendPlayerCmd(runtime.shortsIframe, 'seekTo', [ratio * runtime.shortsDur, true]);
        return;
      }

      // Floating Up/Down nav buttons
      var navBtn = ev.target.closest('[data-reel-nav]');
      if (navBtn) {
        var dir = navBtn.getAttribute('data-reel-nav');
        if (dir === 'prev' && runtime.shortsIdx > 0) scrollToIdx(runtime.shortsIdx - 1, false);
        else if (dir === 'next' && runtime.shortsIdx < runtime.shortsIds.length - 1) scrollToIdx(runtime.shortsIdx + 1, false);
        return;
      }

      // Right action rail buttons
      var btn = ev.target.closest('[data-reel]');
      if (btn) {
        var act = btn.getAttribute('data-reel');
        var slideEl = btn.closest('.ae-bay-reel-slide');
        var curSid = (slideEl && slideEl.getAttribute('data-slide-id')) || runtime.shortsIds[runtime.shortsIdx];
        if (act === 'like') {
          var on = toggleListId('liked', curSid, 'Added to Favorites', 'پسندیدہ میں شامل ہو گیا', 'Removed from Favorites', 'پسندیدہ سے ہٹا دیا گیا');
          btn.classList.toggle('is-active', on);
        } else if (act === 'wl') {
          var on2 = toggleListId('watchLater', curSid, 'Saved', 'محفوظ ہو گیا', 'Removed from Saved', 'محفوظ سے ہٹا دیا گیا');
          btn.classList.toggle('is-active', on2);
          btn.setAttribute('aria-label', on2 ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ کریں'));
          if (btn.nextElementSibling) btn.nextElementSibling.textContent = on2 ? AE.t('Saved', 'محفوظ') : AE.t('Save', 'محفوظ');
        } else if (act === 'mute') {
          runtime.shortsMuted = !runtime.shortsMuted;
          if (runtime.shortsIframe) sendPlayerCmd(runtime.shortsIframe, runtime.shortsMuted ? 'mute' : 'unMute');
          btn.innerHTML = ico(runtime.shortsMuted ? 'vol_off' : 'vol_on', 20);
        } else if (act === 'share') {
          shareVideo(curSid);
        } else if (act === 'watch') {
          AE.navigate('bayanaat-watch', { id: curSid });
        }
      }
    });

    function onKey(ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      if (ev.key === 'ArrowDown' && runtime.shortsIdx < runtime.shortsIds.length - 1) {
        ev.preventDefault();
        scrollToIdx(runtime.shortsIdx + 1, false);
      } else if (ev.key === 'ArrowUp' && runtime.shortsIdx > 0) {
        ev.preventDefault();
        scrollToIdx(runtime.shortsIdx - 1, false);
      } else if ((ev.key === ' ' || ev.key.toLowerCase() === 'k') && runtime.shortsIframe) {
        ev.preventDefault();
        var activeS = feed.querySelector('.ae-bay-reel-slide.is-active-slide');
        if (runtime.shortsPlaying) {
          sendPlayerCmd(runtime.shortsIframe, 'pauseVideo');
          runtime.shortsPlaying = false;
          flashPulse(activeS, 'pause', false);
        } else {
          sendPlayerCmd(runtime.shortsIframe, 'playVideo');
          runtime.shortsPlaying = true;
          flashPulse(activeS, 'play', false);
        }
      } else if (ev.key.toLowerCase() === 'm' && runtime.shortsIframe) {
        runtime.shortsMuted = !runtime.shortsMuted;
        sendPlayerCmd(runtime.shortsIframe, runtime.shortsMuted ? 'mute' : 'unMute');
      }
    }
    document.addEventListener('keydown', onKey);

    return function () {
      if (io) io.disconnect();
      clearTimeout(scrollEndTimer);
      clearTimeout(pulseTimer);
      feed.removeEventListener('scroll', onFeedScroll);
      shell.removeEventListener('wheel', onWheel);
      document.removeEventListener('keydown', onKey);
      runtime.shortsIframe = null;
      runtime.shortsPlaying = false;
    };
  });

  function openBayanDiarySheet(item, videoId) {
    var curSec = Math.floor(Number(runtime.currentTime) || 0);
    var tsLabel = curSec > 0 ? formatDuration(curSec) : '';
    var defaultTitle = String((item && item.t) || AE.t('Bayan Note', 'بیان کا نوٹ')).slice(0, 140);
    var isUr = AE.isUr();
    var uCls = isUr ? ' ae-ur' : '';

    var html =
      '<div style="display:flex;flex-direction:column;gap:12px;">' +
        '<div style="padding:10px 12px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<div style="font-size:0.82rem;color:var(--text-muted);" class="' + uCls.trim() + '">' +
            AE.esc(AE.t('Saves directly to Personal Diary (Live Bayanaat Notes)', 'براہِ راست ذاتی ڈائری (بیانات کے نوٹس) میں محفوظ ہوگا')) +
          '</div>' +
          (tsLabel
            ? '<button type="button" class="ae-bay-chip" id="ae-bay-diary-insert-ts" style="min-height:36px;">' +
                ico('clock', 14) + ' <span>+' + AE.esc(tsLabel) + '</span>' +
              '</button>'
            : '') +
        '</div>' +
        '<div>' +
          '<label for="ae-bay-diary-title" style="display:block;font-size:0.78rem;font-weight:700;color:var(--text-muted);margin-bottom:5px;" class="' + uCls.trim() + '">' +
            AE.esc(AE.t('Note Title', 'نوٹ کا عنوان')) +
          '</label>' +
          '<input id="ae-bay-diary-title" type="text" maxlength="200" value="' + AE.esc(defaultTitle) + '" style="width:100%;min-height:44px;padding:9px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.9rem;">' +
        '</div>' +
        '<div>' +
          '<label for="ae-bay-diary-body" style="display:block;font-size:0.78rem;font-weight:700;color:var(--text-muted);margin-bottom:5px;" class="' + uCls.trim() + '">' +
            AE.esc(AE.t('Key Lessons / Reflection', 'اہم نکات اور تاثرات')) +
          '</label>' +
          '<textarea id="ae-bay-diary-body" rows="5" placeholder="' + AE.esc(AE.t('Write your lesson, dua point, or takeaway from this bayan...', 'اس بیان کے اہم نکات، نصیحت یا دعا کے الفاظ یہاں لکھیں...')) + '" style="width:100%;min-height:124px;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.92rem;line-height:1.55;resize:vertical;">' +
            (tsLabel ? AE.esc('[' + tsLabel + '] ') : '') +
          '</textarea>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">' +
          '<button type="button" class="ae-btn" id="ae-bay-diary-cancel" style="min-height:44px;">' + AE.esc(AE.t('Cancel', 'منسوخ')) + '</button>' +
          '<button type="button" class="ae-btn ae-btn-emerald" id="ae-bay-diary-save" style="min-height:44px;">' +
            ico('diary_note', 17) + '<span>' + AE.esc(AE.t('Save to Diary', 'ڈائری میں محفوظ کریں')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    AE.openSheet(AE.t('Jot Note to Diary', 'ڈائری میں نوٹ لکھیں'), html, function (body) {
      var titleEl = body.querySelector('#ae-bay-diary-title');
      var bodyEl = body.querySelector('#ae-bay-diary-body');
      var tsBtn = body.querySelector('#ae-bay-diary-insert-ts');
      var cancelBtn = body.querySelector('#ae-bay-diary-cancel');
      var saveBtn = body.querySelector('#ae-bay-diary-save');

      if (bodyEl) {
        setTimeout(function () {
          try {
            bodyEl.focus();
            bodyEl.setSelectionRange(bodyEl.value.length, bodyEl.value.length);
          } catch (_) {}
        }, 60);
      }

      if (tsBtn && bodyEl) {
        tsBtn.addEventListener('click', function () {
          var liveSec = Math.floor(Number(runtime.currentTime) || curSec || 0);
          var stamp = '[' + (formatDuration(liveSec) || tsLabel || '0:00') + '] ';
          bodyEl.value = (bodyEl.value ? (bodyEl.value.replace(/\s+$/, '') + '\n') : '') + stamp;
          bodyEl.focus();
        });
      }

      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () { AE.closeSheet(); });
      }

      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var noteText = String((bodyEl && bodyEl.value) || '').trim();
          var noteTitle = String((titleEl && titleEl.value) || '').trim() || defaultTitle;
          if (!noteText) {
            AE.toast(AE.t('Please write a note before saving.', 'محفوظ کرنے سے پہلے نوٹ درج کریں۔'));
            if (bodyEl) bodyEl.focus();
            return;
          }
          if (!global.AEDiary || typeof global.AEDiary.addEntry !== 'function') {
            AE.toast(AE.t('Personal Diary module is not ready yet.', 'ذاتی ڈائری ابھی دستیاب نہیں ہے۔'));
            return;
          }
          saveBtn.disabled = true;
          var watchSec = Math.floor(Number(runtime.currentTime) || curSec || 0);
          global.AEDiary.addEntry({
            category: 'bayan_note',
            title: noteTitle,
            bodyText: noteText,
            sourceRef: {
              type: 'bayanaat',
              videoId: videoId,
              title: (item && item.t) || noteTitle,
              timestampSec: watchSec,
              url: 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId)
            }
          }).then(function () {
            AE.closeSheet();
            AE.toast(AE.t('Saved to Personal Diary (Bayanaat Notes).', 'ذاتی ڈائری (بیانات کے نوٹس) میں محفوظ ہو گیا۔'));
          }).catch(function () {
            saveBtn.disabled = false;
            AE.toast(AE.t('Could not save note to Diary.', 'ڈائری میں نوٹ محفوظ نہیں ہو سکا۔'));
          });
        });
      }
    });
  }

  // =========================================================================
  // STARTUP HOOKS, DEEP LINKS & PUBLIC API
  // =========================================================================
  function handleDeepLinkHash() {
    try {
      var h = String(global.location && global.location.hash || '');
      var m = h.match(/#bayanaat-watch\?v=([A-Za-z0-9_-]{11})/);
      if (m && m[1]) {
        global.history.replaceState(null, '', global.location.pathname + global.location.search);
        AE.navigate('bayanaat-watch', { id: m[1] });
        return true;
      }
    } catch (_) {}
    return false;
  }

  setTimeout(function () {
    handleDeepLinkHash();
    updateNavBadges();
    runBackgroundReminderCheck();
  }, 500);

  setInterval(function () {
    if (document.visibilityState !== 'visible') return;
    if (isBayanaatScreen()) checkLiveFeed(false);
    else runBackgroundReminderCheck();
  }, 15 * 60 * 1000);

  function flushAndPauseOnHide() {
    var activeId = runtime.miniActive ? runtime.miniId : runtime.watchId;
    if (activeId && runtime.currentTime > 3) {
      saveVideoProgress(activeId, runtime.currentTime, runtime.duration);
    }
    pauseActivePlayback();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      flushAndPauseOnHide();
    } else if (document.visibilityState === 'visible') {
      if (isBayanaatScreen()) checkLiveFeed(false);
      else runBackgroundReminderCheck();
    }
  });
  document.addEventListener('ae:route', function () {
    updateNavBadges();
  });
  global.addEventListener('pagehide', flushAndPauseOnHide);
  global.addEventListener('online', function () {
    if (isBayanaatScreen()) checkLiveFeed(true);
    else runBackgroundReminderCheck();
  });
  global.addEventListener('hashchange', handleDeepLinkHash);

  global.AEBayanaat = {
    getCatalog: normalizeCatalog,
    searchCatalog: searchCatalog,
    getUnreadCount: getUnreadCount,
    checkLiveFeed: checkLiveFeed,
    runBackgroundReminderCheck: runBackgroundReminderCheck,
    pausePlayback: pauseActivePlayback,
    closeMiniPlayer: closeMiniPlayer,
    openVideo: function (videoId, playlistId) {
      if (isValidId(videoId)) AE.navigate('bayanaat-watch', { id: videoId, playlist: playlistId || '' });
    },
    openNotificationsSheet: openNotificationsSheet
  };
})(window);
