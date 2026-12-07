document.documentElement.classList.add("js-anim");

const LANG = (() => {
  const code = (document.documentElement.lang || "en").toLowerCase();
  for (const lang of ["ja", "zh", "ru", "ar", "es"]) {
    if (code.startsWith(lang)) return lang;
  }
  return "en";
})();
const STRINGS = {
  ja: {
    copied: "Discord IDをコピーしました",
    copyFail: "コピーできませんでした",
    noClipboard: "クリップボードを利用できません",
    menuOpen: "メニューを開く",
    menuClose: "メニューを閉じる",
    more: "もっと見る",
    allShown: "すべて表示しました",
    shown: (n, total) => `${n} / ${total} 件を表示`,
  },
  en: {
    copied: "Discord ID copied",
    copyFail: "Could not copy",
    noClipboard: "Clipboard unavailable",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    more: "Show more",
    allShown: "All shown",
    shown: (n, total) => `${n} of ${total} shown`,
  },
  zh: {
    copied: "已复制 Discord ID",
    copyFail: "复制失败",
    noClipboard: "剪贴板不可用",
    menuOpen: "打开菜单",
    menuClose: "关闭菜单",
    more: "加载更多",
    allShown: "已全部显示",
    shown: (n, total) => `已显示 ${n} / ${total}`,
  },
  ru: {
    copied: "Discord ID скопирован",
    copyFail: "Не удалось скопировать",
    noClipboard: "Буфер обмена недоступен",
    menuOpen: "Открыть меню",
    menuClose: "Закрыть меню",
    more: "Показать ещё",
    allShown: "Показаны все",
    shown: (n, total) => `показано ${n} из ${total}`,
  },
  ar: {
    copied: "تم نسخ معرّف Discord",
    copyFail: "تعذّر النسخ",
    noClipboard: "الحافظة غير متاحة",
    menuOpen: "فتح القائمة",
    menuClose: "إغلاق القائمة",
    more: "عرض المزيد",
    allShown: "تم عرض الكل",
    shown: (n, total) => `المعروض ${n} من ${total}`,
  },
  es: {
    copied: "ID de Discord copiado",
    copyFail: "No se pudo copiar",
    noClipboard: "Portapapeles no disponible",
    menuOpen: "Abrir menú",
    menuClose: "Cerrar menú",
    more: "Ver más",
    allShown: "Todo mostrado",
    shown: (n, total) => `${n} de ${total} mostrados`,
  },
};

document.querySelectorAll("[data-lang-link]").forEach((link) => {
  link.addEventListener("click", () => {
    try { localStorage.setItem("rua-lang", link.getAttribute("data-lang-link")); } catch (error) { /* storage unavailable */ }
  });
});

const canvas = document.querySelector(".void-canvas");
const context = canvas?.getContext("2d");
const header = document.querySelector(".site-header");
const hero = document.querySelector(".event-horizon");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const lowPowerDevice = window.matchMedia("(pointer: coarse)").matches
  || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);

const state = {
  width: 0,
  height: 0,
  ratio: 1,
  pageProgress: 0,
  horizon: 0,
  pointerX: -9999,
  pointerY: -9999,
  parX: 0,
  parY: 0,
  time: 0,
  running: false,
};

const stars = [];
const snowflakes = [];
const shooters = [];
let skyLayer = null;
let lastBakeTry = -1000;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function seedScene() {
  const w = state.width;
  const h = state.height;
  const starCount = lowPowerDevice ? 170 : 320;
  stars.length = 0;
  for (let i = 0; i < starCount; i += 1) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.82,
      z: Math.random(),
      size: Math.random() * 1.3 + 0.2,
      tint: Math.random(),
    });
  }
  const snowCount = lowPowerDevice ? 110 : 210;
  snowflakes.length = 0;
  for (let i = 0; i < snowCount; i += 1) {
    const z = Math.random();
    snowflakes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      z,
      r: 0.7 + z * 2.3,
      sway: 0.25 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + z * 0.95,
      crystal: z > 0.86 && Math.random() < 0.45,
    });
  }
  shooters.length = 0;
}

