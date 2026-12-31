/*!
 * Al-Ehsan Live Selfie & 68-Landmark Human Face Verification Engine
 * Zero-build Vanilla JS IIFE, 100% On-Device (@vladmandic/face-api), Zero External CDNs
 * Strictly live front-camera capture only (gallery selection is intentionally disallowed).
 * Exposes window.AESelfie
 */
(function (global) {
  'use strict';

  var VENDOR_SCRIPT_URL = './vendor/face-api/face-api.js';
  var MODELS_URI = './vendor/face-api/models';
  var REQUIRED_CONSECUTIVE_FRAMES = 4;
  var LIVENESS_WINDOW_SIZE = 5;
  var MAX_SELFIE_BYTES = 81920; // 80 KB
  var ANALYSIS_INTERVAL_MS = 220;

  var modelLoaded = false;
  var modelLoadPromise = null;
  var activeBackend = '';
  var isCpuBackend = false;

  // Reusable offscreen canvases to avoid per-frame allocations
  var workCanvas = null;
  var workCtx = null;
  var roiCanvas = null;
  var roiCtx = null;

  // Active modal state
  var modalState = null;

  function t(en, ur) {
    if (global.AE && typeof global.AE.t === 'function') {
      return global.AE.t(en, ur);
    }
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    return lang === 'ur' ? (ur || en) : en;
  }

  function esc(str) {
    if (global.AE && typeof global.AE.esc === 'function') {
      return global.AE.esc(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isUr() {
    if (global.AE && typeof global.AE.isUr === 'function') {
      return global.AE.isUr();
    }
    return (document.documentElement && document.documentElement.lang === 'ur');
  }

  function urCls() {
    return isUr() ? ' ae-ur' : '';
  }

  function ensureWorkCanvas(w, h) {
    if (!workCanvas) {
      workCanvas = document.createElement('canvas');
      workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (workCanvas.width !== w || workCanvas.height !== h) {
      workCanvas.width = w;
      workCanvas.height = h;
    }
    return workCanvas;
  }

  function ensureRoiCanvas() {
    if (!roiCanvas) {
      roiCanvas = document.createElement('canvas');
      roiCanvas.width = 96;
      roiCanvas.height = 96;
      roiCtx = roiCanvas.getContext('2d', { willReadFrequently: true });
    }
    return roiCanvas;
  }

  function loadFaceApiScript() {
    return new Promise(function (resolve, reject) {
      if (global.faceapi) {
        resolve(global.faceapi);
        return;
      }
      var existing = document.querySelector('script[data-ae-faceapi="1"]');
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1' && global.faceapi) {
          resolve(global.faceapi);
          return;
        }
        existing.addEventListener('load', function () {
          if (global.faceapi) resolve(global.faceapi);
          else reject(new Error('face-api loaded without global.faceapi'));
        }, { once: true });
        existing.addEventListener('error', function () {
          reject(new Error('Failed to load local face-api library'));
        }, { once: true });
        return;
      }
      var script = document.createElement('script');
      script.src = VENDOR_SCRIPT_URL;
      script.async = true;
      script.setAttribute('data-ae-faceapi', '1');
      script.onload = function () {
        script.setAttribute('data-loaded', '1');
        if (global.faceapi) {
          resolve(global.faceapi);
        } else {
          reject(new Error('face-api bundle did not expose window.faceapi'));
        }
      };
      script.onerror = function () {
        try { if (script.parentNode) script.parentNode.removeChild(script); } catch (_) {}
        reject(new Error('Could not load local face verification engine'));
      };
      (document.head || document.documentElement).appendChild(script);
    });
  }

  function ensureModelLoaded() {
    if (modelLoaded && global.faceapi) {
      return Promise.resolve({
        ok: true,
        backend: activeBackend || 'cpu',
        isCpuBackend: isCpuBackend
      });
    }
    if (modelLoadPromise) {
      return modelLoadPromise;
    }
    modelLoadPromise = loadFaceApiScript().then(function (fa) {
      var initBackend = Promise.resolve();
      if (fa && fa.tf && typeof fa.tf.setBackend === 'function') {
        initBackend = Promise.resolve()
          .then(function () {
            return fa.tf.setBackend('webgl');
          })
          .then(function () {
            return fa.tf.ready();
          })
          .then(function () {
            var cur = (typeof fa.tf.getBackend === 'function') ? fa.tf.getBackend() : 'webgl';
            activeBackend = cur || 'webgl';
            isCpuBackend = (activeBackend !== 'webgl');
          })
          .catch(function () {
            isCpuBackend = true;
            activeBackend = 'cpu';
            return Promise.resolve()
              .then(function () {
                return fa.tf.setBackend('cpu');
              })
              .then(function () {
                return fa.tf.ready();
              });
          });
      } else {
        activeBackend = 'cpu';
        isCpuBackend = true;
      }

      return initBackend.then(function () {
        if (!fa || !fa.nets || !fa.nets.tinyFaceDetector || !fa.nets.faceLandmark68TinyNet) {
          throw new Error('Required face-api networks unavailable');
        }
        return Promise.all([
          fa.nets.tinyFaceDetector.isLoaded
            ? Promise.resolve()
            : fa.nets.tinyFaceDetector.loadFromUri(MODELS_URI),
          fa.nets.faceLandmark68TinyNet.isLoaded
            ? Promise.resolve()
            : fa.nets.faceLandmark68TinyNet.loadFromUri(MODELS_URI)
        ]);
      });
    }).then(function () {
      modelLoaded = true;
      return {
        ok: true,
        backend: activeBackend || 'cpu',
        isCpuBackend: isCpuBackend
      };
    }).catch(function (err) {
      modelLoadPromise = null;
      modelLoaded = false;
      throw err;
    });

    return modelLoadPromise;
  }

  function getSourceDims(source) {
    if (!source) return { w: 0, h: 0 };
    var w = source.videoWidth || source.naturalWidth || source.width || 0;
    var h = source.videoHeight || source.naturalHeight || source.height || 0;
    return { w: Number(w) || 0, h: Number(h) || 0 };
  }

  function computeWorkSize(srcW, srcH) {
    if (srcW <= 0 || srcH <= 0) return { w: 320, h: 240 };
    var ratio = srcW / srcH;
    // Exact 320x240 for standard 4:3 cameras
    if (Math.abs(ratio - (4 / 3)) < 0.04) {
      return { w: 320, h: 240 };
    }
    if (srcW >= srcH) {
      var h = Math.max(120, Math.min(240, Math.round(320 / ratio)));
      return { w: 320, h: h };
    }
    var w = Math.max(120, Math.min(240, Math.round(320 * ratio)));
    return { w: w, h: 320 };
  }

  function makeResult(overrides) {
    var base = {
      ok: false,
      code: 'unknown',
      messageEn: 'Unable to verify face.',
      messageUr: 'چہرے کی تصدیق نہیں ہو سکی۔',
      score: 0,
      faceCount: 0,
      box: null,
      landmarksValid: false,
      anatomyValid: false,
      lumaMean: 0,
      lumaStd: 0,
      sharpness: 0,
      skinRatio: 0,
      motionDelta: null,
      ear: 0,
      currentGray: null
    };
    if (overrides) {
      var keys = Object.keys(overrides);
      for (var i = 0; i < keys.length; i++) {
        base[keys[i]] = overrides[keys[i]];
      }
    }
    return base;
  }

  function meanPoint(positions, startIdx, endIdx) {
    var sx = 0;
    var sy = 0;
    var count = 0;
    for (var i = startIdx; i <= endIdx; i++) {
      var pt = positions[i];
      if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) return null;
      sx += pt.x;
      sy += pt.y;
      count++;
    }
    if (!count) return null;
    return { x: sx / count, y: sy / count };
  }

  function dist2D(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function computeEyeEar(positions, idx0) {
    var p0 = positions[idx0];
    var p1 = positions[idx0 + 1];
    var p2 = positions[idx0 + 2];
    var p3 = positions[idx0 + 3];
    var p4 = positions[idx0 + 4];
    var p5 = positions[idx0 + 5];
    if (!p0 || !p1 || !p2 || !p3 || !p4 || !p5) return 0;
    var horiz = dist2D(p0, p3);
    if (horiz < 1e-4) return 0;
    return (dist2D(p1, p5) + dist2D(p2, p4)) / (2 * horiz);
  }

  function computeLumaStats(rgba, width, height, rx, ry, rw, rh) {
    var x0 = Math.max(0, Math.floor(rx));
    var y0 = Math.max(0, Math.floor(ry));
    var x1 = Math.min(width, Math.ceil(rx + rw));
    var y1 = Math.min(height, Math.ceil(ry + rh));
    var sum = 0;
    var sumSq = 0;
    var n = 0;
    for (var y = y0; y < y1; y++) {
      var rowOff = y * width * 4;
      for (var x = x0; x < x1; x++) {
        var idx = rowOff + x * 4;
        var lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
        sum += lum;
        sumSq += lum * lum;
        n++;
      }
    }
    if (!n) return { mean: 0, std: 0 };
    var mean = sum / n;
    var variance = Math.max(0, (sumSq / n) - (mean * mean));
    return { mean: mean, std: Math.sqrt(variance) };
  }

  function computeSkinRatio(rgba, width, height, bx, by, bw, bh) {
    // Central cheek/forehead ROI within the detected face box
    var x0 = Math.max(0, Math.floor(bx + bw * 0.20));
    var y0 = Math.max(0, Math.floor(by + bh * 0.18));
    var x1 = Math.min(width, Math.ceil(bx + bw * 0.80));
    var y1 = Math.min(height, Math.ceil(by + bh * 0.78));
    var skinCount = 0;
    var total = 0;
    for (var y = y0; y < y1; y++) {
      var rowOff = y * width * 4;
      for (var x = x0; x < x1; x++) {
        var idx = rowOff + x * 4;
        var r = rgba[idx];
        var g = rgba[idx + 1];
        var b = rgba[idx + 2];
        var cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        var cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (cb >= 75 && cb <= 130 && cr >= 130 && cr <= 178) {
          skinCount++;
        }
        total++;
      }
    }
    return total > 0 ? (skinCount / total) : 0;
  }

  function computeRoiGrayAndSharpness(canvas, bx, by, bw, bh) {
    var rc = ensureRoiCanvas();
    var sx = Math.max(0, Math.floor(bx));
    var sy = Math.max(0, Math.floor(by));
    var sw = Math.max(1, Math.min(canvas.width - sx, Math.ceil(bw)));
    var sh = Math.max(1, Math.min(canvas.height - sy, Math.ceil(bh)));

    roiCtx.clearRect(0, 0, 96, 96);
    roiCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, 96, 96);
    var data = roiCtx.getImageData(0, 0, 96, 96).data;
    var gray = new Uint8Array(96 * 96);
    for (var i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
    }

    // 4-neighbor Laplacian variance on interior 94x94 pixels
    var lapSum = 0;
    var lapSumSq = 0;
    var count = 0;
    for (var y = 1; y < 95; y++) {
      var row = y * 96;
      for (var x = 1; x < 95; x++) {
        var c = row + x;
        var lap = 4 * gray[c] - gray[c - 1] - gray[c + 1] - gray[c - 96] - gray[c + 96];
        lapSum += lap;
        lapSumSq += lap * lap;
        count++;
      }
    }
    var mean = count ? (lapSum / count) : 0;
    var variance = count ? Math.max(0, (lapSumSq / count) - (mean * mean)) : 0;
    return { gray: gray, sharpness: variance };
  }

  function computeMotionDelta(curGray, prevGray) {
    if (!curGray || !prevGray || curGray.length !== prevGray.length) return null;
    var diffSum = 0;
    for (var i = 0; i < curGray.length; i++) {
      var d = curGray[i] - prevGray[i];
      diffSum += (d < 0 ? -d : d);
    }
    return diffSum / curGray.length;
  }

  function analyzeFrame(sourceCanvasOrVideo, prevGrayFrame, opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    var dims = getSourceDims(sourceCanvasOrVideo);
    if (dims.w < 32 || dims.h < 32) {
      return Promise.resolve(makeResult({
        code: 'frame_not_ready',
        messageEn: 'Camera is warming up. Please wait a moment.',
        messageUr: 'کیمرہ تیار ہو رہا ہے۔ براہِ کرم ایک لمحہ انتظار کریں۔'
      }));
    }

    var workSize = computeWorkSize(dims.w, dims.h);
    var W = workSize.w;
    var H = workSize.h;
    var canvas = ensureWorkCanvas(W, H);

    try {
      workCtx.drawImage(sourceCanvasOrVideo, 0, 0, dims.w, dims.h, 0, 0, W, H);
    } catch (drawErr) {
      return Promise.resolve(makeResult({
        code: 'frame_draw_error',
        messageEn: 'Could not read camera frame. Try again.',
        messageUr: 'کیمرہ فریم حاصل نہیں ہو سکا۔ دوبارہ کوشش کریں۔'
      }));
    }

    var frameImg = workCtx.getImageData(0, 0, W, H);
    var rgba = frameImg.data;

    // Step 2: Full-frame blank / covered-lens check
    var fullStats = computeLumaStats(rgba, W, H, 0, 0, W, H);
    if (fullStats.mean < 22) {
      return Promise.resolve(makeResult({
        code: 'too_dark',
        messageEn: 'Too dark. Move to a well-lit area.',
        messageUr: 'روشنی بہت کم ہے۔ کسی روشن جگہ پر آئیں۔',
        lumaMean: fullStats.mean,
        lumaStd: fullStats.std
      }));
    }
    if (fullStats.mean > 242) {
      return Promise.resolve(makeResult({
        code: 'too_bright',
        messageEn: 'Too bright or overexposed. Avoid harsh backlight.',
        messageUr: 'روشنی بہت تیز ہے۔ پیچھے کی تیز روشنی سے بچیں۔',
        lumaMean: fullStats.mean,
        lumaStd: fullStats.std
      }));
    }
    if (fullStats.std < 10) {
      return Promise.resolve(makeResult({
        code: 'blank_or_covered',
        messageEn: 'Camera appears blank or covered. Uncover your front lens.',
        messageUr: 'کیمرہ خالی یا ڈھکا ہوا ہے۔ فرنٹ کیمرہ صاف اور کھلا رکھیں۔',
        lumaMean: fullStats.mean,
        lumaStd: fullStats.std
      }));
    }

    // Step 3: Run TinyFaceDetector + 68 Tiny Landmarks
    var readyPromise = (modelLoaded && global.faceapi)
      ? Promise.resolve()
      : (options.autoLoad === false
          ? Promise.reject(new Error('model_not_loaded'))
          : ensureModelLoaded());

    return readyPromise.then(function () {
      var fa = global.faceapi;
      var inputSize = options.inputSize || (isCpuBackend ? 160 : 224);
      var detOpts = new fa.TinyFaceDetectorOptions({
        inputSize: inputSize,
        scoreThreshold: 0.55
      });
      return fa.detectAllFaces(canvas, detOpts).withFaceLandmarks(true);
    }).then(function (detections) {
      var list = Array.isArray(detections) ? detections : [];
      var faceCount = list.length;

      // Step 4: Single face check
      if (faceCount === 0) {
        return makeResult({
          code: 'no_face',
          messageEn: 'No human face detected. Show your face clearly.',
          messageUr: 'کوئی انسانی چہرہ نظر نہیں آیا۔ اپنا چہرہ واضح دکھائیں۔',
          faceCount: 0,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }
      if (faceCount > 1) {
        return makeResult({
          code: 'multiple_faces',
          messageEn: 'Multiple faces detected. Only 1 person allowed.',
          messageUr: 'ایک سے زیادہ چہرے نظر آ رہے ہیں۔ صرف ایک شخص سامنے ہو۔',
          faceCount: faceCount,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      var primary = list[0];
      var det = primary && primary.detection;
      var rawBox = det && det.box;
      var score = det ? Number(det.score) || 0 : 0;

      if (!rawBox || !isFinite(rawBox.width) || !isFinite(rawBox.height) || rawBox.width <= 0 || rawBox.height <= 0) {
        return makeResult({
          code: 'no_face',
          messageEn: 'No human face detected. Show your face clearly.',
          messageUr: 'کوئی انسانی چہرہ نظر نہیں آیا۔ اپنا چہرہ واضح دکھائیں۔',
          faceCount: 0,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      var bx = rawBox.x;
      var by = rawBox.y;
      var bw = rawBox.width;
      var bh = rawBox.height;

      var normBox = {
        x: bx,
        y: by,
        width: bw,
        height: bh,
        workWidth: W,
        workHeight: H,
        sourceWidth: dims.w,
        sourceHeight: dims.h,
        normX: bx / W,
        normY: by / H,
        normW: bw / W,
        normH: bh / H
      };

      if (score < 0.72) {
        return makeResult({
          code: 'low_confidence',
          messageEn: 'Face not clear enough. Look straight at the camera.',
          messageUr: 'چہرہ واضح نہیں۔ کیمرے کی طرف سیدھا دیکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Step 5: Framing, scale & aspect ratio check
      var wRatio = bw / W;
      var hRatio = bh / H;
      var aspect = bw / bh;
      var cx = bx + bw * 0.5;
      var cy = by + bh * 0.5;

      if (wRatio < 0.22 || hRatio < 0.26) {
        return makeResult({
          code: 'too_far',
          messageEn: 'Move closer so your face fills the guide oval.',
          messageUr: 'تھوڑا قریب آئیں تاکہ چہرہ دائرے میں واضح نظر آئے۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }
      if (wRatio > 0.78 || hRatio > 0.84) {
        return makeResult({
          code: 'too_close',
          messageEn: 'Move slightly back so your whole face fits.',
          messageUr: 'تھوڑا پیچھے ہٹیں تاکہ پورا چہرہ فریم میں آئے۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }
      if (aspect < 0.58 || aspect > 1.20) {
        return makeResult({
          code: 'invalid_aspect',
          messageEn: 'Face angle unclear. Hold the camera upright and face forward.',
          messageUr: 'چہرے کا زاویہ درست نہیں۔ کیمرہ سیدھا رکھیں اور سامنے دیکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }
      if (Math.abs(cx - W * 0.5) / W > 0.22 || Math.abs(cy - H * 0.5) / H > 0.22) {
        return makeResult({
          code: 'off_center',
          messageEn: 'Center your face inside the oval guide.',
          messageUr: 'اپنا چہرہ دائرے کے درمیان رکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }
      if (bx < W * 0.02 || by < H * 0.02 || (bx + bw) > W * 0.98 || (by + bh) > H * 0.98) {
        return makeResult({
          code: 'face_cropped',
          messageEn: 'Keep your full face inside the frame.',
          messageUr: 'اپنا پورا چہرہ فریم کے اندر رکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Step 6: 68-Landmark Human Anatomy Gate
      var positions = primary && primary.landmarks && primary.landmarks.positions;
      var landmarksValid = Boolean(Array.isArray(positions) && positions.length === 68);
      if (!landmarksValid) {
        return makeResult({
          code: 'anatomy_mismatch',
          messageEn: 'Could not verify facial features. Look straight at the camera.',
          messageUr: 'چہرے کے نقوش کی تصدیق نہ ہو سکی۔ کیمرے کی طرف سیدھا دیکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: false,
          anatomyValid: false,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      var leftEye = meanPoint(positions, 36, 41);
      var rightEye = meanPoint(positions, 42, 47);
      var nose = positions[30];
      var mouth = meanPoint(positions, 48, 67);
      var chin = positions[8];

      if (!leftEye || !rightEye || !nose || !mouth || !chin || !isFinite(nose.x) || !isFinite(nose.y) || !isFinite(chin.x) || !isFinite(chin.y)) {
        return makeResult({
          code: 'anatomy_mismatch',
          messageEn: 'Facial landmarks incomplete. Keep your face unobstructed.',
          messageUr: 'چہرے کے نقوش مکمل نظر نہیں آ رہے۔ چہرے کو واضح رکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: false,
          anatomyValid: false,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      var leftEar = computeEyeEar(positions, 36);
      var rightEar = computeEyeEar(positions, 42);
      var ear = (leftEar + rightEar) * 0.5;
      var meanEyeY = (leftEye.y + rightEye.y) * 0.5;

      // Strict horizontal and vertical anatomical ordering
      if (!(leftEye.x < nose.x && nose.x < rightEye.x) ||
          !(meanEyeY < nose.y && nose.y < mouth.y && mouth.y < chin.y)) {
        return makeResult({
          code: 'anatomy_mismatch',
          messageEn: 'Show a clear front view of your human face.',
          messageUr: 'اپنے چہرے کا سیدھا اور واضح منظر دکھائیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: false,
          ear: ear,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Head roll <= 18 degrees
      var rollDeg = Math.abs(Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180 / Math.PI);
      if (rollDeg > 18) {
        return makeResult({
          code: 'head_tilted',
          messageEn: 'Keep your head upright and level.',
          messageUr: 'اپنا سر سیدھا اور برابر رکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: false,
          ear: ear,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Yaw symmetry within [0.26, 0.74]
      var eyeSpanX = rightEye.x - leftEye.x;
      var yawRatio = eyeSpanX > 0 ? ((nose.x - leftEye.x) / eyeSpanX) : -1;
      if (yawRatio < 0.26 || yawRatio > 0.74) {
        return makeResult({
          code: 'look_straight',
          messageEn: 'Look straight at the camera, not sideways.',
          messageUr: 'سائیڈ کے بجائے کیمرے کی طرف سیدھا دیکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: false,
          ear: ear,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Inter-ocular distance proportions
      var iod = dist2D(leftEye, rightEye);
      var iodBoxRatio = bw > 0 ? (iod / bw) : 0;
      var mouthEyeRatio = iod > 0 ? ((mouth.y - meanEyeY) / iod) : 0;
      if (iodBoxRatio < 0.24 || iodBoxRatio > 0.58 || mouthEyeRatio < 0.65 || mouthEyeRatio > 1.75) {
        return makeResult({
          code: 'anatomy_mismatch',
          messageEn: 'Human face proportions not verified. Look straight at the camera.',
          messageUr: 'انسانی چہرے کی تصدیق نہ ہو سکی۔ کیمرے کی طرف سیدھا دیکھیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: false,
          ear: ear,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Inclusive Fitzpatrick I-VI YCbCr skin-chromaticity sanity check
      var skinRatio = computeSkinRatio(rgba, W, H, bx, by, bw, bh);
      if (skinRatio < 0.22) {
        return makeResult({
          code: 'non_human_surface',
          messageEn: 'Real human face required. Avoid screens, drawings, or objects.',
          messageUr: 'اصلی انسانی چہرہ درکار ہے۔ کسی چیز یا تصویر کے بجائے اپنا چہرہ دکھائیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: false,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: fullStats.mean,
          lumaStd: fullStats.std
        });
      }

      // Step 7: Face ROI lighting & sharpness check
      var roiLuma = computeLumaStats(rgba, W, H, bx, by, bw, bh);
      if (roiLuma.mean < 40) {
        return makeResult({
          code: 'too_dark',
          messageEn: 'Your face is too dark. Turn toward better lighting.',
          messageUr: 'آپ کے چہرے پر روشنی کم ہے۔ روشنی کی طرف منہ کریں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: true,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: roiLuma.mean,
          lumaStd: roiLuma.std
        });
      }
      if (roiLuma.mean > 232) {
        return makeResult({
          code: 'too_bright',
          messageEn: 'Your face is overexposed. Reduce glare or move from bright light.',
          messageUr: 'چہرے پر روشنی بہت زیادہ ہے۔ تیز روشنی سے تھوڑا ہٹ جائیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: true,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: roiLuma.mean,
          lumaStd: roiLuma.std
        });
      }
      if (roiLuma.std < 15) {
        return makeResult({
          code: 'low_contrast',
          messageEn: 'Lighting on face is too flat. Move to clearer natural light.',
          messageUr: 'چہرے پر روشنی واضح نہیں۔ صاف روشنی میں آئیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: true,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: roiLuma.mean,
          lumaStd: roiLuma.std
        });
      }

      var roiSharp = computeRoiGrayAndSharpness(canvas, bx, by, bw, bh);
      if (roiSharp.sharpness < 25) {
        return makeResult({
          code: 'too_blurry',
          messageEn: 'Image is blurry. Hold steady and ensure the camera lens is clean.',
          messageUr: 'تصویر دھندلی ہے۔ کیمرہ مستحکم رکھیں اور لینز صاف کریں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: true,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: roiLuma.mean,
          lumaStd: roiLuma.std,
          sharpness: roiSharp.sharpness,
          currentGray: roiSharp.gray
        });
      }

      // Step 8: Multi-frame live motion check
      var motionDelta = computeMotionDelta(roiSharp.gray, prevGrayFrame);
      if (motionDelta !== null && motionDelta > 35) {
        return makeResult({
          code: 'hold_steady',
          messageEn: 'Hold steady for a moment while verifying.',
          messageUr: 'تصدیق کے دوران ایک لمحہ ساکت رہیں۔',
          score: score,
          faceCount: 1,
          box: normBox,
          landmarksValid: true,
          anatomyValid: true,
          ear: ear,
          skinRatio: skinRatio,
          lumaMean: roiLuma.mean,
          lumaStd: roiLuma.std,
          sharpness: roiSharp.sharpness,
          motionDelta: motionDelta,
          currentGray: roiSharp.gray
        });
      }

      return makeResult({
        ok: true,
        code: 'verified',
        messageEn: 'Human face verified. Hold steady to capture.',
        messageUr: 'انسانی چہرے کی تصدیق ہو گئی۔ تصویر لینے کے لیے ساکت رہیں۔',
        score: score,
        faceCount: 1,
        box: normBox,
        landmarksValid: true,
        anatomyValid: true,
        ear: ear,
        skinRatio: skinRatio,
        lumaMean: roiLuma.mean,
        lumaStd: roiLuma.std,
        sharpness: roiSharp.sharpness,
        motionDelta: motionDelta,
        currentGray: roiSharp.gray
      });
    }).catch(function (err) {
      return makeResult({
        code: (err && err.message === 'model_not_loaded') ? 'model_not_loaded' : 'engine_error',
        messageEn: 'Face verification engine is loading or unavailable. Please retry.',
        messageUr: 'چہرے کی تصدیق کا نظام دستیاب نہیں۔ براہِ کرم دوبارہ کوشش کریں۔',
        lumaMean: fullStats.mean,
        lumaStd: fullStats.std
      });
    });
  }

  function dataUrlByteSize(dataUrl) {
    var comma = dataUrl.indexOf(',');
    if (comma === -1) return 0;
    var b64Len = dataUrl.length - comma - 1;
    var padding = 0;
    if (dataUrl.charAt(dataUrl.length - 1) === '=') padding++;
    if (dataUrl.charAt(dataUrl.length - 2) === '=') padding++;
    return Math.max(0, Math.floor((b64Len * 3) / 4) - padding);
  }

  function cropVerifiedSelfie(sourceVideoOrCanvas, box) {
    var dims = getSourceDims(sourceVideoOrCanvas);
    var srcW = dims.w;
    var srcH = dims.h;
    if (srcW <= 0 || srcH <= 0) {
      throw new Error('Invalid selfie source dimensions');
    }

    var bx, by, bw, bh;
    if (box && typeof box.normX === 'number' && typeof box.normW === 'number') {
      bx = box.normX * srcW;
      by = box.normY * srcH;
      bw = box.normW * srcW;
      bh = box.normH * srcH;
    } else if (box && typeof box.width === 'number' && typeof box.height === 'number') {
      var scaleX = (box.workWidth && box.workWidth > 0) ? (srcW / box.workWidth) : 1;
      var scaleY = (box.workHeight && box.workHeight > 0) ? (srcH / box.workHeight) : 1;
      bx = (box.x || 0) * scaleX;
      by = (box.y || 0) * scaleY;
      bw = box.width * scaleX;
      bh = box.height * scaleY;
    } else {
      var defSide = Math.min(srcW, srcH) * 0.6;
      bx = (srcW - defSide) * 0.5;
      by = (srcH - defSide) * 0.5;
      bw = defSide;
      bh = defSide;
    }

    var cx = bx + bw * 0.5;
    var cy = by + bh * 0.44; // slightly raised to leave natural headroom
    var side = Math.max(bw, bh) * 1.65;
    var maxSide = Math.min(srcW, srcH);
    if (side > maxSide) side = maxSide;
    if (side < 64) side = Math.min(maxSide, 64);

    var sx = Math.round(cx - side * 0.5);
    var sy = Math.round(cy - side * 0.5);
    if (sx < 0) sx = 0;
    if (sy < 0) sy = 0;
    if (sx + side > srcW) sx = Math.max(0, Math.round(srcW - side));
    if (sy + side > srcH) sy = Math.max(0, Math.round(srcH - side));
    var sSide = Math.max(1, Math.min(Math.round(side), srcW - sx, srcH - sy));

    var outCanvas = document.createElement('canvas');
    outCanvas.width = 256;
    outCanvas.height = 256;
    var outCtx = outCanvas.getContext('2d');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(sourceVideoOrCanvas, sx, sy, sSide, sSide, 0, 0, 256, 256);

    var dataUrl = outCanvas.toDataURL('image/jpeg', 0.82);
    var byteSize = dataUrlByteSize(dataUrl);
    if (byteSize > MAX_SELFIE_BYTES) {
      dataUrl = outCanvas.toDataURL('image/jpeg', 0.72);
      byteSize = dataUrlByteSize(dataUrl);
    }

    return {
      dataUrl: dataUrl,
      width: 256,
      height: 256,
      byteSize: byteSize
    };
  }

  function describeCameraError(err) {
    var name = (err && err.name) || '';
    if (!global.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return {
        titleEn: 'Secure Connection Required',
        titleUr: 'محفوظ کنکشن درکار ہے',
        bodyEn: 'Live camera access requires HTTPS. Please open Al-Ehsan over a secure HTTPS address.',
        bodyUr: 'لائیو کیمرے کے لیے محفوظ HTTPS کنکشن ضروری ہے۔ براہِ کرم محفوظ لنک پر ایپ کھولیں۔'
      };
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        titleEn: 'Camera Permission Blocked',
        titleUr: 'کیمرے کی اجازت بند ہے',
        bodyEn: 'Allow front camera access in your browser or phone settings, then tap Try Again.',
        bodyUr: 'براؤزر یا موبائل کی ترتیبات میں فرنٹ کیمرے کی اجازت دیں، پھر دوبارہ کوشش کریں۔'
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        titleEn: 'No Front Camera Found',
        titleUr: 'فرنٹ کیمرہ دستیاب نہیں',
        bodyEn: 'A working front camera is required for verified live selfie capture. Connect a webcam or use a mobile device.',
        bodyUr: 'تصدیق شدہ لائیو سیلفی کے لیے فرنٹ کیمرہ ضروری ہے۔ کیمرہ جوڑیں یا موبائل استعمال کریں۔'
      };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        titleEn: 'Camera Busy in Another App',
        titleUr: 'کیمرہ کسی اور ایپ میں مصروف ہے',
        bodyEn: 'Close other apps or browser tabs using your camera, then tap Try Again.',
        bodyUr: 'دوسری ایپس یا ٹیبز بند کریں جو کیمرہ استعمال کر رہی ہیں، پھر دوبارہ کوشش کریں۔'
      };
    }
    if (name === 'OverconstrainedError') {
      return {
        titleEn: 'Camera Mode Unsupported',
        titleUr: 'کیمرہ سیٹنگ دستیاب نہیں',
        bodyEn: 'Your camera could not start with default front settings. Tap Try Again to retry.',
        bodyUr: 'کیمرہ شروع نہ ہو سکا۔ دوبارہ کوشش کریں۔'
      };
    }
    return {
      titleEn: 'Could Not Start Camera',
      titleUr: 'کیمرہ شروع نہیں ہو سکا',
      bodyEn: 'Please ensure camera permission is granted and no other app is locking the camera.',
      bodyUr: 'براہِ کرم یقینی بنائیں کہ کیمرے کی اجازت موجود ہے اور کوئی اور ایپ اسے استعمال نہیں کر رہی۔'
    };
  }

  function stopStream(stream) {
    if (!stream) return;
    try {
      var tracks = stream.getTracks();
      for (var i = 0; i < tracks.length; i++) {
        try { tracks[i].stop(); } catch (_) {}
      }
    } catch (_) {}
  }

  function stopActiveSession(reason) {
    if (!modalState) return;
    var st = modalState;
    st.destroyed = true;
    if (st.loopTimer) {
      clearTimeout(st.loopTimer);
      st.loopTimer = null;
    }
    if (st.stream) {
      stopStream(st.stream);
      st.stream = null;
    }
    if (st.videoEl) {
      try { st.videoEl.pause(); } catch (_) {}
      try { st.videoEl.srcObject = null; } catch (_) {}
    }
    if (st.keyHandler) {
      document.removeEventListener('keydown', st.keyHandler, true);
      st.keyHandler = null;
    }
    if (st.visHandler) {
      document.removeEventListener('visibilitychange', st.visHandler);
      st.visHandler = null;
    }
    if (st.hideHandler) {
      global.removeEventListener('pagehide', st.hideHandler);
      st.hideHandler = null;
    }
    var overlay = document.getElementById('ae-selfie-modal');
    if (overlay) {
      overlay.hidden = true;
      overlay.innerHTML = '';
    }
    document.documentElement.classList.remove('ae-selfie-open');
    var opener = st.openerEl;
    var onCancel = st.onCancel;
    modalState = null;

    if (opener && typeof opener.focus === 'function') {
      try { opener.focus(); } catch (_) {}
    }
    if (reason === 'cancel' && typeof onCancel === 'function') {
      try { onCancel(); } catch (_) {}
    }
  }

  function closeSelfieModal() {
    stopActiveSession('cancel');
  }

  function openSelfieModal(opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    if (modalState) {
      stopActiveSession('replace');
    }

    var overlay = document.getElementById('ae-selfie-modal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ae-selfie-modal';
      overlay.className = 'ae-selfie-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'ae-selfie-title');
      document.body.appendChild(overlay);
    }

    var st = {
      destroyed: false,
      stage: 'loading', // loading | live | preview | error
      stream: null,
      videoEl: null,
      loopTimer: null,
      analyzing: false,
      prevGray: null,
      consecutiveValid: 0,
      recentMotions: [],
      livenessObserved: false,
      lastValidResult: null,
      captured: null,
      saving: false,
      onCaptured: typeof options.onCaptured === 'function' ? options.onCaptured : null,
      onCancel: typeof options.onCancel === 'function' ? options.onCancel : null,
      openerEl: (document.activeElement instanceof HTMLElement) ? document.activeElement : null,
      keyHandler: null,
      visHandler: null,
      hideHandler: null
    };
    modalState = st;

    var uCls = urCls();
    overlay.innerHTML =
      '<div class="ae-selfie-dialog" role="document">' +
        '<div class="ae-selfie-head">' +
          '<div class="ae-selfie-head-copy">' +
            '<h2 id="ae-selfie-title" class="ae-selfie-title' + uCls + '">' + esc(t('Live Selfie Verification', 'لائیو سیلفی کی تصدیق')) + '</h2>' +
            '<p class="ae-selfie-sub' + uCls + '">' + esc(t('Front camera only. Center your human face in good light.', 'صرف فرنٹ کیمرہ۔ مناسب روشنی میں اپنا چہرہ دائرے کے درمیان رکھیں۔')) + '</p>' +
          '</div>' +
          '<button type="button" id="ae-selfie-close" class="ae-selfie-close-btn" aria-label="' + esc(t('Close', 'بند کریں')) + '">&times;</button>' +
        '</div>' +
        '<div class="ae-selfie-body">' +
          '<div id="ae-selfie-stage-loading" class="ae-selfie-loading">' +
            '<div class="ae-selfie-spinner" aria-hidden="true"></div>' +
            '<div id="ae-selfie-loading-msg" class="ae-selfie-loading-msg' + uCls + '" role="status" aria-live="polite">' + esc(t('Starting front camera & on-device face check...', 'فرنٹ کیمرہ اور چہرے کی تصدیق شروع ہو رہی ہے...')) + '</div>' +
          '</div>' +

          '<div id="ae-selfie-stage-live" class="ae-selfie-stage-live" hidden>' +
            '<div class="ae-selfie-viewport">' +
              '<video id="ae-selfie-video" class="ae-selfie-video" autoplay muted playsinline></video>' +
              '<svg id="ae-selfie-oval" class="ae-selfie-oval-svg is-scanning" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                '<defs>' +
                  '<mask id="ae-selfie-oval-mask">' +
                    '<rect x="0" y="0" width="320" height="240" fill="#ffffff"/>' +
                    '<ellipse cx="160" cy="118" rx="74" ry="96" fill="#000000"/>' +
                  '</mask>' +
                '</defs>' +
                '<rect class="ae-selfie-scrim-rect" x="0" y="0" width="320" height="240" mask="url(#ae-selfie-oval-mask)"/>' +
                '<ellipse class="ae-selfie-oval-ring" cx="160" cy="118" rx="74" ry="96" fill="none" stroke-width="3.5"/>' +
              '</svg>' +
              '<div id="ae-selfie-pill" class="ae-selfie-pill is-scanning' + uCls + '" role="status" aria-live="polite">' +
                esc(t('Align your face inside the oval', 'اپنا چہرہ دائرے کے اندر رکھیں')) +
              '</div>' +
            '</div>' +
            '<div class="ae-selfie-telemetry">' +
              '<div class="ae-selfie-dots" id="ae-selfie-dots" aria-label="' + esc(t('Verification stability progress', 'تصدیق کی پیشرفت')) + '">' +
                '<span class="ae-selfie-dot" data-dot="0"></span>' +
                '<span class="ae-selfie-dot" data-dot="1"></span>' +
                '<span class="ae-selfie-dot" data-dot="2"></span>' +
                '<span class="ae-selfie-dot" data-dot="3"></span>' +
              '</div>' +
              '<span id="ae-selfie-conf" class="ae-selfie-conf' + uCls + '">' + esc(t('Hold steady (0/4)', 'ساکت رہیں (0/4)')) + '</span>' +
            '</div>' +
            '<div class="ae-selfie-actions">' +
              '<button type="button" id="ae-selfie-capture" class="ae-btn ae-btn-emerald ae-selfie-cta' + uCls + '" disabled>' +
                esc(t('Capture Verified Selfie', 'تصدیق شدہ سیلفی لیں')) +
              '</button>' +
              '<button type="button" id="ae-selfie-cancel-live" class="ae-btn ae-btn-outline' + uCls + '">' +
                esc(t('Cancel', 'منسوخ کریں')) +
              '</button>' +
            '</div>' +
          '</div>' +

          '<div id="ae-selfie-stage-preview" class="ae-selfie-stage-preview" hidden>' +
            '<div class="ae-selfie-preview-ring">' +
              '<img id="ae-selfie-preview-img" class="ae-selfie-preview-img" src="" alt="' + esc(t('Verified selfie preview', 'تصدیق شدہ سیلفی کا پیش نظارہ')) + '" width="220" height="220">' +
            '</div>' +
            '<div class="ae-selfie-verified-badge' + uCls + '">' +
              '' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('verified_user', 20) + '' +
              '<span>' + esc(t('Human Face Verified', 'انسانی چہرے کی تصدیق مکمل')) + '</span>' +
            '</div>' +
            '<p id="ae-selfie-preview-note" class="ae-selfie-preview-note' + uCls + '">' +
              esc(t('This photo will be saved as your Al-Ehsan profile portrait.', 'یہ تصویر آپ کے الاحسان پروفائل کے لیے محفوظ کی جائے گی۔')) +
            '</p>' +
            '<div id="ae-selfie-save-err" class="ae-auth-alert is-danger' + uCls + '" role="alert" hidden></div>' +
            '<div class="ae-selfie-actions">' +
              '<button type="button" id="ae-selfie-use" class="ae-btn ae-btn-emerald ae-selfie-cta' + uCls + '">' +
                esc(t('Use This Selfie', 'یہ سیلفی محفوظ کریں')) +
              '</button>' +
              '<button type="button" id="ae-selfie-retake" class="ae-btn ae-btn-outline' + uCls + '">' +
                esc(t('Retake', 'دوبارہ لیں')) +
              '</button>' +
            '</div>' +
          '</div>' +

          '<div id="ae-selfie-stage-error" class="ae-selfie-stage-error" role="alert" hidden>' +
            '<div class="ae-selfie-err-icon" aria-hidden="true">' + (global.AEAuth && global.AEAuth.icon ? global.AEAuth.icon : function(){return '';})('videocam_off', 20) + '</div>' +
            '<h3 id="ae-selfie-err-title" class="ae-selfie-err-title' + uCls + '"></h3>' +
            '<p id="ae-selfie-err-body" class="ae-selfie-err-body' + uCls + '"></p>' +
            '<div class="ae-selfie-actions">' +
              '<button type="button" id="ae-selfie-retry" class="ae-btn ae-btn-primary ae-selfie-cta' + uCls + '">' +
                esc(t('Try Again', 'دوبارہ کوشش کریں')) +
              '</button>' +
              '<button type="button" id="ae-selfie-cancel-err" class="ae-btn ae-btn-outline' + uCls + '">' +
                esc(t('Cancel', 'منسوخ کریں')) +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    overlay.hidden = false;
    document.documentElement.classList.add('ae-selfie-open');

    var elLoading = document.getElementById('ae-selfie-stage-loading');
    var elLoadingMsg = document.getElementById('ae-selfie-loading-msg');
    var elLive = document.getElementById('ae-selfie-stage-live');
    var elPreview = document.getElementById('ae-selfie-stage-preview');
    var elError = document.getElementById('ae-selfie-stage-error');
    var videoEl = document.getElementById('ae-selfie-video');
    var ovalEl = document.getElementById('ae-selfie-oval');
    var pillEl = document.getElementById('ae-selfie-pill');
    var dotsEl = document.getElementById('ae-selfie-dots');
    var confEl = document.getElementById('ae-selfie-conf');
    var btnCapture = document.getElementById('ae-selfie-capture');
    var btnClose = document.getElementById('ae-selfie-close');
    var btnCancelLive = document.getElementById('ae-selfie-cancel-live');
    var btnCancelErr = document.getElementById('ae-selfie-cancel-err');
    var btnRetry = document.getElementById('ae-selfie-retry');
    var btnRetake = document.getElementById('ae-selfie-retake');
    var btnUse = document.getElementById('ae-selfie-use');
    var imgPreview = document.getElementById('ae-selfie-preview-img');
    var elSaveErr = document.getElementById('ae-selfie-save-err');
    var elErrTitle = document.getElementById('ae-selfie-err-title');
    var elErrBody = document.getElementById('ae-selfie-err-body');

    st.videoEl = videoEl;

    function setStage(stage) {
      st.stage = stage;
      elLoading.hidden = stage !== 'loading';
      elLive.hidden = stage !== 'live';
      elPreview.hidden = stage !== 'preview';
      elError.hidden = stage !== 'error';
    }

    function showErrorStage(titleEn, titleUr, bodyEn, bodyUr) {
      if (st.loopTimer) {
        clearTimeout(st.loopTimer);
        st.loopTimer = null;
      }
      if (st.stream) {
        stopStream(st.stream);
        st.stream = null;
      }
      elErrTitle.textContent = t(titleEn, titleUr);
      elErrBody.textContent = t(bodyEn, bodyUr);
      setStage('error');
      if (btnRetry && typeof btnRetry.focus === 'function') {
        try { btnRetry.focus(); } catch (_) {}
      }
    }

    function updateLiveUi(stateKind, msgEn, msgUr, dotsCount, readyToCapture, scorePct) {
      if (!ovalEl || !pillEl) return;
      ovalEl.classList.remove('is-scanning', 'is-ready', 'is-error');
      pillEl.classList.remove('is-scanning', 'is-ready', 'is-error');
      ovalEl.classList.add('is-' + stateKind);
      pillEl.classList.add('is-' + stateKind);
      pillEl.textContent = t(msgEn, msgUr);

      if (dotsEl) {
        var dots = dotsEl.querySelectorAll('.ae-selfie-dot');
        for (var i = 0; i < dots.length; i++) {
          dots[i].classList.toggle('is-filled', i < dotsCount);
        }
      }
      if (confEl) {
        if (readyToCapture) {
          confEl.textContent = t(
            'Ready (' + scorePct + '% confidence)',
            'تیار (' + scorePct + '% تصدیق)'
          );
        } else {
          confEl.textContent = t(
            'Hold steady (' + dotsCount + '/' + REQUIRED_CONSECUTIVE_FRAMES + ')',
            'ساکت رہیں (' + dotsCount + '/' + REQUIRED_CONSECUTIVE_FRAMES + ')'
          );
        }
      }
      if (btnCapture) {
        btnCapture.disabled = !readyToCapture;
      }
    }

    function resetLiveTracking() {
      st.prevGray = null;
      st.consecutiveValid = 0;
      st.recentMotions = [];
      st.livenessObserved = false;
      st.lastValidResult = null;
      updateLiveUi(
        'scanning',
        'Align your face inside the oval',
        'اپنا چہرہ دائرے کے اندر رکھیں',
        0,
        false,
        0
      );
    }

    function scheduleNextFrame() {
      if (st.destroyed || st.stage !== 'live') return;
      st.loopTimer = setTimeout(runAnalysisTick, ANALYSIS_INTERVAL_MS);
    }

    function runAnalysisTick() {
      if (st.destroyed || st.stage !== 'live') return;
      if (st.analyzing || !videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) {
        scheduleNextFrame();
        return;
      }
      st.analyzing = true;
      analyzeFrame(videoEl, st.prevGray, { autoLoad: false }).then(function (res) {
        st.analyzing = false;
        if (st.destroyed || st.stage !== 'live') return;

        if (res.currentGray) {
          st.prevGray = res.currentGray;
        }

        if (res.ok) {
          st.consecutiveValid = Math.min(REQUIRED_CONSECUTIVE_FRAMES, st.consecutiveValid + 1);
          st.lastValidResult = res;

          if (res.motionDelta !== null) {
            st.recentMotions.push(res.motionDelta);
            if (st.recentMotions.length > LIVENESS_WINDOW_SIZE) {
              st.recentMotions.shift();
            }
            if (res.motionDelta >= 0.4) {
              st.livenessObserved = true;
            }
          }

          var isFrozenStream = false;
          if (!st.livenessObserved && st.recentMotions.length >= LIVENESS_WINDOW_SIZE) {
            var maxMot = 0;
            for (var m = 0; m < st.recentMotions.length; m++) {
              if (st.recentMotions[m] > maxMot) maxMot = st.recentMotions[m];
            }
            if (maxMot < 0.05) {
              isFrozenStream = true;
            }
          }

          var scorePct = Math.round((res.score || 0) * 100);
          var hasNaturalNoise = st.recentMotions.length > 0 && st.recentMotions[st.recentMotions.length - 1] >= 0.05;
          var ready = (st.consecutiveValid >= REQUIRED_CONSECUTIVE_FRAMES) &&
            (st.livenessObserved || (!isFrozenStream && hasNaturalNoise));

          if (isFrozenStream) {
            updateLiveUi(
              'error',
              'Live camera movement required. Gently blink or move slightly.',
              'لائیو کیمرہ حرکت درکار ہے۔ ہلکی سی پلک جھپکائیں یا معمولی حرکت کریں۔',
              st.consecutiveValid,
              false,
              scorePct
            );
          } else if (ready) {
            updateLiveUi(
              'ready',
              'Human face verified! Tap Capture Verified Selfie.',
              'انسانی چہرے کی تصدیق ہو گئی! اب سیلفی لیں۔',
              REQUIRED_CONSECUTIVE_FRAMES,
              true,
              scorePct
            );
          } else {
            updateLiveUi(
              'scanning',
              'Great! Keep looking straight at the camera...',
              'بہترین! کیمرے کی طرف سیدھا دیکھتے رہیں...',
              st.consecutiveValid,
              false,
              scorePct
            );
          }
        } else {
          st.consecutiveValid = 0;
          st.lastValidResult = null;
          var isSevere = (res.code === 'multiple_faces' || res.code === 'non_human_surface' || res.code === 'blank_or_covered');
          updateLiveUi(
            isSevere ? 'error' : 'scanning',
            res.messageEn,
            res.messageUr,
            0,
            false,
            Math.round((res.score || 0) * 100)
          );
        }

        scheduleNextFrame();
      }).catch(function () {
        st.analyzing = false;
        scheduleNextFrame();
      });
    }

    function startCameraAndModel() {
      setStage('loading');
      if (elLoadingMsg) {
        elLoadingMsg.textContent = t(
          'Loading on-device face verification & front camera...',
          'چہرے کی تصدیق اور فرنٹ کیمرہ شروع ہو رہا ہے...'
        );
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        var unsup = describeCameraError({ name: 'NotFoundError' });
        showErrorStage(unsup.titleEn, unsup.titleUr, unsup.bodyEn, unsup.bodyUr);
        return;
      }

      var camPromise = navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });

      var modelPromise = ensureModelLoaded();

      Promise.all([camPromise, modelPromise]).then(function (results) {
        var stream = results[0];
        if (st.destroyed) {
          stopStream(stream);
          return;
        }
        st.stream = stream;
        videoEl.srcObject = stream;
        var playProm = videoEl.play();
        if (playProm && typeof playProm.catch === 'function') {
          playProm.catch(function () {});
        }
        setStage('live');
        resetLiveTracking();
        scheduleNextFrame();
      }).catch(function (err) {
        if (st.destroyed) return;
        // Ensure any acquired camera stream is closed if model loading failed
        camPromise.then(function (s) { stopStream(s); }).catch(function () {});
        var msg = (err && /face-api|model|network/i.test(String(err.message || '')))
          ? {
              titleEn: 'Verification Engine Unavailable',
              titleUr: 'تصدیقی نظام لوڈ نہ ہو سکا',
              bodyEn: 'Could not load on-device face verification models. Refresh and try again.',
              bodyUr: 'چہرے کی تصدیق کی فائلیں لوڈ نہ ہو سکیں۔ صفحہ تازہ کر کے دوبارہ کوشش کریں۔'
            }
          : describeCameraError(err);
        showErrorStage(msg.titleEn, msg.titleUr, msg.bodyEn, msg.bodyUr);
      });
    }

    function handleCaptureClick() {
      if (st.destroyed || st.stage !== 'live' || !videoEl || videoEl.videoWidth === 0) return;
      if (st.consecutiveValid < REQUIRED_CONSECUTIVE_FRAMES) return;

      // Freeze exact snapshot frame on offscreen canvas and re-verify before accepting
      var snapCanvas = document.createElement('canvas');
      snapCanvas.width = videoEl.videoWidth;
      snapCanvas.height = videoEl.videoHeight;
      var snapCtx = snapCanvas.getContext('2d');
      snapCtx.drawImage(videoEl, 0, 0, snapCanvas.width, snapCanvas.height);

      btnCapture.disabled = true;
      updateLiveUi('scanning', 'Verifying captured portrait...', 'لی گئی تصویر کی تصدیق ہو رہی ہے...', REQUIRED_CONSECUTIVE_FRAMES, false, 90);

      analyzeFrame(snapCanvas, st.prevGray, { autoLoad: false, allowStaticForTest: true }).then(function (verRes) {
        if (st.destroyed || st.stage !== 'live') return;
        if (!verRes.ok || !verRes.box) {
          st.consecutiveValid = 0;
          updateLiveUi(
            'error',
            verRes.messageEn || 'Verification failed on snapshot. Please hold steady and try again.',
            verRes.messageUr || 'تصویر کی تصدیق مکمل نہ ہوئی۔ براہِ کرم ساکت رہ کر دوبارہ کوشش کریں۔',
            0,
            false,
            Math.round((verRes.score || 0) * 100)
          );
          return;
        }

        var cropped = cropVerifiedSelfie(snapCanvas, verRes.box);
        st.captured = {
          dataUrl: cropped.dataUrl,
          width: cropped.width,
          height: cropped.height,
          byteSize: cropped.byteSize,
          meta: {
            captureMode: 'live_selfie',
            faceCount: 1,
            score: Number((verRes.score || 0).toFixed(4)),
            sharpness: Math.round(verRes.sharpness || 0),
            lumaMean: Math.round(verRes.lumaMean || 0),
            skinRatio: Number((verRes.skinRatio || 0).toFixed(3)),
            landmarksValid: true,
            anatomyValid: true,
            livenessFrames: Math.max(REQUIRED_CONSECUTIVE_FRAMES, st.consecutiveValid || REQUIRED_CONSECUTIVE_FRAMES),
            width: cropped.width,
            height: cropped.height,
            backend: activeBackend || 'cpu',
            capturedAt: Date.now()
          }
        };

        if (st.loopTimer) {
          clearTimeout(st.loopTimer);
          st.loopTimer = null;
        }
        // Release front camera hardware immediately while user previews or uploads
        if (videoEl) {
          try { videoEl.pause(); } catch (_) {}
          try { videoEl.srcObject = null; } catch (_) {}
        }
        if (st.stream) {
          stopStream(st.stream);
          st.stream = null;
        }
        imgPreview.src = cropped.dataUrl;
        elSaveErr.hidden = true;
        elSaveErr.textContent = '';
        btnUse.disabled = false;
        btnUse.textContent = t('Use This Selfie', 'یہ سیلفی محفوظ کریں');
        setStage('preview');
        try { btnUse.focus(); } catch (_) {}
      }).catch(function () {
        if (st.destroyed || st.stage !== 'live') return;
        st.consecutiveValid = 0;
        updateLiveUi('error', 'Could not verify snapshot. Please try again.', 'تصویر کی تصدیق نہ ہو سکی۔ دوبارہ کوشش کریں۔', 0, false, 0);
      });
    }

    function handleUseSelfie() {
      if (st.destroyed || !st.captured || st.saving) return;
      if (!st.onCaptured) {
        stopActiveSession('done');
        return;
      }
      st.saving = true;
      btnUse.disabled = true;
      btnRetake.disabled = true;
      elSaveErr.hidden = true;
      btnUse.textContent = t('Saving...', 'محفوظ ہو رہا ہے...');

      var result;
      try {
        result = st.onCaptured(st.captured);
      } catch (syncErr) {
        st.saving = false;
        btnUse.disabled = false;
        btnRetake.disabled = false;
        btnUse.textContent = t('Use This Selfie', 'یہ سیلفی محفوظ کریں');
        elSaveErr.textContent = (syncErr && syncErr.message) || t('Failed to save selfie. Please try again.', 'سیلفی محفوظ نہ ہو سکی۔ دوبارہ کوشش کریں۔');
        elSaveErr.hidden = false;
        return;
      }

      if (result && typeof result.then === 'function') {
        result.then(function () {
          stopActiveSession('done');
        }).catch(function (asyncErr) {
          if (st.destroyed) return;
          st.saving = false;
          btnUse.disabled = false;
          btnRetake.disabled = false;
          btnUse.textContent = t('Use This Selfie', 'یہ سیلفی محفوظ کریں');
          elSaveErr.textContent = (asyncErr && asyncErr.message) || t('Failed to upload selfie. Please try again.', 'سیلفی اپ لوڈ نہ ہو سکی۔ دوبارہ کوشش کریں۔');
          elSaveErr.hidden = false;
        });
      } else {
        stopActiveSession('done');
      }
    }

    function handleRetake() {
      if (st.destroyed || st.saving) return;
      st.captured = null;
      if (st.stream && videoEl && videoEl.srcObject) {
        setStage('live');
        resetLiveTracking();
        scheduleNextFrame();
      } else {
        startCameraAndModel();
      }
    }

    // Focus trap + Escape close
    st.keyHandler = function (e) {
      if (!modalState || modalState !== st) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!st.saving) stopActiveSession('cancel');
        return;
      }
      if (e.key !== 'Tab') return;
      var focusables = Array.prototype.slice.call(
        overlay.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !overlay.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !overlay.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', st.keyHandler, true);

    // Suspend camera hardware when backgrounded without discarding captured selfie or in-flight upload
    st.visHandler = function () {
      if (modalState !== st) return;
      if (document.hidden) {
        if (st.loopTimer) {
          clearTimeout(st.loopTimer);
          st.loopTimer = null;
        }
        if (videoEl) {
          try { videoEl.pause(); } catch (_) {}
          try { videoEl.srcObject = null; } catch (_) {}
        }
        if (st.stream) {
          stopStream(st.stream);
          st.stream = null;
        }
      } else if (st.stage === 'live' && !st.stream && !st.destroyed) {
        startCameraAndModel();
      }
    };
    document.addEventListener('visibilitychange', st.visHandler);

    st.hideHandler = function () {
      if (modalState === st) {
        stopActiveSession('cancel');
      }
    };
    global.addEventListener('pagehide', st.hideHandler);

    // Bind buttons
    btnClose.addEventListener('click', function () { if (!st.saving) stopActiveSession('cancel'); });
    btnCancelLive.addEventListener('click', function () { stopActiveSession('cancel'); });
    btnCancelErr.addEventListener('click', function () { stopActiveSession('cancel'); });
    btnRetry.addEventListener('click', startCameraAndModel);
    btnCapture.addEventListener('click', handleCaptureClick);
    btnRetake.addEventListener('click', handleRetake);
    btnUse.addEventListener('click', handleUseSelfie);

    try { btnClose.focus(); } catch (_) {}
    startCameraAndModel();
  }

  global.AESelfie = {
    ensureModelLoaded: ensureModelLoaded,
    analyzeFrame: analyzeFrame,
    cropVerifiedSelfie: cropVerifiedSelfie,
    openSelfieModal: openSelfieModal,
    closeSelfieModal: closeSelfieModal,
    isLoaded: function () { return modelLoaded; },
    getBackend: function () { return activeBackend || (isCpuBackend ? 'cpu' : ''); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
