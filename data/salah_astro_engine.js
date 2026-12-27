/*!
 * MyQuran Astronomical Salah, Qibla, WMM-2025 & In-Flight Prayer Engine
 * Zero-dependency, 100% offline, classic IIFE exposing window.MQSalahAstro
 *
 * Engine 1: Jean Meeus Ch. 7, 12, 15, 22, 25 Astronomical Prayer Times (14 Global Authorities)
 * Engine 2: WGS84 Inverse Vincenty Qibla + Official Degree-12 NOAA WMM-2025 + Sun/Moon + Shadow Time
 * Engine 3: Moving-Trajectory 3D ECEF SLERP In-Flight Prayer Crossing Solver + Horizon Dip + 5-Miqat Detector
 */
(function (global) {
    'use strict';

    // =========================================================================
    // SHARED CONSTANTS & MATH UTILITIES
    // =========================================================================

    var PI = Math.PI;
    var TWO_PI = 2 * PI;
    var DEG2RAD = PI / 180;
    var RAD2DEG = 180 / PI;
    var MS_PER_MIN = 60000;
    var MS_PER_HOUR = 3600000;
    var MS_PER_DAY = 86400000;
    var JD_UNIX_EPOCH = 2440587.5;
    var AU_KM = 149597870.7;
    var EARTH_MEAN_RADIUS_M = 6371008.8;
    var EARTH_MEAN_RADIUS_KM = 6371.0088;

    // WGS84 Ellipsoid
    var WGS84_A = 6378137.0;
    var WGS84_F = 1 / 298.257223563;
    var WGS84_B = WGS84_A * (1 - WGS84_F);
    var WGS84_E2 = WGS84_F * (2 - WGS84_F);

    // Kaaba exact WGS84 coordinates (Masjid al-Haram, Makkah)
    var KAABA_LAT = 21.422487;
    var KAABA_LON = 39.826206;

    var CARDINAL_16 = [
        'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
        'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
    ];

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function normalizeDeg(deg) {
        var r = deg % 360;
        if (r < 0) r += 360;
        return r >= 360 ? 0 : (r === 0 ? 0 : r);
    }

    function normalizeSigned180(deg) {
        var r = normalizeDeg(deg);
        return r >= 180 ? r - 360 : r;
    }

    function angleDiffDeg(a, b) {
        return normalizeSigned180(b - a);
    }

    function sinD(d) { return Math.sin(d * DEG2RAD); }
    function cosD(d) { return Math.cos(d * DEG2RAD); }
    function tanD(d) { return Math.tan(d * DEG2RAD); }
    function asinD(x) { return Math.asin(clamp(x, -1, 1)) * RAD2DEG; }
    function acosD(x) { return Math.acos(clamp(x, -1, 1)) * RAD2DEG; }
    function atan2D(y, x) { return Math.atan2(y, x) * RAD2DEG; }

    function msToJd(ms) {
        return ms / MS_PER_DAY + JD_UNIX_EPOCH;
    }

    function jdToMs(jd) {
        return Math.round((jd - JD_UNIX_EPOCH) * MS_PER_DAY);
    }

    function isLeapYear(y) {
        return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
    }

    function dayOfYear(y, m, d) {
        var daysBeforeMonth = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
        var doy = daysBeforeMonth[m - 1] + d;
        if (m > 2 && isLeapYear(y)) doy += 1;
        return doy;
    }

    function stepCivilDate(y, m, d, deltaDays) {
        var dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
        return {
            year: dt.getUTCFullYear(),
            month: dt.getUTCMonth() + 1,
            day: dt.getUTCDate()
        };
    }

    // Approximate Delta-T (TT - UT) in seconds for modern era (2005-2050)
    function approxDeltaT(year) {
        var t = year - 2000;
        if (year >= 2005 && year <= 2050) {
            return 62.92 + 0.32217 * t + 0.005589 * t * t;
        }
        return 69.2;
    }

    // Extract timezone offset in hours at a specific UTC instant for an IANA timeZone
    function getIanaOffsetHoursAtMs(ms, timeZone) {
        try {
            var dtf = new Intl.DateTimeFormat('en-US', {
                timeZone: timeZone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hourCycle: 'h23'
            });
            var parts = dtf.formatToParts(new Date(ms));
            var map = {};
            for (var i = 0; i < parts.length; i++) {
                map[parts[i].type] = parts[i].value;
            }
            var hr = parseInt(map.hour, 10);
            if (hr === 24) hr = 0;
            var asUtc = Date.UTC(
                parseInt(map.year, 10),
                parseInt(map.month, 10) - 1,
                parseInt(map.day, 10),
                hr,
                parseInt(map.minute, 10),
                parseInt(map.second, 10)
            );
            return (asUtc - ms) / MS_PER_HOUR;
        } catch (e) {
            return null;
        }
    }

    // Determine exact UTC offset (hours) at local noon of (Y, M, D) in an IANA timeZone
    function getIanaNoonOffsetHours(year, month, day, timeZone, lonHint) {
        var guessTz = typeof lonHint === 'number' && isFinite(lonHint) ? Math.round(lonHint / 15) : 0;
        var utcGuess = Date.UTC(year, month - 1, day, 12, 0, 0) - guessTz * MS_PER_HOUR;
        var off1 = getIanaOffsetHoursAtMs(utcGuess, timeZone);
        if (off1 === null) return null;
        var utcRefined = Date.UTC(year, month - 1, day, 12, 0, 0) - off1 * MS_PER_HOUR;
        var off2 = getIanaOffsetHoursAtMs(utcRefined, timeZone);
        return off2 !== null ? off2 : off1;
    }

    // Extract civil Y/M/D for a Date instant in an IANA timeZone
    function getIanaCivilDate(dateObj, timeZone) {
        try {
            var dtf = new Intl.DateTimeFormat('en-US', {
                timeZone: timeZone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
            var parts = dtf.formatToParts(dateObj);
            var map = {};
            for (var i = 0; i < parts.length; i++) {
                map[parts[i].type] = parts[i].value;
            }
            return {
                year: parseInt(map.year, 10),
                month: parseInt(map.month, 10),
                day: parseInt(map.day, 10)
            };
        } catch (e) {
            return null;
        }
    }

    function pad2(n) {
        return n < 10 ? '0' + n : '' + n;
    }

    function formatTimeMs(ms, tzHours, timeZone, use12h) {
        if (typeof ms !== 'number' || !isFinite(ms)) return '--:--';
        var h, m;
        if (timeZone) {
            try {
                var dtf = new Intl.DateTimeFormat('en-US', {
                    timeZone: timeZone,
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23'
                });
                var parts = dtf.formatToParts(new Date(ms));
                var map = {};
                for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
                h = parseInt(map.hour, 10) % 24;
                m = parseInt(map.minute, 10);
            } catch (e) {
                timeZone = null;
            }
        }
        if (!timeZone) {
            var shifted = new Date(ms + (tzHours || 0) * MS_PER_HOUR);
            h = shifted.getUTCHours();
            m = shifted.getUTCMinutes();
        }
        if (!use12h) return pad2(h) + ':' + pad2(m);
        var suffix = h >= 12 ? 'PM' : 'AM';
        var h12 = h % 12;
        if (h12 === 0) h12 = 12;
        return h12 + ':' + pad2(m) + ' ' + suffix;
    }

    function formatHoursHHMM(hours) {
        var totalMin = Math.round((((hours % 24) + 24) % 24) * 60) % 1440;
        var hh = Math.floor(totalMin / 60);
        var mm = totalMin % 60;
        return pad2(hh) + ':' + pad2(mm);
    }

    // =========================================================================
    // ENGINE 1: JEAN MEEUS ASTRONOMICAL PRAYER TIMES (14 GLOBAL AUTHORITIES)
    // =========================================================================

    // Meeus Chapter 7: Julian Date
    function julianDate(year, month, day, hours) {
        var Y = year;
        var M = month;
        if (M <= 2) {
            Y -= 1;
            M += 12;
        }
        var A = Math.floor(Y / 100);
        var B = 2 - A + Math.floor(A / 4);
        var d = day + (hours || 0) / 24;
        return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5;
    }

    // Meeus Chapters 12, 22, 25: Solar Ephemeris & Apparent Sidereal Time
    // jdUT is Julian Date in UT; ephemeris quantities evaluated at TT = UT + DeltaT
    function solarCoords(jdUT) {
        var approxYear = 2000 + (jdUT - 2451545.0) / 365.25;
        var dtDays = approxDeltaT(approxYear) / 86400;
        var jdTT = jdUT + dtDays;

        var T = (jdTT - 2451545.0) / 36525.0;
        var T2 = T * T;
        var T3 = T2 * T;

        // Mean longitude & mean anomaly (Meeus Eq. 25.2, 25.3)
        var L0 = normalizeDeg(280.46646 + 36000.76983 * T + 0.0003032 * T2);
        var M = normalizeDeg(357.52911 + 35999.05029 * T - 0.0001537 * T2);

        // Equation of center (Meeus p. 164)
        var C = (1.914602 - 0.004817 * T - 0.000014 * T2) * sinD(M)
            + (0.019993 - 0.000101 * T) * sinD(2 * M)
            + 0.000289 * sinD(3 * M);

        var sunTrueLon = L0 + C;
        var omega = 125.04 - 1934.136 * T;

        // Apparent longitude (aberration + nutation, Meeus p. 164)
        var lambda = sunTrueLon - 0.00569 - 0.00478 * sinD(omega);

        // Nutation in longitude & obliquity (Meeus Ch. 22)
        var Lmoon = 218.3165 + 481267.8813 * T;
        var dPsi = (-17.20 * sinD(omega) - 1.32 * sinD(2 * L0) - 0.23 * sinD(2 * Lmoon) + 0.21 * sinD(2 * omega)) / 3600;
        var dEps = (9.20 * cosD(omega) + 0.57 * cosD(2 * L0) + 0.10 * cosD(2 * Lmoon) - 0.09 * cosD(2 * omega)) / 3600;

        // Mean & apparent obliquity (Meeus Eq. 22.2 & 25.8)
        var eps0 = 23 + (26 + (21.448 - T * (46.8150 + T * (0.00059 - T * 0.001813))) / 60) / 60;
        var eps = eps0 + dEps;
        var epsSun = eps0 + 0.00256 * cosD(omega);

        // Right Ascension & Declination (Meeus Eq. 25.6, 25.7)
        var ra = normalizeDeg(atan2D(cosD(epsSun) * sinD(lambda), cosD(lambda)));
        var dec = asinD(sinD(epsSun) * sinD(lambda));

        // Greenwich Apparent Sidereal Time at jdUT (Meeus Ch. 12 Eq. 12.4)
        var Tu = (jdUT - 2451545.0) / 36525.0;
        var gmst = normalizeDeg(
            280.46061837
            + 360.98564736629 * (jdUT - 2451545.0)
            + 0.000387933 * Tu * Tu
            - (Tu * Tu * Tu) / 38710000
        );
        var gst = normalizeDeg(gmst + dPsi * cosD(eps));

        // Equation of Time in minutes (Meeus Eq. 28.1)
        var eotMin = 4 * normalizeSigned180(L0 - 0.0057183 - ra + dPsi * cosD(eps));

        // Earth-Sun distance in AU
        var ecc = 0.016708634 - 0.000042037 * T - 0.0000001267 * T2;
        var nu = M + C;
        var distAu = (1.000001018 * (1 - ecc * ecc)) / (1 + ecc * cosD(nu));

        return {
            jd: jdUT,
            ra: ra,
            dec: dec,
            gst: gst,
            eps: eps,
            lambda: lambda,
            eotMin: eotMin,
            distAu: distAu
        };
    }

    // 3-point Bessel / quadratic interpolation (Meeus Ch. 3 Eq. 3.3)
    function interpolate3(y1, y2, y3, n) {
        var a = y2 - y1;
        var b = y3 - y2;
        var c = b - a;
        return y2 + (n / 2) * (a + b + n * c);
    }

    function interpolateAngle3(a1, a2, a3, n) {
        var d1 = angleDiffDeg(a1, a2);
        var d2 = angleDiffDeg(a2, a3);
        var c = d2 - d1;
        return normalizeDeg(a2 + (n / 2) * (d1 + d2 + n * c));
    }

    // Tabular Kuwaiti Hijri conversion (offline fallback for Ramadan detection)
    function gregorianToTabularHijri(year, month, day) {
        var a = Math.floor((14 - month) / 12);
        var y = year + 4800 - a;
        var m = month + 12 * a - 3;
        var jdn = day + Math.floor((153 * m + 2) / 5) + 365 * y
            + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
        var l = jdn - 1948440 + 10632;
        var n = Math.floor((l - 1) / 10631);
        l = l - 10631 * n + 354;
        var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719)
            + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
        l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50)
            - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
        var hMonth = Math.floor((24 * l) / 709);
        var hDay = l - Math.floor((709 * hMonth) / 24);
        var hYear = 30 * n + j - 30;
        return { year: hYear, month: hMonth, day: hDay };
    }

    // Ramadan detector: Umm al-Qura ICU -> DeenPlus (offset 0) -> Kuwaiti tabular fallback
    function isRamadanDate(year, month, day) {
        try {
            var dtf = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
                month: 'numeric',
                timeZone: 'UTC'
            });
            var resolved = dtf.resolvedOptions();
            if (resolved && resolved.calendar && resolved.calendar.indexOf('islamic') !== -1) {
                var dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
                var parts = dtf.formatToParts(dt);
                for (var i = 0; i < parts.length; i++) {
                    if (parts[i].type === 'month') {
                        return parseInt(parts[i].value, 10) === 9;
                    }
                }
            }
        } catch (e) {
            // Fall through to DeenPlus / tabular Hijri
        }
        try {
            if (global && global.DeenPlus && typeof global.DeenPlus.gregorianToHijri === 'function') {
                var h = global.DeenPlus.gregorianToHijri(year, month, day, 0);
                if (h && typeof h.month === 'number') {
                    return h.month === 9;
                }
            }
        } catch (e2) {
            // Fall through to tabular Hijri
        }
        return gregorianToTabularHijri(year, month, day).month === 9;
    }

    // All 14 Official Global Calculation Authorities
    var METHODS = {
        Karachi: {
            id: 'Karachi',
            name: 'University of Islamic Sciences, Karachi',
            shortName: 'Karachi',
            region: 'Pakistan, India, Bangladesh, South Asia',
            fajrAngle: 18,
            ishaAngle: 18,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'hanafi',
            rounding: 'nearest',
            adj: { dhuhr: 1 }
        },
        MWL: {
            id: 'MWL',
            name: 'Muslim World League',
            shortName: 'MWL',
            region: 'Europe, Far East, Global Standard',
            fajrAngle: 18,
            ishaAngle: 17,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: { dhuhr: 1 }
        },
        ISNA: {
            id: 'ISNA',
            name: 'Islamic Society of North America',
            shortName: 'ISNA',
            region: 'United States, Canada',
            fajrAngle: 15,
            ishaAngle: 15,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: { dhuhr: 1 }
        },
        UmmAlQura: {
            id: 'UmmAlQura',
            name: 'Umm al-Qura University, Makkah',
            shortName: 'Umm al-Qura',
            region: 'Saudi Arabia, Arabian Peninsula',
            fajrAngle: 18.5,
            ishaAngle: null,
            ishaInterval: 90,
            ramadanIshaInterval: 120,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: {}
        },
        Egyptian: {
            id: 'Egyptian',
            name: 'Egyptian General Authority of Survey',
            shortName: 'Egyptian',
            region: 'Egypt, Africa, Syria, Lebanon',
            fajrAngle: 19.5,
            ishaAngle: 17.5,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: { dhuhr: 1 }
        },
        Dubai: {
            id: 'Dubai',
            name: 'Dubai (IACAD)',
            shortName: 'Dubai',
            region: 'United Arab Emirates',
            fajrAngle: 18.2,
            ishaAngle: 18.2,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 }
        },
        Qatar: {
            id: 'Qatar',
            name: 'Qatar',
            shortName: 'Qatar',
            region: 'Qatar',
            fajrAngle: 18,
            ishaAngle: null,
            ishaInterval: 90,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: {}
        },
        Kuwait: {
            id: 'Kuwait',
            name: 'Kuwait',
            shortName: 'Kuwait',
            region: 'Kuwait',
            fajrAngle: 18,
            ishaAngle: 17.5,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: {}
        },
        Singapore: {
            id: 'Singapore',
            name: 'Majlis Ugama Islam Singapura (MUIS)',
            shortName: 'Singapore (MUIS)',
            region: 'Singapore',
            fajrAngle: 20,
            ishaAngle: 18,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'up',
            adj: { dhuhr: 1 }
        },
        Malaysia: {
            id: 'Malaysia',
            name: 'JAKIM Malaysia (Post-Nov-2019)',
            shortName: 'Malaysia (JAKIM)',
            region: 'Malaysia, Brunei',
            fajrAngle: 18,
            ishaAngle: 18,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'up',
            adj: { fajr: 2, sunrise: -1, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 }
        },
        Indonesia: {
            id: 'Indonesia',
            name: 'Kemenag Indonesia',
            shortName: 'Indonesia (Kemenag)',
            region: 'Indonesia',
            fajrAngle: 20,
            ishaAngle: 18,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: { fajr: 2, sunrise: -2, dhuhr: 3, asr: 2, maghrib: 2, isha: 2 }
        },
        Turkey: {
            id: 'Turkey',
            name: 'Diyanet Isleri Baskanligi (Turkey)',
            shortName: 'Turkey (Diyanet)',
            region: 'Turkey',
            fajrAngle: 18,
            ishaAngle: 17,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'hanafi',
            rounding: 'nearest',
            adj: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 }
        },
        Tehran: {
            id: 'Tehran',
            name: 'Institute of Geophysics, University of Tehran (IGUT)',
            shortName: 'Tehran (IGUT)',
            region: 'Iran',
            fajrAngle: 17.7,
            ishaAngle: 14,
            ishaInterval: null,
            maghribAngle: 4.5,
            midnightMode: 'jafari',
            defaultMadhab: 'shafi',
            rounding: 'nearest',
            adj: {}
        },
        MoonsightingCommittee: {
            id: 'MoonsightingCommittee',
            name: 'Moonsighting Committee Worldwide',
            shortName: 'Moonsighting',
            region: 'UK, North America, High Latitudes',
            fajrAngle: 18,
            ishaAngle: 18,
            ishaInterval: null,
            maghribAngle: null,
            midnightMode: 'standard',
            defaultMadhab: 'hanafi',
            rounding: 'nearest',
            adj: { dhuhr: 5, maghrib: 3 },
            seasonal: true
        }
    };

    var METHOD_ALIASES = {
        karachi: 'Karachi',
        mwl: 'MWL',
        muslimworldleague: 'MWL',
        isna: 'ISNA',
        northamerica: 'ISNA',
        ummalqura: 'UmmAlQura',
        umm_al_qura: 'UmmAlQura',
        makkah: 'UmmAlQura',
        mecca: 'UmmAlQura',
        egyptian: 'Egyptian',
        egypt: 'Egyptian',
        dubai: 'Dubai',
        uae: 'Dubai',
        qatar: 'Qatar',
        kuwait: 'Kuwait',
        singapore: 'Singapore',
        muis: 'Singapore',
        malaysia: 'Malaysia',
        jakim: 'Malaysia',
        indonesia: 'Indonesia',
        kemenag: 'Indonesia',
        turkey: 'Turkey',
        diyanet: 'Turkey',
        tehran: 'Tehran',
        igut: 'Tehran',
        moonsightingcommittee: 'MoonsightingCommittee',
        moonsighting: 'MoonsightingCommittee',
        mcw: 'MoonsightingCommittee'
    };

    function resolveMethod(methodOrId) {
        if (!methodOrId) return METHODS.Karachi;
        if (typeof methodOrId === 'object' && methodOrId.fajrAngle != null) {
            return methodOrId;
        }
        var key = String(methodOrId).trim();
        if (METHODS[key]) return METHODS[key];
        var norm = key.toLowerCase().replace(/[\s\-_]+/g, '');
        if (METHOD_ALIASES[norm]) return METHODS[METHOD_ALIASES[norm]];
        return METHODS.MWL;
    }

    function normalizeHighLatRule(rule, absLat) {
        if (!rule) {
            return absLat > 48 ? 'SeventhOfTheNight' : 'None';
        }
        var k = String(rule).toLowerCase().replace(/[\s\-_]+/g, '');
        if (k === 'seventhofthenight' || k === 'oneseventh' || k === 'seventh' || k === '1/7') return 'SeventhOfTheNight';
        if (k === 'twilightangle' || k === 'anglebased' || k === 'angle') return 'TwilightAngle';
        if (k === 'middleofthenight' || k === 'nightmiddle' || k === 'middle') return 'MiddleOfTheNight';
        if (k === 'aqrabbalad' || k === 'aqrabalbilad' || k === 'nearestlatitude') return 'AqrabBalad';
        if (k === 'none') return 'None';
        return absLat > 48 ? 'SeventhOfTheNight' : 'None';
    }

    function recommendMethod(lat, lon) {
        // Specific Gulf / Middle East authorities (non-overlapping order)
        // Kuwait (excludes Basra north of 30.2N)
        if (lat >= 28.5 && lat <= 30.2 && lon >= 46.5 && lon <= 48.6) return 'Kuwait';
        // Qatar (excludes Bahrain west of 50.7E)
        if (lat >= 24.4 && lat <= 26.2 && lon >= 50.7 && lon <= 51.7) return 'Qatar';
        // UAE (excludes southern Iran north of 26.1N)
        if (lat >= 22.5 && lat <= 26.1 && lon >= 51.6 && lon <= 56.4) return 'Dubai';

        // Turkey (Diyanet): excludes northern Syria & Iraq below 36.8N east of 36E
        if (lat >= 35.8 && lat <= 42.3 && lon >= 25.8 && lon <= 44.8 && !(lat < 36.8 && lon > 36.0)) {
            return 'Turkey';
        }

        // Iran (Tehran IGUT): lat 25..40, lon 44..63.3 excluding Iraq (west of Zagros diagonal),
        // Gulf Arab coast (south of 26.5N / west of 50.6E), Turkmenistan (NE > 37.6N, > 56.5E),
        // and western Pakistan/Afghanistan (east of 61.5E south of 26.2N or east of 61.2E north of 29.5N)
        if (lat >= 25.0 && lat <= 40.0 && lon >= 44.0 && lon <= 63.3) {
            var iraqIranBorderLon = 44.8 + Math.max(0, 37.0 - lat) * 0.46;
            var inIraq = lon < iraqIranBorderLon;
            var inArabGulfCoast = (lat < 29.0 && lon < 50.6) || (lat < 26.5 && lon < 56.6);
            var inPakAfg = (lat < 26.2 && lon > 61.5) || (lat > 29.5 && lon > 61.2);
            var inTurkmen = (lat > 37.6 && lon > 56.5);
            if (!inIraq && !inArabGulfCoast && !inPakAfg && !inTurkmen) {
                return 'Tehran';
            }
        }

        // Umm al-Qura (Saudi Arabia, Bahrain, Oman, Yemen):
        // lat 16..32.2, lon 34.8..55.7 excluding Iran (handled above), Iraq, Jordan/Levant, and Sinai;
        // plus southern Arabian Peninsula (Yemen & Oman)
        if (
            (lat >= 16.0 && lat <= 32.2 && lon >= 34.8 && lon <= 55.7 &&
                !(lat >= 29.5 && lon < 37.5) && !(lat >= 30.0 && lon >= 39.5)) ||
            (lat >= 12.5 && lat <= 26.5 && lon >= 43.0 && lon <= 59.9 && !(lat > 25.6 && lon > 56.4))
        ) {
            return 'UmmAlQura';
        }

        // South Asia (Pakistan, India, Bangladesh, Sri Lanka, Nepal, Afghanistan, Maldives)
        if (lat >= 3.5 && lat <= 37.5 && lon >= 60.5 && lon <= 97.5) return 'Karachi';

        // Southeast Asia
        if (lat >= 1.20 && lat <= 1.47 && lon >= 103.60 && lon <= 104.08) return 'Singapore';
        if (lat >= 0.8 && lat <= 7.5 && lon >= 99.5 && lon <= 119.5) return 'Malaysia';
        if (lat >= -11.2 && lat <= 6.2 && lon >= 94.8 && lon <= 141.5) return 'Indonesia';

        // Egypt & Sinai (lat 22..32, lon 24.7..34.8), Levant & Iraq, and Africa
        if (lat >= 22.0 && lat <= 32.0 && lon >= 24.7 && lon <= 34.8) return 'Egyptian';
        if (lat >= 29.5 && lat <= 36.8 && lon >= 34.2 && lon <= 48.0) return 'Egyptian';
        if (lat >= -35.0 && lat < 35.5 && lon >= -18.0 && lon <= 51.5) return 'Egyptian';
        if (lat >= 35.0 && lat <= 37.3 && lon >= -6.5 && lon <= 11.5 && !(lat > 36.0 && lon < -1.0)) return 'Egyptian';

        // North America
        if (lat >= 24.0 && lat <= 72.0 && lon >= -170.0 && lon <= -52.0) return 'ISNA';

        // Default global standard (Europe, UK, Australia, New Zealand, South America, East Asia)
        return 'MWL';
    }

    function recommendConfig(lat, lon) {
        var methodId = recommendMethod(lat, lon);
        var m = METHODS[methodId] || METHODS.MWL;
        return {
            methodId: methodId,
            madhab: m.defaultMadhab || 'hanafi',
            highLatRule: Math.abs(lat) > 48 ? 'SeventhOfTheNight' : 'None'
        };
    }

    // Moonsighting Committee Worldwide 6-segment piecewise seasonal twilight curves
    function mcwDaysSinceSolstice(doy, year, lat) {
        var daysInYear = isLeapYear(year) ? 366 : 365;
        var dyy;
        if (lat >= 0) {
            dyy = doy + 10;
            if (dyy >= daysInYear) dyy -= daysInYear;
        } else {
            var southernOffset = isLeapYear(year) ? 173 : 172;
            dyy = doy - southernOffset;
            if (dyy < 0) dyy += daysInYear;
        }
        return dyy;
    }

    function mcwPiecewiseMinutes(dyy, a, b, c, d) {
        if (dyy < 91) return a + ((b - a) / 91.0) * dyy;
        if (dyy < 137) return b + ((c - b) / 46.0) * (dyy - 91);
        if (dyy < 183) return c + ((d - c) / 46.0) * (dyy - 137);
        if (dyy < 229) return d + ((c - d) / 46.0) * (dyy - 183);
        if (dyy < 275) return c + ((b - c) / 46.0) * (dyy - 229);
        return b + ((a - b) / 91.0) * (dyy - 275);
    }

    function mcwMorningMinutes(lat, doy, year) {
        var phi = Math.abs(lat);
        var dyy = mcwDaysSinceSolstice(doy, year, lat);
        var a = 75 + (28.65 / 55.0) * phi;
        var b = 75 + (19.44 / 55.0) * phi;
        var c = 75 + (32.74 / 55.0) * phi;
        var d = 75 + (48.10 / 55.0) * phi;
        return mcwPiecewiseMinutes(dyy, a, b, c, d);
    }

    function mcwEveningMinutes(lat, doy, year, shafaq) {
        var phi = Math.abs(lat);
        var dyy = mcwDaysSinceSolstice(doy, year, lat);
        var mode = (shafaq || 'general').toLowerCase();
        var a, b, c, d;
        if (mode === 'ahmer') {
            a = 62 + (17.4 / 55.0) * phi;
            b = 62 - (7.16 / 55.0) * phi;
            c = 62 + (5.12 / 55.0) * phi;
            d = 62 + (19.44 / 55.0) * phi;
        } else if (mode === 'abyad') {
            a = 75 + (25.6 / 55.0) * phi;
            b = 75 + (7.16 / 55.0) * phi;
            c = 75 + (36.84 / 55.0) * phi;
            d = 75 + (81.84 / 55.0) * phi;
        } else {
            a = 75 + (25.60 / 55.0) * phi;
            b = 75 + (2.050 / 55.0) * phi;
            c = 75 - (9.210 / 55.0) * phi;
            d = 75 + (6.140 / 55.0) * phi;
        }
        return mcwPiecewiseMinutes(dyy, a, b, c, d);
    }

    // Core Meeus Ch. 15 Solar Day Solver centered at target local noon (IDL & DST safe!)
    function buildSolarDayContext(year, month, day, lat, lon, tzHours) {
        var jdNoon = julianDate(year, month, day, 12 - tzHours);
        var jd0 = Math.floor(jdNoon + 0.5) - 0.5;
        var mNoon = jdNoon - jd0;

        // 3-point Bessel nodes around jd0
        var cPrev = solarCoords(jd0 - 1);
        var cMid = solarCoords(jd0);
        var cNext = solarCoords(jd0 + 1);

        // Align approximate transit m0 strictly closest to target local noon mNoon
        var m0Raw = normalizeDeg(cMid.ra - lon - cMid.gst) / 360;
        var mTransit = m0Raw + Math.round(mNoon - m0Raw);

        // Refine transit (Meeus Ch. 15, 3 iterations -> < 0.001s)
        for (var it = 0; it < 3; it++) {
            var theta = normalizeDeg(cMid.gst + 360.985647 * mTransit);
            var alpha = interpolateAngle3(cPrev.ra, cMid.ra, cNext.ra, mTransit);
            var H = normalizeSigned180(theta + lon - alpha);
            mTransit -= H / 360;
        }

        var decNoon = interpolate3(cPrev.dec, cMid.dec, cNext.dec, mTransit);
        var eotNoon = interpolate3(cPrev.eotMin, cMid.eotMin, cNext.eotMin, mTransit);

        function solveAltitude(targetAltDeg, isAfternoon, evalLat) {
            var phi = typeof evalLat === 'number' ? evalLat : lat;
            var dec0 = decNoon;
            var denom = cosD(phi) * cosD(dec0);
            if (Math.abs(denom) < 1e-12) return null;
            var cosH0 = (sinD(targetAltDeg) - sinD(phi) * sinD(dec0)) / denom;
            if (cosH0 < -1 || cosH0 > 1 || !isFinite(cosH0)) return null;
            var H0 = acosD(cosH0);
            var m = mTransit + (isAfternoon ? H0 : -H0) / 360;

            for (var k = 0; k < 3; k++) {
                var th = normalizeDeg(cMid.gst + 360.985647 * m);
                var ra = interpolateAngle3(cPrev.ra, cMid.ra, cNext.ra, m);
                var dec = interpolate3(cPrev.dec, cMid.dec, cNext.dec, m);
                var Hloc = normalizeSigned180(th + lon - ra);
                var h = asinD(sinD(phi) * sinD(dec) + cosD(phi) * cosD(dec) * cosD(Hloc));
                var dDen = 360 * cosD(dec) * cosD(phi) * sinD(Hloc);
                if (Math.abs(dDen) < 1e-9) break;
                var dm = (h - targetAltDeg) / dDen;
                m += clamp(dm, -0.08, 0.08);
            }

            // Verify convergence to target altitude
            var thV = normalizeDeg(cMid.gst + 360.985647 * m);
            var raV = interpolateAngle3(cPrev.ra, cMid.ra, cNext.ra, m);
            var decV = interpolate3(cPrev.dec, cMid.dec, cNext.dec, m);
            var HlocV = normalizeSigned180(thV + lon - raV);
            var hV = asinD(sinD(phi) * sinD(decV) + cosD(phi) * cosD(decV) * cosD(HlocV));
            if (Math.abs(hV - targetAltDeg) > 0.25) return null;

            return jdToMs(jd0 + m);
        }

        function solveAsr(shadowFactor, evalLat) {
            var phi = typeof evalLat === 'number' ? evalLat : lat;
            var zNoon = Math.abs(phi - decNoon);
            // Polar winter guard: if |lat - dec| >= 90 deg, Sun never rises above horizon at noon
            if (zNoon >= 89.999) return null;
            var cotAsr = shadowFactor + tanD(zNoon);
            if (!isFinite(cotAsr) || cotAsr <= 0) return null;
            var asrAlt = Math.atan(1 / cotAsr) * RAD2DEG;
            return solveAltitude(asrAlt, true, phi);
        }

        return {
            jdNoon: jdNoon,
            jd0: jd0,
            transitMs: jdToMs(jd0 + mTransit),
            decNoon: decNoon,
            eotNoon: eotNoon,
            solveAltitude: solveAltitude,
            solveAsr: solveAsr
        };
    }

    function applyRounding(ms, mode, isSunrise) {
        if (typeof ms !== 'number' || !isFinite(ms)) return ms;
        if (mode === 'up') {
            return isSunrise ? Math.floor(ms / MS_PER_MIN) * MS_PER_MIN : Math.ceil(ms / MS_PER_MIN) * MS_PER_MIN;
        }
        if (mode === 'nearest') {
            return Math.round(ms / MS_PER_MIN) * MS_PER_MIN;
        }
        return ms;
    }

    function clampUserOffset(val) {
        if (typeof val !== 'number' || !isFinite(val)) return 0;
        return clamp(val, -15, 15);
    }

    // Parse flexible arguments for computePrayerDay
    function parsePrayerDayArgs(arg1, lat, lon, opts) {
        var o;
        if (arg1 && typeof arg1 === 'object' && !(arg1 instanceof Date) && typeof arg1.lat === 'number') {
            o = arg1;
        } else {
            o = Object.assign({}, opts || {});
            o.date = arg1;
            o.lat = lat;
            o.lon = lon;
        }

        var effLat = Number(o.lat);
        var effLon = Number(o.lon);
        var timeZone = o.timeZone || null;
        var Y, M, D, tzHours;

        if (typeof o.year === 'number' && typeof o.month === 'number' && typeof o.day === 'number') {
            Y = o.year; M = o.month; D = o.day;
        } else if (typeof o.date === 'string') {
            var mIso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(o.date.trim());
            if (mIso && o.date.indexOf('T') === -1) {
                Y = parseInt(mIso[1], 10);
                M = parseInt(mIso[2], 10);
                D = parseInt(mIso[3], 10);
            } else {
                var parsed = new Date(o.date);
                if (timeZone) {
                    var c1 = getIanaCivilDate(parsed, timeZone);
                    if (c1) { Y = c1.year; M = c1.month; D = c1.day; }
                }
                if (Y === undefined) {
                    if (typeof o.tzHours === 'number' && isFinite(o.tzHours)) {
                        var sh = new Date(parsed.getTime() + o.tzHours * MS_PER_HOUR);
                        Y = sh.getUTCFullYear(); M = sh.getUTCMonth() + 1; D = sh.getUTCDate();
                    } else {
                        Y = parsed.getUTCFullYear(); M = parsed.getUTCMonth() + 1; D = parsed.getUTCDate();
                    }
                }
            }
        } else if (o.date && typeof o.date === 'object' && !(o.date instanceof Date) && typeof o.date.year === 'number') {
            Y = o.date.year; M = o.date.month; D = o.date.day;
        } else {
            var dt = (o.date instanceof Date) ? o.date : new Date();
            if (timeZone) {
                var c2 = getIanaCivilDate(dt, timeZone);
                if (c2) { Y = c2.year; M = c2.month; D = c2.day; }
            }
            if (Y === undefined) {
                if (typeof o.tzHours === 'number' && isFinite(o.tzHours)) {
                    var isUtcMidnight = dt.getUTCHours() === 0 && dt.getUTCMinutes() === 0 && dt.getUTCSeconds() === 0 && dt.getUTCMilliseconds() === 0;
                    var isLocalMidnight = dt.getHours() === 0 && dt.getMinutes() === 0 && dt.getSeconds() === 0 && dt.getMilliseconds() === 0;
                    if (o.interpretAsInstant === true || (!isUtcMidnight && !isLocalMidnight)) {
                        var shifted = new Date(dt.getTime() + o.tzHours * MS_PER_HOUR);
                        Y = shifted.getUTCFullYear(); M = shifted.getUTCMonth() + 1; D = shifted.getUTCDate();
                    } else if (isUtcMidnight) {
                        Y = dt.getUTCFullYear(); M = dt.getUTCMonth() + 1; D = dt.getUTCDate();
                    } else {
                        Y = dt.getFullYear(); M = dt.getMonth() + 1; D = dt.getDate();
                    }
                } else {
                    Y = dt.getFullYear(); M = dt.getMonth() + 1; D = dt.getDate();
                }
            }
        }

        if (typeof o.tzHours === 'number' && isFinite(o.tzHours)) {
            tzHours = o.tzHours;
        } else if (timeZone) {
            var ianaOff = getIanaNoonOffsetHours(Y, M, D, timeZone, effLon);
            tzHours = ianaOff !== null ? ianaOff : Math.round(effLon / 15);
        } else if (o.date instanceof Date) {
            tzHours = -o.date.getTimezoneOffset() / 60;
        } else {
            tzHours = Math.round(effLon / 15);
        }

        return {
            year: Y,
            month: M,
            day: D,
            lat: effLat,
            lon: effLon,
            tzHours: tzHours,
            timeZone: timeZone,
            opts: o
        };
    }

    // Internal non-recursive single-day core solver
    function computeCorePrayerDay(year, month, day, lat, lon, tzHours, cfg, resolveNeighbors) {
        var method = cfg.method;
        var shadowFactor = cfg.shadowFactor;
        var elev = cfg.elevation;
        var dipDeg = elev > 0 ? 0.0347 * Math.sqrt(elev) : 0;
        var twDip = (typeof cfg.twilightDipFactor === 'number' && isFinite(cfg.twilightDipFactor) && cfg.twilightDipFactor > 0)
            ? dipDeg * Math.min(1, cfg.twilightDipFactor)
            : 0;
        var horizonAlt = horizonThresholdDeg(elev);
        var fajrAlt = -method.fajrAngle - twDip;
        var ishaAlt = method.ishaAngle != null ? (-method.ishaAngle - twDip) : null;
        var maghribAlt = method.maghribAngle != null ? Math.min(horizonAlt, -method.maghribAngle - twDip) : horizonAlt;
        var absLat = Math.abs(lat);
        var highLatRule = cfg.highLatRule;

        var ctx = buildSolarDayContext(year, month, day, lat, lon, tzHours);
        var transitMs = ctx.transitMs;

        var sunrise = ctx.solveAltitude(horizonAlt, false, lat);
        var sunset = ctx.solveAltitude(horizonAlt, true, lat);
        var asr = ctx.solveAsr(shadowFactor, lat);
        var astroFajr = ctx.solveAltitude(fajrAlt, false, lat);
        var astroIsha = ishaAlt !== null ? ctx.solveAltitude(ishaAlt, true, lat) : null;
        var astroMaghrib = method.maghribAngle != null ? ctx.solveAltitude(maghribAlt, true, lat) : sunset;

        var fallbackUsed = null;
        var fallbackLat = null;
        var highLatApplied = { fajr: false, sunrise: false, asr: false, maghrib: false, isha: false };

        // Polar circle safeguard (|lat| >= 65.7 or whenever sunrise/sunset/asr fail or collapse)
        // Step latitude toward equator in 0.5 deg increments down to 45 deg, preserving exact lon so Dhuhr = true solar transit
        var effLat = lat;
        var hasCollapsedPolar = (sunrise !== null && sunset !== null && asr !== null) && (
            (sunset - sunrise < 2 * MS_PER_HOUR)
            || (MS_PER_DAY - (sunset - sunrise) < 2 * MS_PER_HOUR)
            || (asr - transitMs < 30 * MS_PER_MIN)
        );
        var needPolarStep = (sunrise === null || sunset === null || asr === null || (absLat >= 65.5 && hasCollapsedPolar));
        var needAqrabFull = (highLatRule === 'AqrabBalad' && (astroFajr === null || (method.ishaAngle != null && astroIsha === null)));

        if (needPolarStep || needAqrabFull) {
            var sign = lat >= 0 ? 1 : -1;
            var stepLat = Math.min(absLat, 89.5);
            while (stepLat >= 45.0) {
                var testLat = sign * stepLat;
                var srT = ctx.solveAltitude(horizonAlt, false, testLat);
                var ssT = ctx.solveAltitude(horizonAlt, true, testLat);
                var asrT = ctx.solveAsr(shadowFactor, testLat);
                var okBasic = (srT !== null && ssT !== null && asrT !== null)
                    && (ssT - srT >= 2 * MS_PER_HOUR)
                    && (MS_PER_DAY - (ssT - srT) >= 2 * MS_PER_HOUR)
                    && (asrT - transitMs >= 30 * MS_PER_MIN);
                var fajrT = okBasic ? ctx.solveAltitude(fajrAlt, false, testLat) : null;
                var ishaT = (okBasic && ishaAlt !== null) ? ctx.solveAltitude(ishaAlt, true, testLat) : 0;
                var okFull = okBasic && (!needAqrabFull || (fajrT !== null && ishaT !== null));
                if (okFull) {
                    effLat = testLat;
                    if (needPolarStep) {
                        sunrise = srT; highLatApplied.sunrise = true;
                        sunset = ssT; highLatApplied.maghrib = true;
                        asr = asrT; highLatApplied.asr = true;
                        astroFajr = fajrT; highLatApplied.fajr = true;
                        if (method.ishaAngle != null) { astroIsha = ishaT; highLatApplied.isha = true; }
                        if (method.maghribAngle != null) {
                            astroMaghrib = ctx.solveAltitude(maghribAlt, true, testLat) || sunset;
                        }
                    }
                    if (needAqrabFull) {
                        if (astroFajr === null && fajrT !== null) { astroFajr = fajrT; highLatApplied.fajr = true; }
                        if (method.ishaAngle != null && astroIsha === null && ishaT !== null) { astroIsha = ishaT; highLatApplied.isha = true; }
                    }
                    fallbackUsed = 'AqrabBalad';
                    fallbackLat = testLat;
                    break;
                }
                stepLat = Math.round((stepLat - 0.5) * 10) / 10;
            }
            // Ultimate safety net at 45 deg if somehow still null
            if (sunrise === null || sunset === null || asr === null) {
                var safe45 = sign * 45;
                effLat = safe45;
                sunrise = sunrise !== null ? sunrise : (ctx.solveAltitude(horizonAlt, false, safe45) || (transitMs - 6 * MS_PER_HOUR));
                sunset = sunset !== null ? sunset : (ctx.solveAltitude(horizonAlt, true, safe45) || (transitMs + 6 * MS_PER_HOUR));
                asr = asr !== null ? asr : (ctx.solveAsr(shadowFactor, safe45) || (transitMs + 3.5 * MS_PER_HOUR));
                fallbackUsed = 'AqrabBalad';
                fallbackLat = safe45;
            }
        }

        // Exact UTC night durations using adjacent civil days (prevSunset -> todaySunrise, todaySunset -> nextSunrise)
        var prevSunsetMs = sunset - MS_PER_DAY;
        var nextSunriseMs = sunrise + MS_PER_DAY;
        if (resolveNeighbors) {
            var prevD = stepCivilDate(year, month, day, -1);
            var nextD = stepCivilDate(year, month, day, 1);
            var prevOff = cfg.timeZone ? getIanaNoonOffsetHours(prevD.year, prevD.month, prevD.day, cfg.timeZone, lon) : null;
            var nextOff = cfg.timeZone ? getIanaNoonOffsetHours(nextD.year, nextD.month, nextD.day, cfg.timeZone, lon) : null;
            var prevTz = prevOff !== null ? prevOff : tzHours;
            var nextTz = nextOff !== null ? nextOff : tzHours;
            var prevCtx = buildSolarDayContext(prevD.year, prevD.month, prevD.day, effLat, lon, prevTz);
            var nextCtx = buildSolarDayContext(nextD.year, nextD.month, nextD.day, effLat, lon, nextTz);
            var pSs = prevCtx.solveAltitude(horizonAlt, true, effLat);
            var nSr = nextCtx.solveAltitude(horizonAlt, false, effLat);
            if (pSs !== null && pSs < sunrise) prevSunsetMs = pSs;
            if (nSr !== null && nSr > sunset) nextSunriseMs = nSr;
        }

        var prevNightMs = sunrise - prevSunsetMs;
        if (!(prevNightMs > 0 && prevNightMs < MS_PER_DAY)) prevNightMs = Math.max(MS_PER_HOUR, MS_PER_DAY - (sunset - sunrise));
        var tonightMs = nextSunriseMs - sunset;
        if (!(tonightMs > 0 && tonightMs < MS_PER_DAY)) tonightMs = Math.max(MS_PER_HOUR, MS_PER_DAY - (sunset - sunrise));

        // Resolve Fajr and Isha with MoonsightingCommittee seasonal curves & High-Latitude rules
        var fajr = astroFajr;
        var isha = astroIsha;
        if (astroMaghrib !== null && sunset !== null && isFinite(astroMaghrib) && isFinite(sunset) && astroMaghrib < sunset) {
            astroMaghrib = sunset;
        }
        var maghrib = method.maghribAngle != null ? (astroMaghrib !== null ? astroMaghrib : sunset) : sunset;
        if (method.maghribAngle != null && absLat > 48 && maghrib > sunset + tonightMs * 0.45) {
            maghrib = sunset + tonightMs * 0.45;
            highLatApplied.maghrib = true;
        }

        if (method.seasonal) {
            // Moonsighting Committee Worldwide
            var doy = dayOfYear(year, month, day);
            var safeFajrMcw, safeIshaMcw;
            if (absLat >= 55) {
                safeFajrMcw = sunrise - prevNightMs / 7;
                safeIshaMcw = sunset + tonightMs / 7;
                if (!fallbackUsed) fallbackUsed = 'SeventhOfTheNight';
            } else {
                safeFajrMcw = sunrise - mcwMorningMinutes(lat, doy, year) * MS_PER_MIN;
                safeIshaMcw = sunset + mcwEveningMinutes(lat, doy, year, cfg.shafaq) * MS_PER_MIN;
            }
            if (fajr === null || safeFajrMcw > fajr) {
                fajr = safeFajrMcw;
                highLatApplied.fajr = true;
            }
            if (isha === null || safeIshaMcw < isha) {
                isha = safeIshaMcw;
                highLatApplied.isha = true;
            }
        } else {
            // Standard angle or interval authorities
            var effRule = highLatRule;
            if (effRule === 'None' && (fajr === null || (method.ishaAngle != null && isha === null))) {
                effRule = 'SeventhOfTheNight';
            }

            if (effRule !== 'None' && effRule !== 'AqrabBalad' && (absLat > 48 || fajr === null || (method.ishaAngle != null && isha === null))) {
                var fajrPortion, ishaPortion;
                if (effRule === 'MiddleOfTheNight') {
                    fajrPortion = 0.5;
                    ishaPortion = 0.48;
                } else if (effRule === 'TwilightAngle') {
                    fajrPortion = method.fajrAngle / 60;
                    ishaPortion = (method.ishaAngle || 18) / 60;
                } else {
                    // Default: SeventhOfTheNight
                    fajrPortion = 1 / 7;
                    ishaPortion = 1 / 7;
                }

                var safeFajr = sunrise - prevNightMs * fajrPortion;
                var safeIsha = sunset + tonightMs * ishaPortion;

                if (fajr === null || (absLat > 48 && safeFajr > fajr)) {
                    fajr = safeFajr;
                    highLatApplied.fajr = true;
                    if (!fallbackUsed) fallbackUsed = effRule;
                }
                if (method.ishaAngle != null) {
                    if (isha === null || (absLat > 48 && safeIsha < isha)) {
                        isha = safeIsha;
                        highLatApplied.isha = true;
                        if (!fallbackUsed) fallbackUsed = effRule;
                    }
                }
            } else if (fajr === null || (method.ishaAngle != null && isha === null)) {
                // Fallback if AqrabBalad still had a gap
                if (fajr === null) { fajr = sunrise - prevNightMs / 7; highLatApplied.fajr = true; }
                if (method.ishaAngle != null && isha === null) { isha = sunset + tonightMs / 7; highLatApplied.isha = true; }
            }
        }

        // Fixed-interval Isha (Umm al-Qura 90 / 120 in Ramadan, Qatar 90)
        var isRamadan = false;
        if (method.ishaInterval != null) {
            if (method.ramadanIshaInterval != null) {
                isRamadan = typeof cfg.isRamadan === 'boolean' ? cfg.isRamadan : isRamadanDate(year, month, day);
                isha = maghrib + (isRamadan ? method.ramadanIshaInterval : method.ishaInterval) * MS_PER_MIN;
            } else {
                isha = maghrib + method.ishaInterval * MS_PER_MIN;
            }
        }

        // Apply method adjustments (unless disabled) + additive user offsets clamped [-15, +15]
        var adj = cfg.disableMethodAdjustments ? {} : (method.adj || {});
        var uo = cfg.userOffsets || {};

        var rawDhuhr = transitMs;
        fajr = fajr + ((adj.fajr || 0) + clampUserOffset(uo.fajr)) * MS_PER_MIN;
        sunrise = sunrise + ((adj.sunrise || 0) + clampUserOffset(uo.sunrise)) * MS_PER_MIN;
        var dhuhr = rawDhuhr + ((adj.dhuhr || 0) + clampUserOffset(uo.dhuhr)) * MS_PER_MIN;
        asr = asr + ((adj.asr || 0) + clampUserOffset(uo.asr)) * MS_PER_MIN;
        maghrib = maghrib + ((adj.maghrib || 0) + clampUserOffset(uo.maghrib)) * MS_PER_MIN;
        // For UmmAlQura/Qatar, keep interval relative to adjusted maghrib when user offsets only shift isha separately
        if (method.ishaInterval != null) {
            var ishaInt = (method.ramadanIshaInterval != null && isRamadan) ? method.ramadanIshaInterval : method.ishaInterval;
            isha = (sunset + (adj.maghrib || 0) * MS_PER_MIN) + ishaInt * MS_PER_MIN + ((adj.isha || 0) + clampUserOffset(uo.isha)) * MS_PER_MIN;
        } else {
            isha = isha + ((adj.isha || 0) + clampUserOffset(uo.isha)) * MS_PER_MIN;
        }

        // Method rounding (Singapore MUIS / Malaysia JAKIM round up; skipped when disableMethodAdjustments unless explicitly set)
        var roundMode = cfg.rounding;
        if (!roundMode) {
            roundMode = (!cfg.disableMethodAdjustments && method.rounding === 'up') ? 'up' : 'none';
        }
        if (roundMode !== 'none') {
            fajr = applyRounding(fajr, roundMode, false);
            sunrise = applyRounding(sunrise, roundMode, true);
            dhuhr = applyRounding(dhuhr, roundMode, false);
            asr = applyRounding(asr, roundMode, false);
            maghrib = applyRounding(maghrib, roundMode, false);
            isha = applyRounding(isha, roundMode, false);
        }

        if (isha < maghrib + MS_PER_MIN) {
            isha = maghrib + MS_PER_MIN;
        }

        return {
            fajr: Math.round(fajr),
            sunrise: Math.round(sunrise),
            dhuhr: Math.round(dhuhr),
            asr: Math.round(asr),
            maghrib: Math.round(maghrib),
            isha: Math.round(isha),
            transit: Math.round(transitMs),
            sunset: Math.round(sunset),
            isRamadan: isRamadan,
            fallbackUsed: fallbackUsed,
            fallbackLat: fallbackLat,
            highLatApplied: highLatApplied,
            jdNoon: ctx.jdNoon,
            decNoon: ctx.decNoon,
            eotNoon: ctx.eotNoon
        };
    }

    function computePrayerDay(dateOrOpts, lat, lon, opts) {
        var parsed = parsePrayerDayArgs(dateOrOpts, lat, lon, opts);
        if (!Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lon) || Math.abs(parsed.lat) > 90 || Math.abs(parsed.lon) > 180 || !Number.isFinite(parsed.year) || !Number.isFinite(parsed.month) || !Number.isFinite(parsed.day)) {
            return {
                error: 'invalid_input',
                fajr: null, sunrise: null, dhuhr: null, asr: null, maghrib: null, isha: null,
                transit: null, sunset: null, imsak: null, ishraq: null, duhaStart: null, duhaEnd: null,
                makruh: null, islamicMidnight: null, tahajjudLastThird: null, tomorrowFajr: null,
                times: { fajr: null, sunrise: null, dhuhr: null, asr: null, maghrib: null, isha: null },
                dates: { fajr: null, sunrise: null, dhuhr: null, asr: null, maghrib: null, isha: null },
                formatted: { fajr: '--:--', sunrise: '--:--', dhuhr: '--:--', asr: '--:--', maghrib: '--:--', isha: '--:--', imsak: '--:--', ishraq: '--:--', duhaEnd: '--:--', islamicMidnight: '--:--', tahajjudLastThird: '--:--' },
                formatted12: { fajr: '--:--', sunrise: '--:--', dhuhr: '--:--', asr: '--:--', maghrib: '--:--', isha: '--:--', imsak: '--:--', ishraq: '--:--', duhaEnd: '--:--', islamicMidnight: '--:--', tahajjudLastThird: '--:--' },
                meta: { error: 'invalid_input', lat: null, lon: null }
            };
        }
        var o = parsed.opts;
        var method = resolveMethod(o.method || o.methodId || recommendMethod(parsed.lat, parsed.lon));
        var madhabRaw = (o.madhab || 'hanafi').toLowerCase();
        var isShafi = madhabRaw === 'shafi' || madhabRaw === 'shafii' || madhabRaw === 'standard' || madhabRaw === 'maliki' || madhabRaw === 'hanbali';
        var madhab = isShafi ? 'shafi' : 'hanafi';
        var shadowFactor = isShafi ? 1 : 2;
        var highLatRule = normalizeHighLatRule(o.highLatRule, Math.abs(parsed.lat));

        var cfg = {
            method: method,
            madhab: madhab,
            shadowFactor: shadowFactor,
            highLatRule: highLatRule,
            elevation: typeof o.elevation === 'number' && o.elevation > 0 ? o.elevation : 0,
            twilightDipFactor: typeof o.twilightDipFactor === 'number' && o.twilightDipFactor > 0 ? o.twilightDipFactor : 0,
            disableMethodAdjustments: o.disableMethodAdjustments === true,
            userOffsets: o.userOffsets || {},
            isRamadan: typeof o.isRamadan === 'boolean' ? o.isRamadan : null,
            shafaq: o.shafaq || 'general',
            rounding: o.rounding || null,
            timeZone: parsed.timeZone
        };

        var core = computeCorePrayerDay(parsed.year, parsed.month, parsed.day, parsed.lat, parsed.lon, parsed.tzHours, cfg, true);

        // Compute tomorrow's Fajr for exact Islamic Midnight & Tahajjud Last Third
        var nextD = stepCivilDate(parsed.year, parsed.month, parsed.day, 1);
        var nextOff = parsed.timeZone
            ? getIanaNoonOffsetHours(nextD.year, nextD.month, nextD.day, parsed.timeZone, parsed.lon)
            : null;
        var nextTz = nextOff !== null ? nextOff : parsed.tzHours;
        var nextCore = computeCorePrayerDay(nextD.year, nextD.month, nextD.day, parsed.lat, parsed.lon, nextTz, cfg, true);
        var tomorrowFajr = nextCore.fajr;

        // Chronological invariants: maghrib < isha < tomorrowFajr (with >=1 min separation)
        if (Number.isFinite(tomorrowFajr)) {
            if (core.maghrib >= tomorrowFajr - 2 * MS_PER_MIN) {
                core.maghrib = Math.max(core.sunset, tomorrowFajr - 2 * MS_PER_MIN);
            }
            if (core.isha > tomorrowFajr - MS_PER_MIN) {
                core.isha = Math.max(core.maghrib + MS_PER_MIN, tomorrowFajr - MS_PER_MIN);
            }
        }
        if (core.isha < core.maghrib + MS_PER_MIN) {
            core.isha = core.maghrib + MS_PER_MIN;
        }

        // Extended Sunnah & Makruh windows
        var imsak = core.fajr - 10 * MS_PER_MIN;
        var ishraq = core.sunrise + 15 * MS_PER_MIN;
        var duhaEnd = core.transit - 10 * MS_PER_MIN;
        if (duhaEnd <= ishraq) {
            // Extreme sub-polar winter guard when sunrise-to-zawal < 25 min
            var morningSpan = core.transit - core.sunrise;
            if (morningSpan > 2 * MS_PER_MIN) {
                ishraq = Math.round(core.sunrise + morningSpan * 0.4);
                duhaEnd = Math.round(core.transit - morningSpan * 0.2);
                if (duhaEnd <= ishraq) duhaEnd = ishraq + MS_PER_MIN;
            } else {
                ishraq = null;
                duhaEnd = null;
            }
        }
        var makruh = {
            sunrise: [core.sunrise, core.sunrise + 15 * MS_PER_MIN],
            istiwa: [core.transit - 5 * MS_PER_MIN, core.transit],
            sunset: [core.sunset - 15 * MS_PER_MIN, core.sunset]
        };

        var nightAnchor = method.midnightMode === 'jafari' ? core.sunset : core.maghrib;
        var nightSpan = tomorrowFajr - nightAnchor;
        if (!(nightSpan > 0 && nightSpan < MS_PER_DAY)) {
            nightSpan = Math.max(MS_PER_HOUR, (core.fajr + MS_PER_DAY) - nightAnchor);
        }
        var islamicMidnight = Math.round(nightAnchor + nightSpan / 2);
        var tahajjudLastThird = Math.round(tomorrowFajr - nightSpan / 3);

        var tzH = parsed.tzHours;
        var tzName = parsed.timeZone;

        return {
            fajr: core.fajr,
            sunrise: core.sunrise,
            dhuhr: core.dhuhr,
            asr: core.asr,
            maghrib: core.maghrib,
            isha: core.isha,
            transit: core.transit,
            sunset: core.sunset,
            imsak: imsak,
            ishraq: ishraq,
            duhaStart: ishraq,
            duhaEnd: duhaEnd,
            makruh: makruh,
            islamicMidnight: islamicMidnight,
            tahajjudLastThird: tahajjudLastThird,
            tomorrowFajr: tomorrowFajr,
            times: {
                fajr: core.fajr,
                sunrise: core.sunrise,
                dhuhr: core.dhuhr,
                asr: core.asr,
                maghrib: core.maghrib,
                isha: core.isha
            },
            dates: {
                fajr: new Date(core.fajr),
                sunrise: new Date(core.sunrise),
                dhuhr: new Date(core.dhuhr),
                asr: new Date(core.asr),
                maghrib: new Date(core.maghrib),
                isha: new Date(core.isha)
            },
            formatted: {
                fajr: formatTimeMs(core.fajr, tzH, tzName, false),
                sunrise: formatTimeMs(core.sunrise, tzH, tzName, false),
                dhuhr: formatTimeMs(core.dhuhr, tzH, tzName, false),
                asr: formatTimeMs(core.asr, tzH, tzName, false),
                maghrib: formatTimeMs(core.maghrib, tzH, tzName, false),
                isha: formatTimeMs(core.isha, tzH, tzName, false),
                imsak: formatTimeMs(imsak, tzH, tzName, false),
                ishraq: formatTimeMs(ishraq, tzH, tzName, false),
                duhaEnd: formatTimeMs(duhaEnd, tzH, tzName, false),
                islamicMidnight: formatTimeMs(islamicMidnight, tzH, tzName, false),
                tahajjudLastThird: formatTimeMs(tahajjudLastThird, tzH, tzName, false)
            },
            formatted12: {
                fajr: formatTimeMs(core.fajr, tzH, tzName, true),
                sunrise: formatTimeMs(core.sunrise, tzH, tzName, true),
                dhuhr: formatTimeMs(core.dhuhr, tzH, tzName, true),
                asr: formatTimeMs(core.asr, tzH, tzName, true),
                maghrib: formatTimeMs(core.maghrib, tzH, tzName, true),
                isha: formatTimeMs(core.isha, tzH, tzName, true),
                imsak: formatTimeMs(imsak, tzH, tzName, true),
                ishraq: formatTimeMs(ishraq, tzH, tzName, true),
                duhaEnd: formatTimeMs(duhaEnd, tzH, tzName, true),
                islamicMidnight: formatTimeMs(islamicMidnight, tzH, tzName, true),
                tahajjudLastThird: formatTimeMs(tahajjudLastThird, tzH, tzName, true)
            },
            meta: {
                year: parsed.year,
                month: parsed.month,
                day: parsed.day,
                dateKey: parsed.year + '-' + pad2(parsed.month) + '-' + pad2(parsed.day),
                lat: parsed.lat,
                lon: parsed.lon,
                tzHours: parsed.tzHours,
                timeZone: parsed.timeZone,
                methodId: method.id,
                methodName: method.name,
                madhab: madhab,
                highLatRule: highLatRule,
                isRamadan: core.isRamadan,
                fallbackUsed: core.fallbackUsed,
                fallbackLat: core.fallbackLat,
                highLatApplied: core.highLatApplied,
                jdNoon: core.jdNoon,
                declNoonDeg: core.decNoon,
                eotNoonMin: core.eotNoon
            }
        };
    }

    function computePrayerSchedule(startDateOrOpts, numDays, lat, lon, opts) {
        var baseOpts, count;
        if (startDateOrOpts && typeof startDateOrOpts === 'object' && !(startDateOrOpts instanceof Date) && typeof startDateOrOpts.lat === 'number') {
            baseOpts = Object.assign({}, startDateOrOpts);
            count = Math.max(1, parseInt(startDateOrOpts.days || startDateOrOpts.numDays || 30, 10));
        } else {
            baseOpts = Object.assign({}, opts || {}, { date: startDateOrOpts, lat: lat, lon: lon });
            count = Math.max(1, parseInt(numDays || 30, 10));
        }

        var firstParsed = parsePrayerDayArgs(baseOpts);
        var out = [];
        for (var i = 0; i < count; i++) {
            var d = stepCivilDate(firstParsed.year, firstParsed.month, firstParsed.day, i);
            var dayOpts = Object.assign({}, firstParsed.opts, {
                year: d.year,
                month: d.month,
                day: d.day,
                lat: firstParsed.lat,
                lon: firstParsed.lon
            });
            // Re-evaluate DST offset per day when IANA timeZone is provided
            if (firstParsed.timeZone) {
                delete dayOpts.tzHours;
                dayOpts.timeZone = firstParsed.timeZone;
            } else {
                dayOpts.tzHours = firstParsed.tzHours;
            }
            out.push(computePrayerDay(dayOpts));
        }
        return out;
    }

    function getLivePrayerState(nowMs, yesterdayDay, todayDay, tomorrowDay) {
        var now = (nowMs instanceof Date) ? nowMs.getTime() : Number(nowMs);
        if (!todayDay) return null;

        var yday = yesterdayDay || null;
        var tmrw = tomorrowDay || null;
        var nextFajrMs = tmrw ? tmrw.fajr : (todayDay.tomorrowFajr || (todayDay.fajr + MS_PER_DAY));
        var nextImsakMs = tmrw ? tmrw.imsak : (nextFajrMs - 10 * MS_PER_MIN);

        var currentPrayer, nextPrayer, segStartMs, segEndMs;
        var spiritualBadge = null;

        if (yday && Number.isFinite(yday.maghrib) && now < yday.maghrib && !(todayDay.fajr != null && now >= todayDay.fajr)) {
            currentPrayer = 'asr';
            nextPrayer = 'maghrib';
            segStartMs = Number.isFinite(yday.asr) ? yday.asr : (yday.maghrib - 3 * MS_PER_HOUR);
            segEndMs = yday.maghrib;
        } else if (yday && Number.isFinite(yday.isha) && now < yday.isha && !(todayDay.fajr != null && now >= todayDay.fajr)) {
            currentPrayer = 'maghrib';
            nextPrayer = 'isha';
            segStartMs = Number.isFinite(yday.maghrib) ? yday.maghrib : (yday.isha - 90 * MS_PER_MIN);
            segEndMs = yday.isha;
        } else if (now < todayDay.fajr) {
            currentPrayer = 'isha';
            nextPrayer = 'fajr';
            segStartMs = yday ? yday.isha : (todayDay.fajr - 8 * MS_PER_HOUR);
            segEndMs = todayDay.fajr;

            var yTahajjud = yday ? yday.tahajjudLastThird : (todayDay.fajr - 3 * MS_PER_HOUR);
            var yMidnight = yday ? yday.islamicMidnight : (todayDay.fajr - 5 * MS_PER_HOUR);
            if (now >= todayDay.imsak && now < todayDay.fajr) {
                spiritualBadge = 'imsak';
            } else if (now >= yTahajjud) {
                spiritualBadge = 'tahajjud';
            } else if (now >= yMidnight) {
                spiritualBadge = 'after_midnight';
            }
        } else if (now < todayDay.sunrise) {
            currentPrayer = 'fajr';
            nextPrayer = 'sunrise';
            segStartMs = todayDay.fajr;
            segEndMs = todayDay.sunrise;
            spiritualBadge = 'fajr_active';
        } else if (now < todayDay.dhuhr) {
            currentPrayer = 'sunrise';
            nextPrayer = 'dhuhr';
            segStartMs = todayDay.sunrise;
            segEndMs = todayDay.dhuhr;
            if (todayDay.ishraq != null && todayDay.duhaEnd != null && now >= todayDay.ishraq && now <= todayDay.duhaEnd) {
                spiritualBadge = (now < todayDay.ishraq + 20 * MS_PER_MIN) ? 'ishraq' : 'duha';
            }
        } else if (now < todayDay.asr) {
            currentPrayer = 'dhuhr';
            nextPrayer = 'asr';
            segStartMs = todayDay.dhuhr;
            segEndMs = todayDay.asr;
        } else if (now < todayDay.maghrib) {
            currentPrayer = 'asr';
            nextPrayer = 'maghrib';
            segStartMs = todayDay.asr;
            segEndMs = todayDay.maghrib;
        } else if (now < todayDay.isha) {
            currentPrayer = 'maghrib';
            nextPrayer = 'isha';
            segStartMs = todayDay.maghrib;
            segEndMs = todayDay.isha;
        } else {
            currentPrayer = 'isha';
            nextPrayer = 'fajr';
            segStartMs = todayDay.isha;
            segEndMs = nextFajrMs;
            if (now >= nextImsakMs && now < nextFajrMs) {
                spiritualBadge = 'imsak';
            } else if (now >= todayDay.tahajjudLastThird) {
                spiritualBadge = 'tahajjud';
            } else if (now >= todayDay.islamicMidnight) {
                spiritualBadge = 'after_midnight';
            }
        }

        // Active Makruh / Prohibited Salah windows
        var activeMakruh = null;
        if (yday && yday.makruh && now < todayDay.fajr) {
            var yMs = yday.makruh.sunset;
            if (yMs && now >= yMs[0] && now < yMs[1]) {
                activeMakruh = { type: 'sunset', startMs: yMs[0], endMs: yMs[1], label: 'Sunset (Prohibited)' };
            }
        }
        if (!activeMakruh && todayDay.makruh) {
            var mSr = todayDay.makruh.sunrise;
            var mIs = todayDay.makruh.istiwa;
            var mSs = todayDay.makruh.sunset;
            if (mSr && now >= mSr[0] && now < mSr[1]) {
                activeMakruh = { type: 'sunrise', startMs: mSr[0], endMs: mSr[1], label: 'Sunrise (Prohibited)' };
            } else if (mIs && now >= mIs[0] && now < mIs[1]) {
                activeMakruh = { type: 'istiwa', startMs: mIs[0], endMs: mIs[1], label: 'Midday Pause (Zawal)' };
            } else if (mSs && now >= mSs[0] && now < mSs[1]) {
                activeMakruh = { type: 'sunset', startMs: mSs[0], endMs: mSs[1], label: 'Sunset (Prohibited)' };
            }
        }

        var span = segEndMs - segStartMs;
        var progress = span > 0 ? clamp((now - segStartMs) / span, 0, 1) : 0;

        return {
            currentPrayer: currentPrayer,
            nextPrayer: nextPrayer,
            nextMs: segEndMs,
            remainingMs: Math.max(0, segEndMs - now),
            segStartMs: segStartMs,
            segEndMs: segEndMs,
            progress: progress,
            activeMakruh: activeMakruh,
            spiritualBadge: spiritualBadge
        };
    }

    // =========================================================================
    // ENGINE 2: QIBLA GEODESY + OFFICIAL DEGREE-12 NOAA WMM-2025 + SUN/MOON
    // =========================================================================

    function bearingToCardinal16(deg) {
        return CARDINAL_16[Math.round(normalizeDeg(deg) / 22.5) % 16];
    }

    // Meridian arc distance from equator to latitude phi (radians) on WGS84
    function wgs84MeridianArc(phiRad) {
        var e2 = WGS84_E2;
        var e4 = e2 * e2;
        var e6 = e4 * e2;
        var A0 = 1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256;
        var A2 = (3 / 8) * (e2 + e4 / 4 + (15 * e6) / 128);
        var A4 = (15 / 256) * (e4 + (3 * e6) / 4);
        var A6 = (35 * e6) / 3072;
        return WGS84_A * (A0 * phiRad - A2 * Math.sin(2 * phiRad) + A4 * Math.sin(4 * phiRad) - A6 * Math.sin(6 * phiRad));
    }

    function computeQibla(lat, lon) {
        var latN = (lat === null || lat === undefined || lat === '') ? NaN : Number(lat);
        var lonN = (lon === null || lon === undefined || lon === '') ? NaN : Number(lon);
        if (!Number.isFinite(latN) || !Number.isFinite(lonN) || Math.abs(latN) > 90 || Math.abs(lonN) > 180) {
            return {
                bearing: null,
                sphericalBearing: null,
                distKm: null,
                distMi: null,
                cardinal16: null,
                status: 'invalid_coords',
                isAtKaaba: false,
                isAntipode: false,
                method: 'invalid'
            };
        }
        lat = latN;
        lon = lonN;
        var phi1 = lat * DEG2RAD;
        var phi2 = KAABA_LAT * DEG2RAD;
        var dLon = normalizeSigned180(KAABA_LON - lon) * DEG2RAD;

        // Spherical great-circle bearing (reference + fallback)
        var ySph = Math.sin(dLon) * Math.cos(phi2);
        var xSph = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
        var sphericalBearing = (Math.abs(xSph) < 1e-15 && Math.abs(ySph) < 1e-15)
            ? 0
            : normalizeDeg(Math.atan2(ySph, xSph) * RAD2DEG);

        // Geographic Pole guards
        if (lat >= 89.999) {
            var qArcN = (wgs84MeridianArc(PI / 2) - wgs84MeridianArc(phi2)) / 1000;
            return {
                bearing: 180,
                sphericalBearing: 180,
                distKm: qArcN,
                distMi: qArcN * 0.621371192237334,
                cardinal16: 'S',
                status: 'north_pole',
                isAtKaaba: false,
                isAntipode: false,
                method: 'polar_meridian'
            };
        }
        if (lat <= -89.999) {
            var qArcS = (wgs84MeridianArc(PI / 2) + wgs84MeridianArc(phi2)) / 1000;
            return {
                bearing: 0,
                sphericalBearing: 0,
                distKm: qArcS,
                distMi: qArcS * 0.621371192237334,
                cardinal16: 'N',
                status: 'south_pole',
                isAtKaaba: false,
                isAntipode: false,
                method: 'polar_meridian'
            };
        }

        // Exact coincident point guard
        if (Math.abs(phi1 - phi2) < 1e-12 && Math.abs(dLon) < 1e-12) {
            return {
                bearing: 0,
                sphericalBearing: 0,
                distKm: 0,
                distMi: 0,
                cardinal16: 'N',
                status: 'at_kaaba',
                isAtKaaba: true,
                isAntipode: false,
                method: 'vincenty'
            };
        }

        // WGS84 Inverse Vincenty
        var U1 = Math.atan((1 - WGS84_F) * Math.tan(phi1));
        var U2 = Math.atan((1 - WGS84_F) * Math.tan(phi2));
        var sinU1 = Math.sin(U1), cosU1 = Math.cos(U1);
        var sinU2 = Math.sin(U2), cosU2 = Math.cos(U2);

        var lambda = dLon;
        var lambdaP;
        var sinSigma = 0, cosSigma = 0, sigma = 0, sinAlpha = 0, cosSqAlpha = 0, cos2SigmaM = 0;
        var sinLambda = 0, cosLambda = 0;
        var converged = false;

        for (var iter = 0; iter < 200; iter++) {
            sinLambda = Math.sin(lambda);
            cosLambda = Math.cos(lambda);
            var t1 = cosU2 * sinLambda;
            var t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
            sinSigma = Math.sqrt(t1 * t1 + t2 * t2);
            if (sinSigma < 1e-15) {
                // Coincident or exact antipodal
                break;
            }
            cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
            sigma = Math.atan2(sinSigma, cosSigma);
            sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
            cosSqAlpha = 1 - sinAlpha * sinAlpha;
            cos2SigmaM = cosSqAlpha > 1e-15 ? (cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha) : 0;

            var C = (WGS84_F / 16) * cosSqAlpha * (4 + WGS84_F * (4 - 3 * cosSqAlpha));
            lambdaP = lambda;
            lambda = dLon + (1 - C) * WGS84_F * sinAlpha * (
                sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM))
            );

            if (Math.abs(lambda) > PI) {
                // Entered antipodal caustic
                converged = false;
                break;
            }
            if (Math.abs(lambda - lambdaP) < 1e-12) {
                converged = true;
                break;
            }
        }

        if (!converged) {
            // Antipodal caustic fallback (WGS84 half-meridian ~ 20003.9315 km)
            var cosCen = clamp(Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(dLon), -1, 1);
            var centralRad = Math.acos(cosCen);
            var halfMeridianKm = (2 * wgs84MeridianArc(PI / 2)) / 1000;
            var distKmAnti = (centralRad / PI) * halfMeridianKm;
            return {
                bearing: sphericalBearing,
                sphericalBearing: sphericalBearing,
                distKm: distKmAnti,
                distMi: distKmAnti * 0.621371192237334,
                cardinal16: bearingToCardinal16(sphericalBearing),
                status: 'antipode',
                isAtKaaba: false,
                isAntipode: true,
                method: 'antipode_fallback'
            };
        }

        var uSq = cosSqAlpha * (WGS84_A * WGS84_A - WGS84_B * WGS84_B) / (WGS84_B * WGS84_B);
        var A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
        var B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
        var deltaSigma = B * sinSigma * (
            cos2SigmaM + (B / 4) * (
                cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)
                - (B / 6) * cos2SigmaM * (-3 + 4 * sinSigma * sinSigma) * (-3 + 4 * cos2SigmaM * cos2SigmaM)
            )
        );
        var distM = WGS84_B * A * (sigma - deltaSigma);
        var distKm = distM / 1000;
        var bearing = normalizeDeg(
            Math.atan2(cosU2 * sinLambda, cosU1 * sinU2 - sinU1 * cosU2 * cosLambda) * RAD2DEG
        );

        var status = 'ok';
        var isAtKaaba = false;
        var isAntipode = false;
        if (distM < 50) {
            status = 'at_kaaba';
            isAtKaaba = true;
        } else if (distM < 500) {
            status = 'near_kaaba';
        } else if (distKm > 19950) {
            status = 'antipode';
            isAntipode = true;
        }

        return {
            bearing: bearing,
            sphericalBearing: sphericalBearing,
            distKm: distKm,
            distMi: distKm * 0.621371192237334,
            cardinal16: bearingToCardinal16(bearing),
            status: status,
            isAtKaaba: isAtKaaba,
            isAntipode: isAntipode,
            method: 'vincenty'
        };
    }

    // -------------------------------------------------------------------------
    // Official NOAA WMM-2025 Degree-12 World Magnetic Model (WMM2025.COF)
    // Epoch 2025.0, Release 11/13/2024, Valid 2025.0 - 2030.0
    // 90 (n, m) pairs = 336 active Gauss & secular variation coefficients
    // Format: [n, m, g_nm, h_nm, g_dot_nm, h_dot_nm]
    // -------------------------------------------------------------------------
    var WMM_EPOCH = 2025.0;
    var WMM_RE_KM = 6371.2;
    var WMM_MAX_DEG = 12;

    var WMM2025_COF = [
        [1, 0, -29351.8, 0, 12, 0],
        [1, 1, -1410.8, 4545.4, 9.7, -21.5],
        [2, 0, -2556.6, 0, -11.6, 0],
        [2, 1, 2951.1, -3133.6, -5.2, -27.7],
        [2, 2, 1649.3, -815.1, -8, -12.1],
        [3, 0, 1361, 0, -1.3, 0],
        [3, 1, -2404.1, -56.6, -4.2, 4],
        [3, 2, 1243.8, 237.5, 0.4, -0.3],
        [3, 3, 453.6, -549.5, -15.6, -4.1],
        [4, 0, 895, 0, -1.6, 0],
        [4, 1, 799.5, 278.6, -2.4, -1.1],
        [4, 2, 55.7, -133.9, -6, 4.1],
        [4, 3, -281.1, 212, 5.6, 1.6],
        [4, 4, 12.1, -375.6, -7, -4.4],
        [5, 0, -233.2, 0, 0.6, 0],
        [5, 1, 368.9, 45.4, 1.4, -0.5],
        [5, 2, 187.2, 220.2, 0, 2.2],
        [5, 3, -138.7, -122.9, 0.6, 0.4],
        [5, 4, -142, 43, 2.2, 1.7],
        [5, 5, 20.9, 106.1, 0.9, 1.9],
        [6, 0, 64.4, 0, -0.2, 0],
        [6, 1, 63.8, -18.4, -0.4, 0.3],
        [6, 2, 76.9, 16.8, 0.9, -1.6],
        [6, 3, -115.7, 48.8, 1.2, -0.4],
        [6, 4, -40.9, -59.8, -0.9, 0.9],
        [6, 5, 14.9, 10.9, 0.3, 0.7],
        [6, 6, -60.7, 72.7, 0.9, 0.9],
        [7, 0, 79.5, 0, 0, 0],
        [7, 1, -77, -48.9, -0.1, 0.6],
        [7, 2, -8.8, -14.4, -0.1, 0.5],
        [7, 3, 59.3, -1, 0.5, -0.8],
        [7, 4, 15.8, 23.4, -0.1, 0],
        [7, 5, 2.5, -7.4, -0.8, -1],
        [7, 6, -11.1, -25.1, -0.8, 0.6],
        [7, 7, 14.2, -2.3, 0.8, -0.2],
        [8, 0, 23.2, 0, -0.1, 0],
        [8, 1, 10.8, 7.1, 0.2, -0.2],
        [8, 2, -17.5, -12.6, 0, 0.5],
        [8, 3, 2, 11.4, 0.5, -0.4],
        [8, 4, -21.7, -9.7, -0.1, 0.4],
        [8, 5, 16.9, 12.7, 0.3, -0.5],
        [8, 6, 15, 0.7, 0.2, -0.6],
        [8, 7, -16.8, -5.2, 0, 0.3],
        [8, 8, 0.9, 3.9, 0.2, 0.2],
        [9, 0, 4.6, 0, 0, 0],
        [9, 1, 7.8, -24.8, -0.1, -0.3],
        [9, 2, 3, 12.2, 0.1, 0.3],
        [9, 3, -0.2, 8.3, 0.3, -0.3],
        [9, 4, -2.5, -3.3, -0.3, 0.3],
        [9, 5, -13.1, -5.2, 0, 0.2],
        [9, 6, 2.4, 7.2, 0.3, -0.1],
        [9, 7, 8.6, -0.6, -0.1, -0.2],
        [9, 8, -8.7, 0.8, 0.1, 0.4],
        [9, 9, -12.9, 10, -0.1, 0.1],
        [10, 0, -1.3, 0, 0.1, 0],
        [10, 1, -6.4, 3.3, 0, 0],
        [10, 2, 0.2, 0, 0.1, 0],
        [10, 3, 2, 2.4, 0.1, -0.2],
        [10, 4, -1, 5.3, 0, 0.1],
        [10, 5, -0.6, -9.1, -0.3, -0.1],
        [10, 6, -0.9, 0.4, 0, 0.1],
        [10, 7, 1.5, -4.2, -0.1, 0],
        [10, 8, 0.9, -3.8, -0.1, -0.1],
        [10, 9, -2.7, 0.9, 0, 0.2],
        [10, 10, -3.9, -9.1, 0, 0],
        [11, 0, 2.9, 0, 0, 0],
        [11, 1, -1.5, 0, 0, 0],
        [11, 2, -2.5, 2.9, 0, 0.1],
        [11, 3, 2.4, -0.6, 0, 0],
        [11, 4, -0.6, 0.2, 0, 0.1],
        [11, 5, -0.1, 0.5, -0.1, 0],
        [11, 6, -0.6, -0.3, 0, 0],
        [11, 7, -0.1, -1.2, 0, 0.1],
        [11, 8, 1.1, -1.7, -0.1, 0],
        [11, 9, -1, -2.9, -0.1, 0],
        [11, 10, -0.2, -1.8, -0.1, 0],
        [11, 11, 2.6, -2.3, -0.1, 0],
        [12, 0, -2, 0, 0, 0],
        [12, 1, -0.2, -1.3, 0, 0],
        [12, 2, 0.3, 0.7, 0, 0],
        [12, 3, 1.2, 1, 0, -0.1],
        [12, 4, -1.3, -1.4, 0, 0.1],
        [12, 5, 0.6, 0, 0, 0],
        [12, 6, 0.6, 0.6, 0.1, 0],
        [12, 7, 0.5, -0.1, 0, 0],
        [12, 8, -0.1, 0.8, 0, 0],
        [12, 9, -0.4, 0.1, 0, 0],
        [12, 10, -0.2, -1, -0.1, 0],
        [12, 11, -1.3, 0.1, 0, 0],
        [12, 12, -0.7, 0.2, -0.1, -0.1]
    ];

    // Pre-index WMM coefficients into 2D lookup tables for fast O(N^2) evaluation
    var WMM_G = [];
    var WMM_H = [];
    var WMM_GT = [];
    var WMM_HT = [];
    (function initWmmTables() {
        var n, i, r;
        for (n = 0; n <= WMM_MAX_DEG; n++) {
            WMM_G[n] = new Float64Array(n + 1);
            WMM_H[n] = new Float64Array(n + 1);
            WMM_GT[n] = new Float64Array(n + 1);
            WMM_HT[n] = new Float64Array(n + 1);
        }
        for (i = 0; i < WMM2025_COF.length; i++) {
            r = WMM2025_COF[i];
            WMM_G[r[0]][r[1]] = r[2];
            WMM_H[r[0]][r[1]] = r[3];
            WMM_GT[r[0]][r[1]] = r[4];
            WMM_HT[r[0]][r[1]] = r[5];
        }
    })();

    function toDecimalYear(dateOrYear) {
        if (typeof dateOrYear === 'number' && isFinite(dateOrYear)) {
            return dateOrYear;
        }
        var d = (dateOrYear instanceof Date) ? dateOrYear : (dateOrYear ? new Date(dateOrYear) : new Date());
        var y = d.getUTCFullYear();
        var start = Date.UTC(y, 0, 1, 0, 0, 0);
        var end = Date.UTC(y + 1, 0, 1, 0, 0, 0);
        return y + (d.getTime() - start) / (end - start);
    }

    function wmm2025(latDeg, lonDeg, dateOrYear, altKm) {
        var decYear = clamp(toDecimalYear(dateOrYear), 2024.5, 2031.0);
        var dt = decYear - WMM_EPOCH;
        var latC = clamp(Number(latDeg), -89.99999, 89.99999);
        var lonC = Number(lonDeg);
        var hKm = (typeof altKm === 'number' && isFinite(altKm)) ? altKm : 0;

        // Geodetic (WGS84) to Geocentric spherical coordinates
        var phi = latC * DEG2RAD;
        var lam = lonC * DEG2RAD;
        var sinPhi = Math.sin(phi);
        var cosPhi = Math.cos(phi);
        var aKm = WGS84_A / 1000;
        var Rc = aKm / Math.sqrt(1 - WGS84_E2 * sinPhi * sinPhi);
        var xp = (Rc + hKm) * cosPhi;
        var zp = (Rc * (1 - WGS84_E2) + hKm) * sinPhi;
        var r = Math.hypot(xp, zp);
        var sinPhiGc = zp / r;
        var cosPhiGc = xp / r;

        // Rotation angle psi = phiGc - phi
        var cosPsi = cosPhiGc * cosPhi + sinPhiGc * sinPhi;
        var sinPsi = sinPhiGc * cosPhi - cosPhiGc * sinPhi;

        // Schmidt quasi-normalized associated Legendre functions P[n][m](sinPhiGc) & dP/d(phiGc)
        var P = new Array(WMM_MAX_DEG + 1);
        var dP = new Array(WMM_MAX_DEG + 1);
        var n, m;
        for (n = 0; n <= WMM_MAX_DEG; n++) {
            P[n] = new Float64Array(n + 1);
            dP[n] = new Float64Array(n + 1);
        }
        P[0][0] = 1.0;
        dP[0][0] = 0.0;

        var x = sinPhiGc;
        var z = cosPhiGc;
        for (n = 1; n <= WMM_MAX_DEG; n++) {
            for (m = 0; m <= n; m++) {
                if (n === m) {
                    if (n === 1) {
                        P[1][1] = z;
                        dP[1][1] = -x;
                    } else {
                        var kDiag = Math.sqrt((2 * n - 1) / (2 * n));
                        P[n][n] = kDiag * z * P[n - 1][n - 1];
                        dP[n][n] = kDiag * (z * dP[n - 1][n - 1] - x * P[n - 1][n - 1]);
                    }
                } else {
                    var denom = Math.sqrt(n * n - m * m);
                    var aCoeff = (2 * n - 1) / denom;
                    if (m === n - 1) {
                        P[n][m] = aCoeff * x * P[n - 1][m];
                        dP[n][m] = aCoeff * (z * P[n - 1][m] + x * dP[n - 1][m]);
                    } else {
                        var bCoeff = Math.sqrt(((n - 1) * (n - 1) - m * m)) / denom;
                        P[n][m] = aCoeff * x * P[n - 1][m] - bCoeff * P[n - 2][m];
                        dP[n][m] = aCoeff * (z * P[n - 1][m] + x * dP[n - 1][m]) - bCoeff * dP[n - 2][m];
                    }
                }
            }
        }

        // Precompute cos(m*lam), sin(m*lam)
        var cosML = new Float64Array(WMM_MAX_DEG + 1);
        var sinML = new Float64Array(WMM_MAX_DEG + 1);
        cosML[0] = 1.0;
        sinML[0] = 0.0;
        for (m = 1; m <= WMM_MAX_DEG; m++) {
            cosML[m] = cosML[m - 1] * Math.cos(lam) - sinML[m - 1] * Math.sin(lam);
            sinML[m] = sinML[m - 1] * Math.cos(lam) + cosML[m - 1] * Math.sin(lam);
        }

        // Sum spherical harmonic field in geocentric (X', Y', Z')
        var Xgc = 0.0;
        var Ygc = 0.0;
        var Zgc = 0.0;
        var ratio = WMM_RE_KM / r;
        var ratioPow = ratio * ratio; // (RE/r)^2; multiply by ratio each degree n -> (RE/r)^(n+2)

        for (n = 1; n <= WMM_MAX_DEG; n++) {
            ratioPow *= ratio;
            var sumX = 0.0;
            var sumY = 0.0;
            var sumZ = 0.0;
            for (m = 0; m <= n; m++) {
                var g = WMM_G[n][m] + dt * WMM_GT[n][m];
                var h = WMM_H[n][m] + dt * WMM_HT[n][m];
                var cTerm = g * cosML[m] + h * sinML[m];
                var sTerm = g * sinML[m] - h * cosML[m];
                sumX += cTerm * dP[n][m];
                sumY += m * sTerm * P[n][m];
                sumZ += cTerm * P[n][m];
            }
            Xgc -= ratioPow * sumX;
            Ygc += ratioPow * sumY;
            Zgc -= (n + 1) * ratioPow * sumZ;
        }
        Ygc /= cosPhiGc;

        // Rotate geocentric vector back to geodetic (X North, Y East, Z Down)
        var X = Xgc * cosPsi - Zgc * sinPsi;
        var Y = Ygc;
        var Z = Xgc * sinPsi + Zgc * cosPsi;

        var H = Math.hypot(X, Y);
        var F = Math.hypot(H, Z);
        var declination = Math.atan2(Y, X) * RAD2DEG;
        var inclination = Math.atan2(Z, H) * RAD2DEG;

        // NOAA official WMM compass reliability zones (blackout < 2000 nT, caution < 6000 nT)
        var compassReliability = H < 2000 ? 'blackout' : (H < 6000 ? 'caution' : 'good');

        return {
            declination: declination,
            inclination: inclination,
            horizontalNt: H,
            totalNt: F,
            xNt: X,
            yNt: Y,
            zNt: Z,
            fieldMicroTesla: F / 1000,
            compassReliability: compassReliability,
            decimalYear: decYear
        };
    }

    function trueToMagnetic(trueDeg, decl) {
        return ((trueDeg - decl) % 360 + 360) % 360;
    }

    function magneticToTrue(magDeg, decl) {
        return ((magDeg + decl) % 360 + 360) % 360;
    }

    // Saemundsson atmospheric refraction (Meeus Eq. 16.4, standard 1010 hPa, 10 C)
    function saemundssonRefractionDeg(altTrueDeg) {
        if (altTrueDeg <= -1.0) return 0;
        var R_arcmin = 1.02 / tanD(altTrueDeg + 10.3 / (altTrueDeg + 5.11)) + 0.0019279;
        return Math.max(0, R_arcmin / 60);
    }

    // Topocentric Sun position (Jean Meeus + Saemundsson refraction)
    function sunPosition(date, latDeg, lonDeg) {
        var d = (date instanceof Date) ? date : new Date(date);
        var sc = solarCoords(msToJd(d.getTime()));
        var H = normalizeSigned180(sc.gst + lonDeg - sc.ra);

        var sinAlt = sinD(latDeg) * sinD(sc.dec) + cosD(latDeg) * cosD(sc.dec) * cosD(H);
        var altTrue = asinD(sinAlt);
        var alt = altTrue + saemundssonRefractionDeg(altTrue);
        var az = normalizeDeg(atan2D(
            -sinD(H) * cosD(sc.dec),
            sinD(sc.dec) * cosD(latDeg) - cosD(sc.dec) * sinD(latDeg) * cosD(H)
        ));

        return {
            az: az,
            alt: alt,
            altTrue: altTrue,
            dec: sc.dec,
            ra: sc.ra,
            eotMin: sc.eotMin,
            distAu: sc.distAu
        };
    }

    // Topocentric Moon position (Meeus Ch. 47: 13 lon + 8 lat + distance + Ch. 40 horizontal parallax + Ch. 48 illumination)
    function moonPosition(date, latDeg, lonDeg) {
        var d = (date instanceof Date) ? date : new Date(date);
        var jdUT = msToJd(d.getTime());
        var sc = solarCoords(jdUT);
        var approxYear = 2000 + (jdUT - 2451545.0) / 365.25;
        var jdTT = jdUT + approxDeltaT(approxYear) / 86400;
        var T = (jdTT - 2451545.0) / 36525.0;
        var T2 = T * T;

        // Fundamental lunar arguments (Meeus Ch. 47)
        var Lp = normalizeDeg(218.3164477 + 481267.88123421 * T - 0.0015786 * T2);
        var D = normalizeDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T2);
        var M = normalizeDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T2);
        var Mp = normalizeDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T2);
        var F = normalizeDeg(93.2720950 + 483202.0175233 * T - 0.0036539 * T2);

        // 13 Principal Longitude terms (degrees)
        var dL = 6.288774 * sinD(Mp)
            + 1.274027 * sinD(2 * D - Mp)
            + 0.658314 * sinD(2 * D)
            + 0.213618 * sinD(2 * Mp)
            - 0.185116 * sinD(M)
            - 0.114332 * sinD(2 * F)
            + 0.058793 * sinD(2 * D - 2 * Mp)
            + 0.057066 * sinD(2 * D - M - Mp)
            + 0.053322 * sinD(2 * D + Mp)
            + 0.045758 * sinD(2 * D - M)
            - 0.040923 * sinD(M - Mp)
            - 0.034720 * sinD(D)
            - 0.030383 * sinD(M + Mp);

        // 8 Principal Latitude terms (degrees)
        var latMoon = 5.128122 * sinD(F)
            + 0.280602 * sinD(Mp + F)
            + 0.277693 * sinD(Mp - F)
            + 0.173237 * sinD(2 * D - F)
            + 0.055413 * sinD(2 * D - Mp + F)
            + 0.046271 * sinD(2 * D - Mp - F)
            + 0.032573 * sinD(2 * D + F)
            + 0.017198 * sinD(2 * Mp + F);

        // Principal Distance terms (km)
        var distKm = 385000.56
            - 20905.355 * cosD(Mp)
            - 3699.111 * cosD(2 * D - Mp)
            - 2955.968 * cosD(2 * D)
            - 569.925 * cosD(2 * Mp)
            + 246.158 * cosD(2 * Mp - 2 * D)
            - 204.586 * cosD(2 * D - M)
            - 170.733 * cosD(2 * D + Mp)
            - 152.138 * cosD(2 * D - M - Mp);

        var lonMoon = normalizeDeg(Lp + dL);
        var eps = sc.eps;

        // Ecliptic -> Geocentric Equatorial
        var sinDec = sinD(latMoon) * cosD(eps) + cosD(latMoon) * sinD(eps) * sinD(lonMoon);
        var decGeo = asinD(sinDec);
        var raGeo = normalizeDeg(atan2D(
            sinD(lonMoon) * cosD(eps) - tanD(latMoon) * sinD(eps),
            cosD(lonMoon)
        ));

        // Topocentric Horizontal Parallax Correction (Meeus Ch. 40)
        var sinPi = 6378.137 / distKm;
        var uRad = Math.atan((1 - WGS84_F) * tanD(latDeg));
        var rhoSin = (1 - WGS84_F) * Math.sin(uRad);
        var rhoCos = Math.cos(uRad);
        var Hgeo = normalizeSigned180(sc.gst + lonDeg - raGeo) * DEG2RAD;
        var decRad = decGeo * DEG2RAD;

        var dRaRad = Math.atan2(
            -rhoCos * sinPi * Math.sin(Hgeo),
            Math.cos(decRad) - rhoCos * sinPi * Math.cos(Hgeo)
        );
        var raTopo = normalizeDeg(raGeo + dRaRad * RAD2DEG);
        var decTopo = Math.atan2(
            (Math.sin(decRad) - rhoSin * sinPi) * Math.cos(dRaRad),
            Math.cos(decRad) - rhoCos * sinPi * Math.cos(Hgeo)
        ) * RAD2DEG;

        var Htopo = normalizeSigned180(sc.gst + lonDeg - raTopo);
        var altTrue = asinD(sinD(latDeg) * sinD(decTopo) + cosD(latDeg) * cosD(decTopo) * cosD(Htopo));
        var alt = altTrue + saemundssonRefractionDeg(altTrue);
        var az = normalizeDeg(atan2D(
            -sinD(Htopo) * cosD(decTopo),
            sinD(decTopo) * cosD(latDeg) - cosD(decTopo) * sinD(latDeg) * cosD(Htopo)
        ));

        // Illuminated Fraction (Meeus Ch. 48)
        var cosPsi = clamp(
            sinD(sc.dec) * sinD(decGeo) + cosD(sc.dec) * cosD(decGeo) * cosD(sc.ra - raGeo),
            -1, 1
        );
        var psiRad = Math.acos(cosPsi);
        var distSunKm = sc.distAu * AU_KM;
        var phaseAngle = Math.atan2(distSunKm * Math.sin(psiRad), distKm - distSunKm * Math.cos(psiRad));
        var illum = (1 + Math.cos(phaseAngle)) / 2;

        return {
            az: az,
            alt: alt,
            altTrue: altTrue,
            distKm: distKm,
            illum: illum,
            ra: raTopo,
            dec: decTopo
        };
    }

    // Qibla Shadow Time Solver (closed-form spherical trig + 3-iteration Newton refinement)
    function qiblaShadowTimes(localDate, latDeg, lonDeg, qiblaDeg, tzOrOpts) {
        var qAz = (typeof qiblaDeg === 'number' && isFinite(qiblaDeg))
            ? normalizeDeg(qiblaDeg)
            : computeQibla(latDeg, lonDeg).bearing;

        var tzName = null, tzHoursOpt = null;
        if (typeof tzOrOpts === 'string' && tzOrOpts) {
            tzName = tzOrOpts;
        } else if (typeof tzOrOpts === 'number' && isFinite(tzOrOpts)) {
            tzHoursOpt = tzOrOpts;
        } else if (tzOrOpts && typeof tzOrOpts === 'object') {
            if (typeof tzOrOpts.timeZone === 'string' && tzOrOpts.timeZone) tzName = tzOrOpts.timeZone;
            if (typeof tzOrOpts.tzHours === 'number' && isFinite(tzOrOpts.tzHours)) tzHoursOpt = tzOrOpts.tzHours;
        }

        var Y, M, D, tzEst;
        var isDateOnlyStr = typeof localDate === 'string' && localDate.indexOf('T') === -1 && /^(\d{4})-(\d{1,2})-(\d{1,2})$/.test(localDate.trim());
        if (isDateOnlyStr) {
            var mp = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(localDate.trim());
            Y = parseInt(mp[1], 10);
            M = parseInt(mp[2], 10);
            D = parseInt(mp[3], 10);
            if (tzHoursOpt !== null) {
                tzEst = tzHoursOpt;
            } else if (tzName) {
                var off0 = getIanaNoonOffsetHours(Y, M, D, tzName, lonDeg);
                tzEst = off0 !== null ? off0 : (lonDeg / 15);
            } else {
                tzEst = lonDeg / 15;
            }
        } else {
            var d = (localDate instanceof Date) ? localDate : (localDate ? new Date(localDate) : new Date());
            if (tzName) {
                var cd = getIanaCivilDate(d, tzName);
                if (cd) {
                    Y = cd.year; M = cd.month; D = cd.day;
                    var off1 = getIanaNoonOffsetHours(Y, M, D, tzName, lonDeg);
                    tzEst = off1 !== null ? off1 : (lonDeg / 15);
                }
            }
            if (Y === undefined) {
                tzEst = tzHoursOpt !== null ? tzHoursOpt : (lonDeg / 15);
                var sh = new Date(d.getTime() + tzEst * MS_PER_HOUR);
                Y = sh.getUTCFullYear();
                M = sh.getUTCMonth() + 1;
                D = sh.getUTCDate();
            }
        }

        var localMidnightUtc = Date.UTC(Y, M - 1, D, 0, 0, 0) - tzEst * MS_PER_HOUR;
        var ctx = buildSolarDayContext(Y, M, D, latDeg, lonDeg, tzEst);
        var transitMs = ctx.transitMs;
        var dec = ctx.decNoon;

        function solveForAzimuth(targetAz, modeLabel) {
            var A = normalizeDeg(targetAz);
            var u = -sinD(A) * sinD(latDeg);
            var v = cosD(A);
            var R = Math.hypot(u, v);
            if (R < 1e-12) return [];

            var rhs = (-sinD(A) * cosD(latDeg) * tanD(dec)) / R;
            if (Math.abs(rhs) > 1.0005) return [];
            var alpha0 = Math.atan2(v, u);
            var delta = Math.acos(clamp(rhs, -1, 1));
            var candidatesH = [
                normalizeSigned180((alpha0 + delta) * RAD2DEG),
                normalizeSigned180((alpha0 - delta) * RAD2DEG)
            ];

            var hits = [];
            for (var c = 0; c < candidatesH.length; c++) {
                var t = transitMs + (candidatesH[c] / 15) * MS_PER_HOUR;
                // 3-iteration Newton/secant refinement using exact sunPosition
                for (var it = 0; it < 4; it++) {
                    var s0 = sunPosition(new Date(t), latDeg, lonDeg);
                    var err = angleDiffDeg(A, s0.az);
                    if (Math.abs(err) < 0.0005) break;
                    var dtStep = 30000;
                    var sPlus = sunPosition(new Date(t + dtStep), latDeg, lonDeg);
                    var sMinus = sunPosition(new Date(t - dtStep), latDeg, lonDeg);
                    var dAzDt = angleDiffDeg(sMinus.az, sPlus.az) / (2 * dtStep);
                    if (Math.abs(dAzDt) < 1e-12) break;
                    var deltaT = clamp(-err / dAzDt, -15 * MS_PER_MIN, 15 * MS_PER_MIN);
                    t += deltaT;
                }
                var sf = sunPosition(new Date(t), latDeg, lonDeg);
                var tRounded = Math.round(t);
                if (
                    Math.abs(angleDiffDeg(A, sf.az)) < 0.1
                    && sf.alt > 0
                    && tRounded >= localMidnightUtc
                    && tRounded < localMidnightUtc + MS_PER_DAY
                ) {
                    var dup = false;
                    for (var h = 0; h < hits.length; h++) {
                        if (Math.abs(hits[h].timeMs - tRounded) < MS_PER_MIN) { dup = true; break; }
                    }
                    if (!dup) {
                        hits.push({
                            timeMs: tRounded,
                            date: new Date(tRounded),
                            az: sf.az,
                            alt: sf.alt,
                            mode: modeLabel
                        });
                    }
                }
            }
            hits.sort(function (a, b) { return a.timeMs - b.timeMs; });
            return hits;
        }

        var directList = solveForAzimuth(qAz, 'face_sun');
        var oppositeList = solveForAzimuth(normalizeDeg(qAz + 180), 'shadow_points_qibla');
        var events = directList.concat(oppositeList);
        events.sort(function (a, b) { return a.timeMs - b.timeMs; });

        return {
            qiblaDeg: qAz,
            direct: directList.length ? directList[0] : null,
            opposite: oppositeList.length ? oppositeList[0] : null,
            events: events
        };
    }

    // Annual Rasd al-Qibla (Solar Zenith over Kaaba & Kaaba Antipode)
    function getNextRasdAlQibla(nowDate) {
        var now = (nowDate instanceof Date) ? nowDate : (nowDate ? new Date(nowDate) : new Date());
        var nowMs = now.getTime();
        var baseYear = now.getUTCFullYear();

        var specs = [
            { name: 'Rasd al-Qibla (May)', type: 'direct', month: 5, day: 28, hour: 9, min: 18, description: 'Sun directly overhead the Kaaba (09:18 UTC / 12:18 Makkah). Face the Sun directly.' },
            { name: 'Rasd al-Qibla (July)', type: 'direct', month: 7, day: 15, hour: 9, min: 27, description: 'Sun directly overhead the Kaaba (09:27 UTC / 12:27 Makkah). Face the Sun directly.' },
            { name: 'Antipode Qibla Alignment (Jan)', type: 'antipode', month: 1, day: 12, hour: 21, min: 29, description: 'Sun directly overhead the Kaaba antipode (21:29 UTC). Shadows point toward Qibla.' },
            { name: 'Antipode Qibla Alignment (Nov)', type: 'antipode', month: 11, day: 28, hour: 21, min: 9, description: 'Sun directly overhead the Kaaba antipode (21:09 UTC). Shadows point toward Qibla.' }
        ];

        var upcoming = [];
        for (var yOff = 0; yOff <= 1; yOff++) {
            var y = baseYear + yOff;
            for (var i = 0; i < specs.length; i++) {
                var sp = specs[i];
                var tMs = Date.UTC(y, sp.month - 1, sp.day, sp.hour, sp.min, 0);
                if (tMs > nowMs) {
                    var diffMs = tMs - nowMs;
                    upcoming.push({
                        name: sp.name,
                        type: sp.type,
                        timeMs: tMs,
                        date: new Date(tMs),
                        utcIso: new Date(tMs).toISOString(),
                        daysUntil: diffMs / MS_PER_DAY,
                        hoursUntil: diffMs / MS_PER_HOUR,
                        description: sp.description
                    });
                }
            }
        }
        upcoming.sort(function (a, b) { return a.timeMs - b.timeMs; });

        var nextDirect = null;
        var nextAntipode = null;
        for (var j = 0; j < upcoming.length; j++) {
            if (!nextDirect && upcoming[j].type === 'direct') nextDirect = upcoming[j];
            if (!nextAntipode && upcoming[j].type === 'antipode') nextAntipode = upcoming[j];
            if (nextDirect && nextAntipode) break;
        }

        return {
            next: upcoming[0] || null,
            nextDirect: nextDirect,
            nextAntipode: nextAntipode,
            upcoming: upcoming.slice(0, 4)
        };
    }

    // =========================================================================
    // ENGINE 3: IN-FLIGHT PRAYER CROSSING SOLVER + HORIZON DIP + MIQAT DETECTOR
    // =========================================================================

    function horizonDipDeg(altMeters) {
        return 0.0347 * Math.sqrt(Math.max(0, altMeters || 0));
    }

    function horizonThresholdDeg(altMeters) {
        return -(0.833333 + horizonDipDeg(altMeters));
    }

    function geometricHorizonDipDeg(altMeters) {
        var h = Math.max(0, altMeters || 0);
        return Math.acos(EARTH_MEAN_RADIUS_M / (EARTH_MEAN_RADIUS_M + h)) * RAD2DEG;
    }

    // 3D Unit Sphere ECEF Vector helpers
    function latLonToUnit(latDeg, lonDeg) {
        var cLat = cosD(latDeg);
        return [cLat * cosD(lonDeg), cLat * sinD(lonDeg), sinD(latDeg)];
    }

    function unitToLatLon(u) {
        return {
            lat: asinD(clamp(u[2], -1, 1)),
            lon: atan2D(u[1], u[0])
        };
    }

    function dot3(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    function norm3(a) {
        return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    }

    function scale3(a, s) {
        return [a[0] * s, a[1] * s, a[2] * s];
    }

    function normalize3(a) {
        var n = norm3(a);
        return n > 1e-15 ? [a[0] / n, a[1] / n, a[2] / n] : [1, 0, 0];
    }

    var KAABA_UNIT = latLonToUnit(KAABA_LAT, KAABA_LON);

    // Fast exact spherical Qibla & distance for inner loops
    function fastQiblaAt(latDeg, lonDeg) {
        var dLon = normalizeSigned180(KAABA_LON - lonDeg) * DEG2RAD;
        var p1 = latDeg * DEG2RAD;
        var p2 = KAABA_LAT * DEG2RAD;
        var y = Math.sin(dLon) * Math.cos(p2);
        var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon);
        var qDeg = (Math.abs(x) < 1e-15 && Math.abs(y) < 1e-15) ? 0 : normalizeDeg(Math.atan2(y, x) * RAD2DEG);
        var u = latLonToUnit(latDeg, lonDeg);
        var distKm = Math.acos(clamp(dot3(u, KAABA_UNIT), -1, 1)) * EARTH_MEAN_RADIUS_KM;
        return { qiblaDeg: qDeg, distToKaabaKm: distKm };
    }

    function buildRoute(lat1, lon1, lat2, lon2) {
        var u1 = latLonToUnit(lat1, lon1);
        var u2 = latLonToUnit(lat2, lon2);
        var cosTheta = clamp(dot3(u1, u2), -1, 1);
        var theta = Math.acos(cosTheta);

        // Build orthonormal basis (u1, e2) in great-circle plane
        var w = [u2[0] - cosTheta * u1[0], u2[1] - cosTheta * u1[1], u2[2] - cosTheta * u1[2]];
        var wLen = norm3(w);
        var e2;
        if (wLen < 1e-12) {
            // Coincident or antipodal: pick orthogonal tangent
            var ref = Math.abs(u1[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
            var pr = dot3(ref, u1);
            e2 = normalize3([ref[0] - pr * u1[0], ref[1] - pr * u1[1], ref[2] - pr * u1[2]]);
        } else {
            e2 = scale3(w, 1 / wLen);
        }

        return {
            type: 'route',
            lat1: lat1,
            lon1: lon1,
            lat2: lat2,
            lon2: lon2,
            u1: u1,
            u2: u2,
            e2: e2,
            theta: theta,
            distKm: theta * EARTH_MEAN_RADIUS_KM
        };
    }

    function buildRayTrajectory(lat0, lon0, trackDeg, speedMps, horizonSec) {
        if (trackDeg === null || trackDeg === '' || !isFinite(trackDeg)) trackDeg = 0;
        else trackDeg = Number(trackDeg);
        if (typeof speedMps !== 'number' || !isFinite(speedMps) || speedMps <= 0) speedMps = 250;
        var spd = speedMps;
        var dur = (typeof horizonSec === 'number' && isFinite(horizonSec) && horizonSec > 0) ? horizonSec : 6 * 3600;
        var latC = clamp(lat0, -89.999, 89.999);
        var u0 = latLonToUnit(latC, lon0);
        var N = [-sinD(latC) * cosD(lon0), -sinD(latC) * sinD(lon0), cosD(latC)];
        var E = [-sinD(lon0), cosD(lon0), 0];
        var tr = trackDeg * DEG2RAD;
        var e2 = normalize3([
            Math.cos(tr) * N[0] + Math.sin(tr) * E[0],
            Math.cos(tr) * N[1] + Math.sin(tr) * E[1],
            Math.cos(tr) * N[2] + Math.sin(tr) * E[2]
        ]);
        var theta = (spd * dur) / EARTH_MEAN_RADIUS_M;
        var u2 = normalize3([
            Math.cos(theta) * u0[0] + Math.sin(theta) * e2[0],
            Math.cos(theta) * u0[1] + Math.sin(theta) * e2[1],
            Math.cos(theta) * u0[2] + Math.sin(theta) * e2[2]
        ]);
        var ll2 = unitToLatLon(u2);

        return {
            type: 'ray',
            lat1: lat0,
            lon1: lon0,
            lat2: ll2.lat,
            lon2: ll2.lon,
            u1: u0,
            u2: u2,
            e2: e2,
            theta: theta,
            distKm: (spd * dur) / 1000,
            trackDeg: normalizeDeg(trackDeg),
            speedMps: spd,
            horizonSec: dur
        };
    }

    function evalTrajectory(traj, f) {
        var angle = traj.theta * f;
        var cA = Math.cos(angle);
        var sA = Math.sin(angle);
        var u = normalize3([
            cA * traj.u1[0] + sA * traj.e2[0],
            cA * traj.u1[1] + sA * traj.e2[1],
            cA * traj.u1[2] + sA * traj.e2[2]
        ]);
        var ll = unitToLatLon(u);

        var trackDeg;
        if (traj.theta < 1e-12) {
            trackDeg = traj.trackDeg || 0;
        } else {
            var tVec = [
                -sA * traj.u1[0] + cA * traj.e2[0],
                -sA * traj.u1[1] + cA * traj.e2[1],
                -sA * traj.u1[2] + cA * traj.e2[2]
            ];
            var latC = clamp(ll.lat, -89.999, 89.999);
            var N = [-sinD(latC) * cosD(ll.lon), -sinD(latC) * sinD(ll.lon), cosD(latC)];
            var E = [-sinD(ll.lon), cosD(ll.lon), 0];
            trackDeg = normalizeDeg(atan2D(dot3(tVec, E), dot3(tVec, N)));
        }

        var q = fastQiblaAt(ll.lat, ll.lon);
        var qiblaRelDeg = normalizeDeg(q.qiblaDeg - trackDeg);

        return {
            f: f,
            u: u,
            lat: ll.lat,
            lon: ll.lon,
            trackDeg: trackDeg,
            qiblaDeg: q.qiblaDeg,
            qiblaRelDeg: qiblaRelDeg,
            distToKaabaKm: q.distToKaabaKm
        };
    }

    function reanchorWithGPS(preloadedRoute, gps, opts) {
        var o = opts || {};
        var nowMs = gps.timeMs || Date.now();
        var spd = (typeof gps.speedMps === 'number' && gps.speedMps > 20)
            ? gps.speedMps
            : (o.cruiseSpeedMps || 245);

        var uGps = latLonToUnit(gps.lat, gps.lon);
        var crossTrackKm = 0;
        var fProgress = 0;

        if (preloadedRoute && preloadedRoute.u1 && preloadedRoute.e2 && preloadedRoute.theta > 1e-9) {
            // Normal to great-circle plane: u1 x e2
            var u1 = preloadedRoute.u1;
            var e2 = preloadedRoute.e2;
            var normal = [
                u1[1] * e2[2] - u1[2] * e2[1],
                u1[2] * e2[0] - u1[0] * e2[2],
                u1[0] * e2[1] - u1[1] * e2[0]
            ];
            crossTrackKm = Math.abs(Math.asin(clamp(dot3(uGps, normal), -1, 1))) * EARTH_MEAN_RADIUS_KM;
            var alongAngle = Math.atan2(dot3(uGps, e2), dot3(uGps, u1));
            fProgress = clamp(alongAngle / preloadedRoute.theta, 0, 1);
        }

        var newTraj;
        if (preloadedRoute && typeof preloadedRoute.lat2 === 'number' && !o.useRay) {
            newTraj = buildRoute(gps.lat, gps.lon, preloadedRoute.lat2, preloadedRoute.lon2);
        } else {
            var hdg = (typeof gps.heading === 'number' && isFinite(gps.heading)) ? gps.heading : 0;
            newTraj = buildRayTrajectory(gps.lat, gps.lon, hdg, spd, o.horizonSec || 6 * 3600);
        }

        var remSec = (newTraj.distKm * 1000) / spd;
        var tEnd = o.tEnd ? ((o.tEnd instanceof Date) ? o.tEnd.getTime() : Number(o.tEnd)) : Math.round(nowMs + remSec * 1000);

        return {
            trajectory: newTraj,
            tStart: nowMs,
            tEnd: tEnd,
            liveAltM: typeof gps.altM === 'number' ? gps.altM : null,
            crossTrackKm: crossTrackKm,
            remainingKm: newTraj.distKm,
            progress: fProgress
        };
    }

    // 20-min climb / cruise / 25-min descent flight altitude profile
    function altitudeAt(frac, durationSec, opts) {
        var o = opts || {};
        var cruise = (typeof o.cruiseAltM === 'number' && isFinite(o.cruiseAltM)) ? o.cruiseAltM : 10668;
        if (o.constantAlt) {
            return (typeof o.liveAltM === 'number' && isFinite(o.liveAltM)) ? o.liveAltM : cruise;
        }
        var dur = Math.max(60, durationSec || 3600);
        var f = clamp(frac, 0, 1);
        var tSec = f * dur;
        var climbSec = Math.min(20 * 60, dur * 0.35);
        var descentSec = Math.min(25 * 60, dur * 0.40);
        var startAlt = (typeof o.liveAltM === 'number' && isFinite(o.liveAltM)) ? o.liveAltM : (o.originAltM || 0);
        var endAlt = o.destAltM || 0;

        if (tSec < climbSec && startAlt < cruise) {
            var u = tSec / climbSec;
            return startAlt + (cruise - startAlt) * u;
        }
        var remSec = dur - tSec;
        if (remSec < descentSec) {
            var v = remSec / descentSec;
            return endAlt + (cruise - endAlt) * v;
        }
        return cruise;
    }

    // Cabin Qibla / Sun relative sector & clock-face callout (English + Urdu)
    function getCabinQiblaCallout(qiblaDeg, trackDeg) {
        var relDeg = normalizeDeg(qiblaDeg - trackDeg);
        var clockHour = Math.round(relDeg / 30) % 12;
        if (clockHour === 0) clockHour = 12;
        var clockLabel = clockHour + " o'clock";

        var side, sectorEn, sectorUr;
        if (relDeg >= 337.5 || relDeg < 22.5) {
            side = 'ahead';
            sectorEn = 'Straight Ahead (Cockpit)';
            sectorUr = '\u0628\u0627\u0644\u06a9\u0644 \u0633\u0627\u0645\u0646\u06d2 (\u0627\u06af\u0644\u06d2 \u062d\u0635\u06d2 \u06a9\u06cc \u0637\u0631\u0641)';
        } else if (relDeg < 67.5) {
            side = 'front-right';
            sectorEn = 'Front Right Window';
            sectorUr = '\u0633\u0627\u0645\u0646\u06d2 \u062f\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        } else if (relDeg < 112.5) {
            side = 'right';
            sectorEn = 'Right Window';
            sectorUr = '\u062f\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        } else if (relDeg < 157.5) {
            side = 'rear-right';
            sectorEn = 'Rear Right Window';
            sectorUr = '\u067e\u06cc\u0686\u06be\u06d2 \u062f\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        } else if (relDeg < 202.5) {
            side = 'behind';
            sectorEn = 'Straight Behind (Tail)';
            sectorUr = '\u0628\u0627\u0644\u06a9\u0644 \u067e\u06cc\u0686\u06be\u06d2 (\u062c\u06c1\u0627\u0632 \u06a9\u06d2 \u067e\u0686\u06be\u0644\u06d2 \u062d\u0635\u06d2 \u06a9\u06cc \u0637\u0631\u0641)';
        } else if (relDeg < 247.5) {
            side = 'rear-left';
            sectorEn = 'Rear Left Window';
            sectorUr = '\u067e\u06cc\u0686\u06be\u06d2 \u0628\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        } else if (relDeg < 292.5) {
            side = 'left';
            sectorEn = 'Left Window';
            sectorUr = '\u0628\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        } else {
            side = 'front-left';
            sectorEn = 'Front Left Window';
            sectorUr = '\u0633\u0627\u0645\u0646\u06d2 \u0628\u0627\u0626\u06cc\u06ba \u06a9\u06be\u0691\u06a9\u06cc \u06a9\u06cc \u0637\u0631\u0641';
        }

        return {
            relDeg: relDeg,
            clockHour: clockHour,
            clockLabel: clockLabel,
            sectorEn: sectorEn,
            sectorUr: sectorUr,
            side: side
        };
    }

    // -------------------------------------------------------------------------
    // 5 Classical Miqat Boundary Arcs & Crossing Detector
    // -------------------------------------------------------------------------
    var MIQATS = [
        {
            id: 'dhul_hulayfah',
            name: 'Dhul Hulayfah (Abyar Ali)',
            nameAr: '\u0630\u064f\u0648 \u0627\u0644\u0652\u062d\u064f\u0644\u064e\u06cc\u0652\u0641\u064e\u0629\u0650 (\u0623\u064e\u0628\u0652\u06cc\u064e\u0627\u0631\u064f \u0639\u064e\u0644\u0650\u06cc\u0651\u064d)',
            nameUr: '\u0630\u0648\u0627\u0644\u062d\u0644\u06cc\u0641\u06c1 (\u0627\u0628\u06cc\u0627\u0631 \u0639\u0644\u06cc)',
            lat: 24.4139,
            lon: 39.5430,
            sectorStart: 348,
            sectorEnd: 5,
            radiusKm: 334.0
        },
        {
            id: 'dhat_irq',
            name: 'Dhat Irq',
            nameAr: '\u0630\u064e\u0627\u062a\u064f \u0639\u0650\u0631\u0652\u0642\u064d',
            nameUr: '\u0630\u0627\u062a \u0639\u0631\u0642',
            lat: 21.9306,
            lon: 40.4267,
            sectorStart: 5,
            sectorEnd: 50,
            radiusKm: 84.0
        },
        {
            id: 'qarn_al_manazil',
            name: 'Qarn al-Manazil (Al-Sail al-Kabir)',
            nameAr: '\u0642\u064e\u0631\u0652\u0646\u064f \u0627\u0644\u0652\u0645\u064e\u0646\u064e\u0627\u0632\u0650\u0644\u0650 (\u0627\u0644\u0633\u0651\u064e\u06cc\u0652\u0644\u064f \u0627\u0644\u0652\u0643\u064e\u0628\u0650\u06cc\u0652\u0631\u064f)',
            nameUr: '\u0642\u0631\u0646 \u0627\u0644\u0645\u0646\u0627\u0632\u0644 (\u0627\u0644\u0633\u06cc\u0644 \u0627\u0644\u06a9\u0628\u06cc\u0631)',
            lat: 21.6331,
            lon: 40.4272,
            sectorStart: 50,
            sectorEnd: 90,
            radiusKm: 67.0
        },
        {
            id: 'yalamlam',
            name: 'Yalamlam (Al-Sadiyyah)',
            nameAr: '\u06cc\u064e\u0644\u064e\u0645\u0652\u0644\u064e\u0645\u064f (\u0627\u0644\u0633\u0651\u064e\u0639\u0652\u062f\u0650\u06cc\u0651\u064e\u0629\u064f)',
            nameUr: '\u06cc\u0644\u0645\u0644\u0645 (\u0627\u0644\u0633\u0639\u062f\u06cc\u06c1)',
            lat: 20.5175,
            lon: 39.8589,
            sectorStart: 90,
            sectorEnd: 245,
            radiusKm: 101.0
        },
        {
            id: 'al_juhfah',
            name: 'Al-Juhfah (Rabigh)',
            nameAr: '\u0627\u0644\u0652\u062c\u064f\u062d\u0652\u0641\u064e\u0629\u064f (\u0631\u064e\u0627\u0628\u0650\u063a\u064f)',
            nameUr: '\u0627\u0644\u062c\u062d\u0641\u06c1 (\u0631\u0627\u0628\u063a)',
            lat: 22.7078,
            lon: 39.1469,
            sectorStart: 245,
            sectorEnd: 348,
            radiusKm: 159.0
        }
    ];

    function bearingFromKaaba(latDeg, lonDeg) {
        var dLon = normalizeSigned180(lonDeg - KAABA_LON) * DEG2RAD;
        var p1 = KAABA_LAT * DEG2RAD;
        var p2 = latDeg * DEG2RAD;
        var y = Math.sin(dLon) * Math.cos(p2);
        var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon);
        return normalizeDeg(Math.atan2(y, x) * RAD2DEG);
    }

    function miqatForAzimuthFromKaaba(az) {
        var a = normalizeDeg(az);
        for (var i = 0; i < MIQATS.length; i++) {
            var m = MIQATS[i];
            if (m.sectorStart > m.sectorEnd) {
                if (a >= m.sectorStart || a < m.sectorEnd) return m;
            } else {
                if (a >= m.sectorStart && a < m.sectorEnd) return m;
            }
        }
        return MIQATS[4]; // Al-Juhfah fallback
    }

    function detectMiqatCrossing(traj, tStart, tEnd, destIata) {
        if (!traj || !(tEnd > tStart)) return null;
        var code = destIata ? String(destIata).trim().toUpperCase() : '';
        // Only Makkah-bound gateways (Jeddah / Taif) require in-flight Ihram.
        // Madinah (MED) arrivals and non-Hajj overflights do NOT emit an in-flight Miqat alert.
        if (code && code !== 'JED' && code !== 'TIF') return null;
        var isHajjDest = (code === 'JED' || code === 'TIF');

        // Scan trajectory at 240 steps to find minimum distance to Kaaba & inbound approach
        var steps = 240;
        var minDist = Infinity;
        var minIdx = 0;
        var pts = new Array(steps + 1);
        for (var i = 0; i <= steps; i++) {
            var f = i / steps;
            var pos = evalTrajectory(traj, f);
            pts[i] = { f: f, pos: pos, distKm: pos.distToKaabaKm };
            if (pos.distToKaabaKm < minDist) {
                minDist = pos.distToKaabaKm;
                minIdx = i;
            }
        }

        // If no IATA code was provided, require landing near Makkah (<= 100 km, e.g. JED/TIF)
        if (!isHajjDest && pts[steps].distKm > 100) return null;

        // If departing outward or stationary inside Makkah/Jeddah/Taif, do not emit inbound Miqat
        if (pts[0].distKm < 120 && pts[0].distKm <= pts[steps].distKm + 1) {
            return null;
        }

        // Select classical Miqat corridor from far-field inbound approach bearing from Kaaba
        // (~500 km out, or origin if origin is closer than 500 km like MED), avoiding Jeddah's 74 km NW offset skew.
        var farPt = pts[0];
        if (pts[0].distKm > 500) {
            for (var k = 1; k <= minIdx; k++) {
                if (pts[k].distKm <= 500) {
                    farPt = pts[k];
                    break;
                }
            }
        }
        var approachAz = bearingFromKaaba(farPt.pos.lat, farPt.pos.lon);
        var chosenMiqat = miqatForAzimuthFromKaaba(approachAz);
        var targetR = chosenMiqat.radiusKm;

        // 1. Primary: find exact inbound crossing of chosen Miqat parallel circle (Muhadhat)
        var crossIdx = -1;
        for (var j = 1; j <= steps; j++) {
            var pA = pts[j - 1];
            var pB = pts[j];
            if (pB.distKm < pA.distKm && pA.distKm > targetR && pB.distKm <= targetR) {
                crossIdx = j;
                break;
            }
        }

        var crossFrac;
        if (crossIdx !== -1) {
            var lo = pts[crossIdx - 1].f;
            var hi = pts[crossIdx].f;
            for (var it = 0; it < 14; it++) {
                var mid = 0.5 * (lo + hi);
                var pMid = evalTrajectory(traj, mid);
                if (pMid.distToKaabaKm > targetR) lo = mid;
                else hi = mid;
            }
            crossFrac = 0.5 * (lo + hi);
        } else {
            // 2. Fallback Muhadhat (abeam / closest approach to chosen Miqat point)
            var mqUnit = latLonToUnit(chosenMiqat.lat, chosenMiqat.lon);
            var bestD = Infinity;
            var bestF = pts[minIdx].f;
            var scanStart = Math.max(0, minIdx - 40);
            var scanEnd = Math.min(steps, minIdx + 10);
            for (var s = scanStart; s <= scanEnd; s++) {
                var dMq = Math.acos(clamp(dot3(pts[s].pos.u, mqUnit), -1, 1));
                if (dMq < bestD) {
                    bestD = dMq;
                    bestF = pts[s].f;
                }
            }
            var aF = Math.max(0, bestF - 1 / steps);
            var bF = Math.min(1, bestF + 1 / steps);
            for (var g = 0; g < 12; g++) {
                var f1 = aF + 0.381966 * (bF - aF);
                var f2 = bF - 0.381966 * (bF - aF);
                var d1 = Math.acos(clamp(dot3(evalTrajectory(traj, f1).u, mqUnit), -1, 1));
                var d2 = Math.acos(clamp(dot3(evalTrajectory(traj, f2).u, mqUnit), -1, 1));
                if (d1 < d2) bF = f2;
                else aF = f1;
            }
            crossFrac = 0.5 * (aF + bF);
        }

        var crossPos = evalTrajectory(traj, crossFrac);
        var crossingMs = Math.round(tStart + crossFrac * (tEnd - tStart));

        return {
            id: chosenMiqat.id,
            name: chosenMiqat.name,
            nameAr: chosenMiqat.nameAr,
            nameUr: chosenMiqat.nameUr,
            crossingMs: crossingMs,
            ihramByMs: crossingMs - 30 * MS_PER_MIN,
            lat: crossPos.lat,
            lon: crossPos.lon,
            frac: crossFrac,
            distToKaabaKm: crossPos.distToKaabaKm,
            azimuthFromKaaba: bearingFromKaaba(crossPos.lat, crossPos.lon),
            approachAzimuthFromKaaba: approachAz,
            destIata: code || null
        };
    }

    // Subsolar vector & aircraft-relative solar telemetry at timestamp tMs
    function evalSunAtPosition(tMs, pos, horizonEl) {
        var sc = solarCoords(msToJd(tMs));
        var subSolarLon = normalizeSigned180(sc.ra - sc.gst);
        var sunVec = latLonToUnit(sc.dec, subSolarLon);
        var sinEl = clamp(dot3(pos.u, sunVec), -1, 1);
        var elDeg = Math.asin(sinEl) * RAD2DEG;
        var H = normalizeSigned180(pos.lon - subSolarLon);
        var lstHours = (((12 + H / 15) % 24) + 24) % 24;

        var sunAzDeg = normalizeDeg(atan2D(
            -sinD(H) * cosD(sc.dec),
            sinD(sc.dec) * cosD(pos.lat) - cosD(sc.dec) * sinD(pos.lat) * cosD(H)
        ));
        var sunRelDeg = normalizeDeg(sunAzDeg - pos.trackDeg);
        var sunWindowSide;
        if (elDeg < horizonEl) {
            sunWindowSide = 'night';
        } else if (sunRelDeg >= 20 && sunRelDeg <= 160) {
            sunWindowSide = 'right';
        } else if (sunRelDeg >= 200 && sunRelDeg <= 340) {
            sunWindowSide = 'left';
        } else if (sunRelDeg < 20 || sunRelDeg > 340) {
            sunWindowSide = 'ahead';
        } else {
            sunWindowSide = 'behind';
        }

        return {
            elDeg: elDeg,
            dec: sc.dec,
            H: H,
            sunAzDeg: sunAzDeg,
            sunRelDeg: sunRelDeg,
            sunWindowSide: sunWindowSide,
            cabinSector: getCabinQiblaCallout(sunAzDeg, pos.trackDeg),
            lstHours: lstHours,
            lstFormatted: formatHoursHHMM(lstHours)
        };
    }

    function solveInFlightPrayers(opts) {
        var o = opts || {};
        var traj = o.trajectory;
        if (!traj && o.origin && o.dest) {
            traj = buildRoute(o.origin.lat, o.origin.lon, o.dest.lat, o.dest.lon);
        }
        if (!traj) {
            throw new Error('solveInFlightPrayers requires trajectory or origin+dest');
        }

        var tStart = (o.tStart instanceof Date) ? o.tStart.getTime() : (typeof o.tStart === 'string' ? Date.parse(o.tStart) : Number(o.tStart));
        var tEnd = (o.tEnd instanceof Date) ? o.tEnd.getTime() : (typeof o.tEnd === 'string' ? Date.parse(o.tEnd) : Number(o.tEnd));
        if (!(tEnd > tStart)) {
            throw new Error('solveInFlightPrayers requires tEnd > tStart');
        }

        var durationMs = tEnd - tStart;
        var durationSec = durationMs / 1000;
        var method = resolveMethod(o.methodId || o.method || 'MWL');
        var madhabRaw = (o.madhab || 'hanafi').toLowerCase();
        var isShafi = madhabRaw === 'shafi' || madhabRaw === 'shafii' || madhabRaw === 'standard' || madhabRaw === 'maliki' || madhabRaw === 'hanbali';
        var madhab = isShafi ? 'shafi' : 'hanafi';
        var shadowFactor = isShafi ? 1 : 2;
        var useAltHorizon = o.useAltitudeHorizon !== false;
        var twilightDipFactor = (typeof o.twilightDipFactor === 'number' && isFinite(o.twilightDipFactor))
            ? clamp(o.twilightDipFactor, 0, 1)
            : 0;
        var userOffsets = o.userOffsets || {};
        var highLatRule = normalizeHighLatRule(o.highLatRule, 60);

        function evalState(tMs) {
            var f = (tMs - tStart) / durationMs;
            var pos = evalTrajectory(traj, f);
            var altM = altitudeAt(f, durationSec, o);
            var dipDeg = useAltHorizon ? horizonDipDeg(altM) : 0;
            var horizonEl = useAltHorizon ? horizonThresholdDeg(altM) : -0.833333;
            var groundHorizonEl = -0.833333;
            var fajrEl = -(method.fajrAngle + twilightDipFactor * dipDeg);
            var ishaEl = method.ishaAngle != null ? -(method.ishaAngle + twilightDipFactor * dipDeg) : null;
            var maghribEl = method.maghribAngle != null
                ? Math.min(horizonEl, -(method.maghribAngle + twilightDipFactor * dipDeg))
                : horizonEl;
            var sun = evalSunAtPosition(tMs, pos, horizonEl);

            var zNoon = Math.abs(pos.lat - sun.dec);
            var asrEl = null;
            if (zNoon < 89.999) {
                var cotAsr = shadowFactor + tanD(zNoon);
                if (isFinite(cotAsr) && cotAsr > 0) {
                    asrEl = Math.atan(1 / cotAsr) * RAD2DEG;
                }
            }

            return {
                tMs: tMs,
                f: f,
                pos: pos,
                altM: altM,
                dipDeg: dipDeg,
                horizonEl: horizonEl,
                groundHorizonEl: groundHorizonEl,
                fajrEl: fajrEl,
                ishaEl: ishaEl,
                maghribEl: maghribEl,
                asrEl: asrEl,
                sun: sun
            };
        }

        // 12-iteration bisection (< 0.03s precision from 2-min bracket, < 0.003s from 10s bracket)
        function bisectCrossing(tA, tB, evalFn) {
            var lo = tA, hi = tB;
            var vLo = evalFn(lo);
            for (var it = 0; it < 12; it++) {
                var mid = 0.5 * (lo + hi);
                var vMid = evalFn(mid);
                if ((vLo <= 0 && vMid <= 0) || (vLo > 0 && vMid > 0)) {
                    lo = mid;
                    vLo = vMid;
                } else {
                    hi = mid;
                }
            }
            return Math.round(0.5 * (lo + hi));
        }

        // Build coarse 2-minute sample grid + adaptive 10-second polar sub-stepping (|lat| > 85 or |dH| > 20 deg)
        var coarseStep = 120000;
        var subStep = 10000;
        var rawTimes = [];
        for (var t = tStart; t < tEnd; t += coarseStep) rawTimes.push(t);
        rawTimes.push(tEnd);

        var samples = [];
        var prevCoarse = evalState(rawTimes[0]);
        samples.push(prevCoarse);

        for (var i = 1; i < rawTimes.length; i++) {
            var nextCoarse = evalState(rawTimes[i]);
            var dHCoarse = Math.abs(angleDiffDeg(prevCoarse.sun.H, nextCoarse.sun.H));
            if (Math.abs(prevCoarse.pos.lat) > 85 || Math.abs(nextCoarse.pos.lat) > 85 || dHCoarse > 20) {
                for (var ts = prevCoarse.tMs + subStep; ts < nextCoarse.tMs; ts += subStep) {
                    samples.push(evalState(ts));
                }
            }
            samples.push(nextCoarse);
            prevCoarse = nextCoarse;
        }

        // Pre-scan ground-horizon (alt = 0) sunrise & sunset crossings for exact altitude comparison
        var groundCrossings = { sunrise: [], maghrib: [] };
        for (var gi = 1; gi < samples.length; gi++) {
            var gA = samples[gi - 1];
            var gB = samples[gi];
            var dGA = gA.sun.elDeg - gA.groundHorizonEl;
            var dGB = gB.sun.elDeg - gB.groundHorizonEl;
            if (dGA <= 0 && dGB > 0) {
                groundCrossings.sunrise.push(bisectCrossing(gA.tMs, gB.tMs, function (tm) {
                    var st = evalState(tm);
                    return st.sun.elDeg - st.groundHorizonEl;
                }));
            } else if (dGA >= 0 && dGB < 0) {
                groundCrossings.maghrib.push(bisectCrossing(gA.tMs, gB.tMs, function (tm) {
                    var st = evalState(tm);
                    return st.sun.elDeg - st.groundHorizonEl;
                }));
            }
        }

        // Helper to find ground-horizon crossing time (even if slightly outside flight window due to climb/descent)
        function findGroundHorizonTime(tCross, isRising) {
            var list = isRising ? groundCrossings.sunrise : groundCrossings.maghrib;
            var best = null;
            var bestDiff = Infinity;
            for (var k = 0; k < list.length; k++) {
                var diff = Math.abs(list[k] - tCross);
                if (diff < bestDiff && diff <= 60 * MS_PER_MIN) {
                    bestDiff = diff;
                    best = list[k];
                }
            }
            if (best !== null) return best;

            // Search +/- 45 min around crossing at aircraft's crossing position (stationary ground reference)
            var stC = evalState(tCross);
            var stepMs = 60000;
            var prevT = tCross - 45 * MS_PER_MIN;
            var prevV = evalSunAtPosition(prevT, stC.pos, -0.833333).elDeg - (-0.833333);
            for (var tt = prevT + stepMs; tt <= tCross + 45 * MS_PER_MIN; tt += stepMs) {
                var curV = evalSunAtPosition(tt, stC.pos, -0.833333).elDeg - (-0.833333);
                if ((isRising && prevV <= 0 && curV > 0) || (!isRising && prevV >= 0 && curV < 0)) {
                    return bisectCrossing(tt - stepMs, tt, function (tm) {
                        return evalSunAtPosition(tm, stC.pos, -0.833333).elDeg - (-0.833333);
                    });
                }
                prevV = curV;
            }
            return null;
        }

        function buildEvent(prayer, rawTimeMs, extra) {
            var offsetMin = clampUserOffset(userOffsets[prayer]);
            var adjTimeMs = Math.round(rawTimeMs + offsetMin * MS_PER_MIN);
            var st = evalState(clamp(rawTimeMs, tStart, tEnd));
            var ev = {
                prayer: prayer,
                timeMs: adjTimeMs,
                astroTimeMs: Math.round(rawTimeMs),
                date: new Date(adjTimeMs),
                frac: clamp((adjTimeMs - tStart) / durationMs, 0, 1),
                lat: st.pos.lat,
                lon: st.pos.lon,
                altM: st.altM,
                trackDeg: st.pos.trackDeg,
                qiblaDeg: st.pos.qiblaDeg,
                qiblaRelDeg: st.pos.qiblaRelDeg,
                cabinQibla: getCabinQiblaCallout(st.pos.qiblaDeg, st.pos.trackDeg),
                sunAzDeg: st.sun.sunAzDeg,
                sunElDeg: st.sun.elDeg,
                sunRelDeg: st.sun.sunRelDeg,
                sunWindowSide: st.sun.sunWindowSide,
                cabinSector: st.sun.cabinSector,
                lstHours: st.sun.lstHours,
                lstFormatted: st.sun.lstFormatted,
                fallback: null,
                anomaly: null
            };
            if (extra) {
                for (var ek in extra) {
                    if (Object.prototype.hasOwnProperty.call(extra, ek)) ev[ek] = extra[ek];
                }
            }
            return ev;
        }

        // Main crossing scan
        var events = [];
        var anomalies = [];
        var rhoSum = 0, rhoCount = 0, rhoMin = Infinity, rhoMax = -Infinity;
        var maxAbsLat = 0;
        var stallStartMs = null;
        var horizonStalls = [];

        for (var idx = 1; idx < samples.length; idx++) {
            var sA = samples[idx - 1];
            var sB = samples[idx];
            var dtHrs = (sB.tMs - sA.tMs) / MS_PER_HOUR;
            var dH = angleDiffDeg(sA.sun.H, sB.sun.H);
            var rho = dtHrs > 0 ? (dH / dtHrs) / 15 : 1;
            rhoSum += rho;
            rhoCount += 1;
            if (rho < rhoMin) rhoMin = rho;
            if (rho > rhoMax) rhoMax = rho;
            if (Math.abs(sA.pos.lat) > maxAbsLat) maxAbsLat = Math.abs(sA.pos.lat);
            if (Math.abs(sB.pos.lat) > maxAbsLat) maxAbsLat = Math.abs(sB.pos.lat);

            // Horizon stall tracking (Sun within +/- 1.5 deg of horizon for >= 20 min)
            var nearHorizon = Math.abs(sB.sun.elDeg - sB.horizonEl) <= 1.5;
            if (nearHorizon && stallStartMs === null) {
                stallStartMs = sA.tMs;
            } else if (!nearHorizon && stallStartMs !== null) {
                if (sA.tMs - stallStartMs >= 20 * MS_PER_MIN) {
                    horizonStalls.push({
                        startMs: stallStartMs,
                        endMs: sA.tMs,
                        durationMin: (sA.tMs - stallStartMs) / MS_PER_MIN
                    });
                }
                stallStartMs = null;
            }

            // 1. FAJR (elDeg rises across fajrEl)
            var fA = sA.sun.elDeg - sA.fajrEl;
            var fB = sB.sun.elDeg - sB.fajrEl;
            if (fA <= 0 && fB > 0) {
                var tFajr = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                    var st = evalState(tm);
                    return st.sun.elDeg - st.fajrEl;
                });
                events.push(buildEvent('fajr', tFajr, { rho: rho }));
            }

            // 2. SUNRISE (elDeg rises across horizonEl) + Westbound sun_reemerged_west anomaly
            var srA = sA.sun.elDeg - sA.horizonEl;
            var srB = sB.sun.elDeg - sB.horizonEl;
            if (srA <= 0 && srB > 0) {
                var tSr = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                    var st = evalState(tm);
                    return st.sun.elDeg - st.horizonEl;
                });
                var stSr = evalState(tSr);
                var gSrMs = findGroundHorizonTime(tSr, true);
                var altShiftSr = gSrMs !== null ? (tSr - gSrMs) / MS_PER_MIN : null;
                var isWestReemerge = stSr.sun.H > 15;
                if (isWestReemerge) {
                    anomalies.push({
                        type: 'sun_reemerged_west',
                        timeMs: tSr,
                        lat: stSr.pos.lat,
                        lon: stSr.pos.lon,
                        detail: 'Westbound aircraft outpaced Earth rotation; Sun re-emerged above western horizon.'
                    });
                }
                events.push(buildEvent('sunrise', tSr, {
                    rho: rho,
                    groundTimeMs: gSrMs,
                    altShiftMin: altShiftSr,
                    anomaly: isWestReemerge ? 'sun_reemerged_west' : null
                }));
            }

            // 3. DHUHR (solar hour angle H crosses 0 deg) + Westbound retrograde_zawal anomaly
            if (Math.abs(sA.sun.H) < 90 && Math.abs(sB.sun.H) < 90) {
                if (sA.sun.H <= 0 && sB.sun.H > 0) {
                    var tDhuhr = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                        return evalState(tm).sun.H;
                    });
                    events.push(buildEvent('dhuhr', tDhuhr, { rho: rho }));
                } else if (sA.sun.H > 0 && sB.sun.H <= 0) {
                    var tRetro = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                        return -evalState(tm).sun.H;
                    });
                    var stRetro = evalState(tRetro);
                    anomalies.push({
                        type: 'retrograde_zawal',
                        timeMs: tRetro,
                        lat: stRetro.pos.lat,
                        lon: stRetro.pos.lon,
                        detail: 'Westbound aircraft crossed solar meridian from afternoon back into morning.'
                    });
                    events.push(buildEvent('dhuhr', tRetro, {
                        rho: rho,
                        anomaly: 'retrograde_zawal'
                    }));
                }
            }

            // 4. ASR (afternoon H > 0, elDeg falls across asrEl, guarded against polar winter zNoon >= 90)
            if (sA.asrEl !== null && sB.asrEl !== null && (sA.sun.H > 0 || sB.sun.H > 0)) {
                var aA = sA.sun.elDeg - sA.asrEl;
                var aB = sB.sun.elDeg - sB.asrEl;
                if (aA >= 0 && aB < 0 && sB.sun.H > 0) {
                    var tAsr = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                        var st = evalState(tm);
                        return st.asrEl !== null ? (st.sun.elDeg - st.asrEl) : -1;
                    });
                    events.push(buildEvent('asr', tAsr, { rho: rho }));
                }
            }

            // 5. MAGHRIB (elDeg falls across maghribEl) + ground comparison
            var mgA = sA.sun.elDeg - sA.maghribEl;
            var mgB = sB.sun.elDeg - sB.maghribEl;
            if (mgA >= 0 && mgB < 0) {
                var tMg = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                    var st = evalState(tm);
                    return st.sun.elDeg - st.maghribEl;
                });
                var gMgMs = findGroundHorizonTime(tMg, false);
                var altShiftMg = gMgMs !== null ? (tMg - gMgMs) / MS_PER_MIN : null;
                events.push(buildEvent('maghrib', tMg, {
                    rho: rho,
                    groundTimeMs: gMgMs,
                    altShiftMin: altShiftMg
                }));

                // Fixed-interval Isha (UmmAlQura / Qatar)
                if (method.ishaInterval != null) {
                    var mgDate = new Date(tMg);
                    var isRam = method.ramadanIshaInterval != null
                        ? (typeof o.isRamadan === 'boolean' ? o.isRamadan : isRamadanDate(mgDate.getUTCFullYear(), mgDate.getUTCMonth() + 1, mgDate.getUTCDate()))
                        : false;
                    var intervalMin = (method.ramadanIshaInterval != null && isRam) ? method.ramadanIshaInterval : method.ishaInterval;
                    var tIshaInt = tMg + intervalMin * MS_PER_MIN;
                    if (tIshaInt <= tEnd) {
                        events.push(buildEvent('isha', tIshaInt, { rho: rho, intervalMin: intervalMin }));
                    }
                }
            }

            // 6. ISHA (angle-based: elDeg falls across ishaEl) + Westbound evening_twilight_returned anomaly
            if (sA.ishaEl !== null && sB.ishaEl !== null) {
                var isA = sA.sun.elDeg - sA.ishaEl;
                var isB = sB.sun.elDeg - sB.ishaEl;
                if (isA >= 0 && isB < 0) {
                    var tIs = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                        var st = evalState(tm);
                        return st.sun.elDeg - st.ishaEl;
                    });
                    events.push(buildEvent('isha', tIs, { rho: rho }));
                } else if (isA < 0 && isB >= 0 && sB.sun.H > 15) {
                    var tTwRet = bisectCrossing(sA.tMs, sB.tMs, function (tm) {
                        var st = evalState(tm);
                        return st.sun.elDeg - st.ishaEl;
                    });
                    var stTw = evalState(tTwRet);
                    anomalies.push({
                        type: 'evening_twilight_returned',
                        timeMs: tTwRet,
                        lat: stTw.pos.lat,
                        lon: stTw.pos.lon,
                        detail: 'Westbound aircraft caught back up to evening twilight after Isha.'
                    });
                }
            }
        }

        if (stallStartMs !== null && tEnd - stallStartMs >= 20 * MS_PER_MIN) {
            horizonStalls.push({
                startMs: stallStartMs,
                endMs: tEnd,
                durationMin: (tEnd - stallStartMs) / MS_PER_MIN
            });
        }

        // 3-Tier Polar & High-Latitude Fallbacks along Trajectory
        // Tier 1: OneSeventh / AngleBased / NightMiddle (night exists, twilight doesn't)
        // Tier 2: AqrabAlBilad45 (polar day/night where sunrise/sunset fail)
        // Tier 3: PolarAsrFallback (polar winter where Sun stays below horizon at noon)
        var polarFallbacksUsed = [];
        function findNearestEvent(prayer, refMs, windowMs) {
            var best = null;
            var bestDiff = Infinity;
            for (var e = 0; e < events.length; e++) {
                if (events[e].prayer === prayer) {
                    var df = Math.abs(events[e].timeMs - refMs);
                    if (df <= windowMs && df < bestDiff) {
                        bestDiff = df;
                        best = events[e];
                    }
                }
            }
            return best;
        }

        function hasEventNear(prayer, refMs, windowMs) {
            return findNearestEvent(prayer, refMs, windowMs) !== null;
        }

        for (var pi = 1; pi < samples.length; pi++) {
            var pA = samples[pi - 1];
            var pB = samples[pi];

            // Detect solar midnight crossing (H wraps across +/-180 deg) at high latitude
            var crossedMidnight = (pA.sun.H > 120 && pB.sun.H < -120) || (pA.sun.H < -120 && pB.sun.H > 120);
            if (crossedMidnight && Math.abs(pB.pos.lat) > 48) {
                var midMs = Math.round(0.5 * (pA.tMs + pB.tMs));
                var needsIsha = !hasEventNear('isha', midMs, 6 * MS_PER_HOUR);
                var needsFajr = !hasEventNear('fajr', midMs, 6 * MS_PER_HOUR);
                if (needsIsha || needsFajr) {
                    var nearMg = findNearestEvent('maghrib', midMs, 6 * MS_PER_HOUR);
                    var nearSr = findNearestEvent('sunrise', midMs, 6 * MS_PER_HOUR);
                    var tierTag = highLatRule === 'TwilightAngle'
                        ? 'AngleBased'
                        : (highLatRule === 'MiddleOfTheNight' ? 'NightMiddle' : 'OneSeventh');

                    // Tier 1 (exact in-flight night span when real Maghrib and Sunrise bracket midnight!)
                    if (nearMg && nearSr && nearSr.timeMs > nearMg.timeMs) {
                        var fltNight = nearSr.timeMs - nearMg.timeMs;
                        var ishaFrac = tierTag === 'NightMiddle' ? 0.5 : (tierTag === 'AngleBased' ? (method.ishaAngle || 17) / 60 : 1 / 7);
                        var fajrFrac = tierTag === 'NightMiddle' ? 0.5 : (tierTag === 'AngleBased' ? method.fajrAngle / 60 : 1 / 7);
                        if (needsIsha) {
                            var tIsFlt = Math.round(nearMg.timeMs + fltNight * Math.min(0.45, ishaFrac));
                            if (tIsFlt >= tStart && tIsFlt <= tEnd) {
                                events.push(buildEvent('isha', tIsFlt, { fallback: tierTag }));
                                if (polarFallbacksUsed.indexOf(tierTag) === -1) polarFallbacksUsed.push(tierTag);
                            }
                        }
                        if (needsFajr) {
                            var tFjFlt = Math.round(nearSr.timeMs - fltNight * Math.min(0.45, fajrFrac));
                            if (tFjFlt >= tStart && tFjFlt <= tEnd) {
                                events.push(buildEvent('fajr', tFjFlt, { fallback: tierTag }));
                                if (polarFallbacksUsed.indexOf(tierTag) === -1) polarFallbacksUsed.push(tierTag);
                            }
                        }
                    } else {
                        // Tier 2 (polar day/night without real in-flight Maghrib/Sunrise pair -> AqrabAlBilad45 or stationary high-lat)
                        var midDate = new Date(midMs);
                        var tzLon = Math.round(pB.pos.lon / 15);
                        var ctxMid = buildSolarDayContext(midDate.getUTCFullYear(), midDate.getUTCMonth() + 1, midDate.getUTCDate(), pB.pos.lat, pB.pos.lon, tzLon);
                        var hasSun = ctxMid.solveAltitude(-0.833333, false, pB.pos.lat) !== null && ctxMid.solveAltitude(-0.833333, true, pB.pos.lat) !== null;
                        var fbTag = hasSun ? tierTag : 'AqrabAlBilad45';
                        var refLat = hasSun ? pB.pos.lat : (pB.pos.lat >= 0 ? 45 : -45);
                        var refDay = computePrayerDay(midDate, refLat, pB.pos.lon, {
                            tzHours: tzLon,
                            method: method.id,
                            madhab: madhab,
                            highLatRule: highLatRule
                        });

                        var candPairs = [
                            { p: 'maghrib', t: refDay.maghrib, need: !nearMg },
                            { p: 'isha', t: refDay.isha, need: needsIsha },
                            { p: 'fajr', t: refDay.fajr, need: needsFajr },
                            { p: 'sunrise', t: refDay.sunrise, need: !nearSr }
                        ];
                        for (var cp = 0; cp < candPairs.length; cp++) {
                            if (!candPairs[cp].need) continue;
                            var tCand = candPairs[cp].t;
                            tCand += Math.round((midMs - tCand) / MS_PER_DAY) * MS_PER_DAY;
                            if (tCand >= tStart && tCand <= tEnd && !hasEventNear(candPairs[cp].p, tCand, 3 * MS_PER_HOUR)) {
                                events.push(buildEvent(candPairs[cp].p, tCand, { fallback: fbTag }));
                                if (polarFallbacksUsed.indexOf(fbTag) === -1) polarFallbacksUsed.push(fbTag);
                            }
                        }
                    }
                }
            }

            // Detect Polar Winter Asr Fallback: afternoon H passes ~40 deg while asrEl is null (polar night / zNoon >= 90)
            if (pA.asrEl === null && pB.asrEl === null && pA.sun.H <= 40 && pB.sun.H > 40) {
                var tPolarAsr = Math.round(0.5 * (pA.tMs + pB.tMs));
                if (!hasEventNear('asr', tPolarAsr, 4 * MS_PER_HOUR)) {
                    var nearDh = findNearestEvent('dhuhr', tPolarAsr, 5 * MS_PER_HOUR);
                    var nearMgA = findNearestEvent('maghrib', tPolarAsr, 5 * MS_PER_HOUR);
                    var tAsrCand;
                    if (nearDh && nearMgA && nearMgA.timeMs > nearDh.timeMs) {
                        // Preserve strict Dhuhr < Asr < Maghrib chronological order
                        tAsrCand = Math.round(nearDh.timeMs + (madhab === 'hanafi' ? 0.65 : 0.50) * (nearMgA.timeMs - nearDh.timeMs));
                    } else {
                        var pDate = new Date(tPolarAsr);
                        var pTz = Math.round(pB.pos.lon / 15);
                        var pLat45 = pB.pos.lat >= 0 ? 45 : -45;
                        var pDay = computePrayerDay(pDate, pLat45, pB.pos.lon, {
                            tzHours: pTz,
                            method: method.id,
                            madhab: madhab
                        });
                        tAsrCand = pDay.asr + Math.round((tPolarAsr - pDay.asr) / MS_PER_DAY) * MS_PER_DAY;
                    }
                    if (tAsrCand >= tStart && tAsrCand <= tEnd) {
                        events.push(buildEvent('asr', tAsrCand, { fallback: 'PolarAsrFallback' }));
                        if (polarFallbacksUsed.indexOf('PolarAsrFallback') === -1) polarFallbacksUsed.push('PolarAsrFallback');
                    }
                }
            }
        }

        events.sort(function (a, b) { return a.timeMs - b.timeMs; });

        // Build clean flight snapshots (~every 30 min, min 5 / max 36 points)
        var snapCount = clamp(Math.round(durationMs / (30 * MS_PER_MIN)), 4, 36);
        var snapshots = [];
        for (var si = 0; si <= snapCount; si++) {
            var sf = si / snapCount;
            var sMs = Math.round(tStart + sf * durationMs);
            var stS = evalState(sMs);
            snapshots.push({
                timeMs: sMs,
                frac: sf,
                lat: stS.pos.lat,
                lon: stS.pos.lon,
                altM: stS.altM,
                trackDeg: stS.pos.trackDeg,
                qiblaDeg: stS.pos.qiblaDeg,
                qiblaRelDeg: stS.pos.qiblaRelDeg,
                cabinQibla: getCabinQiblaCallout(stS.pos.qiblaDeg, stS.pos.trackDeg),
                sunAzDeg: stS.sun.sunAzDeg,
                sunElDeg: stS.sun.elDeg,
                sunRelDeg: stS.sun.sunRelDeg,
                sunWindowSide: stS.sun.sunWindowSide,
                cabinSector: stS.sun.cabinSector,
                lstHours: stS.sun.lstHours,
                lstFormatted: stS.sun.lstFormatted
            });
        }

        // Determine active prayer state at departure and arrival
        var depPos = evalTrajectory(traj, 0);
        var arrPos = evalTrajectory(traj, 1);
        var depTz = Math.round(depPos.lon / 15);
        var arrTz = Math.round(arrPos.lon / 15);
        var depDay = computePrayerDay(new Date(tStart), depPos.lat, depPos.lon, { tzHours: depTz, method: method.id, madhab: madhab, interpretAsInstant: true });
        var depPrevD = stepCivilDate(depDay.meta.year, depDay.meta.month, depDay.meta.day, -1);
        var depPrev = computePrayerDay({ year: depPrevD.year, month: depPrevD.month, day: depPrevD.day, lat: depPos.lat, lon: depPos.lon, tzHours: depTz, method: method.id, madhab: madhab });
        var startState = getLivePrayerState(tStart, depPrev, depDay, null);

        var arrDay = computePrayerDay(new Date(tEnd), arrPos.lat, arrPos.lon, { tzHours: arrTz, method: method.id, madhab: madhab, interpretAsInstant: true });
        var arrPrevD = stepCivilDate(arrDay.meta.year, arrDay.meta.month, arrDay.meta.day, -1);
        var arrPrev = computePrayerDay({ year: arrPrevD.year, month: arrPrevD.month, day: arrPrevD.day, lat: arrPos.lat, lon: arrPos.lon, tzHours: arrTz, method: method.id, madhab: madhab });
        var endState = getLivePrayerState(tEnd, arrPrev, arrDay, null);

        // Miqat detection (if destination is JED/TIF/MED or trajectory passes within 350 km of Makkah)
        var destIata = o.destIata || (o.dest && o.dest.iata) || null;
        var miqat = detectMiqatCrossing(traj, tStart, tEnd, destIata);

        var rhoAvg = rhoCount > 0 ? rhoSum / rhoCount : 1;

        return {
            trajectory: traj,
            tStart: tStart,
            tEnd: tEnd,
            durationMin: durationMs / MS_PER_MIN,
            distKm: traj.distKm,
            methodId: method.id,
            madhab: madhab,
            events: events,
            anomalies: anomalies,
            horizonStalls: horizonStalls,
            polarFallbacksUsed: polarFallbacksUsed,
            miqat: miqat,
            startState: startState,
            endState: endState,
            snapshots: snapshots,
            dilation: {
                rhoAvg: rhoAvg,
                rhoMin: isFinite(rhoMin) ? rhoMin : 1,
                rhoMax: isFinite(rhoMax) ? rhoMax : 1,
                direction: rhoAvg > 1.05 ? 'eastbound_compressed' : (rhoAvg < 0 ? 'westbound_retrograde' : (rhoAvg < 0.95 ? 'westbound_dilated' : 'neutral'))
            },
            stats: {
                maxAbsLat: maxAbsLat,
                sampleCount: samples.length,
                crossingCount: events.length,
                useAltitudeHorizon: useAltHorizon,
                cruiseAltM: (typeof o.cruiseAltM === 'number') ? o.cruiseAltM : 10668
            }
        };
    }

    // =========================================================================
    // PUBLIC API EXPORT (window.MQSalahAstro)
    // =========================================================================

    var MQSalahAstro = {
        VERSION: '1.0.0',
        KAABA_LAT: KAABA_LAT,
        KAABA_LON: KAABA_LON,
        WMM_EPOCH: WMM_EPOCH,
        METHODS: METHODS,
        MIQATS: MIQATS,

        // Engine 1: Jean Meeus Astronomical Prayer Times
        julianDate: julianDate,
        solarCoords: solarCoords,
        isRamadanDate: isRamadanDate,
        recommendMethod: recommendMethod,
        recommendConfig: recommendConfig,
        computePrayerDay: computePrayerDay,
        computePrayerSchedule: computePrayerSchedule,
        getLivePrayerState: getLivePrayerState,

        // Engine 2: Qibla Geodesy + WMM-2025 + Sun/Moon + Shadow Time
        computeQibla: computeQibla,
        wmm2025: wmm2025,
        trueToMagnetic: trueToMagnetic,
        magneticToTrue: magneticToTrue,
        sunPosition: sunPosition,
        moonPosition: moonPosition,
        qiblaShadowTimes: qiblaShadowTimes,
        getNextRasdAlQibla: getNextRasdAlQibla,

        // Engine 3: In-Flight Prayer Crossing Solver + Horizon Dip + Miqat Detector
        horizonDipDeg: horizonDipDeg,
        horizonThresholdDeg: horizonThresholdDeg,
        geometricHorizonDipDeg: geometricHorizonDipDeg,
        altitudeAt: altitudeAt,
        buildRoute: buildRoute,
        buildRayTrajectory: buildRayTrajectory,
        evalTrajectory: evalTrajectory,
        reanchorWithGPS: reanchorWithGPS,
        solveInFlightPrayers: solveInFlightPrayers,
        detectMiqatCrossing: detectMiqatCrossing,
        getCabinQiblaCallout: getCabinQiblaCallout
    };

    global.MQSalahAstro = MQSalahAstro;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = MQSalahAstro;
    }
})(typeof window !== 'undefined' ? window : globalThis);