/* Static layers baked once per resize: night sky, aurora, moon, pine treeline, vignette */
function bakeLayers() {
  const w = state.width;
  const h = state.height;
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const n = layer.getContext("2d");
  if (!n) { skyLayer = null; return; }
  const sky = n.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#050e18");
  sky.addColorStop(0.5, "#081712");
  sky.addColorStop(1, "#050d0a");
  n.fillStyle = sky;
  n.fillRect(0, 0, w, h);

  // Aurora curtains: soft vertical columns along a sine ridge
  n.globalCompositeOperation = "lighter";
  n.save();
  if ("filter" in n) n.filter = "blur(12px)";
  const curtain = (yBase, color, alpha, seed) => {
    for (let x = w * 0.04; x < w * 0.96; x += 12) {
      const top = yBase + Math.sin(x * 0.0022 + seed) * h * 0.05;
      const len = h * (0.16 + 0.09 * Math.sin(x * 0.004 + seed * 2));
      const g = n.createLinearGradient(0, top, 0, top + len);
      g.addColorStop(0, color.replace("ALPHA", String(alpha)));
      g.addColorStop(1, color.replace("ALPHA", "0"));
      n.fillStyle = g;
      n.fillRect(x, top, 9, len);
    }
  };
  curtain(h * 0.14, "rgba(62,207,122,ALPHA)", 0.055, 1.7);
  curtain(h * 0.24, "rgba(155,212,255,ALPHA)", 0.035, 4.2);
  if ("filter" in n) n.filter = "none";
  n.restore();
  n.globalCompositeOperation = "source-over";

  // Moon with a warm halo. On narrow screens it tucks up beside the title
  // instead of sitting behind the hero copy.
  const narrow = w < 900;
  const mx = w * (narrow ? 0.85 : 0.8);
  const my = h * (narrow ? 0.17 : 0.3);
  const mr = Math.min(w, h) * (narrow ? 0.032 : 0.042);
  const halo = n.createRadialGradient(mx, my, 0, mx, my, mr * (narrow ? 5 : 6));
  halo.addColorStop(0, "rgba(246,232,200,0.16)");
  halo.addColorStop(0.4, "rgba(246,232,200,0.05)");
  halo.addColorStop(1, "rgba(246,232,200,0)");
  n.fillStyle = halo;
  n.fillRect(mx - mr * 6, my - mr * 6, mr * 12, mr * 12);
  const moon = n.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.2, mx, my, mr);
  moon.addColorStop(0, "#fdf6e3");
  moon.addColorStop(1, "#e3d3a8");
  n.fillStyle = moon;
  n.beginPath();
  n.arc(mx, my, mr, 0, Math.PI * 2);
  n.fill();

  // Lunar maria: a few soft stains so the moon reads as a surface, not a disc
  n.save();
  n.beginPath();
  n.arc(mx, my, mr, 0, Math.PI * 2);
  n.clip();
  n.globalAlpha = 0.16;
  n.fillStyle = "#c7b78d";
  [[-0.32, -0.18, 0.23], [0.18, 0.12, 0.16], [-0.05, 0.38, 0.12], [0.38, -0.28, 0.1]].forEach(([dx, dy, rr]) => {
    n.beginPath();
    n.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, Math.PI * 2);
    n.fill();
  });
  n.globalAlpha = 1;
  n.restore();

  // Pine treeline: two depth rows with snow-lit tips
  const scale = clamp(Math.min(w, h) / 800, 0.6, 1.3);
  const treeRow = (baseY, color, snowAlpha, minH, maxH, step) => {
    let x = -30;
    while (x < w + 30) {
      const th = (minH + Math.random() * (maxH - minH)) * scale;
      const tw = th * 0.62;
      n.fillStyle = color;
      for (let k = 0; k < 3; k += 1) {
        const yTop = baseY - th + k * th * 0.28;
        const tierH = th * 0.45;
        const halfW = tw * (0.35 + 0.3 * k);
        n.beginPath();
        n.moveTo(x, yTop);
        n.lineTo(x - halfW, yTop + tierH);
        n.lineTo(x + halfW, yTop + tierH);
        n.closePath();
        n.fill();
        n.fillStyle = `rgba(246,248,244,${snowAlpha})`;
        n.beginPath();
        n.moveTo(x, yTop);
        n.lineTo(x - halfW * 0.34, yTop + tierH * 0.3);
        n.lineTo(x + halfW * 0.34, yTop + tierH * 0.3);
        n.closePath();
        n.fill();
        n.fillStyle = color;
      }
      x += step * (0.7 + Math.random() * 0.6);
    }
  };
  treeRow(h * 0.985, "#0b241a", 0.1, 40, 90, 46);
  treeRow(h + 8, "#04120c", 0.16, 70, 140, 62);
  n.fillStyle = "rgba(246,248,244,0.07)";
  n.fillRect(0, h - 3, w, 3);

  // Ground haze and a faint moonlit snow glow
  const fog = n.createLinearGradient(0, h * 0.62, 0, h);
  fog.addColorStop(0, "rgba(205,228,216,0)");
  fog.addColorStop(0.72, "rgba(205,228,216,0.035)");
  fog.addColorStop(1, "rgba(205,228,216,0.085)");
  n.fillStyle = fog;
  n.fillRect(0, h * 0.62, w, h * 0.38);
  const snowGlow = n.createRadialGradient(mx, h, 0, mx, h, w * 0.36);
  snowGlow.addColorStop(0, "rgba(246,232,200,0.075)");
  snowGlow.addColorStop(0.55, "rgba(246,232,200,0.025)");
  snowGlow.addColorStop(1, "rgba(246,232,200,0)");
  n.fillStyle = snowGlow;
  n.fillRect(0, h * 0.68, w, h * 0.32);

  const vignette = n.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.85);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.45)");
  n.fillStyle = vignette;
  n.fillRect(0, 0, w, h);
  skyLayer = layer;
}

