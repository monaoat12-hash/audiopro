(function () {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  if (fileInput) fileInput.multiple = true;

  const btnClear = document.getElementById('btn-clear');
  const playerCard = document.getElementById('player-card');
  const metaName = document.getElementById('meta-name');
  const metaDur = document.getElementById('meta-dur');
  const trimCanvas = document.getElementById('trim-canvas');
  const trimWrap = trimCanvas ? trimCanvas.closest('.trim-wrap') : null;
  const trimInfo = document.querySelector('.trim-info');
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
  if (btnDownload) btnDownload.dataset.origText = btnDownload.textContent;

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
      err: (m) => 'فشل التحويل لهذه الصيغة: ' + m,
      fadeLabel: 'تدرج الصوت (Fade In / Out)',
      renamePh: 'اسم الملف عند التنزيل',
      largeWarn: 'ملاحظة: حجم الملف كبير (>150 MB) وقد يستغرق وقتاً أطول على الهاتف.',
      batchLoaded: (n) => `تمت إضافة ${n} ملفات للتحويل المتعدد. اختر الصيغة واضغط تحويل الآن.`,
      batchItemWait: 'في الانتظار',
      batchItemRun: 'جاري التحويل...',
      batchItemDone: 'جاهز',
      batchItemErr: 'فشل',
      batchProgress: (i, n, name, pct) => `تحويل (${i}/${n}): ${name} — ${pct}%`,
      batchDone: (ok, n) => `اكتمل تحويل ${ok} من أصل ${n} ملفات!`,
      dlAll: 'تنزيل جميع الملفات',
      dlOne: 'تنزيل',
      filesUnit: 'ملفات'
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
      err: (m) => 'Conversion failed: ' + m,
      fadeLabel: 'Fade In / Out (2s)',
      renamePh: 'Output filename',
      largeWarn: 'Note: Large file (>150 MB) may take longer on mobile devices.',
      batchLoaded: (n) => `Queued ${n} files for batch conversion. Choose format and click Convert.`,
      batchItemWait: 'Waiting',
      batchItemRun: 'Converting...',
      batchItemDone: 'Ready',
      batchItemErr: 'Failed',
      batchProgress: (i, n, name, pct) => `Converting (${i}/${n}): ${name} — ${pct}%`,
      batchDone: (ok, n) => `Finished converting ${ok} of ${n} files!`,
      dlAll: 'Download All Files',
      dlOne: 'Download',
      filesUnit: 'files'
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
      err: (m) => 'Échec de la conversion : ' + m,
      fadeLabel: 'Fondu entrée / sortie (2s)',
      renamePh: 'Nom du fichier final',
      largeWarn: 'Note : fichier volumineux (>150 Mo), le traitement peut être plus long sur mobile.',
      batchLoaded: (n) => `${n} fichiers prêts pour la conversion par lot.`,
      batchItemWait: 'En attente',
      batchItemRun: 'Conversion...',
      batchItemDone: 'Prêt',
      batchItemErr: 'Échec',
      batchProgress: (i, n, name, pct) => `Conversion (${i}/${n}) : ${name} — ${pct}%`,
      batchDone: (ok, n) => `${ok} sur ${n} fichiers convertis !`,
      dlAll: 'Tout télécharger',
      dlOne: 'Télécharger',
      filesUnit: 'fichiers'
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
      err: (m) => 'Konvertierung fehlgeschlagen: ' + m,
      fadeLabel: 'Ein- / Ausblenden (2s)',
      renamePh: 'Dateiname für Download',
      largeWarn: 'Hinweis: Große Datei (>150 MB) kann auf Mobilgeräten länger dauern.',
      batchLoaded: (n) => `${n} Dateien zur Stapelkonvertierung bereit.`,
      batchItemWait: 'Wartend',
      batchItemRun: 'Konvertiere...',
      batchItemDone: 'Fertig',
      batchItemErr: 'Fehler',
      batchProgress: (i, n, name, pct) => `Konvertiere (${i}/${n}): ${name} — ${pct}%`,
      batchDone: (ok, n) => `${ok} von ${n} Dateien konvertiert!`,
      dlAll: 'Alle herunterladen',
      dlOne: 'Laden',
      filesUnit: 'Dateien'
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
      err: (m) => 'Error al convertir: ' + m,
      fadeLabel: 'Fundido entrada / salida (2s)',
      renamePh: 'Nombre del archivo final',
      largeWarn: 'Nota: Archivo grande (>150 MB), puede tardar más en móviles.',
      batchLoaded: (n) => `${n} archivos listos para conversión múltiple.`,
      batchItemWait: 'En espera',
      batchItemRun: 'Convirtiendo...',
      batchItemDone: 'Listo',
      batchItemErr: 'Error',
      batchProgress: (i, n, name, pct) => `Convirtiendo (${i}/${n}): ${name} — ${pct}%`,
      batchDone: (ok, n) => `¡Convertidos ${ok} de ${n} archivos!`,
      dlAll: 'Descargar todos',
      dlOne: 'Descargar',
      filesUnit: 'archivos'
    }
  };
  const T = I18N[PAGE_LANG] || I18N.en;

  // Inject dynamic UI controls (Fade toggle, Progress bar, Rename input, Batch list)
  let optFade = null;
  const settingsGrid = document.querySelector('.settings-grid');
  if (settingsGrid) {
    const fadeWrap = document.createElement('div');
    fadeWrap.className = 'field';
    fadeWrap.innerHTML = `<label>&nbsp;</label><label class="fade-toggle"><input type="checkbox" id="opt-fade" /><span>${T.fadeLabel}</span></label>`;
    settingsGrid.appendChild(fadeWrap);
    optFade = document.getElementById('opt-fade');
  }

  let outNameInput = null;
  let outExtLabel = null;
  if (resultCard && btnDownload) {
    const renameRow = document.createElement('div');
    renameRow.className = 'rename-row';
    renameRow.innerHTML = `<input type="text" id="out-name-input" aria-label="${T.renamePh}" placeholder="${T.renamePh}" /><span class="rename-ext" id="out-ext-lbl">.mp3</span>`;
    resultCard.insertBefore(renameRow, btnDownload);
    outNameInput = document.getElementById('out-name-input');
    outExtLabel = document.getElementById('out-ext-lbl');
    outNameInput.addEventListener('input', () => {
      const clean = (outNameInput.value || 'audio_cut').replace(/[\\/:*?"<>|]/g, '_');
      btnDownload.download = clean + (outExtLabel.textContent || '');
    });
  }

  const batchListEl = document.createElement('div');
  batchListEl.className = 'batch-list';
  if (playerCard) playerCard.appendChild(batchListEl);

  const statusTextEl = document.createElement('div');
  const progressWrap = document.createElement('div');
  progressWrap.className = 'progress-wrap';
  progressWrap.style.display = 'none';
  const progressFill = document.createElement('div');
  progressFill.className = 'progress-fill';
  progressWrap.appendChild(progressFill);
  statusBox.textContent = '';
  statusBox.appendChild(statusTextEl);
  statusBox.appendChild(progressWrap);

  function setStatus(type, msg, pct) {
    statusBox.className = 'status-box ' + type;
    statusTextEl.textContent = msg;
    if (typeof pct === 'number' && Number.isFinite(pct)) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      progressWrap.style.display = 'block';
      progressFill.style.width = clamped + '%';
    } else {
      progressWrap.style.display = 'none';
      progressFill.style.width = '0%';
    }
  }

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
    files: [],
    batchResults: [],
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
    ffmpeg: null,
    ffmpegPromise: null,
    onFFProgress: null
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
    if (!state.file || state.files.length > 1) return;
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

  function setSingleModeUI(isSingle) {
    if (trimWrap) trimWrap.style.display = isSingle ? 'block' : 'none';
    if (trimInfo) trimInfo.style.display = isSingle ? 'flex' : 'none';
    if (btnPlay) btnPlay.style.display = isSingle ? 'block' : 'none';
    batchListEl.classList.toggle('visible', !isSingle);
  }

  function clearBatchUrls() {
    state.batchResults.forEach((u) => { try { URL.revokeObjectURL(u.url); } catch (_) {} });
    state.batchResults = [];
  }

  async function decodeAudioSafe(file) {
    try {
      const ab = await file.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const dec = await ctx.decodeAudioData(ab);
      await ctx.close();
      return dec;
    } catch (_) {
      return null;
    }
  }

  async function loadMediaList(fileList, restored) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    clearBatchUrls();

    if (files.length > 1) {
      state.files = files;
      state.file = files[0];
      state.audioBuffer = null;
      audioEl.pause(); videoEl.pause();
      if (videoEl) videoEl.style.display = 'none';
      setSingleModeUI(false);

      const totalMB = files.reduce((s, f) => s + f.size, 0) / (1024 * 1024);
      metaName.textContent = `${files.length} ${T.filesUnit}`;
      metaDur.textContent = `${totalMB.toFixed(1)} MB`;
      batchListEl.innerHTML = '';
      files.forEach((f, idx) => {
        const row = document.createElement('div');
        row.className = 'batch-item';
        row.id = `batch-row-${idx}`;
        row.innerHTML = `<span class="batch-name" title="${f.name}">${f.name}</span><span class="batch-status">${(f.size / (1024 * 1024)).toFixed(1)} MB • ${T.batchItemWait}</span>`;
        batchListEl.appendChild(row);
      });

      playerCard.classList.add('visible');
      resultCard.classList.remove('visible');
      btnConvert.disabled = false;
      setStatus('success', T.batchLoaded(files.length));
      if (!['mp3', 'wav', 'amr'].includes(state.targetFmt)) ensureFFmpeg().catch(() => {});
      return;
    }

    const file = files[0];
    state.files = [file];
    state.file = file;
    state.audioBuffer = null;
    setSingleModeUI(true);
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

    const dec = await decodeAudioSafe(file);
    if (dec) {
      state.audioBuffer = dec; state.duration = dec.duration; state.endSec = dec.duration;
      state.peaks = computePeaks(dec);
    }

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

    if (file.size > 150 * 1024 * 1024) {
      setStatus('info', T.largeWarn);
    } else if (restored) {
      setStatus('success', T.restored);
    } else {
      await saveSharedState();
      const detected = detectSourceFmt(file);
      setStatus('success', detected ? T.loadedFmt(detected.toUpperCase()) : T.loadedUnknown);
    }
    if (!['mp3', 'wav', 'amr'].includes(state.targetFmt)) ensureFFmpeg().catch(() => {});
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
      ffmpeg.on('progress', ({ progress }) => {
        if (typeof state.onFFProgress === 'function' && Number.isFinite(progress)) {
          state.onFFProgress(Math.max(0, Math.min(99, Math.round(progress * 100))));
        }
      });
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

  function applyFadeFactor(idx, totalLen, sr, fadeOn) {
    if (!fadeOn || totalLen <= 0) return 1;
    const fadeSamples = Math.min(Math.floor(2 * sr), Math.floor(totalLen / 3));
    if (fadeSamples <= 0) return 1;
    if (idx < fadeSamples) return idx / fadeSamples;
    if (idx > totalLen - fadeSamples) return Math.max(0, (totalLen - idx) / fadeSamples);
    return 1;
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

  async function encodeAmrBlob(buffer, startS, endS, gain, fadeOn) {
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/benz-amr-recorder@latest/BenzAMRRecorder.min.js');
    if (!window.BenzAMRRecorder) throw new Error('AMR_ENCODER_UNAVAILABLE');
    const wavBlob = encodeWavFallback(buffer, startS, endS, gain, fadeOn);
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

  function encodeMp3Fast(buffer, startS, endS, gain, kbps, fadeOn) {
    const sr = buffer.sampleRate, ch = buffer.numberOfChannels;
    const sIdx = Math.floor(startS * sr), eIdx = Math.min(buffer.length, Math.floor(endS * sr));
    const totalLen = Math.max(1, eIdx - sIdx);
    const sliceCh = (c) => {
      const src = buffer.getChannelData(c).subarray(sIdx, eIdx);
      const scaled = new Float32Array(src.length);
      for (let i = 0; i < src.length; i++) {
        const f = applyFadeFactor(i, totalLen, sr, fadeOn);
        scaled[i] = Math.max(-1, Math.min(1, src[i] * gain * f));
      }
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

  function encodeWavFallback(buffer, startS, endS, gain, fadeOn) {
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
      const f = applyFadeFactor(i - sIdx, len, sr, fadeOn);
      for (let c = 0; c < ch; c++) {
        const v = Math.max(-1, Math.min(1, chans[c][i] * gain * f));
        view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  async function convertOneFile(file, audioBuf, startS, endS, targetFmt, br, kbps, speed, gain, fadeOn, onPct) {
    let outBlob = null, finalExt = targetFmt;
    if (targetFmt === 'amr' && audioBuf) {
      if (onPct) onPct(60);
      outBlob = await encodeAmrBlob(audioBuf, startS, endS, gain, fadeOn);
      if (onPct) onPct(100);
    } else if (targetFmt === 'wav' && Math.abs(speed - 1.0) <= 0.05 && audioBuf) {
      if (onPct) onPct(60);
      outBlob = encodeWavFallback(audioBuf, startS, endS, gain, fadeOn);
      if (onPct) onPct(100);
    } else if (targetFmt === 'mp3' && Math.abs(speed - 1.0) <= 0.05 && audioBuf && window.lamejs) {
      if (onPct) onPct(60);
      outBlob = encodeMp3Fast(audioBuf, startS, endS, gain, kbps, fadeOn);
      if (onPct) onPct(100);
    } else {
      try {
        state.onFFProgress = onPct;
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

        const runFF = async (inFileName, rawBytes, trimInsideFF, useNativeFallback, fadeInsideFF) => {
          const outName = targetFmt === 'alac' ? 'output.m4a' : ('output.' + targetFmt);
          await ff.writeFile(inFileName, rawBytes);
          const args = ['-y', '-i', inFileName];
          const clipDur = Math.max(0.2, (endS - startS) / speed);
          if (trimInsideFF) {
            args.push('-ss', startS.toFixed(2), '-t', (endS - startS).toFixed(2));
          }
          args.push('-vn', '-sn', '-dn');
          const filters = [];
          if (Math.abs(speed - 1.0) > 0.05) filters.push(`atempo=${speed.toFixed(1)}`);
          if (trimInsideFF && Math.abs(gain - 1.0) > 0.05) filters.push(`volume=${gain.toFixed(2)}`);
          if (fadeInsideFF && clipDur > 0.6) {
            const fd = Math.min(2, clipDur / 3);
            filters.push(`afade=t=in:st=0:d=${fd.toFixed(2)}`);
            filters.push(`afade=t=out:st=${Math.max(0, clipDur - fd).toFixed(2)}:d=${fd.toFixed(2)}`);
          }
          if (filters.length) args.push('-af', filters.join(','));
          args.push(...buildCodecArgs(targetFmt, useNativeFallback), outName);

          const exitCode = await ff.exec(args);
          let data = null;
          if (exitCode === 0) data = await ff.readFile(outName);
          try { await ff.deleteFile(inFileName); } catch (_) {}
          try { await ff.deleteFile(outName); } catch (_) {}
          if (exitCode !== 0 || !data || data.byteLength === 0) {
            throw new Error('FFMPEG_EXIT_' + exitCode);
          }
          return data;
        };

        let data = null;
        if (audioBuf) {
          const cleanWav = encodeWavFallback(audioBuf, startS, endS, gain, fadeOn);
          const wavBytes = new Uint8Array(await cleanWav.arrayBuffer());
          try {
            data = await runFF('clean.wav', wavBytes, false, false, false);
          } catch (wavErr) {
            if (targetFmt === 'ogg' || targetFmt === 'webm' || targetFmt === 'opus') {
              data = await runFF('clean.wav', wavBytes, false, true, false);
            } else {
              throw wavErr;
            }
          }
        } else {
          const inExt = (file.name.split('.').pop() || 'mp3').toLowerCase();
          const rawBytes = new Uint8Array(await file.arrayBuffer());
          try {
            data = await runFF('input.' + inExt, rawBytes, true, false, fadeOn);
          } catch (firstErr) {
            if (targetFmt === 'ogg' || targetFmt === 'webm' || targetFmt === 'opus') {
              data = await runFF('input.' + inExt, rawBytes, true, true, fadeOn);
            } else {
              throw firstErr;
            }
          }
        }
        const mimeType = targetFmt === 'webm' ? 'audio/webm' : ('audio/' + targetFmt);
        outBlob = new Blob([data.buffer], { type: mimeType });
        if (onPct) onPct(100);
      } catch (wasmErr) {
        const isNormalExitErr = wasmErr && typeof wasmErr.message === 'string' && wasmErr.message.startsWith('FFMPEG_EXIT_');
        if (!isNormalExitErr) {
          try { if (state.ffmpeg && typeof state.ffmpeg.terminate === 'function') state.ffmpeg.terminate(); } catch (_) {}
          state.ffmpeg = null;
          state.ffmpegPromise = null;
        }
        if (targetFmt === 'opus' && audioBuf && window.MediaRecorder) {
          outBlob = await encodeOpusMediaRecorder(audioBuf, startS, endS, gain, speed);
          finalExt = 'opus';
        } else if (targetFmt === 'amr' && audioBuf) {
          outBlob = await encodeAmrBlob(audioBuf, startS, endS, gain, fadeOn);
          finalExt = 'amr';
        } else if (targetFmt === 'mp3' && audioBuf && window.lamejs) {
          outBlob = encodeMp3Fast(audioBuf, startS, endS, gain, kbps, fadeOn);
          finalExt = 'mp3';
        } else if (targetFmt === 'wav' && audioBuf) {
          outBlob = encodeWavFallback(audioBuf, startS, endS, gain, fadeOn);
          finalExt = 'wav';
        } else {
          throw wasmErr;
        }
      } finally {
        state.onFFProgress = null;
      }
    }
    return { outBlob, finalExt };
  }

  btnConvert.addEventListener('click', async () => {
    if (!state.file) return;
    btnConvert.disabled = true;
    resultCard.classList.remove('visible');

    const speed = parseFloat(optSpeed.value) || 1.0;
    const gain = (parseInt(optGain.value, 10) || 100) / 100;
    const br = optBr.value, kbps = parseInt(br, 10) || 192;
    const fadeOn = !!(optFade && optFade.checked);

    // Unlimited sequential batch mode
    if (state.files.length > 1) {
      clearBatchUrls();
      let okCount = 0;
      const total = state.files.length;
      for (let i = 0; i < total; i++) {
        const f = state.files[i];
        const row = document.getElementById(`batch-row-${i}`);
        const stSpan = row ? row.querySelector('.batch-status') : null;
        if (stSpan) stSpan.textContent = T.batchItemRun;
        setStatus('info', T.batchProgress(i + 1, total, f.name, 0), 0);

        let dec = await decodeAudioSafe(f);
        const dur = dec ? dec.duration : 10;
        try {
          const { outBlob, finalExt } = await convertOneFile(
            f, dec, 0, dur, state.targetFmt, br, kbps, speed, gain, fadeOn,
            (pct) => {
              const overall = Math.round(((i + pct / 100) / total) * 100);
              setStatus('info', T.batchProgress(i + 1, total, f.name, pct), overall);
            }
          );
          dec = null; // free RAM immediately for next file
          const url = URL.createObjectURL(outBlob);
          const dlExt = finalExt === 'alac' ? 'm4a' : finalExt;
          const outName = `${f.name.replace(/\.[^.]+$/, '')}.${dlExt}`;
          state.batchResults.push({ url, name: outName });
          okCount++;
          if (row) {
            if (stSpan) stSpan.textContent = `${T.batchItemDone} (${(outBlob.size / 1024).toFixed(0)} KB)`;
            const oldA = row.querySelector('.batch-dl');
            if (oldA) oldA.remove();
            const a = document.createElement('a');
            a.className = 'batch-dl';
            a.href = url;
            a.download = outName;
            a.textContent = T.dlOne;
            row.appendChild(a);
          }
        } catch (err) {
          dec = null;
          if (stSpan) stSpan.textContent = T.batchItemErr;
        }
      }

      if (okCount > 0) {
        if (outNameInput) outNameInput.parentElement.style.display = 'none';
        outPlayer.style.display = 'none';
        outInfo.textContent = T.batchDone(okCount, total);
        btnDownload.href = '#';
        btnDownload.removeAttribute('download');
        btnDownload.textContent = T.dlAll;
        btnDownload.onclick = (e) => {
          e.preventDefault();
          state.batchResults.forEach((item, idx) => {
            setTimeout(() => {
              const a = document.createElement('a');
              a.href = item.url;
              a.download = item.name;
              document.body.appendChild(a);
              a.click();
              a.remove();
            }, idx * 250);
          });
        };
        resultCard.classList.add('visible');
        setStatus('success', T.batchDone(okCount, total));
      } else {
        setStatus('error', T.err(state.targetFmt.toUpperCase()));
      }
      btnConvert.disabled = false;
      return;
    }

    // Single-file mode
    const baseName = state.file.name.replace(/\.[^.]+$/, '');
    setStatus('info', T.converting(state.targetFmt.toUpperCase()), 5);
    try {
      const { outBlob, finalExt } = await convertOneFile(
        state.file, state.audioBuffer, state.startSec, state.endSec,
        state.targetFmt, br, kbps, speed, gain, fadeOn,
        (pct) => setStatus('info', `${T.converting(state.targetFmt.toUpperCase())} (${pct}%)`, pct)
      );
      if (state.outUrl) URL.revokeObjectURL(state.outUrl);
      state.outUrl = URL.createObjectURL(outBlob);
      const dlExt = finalExt === 'alac' ? 'm4a' : finalExt;
      const dlBase = `${baseName}_cut`;
      const dlName = `${dlBase}.${dlExt}`;

      if (outNameInput) {
        outNameInput.parentElement.style.display = 'flex';
        outNameInput.value = dlBase;
        outExtLabel.textContent = '.' + dlExt;
      }
      btnDownload.onclick = null;
      btnDownload.href = state.outUrl;
      btnDownload.download = dlName;
      btnDownload.textContent = btnDownload.dataset.origText || btnDownload.textContent;
      if (!btnDownload.dataset.origText) btnDownload.dataset.origText = btnDownload.textContent;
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

    if (state.file && state.files.length <= 1) {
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
      if (!state.file || state.files.length > 1) return;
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
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) loadMediaList(e.dataTransfer.files);
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length) loadMediaList(e.target.files);
  });
  btnClear.addEventListener('click', async () => {
    audioEl.pause(); videoEl.pause();
    clearBatchUrls();
    state.file = null; state.files = []; state.audioBuffer = null; fileInput.value = '';
    batchListEl.innerHTML = '';
    playerCard.classList.remove('visible'); resultCard.classList.remove('visible');
    btnConvert.disabled = true; statusBox.className = 'status-box';
    progressWrap.style.display = 'none';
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
    loadMediaList([restoredFile], rec);
  })();
})();