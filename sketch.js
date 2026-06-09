// ────────────────────────────────────────────────────────
//  Walker Particles · p5.js Interactive Visuals
// ────────────────────────────────────────────────────────

let particles = [];
let targetCount;

// DOM refs
let countSlider, speedSlider, trajectorySlider, lifeSlider;
let countLabel, speedLabel, trajectoryLabel, lifeLabel;
let statsCount, statsFps;
let trailToggle;

// Mobile DOM refs
let countSliderM, speedSliderM, trajectorySliderM, lifeSliderM;
let countLabelM, speedLabelM, trajectoryLabelM, lifeLabelM;
let statsCountM, statsFpsM;
let trailToggleM;
let mobileDrawer, mobileDrawerBtn, mobileDrawerClose;
let drawerTouchStartY = null;
let drawerTouchCurrentY = null;
let paletteBtnM, galleryPatternsBtnM, galleryImagesBtnM;
let paletteStatusM, paletteClearM, paletteSwatchM;
let paletteIndicatorM;

// Trail mode
let usePermTrail = false;

// Shape & fill mode
const SHAPES = ['circle', 'square', 'cross'];
let currentShape = 'circle';
let useLinesMode = false;  // false = sólido, true = solo líneas

// Shape/fill DOM refs
let shapeBtns, shapeBtnsM;
let fillToggle, fillToggleM;

// Palette
let colorGrid = null;
let paletteActive = false;
const GRID_SIZE = 300;
let paletteInput, paletteBtn, paletteStatus, paletteClear, paletteSwatch;

// Gallery (patterns + images)
let galleryPatternsBtn, galleryImagesBtn, galleryModal, galleryGrid, galleryClose, galleryTitle;
const GALLERY_PALETTES = [
  { name: 'Arcoíris',   draw: drawRainbowPalette },
  { name: 'Atardecer',  draw: drawSunsetPalette },
  { name: 'Océano',     draw: drawOceanPalette },
  { name: 'Bosque',     draw: drawForestPalette },
  { name: 'Neón',       draw: drawNeonPalette },
  { name: 'Pastel',     draw: drawPastelPalette },
  { name: 'Monocromo',  draw: drawMonochromePalette },
  { name: 'Aurora',     draw: drawAuroraPalette },
  { name: 'Fuego',      draw: drawFirePalette },
  { name: 'Pixelado',   draw: drawPixelatedPalette }
];
let galleryThumbnails = [];   // [{ name, dataUrl }]
const THUMB_SIZE = 80;

// ── Auth & API ───────────────────────────────────────
const API_BASE = (typeof window !== 'undefined' && window.location.protocol === 'file:')
  ? 'http://localhost:3000'
  : '';
let authToken = localStorage.getItem('walker_auth_token') || null;
let authUsername = localStorage.getItem('walker_auth_username') || null;
let isLoggedIn = !!authToken;

// Auth DOM refs
let loginBtn, loginBtnM;
let authModal, authClose, authTitle;
let authUsernameEl, authPasswordEl, authError;
let authLoginBtn, authRegisterBtn, authLogoutBtn;
let savePresetBtn, loadPresetsBtn;

// Renovación continua
let renewAccum = 0;
const RENEW_RATE = 30 / 20;
const LIFE_JITTER = 5;

// ── Helpers ────────────────────────────────────────────
function computeCanvasSize() {
  // En mobile (≤780px) el panel se oculta, el canvas ocupa todo
  const isMobile = windowWidth <= 780;
  const offset = isMobile ? 0 : 536; // dos paneles + brechas laterales
  const maxH = isMobile ? windowHeight : windowHeight - 32;
  return floor(constrain(windowWidth - offset, 180, maxH));
}

