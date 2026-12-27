(function (root) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const XLINK_NS = 'http://www.w3.org/1999/xlink';
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;
  const MAKKAH = Object.freeze({ lat: 21.422487, lon: 39.826206 });
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  // Verified 36-landmass global coastline dataset (586 vertices at 0.25 deg precision, 1,499 bytes, 0 self-intersections)
  const COAST_VLQ = 'rBgJbIDOCiB8BEEUbUYABKcKaQeIDWUIBZcDoBESMYIGUoBEhCEBYeSbJfPKXVZXFLaFKZPRUKQgBQgBYkBS4BKoBFsCVjBJkBNcSDO0BFwCOgCawBhBgBgBgCIoCWsCMkCdoDFgDNgDAgDNgDNuBNAd9BTnCBDdtBnBHcKgBcUrCL_BB3BhBoBPTvBbZbHbRMXDTTDBYNSXHHQVNmBNXNShBBVPZpBXfPRKLLWfAdhBdHQbYDbQdQnBVOLcJaH2BZDPoBVIVLjBfPbDdRJPePeFcBUTDJOGITKnBClBEFKfERSRCELORKDAJYAOMCJaRNRfZjBRjBPNBFgBPYLQLYTcAMDNPSAKQCKYCSbFpBIHWWMwBG0BDPUXKSOhBLdIRZFNLHZAITLLRYHUdUPIHHORQDSNPDFLBONKTMRQLFTDNFTNJTNL,kI6HAJKTQfOfQfeXBHwBBSEPdfvBhBfLjBIjBAjBrBhBEfVVPflBbvBFLEHiBX4BVwBMoBJwBXoBEmBXEfSjBNrBBfUfgBPeMmBHMYsBiBgBSYOSeDoBM0BEMDDXkBLoBLCOmBHoBB,vTkCjBAXQPUnBMfKrBSbULcbcfgBObObILRQXePeZQPaPiBAyBbWXgBnBYnBQjCEjBT_BXfoBIYXUoBIXSsCU8DLgCBoCEoCJwCBwCa4BNwBbvCfPfgDbYbIoBAwBgDbQKgC9BvBRvBJcDETgBEvBXHMXXfLLnBrBbGzBRQLUrBFrBARZBfQZkBBEUcEJXAVmBBAjBcL,vTkCUSgBMcNwBAgBd4BlBQPoBTsBJcPCVdjBHnBLlBXBjBbfvBTTXDEXnBPTXTbHrBYRTFrBUPwBQ4BQ4BEgCE0BnBcXwBViBKWFUSY,0jB1CYlBcnBkBvBBnBTfHPZJrBETWXGjBa3BJPJ3BBEWPwBEcoBQaUiBcgBQwBBDZkBPKc,_KgP7BgBTkBToB7CYfQgDcgFM4DH4CJflBfrBvCXvBTff,rBwMUEiBEEMNILOHGGMJIPAFLENOFEJNBDJOB,tC8McGCKCOTANJCL,zFgQ8BCMKTIzBBLF,iLpGWCU0BGgBHUNbXTHjB,gUuCORJLFI,4gBwIUESHYKQIIeDOJFHTRFJNbF,ijBsKYESKFIXKLR,0gB4HKIBMNAAJ,6XsBaNgBRa5BJAbabiB,sazBoBBgBHBHpBIbG,qbMaMiBeSLHdLnBbCVC,6drBKMQFFSagBfBPV,4gBLcEcHgBJoBZcdbGbInBCXeXM,gewDUDMDLcFQJADV,we4BcLIQDSTH,ie2FEFIaHD,orBzIUPYJJNPPJSES,mrBlKMFLRRRZDFIYQQO,mkBlKcABRNDJK,nVwFYKkBLaLZDfU,zS0EYMYLXF,5O8LeDWEVgBRL,nVoS4CHgDrBXf3CQPgB,vdkSoDCQd_CA,vVsUgGInDnBvCH,4C8TwCEQT3BH,kDuJYEDL,iCqKMBBPHC,8F8IWBJBLC,iI2ISGFD';

  const VALID_CODES = { F: 1, D: 1, A: 1, M: 1, I: 1 };
  let mapUid = 0;
  let cachedCoastD = null;
  let cachedGraticuleD = null;

  const el = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, String(attrs[k]));
    return n;
  };
  const projX = lon => (lon + 180) * 2;
  const projY = lat => (90 - lat) * 2;
  const wrapNear = (lon, ref) => lon - 360 * Math.round((lon - ref) / 360);
  const isPt = p => !!(p && Number.isFinite(p.lat) && Number.isFinite(p.lon));
  const toDate = v => {
    const d = v instanceof Date ? v : (v != null ? new Date(v) : new Date());
    return Number.isFinite(d.getTime()) ? d : new Date();
  };

  // --- 1. Coastline Decoder & Graticule ---
  function getCoastD() {
    if (cachedCoastD) return cachedCoastD;
    let d = '';
    for (const seg of COAST_VLQ.split(',')) {
      let i = 0, lon = 0, lat = 0, first = true;
      const rd = () => {
        let r = 0, sh = 0, b;
        do { b = B64.indexOf(seg.charAt(i++)); r |= (b & 31) << sh; sh += 5; } while (b & 32);
        return (r >>> 1) ^ -(r & 1);
      };
      while (i < seg.length) {
        lon += rd(); lat += rd();
        d += `${first ? 'M' : 'L'}${((lon / 4 + 180) * 2).toFixed(1)} ${((90 - lat / 4) * 2).toFixed(1)}`;
        first = false;
      }
      d += 'Z';
    }
    return (cachedCoastD = d);
  }

  function buildGraticuleD() {
    if (cachedGraticuleD) return cachedGraticuleD;
    let d = '';
    for (let lon = -540; lon <= 540; lon += 30) d += `M${projX(lon)} 0V360`;
    for (let lat = -60; lat <= 60; lat += 30) d += `M-720 ${projY(lat)}H1440`;
    return (cachedGraticuleD = d);
  }

  // --- 2. Spherical Geodesic & Viewport Math ---
  const toVec = (lat, lon) => {
    const p = lat * RAD, l = lon * RAD, c = Math.cos(p);
    return [c * Math.cos(l), c * Math.sin(l), Math.sin(p)];
  };
  const fromVec = v => ({ lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) * DEG, lon: Math.atan2(v[1], v[0]) * DEG });

  function slerp(a, b, f) {
    const t = Math.max(0, Math.min(1, f));
    const v1 = toVec(a.lat, a.lon), v2 = toVec(b.lat, b.lon);
    const dot = Math.max(-1, Math.min(1, v1[0]*v2[0] + v1[1]*v2[1] + v1[2]*v2[2]));
    const om = Math.atan2(Math.hypot(
      v1[1]*v2[2] - v1[2]*v2[1], v1[2]*v2[0] - v1[0]*v2[2], v1[0]*v2[1] - v1[1]*v2[0]
    ), dot);
    if (om < 1e-7) return { lat: a.lat, lon: a.lon };
    if (Math.PI - om < 1e-6) {
      // Antipodal guard: choose orthogonal great circle to avoid sin(pi) == 0 division
      const ax = Math.abs(v1[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      let px = v1[1]*ax[2] - v1[2]*ax[1], py = v1[2]*ax[0] - v1[0]*ax[2], pz = v1[0]*ax[1] - v1[1]*ax[0];
      const pl = Math.hypot(px, py, pz) || 1;
      px /= pl; py /= pl; pz /= pl;
      const ca = Math.cos(t * Math.PI), sa = Math.sin(t * Math.PI);
      return fromVec([ca*v1[0] + sa*px, ca*v1[1] + sa*py, ca*v1[2] + sa*pz]);
    }
    const s = Math.sin(om), w1 = Math.sin((1 - t) * om) / s, w2 = Math.sin(t * om) / s;
    return fromVec([w1*v1[0] + w2*v2[0], w1*v1[1] + w2*v2[1], w1*v1[2] + w2*v2[2]]);
  }

  function trueBearing(a, b) {
    if (
      b &&
      Math.abs(b.lat - MAKKAH.lat) < 1e-6 &&
      Math.abs(b.lon - MAKKAH.lon) < 1e-6 &&
      root &&
      root.MQSalahAstro &&
      typeof root.MQSalahAstro.computeQibla === 'function'
    ) {
      const q = root.MQSalahAstro.computeQibla(a.lat, a.lon);
      if (q && Number.isFinite(q.bearing)) return q.bearing;
    }
    const p1 = a.lat * RAD, p2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD;
    return (Math.atan2(
      Math.sin(dl) * Math.cos(p2),
      Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)
    ) * DEG + 360) % 360;
  }

  function angularDistDeg(a, b) {
    const v1 = toVec(a.lat, a.lon), v2 = toVec(b.lat, b.lon);
    const dot = Math.max(-1, Math.min(1, v1[0]*v2[0] + v1[1]*v2[1] + v1[2]*v2[2]));
    return Math.atan2(Math.hypot(
      v1[1]*v2[2] - v1[2]*v2[1], v1[2]*v2[0] - v1[0]*v2[2], v1[0]*v2[1] - v1[1]*v2[0]
    ), dot) * DEG;
  }

  function sampleArc(a, b, steps, refLon) {
    const n = Math.max(4, steps || 48), raw = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, pt = slerp(a, b, f);
      raw.push({ lat: pt.lat, lon: pt.lon, f });
    }
    const out = [];
    let prev = wrapNear(raw[0].lon, refLon || 0);
    out.push({ lat: raw[0].lat, lon: prev, f: 0 });
    for (let i = 1; i < raw.length; i++) {
      const lon = wrapNear(raw[i].lon, prev);
      if (Math.abs(lon - prev) > 12) {
        const mf = (i - 0.5) / n, m = slerp(a, b, mf), ml = wrapNear(m.lon, prev);
        out.push({ lat: m.lat, lon: ml, f: mf });
        prev = ml;
      }
      const lon2 = wrapNear(raw[i].lon, prev);
      out.push({ lat: raw[i].lat, lon: lon2, f: raw[i].f });
      prev = lon2;
    }
    return out;
  }

  function ptsToPathD(pts, lonShift) {
    if (!pts || pts.length < 2) return '';
    const sh = lonShift || 0;
    let d = '';
    for (let i = 0; i < pts.length; i++) {
      d += `${i ? 'L' : 'M'}${projX(pts[i].lon + sh).toFixed(2)} ${projY(pts[i].lat).toFixed(2)}`;
    }
    return d;
  }

  function minLonSpan(lons) {
    if (!lons || !lons.length) return { lonMin: -180, lonMax: 180, lonMid: 0, lonSpan: 360 };
    const norm = lons.map(l => ((l % 360) + 360) % 360).sort((x, y) => x - y);
    let maxGap = -1, idx = 0;
    for (let i = 0; i < norm.length; i++) {
      const gap = (i + 1 < norm.length ? norm[i + 1] : norm[0] + 360) - norm[i];
      if (gap > maxGap) { maxGap = gap; idx = i; }
    }
    const lonMin = norm[(idx + 1) % norm.length], lonSpan = Math.max(0, 360 - maxGap);
    const lonMid = lonMin + lonSpan / 2, shift = 360 * Math.round(lonMid / 360);
    return { lonMin: lonMin - shift, lonMax: lonMin - shift + lonSpan, lonMid: lonMid - shift, lonSpan };
  }

  function computeViewBox(routePts, includeMakkah, worldMode, aspect) {
    const ar = (Number.isFinite(aspect) && aspect > 0.4) ? aspect : (16 / 9);
    if (worldMode) return { vx: 0, vy: 12, vw: 720, vh: 292, lonMin: -180, lonMax: 180, lonMid: 0 };
    const pts = includeMakkah ? routePts.concat([MAKKAH]) : routePts.slice();
    const sp = minLonSpan(pts.map(p => p.lon));
    let minLat = 90, maxLat = -90;
    for (const p of pts) { if (p.lat < minLat) minLat = p.lat; if (p.lat > maxLat) maxLat = p.lat; }
    let wDeg = Math.max(46, sp.lonSpan * 1.24), hDeg = Math.max(24, (maxLat - minLat) * 1.32);
    if (wDeg / hDeg < ar) wDeg = hDeg * ar; else hDeg = wDeg / ar;
    if (wDeg > 360) { wDeg = 360; hDeg = 360 / ar; }
    if (hDeg > 180) hDeg = 180;
    let midLat = (minLat + maxLat) / 2;
    const latFloor = -64, latCeil = 86;
    if (hDeg >= latCeil - latFloor) {
      midLat = hDeg >= 180 ? 0 : Math.max(-90 + hDeg / 2, Math.min(90 - hDeg / 2, midLat));
    } else {
      midLat = Math.max(latFloor + hDeg / 2, Math.min(latCeil - hDeg / 2, midLat));
    }
    return {
      vx: projX(sp.lonMid - wDeg / 2), vy: projY(midLat + hDeg / 2),
      vw: wDeg * 2, vh: hDeg * 2,
      lonMin: sp.lonMid - wDeg / 2, lonMax: sp.lonMid + wDeg / 2, lonMid: sp.lonMid
    };
  }

  // --- 3. Real-Time Solar Ephemeris & Dual-Zone Terminator ---
  function getSubsolar(date) {
    const n = (toDate(date).getTime() / 86400000 + 2440587.5) - 2451545.0;
    const L = ((280.460 + 0.9856474 * n) % 360 + 360) % 360;
    const g = (((357.528 + 0.9856003 * n) % 360 + 360) % 360) * RAD;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
    const eps = (23.439 - 0.0000004 * n) * RAD;
    const decl = Math.asin(Math.max(-1, Math.min(1, Math.sin(eps) * Math.sin(lam))));
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * DEG;
    const gmst = ((280.46061837 + 360.98564736629 * n) % 360 + 360) % 360;
    const subLon = ((((ra - gmst) % 360) + 540) % 360) - 180;
    return { decl, declDeg: decl * DEG, subLon };
  }

  function buildTerminatorPaths(date, lonMin, lonMax, lonMid) {
    const { decl, declDeg, subLon } = getSubsolar(date);
    const mn = Number.isFinite(lonMin) ? lonMin : -180;
    const mx = Number.isFinite(lonMax) ? lonMax : 180;
    const md = Number.isFinite(lonMid) ? lonMid : (mn + mx) / 2;
    const poleY = decl >= 0 ? 360 : 0; // South pole dark in N-summer, North pole dark in N-winter
    const l0 = Math.floor(mn / 2) * 2 - 4, l1 = Math.ceil(mx / 2) * 2 + 4;
    const td = Math.tan(decl), safeTd = Math.abs(td) < 1e-4 ? (td < 0 ? -1e-4 : 1e-4) : td;

    // Layer 1: Geometric Sunrise/Sunset Terminator (h = 0 deg)
    let curve0 = '';
    for (let lon = l0; lon <= l1; lon += 2) {
      const lat = Math.atan(-Math.cos((lon - subLon) * RAD) / safeTd) * DEG;
      curve0 += `${lon === l0 ? 'M' : 'L'}${projX(lon).toFixed(1)} ${projY(lat).toFixed(1)}`;
    }
    const night0 = `${curve0}L${projX(l1).toFixed(1)} ${poleY}L${projX(l0).toFixed(1)} ${poleY}Z`;

    // Layer 2: Astronomical Night Core (h = -18 deg, Fajr/Isha boundary)
    let night18 = '';
    if (Math.abs(declDeg) >= 18) {
      // Solstice Regime: dark cap covers winter pole, spans all longitudes
      const A = Math.sin(decl), C = Math.sin(-18 * RAD);
      const norm = x => ((x + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      let c18 = '';
      for (let lon = l0; lon <= l1; lon += 2) {
        const B = Math.cos(decl) * Math.cos((lon - subLon) * RAD);
        const R = Math.hypot(A, B) || 1e-9, psi = Math.atan2(B, A);
        const u = Math.asin(Math.max(-1, Math.min(1, C / R)));
        const p1 = norm(u - psi), p2 = norm(Math.PI - u - psi);
        const lat = (Math.abs(p1) <= Math.abs(p2) ? p1 : p2) * DEG;
        c18 += `${lon === l0 ? 'M' : 'L'}${projX(lon).toFixed(1)} ${projY(lat).toFixed(1)}`;
      }
      night18 = `${c18}L${projX(l1).toFixed(1)} ${poleY}L${projX(l0).toFixed(1)} ${poleY}Z`;
    } else {
      // Equinox Regime: closed 72 deg spherical cap around antisolar point
      const phiA = -decl, rho = 72 * RAD;
      const sinPhiA = Math.sin(phiA), cosPhiA = Math.cos(phiA);
      const sinRho = Math.sin(rho), cosRho = Math.cos(rho);
      const baseAntiLon = wrapNear(subLon + 180, md);
      for (const shift of [-360, 0, 360]) {
        const centerLon = baseAntiLon + shift;
        if (centerLon + 96 < mn || centerLon - 96 > mx) continue;
        let ring = '';
        for (let i = 0; i < 96; i++) {
          const az = (2 * Math.PI * i) / 96;
          const sinP = Math.max(-1, Math.min(1, sinPhiA * cosRho + cosPhiA * sinRho * Math.cos(az)));
          const lat = Math.asin(sinP) * DEG;
          const dLon = Math.atan2(Math.sin(az) * sinRho * cosPhiA, cosRho - sinPhiA * sinP) * DEG;
          ring += `${i ? 'L' : 'M'}${projX(centerLon + dLon).toFixed(1)} ${projY(lat).toFixed(1)}`;
        }
        night18 += ring + 'Z';
      }
    }
    return { night0, horizon0: curve0, night18, subLon, declDeg };
  }

  // --- 4. Drawing Primitives ---
  function appendKaabaPin(parent, lon, lat, u, labelY) {
    const g = el('g', { transform: `translate(${projX(lon).toFixed(2)} ${projY(lat).toFixed(2)}) scale(${u.toFixed(3)})` });
    g.appendChild(el('circle', { r: 10, fill: 'var(--mq-map-qibla)', opacity: '0.18' }));
    g.appendChild(el('polygon', { points: '0,-7.5 2.2,-2.2 7.5,0 2.2,2.2 0,7.5 -2.2,2.2 -7.5,0 -2.2,-2.2', fill: 'var(--mq-map-qibla)', opacity: '0.35' }));
    g.appendChild(el('rect', { x: -4.2, y: -4.2, width: 8.4, height: 8.4, rx: 1.2, fill: '#111111', stroke: '#e5b863', 'stroke-width': 1.2 }));
    g.appendChild(el('line', { x1: -4.2, y1: -1.4, x2: 4.2, y2: -1.4, stroke: '#e5b863', 'stroke-width': 1.1 }));
    const ly = Number.isFinite(labelY) ? labelY : 16;
    const t = el('text', { class: 'mq-fmap-lbl', x: 0, y: ly, 'text-anchor': 'middle', 'font-size': 11, style: 'font-size:11px' });
    t.textContent = 'Makkah';
    g.appendChild(t);
    parent.appendChild(g);
  }

  function appendQiblaChevron(parent, qPts, sh, u) {
    if (!qPts || qPts.length < 3) return;
    const mid = Math.floor(qPts.length / 2), a = qPts[mid], b = qPts[mid + 1] || qPts[qPts.length - 1];
    const dpx = projX(b.lon + sh) - projX(a.lon + sh), dpy = projY(b.lat) - projY(a.lat);
    if (Math.hypot(dpx, dpy) < 1e-4) return;
    const ang = Math.atan2(dpx, -dpy) * DEG;
    parent.appendChild(el('path', {
      d: 'M0 -4.5 L3.5 3.5 L0 1.4 L-3.5 3.5 Z',
      fill: 'var(--mq-map-qibla)',
      transform: `translate(${projX(a.lon + sh).toFixed(2)} ${projY(a.lat).toFixed(2)}) scale(${u.toFixed(3)}) rotate(${ang.toFixed(1)})`
    }));
  }

  function resolvePrayerCode(pr) {
    if (pr && pr.code) {
      const c = String(pr.code).trim().charAt(0).toUpperCase();
      if (VALID_CODES[c]) return c;
    }
    const raw = String((pr && (pr.key || pr.name || pr.id)) || '').trim().toLowerCase();
    if (raw.startsWith('fajr') || raw === 'f') return 'F';
    if (raw.startsWith('dhuhr') || raw.startsWith('zuhr') || raw.startsWith('juma') || raw === 'd') return 'D';
    if (raw.startsWith('asr') || raw === 'a') return 'A';
    if (raw.startsWith('maghrib') || raw === 'm') return 'M';
    if (raw.startsWith('isha') || raw === 'i') return 'I';
    return 'D';
  }

  function buildQiblaTiledPaths(qPts, vb) {
    if (!qPts || qPts.length < 2) return { d: '', shifts: [] };
    let qMin = Infinity, qMax = -Infinity;
    for (const p of qPts) { if (p.lon < qMin) qMin = p.lon; if (p.lon > qMax) qMax = p.lon; }
    const shifts = [];
    let d = '';
    for (const sh of [-360, 0, 360]) {
      if (qMax + sh >= vb.lonMin - 4 && qMin + sh <= vb.lonMax + 4) {
        shifts.push(sh);
        d += ptsToPathD(qPts, sh);
      }
    }
    if (!shifts.length) { shifts.push(0); d = ptsToPathD(qPts, 0); }
    return { d, shifts };
  }

  // --- 5. Interactive SVG Map Instance ---
  function createFlightMap(container, opts) {
    const onSelectPrayer = (opts && typeof opts.onSelectPrayer === 'function') ? opts.onSelectPrayer : () => {};
    const landId = `mq-fmap-land-${++mapUid}`;

    const svg = el('svg', {
      class: 'mq-fmap-svg', dir: 'ltr', preserveAspectRatio: 'xMidYMid meet',
      role: 'img', 'aria-label': 'Offline Flight Route, Qibla, and Day/Night World Map'
    });
    const defs = el('defs');
    defs.appendChild(el('path', { id: landId, d: getCoastD() }));
    svg.appendChild(defs);

    const bg = el('rect', { x: -720, y: 0, width: 2160, height: 360, fill: 'var(--mq-map-ocean)' });
    const gGrid = el('g');
    gGrid.appendChild(el('path', { class: 'mq-fmap-grid', d: buildGraticuleD() }));
    gGrid.appendChild(el('path', {
      class: 'mq-fmap-grid mq-fmap-grid-eq',
      d: `M-720 ${projY(0)}H1440M-720 ${projY(23.44)}H1440M-720 ${projY(-23.44)}H1440`
    }));

    const gLand = el('g');
    for (const tx of [-720, 0, 720]) {
      const useEl = el('use', { href: `#${landId}`, class: 'mq-fmap-land', transform: `translate(${tx} 0)` });
      useEl.setAttributeNS(XLINK_NS, 'xlink:href', `#${landId}`);
      gLand.appendChild(useEl);
    }

    const pNight0 = el('path', { class: 'mq-fmap-night1' });
    const pNight18 = el('path', { class: 'mq-fmap-night2' });
    const pHorizon = el('path', { class: 'mq-fmap-horizon' });
    const pRem = el('path', { class: 'mq-fmap-rem' });
    const pElGlow = el('path', { class: 'mq-fmap-el-glow' });
    const pEl = el('path', { class: 'mq-fmap-el' });
    const pQGlow = el('path', { class: 'mq-fmap-q-glow' });
    const pQ = el('path', { class: 'mq-fmap-q' });
    const gDyn = el('g');

    for (const node of [bg, gGrid, gLand, pNight0, pNight18, pHorizon, pRem, pElGlow, pEl, pQGlow, pQ, gDyn]) {
      svg.appendChild(node);
    }
    if (container) { container.innerHTML = ''; container.appendChild(svg); }

    let lastState = null, lastW = 0, lastH = 0, destroyed = false, ro = null;
    const prayerMap = new Map();

    const activatePin = target => {
      if (destroyed) return;
      const pin = target && target.closest ? target.closest('[data-prayer-id]') : null;
      const pid = pin && pin.getAttribute('data-prayer-id');
      if (pid && prayerMap.has(pid)) onSelectPrayer(prayerMap.get(pid));
    };
    const onClick = e => activatePin(e.target);
    const onKeyDown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const pin = e.target && e.target.closest ? e.target.closest('[data-prayer-id]') : null;
        if (pin) { e.preventDefault(); activatePin(pin); }
      }
    };
    svg.addEventListener('click', onClick);
    svg.addEventListener('keydown', onKeyDown);

    function render(state) {
      if (destroyed) return null;
      const st = state || {};
      lastState = st;

      const cw = svg.clientWidth || 0, ch = svg.clientHeight || 0;
      lastW = cw; lastH = ch;
      const aspect = (cw > 0 && ch > 0) ? (cw / ch) : (16 / 9);
      const timeUtc = toDate(st.timeUtc);
      const isFlight = isPt(st.origin) && isPt(st.dest) && angularDistDeg(st.origin, st.dest) > 0.05;

      gDyn.innerHTML = '';
      prayerMap.clear();

      // --- GROUND MODE (!state.dest, single state.location) ---
      if (!isFlight) {
        const loc = isPt(st.location) ? st.location : (isPt(st.origin) ? st.origin : MAKKAH);
        const distDeg = angularDistDeg(loc, MAKKAH);
        const rawQ = distDeg > 0.15 ? sampleArc(loc, MAKKAH, 48, 0) : [loc, MAKKAH];
        const vb = computeViewBox(rawQ, true, !!st.worldMode, aspect);
        svg.setAttribute('viewBox', `${vb.vx.toFixed(1)} ${vb.vy.toFixed(1)} ${vb.vw.toFixed(1)} ${vb.vh.toFixed(1)}`);
        svg.setAttribute('aria-label', 'Offline Flight Route, Qibla, and Day/Night World Map');
        const u = vb.vw / Math.max(280, cw || 360);

        const term = buildTerminatorPaths(timeUtc, vb.lonMin, vb.lonMax, vb.lonMid);
        pNight0.setAttribute('d', term.night0);
        pNight18.setAttribute('d', term.night18);
        pHorizon.setAttribute('d', term.horizon0);
        pElGlow.setAttribute('d', ''); pEl.setAttribute('d', ''); pRem.setAttribute('d', '');

        const curPt = { lat: loc.lat, lon: wrapNear(loc.lon, vb.lonMid) };
        const qPts = distDeg > 0.15 ? sampleArc(curPt, MAKKAH, 48, curPt.lon) : [];
        const qTiled = buildQiblaTiledPaths(qPts, vb);
        pQGlow.setAttribute('d', qTiled.d);
        pQ.setAttribute('d', qTiled.d);

        for (const sh of qTiled.shifts) appendQiblaChevron(gDyn, qPts, sh, u);
        const makkahLon = qPts.length ? wrapNear(qPts[qPts.length - 1].lon, vb.lonMid) : wrapNear(MAKKAH.lon, vb.lonMid);
        const nearMakkah = distDeg > 0.05 && distDeg < (st.worldMode ? 8 : 3.5);
        const locAbove = curPt.lat >= MAKKAH.lat;
        const makkahLabelY = nearMakkah ? (locAbove ? 18 : -12) : 16;
        appendKaabaPin(gDyn, makkahLon, MAKKAH.lat, u, makkahLabelY);

        if (distDeg > 0.05) {
          const locG = el('g', { transform: `translate(${projX(curPt.lon).toFixed(2)} ${projY(curPt.lat).toFixed(2)}) scale(${u.toFixed(3)})` });
          locG.appendChild(el('circle', { r: 9.5, fill: 'var(--mq-map-route)', opacity: '0.22' }));
          locG.appendChild(el('circle', { r: 4.8, fill: 'var(--mq-map-route)', stroke: 'var(--theme-bg)', 'stroke-width': 2 }));
          locG.appendChild(el('circle', { r: 1.6, fill: 'var(--theme-bg)' }));
          const lbl = loc.label || loc.name || loc.city || loc.iata || '';
          if (lbl) {
            let lx = 0, ly, anchor = 'middle';
            if (nearMakkah) {
              ly = locAbove ? -12 : 18;
              if (Math.abs(curPt.lat - MAKKAH.lat) < 0.8) {
                const westOfMakkah = wrapNear(curPt.lon, makkahLon) < makkahLon;
                lx = westOfMakkah ? -11 : 11;
                anchor = westOfMakkah ? 'end' : 'start';
              }
            } else {
              const goingUp = (qPts[1] || MAKKAH).lat > curPt.lat;
              ly = goingUp ? 16 : -11;
            }
            const lt = el('text', { class: 'mq-fmap-lbl', x: lx, y: ly, 'text-anchor': anchor, 'font-size': 11, style: 'font-size:11px' });
            lt.textContent = String(lbl);
            locG.appendChild(lt);
          }
          gDyn.appendChild(locG);
        }
        return { mode: 'ground', curPt, trueTrk: null, qiblaDeg: trueBearing(loc, MAKKAH), cabinRelDeg: null, subsolar: { lat: term.declDeg, lon: term.subLon } };
      }

      // --- FLIGHT MODE (state.origin && state.dest) ---
      const frac = Number.isFinite(st.progress) ? Math.max(0, Math.min(1, st.progress)) : 0;
      const rawRoute = sampleArc(st.origin, st.dest, 64, 0);
      const vb = computeViewBox(rawRoute, st.includeMakkah !== false, !!st.worldMode, aspect);
      svg.setAttribute('viewBox', `${vb.vx.toFixed(1)} ${vb.vy.toFixed(1)} ${vb.vw.toFixed(1)} ${vb.vh.toFixed(1)}`);
      svg.setAttribute('aria-label', 'Offline Flight Route, Qibla, and Day/Night World Map');
      const u = vb.vw / Math.max(280, cw || 360);

      // 1. Dual-Zone Solar Terminator
      const term = buildTerminatorPaths(timeUtc, vb.lonMin, vb.lonMax, vb.lonMid);
      pNight0.setAttribute('d', term.night0);
      pNight18.setAttribute('d', term.night18);
      pHorizon.setAttribute('d', term.horizon0);

      // 2. Elapsed & Remaining Flight Arcs (monotonically split by fraction f)
      const fullPts = sampleArc(st.origin, st.dest, 64, vb.lonMid);
      const curRaw = slerp(st.origin, st.dest, frac);
      const elPts = [], remPts = [];
      for (const p of fullPts) { if (p.f < frac) elPts.push(p); else if (p.f > frac) remPts.push(p); }
      const curPt = { lat: curRaw.lat, lon: wrapNear(curRaw.lon, elPts.length ? elPts[elPts.length - 1].lon : fullPts[0].lon) };
      elPts.push(curPt); remPts.unshift(curPt);

      const elD = frac > 0.002 ? ptsToPathD(elPts, 0) : '';
      const remD = frac < 0.998 ? ptsToPathD(remPts, 0) : '';
      pElGlow.setAttribute('d', elD); pEl.setAttribute('d', elD); pRem.setAttribute('d', remD);

      // 3. Great-Circle Qibla Geodesic (aircraft -> Ka'bah)
      const qPts = angularDistDeg(curPt, MAKKAH) > 0.15 ? sampleArc(curPt, MAKKAH, 48, curPt.lon) : [];
      const qTiled = buildQiblaTiledPaths(qPts, vb);
      pQGlow.setAttribute('d', qTiled.d); pQ.setAttribute('d', qTiled.d);

      // 4. Screen-space Aircraft Rotation (exact Plate Carree tangent)
      const tA = slerp(st.origin, st.dest, Math.max(0, frac - 0.003));
      const tB = slerp(st.origin, st.dest, Math.min(1, frac + 0.003));
      const dx = wrapNear(tB.lon, tA.lon) - tA.lon, dy = -(tB.lat - tA.lat);
      const iconRot = Math.atan2(dx, -dy) * DEG;

      // 5a. Qibla Midpoint Chevron(s) & Ka'bah Pin
      for (const sh of qTiled.shifts) appendQiblaChevron(gDyn, qPts, sh, u);
      let placedKaaba = false;
      if (qPts.length) {
        const endLon = qPts[qPts.length - 1].lon;
        for (const sh of qTiled.shifts) {
          const kl = endLon + sh;
          if (kl >= vb.lonMin - 12 && kl <= vb.lonMax + 12) { appendKaabaPin(gDyn, kl, MAKKAH.lat, u); placedKaaba = true; }
        }
      }
      if (!placedKaaba) appendKaabaPin(gDyn, wrapNear(MAKKAH.lon, vb.lonMid), MAKKAH.lat, u);

      // 5b. Origin & Destination IATA Badges
      const oPt = fullPts[0], dPt = fullPts[fullPts.length - 1];
      const endpoints = [
        [oPt, st.origin.iata || st.origin.code || '', (fullPts[1] || curPt).lat > oPt.lat ? 16 : -11],
        [dPt, st.dest.iata || st.dest.code || '', (fullPts[fullPts.length - 2] || curPt).lat > dPt.lat ? 16 : -11]
      ];
      for (const [pt, code, dyLbl] of endpoints) {
        const g = el('g', { transform: `translate(${projX(pt.lon).toFixed(2)} ${projY(pt.lat).toFixed(2)}) scale(${u.toFixed(3)})` });
        g.appendChild(el('circle', { r: 3.6, fill: 'var(--theme-bg)', stroke: 'var(--mq-map-route)', 'stroke-width': 2 }));
        if (code) {
          const t = el('text', { class: 'mq-fmap-lbl', x: 0, y: dyLbl, 'text-anchor': 'middle', 'font-size': 11, style: 'font-size:11px' });
          t.textContent = String(code);
          g.appendChild(t);
        }
        gDyn.appendChild(g);
      }

      // Optional Miqat crossing diamond marker
      if (isPt(st.miqat)) {
        const mG = el('g', { transform: `translate(${projX(wrapNear(st.miqat.lon, vb.lonMid)).toFixed(2)} ${projY(st.miqat.lat).toFixed(2)}) scale(${u.toFixed(3)})` });
        mG.appendChild(el('polygon', { points: '0,-5.5 5.5,0 0,5.5 -5.5,0', fill: 'var(--mq-map-qibla)', stroke: 'var(--theme-bg)', 'stroke-width': 1.4 }));
        if (st.miqat.name) {
          const mt = el('text', { class: 'mq-fmap-lbl', x: 0, y: -10, 'text-anchor': 'middle', 'font-size': 11, style: 'font-size:11px' });
          mt.textContent = String(st.miqat.name);
          mG.appendChild(mt);
        }
        gDyn.appendChild(mG);
      }

      // 5c. Clickable Keyboard-Accessible Prayer-Crossing Pins (F, D, A, M, I) with Anti-Collision Stems
      const placed = [], prayers = Array.isArray(st.prayers) ? st.prayers : [];
      for (let i = 0; i < prayers.length; i++) {
        const pr = prayers[i];
        const pLat = pr && Number.isFinite(pr.lat) ? pr.lat : (pr && pr.pos && pr.pos.lat);
        const pLonRaw = pr && Number.isFinite(pr.lon) ? pr.lon : (pr && pr.pos && pr.pos.lon);
        if (!Number.isFinite(pLat) || !Number.isFinite(pLonRaw)) continue;

        const code = resolvePrayerCode(pr);
        const id = String(pr.id != null ? pr.id : (pr.key || `${code}_${i}`));
        prayerMap.set(id, pr);

        let refLon = vb.lonMid, tdx = dx, tdy = dy;
        if (Number.isFinite(pr.frac)) {
          const pf = Math.max(0, Math.min(1, pr.frac));
          for (const fp of fullPts) { if (fp.f >= pf) { refLon = fp.lon; break; } }
          const pA = slerp(st.origin, st.dest, Math.max(0, pf - 0.004));
          const pB = slerp(st.origin, st.dest, Math.min(1, pf + 0.004));
          tdx = wrapNear(pB.lon, pA.lon) - pA.lon;
          tdy = -(pB.lat - pA.lat);
        }
        const px = projX(wrapNear(pLonRaw, refLon)), py = projY(pLat);

        let ox = 0, oy = 0, closeCount = 0;
        for (const q of placed) if (Math.hypot((q.x - px) / u, (q.y - py) / u) < 18) closeCount++;
        if (closeCount > 0) {
          const sign = (closeCount % 2 === 1) ? 1 : -1;
          const dist = 13 + (Math.ceil(closeCount / 2) - 1) * 11;
          const nLen = Math.hypot(tdx, tdy) || 1;
          ox = (-tdy / nLen) * dist * sign;
          oy = (tdx / nLen) * dist * sign;
        }
        placed.push({ x: px + ox * u, y: py + oy * u });

        const isSel = st.selectedPrayerId != null && String(st.selectedPrayerId) === id;
        const pinColor = `var(--mq-p-${code})`;
        const g = el('g', {
          class: isSel ? 'mq-fmap-pin is-active' : 'mq-fmap-pin',
          role: 'button', tabindex: '0', 'data-prayer-id': id, 'data-prayer-code': code,
          'aria-label': `${pr.name || code}${pr.timeStr ? ' ' + pr.timeStr : ''}`,
          transform: `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${u.toFixed(3)})`
        });
        if (ox || oy) {
          g.appendChild(el('line', { x1: 0, y1: 0, x2: ox.toFixed(1), y2: oy.toFixed(1), stroke: pinColor, 'stroke-width': 1.2 }));
          g.appendChild(el('circle', { r: 2.2, fill: pinColor }));
        }
        g.appendChild(el('circle', { cx: ox.toFixed(1), cy: oy.toFixed(1), r: 22, fill: 'transparent' }));
        g.appendChild(el('circle', {
          class: 'mq-fmap-pin-bg', cx: ox.toFixed(1), cy: oy.toFixed(1),
          r: isSel ? 8.5 : 7.5, fill: pinColor,
          stroke: isSel ? 'var(--mq-map-route)' : 'var(--theme-bg)', 'stroke-width': isSel ? 2 : 1.5
        }));
        const lt = el('text', {
          x: ox.toFixed(1), y: (oy + 3.2).toFixed(1), 'text-anchor': 'middle',
          'font-size': 9.2, 'font-weight': 800, fill: '#ffffff', 'font-family': 'system-ui, -apple-system, sans-serif'
        });
        lt.textContent = code;
        g.appendChild(lt);
        gDyn.appendChild(g);
      }

      // 5d. Aircraft Icon Rotated to Exact Screen Tangent (Nose pointing -Y)
      const acG = el('g', { transform: `translate(${projX(curPt.lon).toFixed(2)} ${projY(curPt.lat).toFixed(2)}) scale(${u.toFixed(3)}) rotate(${iconRot.toFixed(1)})` });
      acG.appendChild(el('path', {
        d: 'M0 -9.5 L1.8 -3 L9.5 1.5 L9.5 3.6 L1.8 1.5 L1.4 6.5 L4.2 8.4 L4.2 9.8 L0 8.6 L-4.2 9.8 L-4.2 8.4 L-1.4 6.5 L-1.8 1.5 L-9.5 3.6 L-9.5 1.5 L-1.8 -3 Z',
        fill: 'var(--mq-map-route)', stroke: 'var(--theme-bg)', 'stroke-width': 1.2, 'stroke-linejoin': 'round'
      }));
      gDyn.appendChild(acG);

      // Return live spherical telemetry for HUD / Cabin Qibla Compass Pill
      const trueTrk = frac >= 0.997
        ? trueBearing(slerp(st.origin, st.dest, Math.max(0, frac - 0.003)), curRaw)
        : trueBearing(curRaw, slerp(st.origin, st.dest, Math.min(1, frac + 0.003)));
      const qiblaDeg = trueBearing(curRaw, MAKKAH);
      const cabinRelDeg = ((qiblaDeg - trueTrk + 540) % 360) - 180;
      return { mode: 'flight', curPt, trueTrk, qiblaDeg, cabinRelDeg, subsolar: { lat: term.declDeg, lon: term.subLon } };
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (ro) { try { ro.disconnect(); } catch (_) {} ro = null; }
      svg.removeEventListener('click', onClick);
      svg.removeEventListener('keydown', onKeyDown);
      prayerMap.clear();
      lastState = null;
      if (svg.parentNode) svg.parentNode.removeChild(svg);
    }

    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => {
        if (destroyed || !lastState) return;
        const w = svg.clientWidth || 0, h = svg.clientHeight || 0;
        if (w > 0 && (Math.abs(w - lastW) >= 2 || Math.abs(h - lastH) >= 2)) render(lastState);
      });
      ro.observe(svg);
    }

    return { render, destroy, svg, slerp, trueBearing, getSubsolar, buildTerminatorPaths, getCoastD };
  }

  root.MyQuranFlightMap = {
    createFlightMap, getCoastD, buildTerminatorPaths, computeViewBox,
    sampleArc, slerp, trueBearing, getSubsolar, COAST_VLQ, MAKKAH
  };
})(typeof window !== 'undefined' ? window : globalThis);
