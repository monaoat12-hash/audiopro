(function () {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const btnClear = document.getElementById('btn-clear');
  const playerCard = document.getElementById('player-card');
  const metaName = document.getElementById('meta-name');
  const metaDur = document.getElementById('meta-dur');
  const trimCanvas = document.getElementById('trim-canvas');
  const lblStart = document.getElementById('lbl-start');
  const lblDur = document.getElementById('lbl-dur');
  const lblEnd = document.getElementById('lbl-end');
  const btnPlay = document.getElementById('btn-play');
  const audioEl = document.getElementById('audio-el');
  const videoEl = document.getElementById('video-el');
  const formatGrid = document.getElementById('format-grid');
  const optBr = document.getElementById('opt-br');
  const optSpeed = document.getElementById('opt-speed');
  const speedLbl = document.getElementById('speed-lbl');
  const optGain = document.getElementById('opt-gain');
  const gainLbl = document.getElementById('gain-lbl');
  const btnConvert = document.getElementById('btn-convert');
  const statusBox = document.getElementById('status-box');
  const resultCard = document.getElementById('result-card');
  const outInfo = document.getElementById('out-info');
  const outPlayer = document.getElementById('out-player');
  const btnDownload = document.getElementById('btn-download');

  const PAGE_LANG = (document.documentElement.lang || 'ar').toLowerCase().slice(0, 2);
  const I18N = {
    ar: {
      selected: 'المحدد',
      play: '▶ تشغيل الجزء المحدد',
      pause: '⏸ إيقاف مؤقت',
      loadedFmt: (f) => `تم التعرف على صيغة الملف (${f}). اضغط على الصيغة المطلوبة للانتقال والتحويل.`,
      loadedUnknown: 'تم تحميل الملف. اختر الصيغة المطلوبة ثم اضغط تحويل.',
      restored: 'تم نقل الملف تلقائياً إلى هذه الأداة. اضغط تحويل الآن.',
      redirecting: (f) => `جاري نقلك مع ملفك إلى أداة التحويل إلى ${f}...`,
      converting: (f) => `جاري قص وتحويل المقطع إلى ${f}...`,
      done: (f) => `تم القص والتحويل إلى ${f} بنجاح!`,
      err: (m) => 'فشل التحويل لهذه الصيغة: ' + m
    },
    en: {
      selected: 'Selected',
      play: '▶ Play Selection',
      pause: '⏸ Pause',
      loadedFmt: (f) => `Detected ${f} file. Click any target format below to switch and convert.`,
      loadedUnknown: 'File loaded. Choose a target format and click Convert.',
      restored: 'File transferred automatically. Click Convert Now to start.',
      redirecting: (f) => `Opening ${f} converter with your file...`,
      converting: (f) => `Trimming and converting to ${f}...`,
      done: (f) => `Converted to ${f} successfully!`,
      err: (m) => 'Conversion failed: ' + m
    },
    fr: {
      selected: 'Sélection',
      play: '▶ Lire la sélection',
      pause: '⏸ Pause',
      loadedFmt: (f) => `Fichier ${f} détecté. Cliquez sur le format souhaité pour convertir.`,
      loadedUnknown: 'Fichier chargé. Choisissez le format et cliquez sur Convertir.',
      restored: 'Fichier transféré automatiquement. Cliquez sur Convertir.',
      redirecting: (f) => `Ouverture du convertisseur ${f} avec votre fichier...`,
      converting: (f) => `Découpage et conversion en ${f}...`,
      done: (f) => `Converti en ${f} avec succès !`,
      err: (m) => 'Échec de la conversion : ' + m
    },
    de: {
      selected: 'Auswahl',
      play: '▶ Auswahl abspielen',
      pause: '⏸ Pause',
      loadedFmt: (f) => `${f}-Datei erkannt. Klicken Sie auf ein Zielformat zum Konvertieren.`,
      loadedUnknown: 'Datei geladen. Zielformat wählen und auf Konvertieren klicken.',
      restored: 'Datei automatisch übernommen. Klicken Sie jetzt auf Konvertieren.',
      redirecting: (f) => `Öffne ${f}-Konverter mit Ihrer Datei...`,
      converting: (f) => `Schneiden und Konvertieren in ${f}...`,
      done: (f) => `Erfolgreich in ${f} konvertiert!`,
      err: (m) => 'Konvertierung fehlgeschlagen: ' + m
    },
    es: {
      selected: 'Selección',
      play: '▶ Reproducir selección',
      pause: '⏸ Pausa',
      loadedFmt: (f) => `Archivo ${f} detectado. Haz clic en el formato deseado para convertir.`,
      loadedUnknown: 'Archivo cargado. Elige el formato y haz clic en Convertir.',
      restored: 'Archivo transferido automáticamente. Haz clic en Convertir ahora.',
      redirecting: (f) => `Abriendo conversor a ${f} con tu archivo...`,
      converting: (f) => `Recortando y convirtiendo a ${f}...`,
      done: (f) => `¡Convertido a ${f} con éxito!`,
      err: (m) => 'Error al convertir: ' + m
    }
  };
  const T = I18N[PAGE_LANG] || I18N.en;

  function getLangPrefix() {
    return ['en', 'fr', 'de', 'es'].includes(PAGE_LANG) ? `/${PAGE_LANG}/` : '/';
  }

  const bodyDs = document.body.dataset;
  const defaultFmt = bodyDs.defaultFmt || 'mp3';
  if (bodyDs.defaultGain) {
    optGain.value = bodyDs.defaultGain;
    gainLbl.textContent = optGain.value + '%';
  }
  if (bodyDs.defaultSpeed) {
    optSpeed.value = bodyDs.defaultSpeed;
    speedLbl.textContent = optSpeed.value + 'x';
  }

  const state = {
    file: null,
    audioBuffer: null,
    peaks: [],
    duration: 0,
    startSec: 0,
    endSec: 0,
    playhead: -1,
    targetFmt: defaultFmt,
    mediaUrl: null,
    outUrl: null,
    isVideo: false,
    activeEl: null,
    ffmpeg: null
  };

  function syncFormatUI(fmt) {
    state.targetFmt = fmt;
    formatGrid.querySelectorAll('.format-btn').forEach((b) => {
      b.classList.toggle('selected', b.dataset.fmt === fmt);
    });
  }
  syncFormatUI(defaultFmt);

  // --- IndexedDB Shared File Transfer Across Subpages ---
  const DB_NAME = 'audiopro_shared_db';
  const STORE_NAME = 'pending_file';

  function openSharedDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('NO_IDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveSharedState(overrideFmt) {
    if (!state.file) return;
    try {
      const db = await openSharedDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          blob: state.file,
          name: state.file.name,
          type: state.file.type || 'application/octet-stream',
          startSec: state.startSec,
          endSec: state.endSec,
          targetFmt: overrideFmt || state.targetFmt,
          br: optBr.value,
          speed: optSpeed.value,
          gain: optGain.value,
          savedAt: Date.now()
        }, 'current');
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function loadSharedState() {
    try {
      const db = await openSharedDB();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get('current');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!rec || !rec.blob) return null;
      if (Date.now() - (rec.savedAt || 0) > 15 * 60 * 1000) return null;
      return rec;
    } catch (_) {
      return null;
    }
  }

  async function clearSharedState() {
    try {
      const db = await openSharedDB();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete('current');
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (_) {}
  }

  function getCurrentPageName() {
    let seg = location.pathname.split('/').pop().toLowerCase();
    let p = seg || 'index.html';
    if (!p) p = 'index.html';
    if (!p.endsWith('.html')) p += '.html';
    return p;
  }

  const KNOWN_FMTS = new Set(['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'webm', 'wma', 'ac3', 'aiff', 'mp2', 'caf', 'opus', 'amr', 'alac']);
  const MIME_TO_FMT = {
    'audio/mpeg': 'mp3', 'audio/mp3': 'mp3',
    'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
    'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a',
    'audio/aac': 'aac', 'audio/aacp': 'aac',
    'audio/ogg': 'ogg', 'application/ogg': 'ogg',
    'audio/flac': 'flac', 'audio/x-flac': 'flac',
    'audio/webm': 'webm', 'video/webm': 'webm',
    'audio/x-ms-wma': 'wma',
    'audio/ac3': 'ac3',
    'audio/aiff': 'aiff', 'audio/x-aiff': 'aiff', 'audio/mp2': 'mp2', 'audio/x-caf': 'caf', 'audio/opus': 'opus', 'audio/amr': 'amr'
  };

  function detectSourceFmt(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (KNOWN_FMTS.has(ext)) return ext;
    if (file.type && MIME_TO_FMT[file.type.toLowerCase()]) return MIME_TO_FMT[file.type.toLowerCase()];
    return null;
  }

  function resolveTargetPage(file, targetFmt) {
    const srcFmt = detectSourceFmt(file);
    if (srcFmt && KNOWN_FMTS.has(targetFmt)) {
      return `${srcFmt}-to-${targetFmt}.html`;
    }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const isVid = file.type.startsWith('video/') || ['mp4', 'mov', 'mkv', 'avi', 'm4v'].includes(ext);
    if (isVid) return targetFmt === 'mp3' ? 'mp4-to-mp3.html' : 'video-to-audio.html';
    return null;
  }

  const setStatus = (t, m) => { statusBox.className = 'status-box ' + t; statusBox.textContent = m; };
  const fmtTime = (s) => {
    const tot = Math.max(0, Math.floor(s));
    const m = String(Math.floor(tot / 60)).padStart(2, '0');
    const sec = String(tot % 60).padStart(2, '0');
    const tenths = Math.floor((s - tot) * 10);
    return `${m}:${sec}.${tenths}`;
  };

  function drawTrimBar() {
    const ctx = trimCanvas.getContext('2d');
    const w = trimCanvas.width, h = trimCanvas.height, pad = 18;
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, w, h);

    const usable = w - 2 * pad, dur = state.duration || 1;
    const secToX = (s) => pad + (s / dur) * usable;

    if (state.peaks.length) {
      const mid = h / 2;
      for (let i = 0; i < state.peaks.length; i++) {
        const x = pad + (i / state.peaks.length) * usable;
        const s = (i / state.peaks.length) * dur;
        ctx.fillStyle = (s >= state.startSec && s <= state.endSec) ? '#38bdf8' : '#334155';
        const bh = Math.max(3, state.peaks[i] * h * 0.72);
        ctx.fillRect(x, mid - bh / 2, Math.max(1.5, usable / state.peaks.length - 1), bh);
      }
    }

    const lx = secToX(state.startSec), rx = secToX(state.endSec);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(lx, 0, rx - lx, h);

    if (state.playhead >= state.startSec && state.playhead <= state.endSec) {
      const px = secToX(state.playhead);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(lx - 6, 4, 12, h - 8);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(rx - 6, 4, 12, h - 8);
  }

  function updateLabels() {
    lblStart.textContent = fmtTime(state.startSec);
    lblEnd.textContent = fmtTime(state.endSec);
    lblDur.textContent = `${T.selected}: ${(state.endSec - state.startSec).toFixed(1)}s`;
  }

  let activeHandle = 0;
  trimCanvas.addEventListener('pointerdown', (e) => {
    const rect = trimCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (trimCanvas.width / rect.width);
    const pad = 18, usable = trimCanvas.width - 2 * pad, dur = state.duration || 1;
    const lx = pad + (state.startSec / dur) * usable, rx = pad + (state.endSec / dur) * usable;
    activeHandle = Math.abs(x - lx) <= Math.abs(x - rx) ? 1 : 2;
    trimCanvas.setPointerCapture(e.pointerId);
  });

  trimCanvas.addEventListener('pointermove', (e) => {
    if (!activeHandle) return;
    const rect = trimCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (trimCanvas.width / rect.width);
    const pad = 18, usable = trimCanvas.width - 2 * pad, dur = state.duration || 1;
    const sec = Math.max(0, Math.min(dur, ((x - pad) / usable) * dur));
    if (activeHandle === 1) {
      state.startSec = Math.min(sec, state.endSec - 0.3);
      if (state.activeEl && state.activeEl.paused) state.activeEl.currentTime = state.startSec;
    } else {
      state.endSec = Math.max(sec, state.startSec + 0.3);
    }
    updateLabels();
    drawTrimBar();
  });

  trimCanvas.addEventListener('pointerup', () => { activeHandle = 0; saveSharedState(); });

  function computePeaks(buffer) {
    const data = buffer.getChannelData(0), count = 120, step = Math.max(1, Math.floor(data.length / count));
    const p = [];
    for (let i = 0; i < count; i++) {
      let max = 0;
      for (let j = 0; j < step; j++) {
        const v = Math.abs(data[i * step + j] || 0);
        if (v > max) max = v;
      }
      p.push(max);
    }
    return p;
  }

  async function loadMedia(file, restored) {
    state.file = file;
    state.isVideo = file.type.startsWith('video/');
    if (state.mediaUrl) URL.revokeObjectURL(state.mediaUrl);
    state.mediaUrl = URL.createObjectURL(file);

    audioEl.pause(); videoEl.pause();
    state.activeEl = state.isVideo ? videoEl : audioEl;
    videoEl.style.display = state.isVideo ? 'block' : 'none';
    state.activeEl.src = state.mediaUrl;

    await new Promise((res) => { state.activeEl.onloadedmetadata = res; setTimeout(res, 1500); });
    state.duration = state.activeEl.duration && Number.isFinite(state.activeEl.duration) ? state.activeEl.duration : 10;
    state.startSec = 0; state.endSec = state.duration; state.playhead = -1; state.peaks = [];

    try {
      const ab = await file.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const dec = await ctx.decodeAudioData(ab);
      await ctx.close();
      state.audioBuffer = dec; state.duration = dec.duration; state.endSec = dec.duration;
      state.peaks = computePeaks(dec);
    } catch (_) {}

    if (restored && typeof restored.startSec === 'number' && typeof restored.endSec === 'number') {
      if (restored.endSec > restored.startSec && restored.endSec <= state.duration + 0.5) {
        state.startSec = Math.max(0, restored.startSec);
        state.endSec = Math.min(state.duration, restored.endSec);
      }
    }

    metaName.textContent = file.name;
    metaDur.textContent = state.duration.toFixed(1) + 's';
    playerCard.classList.add('visible');
    resultCard.classList.remove('visible');
    btnConvert.disabled = false;
    updateLabels(); drawTrimBar();

    if (restored) {
      setStatus('success', T.restored);
    } else {
      await saveSharedState();
      const detected = detectSourceFmt(file);
      setStatus('success', detected ? T.loadedFmt(detected.toUpperCase()) : T.loadedUnknown);
    }
  }

  let rafId = null;
  function watchPlay() {
    const el = state.activeEl;
    if (!el || el.paused) return;
    state.playhead = el.currentTime;
    drawTrimBar();
    if (el.currentTime >= state.endSec) { el.pause(); btnPlay.textContent = T.play; return; }
    rafId = requestAnimationFrame(watchPlay);
  }

  btnPlay.addEventListener('click', () => {
    const el = state.activeEl;
    if (!el) return;
    if (!el.paused) {
      el.pause(); if (rafId) cancelAnimationFrame(rafId); btnPlay.textContent = T.play;
    } else {
      el.currentTime = state.startSec; el.playbackRate = parseFloat(optSpeed.value) || 1.0;
      el.play(); btnPlay.textContent = T.pause; watchPlay();
    }
  });

  async function toBlobURL(url, mime) {
    const resp = await fetch(url);
    const buf = await resp.arrayBuffer();
    return URL.createObjectURL(new Blob([buf], { type: mime }));
  }

  async function ensureFFmpeg() {
    if (state.ffmpeg) return state.ffmpeg;
    if (state.ffmpegPromise) return state.ffmpegPromise;
    if (!window.FFmpegWASM || !window.FFmpegWASM.FFmpeg) throw new Error('WASM_UNAVAILABLE');
    state.ffmpegPromise = (async () => {
      const ffmpeg = new window.FFmpegWASM.FFmpeg();
      const baseESM = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
      const [workerURL, coreURL, wasmURL] = await Promise.all([
        toBlobURL('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/814.ffmpeg.js', 'text/javascript'),
        toBlobURL(`${baseESM}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${baseESM}/ffmpeg-core.wasm`, 'application/wasm')
      ]);
      await ffmpeg.load({ classWorkerURL: workerURL, coreURL, wasmURL });
      state.ffmpeg = ffmpeg;
      return ffmpeg;
    })();
    try {
      return await state.ffmpegPromise;
    } catch (e) {
      state.ffmpegPromise = null;
      throw e;
    }
  }

  function floatTo16Bit(arr) {
    const out = new Int16Array(arr.length);
    for (let i = 0; i < arr.length; i++) {
      const s = Math.max(-1, Math.min(1, arr[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('SCRIPT_LOAD_FAILED'));
      document.head.appendChild(s);
    });
  }

  async function encodeAmrBlob(buffer, startS, endS, gain) {
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/benz-amr-recorder@latest/BenzAMRRecorder.min.js');
    if (!window.BenzAMRRecorder) throw new Error('AMR_ENCODER_UNAVAILABLE');
    const wavBlob = encodeWavFallback(buffer, startS, endS, gain);
    const amr = new window.BenzAMRRecorder();
    await amr.initWithBlob(wavBlob);
    const out = amr.getBlob();
    if (!out || out.size === 0) throw new Error('AMR_EMPTY');
    return out;
  }

  async function encodeOpusMediaRecorder(buffer, startS, endS, gain, speed) {
    const mime = MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
      ? 'audio/ogg;codecs=opus'
      : (MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '');
    if (!mime) throw new Error('OPUS_NOT_SUPPORTED');
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const dest = ctx.createMediaStreamDestination();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = speed;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(dest);
    const rec = new MediaRecorder(dest.stream, { mimeType: mime });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    const done = new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime })); });
    const dur = Math.max(0.2, (endS - startS) / speed);
    rec.start();
    src.start(0, startS, endS - startS);
    setTimeout(() => { try { rec.stop(); src.stop(); } catch (_) {} ctx.close().catch(() => {}); }, dur * 1000 + 180);
    return done;
  }

  function encodeMp3Fast(buffer, startS, endS, gain, kbps) {
    const sr = buffer.sampleRate, ch = buffer.numberOfChannels;
    const sIdx = Math.floor(startS * sr), eIdx = Math.min(buffer.length, Math.floor(endS * sr));
    const sliceCh = (c) => {
      const src = buffer.getChannelData(c).subarray(sIdx, eIdx);
      const scaled = new Float32Array(src.length);
      for (let i = 0; i < src.length; i++) scaled[i] = Math.max(-1, Math.min(1, src[i] * gain));
      return floatTo16Bit(scaled);
    };
    const left = sliceCh(0), right = ch > 1 ? sliceCh(1) : left;
    const enc = new window.lamejs.Mp3Encoder(ch, sr, kbps);
    const chunks = [], block = 1152;
    for (let i = 0; i < left.length; i += block) {
      const l = left.subarray(i, i + block);
      const buf = ch === 1 ? enc.encodeBuffer(l) : enc.encodeBuffer(l, right.subarray(i, i + block));
      if (buf.length > 0) chunks.push(buf);
    }
    const end = enc.flush();
    if (end.length > 0) chunks.push(end);
    return new Blob(chunks, { type: 'audio/mp3' });
  }

  function encodeWavFallback(buffer, startS, endS, gain) {
    const sr = buffer.sampleRate, ch = buffer.numberOfChannels;
    const sIdx = Math.floor(startS * sr), eIdx = Math.min(buffer.length, Math.floor(endS * sr));
    const len = Math.max(1, eIdx - sIdx), dataBytes = len * ch * 2;
    const ab = new ArrayBuffer(44 + dataBytes), view = new DataView(ab);
    const ws = (o, str) => { for (let i = 0; i < str.length; i++) view.setUint8(o + i, str.charCodeAt(i)); };
    ws(0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); ws(8, 'WAVE');
    ws(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, ch, true); view.setUint32(24, sr, true);
    view.setUint32(28, sr * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true);
    ws(36, 'data'); view.setUint32(40, dataBytes, true);
    let off = 44;
    const chans = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
    for (let i = sIdx; i < eIdx; i++) {
      for (let c = 0; c < ch; c++) {
        const v = Math.max(-1, Math.min(1, chans[c][i] * gain));
        view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  btnConvert.addEventListener('click', async () => {
    if (!state.file) return;
    btnConvert.disabled = true;
    resultCard.classList.remove('visible');
    setStatus('info', T.converting(state.targetFmt.toUpperCase()));

    const baseName = state.file.name.replace(/\.[^.]+$/, '');
    const speed = parseFloat(optSpeed.value) || 1.0;
    const gain = (parseInt(optGain.value, 10) || 100) / 100;
    const br = optBr.value, kbps = parseInt(br, 10) || 192;

    try {
      let outBlob = null, finalExt = state.targetFmt;
      if (state.targetFmt === 'amr' && state.audioBuffer) {
        outBlob = await encodeAmrBlob(state.audioBuffer, state.startSec, state.endSec, gain);
      } else if (state.targetFmt === 'wav' && Math.abs(speed - 1.0) <= 0.05 && state.audioBuffer) {
        outBlob = encodeWavFallback(state.audioBuffer, state.startSec, state.endSec, gain);
      } else if (state.targetFmt === 'mp3' && Math.abs(speed - 1.0) <= 0.05 && state.audioBuffer && window.lamejs) {
        outBlob = encodeMp3Fast(state.audioBuffer, state.startSec, state.endSec, gain, kbps);
      } else {
        try {
          const ff = await ensureFFmpeg();
          const buildCodecArgs = (fmt, useNativeFallback) => {
            if (fmt === 'mp3') return ['-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', br];
            if (fmt === 'wav') return ['-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le'];
            if (fmt === 'ogg') {
              return useNativeFallback
                ? ['-f', 'ogg', '-ar', '44100', '-ac', '2', '-c:a', 'vorbis', '-strict', '-2', '-b:a', br]
                : ['-f', 'ogg', '-ar', '44100', '-ac', '2', '-c:a', 'libvorbis', '-b:a', br];
            }
            if (fmt === 'webm') {
              return useNativeFallback
                ? ['-f', 'webm', '-ar', '44100', '-ac', '2', '-c:a', 'vorbis', '-strict', '-2', '-b:a', br]
                : ['-f', 'webm', '-ar', '48000', '-ac', '2', '-c:a', 'libopus', '-b:a', br];
            }
            if (fmt === 'm4a') return ['-f', 'ipod', '-ar', '44100', '-ac', '2', '-c:a', 'aac', '-b:a', br];
            if (fmt === 'aac') return ['-f', 'adts', '-ar', '44100', '-ac', '2', '-c:a', 'aac', '-b:a', br];
            if (fmt === 'flac') return ['-ar', '44100', '-ac', '2', '-c:a', 'flac'];
            if (fmt === 'wma') return ['-f', 'asf', '-ar', '44100', '-ac', '2', '-c:a', 'wmav2', '-b:a', br];
            if (fmt === 'ac3') return ['-f', 'ac3', '-ar', '48000', '-ac', '2', '-c:a', 'ac3', '-b:a', br];
            if (fmt === 'aiff') return ['-f', 'aiff', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16be'];
            if (fmt === 'mp2') return ['-f', 'mp2', '-ar', '44100', '-ac', '2', '-c:a', 'mp2', '-b:a', br];
            if (fmt === 'caf') return ['-f', 'caf', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16be'];
            if (fmt === 'alac') return ['-f', 'mp4', '-ar', '44100', '-ac', '2', '-c:a', 'alac'];
            if (fmt === 'opus') return useNativeFallback
              ? ['-f', 'ogg', '-ar', '48000', '-ac', '2', '-c:a', 'opus', '-strict', '-2', '-b:a', br]
              : ['-f', 'ogg', '-ar', '48000', '-ac', '2', '-c:a', 'libopus', '-b:a', br];
            return ['-b:a', br];
          };

          const runFF = async (inFileName, rawBytes, trimInsideFF, useNativeFallback) => {
            const outName = state.targetFmt === 'alac' ? 'output.m4a' : ('output.' + state.targetFmt);
            await ff.writeFile(inFileName, rawBytes);
            const args = ['-y', '-i', inFileName];
            if (trimInsideFF) {
              args.push('-ss', state.startSec.toFixed(2), '-t', (state.endSec - state.startSec).toFixed(2));
            }
            args.push('-vn', '-sn', '-dn');
            const filters = [];
            if (Math.abs(speed - 1.0) > 0.05) filters.push(`atempo=${speed.toFixed(1)}`);
            if (trimInsideFF && Math.abs(gain - 1.0) > 0.05) filters.push(`volume=${gain.toFixed(2)}`);
            if (filters.length) args.push('-af', filters.join(','));
            args.push(...buildCodecArgs(state.targetFmt, useNativeFallback), outName);

            const exitCode = await ff.exec(args);
            let data = null;
            if (exitCode === 0) {
              data = await ff.readFile(outName);
            }
            try { await ff.deleteFile(inFileName); } catch (_) {}
            try { await ff.deleteFile(outName); } catch (_) {}
            if (exitCode !== 0 || !data || data.byteLength === 0) {
              throw new Error('FFMPEG_EXIT_' + exitCode);
            }
            return data;
          };

          let data = null;
          if (state.audioBuffer) {
            const cleanWav = encodeWavFallback(state.audioBuffer, state.startSec, state.endSec, gain);
            const wavBytes = new Uint8Array(await cleanWav.arrayBuffer());
            try {
              data = await runFF('clean.wav', wavBytes, false, false);
            } catch (wavErr) {
              if (state.targetFmt === 'ogg' || state.targetFmt === 'webm' || state.targetFmt === 'opus') {
                data = await runFF('clean.wav', wavBytes, false, true);
              } else {
                throw wavErr;
              }
            }
          } else {
            const inExt = (state.file.name.split('.').pop() || 'mp3').toLowerCase();
            const rawBytes = new Uint8Array(await state.file.arrayBuffer());
            try {
              data = await runFF('input.' + inExt, rawBytes, true, false);
            } catch (firstErr) {
              if (state.targetFmt === 'ogg' || state.targetFmt === 'webm' || state.targetFmt === 'opus') {
                data = await runFF('input.' + inExt, rawBytes, true, true);
              } else {
                throw firstErr;
              }
            }
          }
          const mimeType = state.targetFmt === 'webm' ? 'audio/webm' : ('audio/' + state.targetFmt);
          outBlob = new Blob([data.buffer], { type: mimeType });
        } catch (wasmErr) {
          const isNormalExitErr = wasmErr && typeof wasmErr.message === 'string' && wasmErr.message.startsWith('FFMPEG_EXIT_');
          if (!isNormalExitErr) {
            try { if (state.ffmpeg && typeof state.ffmpeg.terminate === 'function') state.ffmpeg.terminate(); } catch (_) {}
            state.ffmpeg = null;
          }
          if (state.targetFmt === 'opus' && state.audioBuffer && window.MediaRecorder) {
            outBlob = await encodeOpusMediaRecorder(state.audioBuffer, state.startSec, state.endSec, gain, speed);
            finalExt = 'opus';
          } else if (state.targetFmt === 'amr' && state.audioBuffer) {
            outBlob = await encodeAmrBlob(state.audioBuffer, state.startSec, state.endSec, gain);
            finalExt = 'amr';
          } else if (state.targetFmt === 'mp3' && state.audioBuffer && window.lamejs) {
            outBlob = encodeMp3Fast(state.audioBuffer, state.startSec, state.endSec, gain, kbps);
            finalExt = 'mp3';
          } else if (state.targetFmt === 'wav' && state.audioBuffer) {
            outBlob = encodeWavFallback(state.audioBuffer, state.startSec, state.endSec, gain);
            finalExt = 'wav';
          } else {
            throw wasmErr;
          }
        }
      }

      if (state.outUrl) URL.revokeObjectURL(state.outUrl);
      state.outUrl = URL.createObjectURL(outBlob);
      const dlExt = finalExt === 'alac' ? 'm4a' : finalExt;
      const dlName = `${baseName}_cut.${dlExt}`;
      btnDownload.href = state.outUrl; btnDownload.download = dlName;
      outInfo.textContent = `${dlName} • ${(outBlob.size / 1024).toFixed(1)} KB`;
      if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm'].includes(finalExt)) {
        outPlayer.style.display = 'block'; outPlayer.src = state.outUrl;
      } else {
        outPlayer.style.display = 'none';
      }
      resultCard.classList.add('visible');
      setStatus('success', T.done(finalExt.toUpperCase()));
    } catch (err) {
      setStatus('error', T.err(err.message || 'MP3 / WAV'));
    } finally {
      btnConvert.disabled = false;
    }
  });

  formatGrid.addEventListener('click', async (e) => {
    const b = e.target.closest('.format-btn');
    if (!b) return;
    const fmt = b.dataset.fmt;
    syncFormatUI(fmt);

    if (state.file) {
      const targetPage = resolveTargetPage(state.file, fmt);
      const currentPage = getCurrentPageName();
      if (targetPage && targetPage !== currentPage) {
        setStatus('info', T.redirecting(fmt.toUpperCase()));
        await saveSharedState(fmt);
        window.location.href = getLangPrefix() + targetPage;
      }
    }
  });

  // Preserve uploaded file when clicking any footer tool link
  document.querySelectorAll('.tools-footer-grid a').forEach((link) => {
    link.addEventListener('click', async (e) => {
      if (!state.file) return;
      const href = link.getAttribute('href');
      if (!href || href === getCurrentPageName()) return;
      e.preventDefault();
      await saveSharedState();
      window.location.href = href.startsWith('/') ? href : (getLangPrefix() + href);
    });
  });

  optSpeed.addEventListener('input', () => { speedLbl.textContent = optSpeed.value + 'x'; saveSharedState(); });
  optGain.addEventListener('input', () => { gainLbl.textContent = optGain.value + '%'; saveSharedState(); });
  optBr.addEventListener('change', () => { saveSharedState(); });

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => { e.preventDefault(); dropzone.classList.remove('dragover'); if (e.dataTransfer && e.dataTransfer.files[0]) loadMedia(e.dataTransfer.files[0]); });
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) loadMedia(e.target.files[0]); });
  btnClear.addEventListener('click', async () => {
    audioEl.pause(); videoEl.pause();
    state.file = null; fileInput.value = '';
    playerCard.classList.remove('visible'); resultCard.classList.remove('visible');
    btnConvert.disabled = true; statusBox.className = 'status-box';
    await clearSharedState();
  });

  // Auto-restore file transferred from another subpage
  (async function initRestore() {
    const rec = await loadSharedState();
    if (!rec) return;
    if (rec.br) optBr.value = rec.br;
    if (rec.speed && !bodyDs.defaultSpeed) {
      optSpeed.value = rec.speed;
      speedLbl.textContent = optSpeed.value + 'x';
    }
    if (rec.gain && !bodyDs.defaultGain) {
      optGain.value = rec.gain;
      gainLbl.textContent = optGain.value + '%';
    }
    if (rec.targetFmt && getCurrentPageName() === 'video-to-audio.html') {
      syncFormatUI(rec.targetFmt);
    }
    const restoredFile = new File([rec.blob], rec.name || 'audio.mp3', { type: rec.type || 'audio/mpeg' });
    loadMedia(restoredFile, rec);
  })();
})();