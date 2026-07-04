/* ════════════════════════════════════════════════════════════
   DORSA — canvas frame-scrub engine
   One instance per pinned act. Scroll progress through the tall
   section selects a frame of the pre-extracted image sequence,
   drawn cover-fit onto a HiDPI canvas. Overlay copy fades over
   trapezoid [in, out] progress windows. Acts dip through the
   page black at their edges so adjacent acts hand off invisibly.
   ════════════════════════════════════════════════════════════ */

const BG = "#0B0B0B";

/* Trapezoid visibility window: 0 outside [a, b], eases to 1 inside. */
export function windowAlpha(p, a, b, feather) {
  if (p <= a || p >= b) return 0;
  const f = feather ?? Math.min(0.075, (b - a) * 0.32);
  const rise = a <= 0.0001 ? 1 : Math.min((p - a) / f, 1);
  const fall = b >= 0.9999 ? 1 : Math.min((b - p) / f, 1);
  return Math.max(0, Math.min(rise, fall));
}

/* Scroll progress (0..1) of a tall section with a sticky viewport. */
export function progressOf(section, viewportH) {
  const rect = section.getBoundingClientRect();
  const scrollable = rect.height - viewportH;
  if (scrollable <= 0) return 0;
  return Math.min(Math.max(-rect.top / scrollable, 0), 1);
}

export function createScrub(cfg) {
  const section = document.querySelector(cfg.section);
  if (!section) return null;

  const canvas = section.querySelector("canvas.stage");
  const ctx = canvas.getContext("2d", { alpha: false });
  const lines = [...section.querySelectorAll(".line")];
  const glow = section.querySelector("[data-glow]");

  const images = new Array(cfg.frameCount);
  let loaded = 0;
  let started = false;
  let firstDrawn = false;
  let current = -1;
  let lastAlpha = -1;
  const progressCbs = [];

  function start() {
    if (started) return;
    started = true;
    for (let i = 0; i < cfg.frameCount; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = img.onerror = () => {
        loaded++;
        if (!firstDrawn && img.naturalWidth) { firstDrawn = true; draw(0); }
        progressCbs.forEach((cb) => cb(loaded, cfg.frameCount));
      };
      img.src = cfg.framePath(i + 1);
      images[i] = img;
    }
  }

  function draw(index) {
    let img = images[index];
    /* If scrolling outruns the network, fall back to the nearest ready frame. */
    if (!img || !img.complete || !img.naturalWidth) {
      for (let d = 1; d < cfg.frameCount; d++) {
        const lo = images[index - d], hi = images[index + d];
        if (lo && lo.complete && lo.naturalWidth) { img = lo; break; }
        if (hi && hi.complete && hi.naturalWidth) { img = hi; break; }
      }
      if (!img || !img.complete || !img.naturalWidth) return;
    }
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const ir = img.naturalWidth / img.naturalHeight, cr = cw / ch;
    let dw, dh;
    if (ir > cr) { dh = ch; dw = ch * ir; } else { dw = cw; dh = cw / ir; }
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(Math.max(current, 0));
  }

  function update(viewportH) {
    const rect = section.getBoundingClientRect();
    if (rect.bottom < -viewportH || rect.top > viewportH * 2) return;

    /* Self-heal if layout changed without a resize event. */
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(canvas.clientWidth * dpr)) resize();

    const p = progressOf(section, viewportH);

    /* Frame selection */
    const idx = Math.min(cfg.frameCount - 1, Math.round(p * (cfg.frameCount - 1)));
    if (idx !== current) { current = idx; draw(idx); }

    /* Dip-through-black at act boundaries */
    const fi = cfg.fadeIn ?? 0.04, fo = cfg.fadeOut ?? 0.04;
    let alpha = 1;
    if (fi > 0) alpha = Math.min(alpha, p / fi);
    if (fo > 0) alpha = Math.min(alpha, (1 - p) / fo);
    alpha = Math.max(0, Math.min(1, alpha));
    if (Math.abs(alpha - lastAlpha) > 0.004) {
      lastAlpha = alpha;
      canvas.style.opacity = alpha.toFixed(3);
    }

    /* Pinned overlay copy */
    for (const el of lines) {
      const a = parseFloat(el.dataset.in), b = parseFloat(el.dataset.out);
      const o = windowAlpha(p, a === 0 ? -1 : a, b);
      el.style.opacity = o.toFixed(3);
      const dir = p < (a + b) / 2 ? 1 : -1;
      el.style.transform = `translateY(${((1 - o) * 34 * dir).toFixed(2)}px)`;
      const rule = el.querySelector(".spec-rule");
      if (rule) rule.style.transform = `scaleX(${o.toFixed(3)})`;
    }

    /* Ambient gold glow (narrative phase) */
    if (glow && cfg.glowWindow) {
      const [ga, gb] = cfg.glowWindow;
      glow.style.opacity = (windowAlpha(p, ga, gb, 0.12) * 0.95).toFixed(3);
    }
  }

  function onProgress(cb) { progressCbs.push(cb); }

  window.addEventListener("resize", resize);
  resize();

  return { start, update, resize, onProgress, section,
           get loaded() { return loaded; },
           get total() { return cfg.frameCount; } };
}