function resize() {
  if (!canvas || !context) return;
  state.ratio = Math.min(window.devicePixelRatio || 1, lowPowerDevice ? 1 : 1.5);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.round(state.width * state.ratio);
  canvas.height = Math.round(state.height * state.ratio);
  context.setTransform(state.ratio, 0, 0, state.ratio, 0, 0);
  seedScene();
  bakeLayers();
  requestFrame();
}

function drawVoid() {
  if (!context || !state.width) return;
  const w = state.width;
  const h = state.height;
  const t = state.time;

  if ((!skyLayer || !skyLayer.width || !skyLayer.height) && t - lastBakeTry > 1000) {
    lastBakeTry = t;
    bakeLayers();
  }
  context.globalAlpha = 1;
  context.clearRect(0, 0, w, h);
  if (skyLayer) {
    context.drawImage(skyLayer, 0, 0, w, h);
  } else {
    const sky = context.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#050e18");
    sky.addColorStop(0.5, "#081712");
    sky.addColorStop(1, "#050d0a");
    context.fillStyle = sky;
    context.fillRect(0, 0, w, h);
  }

  // Twinkling winter stars, slight pointer parallax by depth
  for (const star of stars) {
    const sx = star.x * w + state.parX * (0.3 + star.z * 0.7);
    const sy = star.y * h + state.parY * (0.3 + star.z * 0.7);
    const twinkle = 0.45 + 0.55 * Math.sin(t * 0.0015 + star.tint * 20);
    context.globalAlpha = (0.25 + star.z * 0.6) * twinkle;
    context.fillStyle = star.tint > 0.92 ? "#f6c453" : star.tint > 0.82 ? "#9bd4ff" : "#f6f8f4";
    context.fillRect(sx, sy, star.size, star.size);
  }

  // Falling snow: depth-scaled size, sway and a shared breeze
  const breeze = Math.sin(t * 0.0002) * 0.3 + state.parX * 0.02;
  context.fillStyle = "#f6f8f4";
  for (const f of snowflakes) {
    context.globalAlpha = 0.22 + f.z * 0.55;
    if (f.crystal) {
      context.strokeStyle = "#f6f8f4";
      context.lineWidth = 1;
      context.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (Math.PI / 3) * k + f.phase;
        context.moveTo(f.x, f.y);
        context.lineTo(f.x + Math.cos(a) * f.r * 2.1, f.y + Math.sin(a) * f.r * 2.1);
      }
      context.stroke();
    } else {
      context.beginPath();
      context.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      context.fill();
    }
  }

  // Santa's sleigh crossing the sky, with a sparkle trail
  drawSleighTrail();
  for (const s of sleighs) drawSleighTeam(s);

  // Occasional shooting star with a warm trail
  context.globalCompositeOperation = "lighter";
  for (const s of shooters) {
    for (let i = 0; i < s.trail.length; i += 1) {
      const p = s.trail[i];
      const k = (i + 1) / s.trail.length;
      context.globalAlpha = k * 0.45 * s.life;
      context.fillStyle = "#f6e7c0";
      context.fillRect(p.x, p.y, 1.6 * k, 1.6 * k);
    }
    context.globalAlpha = 0.16 * s.life;
    context.beginPath();
    context.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = s.life;
    context.fillStyle = "#fff6e0";
    context.beginPath();
    context.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
    context.fill();
  }
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
}