// ── p5 Setup ──────────────────────────────────────────
function setup() {
  const size = computeCanvasSize();
  const canvas = createCanvas(size, size);
  canvas.parent('canvas-container');
  colorMode(HSB, 360, 100, 100, 100);
  frameRate(60);

  // ── Cache DOM refs ──
  countSlider      = select('#count-slider');
  speedSlider      = select('#speed-slider');
  trajectorySlider = select('#trajectory-slider');
  lifeSlider       = select('#life-slider');
  countLabel       = select('#count-value');
  speedLabel       = select('#speed-value');
  trajectoryLabel  = select('#trajectory-value');
  lifeLabel        = select('#life-value');
  statsCount       = select('#stats-count');
  statsFps         = select('#stats-fps');

  // ── Mobile DOM refs ──
  countSliderM      = select('#count-slider-mobile');
  speedSliderM      = select('#speed-slider-mobile');
  trajectorySliderM = select('#trajectory-slider-mobile');
  lifeSliderM       = select('#life-slider-mobile');
  countLabelM       = select('#count-value-mobile');
  speedLabelM       = select('#speed-value-mobile');
  trajectoryLabelM  = select('#trajectory-value-mobile');
  lifeLabelM        = select('#life-value-mobile');
  statsCountM       = select('#stats-count-mobile');
  statsFpsM         = select('#stats-fps-mobile');
  trailToggleM      = select('#trail-toggle-mobile');
  mobileDrawer      = select('#mobile-drawer');
  mobileDrawerBtn   = select('#mobile-drawer-toggle');
  paletteBtnM       = select('#palette-btn-mobile');
  galleryPatternsBtnM = select('#gallery-patterns-btn-mobile');
  galleryImagesBtnM   = select('#gallery-images-btn-mobile');
  paletteStatusM    = select('#palette-status-mobile');
  paletteClearM     = select('#palette-clear-mobile');
  paletteSwatchM    = select('#palette-swatch-mobile');
  paletteIndicatorM = select('#palette-indicator-mobile');

  // ── Trail toggle ──
  trailToggle = select('#trail-toggle');
  trailToggle.mouseClicked(toggleTrailMode);
  trailToggleM.mouseClicked(toggleTrailMode);

  // ── Shape segmented control ──
  shapeBtns = selectAll('#shape-select .seg-opt');
  shapeBtnsM = selectAll('#shape-select-mobile .seg-opt');
  function handleShapeClick() {
    shapeBtns.forEach(b => b.removeClass('selected'));
    this.addClass('selected');
    currentShape = this.attribute('data-shape');
    // Sync mobile
    shapeBtnsM.forEach(b => {
      b.removeClass('selected');
      if (b.attribute('data-shape') === currentShape) b.addClass('selected');
    });
  }
  shapeBtns.forEach(b => b.mouseClicked(handleShapeClick));
  shapeBtnsM.forEach(b => b.mouseClicked(function() {
    shapeBtnsM.forEach(bb => bb.removeClass('selected'));
    this.addClass('selected');
    currentShape = this.attribute('data-shape');
    shapeBtns.forEach(bb => {
      bb.removeClass('selected');
      if (bb.attribute('data-shape') === currentShape) bb.addClass('selected');
    });
  }));

  // ── Fill toggle ──
  fillToggle = select('#fill-toggle');
  fillToggleM = select('#fill-toggle-mobile');
  function toggleFillMode() {
    useLinesMode = !useLinesMode;
    [fillToggle, fillToggleM].forEach(btn => {
      if (btn) {
        if (useLinesMode) btn.addClass('lines');
        else btn.removeClass('lines');
      }
    });
  }
  fillToggle.mouseClicked(toggleFillMode);
  fillToggleM.mouseClicked(toggleFillMode);

  // ── Mobile drawer toggle ──
  mobileDrawerBtn.mouseClicked(() => {
    mobileDrawer.toggleClass('open');
  });

  mobileDrawerClose = select('#mobile-drawer-close');
  if (mobileDrawerClose) {
    mobileDrawerClose.mouseClicked(() => {
      mobileDrawer.removeClass('open');
    });
  }

  function closeMobileDrawer() {
    if (mobileDrawer) mobileDrawer.removeClass('open');
  }

  function onDrawerTouchStart(event) {
    if (!event.touches || event.touches.length !== 1) return;
    drawerTouchStartY = event.touches[0].clientY;
    drawerTouchCurrentY = drawerTouchStartY;
  }

  function onDrawerTouchMove(event) {
    if (drawerTouchStartY === null || !event.touches || event.touches.length !== 1) return;
    drawerTouchCurrentY = event.touches[0].clientY;
  }

  function onDrawerTouchEnd() {
    if (drawerTouchStartY === null) return;
    const deltaY = drawerTouchCurrentY - drawerTouchStartY;
    if (deltaY > 60 && mobileDrawer.elt.scrollTop === 0) {
      closeMobileDrawer();
    }
    drawerTouchStartY = null;
    drawerTouchCurrentY = null;
  }

  if (mobileDrawer) {
    const drawerEl = mobileDrawer.elt;
    drawerEl.addEventListener('touchstart', onDrawerTouchStart, { passive: true });
    drawerEl.addEventListener('touchmove', onDrawerTouchMove, { passive: true });
    drawerEl.addEventListener('touchend', onDrawerTouchEnd);
  }

  // ── Palette ──
  paletteInput  = select('#palette-input');
  paletteBtn    = select('#palette-btn');
  paletteStatus = select('#palette-status');
  paletteClear  = select('#palette-clear');
  paletteSwatch = select('#palette-swatch');

  paletteBtn.mouseClicked(() => paletteInput.elt.click());
  paletteBtnM.mouseClicked(() => paletteInput.elt.click());
  paletteInput.elt.addEventListener('change', handlePaletteFile);
  paletteClear.mouseClicked(clearPalette);
  paletteClearM.mouseClicked(clearPalette);

  // ── Theme toggle ──
  const themeBtn = select('#theme-btn');
  const themeBtnM = select('#theme-btn-mobile');
  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    html.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
  }
  if (themeBtn) themeBtn.mouseClicked(toggleTheme);
  if (themeBtnM) themeBtnM.mouseClicked(toggleTheme);

  // ── Save ──
  const saveBtn = select('#save-btn');
  const saveBtnM = select('#save-btn-mobile');
  if (saveBtn) saveBtn.mouseClicked(saveCanvasSnapshot);
  if (saveBtnM) saveBtnM.mouseClicked(saveCanvasSnapshot);

  // ── Gallery ──
  galleryPatternsBtn = select('#gallery-patterns-btn');
  galleryImagesBtn   = select('#gallery-images-btn');
  galleryModal       = select('#gallery-modal');
  galleryGrid        = select('#gallery-grid');
  galleryClose       = select('#gallery-close');
  galleryTitle       = select('#gallery-title');

  galleryPatternsBtn.mouseClicked(openPatternGallery);
  galleryPatternsBtnM.mouseClicked(openPatternGallery);
  galleryImagesBtn.mouseClicked(openImageGallery);
  galleryImagesBtnM.mouseClicked(openImageGallery);
  galleryClose.mouseClicked(closeGallery);
  galleryModal.mouseClicked(e => {
    if (e.target === galleryModal.elt) closeGallery();
  });

  // ── Auth DOM refs ──
  loginBtn = select('#login-btn');
  loginBtnM = select('#login-btn-mobile');
  authModal = select('#auth-modal');
  authClose = select('#auth-close');
  authTitle = select('#auth-title');
  authUsernameEl = select('#auth-username');
  authPasswordEl = select('#auth-password');
  authError = select('#auth-error');
  authLoginBtn = select('#auth-login-btn');
  authRegisterBtn = select('#auth-register-btn');
  authLogoutBtn = select('#auth-logout-btn');
  savePresetBtn = select('#save-preset-btn');
  loadPresetsBtn = select('#load-presets-btn');

  // ── Auth event handlers ──
  if (loginBtn) loginBtn.mouseClicked(openAuthModal);
  if (loginBtnM) loginBtnM.mouseClicked(openAuthModal);
  if (authClose) authClose.mouseClicked(closeAuthModal);
  if (authModal) authModal.mouseClicked(e => {
    if (e.target === authModal.elt) closeAuthModal();
  });
  if (authLoginBtn) authLoginBtn.mouseClicked(handleLogin);
  if (authRegisterBtn) authRegisterBtn.mouseClicked(handleRegister);
  if (authLogoutBtn) authLogoutBtn.mouseClicked(handleLogout);

  // ── Preset event handlers ──
  if (savePresetBtn) savePresetBtn.mouseClicked(handleSavePreset);
  if (loadPresetsBtn) loadPresetsBtn.mouseClicked(handleLoadPresets);
  // Mobile preset buttons
  const savePresetBtnM = select('#save-preset-btn-mobile');
  const loadPresetsBtnM = select('#load-presets-btn-mobile');
  if (savePresetBtnM) savePresetBtnM.mouseClicked(handleSavePreset);
  if (loadPresetsBtnM) loadPresetsBtnM.mouseClicked(handleLoadPresets);

  // ── Enter-key on auth modal ──
  function onAuthKeydown(e) {
    if (e.key === 'Enter') {
      // If logout is visible, user is logged in — ignore Enter
      if (authLogoutBtn && authLogoutBtn.elt.style.display !== 'block') {
        // Prefer login if username has value, else register
        if (authUsernameEl.elt.value.trim()) {
          handleLogin();
        }
      }
    }
  }
  if (authUsernameEl && authUsernameEl.elt) {
    authUsernameEl.elt.addEventListener('keydown', onAuthKeydown);
  }
  if (authPasswordEl && authPasswordEl.elt) {
    authPasswordEl.elt.addEventListener('keydown', onAuthKeydown);
  }

  // ── Auto-restore session ──
  if (isLoggedIn) {
    updateAuthUI();
  }

  initGallery();

  // ── Desktop slider events ──
  countSlider.input(syncCount);
  speedSlider.input(syncLabels);
  trajectorySlider.input(syncLabels);
  lifeSlider.input(syncLabels);

  // ── Mobile slider events (sync to desktop values) ──
  countSliderM.input(() => {
    countSlider.value(countSliderM.value());
    syncCount();
  });
  speedSliderM.input(() => {
    speedSlider.value(speedSliderM.value());
    syncLabels();
  });
  trajectorySliderM.input(() => {
    trajectorySlider.value(trajectorySliderM.value());
    syncLabels();
  });
  lifeSliderM.input(() => {
    lifeSlider.value(lifeSliderM.value());
    syncLabels();
  });

  // ── Initialise particles ──
  targetCount = int(countSlider.value());
  for (let i = 0; i < targetCount; i++) {
    particles.push(createParticle());
  }
  statsCount.html(particles.length);
  if (statsCountM) statsCountM.html(particles.length);
}

