document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // --- State ---
    const MAX_HISTORY = 30;
    const STORAGE_THEME = 'corelume-theme';
    const STORAGE_SFX = 'corelume-sfx';
    const STORAGE_SAVED = 'corelume-color-saved-palettes';

    let sfxEnabled = false;
    try {
        sfxEnabled = localStorage.getItem(STORAGE_SFX) === 'true';
    } catch (e) { /* ignore storage errors */ }

    let audioCtx = null;

    let deck = [
        { hex: '#E04400', locked: false },
        { hex: '#F59E0B', locked: false },
        { hex: '#F5F3EE', locked: false },
        { hex: '#1F2937', locked: false },
        { hex: '#0F9D58', locked: false }
    ];
    let harmonyMode = 'smart';
    let cvdMode = 'normal';
    let history = [];
    let historyIndex = -1;
    let activeColumnIndex = 0;
    let hoveredColumnIndex = null;
    let openShadePopoverIndex = null;
    let dragSourceIndex = null;

    let roleMapping = [2, 2, 3, 0, 4]; // [bg, surface, ink, primary, secondary]
    let currentColor = { r: 224, g: 68, b: 0 }; // #E04400
    let selectedColors = [];
    let extractedColors = [];
    let pickedColors = [];
    let savedPalettes = [];

    let gradState = {
        type: 'linear',
        stops: 2,
        angle: 135,
        c1: '#E04400',
        cmid: '#F59E0B',
        c2: '#161614'
    };

    // --- DOM References ---
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    const btnSfxToggle = document.getElementById('btn-sfx-toggle');
    const btnShortcuts = document.getElementById('btn-shortcuts');
    const shortcutsModal = document.getElementById('shortcuts-modal');
    const btnCloseShortcuts = document.getElementById('btn-close-shortcuts');

    const harmonyModesEl = document.getElementById('harmony-modes');
    const btnGenerateDeck = document.getElementById('btn-generate-deck');
    const btnUndo = document.getElementById('btn-undo');
    const btnRedo = document.getElementById('btn-redo');
    const btnSavePalette = document.getElementById('btn-save-palette');
    const btnToggleSaved = document.getElementById('btn-toggle-saved');
    const savedCountEl = document.getElementById('saved-count');
    const savedDrawer = document.getElementById('saved-palettes-drawer');
    const btnCloseSaved = document.getElementById('btn-close-saved');
    const savedListEl = document.getElementById('saved-palettes-list');
    const btnExportPng = document.getElementById('btn-export-png');
    const btnExportSvg = document.getElementById('btn-export-svg');
    const btnExportActive = document.getElementById('btn-export-active');
    const paletteDeckEl = document.getElementById('palette-deck');

    const cvdModesEl = document.getElementById('cvd-modes');
    const cvdStatusNote = document.getElementById('cvd-status-note');
    const btnShuffleRoles = document.getElementById('btn-shuffle-roles');
    const btnToggleSandbox = document.getElementById('btn-toggle-sandbox');
    const sandboxBody = document.getElementById('sandbox-body');
    const roleMapBar = document.getElementById('role-map-bar');
    const uiMockup = document.getElementById('ui-mockup');

    const colorPicker = document.getElementById('color-picker');
    const hexInput = document.getElementById('hex-input');
    const rgbR = document.getElementById('rgb-r');
    const rgbG = document.getElementById('rgb-g');
    const rgbB = document.getElementById('rgb-b');
    const displayHex = document.getElementById('display-hex');
    const displayRgb = document.getElementById('display-rgb');
    const displayHsl = document.getElementById('display-hsl');
    const displayOklch = document.getElementById('display-oklch');
    const copyBaseHsl = document.getElementById('copy-base-hsl');
    const copyBaseOklch = document.getElementById('copy-base-oklch');
    const btnRandom = document.getElementById('btn-random');
    const btnSyncToDeck = document.getElementById('btn-sync-to-deck');
    const shadesContainer = document.getElementById('shades-container');

    const gradTypeModes = document.getElementById('grad-type-modes');
    const btnStops2 = document.getElementById('btn-stops-2');
    const btnStops3 = document.getElementById('btn-stops-3');
    const gradStop2Wrap = document.getElementById('grad-stop2-wrap');
    const gradColor1 = document.getElementById('grad-color1');
    const gradColorMid = document.getElementById('grad-color2-mid');
    const gradColor2 = document.getElementById('grad-color2');
    const gradHex1 = document.getElementById('grad-hex1');
    const gradHexMid = document.getElementById('grad-hex-mid');
    const gradHex2 = document.getElementById('grad-hex2');
    const gradAngleControl = document.getElementById('grad-angle-control');
    const gradAngleDial = document.getElementById('grad-angle-dial');
    const gradDialNeedle = document.getElementById('grad-dial-needle');
    const gradAngle = document.getElementById('grad-angle');
    const gradAngleVal = document.getElementById('grad-angle-val');
    const gradientPreview = document.getElementById('gradient-preview');
    const codeGradient = document.getElementById('code-gradient');

    const contrastBg = document.getElementById('contrast-bg');
    const contrastBgHex = document.getElementById('contrast-bg-hex');
    const contrastFg = document.getElementById('contrast-fg');
    const contrastFgHex = document.getElementById('contrast-fg-hex');
    const btnSwapContrast = document.getElementById('btn-swap-contrast');
    const btnAutofixContrast = document.getElementById('btn-autofix-contrast');
    const contrastPreview = document.getElementById('contrast-preview');
    const contrastRatioEl = document.getElementById('contrast-ratio');
    const contrastApcaEl = document.getElementById('contrast-apca');
    const contrastAaEl = document.getElementById('contrast-aa');
    const contrastAaLargeEl = document.getElementById('contrast-aa-large');
    const contrastAaaEl = document.getElementById('contrast-aaa');
    const contrastAaaLargeEl = document.getElementById('contrast-aaa-large');

    const imageUpload = document.getElementById('image-upload');
    const btnSampleImage = document.getElementById('btn-sample-image');
    const btnSendExtracted = document.getElementById('btn-send-extracted');
    const imageDropzone = document.getElementById('image-dropzone');
    const imagePreviewContainer = document.getElementById('image-preview-container');
    const imageCanvas = document.getElementById('image-canvas');
    const colorLoupe = document.getElementById('color-loupe');
    const loupeCanvas = document.getElementById('loupe-canvas');
    const loupeHex = document.getElementById('loupe-hex');
    const paletteExtracted = document.getElementById('palette-extracted');
    const palettePicked = document.getElementById('palette-picked');
    const btnClearPicked = document.getElementById('btn-clear-picked');

    const selectionBar = document.getElementById('selection-bar');
    const selectedCountEl = document.getElementById('selected-count');
    const selectedColorsPreview = document.getElementById('selected-colors-preview');
    const btnClearSelection = document.getElementById('btn-clear-selection');
    const btnOpenConverter = document.getElementById('btn-open-converter');

    const converterModal = document.getElementById('converter-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const exportSourceNote = document.getElementById('export-source-note');
    const exportTabs = document.getElementById('export-tabs');
    const codeCss = document.getElementById('code-css');
    const codeTailwind = document.getElementById('code-tailwind');
    const codeW3c = document.getElementById('code-w3c');
    const codeFlutter = document.getElementById('code-flutter');
    const codeSwiftui = document.getElementById('code-swiftui');
    const codeAndroid = document.getElementById('code-android');

    const legalModal = document.getElementById('legal-modal');
    const legalModalClose = document.getElementById('legal-modal-close');
    const toastEl = document.getElementById('toast');

    // --- Micro-SFX (Web Audio API 2-Layer Mechanical Switch Synth) ---
    function triggerClickSynth(ctx, freq) {
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.85, now);
        master.connect(ctx.destination);

        // Layer 1: Tactile mechanical body thock (pitch sweep)
        const bodyOsc = ctx.createOscillator();
        const bodyGain = ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(freq * 1.35, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 0.45), now + 0.042);
        bodyGain.gain.setValueAtTime(0.001, now);
        bodyGain.gain.linearRampToValueAtTime(0.45, now + 0.002);
        bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
        bodyOsc.connect(bodyGain);
        bodyGain.connect(master);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.052);

        // Layer 2: Crisp high-frequency switch snap transient
        const snapOsc = ctx.createOscillator();
        const snapFilter = ctx.createBiquadFilter();
        const snapGain = ctx.createGain();
        snapOsc.type = 'square';
        snapOsc.frequency.setValueAtTime(freq * 3.0, now);
        snapOsc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.018);
        snapFilter.type = 'bandpass';
        snapFilter.frequency.setValueAtTime(2200, now);
        snapFilter.Q.setValueAtTime(1.2, now);
        snapGain.gain.setValueAtTime(0.001, now);
        snapGain.gain.linearRampToValueAtTime(0.28, now + 0.0015);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
        snapOsc.connect(snapFilter);
        snapFilter.connect(snapGain);
        snapGain.connect(master);
        snapOsc.start(now);
        snapOsc.stop(now + 0.025);
    }

    function playClick(freq = 540) {
        if (!sfxEnabled) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended') {
                audioCtx.resume().then(() => triggerClickSynth(audioCtx, freq)).catch(() => {});
            } else {
                triggerClickSynth(audioCtx, freq);
            }
        } catch (e) { /* ignore audio errors */ }
    }

    function updateSfxUI() {
        const icon = btnSfxToggle.querySelector('i');
        if (sfxEnabled) {
            btnSfxToggle.classList.add('active-sfx');
            btnSfxToggle.setAttribute('aria-pressed', 'true');
            if (icon) icon.className = 'fa-solid fa-volume-high';
        } else {
            btnSfxToggle.classList.remove('active-sfx');
            btnSfxToggle.setAttribute('aria-pressed', 'false');
            if (icon) icon.className = 'fa-solid fa-volume-xmark';
        }
    }

    btnSfxToggle.addEventListener('click', () => {
        sfxEnabled = !sfxEnabled;
        try { localStorage.setItem(STORAGE_SFX, String(sfxEnabled)); } catch (e) { /* ignore */ }
        updateSfxUI();
        if (sfxEnabled) {
            playClick(600);
            setTimeout(() => playClick(840), 55);
        }
        showToast(sfxEnabled ? 'Tactile SFX enabled' : 'Tactile SFX muted');
    });

    // --- Theme Toggle ---
    function updateThemeUI() {
        const theme = document.documentElement.getAttribute('data-theme') || 'light';
        const icon = btnThemeToggle.querySelector('i');
        if (icon) {
            icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        }
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem(STORAGE_THEME, next); } catch (e) { /* ignore */ }
        updateThemeUI();
        playClick(580);
    }

    btnThemeToggle.addEventListener('click', toggleTheme);

    // --- Toast & Clipboard ---
    let toastTimer = null;
    function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 2100);
    }

    function copyText(text, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                showToast(label || `Copied ${text}`);
            }).catch(() => fallbackCopy(text, label));
        } else {
            fallbackCopy(text, label);
        }
    }

    function fallbackCopy(text, label) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            showToast(label || `Copied ${text}`);
        } catch (e) {
            showToast('Copy unavailable in this context');
        }
        document.body.removeChild(ta);
    }

    // --- Color Math Helpers ---
    function clamp(val, min, max) {
        return Math.min(max, Math.max(min, val));
    }

    function normalizeHex(hex) {
        if (!hex) return null;
        let clean = String(hex).trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            clean = clean.split('').map((c) => c + c).join('');
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            return '#' + clean.toUpperCase();
        }
        return null;
    }

    function rgbToHex(r, g, b) {
        const cr = clamp(Math.round(r), 0, 255);
        const cg = clamp(Math.round(g), 0, 255);
        const cb = clamp(Math.round(b), 0, 255);
        return '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1).toUpperCase();
    }

    function hexToRgb(hex) {
        const norm = normalizeHex(hex);
        if (!norm) return null;
        const intVal = parseInt(norm.slice(1), 16);
        return {
            r: (intVal >> 16) & 255,
            g: (intVal >> 8) & 255,
            b: intVal & 255
        };
    }

    function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0;
        let s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    }

    function hslToRgb(h, s, l) {
        h = ((h % 360) + 360) % 360;
        s = clamp(s, 0, 100) / 100;
        l = clamp(l, 0, 100) / 100;
        const hue = h / 360;
        if (s === 0) {
            const v = Math.round(l * 255);
            return { r: v, g: v, b: v };
        }
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        return {
            r: Math.round(hue2rgb(p, q, hue + 1 / 3) * 255),
            g: Math.round(hue2rgb(p, q, hue) * 255),
            b: Math.round(hue2rgb(p, q, hue - 1 / 3) * 255)
        };
    }

    function hslToHex(h, s, l) {
        const rgb = hslToRgb(h, s, l);
        return rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    function srgbToLinear(c) {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }

    function linearToSrgb(v) {
        const cl = clamp(v, 0, 1);
        const s = cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
        return Math.round(clamp(s, 0, 1) * 255);
    }

    function rgbToOklch(r, g, b) {
        const lr = srgbToLinear(r);
        const lg = srgbToLinear(g);
        const lb = srgbToLinear(b);

        const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
        const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
        const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

        const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
        const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
        const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;

        const C = Math.sqrt(A * A + B * B);
        let H = Math.atan2(B, A) * (180 / Math.PI);
        if (H < 0) H += 360;
        if (C < 0.0001) H = 0;

        return {
            L: +(L * 100).toFixed(1),
            C: +C.toFixed(3),
            H: +H.toFixed(1)
        };
    }

    function formatOklch(r, g, b) {
        const ok = rgbToOklch(r, g, b);
        return `oklch(${ok.L}% ${ok.C} ${ok.H})`;
    }

    function getRelativeLuminance(r, g, b) {
        const lr = srgbToLinear(r);
        const lg = srgbToLinear(g);
        const lb = srgbToLinear(b);
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    }

    function getContrastRatio(rgb1, rgb2) {
        const l1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
        const l2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
        const bright = Math.max(l1, l2);
        const dark = Math.min(l1, l2);
        return (bright + 0.05) / (dark + 0.05);
    }

    function getContrastInk(hex) {
        const rgb = hexToRgb(hex);
        if (!rgb) return '#161614';
        const darkInk = { r: 22, g: 22, b: 20 };
        const whiteInk = { r: 255, g: 255, b: 255 };
        return getContrastRatio(rgb, darkInk) >= getContrastRatio(rgb, whiteInk) ? '#161614' : '#FFFFFF';
    }

    // APCA-W3 (0.0.98G-4g) Perceptual Contrast Lc
    function calcApcaLc(fgRgb, bgRgb) {
        const sR = Math.pow(fgRgb.r / 255, 2.4);
        const sG = Math.pow(fgRgb.g / 255, 2.4);
        const sB = Math.pow(fgRgb.b / 255, 2.4);
        const bR = Math.pow(bgRgb.r / 255, 2.4);
        const bG = Math.pow(bgRgb.g / 255, 2.4);
        const bB = Math.pow(bgRgb.b / 255, 2.4);

        let Ytxt = 0.2126729 * sR + 0.7151522 * sG + 0.0721750 * sB;
        let Ybg = 0.2126729 * bR + 0.7151522 * bG + 0.0721750 * bB;

        const blkThrs = 0.022;
        const blkClmp = 1.414;
        if (Ytxt <= blkThrs) Ytxt += Math.pow(blkThrs - Ytxt, blkClmp);
        if (Ybg <= blkThrs) Ybg += Math.pow(blkThrs - Ybg, blkClmp);

        if (Math.abs(Ybg - Ytxt) < 0.0005) return 0;

        let Sapc = 0;
        let output = 0;
        if (Ybg > Ytxt) {
            Sapc = (Math.pow(Ybg, 0.56) - Math.pow(Ytxt, 0.57)) * 1.14;
            output = Sapc < 0.1 ? 0 : (Sapc - 0.027) * 100;
        } else {
            Sapc = (Math.pow(Ybg, 0.65) - Math.pow(Ytxt, 0.62)) * 1.14;
            output = Sapc > -0.1 ? 0 : (Sapc + 0.027) * 100;
        }
        return +output.toFixed(1);
    }

    // --- CVD Simulation Matrices (Linear sRGB) ---
    const CVD_MATRICES = {
        normal: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1]
        ],
        protanopia: [
            [0.152286, 1.052583, -0.204868],
            [0.114503, 0.786281, 0.099216],
            [-0.003882, -0.048116, 1.051998]
        ],
        deuteranopia: [
            [0.367322, 0.860646, -0.227968],
            [0.280085, 0.672501, 0.047413],
            [-0.011820, 0.042940, 0.968881]
        ],
        tritanopia: [
            [1.255528, -0.076749, -0.178779],
            [-0.078411, 0.930809, 0.147602],
            [0.004733, 0.691367, 0.303900]
        ],
        achromatopsia: [
            [0.2126, 0.7152, 0.0722],
            [0.2126, 0.7152, 0.0722],
            [0.2126, 0.7152, 0.0722]
        ]
    };

    function simulateHexForCvd(hex, mode) {
        if (!mode || mode === 'normal') return hex;
        const rgb = hexToRgb(hex);
        if (!rgb) return hex;
        const lr = srgbToLinear(rgb.r);
        const lg = srgbToLinear(rgb.g);
        const lb = srgbToLinear(rgb.b);
        const m = CVD_MATRICES[mode] || CVD_MATRICES.normal;
        const sr = m[0][0] * lr + m[0][1] * lg + m[0][2] * lb;
        const sg = m[1][0] * lr + m[1][1] * lg + m[1][2] * lb;
        const sb = m[2][0] * lr + m[2][1] * lg + m[2][2] * lb;
        return rgbToHex(linearToSrgb(sr), linearToSrgb(sg), linearToSrgb(sb));
    }

    // --- History Management (Undo / Redo up to 30) ---
    function cloneDeck(source) {
        return source.map((c) => ({ hex: c.hex, locked: c.locked }));
    }

    function pushHistory() {
        const snapshot = cloneDeck(deck);
        if (historyIndex < history.length - 1) {
            history = history.slice(0, historyIndex + 1);
        }
        history.push(snapshot);
        if (history.length > MAX_HISTORY) {
            history.shift();
        }
        historyIndex = history.length - 1;
        updateHistoryButtons();
    }

    function updateHistoryButtons() {
        btnUndo.disabled = historyIndex <= 0;
        btnRedo.disabled = historyIndex >= history.length - 1;
    }

    function undoDeck() {
        if (historyIndex <= 0) return;
        historyIndex--;
        deck = cloneDeck(history[historyIndex]);
        openShadePopoverIndex = null;
        updateHistoryButtons();
        renderDeck(false);
        renderSandbox();
        playClick(440);
    }

    function redoDeck() {
        if (historyIndex >= history.length - 1) return;
        historyIndex++;
        deck = cloneDeck(history[historyIndex]);
        openShadePopoverIndex = null;
        updateHistoryButtons();
        renderDeck(false);
        renderSandbox();
        playClick(600);
    }

    btnUndo.addEventListener('click', undoDeck);
    btnRedo.addEventListener('click', redoDeck);

    // --- Harmony Deck Generators ---
    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function buildHarmonyColors(mode, seedHex) {
        let baseHue = Math.floor(Math.random() * 360);
        let baseSat = randRange(58, 86);
        let baseLit = randRange(42, 62);

        if (seedHex) {
            const rgb = hexToRgb(seedHex);
            if (rgb) {
                const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
                baseHue = hsl.h;
                baseSat = Math.max(35, hsl.s);
                baseLit = clamp(hsl.l, 28, 72);
            }
        }

        const out = [];
        if (mode === 'monochromatic') {
            const lights = [92, 74, baseLit, 34, 16];
            for (let i = 0; i < 5; i++) {
                out.push(hslToHex(baseHue, clamp(baseSat - (i === 0 ? 15 : 0), 18, 95), lights[i]));
            }
        } else if (mode === 'analogous') {
            const offsets = [-36, -18, 0, 18, 36];
            const lights = [56, 48, 52, 68, 22];
            for (let i = 0; i < 5; i++) {
                out.push(hslToHex(baseHue + offsets[i], clamp(baseSat + randRange(-8, 8), 35, 92), lights[i]));
            }
        } else if (mode === 'complementary') {
            out.push(hslToHex(baseHue, baseSat, 48));
            out.push(hslToHex(baseHue, clamp(baseSat * 0.6, 20, 70), 82));
            out.push(hslToHex(baseHue + 180, baseSat, 50));
            out.push(hslToHex(baseHue + 180, clamp(baseSat * 0.7, 25, 80), 26));
            out.push(hslToHex(baseHue, 18, 94));
        } else if (mode === 'triadic') {
            out.push(hslToHex(baseHue, baseSat, 50));
            out.push(hslToHex(baseHue + 120, baseSat, 52));
            out.push(hslToHex(baseHue + 240, baseSat, 46));
            out.push(hslToHex(baseHue, 24, 93));
            out.push(hslToHex(baseHue + 120, 26, 18));
        } else if (mode === 'split') {
            out.push(hslToHex(baseHue, baseSat, 50));
            out.push(hslToHex(baseHue + 150, baseSat, 54));
            out.push(hslToHex(baseHue + 210, baseSat, 44));
            out.push(hslToHex(baseHue + 150, 28, 92));
            out.push(hslToHex(baseHue, 24, 18));
        } else if (mode === 'retro') {
            const retroStart = randRange(8, 48);
            const hues = [retroStart, retroStart + 24, retroStart + 185, 38, 28];
            const sats = [82, 76, 54, 24, 16];
            const lits = [46, 56, 36, 92, 16];
            for (let i = 0; i < 5; i++) {
                out.push(hslToHex(hues[i], sats[i], lits[i]));
            }
        } else if (mode === 'pastel') {
            for (let i = 0; i < 5; i++) {
                out.push(hslToHex(baseHue + i * 42, randRange(48, 74), randRange(76, 89)));
            }
        } else {
            // Smart Random: balanced UI-ready distribution (accent, secondary, light canvas, dark ink, midtone)
            out.push(hslToHex(baseHue, randRange(66, 92), randRange(44, 56)));
            out.push(hslToHex(baseHue + randRange(30, 160), randRange(55, 86), randRange(46, 62)));
            out.push(hslToHex(baseHue + randRange(-20, 20), randRange(12, 26), randRange(92, 96)));
            out.push(hslToHex(baseHue + randRange(180, 220), randRange(14, 28), randRange(13, 20)));
            out.push(hslToHex(baseHue + randRange(120, 260), randRange(45, 78), randRange(56, 70)));
        }
        return out;
    }

    function generateDeckPalette(pushToHist = true, seedHexOverride = null) {
        const lockedItem = deck.find((c) => c.locked);
        const seed = seedHexOverride || (lockedItem ? lockedItem.hex : null);
        const nextColors = buildHarmonyColors(harmonyMode, seed);

        deck = deck.map((col, idx) => {
            if (col.locked && !seedHexOverride) return col;
            return { hex: nextColors[idx], locked: col.locked };
        });
        openShadePopoverIndex = null;
        if (pushToHist) pushHistory();
        renderDeck(true);
        renderSandbox();
    }

    harmonyModesEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-pill');
        if (!btn) return;
        harmonyModesEl.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        harmonyMode = btn.dataset.harmony;
        playClick(520);
        generateDeckPalette(true);
    });

    btnGenerateDeck.addEventListener('click', () => {
        playClick(560);
        generateDeckPalette(true);
    });

    // --- 9-Step Shade Popover Helper ---
    function get9ShadesForHex(hex) {
        const rgb = hexToRgb(hex);
        if (!rgb) return [];
        const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
        const lights = [92, 82, 72, 62, 52, 42, 32, 22, 12];
        return lights.map((l) => hslToHex(hsl.h, hsl.s, l));
    }

    // --- Render 5-Column Palette Deck ---
    function renderDeck(animate = false) {
        paletteDeckEl.innerHTML = '';

        deck.forEach((col, idx) => {
            const displayHexColor = simulateHexForCvd(col.hex, cvdMode);
            const ink = getContrastInk(displayHexColor);
            const rgb = hexToRgb(col.hex) || { r: 0, g: 0, b: 0 };
            const rgbStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
            const oklchStr = formatOklch(rgb.r, rgb.g, rgb.b);
            const isSelected = selectedColors.includes(col.hex);

            const colEl = document.createElement('div');
            colEl.className = 'deck-col';
            if (animate && !col.locked) colEl.classList.add('entering');
            if (idx === activeColumnIndex) colEl.classList.add('is-active-base');
            colEl.style.backgroundColor = displayHexColor;
            colEl.style.color = ink;
            colEl.setAttribute('data-index', String(idx));

            // Drag & Drop support
            colEl.draggable = true;
            colEl.addEventListener('dragstart', (e) => {
                dragSourceIndex = idx;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
            });
            colEl.addEventListener('dragover', (e) => {
                e.preventDefault();
                colEl.classList.add('drag-over');
            });
            colEl.addEventListener('dragleave', () => {
                colEl.classList.remove('drag-over');
            });
            colEl.addEventListener('drop', (e) => {
                e.preventDefault();
                colEl.classList.remove('drag-over');
                if (dragSourceIndex !== null && dragSourceIndex !== idx) {
                    const [moved] = deck.splice(dragSourceIndex, 1);
                    deck.splice(idx, 0, moved);
                    activeColumnIndex = idx;
                    pushHistory();
                    renderDeck(false);
                    renderSandbox();
                    playClick(620);
                }
                dragSourceIndex = null;
            });
            colEl.addEventListener('mouseenter', () => {
                hoveredColumnIndex = idx;
            });
            colEl.addEventListener('mouseleave', () => {
                if (hoveredColumnIndex === idx) hoveredColumnIndex = null;
            });

            // Top Row
            const topRow = document.createElement('div');
            topRow.className = 'col-top';

            const indexBadge = document.createElement('span');
            indexBadge.className = 'col-index';
            indexBadge.textContent = `0${idx + 1}`;

            const topTools = document.createElement('div');
            topTools.className = 'col-top-tools';

            const dragHandle = document.createElement('span');
            dragHandle.className = 'col-icon-btn col-drag-handle';
            dragHandle.title = 'Drag to reorder';
            dragHandle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>';

            const lockBtn = document.createElement('button');
            lockBtn.type = 'button';
            lockBtn.className = `col-icon-btn ${col.locked ? 'locked' : ''}`;
            lockBtn.title = col.locked ? 'Unlock column (L)' : 'Lock column (L)';
            lockBtn.setAttribute('aria-label', lockBtn.title);
            lockBtn.innerHTML = col.locked
                ? '<i class="fa-solid fa-lock"></i>'
                : '<i class="fa-solid fa-lock-open"></i>';
            lockBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleLockColumn(idx);
            });

            const selectBtn = document.createElement('button');
            selectBtn.type = 'button';
            selectBtn.className = `col-icon-btn ${isSelected ? 'selected' : ''}`;
            selectBtn.title = isSelected ? 'Remove from export dock' : 'Select for export';
            selectBtn.setAttribute('aria-label', selectBtn.title);
            selectBtn.innerHTML = isSelected
                ? '<i class="fa-solid fa-check"></i>'
                : '<i class="fa-solid fa-plus"></i>';
            selectBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSelection(col.hex);
                playClick(580);
            });

            topTools.append(dragHandle, lockBtn, selectBtn);
            topRow.append(indexBadge, topTools);

            // Middle Readouts
            const middle = document.createElement('div');
            middle.className = 'col-middle';

            const hexBtn = document.createElement('button');
            hexBtn.type = 'button';
            hexBtn.className = 'col-hex-btn';
            hexBtn.title = 'Copy HEX';
            hexBtn.innerHTML = `<span>${col.hex}</span> <i class="fa-regular fa-copy" style="font-size:0.75rem;opacity:0.75;"></i>`;
            hexBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                activeColumnIndex = idx;
                copyText(col.hex, `Copied ${col.hex}`);
                playClick(640);
            });

            const rgbPill = document.createElement('button');
            rgbPill.type = 'button';
            rgbPill.className = 'col-format-pill';
            rgbPill.textContent = rgbStr;
            rgbPill.title = 'Copy RGB';
            rgbPill.addEventListener('click', (e) => {
                e.stopPropagation();
                copyText(rgbStr, `Copied ${rgbStr}`);
                playClick(640);
            });

            const oklchPill = document.createElement('button');
            oklchPill.type = 'button';
            oklchPill.className = 'col-format-pill';
            oklchPill.textContent = oklchStr;
            oklchPill.title = 'Copy OKLCH';
            oklchPill.addEventListener('click', (e) => {
                e.stopPropagation();
                copyText(oklchStr, `Copied ${oklchStr}`);
                playClick(640);
            });

            middle.append(hexBtn, rgbPill, oklchPill);

            if (cvdMode !== 'normal') {
                const cvdTag = document.createElement('span');
                cvdTag.className = 'col-cvd-tag';
                cvdTag.textContent = `${cvdMode.toUpperCase()} VIEW: ${displayHexColor}`;
                middle.appendChild(cvdTag);
            }

            // Bottom Actions
            const bottom = document.createElement('div');
            bottom.className = 'col-bottom';

            const moveGroup = document.createElement('div');
            moveGroup.className = 'col-move-group';

            const leftBtn = document.createElement('button');
            leftBtn.type = 'button';
            leftBtn.className = 'col-icon-btn';
            leftBtn.title = 'Move Left';
            leftBtn.disabled = idx === 0;
            leftBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
            leftBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (idx > 0) {
                    const temp = deck[idx - 1];
                    deck[idx - 1] = deck[idx];
                    deck[idx] = temp;
                    activeColumnIndex = idx - 1;
                    pushHistory();
                    renderDeck(false);
                    renderSandbox();
                    playClick(500);
                }
            });

            const rightBtn = document.createElement('button');
            rightBtn.type = 'button';
            rightBtn.className = 'col-icon-btn';
            rightBtn.title = 'Move Right';
            rightBtn.disabled = idx === deck.length - 1;
            rightBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
            rightBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (idx < deck.length - 1) {
                    const temp = deck[idx + 1];
                    deck[idx + 1] = deck[idx];
                    deck[idx] = temp;
                    activeColumnIndex = idx + 1;
                    pushHistory();
                    renderDeck(false);
                    renderSandbox();
                    playClick(500);
                }
            });

            moveGroup.append(leftBtn, rightBtn);

            const editTools = document.createElement('div');
            editTools.className = 'col-move-group';

            // Native Color Picker button
            const pickerWrap = document.createElement('div');
            pickerWrap.className = 'col-picker-wrap';
            const pickIcon = document.createElement('button');
            pickIcon.type = 'button';
            pickIcon.className = 'col-icon-btn';
            pickIcon.title = 'Edit Color';
            pickIcon.innerHTML = '<i class="fa-solid fa-eye-dropper"></i>';
            const nativeInput = document.createElement('input');
            nativeInput.type = 'color';
            nativeInput.className = 'col-native-picker';
            nativeInput.value = col.hex;
            nativeInput.setAttribute('aria-label', `Edit color slot ${idx + 1}`);
            nativeInput.addEventListener('input', (e) => {
                deck[idx].hex = e.target.value.toUpperCase();
                colEl.style.backgroundColor = simulateHexForCvd(deck[idx].hex, cvdMode);
                colEl.style.color = getContrastInk(colEl.style.backgroundColor);
                hexBtn.querySelector('span').textContent = deck[idx].hex;
                const nr = hexToRgb(deck[idx].hex);
                rgbPill.textContent = `rgb(${nr.r}, ${nr.g}, ${nr.b})`;
                oklchPill.textContent = formatOklch(nr.r, nr.g, nr.b);
                renderSandbox();
            });
            nativeInput.addEventListener('change', () => {
                activeColumnIndex = idx;
                pushHistory();
                renderDeck(false);
                syncColumnToBase(idx, false);
            });
            pickerWrap.append(pickIcon, nativeInput);

            // 9-Step Shade Strip Popover button
            const shadeBtn = document.createElement('button');
            shadeBtn.type = 'button';
            shadeBtn.className = 'col-icon-btn';
            shadeBtn.title = '9-Step Shade Strip';
            shadeBtn.innerHTML = '<i class="fa-solid fa-sliders"></i>';
            shadeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openShadePopoverIndex = openShadePopoverIndex === idx ? null : idx;
                playClick(540);
                renderDeck(false);
            });

            // Inspect / Set Base button
            const inspectBtn = document.createElement('button');
            inspectBtn.type = 'button';
            inspectBtn.className = 'col-icon-btn';
            inspectBtn.title = 'Inspect in 10-Step Scale';
            inspectBtn.innerHTML = '<i class="fa-solid fa-crosshairs"></i>';
            inspectBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                syncColumnToBase(idx, true);
            });

            editTools.append(pickerWrap, shadeBtn, inspectBtn);
            bottom.append(moveGroup, editTools);

            colEl.append(topRow, middle, bottom);

            // Inline 9-Step Shade Popover if active
            if (openShadePopoverIndex === idx) {
                const pop = document.createElement('div');
                pop.className = 'col-shade-popover';
                pop.addEventListener('click', (e) => e.stopPropagation());

                const head = document.createElement('div');
                head.className = 'shade-pop-head';
                head.innerHTML = `<span>9-STEP SHADES</span>`;
                const closePop = document.createElement('button');
                closePop.type = 'button';
                closePop.innerHTML = '&times;';
                closePop.addEventListener('click', () => {
                    openShadePopoverIndex = null;
                    renderDeck(false);
                });
                head.appendChild(closePop);

                const list = document.createElement('div');
                list.className = 'shade-pop-list';
                const shades = get9ShadesForHex(col.hex);
                shades.forEach((sh, sIdx) => {
                    const stepBtn = document.createElement('button');
                    stepBtn.type = 'button';
                    stepBtn.className = 'shade-pop-step';
                    stepBtn.style.backgroundColor = sh;
                    stepBtn.style.color = getContrastInk(sh);
                    stepBtn.innerHTML = `<span>${(sIdx + 1) * 100}</span><span>${sh}</span>`;
                    stepBtn.addEventListener('click', () => {
                        deck[idx].hex = sh;
                        openShadePopoverIndex = null;
                        activeColumnIndex = idx;
                        pushHistory();
                        renderDeck(false);
                        renderSandbox();
                        playClick(620);
                    });
                    list.appendChild(stepBtn);
                });

                pop.append(head, list);
                colEl.appendChild(pop);
            }

            colEl.addEventListener('click', () => {
                activeColumnIndex = idx;
                renderDeck(false);
            });

            paletteDeckEl.appendChild(colEl);
        });
    }

    function toggleLockColumn(idx) {
        if (idx < 0 || idx >= deck.length) return;
        deck[idx].locked = !deck[idx].locked;
        activeColumnIndex = idx;
        playClick(deck[idx].locked ? 420 : 620);
        renderDeck(false);
    }

    function syncColumnToBase(idx, notify = false) {
        const col = deck[idx];
        if (!col) return;
        activeColumnIndex = idx;
        const rgb = hexToRgb(col.hex);
        if (rgb) {
            currentColor = rgb;
            updateBaseInspector('deck');
        }
        renderDeck(false);
        if (notify) {
            showToast(`Base Inspector synced to ${col.hex}`);
            playClick(580);
        }
    }

    // --- Saved Palettes Drawer (localStorage) ---
    function loadSavedPalettes() {
        try {
            const raw = localStorage.getItem(STORAGE_SAVED);
            savedPalettes = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(savedPalettes)) savedPalettes = [];
        } catch (e) {
            savedPalettes = [];
        }
        renderSavedPalettes();
    }

    function persistSavedPalettes() {
        try {
            localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedPalettes));
        } catch (e) { /* ignore quota error */ }
        renderSavedPalettes();
    }

    function renderSavedPalettes() {
        savedCountEl.textContent = String(savedPalettes.length);
        savedListEl.innerHTML = '';

        if (savedPalettes.length === 0) {
            savedListEl.innerHTML = '<p class="empty-hint">No saved palettes yet. Click Save to bookmark any 5-color combination.</p>';
            return;
        }

        savedPalettes.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'saved-item';

            const sw = document.createElement('div');
            sw.className = 'saved-swatches';
            item.colors.forEach((hex) => {
                const sp = document.createElement('span');
                sp.style.backgroundColor = hex;
                sp.title = hex;
                sw.appendChild(sp);
            });

            const meta = document.createElement('div');
            meta.className = 'saved-meta';
            meta.innerHTML = `<span class="mono">${item.mode.toUpperCase()}</span><span>${item.date}</span>`;

            const acts = document.createElement('div');
            acts.className = 'saved-item-actions';

            const loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'btn-tactile';
            loadBtn.textContent = 'Load';
            loadBtn.addEventListener('click', () => {
                deck = item.colors.map((hex) => ({ hex, locked: false }));
                pushHistory();
                renderDeck(true);
                renderSandbox();
                playClick(600);
                showToast('Loaded saved palette');
            });

            const expBtn = document.createElement('button');
            expBtn.type = 'button';
            expBtn.className = 'btn-tactile';
            expBtn.textContent = 'Code';
            expBtn.addEventListener('click', () => {
                openExporterModal(item.colors, 'Saved Palette');
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-tactile';
            delBtn.innerHTML = '<i class="fa-regular fa-trash-can"></i>';
            delBtn.title = 'Delete Saved Palette';
            delBtn.addEventListener('click', () => {
                savedPalettes.splice(idx, 1);
                persistSavedPalettes();
                playClick(420);
            });

            acts.append(loadBtn, expBtn, delBtn);
            card.append(sw, meta, acts);
            savedListEl.appendChild(card);
        });
    }

    btnSavePalette.addEventListener('click', () => {
        const colors = deck.map((c) => c.hex);
        const now = new Date();
        const dateStr = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        savedPalettes.unshift({
            colors,
            mode: harmonyMode,
            date: dateStr
        });
        if (savedPalettes.length > 24) savedPalettes.pop();
        persistSavedPalettes();
        playClick(660);
        showToast('Palette saved to local library');
    });

    btnToggleSaved.addEventListener('click', () => {
        const isHidden = savedDrawer.hidden;
        savedDrawer.hidden = !isHidden;
        btnToggleSaved.setAttribute('aria-expanded', String(isHidden));
        playClick(520);
    });

    btnCloseSaved.addEventListener('click', () => {
        savedDrawer.hidden = true;
        btnToggleSaved.setAttribute('aria-expanded', 'false');
    });

    // --- Export Palette PNG Poster & SVG ---
    btnExportPng.addEventListener('click', () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1400;
        canvas.height = 860;
        const ctx = canvas.getContext('2d');

        // Paper background
        ctx.fillStyle = '#F5F3EE';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header strip
        ctx.fillStyle = '#161614';
        ctx.font = 'bold 34px "Space Grotesk", sans-serif';
        ctx.fillText('COLOR MASTER // STUDIO PALETTE POSTER', 60, 78);

        ctx.fillStyle = '#5B5952';
        ctx.font = '600 20px "JetBrains Mono", monospace';
        ctx.fillText(`HARMONY: ${harmonyMode.toUpperCase()}  •  CORELUME TECH`, 60, 114);

        const startX = 60;
        const startY = 152;
        const gap = 16;
        const colW = (canvas.width - 120 - gap * 4) / 5;
        const colH = 600;

        deck.forEach((col, i) => {
            const x = startX + i * (colW + gap);
            const rgb = hexToRgb(col.hex) || { r: 0, g: 0, b: 0 };
            const ink = getContrastInk(col.hex);

            ctx.fillStyle = col.hex;
            ctx.beginPath();
            ctx.roundRect(x, startY, colW, colH, 16);
            ctx.fill();

            ctx.strokeStyle = 'rgba(22, 22, 20, 0.14)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = ink;
            ctx.font = 'bold 20px "JetBrains Mono", monospace';
            ctx.fillText(`0${i + 1}`, x + 22, startY + 42);

            ctx.font = 'bold 32px "Space Grotesk", sans-serif';
            ctx.fillText(col.hex, x + 22, startY + colH - 94);

            ctx.font = '600 16px "JetBrains Mono", monospace';
            ctx.fillText(`RGB(${rgb.r}, ${rgb.g}, ${rgb.b})`, x + 22, startY + colH - 60);
            ctx.fillText(formatOklch(rgb.r, rgb.g, rgb.b), x + 22, startY + colH - 32);
        });

        ctx.fillStyle = '#87837A';
        ctx.font = '600 16px "JetBrains Mono", monospace';
        ctx.fillText('https://color-generator.corelumetech.in/', 60, 810);

        const link = document.createElement('a');
        link.download = `corelume-palette-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        playClick(680);
        showToast('Exported PNG Palette Poster');
    });

    btnExportSvg.addEventListener('click', () => {
        const w = 1200;
        const h = 520;
        const colW = 216;
        const gap = 15;
        const startX = 30;

        const colsMarkup = deck.map((col, i) => {
            const x = startX + i * (colW + gap);
            const ink = getContrastInk(col.hex);
            const rgb = hexToRgb(col.hex) || { r: 0, g: 0, b: 0 };
            const oklch = formatOklch(rgb.r, rgb.g, rgb.b);
            return `
  <g transform="translate(${x}, 75)">
    <rect width="${colW}" height="395" rx="14" fill="${col.hex}" stroke="rgba(22,22,20,0.14)" stroke-width="1.5"/>
    <text x="18" y="34" fill="${ink}" font-family="monospace" font-size="14" font-weight="700">0${i + 1}</text>
    <text x="18" y="325" fill="${ink}" font-family="sans-serif" font-size="24" font-weight="700">${col.hex}</text>
    <text x="18" y="352" fill="${ink}" font-family="monospace" font-size="12">${rgb.r}, ${rgb.g}, ${rgb.b}</text>
    <text x="18" y="372" fill="${ink}" font-family="monospace" font-size="11">${oklch}</text>
  </g>`;
        }).join('');

        const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#F5F3EE"/>
  <text x="30" y="45" fill="#161614" font-family="sans-serif" font-size="22" font-weight="700">CORELUME COLOR MASTER // ${harmonyMode.toUpperCase()}</text>
  ${colsMarkup}
</svg>`;

        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `corelume-palette-${Date.now()}.svg`;
        link.click();
        URL.revokeObjectURL(url);
        playClick(680);
        showToast('Exported Palette SVG');
    });

    btnExportActive.addEventListener('click', () => {
        const colors = selectedColors.length > 0 ? selectedColors : deck.map((c) => c.hex);
        const label = selectedColors.length > 0 ? 'Selected Swatches' : 'Active 5-Color Deck';
        openExporterModal(colors, label);
    });

    // --- WORKSPACE 2: Live UI Sandbox & CVD Vision Simulator ---
    const CVD_DESCRIPTIONS = {
        normal: '1:1 sRGB True Color',
        protanopia: 'Protanopia (Red-blind L-cone deficiency)',
        deuteranopia: 'Deuteranopia (Green-blind M-cone deficiency)',
        tritanopia: 'Tritanopia (Blue-yellow S-cone deficiency)',
        achromatopsia: 'Achromatopsia (Complete monochromacy)'
    };

    cvdModesEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-pill');
        if (!btn) return;
        cvdModesEl.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        cvdMode = btn.dataset.cvd;
        cvdStatusNote.textContent = CVD_DESCRIPTIONS[cvdMode] || '';
        playClick(540);
        renderDeck(false);
        renderSandbox();
    });

    function computeSmartRoleMapping() {
        // Pick lightest as bg/surface, darkest as ink, highest chroma as primary/secondary
        const scored = deck.map((c, idx) => {
            const rgb = hexToRgb(c.hex) || { r: 128, g: 128, b: 128 };
            const lum = getRelativeLuminance(rgb.r, rgb.g, rgb.b);
            const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
            return { idx, lum, sat: hsl.s };
        });
        const byLum = [...scored].sort((a, b) => b.lum - a.lum);
        const bgIdx = byLum[0].idx;
        const surfIdx = byLum[1] ? byLum[1].idx : bgIdx;
        const inkIdx = byLum[byLum.length - 1].idx;

        const remaining = scored.filter((s) => s.idx !== bgIdx && s.idx !== inkIdx);
        remaining.sort((a, b) => b.sat - a.sat);
        const primIdx = remaining[0] ? remaining[0].idx : 0;
        const secIdx = remaining[1] ? remaining[1].idx : (primIdx + 1) % 5;
        roleMapping = [bgIdx, surfIdx, inkIdx, primIdx, secIdx];
    }

    function renderSandbox() {
        const [bgI, surfI, inkI, primI, secI] = roleMapping;
        const rawBg = deck[bgI]?.hex || '#F5F3EE';
        const rawSurf = deck[surfI]?.hex || '#FFFFFF';
        const rawInk = deck[inkI]?.hex || '#161614';
        const rawPrim = deck[primI]?.hex || '#E04400';
        const rawSec = deck[secI]?.hex || '#2563EB';

        const bg = simulateHexForCvd(rawBg, cvdMode);
        const surf = simulateHexForCvd(rawSurf, cvdMode);
        let ink = simulateHexForCvd(rawInk, cvdMode);
        const prim = simulateHexForCvd(rawPrim, cvdMode);
        const sec = simulateHexForCvd(rawSec, cvdMode);

        // Ensure UI text stays legible if two colors are very close after shuffling
        const bgRgb = hexToRgb(bg);
        const inkRgb = hexToRgb(ink);
        if (bgRgb && inkRgb && getContrastRatio(bgRgb, inkRgb) < 2.2) {
            ink = getContrastInk(surf);
        }

        uiMockup.style.setProperty('--mock-bg', bg);
        uiMockup.style.setProperty('--mock-surface', surf);
        uiMockup.style.setProperty('--mock-ink', ink);
        uiMockup.style.setProperty('--mock-primary', prim);
        uiMockup.style.setProperty('--mock-secondary', sec);
        uiMockup.style.setProperty('--mock-ink-on-primary', getContrastInk(prim));
        uiMockup.style.setProperty('--mock-ink-on-secondary', getContrastInk(sec));

        // Update 5 chart bars with simulated palette
        const bars = uiMockup.querySelectorAll('.mock-bar');
        bars.forEach((bar, i) => {
            const hex = simulateHexForCvd(deck[i]?.hex || prim, cvdMode);
            bar.style.backgroundColor = hex;
        });

        // Update role mapping chips
        const roleLabels = [
            { name: 'Canvas', idx: bgI, hex: bg },
            { name: 'Surface', idx: surfI, hex: surf },
            { name: 'Ink', idx: inkI, hex: rawInk },
            { name: 'Primary', idx: primI, hex: prim },
            { name: 'Secondary', idx: secI, hex: sec }
        ];
        roleMapBar.innerHTML = '';
        roleLabels.forEach((r) => {
            const chip = document.createElement('span');
            chip.className = 'role-chip mono';
            chip.innerHTML = `<span class="role-dot" style="background:${r.hex};"></span><span>${r.name}: 0${r.idx + 1}</span>`;
            roleMapBar.appendChild(chip);
        });
    }

    btnShuffleRoles.addEventListener('click', () => {
        const indices = [0, 1, 2, 3, 4];
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        roleMapping = indices;
        playClick(580);
        renderSandbox();
    });

    btnToggleSandbox.addEventListener('click', () => {
        const isHidden = sandboxBody.hidden;
        sandboxBody.hidden = !isHidden;
        btnToggleSandbox.setAttribute('aria-expanded', String(isHidden));
        btnToggleSandbox.innerHTML = isHidden
            ? '<i class="fa-solid fa-chevron-up"></i><span>Hide Preview</span>'
            : '<i class="fa-solid fa-chevron-down"></i><span>Show Preview</span>';
        playClick(500);
    });

    // --- WORKSPACE 3A: Base Color Inspector & 10-Step Scale (50..950) ---
    function updateBaseInspector(source) {
        const hex = rgbToHex(currentColor.r, currentColor.g, currentColor.b);
        const rgbStr = `rgb(${currentColor.r}, ${currentColor.g}, ${currentColor.b})`;
        const hsl = rgbToHsl(currentColor.r, currentColor.g, currentColor.b);
        const oklch = rgbToOklch(currentColor.r, currentColor.g, currentColor.b);

        displayHex.textContent = hex;
        displayRgb.textContent = rgbStr;
        displayHsl.textContent = `${Math.round(hsl.h)}°, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%`;
        displayOklch.textContent = `${oklch.L}% ${oklch.C} ${oklch.H}`;

        if (source !== 'picker') colorPicker.value = hex;
        if (source !== 'hex') hexInput.value = hex;
        if (source !== 'rgb') {
            rgbR.value = currentColor.r;
            rgbG.value = currentColor.g;
            rgbB.value = currentColor.b;
        }

        renderShadesScale(hsl);
    }

    function renderShadesScale(hsl) {
        // 10-Step Scale: 50 to 950
        const steps = [
            { label: '50', l: 96 },
            { label: '100', l: 90 },
            { label: '200', l: 80 },
            { label: '300', l: 69 },
            { label: '400', l: 58 },
            { label: '500', l: clamp(hsl.l, 32, 62) },
            { label: '600', l: 38 },
            { label: '700', l: 29 },
            { label: '800', l: 20 },
            { label: '950', l: 10 }
        ];

        shadesContainer.innerHTML = '';
        steps.forEach((st) => {
            const stepHex = st.label === '500'
                ? rgbToHex(currentColor.r, currentColor.g, currentColor.b)
                : hslToHex(hsl.h, clamp(hsl.s, 8, 96), st.l);
            const ink = getContrastInk(stepHex);
            const isSel = selectedColors.includes(stepHex);

            const card = document.createElement('div');
            card.className = 'scale-step';
            card.style.backgroundColor = stepHex;
            card.style.color = ink;
            card.title = `Click to copy ${stepHex}`;

            const top = document.createElement('div');
            top.className = 'scale-step-top';
            top.innerHTML = `<span>${st.label}</span>`;

            const selBtn = document.createElement('button');
            selBtn.type = 'button';
            selBtn.className = `scale-select-btn ${isSel ? 'selected' : ''}`;
            selBtn.title = isSel ? 'Remove from selection' : 'Select for export';
            selBtn.innerHTML = isSel ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-plus"></i>';
            selBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSelection(stepHex);
                playClick(580);
            });
            top.appendChild(selBtn);

            const hexLabel = document.createElement('span');
            hexLabel.className = 'scale-hex';
            hexLabel.textContent = stepHex;

            card.append(top, hexLabel);
            card.addEventListener('click', () => {
                copyText(stepHex, `Copied ${stepHex}`);
                playClick(620);
            });

            shadesContainer.appendChild(card);
        });
    }

    colorPicker.addEventListener('input', (e) => {
        const rgb = hexToRgb(e.target.value);
        if (rgb) {
            currentColor = rgb;
            updateBaseInspector('picker');
        }
    });

    hexInput.addEventListener('input', (e) => {
        const rgb = hexToRgb(e.target.value);
        if (rgb) {
            currentColor = rgb;
            updateBaseInspector('hex');
        }
    });

    [rgbR, rgbG, rgbB].forEach((input) => {
        input.addEventListener('input', () => {
            currentColor = {
                r: clamp(parseInt(rgbR.value, 10) || 0, 0, 255),
                g: clamp(parseInt(rgbG.value, 10) || 0, 0, 255),
                b: clamp(parseInt(rgbB.value, 10) || 0, 0, 255)
            };
            updateBaseInspector('rgb');
        });
    });

    copyBaseHsl.addEventListener('click', () => {
        copyText(`hsl(${displayHsl.textContent})`);
        playClick(640);
    });

    copyBaseOklch.addEventListener('click', () => {
        copyText(`oklch(${displayOklch.textContent})`);
        playClick(640);
    });

    btnRandom.addEventListener('click', () => {
        currentColor = {
            r: Math.floor(Math.random() * 256),
            g: Math.floor(Math.random() * 256),
            b: Math.floor(Math.random() * 256)
        };
        updateBaseInspector('random');
        playClick(560);
    });

    btnSyncToDeck.addEventListener('click', () => {
        const hex = rgbToHex(currentColor.r, currentColor.g, currentColor.b);
        generateDeckPalette(true, hex);
        playClick(600);
        showToast(`Built ${harmonyMode} deck from ${hex}`);
    });

    // --- WORKSPACE 3B: CSS Gradient Studio ---
    function updateGradient() {
        const stopsList = gradState.stops === 3
            ? `${gradState.c1}, ${gradState.cmid}, ${gradState.c2}`
            : `${gradState.c1}, ${gradState.c2}`;

        let cssValue = '';
        if (gradState.type === 'linear') {
            cssValue = `linear-gradient(${gradState.angle}deg, ${stopsList})`;
            gradAngleControl.style.opacity = '1';
        } else if (gradState.type === 'radial') {
            cssValue = `radial-gradient(circle at center, ${stopsList})`;
            gradAngleControl.style.opacity = '0.45';
        } else {
            cssValue = `conic-gradient(from ${gradState.angle}deg, ${stopsList})`;
            gradAngleControl.style.opacity = '1';
        }

        gradientPreview.style.background = cssValue;
        codeGradient.textContent = `background: ${cssValue};`;
        gradHex1.textContent = gradState.c1;
        gradHexMid.textContent = gradState.cmid;
        gradHex2.textContent = gradState.c2;
        gradAngle.value = String(gradState.angle);
        gradAngleVal.textContent = String(gradState.angle);
        gradAngleDial.setAttribute('aria-valuenow', String(gradState.angle));
        gradDialNeedle.style.transform = `translate(-50%, -100%) rotate(${gradState.angle}deg)`;
    }

    gradTypeModes.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-pill');
        if (!btn) return;
        gradTypeModes.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        gradState.type = btn.dataset.gradType;
        playClick(520);
        updateGradient();
    });

    btnStops2.addEventListener('click', () => {
        gradState.stops = 2;
        btnStops2.classList.add('active');
        btnStops3.classList.remove('active');
        gradStop2Wrap.hidden = true;
        playClick(520);
        updateGradient();
    });

    btnStops3.addEventListener('click', () => {
        gradState.stops = 3;
        btnStops3.classList.add('active');
        btnStops2.classList.remove('active');
        gradStop2Wrap.hidden = false;
        playClick(520);
        updateGradient();
    });

    gradColor1.addEventListener('input', (e) => {
        gradState.c1 = e.target.value.toUpperCase();
        updateGradient();
    });

    gradColorMid.addEventListener('input', (e) => {
        gradState.cmid = e.target.value.toUpperCase();
        updateGradient();
    });

    gradColor2.addEventListener('input', (e) => {
        gradState.c2 = e.target.value.toUpperCase();
        updateGradient();
    });

    gradAngle.addEventListener('input', (e) => {
        gradState.angle = parseInt(e.target.value, 10) || 0;
        updateGradient();
    });

    // Interactive Angle Dial
    let isDialDragging = false;
    function setAngleFromPointer(clientX, clientY) {
        const rect = gradAngleDial.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let deg = Math.round(Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI) + 90);
        deg = ((deg % 360) + 360) % 360;
        gradState.angle = deg;
        updateGradient();
    }

    gradAngleDial.addEventListener('pointerdown', (e) => {
        isDialDragging = true;
        gradAngleDial.setPointerCapture(e.pointerId);
        setAngleFromPointer(e.clientX, e.clientY);
    });
    gradAngleDial.addEventListener('pointermove', (e) => {
        if (isDialDragging) setAngleFromPointer(e.clientX, e.clientY);
    });
    gradAngleDial.addEventListener('pointerup', () => {
        isDialDragging = false;
    });
    gradAngleDial.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            gradState.angle = (gradState.angle + 5) % 360;
            updateGradient();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            gradState.angle = (gradState.angle + 355) % 360;
            updateGradient();
        }
    });

    document.querySelectorAll('.preset-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            const parts = chip.dataset.preset.split(',');
            gradState.c1 = parts[0];
            gradColor1.value = parts[0];
            if (parts.length === 3) {
                gradState.stops = 3;
                gradState.cmid = parts[1];
                gradState.c2 = parts[2];
                gradColorMid.value = parts[1];
                gradColor2.value = parts[2];
                btnStops3.classList.add('active');
                btnStops2.classList.remove('active');
                gradStop2Wrap.hidden = false;
            } else {
                gradState.stops = 2;
                gradState.c2 = parts[1];
                gradColor2.value = parts[1];
                btnStops2.classList.add('active');
                btnStops3.classList.remove('active');
                gradStop2Wrap.hidden = true;
            }
            playClick(580);
            updateGradient();
        });
    });

    // --- WORKSPACE 3B: WCAG 2.1 + APCA Contrast Lab ---
    function setBadge(el, pass) {
        el.textContent = pass ? 'PASS' : 'FAIL';
        el.className = `badge ${pass ? 'pass' : 'fail'}`;
    }

    function updateContrastLab() {
        const bgHex = normalizeHex(contrastBg.value) || '#161614';
        const fgHex = normalizeHex(contrastFg.value) || '#F5F3EE';
        const bgRgb = hexToRgb(bgHex);
        const fgRgb = hexToRgb(fgHex);
        if (!bgRgb || !fgRgb) return;

        contrastPreview.style.backgroundColor = bgHex;
        contrastPreview.style.color = fgHex;

        const ratio = getContrastRatio(fgRgb, bgRgb);
        const lc = calcApcaLc(fgRgb, bgRgb);

        contrastRatioEl.textContent = `${ratio.toFixed(2)}:1`;
        contrastApcaEl.textContent = `Lc ${lc}`;

        setBadge(contrastAaEl, ratio >= 4.5);
        setBadge(contrastAaLargeEl, ratio >= 3.0);
        setBadge(contrastAaaEl, ratio >= 7.0);
        setBadge(contrastAaaLargeEl, ratio >= 4.5);
    }

    contrastBg.addEventListener('input', (e) => {
        contrastBgHex.value = e.target.value.toUpperCase();
        updateContrastLab();
    });
    contrastFg.addEventListener('input', (e) => {
        contrastFgHex.value = e.target.value.toUpperCase();
        updateContrastLab();
    });
    contrastBgHex.addEventListener('input', (e) => {
        const norm = normalizeHex(e.target.value);
        if (norm) {
            contrastBg.value = norm;
            updateContrastLab();
        }
    });
    contrastFgHex.addEventListener('input', (e) => {
        const norm = normalizeHex(e.target.value);
        if (norm) {
            contrastFg.value = norm;
            updateContrastLab();
        }
    });

    btnSwapContrast.addEventListener('click', () => {
        const temp = contrastBg.value;
        contrastBg.value = contrastFg.value;
        contrastFg.value = temp;
        contrastBgHex.value = contrastBg.value.toUpperCase();
        contrastFgHex.value = contrastFg.value.toUpperCase();
        playClick(540);
        updateContrastLab();
    });

    btnAutofixContrast.addEventListener('click', () => {
        const bgRgb = hexToRgb(contrastBg.value);
        const fgRgb = hexToRgb(contrastFg.value);
        if (!bgRgb || !fgRgb) return;

        const currentRatio = getContrastRatio(fgRgb, bgRgb);
        if (currentRatio >= 4.5) {
            showToast(`Already WCAG AA compliant (${currentRatio.toFixed(2)}:1)`);
            playClick(520);
            return;
        }

        const fgHsl = rgbToHsl(fgRgb.r, fgRgb.g, fgRgb.b);
        let bestHex = null;
        let bestDist = Infinity;

        // Search all integer lightness steps 0..100 preserving hue (and saturation, or gently relaxing if needed)
        for (let l = 0; l <= 100; l++) {
            const candidate = hslToRgb(fgHsl.h, fgHsl.s, l);
            if (getContrastRatio(candidate, bgRgb) >= 4.55) {
                const dist = Math.abs(l - fgHsl.l);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestHex = rgbToHex(candidate.r, candidate.g, candidate.b);
                }
            }
        }

        // Fallback if extreme saturation prevents 4.5:1
        if (!bestHex) {
            const bgLum = getRelativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);
            bestHex = bgLum > 0.179 ? '#111110' : '#FAF9F6';
        }

        contrastFg.value = bestHex;
        contrastFgHex.value = bestHex;
        updateContrastLab();
        const fixedRatio = getContrastRatio(hexToRgb(bestHex), bgRgb);
        playClick(680);
        showToast(`Auto-fixed foreground to ${bestHex} (${fixedRatio.toFixed(2)}:1)`);
    });

    // --- WORKSPACE 3C: Quantized Image Extractor & 5x Pixel Loupe ---
    function loadCanvasFromSource(img) {
        const maxDim = 760;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
        }
        imageCanvas.width = w;
        imageCanvas.height = h;
        const ctx = imageCanvas.getContext('2d', { willReadFrequently: true });
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        imageDropzone.hidden = true;
        imagePreviewContainer.hidden = false;
        extractQuantizedColors(ctx, w, h);
    }

    imageUpload.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                loadCanvasFromSource(img);
                playClick(600);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });

    // Drag & drop onto dropzone
    imageDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        imageDropzone.classList.add('drag-over');
    });
    imageDropzone.addEventListener('dragleave', () => {
        imageDropzone.classList.remove('drag-over');
    });
    imageDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        imageDropzone.classList.remove('drag-over');
        const file = e.dataTransfer.files && e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => loadCanvasFromSource(img);
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    // Procedural Bauhaus Test Pattern
    btnSampleImage.addEventListener('click', () => {
        const off = document.createElement('canvas');
        off.width = 640;
        off.height = 400;
        const c = off.getContext('2d');
        c.fillStyle = '#F5F3EE';
        c.fillRect(0, 0, 640, 400);
        c.fillStyle = '#161614';
        c.fillRect(40, 40, 220, 320);
        c.fillStyle = '#E04400';
        c.beginPath();
        c.arc(410, 175, 118, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#0055FF';
        c.fillRect(290, 250, 310, 110);
        c.fillStyle = '#F59E0B';
        c.beginPath();
        c.moveTo(150, 80);
        c.lineTo(240, 220);
        c.lineTo(60, 220);
        c.closePath();
        c.fill();
        c.fillStyle = '#0F9D58';
        c.fillRect(480, 40, 120, 140);

        const img = new Image();
        img.onload = () => loadCanvasFromSource(img);
        img.src = off.toDataURL('image/png');
        playClick(600);
    });

    // K-Means Color Quantization (6 dominant colors with % coverage)
    function extractQuantizedColors(ctx, width, height) {
        const data = ctx.getImageData(0, 0, width, height).data;
        const totalPixels = width * height;
        const stride = Math.max(1, Math.floor(totalPixels / 4500));
        const samples = [];

        for (let p = 0; p < totalPixels; p += stride) {
            const i = p * 4;
            if (data[i + 3] < 128) continue; // skip transparent pixels
            samples.push([data[i], data[i + 1], data[i + 2]]);
        }

        if (samples.length === 0) {
            extractedColors = [];
            renderExtractedColors();
            return;
        }

        const k = Math.min(8, samples.length);
        // K-Means++ deterministic-style spread initialization
        const centroids = [samples[0].slice()];
        while (centroids.length < k) {
            let bestIdx = 0;
            let bestDist = -1;
            for (let s = 0; s < samples.length; s += Math.max(1, Math.floor(samples.length / 250))) {
                let minD = Infinity;
                for (let c = 0; c < centroids.length; c++) {
                    const dr = samples[s][0] - centroids[c][0];
                    const dg = samples[s][1] - centroids[c][1];
                    const db = samples[s][2] - centroids[c][2];
                    const d = dr * dr + dg * dg + db * db;
                    if (d < minD) minD = d;
                }
                if (minD > bestDist) {
                    bestDist = minD;
                    bestIdx = s;
                }
            }
            centroids.push(samples[bestIdx].slice());
        }

        let counts = new Array(k).fill(0);
        for (let iter = 0; iter < 10; iter++) {
            const sums = Array.from({ length: k }, () => [0, 0, 0]);
            counts = new Array(k).fill(0);

            for (let s = 0; s < samples.length; s++) {
                const px = samples[s];
                let minD = Infinity;
                let bestC = 0;
                for (let c = 0; c < k; c++) {
                    const dr = px[0] - centroids[c][0];
                    const dg = px[1] - centroids[c][1];
                    const db = px[2] - centroids[c][2];
                    const d = dr * dr + dg * dg + db * db;
                    if (d < minD) {
                        minD = d;
                        bestC = c;
                    }
                }
                sums[bestC][0] += px[0];
                sums[bestC][1] += px[1];
                sums[bestC][2] += px[2];
                counts[bestC]++;
            }

            for (let c = 0; c < k; c++) {
                if (counts[c] > 0) {
                    centroids[c][0] = sums[c][0] / counts[c];
                    centroids[c][1] = sums[c][1] / counts[c];
                    centroids[c][2] = sums[c][2] / counts[c];
                }
            }
        }

        // Merge near-duplicates (Euclidean distance < 26)
        const clusters = [];
        for (let c = 0; c < k; c++) {
            if (counts[c] === 0) continue;
            const rgb = centroids[c];
            let merged = false;
            for (const existing of clusters) {
                const dr = rgb[0] - existing.r;
                const dg = rgb[1] - existing.g;
                const db = rgb[2] - existing.b;
                if (Math.sqrt(dr * dr + dg * dg + db * db) < 26) {
                    const total = existing.count + counts[c];
                    existing.r = (existing.r * existing.count + rgb[0] * counts[c]) / total;
                    existing.g = (existing.g * existing.count + rgb[1] * counts[c]) / total;
                    existing.b = (existing.b * existing.count + rgb[2] * counts[c]) / total;
                    existing.count = total;
                    merged = true;
                    break;
                }
            }
            if (!merged) {
                clusters.push({ r: rgb[0], g: rgb[1], b: rgb[2], count: counts[c] });
            }
        }

        clusters.sort((a, b) => b.count - a.count);
        const totalSampled = samples.length;
        extractedColors = clusters.slice(0, 6).map((cl) => ({
            hex: rgbToHex(cl.r, cl.g, cl.b),
            pct: Math.max(1, Math.round((cl.count / totalSampled) * 100))
        }));

        renderExtractedColors();
    }

    function renderSwatchChipGrid(container, items, isExtracted) {
        container.innerHTML = '';
        if (items.length === 0) {
            container.innerHTML = isExtracted
                ? '<p class="empty-hint">No opaque pixels detected.</p>'
                : '<p class="empty-hint">Click anywhere on the image canvas to sample exact pixel HEX codes.</p>';
            return;
        }

        items.forEach((item) => {
            const hex = typeof item === 'string' ? item : item.hex;
            const pct = typeof item === 'object' && item.pct !== undefined ? `${item.pct}%` : 'PIXEL';
            const ink = getContrastInk(hex);
            const isSel = selectedColors.includes(hex);

            const card = document.createElement('div');
            card.className = 'swatch-chip-card';
            card.style.backgroundColor = hex;
            card.style.color = ink;
            card.title = `Click to copy ${hex}`;

            const top = document.createElement('div');
            top.className = 'swatch-chip-top';
            top.innerHTML = `<span>${pct}</span>`;

            const selBtn = document.createElement('button');
            selBtn.type = 'button';
            selBtn.className = `scale-select-btn ${isSel ? 'selected' : ''}`;
            selBtn.innerHTML = isSel ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-plus"></i>';
            selBtn.title = isSel ? 'Remove from selection' : 'Select for export';
            selBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSelection(hex);
                playClick(580);
            });
            top.appendChild(selBtn);

            const hexEl = document.createElement('span');
            hexEl.className = 'swatch-chip-hex';
            hexEl.textContent = hex;

            card.append(top, hexEl);
            card.addEventListener('click', () => {
                copyText(hex, `Copied ${hex}`);
                playClick(640);
            });
            container.appendChild(card);
        });
    }

    function renderExtractedColors() {
        renderSwatchChipGrid(paletteExtracted, extractedColors, true);
        btnSendExtracted.hidden = extractedColors.length === 0;
    }

    function renderPickedColors() {
        renderSwatchChipGrid(palettePicked, pickedColors, false);
        btnClearPicked.hidden = pickedColors.length === 0;
    }

    btnSendExtracted.addEventListener('click', () => {
        if (extractedColors.length === 0) return;
        for (let i = 0; i < 5; i++) {
            const hex = extractedColors[i % extractedColors.length].hex;
            deck[i] = { hex, locked: false };
        }
        pushHistory();
        renderDeck(true);
        renderSandbox();
        playClick(640);
        showToast('Applied extracted image colors to 5-column deck');
    });

    btnClearPicked.addEventListener('click', () => {
        pickedColors = [];
        renderPickedColors();
        playClick(460);
    });

    // 5x Magnified Circular Pixel-Grid Crosshair Loupe
    imageCanvas.addEventListener('mousemove', (e) => {
        const rect = imageCanvas.getBoundingClientRect();
        const scaleX = imageCanvas.width / rect.width;
        const scaleY = imageCanvas.height / rect.height;
        const px = clamp(Math.floor((e.clientX - rect.left) * scaleX), 0, imageCanvas.width - 1);
        const py = clamp(Math.floor((e.clientY - rect.top) * scaleY), 0, imageCanvas.height - 1);

        const srcCtx = imageCanvas.getContext('2d', { willReadFrequently: true });
        const pixel = srcCtx.getImageData(px, py, 1, 1).data;
        const hex = rgbToHex(pixel[0], pixel[1], pixel[2]);

        // Render 21x21 source pixels at ~5x zoom into 110x110 loupe canvas
        const lCtx = loupeCanvas.getContext('2d');
        const radius = 10; // 21x21 grid
        const cell = loupeCanvas.width / (radius * 2 + 1);
        lCtx.clearRect(0, 0, loupeCanvas.width, loupeCanvas.height);

        const patch = srcCtx.getImageData(px - radius, py - radius, radius * 2 + 1, radius * 2 + 1).data;
        for (let gy = 0; gy < radius * 2 + 1; gy++) {
            for (let gx = 0; gx < radius * 2 + 1; gx++) {
                const idx = (gy * (radius * 2 + 1) + gx) * 4;
                const sx = px - radius + gx;
                const sy = py - radius + gy;
                if (sx < 0 || sy < 0 || sx >= imageCanvas.width || sy >= imageCanvas.height) {
                    lCtx.fillStyle = '#161614';
                } else {
                    lCtx.fillStyle = `rgb(${patch[idx]}, ${patch[idx + 1]}, ${patch[idx + 2]})`;
                }
                lCtx.fillRect(gx * cell, gy * cell, Math.ceil(cell), Math.ceil(cell));
            }
        }

        // Subtle pixel grid
        lCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        lCtx.lineWidth = 0.5;
        for (let g = 0; g <= radius * 2 + 1; g++) {
            const pos = Math.round(g * cell) + 0.5;
            lCtx.beginPath();
            lCtx.moveTo(pos, 0);
            lCtx.lineTo(pos, loupeCanvas.height);
            lCtx.stroke();
            lCtx.beginPath();
            lCtx.moveTo(0, pos);
            lCtx.lineTo(loupeCanvas.width, pos);
            lCtx.stroke();
        }

        loupeHex.textContent = hex;
        colorLoupe.hidden = false;
        colorLoupe.style.left = `${e.clientX - rect.left}px`;
        colorLoupe.style.top = `${e.clientY - rect.top}px`;
    });

    imageCanvas.addEventListener('mouseleave', () => {
        colorLoupe.hidden = true;
    });

    imageCanvas.addEventListener('click', (e) => {
        const rect = imageCanvas.getBoundingClientRect();
        const scaleX = imageCanvas.width / rect.width;
        const scaleY = imageCanvas.height / rect.height;
        const px = clamp(Math.floor((e.clientX - rect.left) * scaleX), 0, imageCanvas.width - 1);
        const py = clamp(Math.floor((e.clientY - rect.top) * scaleY), 0, imageCanvas.height - 1);
        const ctx = imageCanvas.getContext('2d', { willReadFrequently: true });
        const pixel = ctx.getImageData(px, py, 1, 1).data;
        const hex = rgbToHex(pixel[0], pixel[1], pixel[2]);

        if (!pickedColors.includes(hex)) {
            pickedColors.unshift(hex);
            if (pickedColors.length > 18) pickedColors.pop();
            renderPickedColors();
        }
        copyText(hex, `Picked & copied ${hex}`);
        playClick(660);
    });

    // --- Selection Dock & Universal Code Exporter ---
    function toggleSelection(hex) {
        const norm = normalizeHex(hex);
        if (!norm) return;
        const index = selectedColors.indexOf(norm);
        if (index === -1) {
            selectedColors.push(norm);
        } else {
            selectedColors.splice(index, 1);
        }
        renderSelectionDock();
        renderDeck(false);
        renderShadesScale(rgbToHsl(currentColor.r, currentColor.g, currentColor.b));
        renderExtractedColors();
        renderPickedColors();
    }

    function renderSelectionDock() {
        if (selectedColors.length === 0) {
            selectionBar.hidden = true;
            return;
        }
        selectionBar.hidden = false;
        selectedCountEl.textContent = `${selectedColors.length} Selected`;
        selectedColorsPreview.innerHTML = '';
        selectedColors.forEach((hex) => {
            const chip = document.createElement('span');
            chip.className = 'dock-mini-swatch';
            chip.style.backgroundColor = hex;
            chip.title = `${hex} (click to remove)`;
            chip.addEventListener('click', () => {
                toggleSelection(hex);
                playClick(460);
            });
            selectedColorsPreview.appendChild(chip);
        });
    }

    btnClearSelection.addEventListener('click', () => {
        selectedColors = [];
        renderSelectionDock();
        renderDeck(false);
        renderShadesScale(rgbToHsl(currentColor.r, currentColor.g, currentColor.b));
        renderExtractedColors();
        renderPickedColors();
        playClick(440);
    });

    function openExporterModal(colorsList, sourceLabel) {
        const list = colorsList && colorsList.length > 0 ? colorsList : deck.map((c) => c.hex);
        exportSourceNote.textContent = `Exporting ${list.length} color${list.length === 1 ? '' : 's'} (${sourceLabel})`;

        // 1. CSS Variables (HEX + OKLCH)
        const cssLines = list.map((hex, i) => {
            const rgb = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
            return `  --color-${i + 1}: ${hex};\n  --color-${i + 1}-oklch: ${formatOklch(rgb.r, rgb.g, rgb.b)};`;
        }).join('\n');
        codeCss.textContent = `:root {\n${cssLines}\n}`;

        // 2. Tailwind v4 @theme
        const twLines = list.map((hex, i) => `  --color-palette-${i + 1}: ${hex};`).join('\n');
        codeTailwind.textContent = `@import "tailwindcss";\n\n@theme {\n${twLines}\n}`;

        // 3. W3C Design Tokens JSON
        const w3cObj = { palette: {} };
        list.forEach((hex, i) => {
            const rgb = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
            w3cObj.palette[`color-${i + 1}`] = {
                $type: 'color',
                $value: hex,
                $description: `RGB(${rgb.r}, ${rgb.g}, ${rgb.b}) / ${formatOklch(rgb.r, rgb.g, rgb.b)}`
            };
        });
        codeW3c.textContent = JSON.stringify(w3cObj, null, 2);

        // 4. Flutter / Dart
        const flLines = list.map((hex, i) => `  static const Color color${i + 1} = Color(0xFF${hex.slice(1)});`).join('\n');
        codeFlutter.textContent = `import 'package:flutter/material.dart';\n\nclass AppPalette {\n${flLines}\n}`;

        // 5. SwiftUI
        const swLines = list.map((hex, i) => {
            const rgb = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
            const r = (rgb.r / 255).toFixed(3);
            const g = (rgb.g / 255).toFixed(3);
            const b = (rgb.b / 255).toFixed(3);
            return `    static let color${i + 1} = Color(red: ${r}, green: ${g}, blue: ${b}) // ${hex}`;
        }).join('\n');
        codeSwiftui.textContent = `import SwiftUI\n\nextension Color {\n${swLines}\n}`;

        // 6. Android XML
        const andLines = list.map((hex, i) => `    <color name="palette_color_${i + 1}">${hex}</color>`).join('\n');
        codeAndroid.textContent = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${andLines}\n</resources>`;

        converterModal.hidden = false;
        playClick(600);
    }

    btnOpenConverter.addEventListener('click', () => {
        openExporterModal(selectedColors, 'Selection Dock');
    });

    btnCloseModal.addEventListener('click', () => {
        converterModal.hidden = true;
    });

    converterModal.addEventListener('click', (e) => {
        if (e.target === converterModal) converterModal.hidden = true;
    });

    exportTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-pill');
        if (!btn) return;
        const tab = btn.dataset.exportTab;
        exportTabs.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.export-pane').forEach((pane) => {
            pane.hidden = pane.dataset.exportPane !== tab;
        });
        playClick(520);
    });

    // Global Copy Buttons
    document.querySelectorAll('.btn-copy').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const targetEl = document.getElementById(targetId);
            if (targetEl) {
                copyText(targetEl.textContent, 'Copied snippet to clipboard');
                playClick(640);
            }
        });
    });

    // --- Keyboard Shortcuts & Modals ---
    function isTypingTarget(el) {
        if (!el) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }

    function closeAllModals() {
        converterModal.hidden = true;
        shortcutsModal.hidden = true;
        legalModal.hidden = true;
        savedDrawer.hidden = true;
        btnToggleSaved.setAttribute('aria-expanded', 'false');
        openShadePopoverIndex = null;
        renderDeck(false);
    }

    btnShortcuts.addEventListener('click', () => {
        shortcutsModal.hidden = false;
        playClick(560);
    });
    btnCloseShortcuts.addEventListener('click', () => {
        shortcutsModal.hidden = true;
    });
    shortcutsModal.addEventListener('click', (e) => {
        if (e.target === shortcutsModal) shortcutsModal.hidden = true;
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
            return;
        }

        if (isTypingTarget(document.activeElement)) return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey) redoDeck();
            else undoDeck();
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
            e.preventDefault();
            redoDeck();
            return;
        }

        if (e.code === 'Space') {
            if (!converterModal.hidden || !shortcutsModal.hidden || !legalModal.hidden) return;
            e.preventDefault();
            playClick(560);
            generateDeckPalette(true);
            return;
        }

        if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey) {
            const targetIdx = hoveredColumnIndex !== null ? hoveredColumnIndex : activeColumnIndex;
            toggleLockColumn(targetIdx);
            return;
        }

        if (e.key.toLowerCase() === 't' && !e.ctrlKey && !e.metaKey) {
            toggleTheme();
            return;
        }

        if (e.key === '?') {
            e.preventDefault();
            shortcutsModal.hidden = !shortcutsModal.hidden;
            playClick(560);
        }
    });

    // --- Legal Modal ---
    const legalTabs = ['about', 'privacy', 'terms', 'contact'];
    function showLegalTab(tabName) {
        legalTabs.forEach((t) => {
            const btn = document.getElementById('tab-' + t);
            const content = document.getElementById('content-' + t);
            if (btn && content) {
                btn.classList.toggle('active', t === tabName);
                content.hidden = t !== tabName;
            }
        });
        legalModal.hidden = false;
    }

    legalTabs.forEach((t) => {
        const btn = document.getElementById('tab-' + t);
        if (btn) btn.addEventListener('click', () => showLegalTab(t));
    });

    document.querySelectorAll('.open-legal-modal').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showLegalTab(link.getAttribute('data-tab') || 'about');
            playClick(540);
        });
    });

    legalModalClose.addEventListener('click', () => {
        legalModal.hidden = true;
    });
    legalModal.addEventListener('click', (e) => {
        if (e.target === legalModal) legalModal.hidden = true;
    });

    // --- Initial Boot ---
    updateThemeUI();
    updateSfxUI();
    loadSavedPalettes();
    computeSmartRoleMapping();
    pushHistory();
    renderDeck(false);
    renderSandbox();
    updateBaseInspector('init');
    updateGradient();
    updateContrastLab();
    renderSelectionDock();
});