/* ---------- Snow & shooting stars ---------- */
let nextShootAt = 4200;

function updateSnow(delta) {
  const dt = Math.min(delta, 50) / 16.67;
  const w = state.width;
  const h = state.height;
  const breeze = Math.sin(state.time * 0.0002) * 0.3 + state.parX * 0.02;
  for (const f of snowflakes) {
    f.y += f.speed * dt;
    f.x += (Math.sin(state.time * 0.001 + f.phase) * f.sway + breeze * (0.4 + f.z)) * dt;
    if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
    if (f.x > w + 8) f.x = -8;
    if (f.x < -8) f.x = w + 8;
  }
}

function updateShooters(delta) {
  const dt = Math.min(delta, 50) / 16.67;
  nextShootAt -= delta;
  if (nextShootAt <= 0 && shooters.length < 2) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    shooters.push({
      x: state.width * (0.15 + Math.random() * 0.7),
      y: state.height * (0.05 + Math.random() * 0.25),
      vx: dir * (2.6 + Math.random() * 2.4),
      vy: 1.1 + Math.random() * 1.2,
      life: 1,
      trail: [],
    });
    nextShootAt = 5200 + Math.random() * 6200;
  }
  for (let i = shooters.length - 1; i >= 0; i -= 1) {
    const s = shooters[i];
    s.x += s.vx * dt * 2.2;
    s.y += s.vy * dt * 2.2;
    s.trail.push({ x: s.x, y: s.y });
    if (s.trail.length > 16) s.trail.shift();
    s.life -= 0.014 * dt;
    if (s.life <= 0 || s.y > state.height * 0.7) shooters.splice(i, 1);
  }
}

/* ---------- Santa's sleigh: occasional sky crossing ---------- */
const sleighs = [];
const sleighSparkles = [];
let nextSleighAt = 5000;
let sparkleClock = 0;
const SPARKLE_COLORS = ["#f6c453", "#ff6f61", "#3ecf7a", "#9bd4ff"];

function updateSleigh(delta) {
  const dt = Math.min(delta, 50) / 16.67;
  const w = state.width;
  const h = state.height;
  nextSleighAt -= delta;
  if (nextSleighAt <= 0 && sleighs.length === 0) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    sleighs.push({
      dir,
      x: dir === 1 ? -160 : w + 160,
      baseY: h * (0.16 + Math.random() * 0.14),
      y: 0,
      vx: dir * (1.5 + Math.random() * 0.8),
      scale: clamp(Math.min(w, h) / 800, 0.7, 1.2),
      phase: Math.random() * Math.PI * 2,
      age: 0,
      life: 0,
    });
    nextSleighAt = 16000 + Math.random() * 14000;
  }
  for (let i = sleighs.length - 1; i >= 0; i -= 1) {
    const s = sleighs[i];
    s.age += delta;
    s.x += s.vx * dt * 2;
    s.y = s.baseY + Math.sin(state.time * 0.0012 + s.phase) * 6;
    const remaining = s.dir === 1 ? w + 160 - s.x : s.x + 160;
    s.life = clamp(Math.min(s.age / 900, remaining / 120), 0, 1);
    sparkleClock -= delta;
    if (sparkleClock <= 0 && s.life > 0.4) {
      sleighSparkles.push({
        x: s.x - s.dir * 12 * s.scale,
        y: s.y + 7 * s.scale,
        vx: -s.dir * 0.25 + (Math.random() - 0.5) * 0.4,
        vy: 0.35 + Math.random() * 0.5,
        life: 1,
        color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
      });
      sparkleClock = 90;
    }
    if (remaining < -40) sleighs.splice(i, 1);
  }
  for (let i = sleighSparkles.length - 1; i >= 0; i -= 1) {
    const p = sleighSparkles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= 0.016 * dt;
    if (p.life <= 0) sleighSparkles.splice(i, 1);
  }
}