// ════════════════════════════════════════════════════════
//  GALLERY
// ════════════════════════════════════════════════════════

function initGallery() {
  galleryThumbnails = [];
  for (let i = 0; i < GALLERY_PALETTES.length; i++) {
    const pg = createGraphics(THUMB_SIZE, THUMB_SIZE);
    GALLERY_PALETTES[i].draw(pg, THUMB_SIZE, THUMB_SIZE);
    galleryThumbnails.push({
      name: GALLERY_PALETTES[i].name,
      dataUrl: pg.canvas.toDataURL()
    });
    pg.remove();
  }
}

// ── Image gallery data ──
const IMAGE_FILES = [
  { path: 'IMAGES/texture_01.png', name: 'textura 01' },
  { path: 'IMAGES/texture_02.jpg', name: 'textura 02' },
  { path: 'IMAGES/texture_03.jpg', name: 'textura 03' },
  { path: 'IMAGES/texture_04.jpg', name: 'textura 04' },
  { path: 'IMAGES/texture_05.jpg', name: 'textura 05' },
  { path: 'IMAGES/texture_06.jpg', name: 'textura 06' },
  { path: 'IMAGES/texture_07.jpg', name: 'textura 07' },
  { path: 'IMAGES/texture_08.jpg', name: 'textura 08' },
  { path: 'IMAGES/texture_09.jpg', name: 'textura 09' },
  { path: 'IMAGES/texture_10.jpg', name: 'textura 10' },
  { path: 'IMAGES/texture_11.jpg', name: 'textura 11' },
  { path: 'IMAGES/texture_12.jpg', name: 'textura 12' },
  { path: 'IMAGES/texture_13.jpg', name: 'textura 13' },
  { path: 'IMAGES/texture_14.jpg', name: 'textura 14' },
  { path: 'IMAGES/texture_15.jpg', name: 'textura 15' }
];

