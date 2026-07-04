/* ════════════════════════════════════════════════════════════
   DORSA — boot, smooth scroll, act choreography
   ════════════════════════════════════════════════════════════ */

import { createScrub, windowAlpha, progressOf } from "./scrub.js";

const pad = (n) => String(n).padStart(4, "0");

/* Frame counts are set by the build pipeline after extraction. */
const ACTS = [
  {
    section: "#act-orbit",
    frameCount: 193,
    framePath: (i) => `frames/orbit/frame_${pad(i)}.jpg`,
    fadeIn: 0,          /* hero canvas is visible from the first pixel */
    fadeOut: 0.035,
    glowWindow: [0.36, 0.99],
  },
  {
    section: "#act-macro",
    frameCount: 193,
    framePath: (i) => `frames/macro/frame_${pad(i)}.jpg`,
    fadeIn: 0.04,
    fadeOut: 0.04,
  },
  {
    section: "#act-assembly",
    frameCount: 193,
    framePath: (i) => `frames/assembly/frame_${pad(i)}.jpg`,
    fadeIn: 0.04,
    fadeOut: 0.045,
  },
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ─────────────── Acts ─────────────── */

const scrubs = ACTS.map(createScrub).filter(Boolean);

/* Staged preload: the hero orbit owns the pipe first, the later acts
   begin once the act before them is 60% in. */
scrubs[0]?.start();
scrubs.forEach((s, i) => {
  const next = scrubs[i + 1];
  if (!next) return;
  s.onProgress((done, total) => { if (done / total >= 0.6) next.start(); });
});

/* ─────────────── Edition act (still, spotlight, settle) ─────────────── */

function createEdition() {
  const section = document.querySelector("#act-edition");
  if (!section) return null;
  const img = section.querySelector("[data-edition-img]");
  const copy = section.querySelector("[data-edition-copy]");
  return {
    update(vh) {
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -vh || rect.top > vh * 2) return;
      const p = progressOf(section, vh);
      /* Rises out of the void, glints, then sinks back into it. */
      img.style.opacity = windowAlpha(p, 0.001, 0.97, 0.13).toFixed(3);
      img.style.transform = `scale(${(1.12 - 0.1 * p).toFixed(4)})`;
      const c = windowAlpha(p, 0.3, 0.84);
      copy.style.opacity = c.toFixed(3);
      copy.style.transform = `translateY(${((1 - c) * 30).toFixed(2)}px)`;
    },
  };
}
const edition = createEdition();

/* ─────────────── Lenis smooth scroll ─────────────── */

const lenis = new Lenis({
  lerp: reducedMotion ? 1 : 0.075,
  smoothWheel: !reducedMotion,
  syncTouch: false,
});
window.__lenis = lenis;
lenis.stop();
window.scrollTo(0, 0);

function tick(t) {
  lenis.raf(t);
  const vh = window.innerHeight;
  scrubs.forEach((s) => s.update(vh));
  edition?.update(vh);
}
function raf(t) {
  tick(t);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

/* Deterministic hook for tests and headless tooling. */
window.__dorsa = { scrubs, edition, tick };

/* Scroll-linked chrome */
const progressFill = document.getElementById("progress-fill");
lenis.on("scroll", ({ scroll }) => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (progressFill && max > 0) {
    progressFill.style.transform = `scaleY(${(scroll / max).toFixed(4)})`;
  }
  document.body.classList.toggle("scrolled", scroll > 50);
  document.body.classList.toggle("chrome-in", scroll > window.innerHeight * 1.1);
  checkReveals();
});

/* Anchor glides */
document.querySelectorAll("[data-scrollto]").forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    lenis.scrollTo(a.getAttribute("href"), {
      duration: 2.4,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
  });
});

/* ─────────────── Preloader (gated on the hero sequence) ─────────────── */

const preloader = document.getElementById("preloader");
const preloaderFill = document.getElementById("preloader-fill");
let opened = false;

function open() {
  if (opened) return;
  opened = true;
  preloaderFill.style.width = "100%";
  setTimeout(() => {
    preloader.classList.add("done");
    document.body.classList.add("loaded");
    lenis.start();
    checkReveals();
  }, 420);
}

if (scrubs.length) {
  scrubs[0].onProgress((done, total) => {
    preloaderFill.style.width = `${((done / total) * 100).toFixed(1)}%`;
    if (done >= total) open();
  });
  /* Never trap the visitor on a black screen. */
  setTimeout(() => {
    if (!opened) {
      console.warn("DORSA: hero frames incomplete after 15s — opening anyway.");
      open();
    }
  }, 15000);
} else {
  open();
}

/* ─────────────── Ambient reveals (scroll-geometry driven) ─────────────── */

let pendingReveals = [...document.querySelectorAll(".reveal")];
function checkReveals() {
  if (!pendingReveals.length) return;
  const limit = window.innerHeight * 0.78;
  pendingReveals = pendingReveals.filter((el) => {
    if (el.getBoundingClientRect().top > limit) return true;
    el.classList.add("in");
    return false;
  });
}

/* ─────────────── The Private Atelier ─────────────── */

const form = document.getElementById("atelier-form");
if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("atelier-email").value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    form.classList.toggle("invalid", !valid);
    if (!valid) return;

    const btn = form.querySelector(".atelier-submit");
    btn.disabled = true;
    btn.querySelector("span").textContent = "SEALING…";

    setTimeout(() => {
      const inner = form.closest(".atelier-inner");
      inner.querySelectorAll(".display, .atelier-note, .atelier-form")
        .forEach((el) => { el.style.display = "none"; });
      const received = document.getElementById("atelier-received");
      received.hidden = false;
    }, 1100);
  });
}