function drawSleighTrail() {
  if (!context || sleighSparkles.length === 0) return;
  context.globalCompositeOperation = "lighter";
  for (const p of sleighSparkles) {
    context.globalAlpha = clamp(p.life, 0, 1) * 0.8;
    context.fillStyle = p.color;
    context.fillRect(p.x, p.y, 1.6, 1.6);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
}

function drawSleighTeam(s) {
  if (!context || s.life <= 0) return;
  const t = state.time;
  context.save();
  context.translate(s.x, s.y);
  context.scale(s.scale * s.dir, s.scale);
  context.globalAlpha = s.life;
  const halo = context.createRadialGradient(-20, 0, 0, -20, 0, 95);
  halo.addColorStop(0, "rgba(246,196,83,0.10)");
  halo.addColorStop(1, "rgba(246,196,83,0)");
  context.fillStyle = halo;
  context.fillRect(-115, -60, 190, 120);
  context.lineCap = "round";
  for (let i = 0; i < 3; i += 1) {
    const bob = Math.sin(t * 0.02 + i) * 1.5;
    context.save();
    context.translate(-78 + i * 26, bob);
    context.strokeStyle = "#3a2417";
    context.fillStyle = "#3a2417";
    context.lineWidth = 1.6;
    for (let l = 0; l < 4; l += 1) {
      const lx = -5 + l * 3.4;
      const sw = Math.sin(t * 0.02 + i + l * 1.7) * 3;
      context.beginPath();
      context.moveTo(lx, 2);
      context.lineTo(lx + sw, 8);
      context.stroke();
    }
    context.beginPath();
    context.ellipse(0, 0, 8, 3.6, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(6, -1);
    context.lineTo(9, -5);
    context.stroke();
    context.beginPath();
    context.arc(10, -6, 2.6, 0, Math.PI * 2);
    context.fill();
    context.lineWidth = 1.1;
    context.strokeStyle = "rgba(246,196,83,0.8)";
    context.beginPath();
    context.moveTo(9, -8); context.lineTo(7, -12);
    context.moveTo(8, -10); context.lineTo(5.5, -11);
    context.moveTo(10, -8); context.lineTo(12, -12);
    context.moveTo(11, -10); context.lineTo(13.5, -11);
    context.stroke();
    if (i === 2) {
      context.fillStyle = "#ff6f61";
      context.beginPath();
      context.arc(12.4, -6, 1.3, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
  context.strokeStyle = "rgba(246,196,83,0.5)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-70, 0);
  context.lineTo(-6, 2);
  context.stroke();
  context.fillStyle = "#a83226";
  context.beginPath();
  context.moveTo(-8, -2);
  context.quadraticCurveTo(-12, 6, -4, 7);
  context.lineTo(12, 7);
  context.quadraticCurveTo(16, 7, 15, 2);
  context.lineTo(13, -2);
  context.quadraticCurveTo(10, 2, 6, 2);
  context.lineTo(-2, 2);
  context.quadraticCurveTo(-6, 2, -8, -2);
  context.closePath();
  context.fill();
  context.strokeStyle = "#f6c453";
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(-10, 9);
  context.quadraticCurveTo(-14, 11, -8, 11);
  context.lineTo(14, 11);
  context.quadraticCurveTo(18, 11, 16, 7);
  context.stroke();
  context.fillStyle = "#8a5a2b";
  context.beginPath();
  context.arc(-4, -3, 5, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#b7352c";
  context.beginPath();
  context.arc(6, -4, 4.4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#f0c9a0";
  context.beginPath();
  context.arc(7, -9, 2.6, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#e8483c";
  context.beginPath();
  context.moveTo(4.6, -10.5);
  context.quadraticCurveTo(6, -14, 9.5, -12.5);
  context.lineTo(9.4, -10.2);
  context.closePath();
  context.fill();
  context.fillStyle = "#f6f8f4";
  context.beginPath();
  context.arc(9.8, -12.6, 1.2, 0, Math.PI * 2);
  context.fill();
  context.fillRect(4.4, -11.2, 5.2, 1.4);
  context.restore();
  context.globalAlpha = 1;
}

/* ---------- Scroll-driven state ---------- */
function updateScrollState() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  state.pageProgress = scrollable > 0 ? window.scrollY / scrollable : 0;
  document.documentElement.style.setProperty("--page-progress", String(state.pageProgress));
  header?.classList.toggle("is-scrolled", window.scrollY > 12);

  const heroBounds = hero?.getBoundingClientRect();
  state.horizon = heroBounds
    ? clamp(window.scrollY / Math.max(heroBounds.height * 0.7, 1), 0, 1)
    : 0;
  document.documentElement.style.setProperty("--horizon", String(state.horizon));
  requestFrame();
}

function requestFrame() {
  if (state.running || reduceMotion || document.hidden) return;
  state.running = true;
  window.requestAnimationFrame(frame);
}

let lastTimestamp = 0;
function frame(timestamp) {
  state.running = false;
  const delta = lastTimestamp ? Math.min(timestamp - lastTimestamp, 100) : 16;
  lastTimestamp = timestamp;
  state.time += delta;
  if (state.pointerX > -9000 && finePointer) {
    state.parX = lerp(state.parX, (state.pointerX - state.width / 2) * 0.014, 0.05);
    state.parY = lerp(state.parY, (state.pointerY - state.height / 2) * 0.014, 0.05);
  }
  drawVoid();
  updateSnow(delta);
  updateShooters(delta);
  updateSleigh(delta);
  requestFrame();
}

function setPointer(clientX, clientY) {
  state.pointerX = clientX;
  state.pointerY = clientY;
  requestFrame();
}

if (canvas && context && !reduceMotion) {
  window.addEventListener("pointermove", (event) => setPointer(event.clientX, event.clientY), { passive: true });
  window.addEventListener("pointerleave", () => { state.pointerX = -9999; state.pointerY = -9999; });
  window.addEventListener("scroll", updateScrollState, { passive: true });
  window.addEventListener("resize", () => { resize(); updateScrollState(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) requestFrame(); });
  resize();
  updateScrollState();
} else if (canvas && context) {
  resize();
  updateScrollState();
  drawVoid();
  window.addEventListener("resize", () => { resize(); drawVoid(); }, { passive: true });
}

/* ---------- Garland lights ---------- */
const BULB_COLORS = ["#e8483c", "#f6c453", "#3ecf7a", "#9bd4ff"];
function buildGarlands() {
  document.querySelectorAll(".garland").forEach((host) => {
    const w = Math.max(host.clientWidth, 320);
    const H = host.clientHeight || 110;
    const swags = Math.max(1, Math.round(w / 680));
    const sw = w / swags;
    const a = H * 0.16;
    const c = H * 0.88;
    let wire = `M0 ${a.toFixed(1)}`;
    for (let i = 0; i < swags; i += 1) {
      wire += ` Q ${(i * sw + sw / 2).toFixed(1)} ${c.toFixed(1)} ${((i + 1) * sw).toFixed(1)} ${a.toFixed(1)}`;
    }
    const step = w < 600 ? 52 : 68;
    const r = Math.max(3.2, H * 0.045);
    let bulbs = "";
    let idx = 0;
    for (let x = step / 2; x < w; x += step) {
      const i = Math.min(swags - 1, Math.floor(x / sw));
      const u = (x - i * sw) / sw;
      const y = a + 2 * (c - a) * u * (1 - u);
      const color = BULB_COLORS[idx % BULB_COLORS.length];
      bulbs += `<g class="bulb" style="color:${color};--tw:${((idx * 0.37) % 2.6).toFixed(2)}s">`
        + `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + H * 0.07).toFixed(1)}"/>`
        + `<ellipse cx="${x.toFixed(1)}" cy="${(y + H * 0.07 + r * 1.2).toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 1.35).toFixed(1)}"/></g>`;
      idx += 1;
    }
    host.innerHTML = `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="wire" d="${wire}"/>${bulbs}</svg>`;
  });
}
buildGarlands();
let garlandTimer;
window.addEventListener("resize", () => {
  window.clearTimeout(garlandTimer);
  garlandTimer = window.setTimeout(buildGarlands, 150);
}, { passive: true });

/* ---------- Scroll reveal ---------- */
const revealTargets = document.querySelectorAll("[data-reveal]");
if (revealTargets.length && !reduceMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      // A block taller than the viewport can never reach 12% visibility,
      // so reveal it as soon as its edge enters the viewport.
      const tallerThanViewport = entry.boundingClientRect.height > window.innerHeight;
      if (!tallerThanViewport && entry.intersectionRatio < 0.12) continue;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    }
  }, { threshold: [0, 0.12], rootMargin: "0px 0px -6% 0px" });
  revealTargets.forEach((el) => observer.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add("is-revealed"));
}

/* ---------- Mobile menu ---------- */
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
function setMenu(open) {
  menuToggle?.setAttribute("aria-expanded", String(open));
  menuToggle?.setAttribute("aria-label", open ? STRINGS[LANG].menuClose : STRINGS[LANG].menuOpen);
  siteNav?.classList.toggle("is-open", open);
}
menuToggle?.addEventListener("click", () => {
  setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
});
siteNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
document.addEventListener("click", (event) => {
  if (!siteNav?.classList.contains("is-open")) return;
  if (!event.target.closest(".site-header")) setMenu(false);
});

/* ---------- Clock & year ---------- */
const timeNodes = document.querySelectorAll(".js-time, #local-time");
const year = document.querySelector("#year");
function updateLocalTime() {
  const formatted = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  timeNodes.forEach((node) => { node.textContent = formatted; });
  if (year) year.textContent = String(new Date().getFullYear());
}
updateLocalTime();
window.setInterval(updateLocalTime, 60_000);

/* ---------- Christmas countdown ---------- */
const countdown = document.querySelector(".countdown");
if (countdown) {
  const cdNodes = {
    days: countdown.querySelector("#cd-days"),
    hours: countdown.querySelector("#cd-hours"),
    min: countdown.querySelector("#cd-min"),
    sec: countdown.querySelector("#cd-sec"),
  };
  const JST_OFFSET = 9 * 3600 * 1000;
  const pad = (n) => String(n).padStart(2, "0");
  const tickCountdown = () => {
    const now = Date.now();
    const year = new Date(now + JST_OFFSET).getUTCFullYear();
    const target = Date.UTC(year, 11, 24, 15, 0, 0);
    const celebrateUntil = Date.UTC(year, 11, 25, 15, 0, 0);
    if (now >= target && now < celebrateUntil) {
      countdown.classList.add("is-celebrate");
      return;
    }
    countdown.classList.remove("is-celebrate");
    const diff = (now >= celebrateUntil ? Date.UTC(year + 1, 11, 24, 15, 0, 0) : target) - now;
    cdNodes.days.textContent = pad(Math.floor(diff / 86400000));
    cdNodes.hours.textContent = pad(Math.floor(diff / 3600000) % 24);
    cdNodes.min.textContent = pad(Math.floor(diff / 60000) % 60);
    cdNodes.sec.textContent = pad(Math.floor(diff / 1000) % 60);
  };
  tickCountdown();
  window.setInterval(tickCountdown, 1000);
}

/* ---------- Copy Discord ID ---------- */
const copyButton = document.querySelector(".copy-button");
const copyFeedback = document.querySelector(".copy-feedback");
let feedbackTimeout;
copyButton?.addEventListener("click", async () => {
  const userId = copyButton.getAttribute("data-copy-id");
  if (!userId || !navigator.clipboard) {
    if (copyFeedback) copyFeedback.textContent = STRINGS[LANG].noClipboard;
  } else {
    try {
      await navigator.clipboard.writeText(userId);
      if (copyFeedback) copyFeedback.textContent = STRINGS[LANG].copied;
    } catch (error) {
      console.error("Failed to copy Discord ID.", error);
      if (copyFeedback) copyFeedback.textContent = STRINGS[LANG].copyFail;
    }
  }
  if (copyFeedback) {
    copyFeedback.classList.add("is-visible");
    window.clearTimeout(feedbackTimeout);
    feedbackTimeout = window.setTimeout(() => copyFeedback.classList.remove("is-visible"), 2400);
  }
});

/* ---------- Stack / faves filter (with progressive rendering) ---------- */
const filterBar = document.querySelector(".filter-bar");
if (filterBar) {
  const chips = filterBar.querySelectorAll(".chip[data-filter]");
  const cards = document.querySelectorAll(".tool-card[data-cat]");
  const count = filterBar.querySelector(".filter-count");
  const riskBar = document.querySelector(".risk-bar");
  const riskChips = riskBar ? riskBar.querySelectorAll("[data-risk-filter]") : [];
  const hostBar = document.querySelector(".host-bar");
  const hostChips = hostBar ? hostBar.querySelectorAll("[data-host-filter]") : [];
  const faveGrid = document.querySelector(".fave-grid");
  const moreWrap = document.querySelector(".fave-more");
  const moreBtn = moreWrap ? moreWrap.querySelector(".fave-more-btn") : null;
  const moreCount = moreWrap ? moreWrap.querySelector(".fave-more-count") : null;
  const PAGE_SIZE = 100;
  let visibleLimit = PAGE_SIZE;
  let activeCat = "all";
  let activeRisk = "all";
  let activeHost = "all";

  const paginate = () => {
    if (!faveGrid || !moreWrap) return;
    const matched = [];
    cards.forEach((card) => {
      if (!card.classList.contains("is-hidden")) matched.push(card);
    });
    faveGrid.classList.add("is-paginated");
    const limit = Math.min(visibleLimit, matched.length);
    matched.forEach((card, index) => card.classList.toggle("is-pending", index >= limit));
    const remaining = matched.length - limit;
    moreWrap.hidden = matched.length <= PAGE_SIZE;
    if (moreBtn) {
      moreBtn.disabled = remaining === 0;
      moreBtn.textContent = remaining === 0 ? STRINGS[LANG].allShown : STRINGS[LANG].more;
    }
    if (moreCount) moreCount.textContent = STRINGS[LANG].shown(limit, matched.length);
  };

  const applyFilter = () => {
    let shown = 0;
    const grayOnly = activeCat === "gray";
    const hostingOnly = activeCat === "hosting";
    cards.forEach((card) => {
      let match = activeCat === "all" || card.dataset.cat === activeCat;
      if (match && grayOnly && activeRisk !== "all") match = card.dataset.risk === activeRisk;
      if (match && hostingOnly && activeHost !== "all") match = card.dataset.host === activeHost;
      card.classList.toggle("is-hidden", !match);
      if (match) shown += 1;
    });
    chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.filter === activeCat)));
    if (riskBar) {
      riskBar.hidden = !grayOnly;
      riskChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.riskFilter === activeRisk)));
    }
    if (hostBar) {
      hostBar.hidden = !hostingOnly;
      hostChips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.hostFilter === activeHost)));
    }
    if (count) count.innerHTML = `<bdi dir="ltr">${String(shown).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}</bdi>`;
    paginate();
  };

  chips.forEach((chip) => chip.addEventListener("click", () => {
    activeCat = chip.dataset.filter;
    if (activeCat !== "gray") activeRisk = "all";
    if (activeCat !== "hosting") activeHost = "all";
    visibleLimit = PAGE_SIZE;
    applyFilter();
  }));
  riskChips.forEach((chip) => chip.addEventListener("click", () => {
    activeRisk = chip.dataset.riskFilter;
    visibleLimit = PAGE_SIZE;
    applyFilter();
  }));
  hostChips.forEach((chip) => chip.addEventListener("click", () => {
    activeHost = chip.dataset.hostFilter;
    visibleLimit = PAGE_SIZE;
    applyFilter();
  }));
  moreBtn?.addEventListener("click", () => {
    visibleLimit += PAGE_SIZE;
    paginate();
  });
  applyFilter();
}