function showModal(title) {
  galleryTitle.html(title);
  galleryModal.addClass('open');
  galleryModal.style('display', 'flex');
  galleryModal.style('opacity', '1');
}

function closeGallery() {
  galleryModal.removeClass('open');
  galleryModal.style('opacity', '0');
  setTimeout(() => {
    galleryModal.style('display', 'none');
  }, 300);
}

function openPatternGallery() {
  galleryGrid.html('');
  for (let i = 0; i < galleryThumbnails.length; i++) {
    const item = createDiv();
    item.addClass('gallery-item');
    item.attribute('data-index', i);

    const thumb = createDiv();
    thumb.addClass('gallery-thumb');
    thumb.style('background-image', `url(${galleryThumbnails[i].dataUrl})`);

    const label = createElement('span', galleryThumbnails[i].name);
    label.addClass('gallery-label');

    item.child(thumb);
    item.child(label);
    item.mouseClicked(() => selectGalleryPattern(i));
    galleryGrid.elt.appendChild(item.elt);
  }
  showModal('patrones');
}

function selectGalleryPattern(index) {
  const pg = createGraphics(GRID_SIZE, GRID_SIZE);
  GALLERY_PALETTES[index].draw(pg, GRID_SIZE, GRID_SIZE);
  processPaletteSource(pg);
  pg.remove();
  closeGallery();
}

function openImageGallery() {
  galleryGrid.html('');
  for (let i = 0; i < IMAGE_FILES.length; i++) {
    const item = createDiv();
    item.addClass('gallery-item');
    item.attribute('data-index', i);

    const thumb = createDiv();
    thumb.addClass('gallery-thumb');
    thumb.style('background-image', `url(${IMAGE_FILES[i].path})`);
    thumb.style('background-size', 'cover');
    thumb.style('background-position', 'center');
    thumb.style('image-rendering', 'auto');

    const label = createElement('span', IMAGE_FILES[i].name);
    label.addClass('gallery-label');

    item.child(thumb);
    item.child(label);
    item.mouseClicked(() => selectPaletteImage(i));
    galleryGrid.elt.appendChild(item.elt);
  }
  showModal('imágenes');
}

function selectPaletteImage(index) {
  const imgPath = IMAGE_FILES[index].path;
  loadImage(imgPath,
    img => {
      img.resize(GRID_SIZE, GRID_SIZE);
      processPaletteSource(img);
      closeGallery();
    },
    () => {
      console.warn('No se pudo cargar la imagen:', imgPath);
    }
  );
}

// ════════════════════════════════════════════════════════
//  PALETTE DRAWERS  (each receives a p5.Graphics + w, h)
// ════════════════════════════════════════════════════════

// ── 1. Arcoíris ──
function drawRainbowPalette(pg, w, h) {
  for (let x = 0; x < w; x++) {
    const hue = map(x, 0, w, 0, 360);
    pg.stroke(hue, 85, 92);
    pg.line(x, 0, x, h);
  }
}

// ── 2. Atardecer ──
function drawSunsetPalette(pg, w, h) {
  for (let y = 0; y < h; y++) {
    const t = y / h;
    let hue, sat, bri;
    if (t < 0.35) {
      hue = lerp(350, 25, t / 0.35);
      sat = lerp(80, 90, t / 0.35);
      bri = lerp(35, 65, t / 0.35);
    } else if (t < 0.65) {
      hue = lerp(25, 45, (t - 0.35) / 0.3);
      sat = 88;
      bri = lerp(65, 95, (t - 0.35) / 0.3);
    } else {
      hue = lerp(45, 55, (t - 0.65) / 0.35);
      sat = lerp(88, 70, (t - 0.65) / 0.35);
      bri = 95;
    }
    pg.stroke(hue % 360, constrain(sat, 0, 100), constrain(bri, 0, 100));
    pg.line(0, y, w, y);
  }
}

// ── 3. Océano ──
function drawOceanPalette(pg, w, h) {
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const hue = lerp(215, 185, t);
    const sat = lerp(75, 55, t);
    const bri = lerp(30, 92, t);
    pg.stroke(hue, sat, bri);
    pg.line(0, y, w, y);
  }
}

// ── 4. Bosque ──
function drawForestPalette(pg, w, h) {
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const hue = lerp(135, 95, t);
    const sat = lerp(65, 50, t);
    const bri = lerp(18, 78, t);
    pg.stroke(hue, sat, bri);
    pg.line(0, y, w, y);
  }
}

// ── 5. Neón ──
function drawNeonPalette(pg, w, h) {
  const cols = 12, rows = 12;
  const cw = ceil(w / cols), rh = ceil(h / rows);
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      // Deterministic: same pattern at any resolution
      pg.fill((gx * 47 + gy * 73 + 100) % 360, 90, 98);
      pg.noStroke();
      pg.rect(gx * cw, gy * rh, cw, rh);
    }
  }
}

// ── 6. Pastel ──
function drawPastelPalette(pg, w, h) {
  for (let x = 0; x < w; x++) {
    const hue = map(x, 0, w, 0, 360);
    pg.stroke(hue, 22, 96);
    pg.line(x, 0, x, h);
  }
}

// ── 7. Monocromo ──
function drawMonochromePalette(pg, w, h) {
  for (let x = 0; x < w; x++) {
    const bri = map(x, 0, w, 3, 92);
    pg.stroke(0, 0, bri);
    pg.line(x, 0, x, h);
  }
}

// ── 8. Aurora ──
function drawAuroraPalette(pg, w, h) {
  for (let y = 0; y < h; y++) {
    const t = y / h;
    let hue, sat, bri;
    if (t < 0.25) {
      hue = lerp(115, 150, t / 0.25);
      sat = lerp(55, 35, t / 0.25);
      bri = lerp(25, 55, t / 0.25);
    } else if (t < 0.55) {
      hue = lerp(150, 210, (t - 0.25) / 0.3);
      sat = lerp(35, 45, (t - 0.25) / 0.3);
      bri = lerp(55, 92, (t - 0.25) / 0.3);
    } else {
      hue = lerp(210, 285, (t - 0.55) / 0.45);
      sat = lerp(45, 75, (t - 0.55) / 0.45);
      bri = lerp(92, 55, (t - 0.55) / 0.45);
    }
    pg.stroke(hue % 360, constrain(sat, 0, 100), constrain(bri, 0, 100));
    pg.line(0, y, w, y);
  }
}

// ── 9. Fuego ──
function drawFirePalette(pg, w, h) {
  for (let y = 0; y < h; y++) {
    const t = 1 - y / h;
    const hue = lerp(0, 45, t);
    const sat = lerp(100, 80, t);
    const bri = lerp(100, 35, t);
    pg.stroke(hue, sat, bri);
    pg.line(0, y, w, y);
  }
}

// ── 10. Pixelado ──
function drawPixelatedPalette(pg, w, h) {
  const cell = 20;
  const cols = ceil(w / cell), rows = ceil(h / cell);
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      if ((gx + gy) % 2 === 0) {
        pg.fill((gx * 30 + gy * 18) % 360, 72, 85);
      } else {
        pg.fill(0, 0, 12);
      }
      pg.noStroke();
      pg.rect(gx * cell, gy * cell, cell, cell);
    }
  }
}

// ════════════════════════════════════════════════════════
//  PALETTE PROCESSING
// ════════════════════════════════════════════════════════

function handlePaletteFile() {
  const file = paletteInput.elt.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  loadImage(url, img => {
    img.resize(GRID_SIZE, GRID_SIZE);
    processPaletteSource(img);
    URL.revokeObjectURL(url);
  });
}

function processPaletteSource(source) {
  source.loadPixels();

  colorGrid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    colorGrid[y] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const idx = 4 * (y * GRID_SIZE + x);
      colorGrid[y][x] = {
        r: source.pixels[idx],
        g: source.pixels[idx + 1],
        b: source.pixels[idx + 2]
      };
    }
  }

  paletteActive = true;

  // ── Swatch preview ──
  const dataUrl = source.canvas.toDataURL();
  paletteSwatch.style('display', 'block');
  paletteSwatch.style('background-image', `url(${dataUrl})`);
  paletteStatus.html('activa');
  select('#palette-indicator').addClass('active');
  paletteClear.removeAttribute('hidden');

  // ── Mobile palette UI ──
  if (paletteSwatchM) {
    paletteSwatchM.style('display', 'block');
    paletteSwatchM.style('background-image', `url(${dataUrl})`);
    paletteStatusM.html('activa');
    paletteIndicatorM.addClass('active');
    paletteClearM.removeAttribute('hidden');
  }

  // Reset file input if it was used
  if (paletteInput.elt && paletteInput.elt.value) {
    paletteInput.elt.value = '';
  }

  // Update all particles
  for (const p of particles) {
    applyPaletteColor(p);
  }
}

function applyPaletteColor(p) {
  if (!paletteActive || !colorGrid) {
    p.paletteColor = null;
    return;
  }
  const gx = constrain(floor(map(p.x, 0, width, 0, GRID_SIZE)), 0, GRID_SIZE - 1);
  const gy = constrain(floor(map(p.y, 0, height, 0, GRID_SIZE)), 0, GRID_SIZE - 1);
  p.paletteColor = colorGrid[gy][gx];
}

function clearPalette() {
  paletteActive = false;
  colorGrid = null;
  paletteSwatch.style('display', 'none');
  paletteSwatch.style('background-image', '');
  paletteStatus.html('—');
  select('#palette-indicator').removeClass('active');
  paletteClear.attribute('hidden', '');

  // Mobile palette UI
  if (paletteSwatchM) {
    paletteSwatchM.style('display', 'none');
    paletteSwatchM.style('background-image', '');
    paletteStatusM.html('—');
    paletteIndicatorM.removeClass('active');
    paletteClearM.attribute('hidden', '');
  }

  for (const p of particles) {
    p.paletteColor = null;
    p.hue = random(360);
  }
}

// ════════════════════════════════════════════════════════
//  PARTICLE FACTORY & RESPAWN
// ════════════════════════════════════════════════════════

function getResolvedShape() {
  if (currentShape === 'random') return random(SHAPES);
  return currentShape;
}

function getResolvedFill() {
  // Respect the user's fill toggle selection
  // (solid/lines mode works with or without trail)
  return useLinesMode;
}

function createParticle() {
  const startAngle = random(TWO_PI);
  const sliderLife = int(lifeSlider.value());
  const startLife = max(1, floor(random(sliderLife * 0.3, sliderLife + 1)));
  const p = {
    x: random(width),
    y: random(height),
    vx: 0, vy: 0,
    angle: startAngle,
    targetAngle: startAngle,
    turnTimer: 0,
    age: 0,
    life: startLife,
    maxLife: startLife,
    hue: random(360),
    size: random(2.5, 6),
    cosPhase: cos(random(TWO_PI)),
    sinPhase: sin(random(TWO_PI)),
    paletteColor: null,
    shape: getResolvedShape(),
    fillMode: getResolvedFill()  // true = líneas, false = sólido
  };
  applyPaletteColor(p);
  return p;
}