/* ---------- Pointer feedback: tilt, spotlight, magnetic ---------- */
if (!reduceMotion && finePointer) {
  document.querySelectorAll(".service-card").forEach((card) => {
    const visual = card.querySelector(".service-visual");
    if (!visual) return;
    card.addEventListener("pointermove", (event) => {
      const rect = visual.getBoundingClientRect();
      const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      visual.style.setProperty("--tilt-y", `${((px - 0.5) * 12).toFixed(2)}deg`);
      visual.style.setProperty("--tilt-x", `${((0.5 - py) * 9).toFixed(2)}deg`);
      visual.style.setProperty("--spot-x", `${(px * 100).toFixed(1)}%`);
      visual.style.setProperty("--spot-y", `${(py * 100).toFixed(1)}%`);
      visual.style.setProperty("--spot-o", "1");
    });
    card.addEventListener("pointerleave", () => {
      visual.style.setProperty("--tilt-x", "0deg");
      visual.style.setProperty("--tilt-y", "0deg");
      visual.style.setProperty("--spot-o", "0");
    });
  });

  document.querySelectorAll(".tool-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--spot-x", `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      card.style.setProperty("--spot-y", `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
      card.style.setProperty("--spot-o", "1");
    });
    card.addEventListener("pointerleave", () => card.style.setProperty("--spot-o", "0"));
  });

  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) / rect.width;
      const dy = (event.clientY - rect.top - rect.height / 2) / rect.height;
      el.style.transform = `translate(${(dx * 8).toFixed(1)}px, ${(dy * 6).toFixed(1)}px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
}