function respawn(p) {
  const newAngle = random(TWO_PI);
  p.x = random(width);
  p.y = random(height);
  p.angle = newAngle;
  p.targetAngle = newAngle;
  p.turnTimer = 0;
  p.age = 0;
  p.maxLife = int(lifeSlider.value());
  p.life = max(1, p.maxLife + floor(random(-LIFE_JITTER, LIFE_JITTER + 1)));
  p.hue = random(360);
  p.size = random(2.5, 6);
  const newPhase = random(TWO_PI);
  p.cosPhase = cos(newPhase);
  p.sinPhase = sin(newPhase);
  p.vx = 0;
  p.vy = 0;
  p.paletteColor = null;
  p.shape = getResolvedShape();
  p.fillMode = getResolvedFill();
  applyPaletteColor(p);
}

// ════════════════════════════════════════════════════════
//  SYNC CONTROLS
// ════════════════════════════════════════════════════════

function syncCount() {
  targetCount = int(countSlider.value());
  countLabel.html(targetCount);
  if (countLabelM) {
    countLabelM.html(targetCount);
    countSliderM.value(targetCount);
  }
  while (particles.length < targetCount) {
    particles.push(createParticle());
  }
  if (particles.length > targetCount) {
    particles.length = targetCount;
  }
  statsCount.html(particles.length);
  if (statsCountM) statsCountM.html(particles.length);
}

function syncLabels() {
  const sv = nf(float(speedSlider.value()), 1, 1);
  const tv = nf(float(trajectorySlider.value()), 1, 2);
  const lv = int(lifeSlider.value());
  speedLabel.html(sv);
  trajectoryLabel.html(tv);
  lifeLabel.html(lv);
  if (speedLabelM) {
    speedLabelM.html(sv);
    trajectoryLabelM.html(tv);
    lifeLabelM.html(lv);
    speedSliderM.value(speedSlider.value());
    trajectorySliderM.value(trajectorySlider.value());
    lifeSliderM.value(lifeSlider.value());
  }
}

// ════════════════════════════════════════════════════════
//  DRAW
// ════════════════════════════════════════════════════════

function draw() {
  // ── Background ──
  if (!usePermTrail) {
    background(0, 0, 0, 20);
  }

  const speedVal = float(speedSlider.value());
  const trajectoryVal = float(trajectorySlider.value());

  const traj = trajectoryVal;
  const turnInterval  = round(pow(300, 1 - traj));
  const maxTurnAngle  = lerp(PI / 60, PI, traj * traj);
  const turnSmoothing = lerp(0.003, 1.0, traj);
  const magSpread     = lerp(0.02, 0.4, traj);

  // hueShift precalc (solo usado en modo default)
  const hueBaseSin = sin(frameCount * 0.01);
  const hueBaseCos = cos(frameCount * 0.01);

  // ── Renovación continua ──
  renewAccum += RENEW_RATE;
  while (renewAccum >= 1 && particles.length > 0) {
    const idx = floor(random(particles.length));
    respawn(particles[idx]);
    renewAccum -= 1;
  }

  // ── Update & draw particles ──
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.age++;

    // Dirección
    p.turnTimer--;
    if (p.turnTimer <= 0) {
      p.turnTimer = max(1, round(random(turnInterval * 0.5, turnInterval * 1.5)));
      const delta = random(-maxTurnAngle, maxTurnAngle);
      p.targetAngle = (p.targetAngle + delta + TWO_PI) % TWO_PI;
    }
    p.angle = lerp(p.angle, p.targetAngle, turnSmoothing);

    // Movimiento
    const mag = speedVal * random(1 - magSpread, 1 + magSpread);
    p.vx = cos(p.angle) * mag;
    p.vy = sin(p.angle) * mag;
    p.x += p.vx;
    p.y += p.vy;

    // Wrap edges
    if (p.x < -20) p.x = width + 20;
    if (p.x > width + 20) p.x = -20;
    if (p.y < -20) p.y = height + 20;
    if (p.y > height + 20) p.y = -20;

    // Lifetime
    p.life--;
    if (p.life <= 0) {
      respawn(p);
      // saltamos draw de este frame para la partícula
      continue;
    }

    // ── Draw ──
    const lifeRatio = p.life / max(p.life, p.maxLife);
    const fadeIn    = constrain(p.age / 20, 0, 1);
    const fade      = (lifeRatio * 85 + 15) * fadeIn;
    const sizeNow   = p.size * (0.5 + lifeRatio * 0.7);
    const isLines  = p.fillMode;

    // ── Resolve colors ──
    let rCol, gCol, bCol, hCol;
    let useRGB = false;
    if (paletteActive && p.paletteColor) {
      useRGB = true;
      rCol = p.paletteColor.r;
      gCol = p.paletteColor.g;
      bCol = p.paletteColor.b;
    } else {
      const hueShift = (hueBaseCos * p.sinPhase + hueBaseSin * p.cosPhase) * 20;
      hCol = (p.hue + hueShift + 360) % 360;
    }

    // ── Draw shape ──
    if (isLines) {
      // ── Lines mode: stroke only, no fill ──
      noFill();
      if (useRGB) {
        colorMode(RGB, 255);
        stroke(rCol, gCol, bCol, fade * 2.55);
      } else {
        stroke(hCol, 50, 70, fade * 0.35);
      }
    } else {
      // ── Solid mode: fill + stroke ──
      if (useRGB) {
        colorMode(RGB, 255);
        fill(rCol, gCol, bCol, fade * 2.55);
        stroke(rCol, gCol, bCol, fade * 2.55);
      } else {
        fill(hCol, 65, 100, fade);
        stroke(hCol, 50, 70, fade * 0.7);
      }
    }

    strokeWeight(isLines ? 1.5 : 1);

    const s = p.shape;
    if (s === 'circle') {
      circle(p.x, p.y, sizeNow);
    } else if (s === 'square') {
      rect(p.x - sizeNow / 2, p.y - sizeNow / 2, sizeNow, sizeNow);
    } else if (s === 'cross') {
      noFill();
      const half = sizeNow / 2;
      const thick = max(1.5, sizeNow * 0.25);
      strokeWeight(thick);
      line(p.x - half, p.y - half, p.x + half, p.y + half);
      line(p.x + half, p.y - half, p.x - half, p.y + half);
    }

    // Reset color mode if needed
    if (useRGB) {
      colorMode(HSB, 360, 100, 100, 100);
    }
    strokeWeight(1);
  }

  // Stats
  if (frameCount % 10 === 0) {
    const fps = round(frameRate());
    const count = particles.length;
    statsFps.html(fps);
    statsCount.html(count);
    if (statsFpsM) statsFpsM.html(fps);
    if (statsCountM) statsCountM.html(count);
  }
}

// ════════════════════════════════════════════════════════
//  WINDOW RESIZE
// ════════════════════════════════════════════════════════

function windowResized() {
  const size = computeCanvasSize();
  resizeCanvas(size, size);
  for (const p of particles) {
    p.x = constrain(p.x, 0, width);
    p.y = constrain(p.y, 0, height);
  }
  if (usePermTrail) {
    background(0, 0, 4, 100);
  }
}

// ════════════════════════════════════════════════════════
//  TOGGLE TRAIL MODE
// ════════════════════════════════════════════════════════

function toggleTrailMode() {
  usePermTrail = !usePermTrail;
  if (usePermTrail) {
    trailToggle.addClass('lines');
  } else {
    trailToggle.removeClass('lines');
  }
  background(0, 0, 4, 100);
}

// ════════════════════════════════════════════════════════
//  SAVE CANVAS
// ════════════════════════════════════════════════════════

function saveCanvasSnapshot() {
  saveCanvas('walker-particles', 'png');
}

// ════════════════════════════════════════════════════════
//  AUTH & PRESET API
// ════════════════════════════════════════════════════════

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || 'Respuesta inesperada del servidor' };
    }
  }
  if (!res.ok) {
    const errorMessage = data.error || `${res.status} ${res.statusText}`;
    throw new Error(`${errorMessage} (${url})`);
  }
  return data;
}

function openAuthModal() {
  if (isLoggedIn) {
    // Show logout state
    authTitle.html(`⏺ ${authUsername}`);
    authUsernameEl.style('display', 'none');
    authPasswordEl.style('display', 'none');
    authLoginBtn.style('display', 'none');
    authRegisterBtn.style('display', 'none');
    authLogoutBtn.style('display', 'block');
    authError.html('');
  } else {
    authTitle.html('ingresar');
    authUsernameEl.style('display', 'block');
    authPasswordEl.style('display', 'block');
    authLoginBtn.style('display', 'block');
    authRegisterBtn.style('display', 'block');
    authLogoutBtn.style('display', 'none');
    authError.html('');
    authUsernameEl.elt.value = '';
    authPasswordEl.elt.value = '';
  }
  authModal.addClass('open');
  authModal.style('display', 'flex');
  authModal.style('opacity', '1');
  setTimeout(() => authUsernameEl.elt?.focus(), 100);
}

function closeAuthModal() {
  authModal.removeClass('open');
  authModal.style('opacity', '0');
  setTimeout(() => authModal.style('display', 'none'), 300);
}

function updateAuthUI() {
  if (isLoggedIn && loginBtn) {
    loginBtn.html(authUsername);
    loginBtn.style('background', 'var(--accent-soft)');
    loginBtn.style('border-color', 'var(--border-accent)');
    loginBtn.style('color', 'var(--accent)');
  } else if (loginBtn) {
    loginBtn.html('ingresar');
    loginBtn.style('background', '');
    loginBtn.style('border-color', '');
    loginBtn.style('color', '');
  }
  if (loginBtnM) {
    loginBtnM.html(isLoggedIn ? authUsername : 'ingresar');
  }
}

async function handleLogin() {
  const username = authUsernameEl.elt.value.trim();
  const password = authPasswordEl.elt.value;
  if (!username || !password) {
    authError.html('completa ambos campos');
    return;
  }
  authError.html('entrando...');
  try {
    const data = await apiFetch('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    authToken = data.token;
    authUsername = data.username;
    isLoggedIn = true;
    localStorage.setItem('walker_auth_token', authToken);
    localStorage.setItem('walker_auth_username', authUsername);
    updateAuthUI();
    closeAuthModal();
  } catch (e) {
    authError.html(e.message);
  }
}

async function handleRegister() {
  const username = authUsernameEl.elt.value.trim();
  const password = authPasswordEl.elt.value;
  if (!username || !password) {
    authError.html('completa ambos campos');
    return;
  }
  if (username.length < 3) {
    authError.html('usuario mínimo 3 caracteres');
    return;
  }
  if (password.length < 4) {
    authError.html('contraseña mínimo 4 caracteres');
    return;
  }
  authError.html('registrando...');
  try {
    const data = await apiFetch('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    authToken = data.token;
    authUsername = data.username;
    isLoggedIn = true;
    localStorage.setItem('walker_auth_token', authToken);
    localStorage.setItem('walker_auth_username', authUsername);
    updateAuthUI();
    closeAuthModal();
  } catch (e) {
    authError.html(e.message);
  }
}

function handleLogout() {
  authToken = null;
  authUsername = null;
  isLoggedIn = false;
  localStorage.removeItem('walker_auth_token');
  localStorage.removeItem('walker_auth_username');
  updateAuthUI();
  closeAuthModal();
}

function collectConfig() {
  return {
    count: int(countSlider.value()),
    speed: float(speedSlider.value()),
    trajectory: float(trajectorySlider.value()),
    life: int(lifeSlider.value()),
    usePermTrail,
    shape: currentShape,
    useLinesMode
  };
}

function applyConfig(config) {
  if (!config) return;
  if (config.count != null) {
    countSlider.value(config.count);
    countSliderM.value(config.count);
    syncCount();
  }
  if (config.speed != null) {
    speedSlider.value(config.speed);
    speedSliderM.value(config.speed);
    syncLabels();
  }
  if (config.trajectory != null) {
    trajectorySlider.value(config.trajectory);
    trajectorySliderM.value(config.trajectory);
    syncLabels();
  }
  if (config.life != null) {
    lifeSlider.value(config.life);
    lifeSliderM.value(config.life);
    syncLabels();
  }
  if (config.usePermTrail != null && config.usePermTrail !== usePermTrail) {
    toggleTrailMode();
  }
  if (config.shape) {
    currentShape = config.shape;
    shapeBtns.forEach(b => {
      b.removeClass('selected');
      if (b.attribute('data-shape') === currentShape) b.addClass('selected');
    });
    shapeBtnsM.forEach(b => {
      b.removeClass('selected');
      if (b.attribute('data-shape') === currentShape) b.addClass('selected');
    });
  }
  if (config.useLinesMode != null && config.useLinesMode !== useLinesMode) {
    // Trigger toggle twice to match current state? No, just set it
    useLinesMode = config.useLinesMode;
    [fillToggle, fillToggleM].forEach(btn => {
      if (btn) {
        if (useLinesMode) btn.addClass('lines');
        else btn.removeClass('lines');
      }
    });
  }
  // Update all particles
  for (const p of particles) {
    p.shape = getResolvedShape();
    p.fillMode = getResolvedFill();
  }
}

async function handleSavePreset() {
  if (!isLoggedIn) {
    openAuthModal();
    return;
  }
  // Prompt for name
  const name = prompt('Nombre del preset:');
  if (!name || !name.trim()) return;
  const config = collectConfig();
  try {
    const data = await apiFetch('/api/presets', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), config })
    });
    if (data.updated) {
      console.log('Preset actualizado:', name);
    } else {
      console.log('Preset guardado:', name);
    }
  } catch (e) {
    console.error('Error al guardar preset:', e);
  }
}

async function handleLoadPresets() {
  if (!isLoggedIn) {
    openAuthModal();
    return;
  }
  try {
    const presets = await apiFetch('/api/presets');
    openPresetGallery(presets);
  } catch (e) {
    console.error('Error al cargar presets:', e);
  }
}

function openPresetGallery(presets) {
  if (!presets || presets.length === 0) {
    // Simple message
    galleryGrid.html('');
    const msg = createElement('p', 'No tienes presets guardados');
    msg.style('color', 'var(--text-muted)');
    msg.style('font-size', 'var(--text-sm)');
    msg.style('text-align', 'center');
    msg.style('padding', '24px 0');
    galleryGrid.elt.appendChild(msg.elt);
    galleryTitle.html('presets');
    galleryModal.addClass('open');
    galleryModal.style('display', 'flex');
    galleryModal.style('opacity', '1');
    return;
  }
  galleryGrid.html('');
  for (let i = 0; i < presets.length; i++) {
    const pres = presets[i];
    const item = createDiv();
    item.addClass('gallery-item');
    item.attribute('data-index', i);

    // Thumbnail placeholder (just show colored square based on config)
    const thumb = createDiv();
    thumb.addClass('gallery-thumb');
    thumb.style('background', 'var(--bg-surface)');
    thumb.style('border', '1px solid var(--border-accent)');
    thumb.style('display', 'flex');
    thumb.style('align-items', 'center');
    thumb.style('justify-content', 'center');
    thumb.style('font-size', '24px');
    thumb.style('color', 'var(--accent)');
    thumb.html('🎨');

    const label = createElement('span', pres.name);
    label.addClass('gallery-label');

    item.child(thumb);
    item.child(label);
    item.mouseClicked(() => {
      applyConfig(pres.config);
      closeGallery();
    });
    galleryGrid.elt.appendChild(item.elt);
  }
  galleryTitle.html('presets');
  galleryModal.addClass('open');
  galleryModal.style('display', 'flex');
  galleryModal.style('opacity', '1');
}

// ════════════════════════════════════════════════════════
//  DOUBLE-CLICK
// ════════════════════════════════════════════════════════

function doubleClicked() {
  background(0, 0, 4, 100);
  for (const p of particles) {
    respawn(p);
  }
}
