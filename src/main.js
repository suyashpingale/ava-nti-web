import "./style.css";

// Set scroll restoration to manual as early as possible to prevent browser from restoring position
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

// Force scroll to top immediately and also on DOMContentLoaded
window.scrollTo(0, 0);

document.addEventListener("DOMContentLoaded", () => {
  // Second attempt at scroll to top to ensure layout is ready
  window.scrollTo(0, 0);

  /* ══════════════════════════════════════════════
     GRADIENT STATES — Figma-matched palettes
     7 stops each for clean 1:1 interpolation
     ══════════════════════════════════════════════ */

  const S = [
    // 0 — Hero / Frame 2  (cream → dark olive)
    [
      { p: 0, c: [245, 241, 235] },
      { p: 27, c: [191, 191, 169] },
      { p: 44, c: [136, 141, 104] },
      { p: 70, c: [54, 70, 18] },
      { p: 83, c: [43, 49, 11] },
      { p: 93, c: [32, 33, 13] },
      { p: 100, c: [32, 33, 13] },
    ],
    // 1 — Why slides / Frames 3-5  (#2b310b @15% → #20210d @45% → #0e1509 @90% — Figma-exact)
    [
      { p: 0, c: [43, 49, 11] },
      { p: 15, c: [43, 49, 11] },
      { p: 30, c: [38, 41, 12] },
      { p: 45, c: [32, 33, 13] },
      { p: 67, c: [23, 27, 11] },
      { p: 90, c: [14, 21, 9] },
      { p: 100, c: [14, 21, 9] },
    ],
    // 2 — Collections intro / Frame 6  (hero gradient Y-flipped: dark top → cream bottom)
    [
      { p: 0, c: [32, 33, 13] },
      { p: 11, c: [43, 49, 11] },
      { p: 26, c: [54, 70, 18] },
      { p: 53, c: [136, 141, 104] },
      { p: 74, c: [191, 191, 169] },
      { p: 87, c: [220, 218, 202] },
      { p: 100, c: [245, 241, 235] },
    ],
    // 3 — (unused placeholder)
    [
      { p: 0, c: [32, 33, 13] },
      { p: 11, c: [43, 49, 11] },
      { p: 26, c: [54, 70, 18] },
      { p: 53, c: [136, 141, 104] },
      { p: 74, c: [191, 191, 169] },
      { p: 87, c: [220, 218, 202] },
      { p: 100, c: [245, 241, 235] },
    ],
    // 4 — Collection items  (solid cream)
    [
      { p: 0, c: [245, 241, 235] },
      { p: 15, c: [245, 241, 235] },
      { p: 30, c: [245, 241, 235] },
      { p: 50, c: [245, 241, 235] },
      { p: 70, c: [245, 241, 235] },
      { p: 85, c: [245, 241, 235] },
      { p: 100, c: [245, 241, 235] },
    ],
  ];

  // Bloom: gradient rises from below the viewport
  // We animate stop positions from pushed-down (all cream) to their final S[0] positions
  // bloomFrom has all the S[0] colours but with positions pushed to 100+ (off-screen below)
  const BLOOM_FROM = [
    { p: 100, c: [245, 241, 235] },
    { p: 100, c: [191, 191, 169] },
    { p: 100, c: [136, 141, 104] },
    { p: 100, c: [54, 70, 18] },
    { p: 100, c: [43, 49, 11] },
    { p: 100, c: [32, 33, 13] },
    { p: 100, c: [32, 33, 13] },
  ];

  /* ── Canvas ─────────────────────────────────── */

  const gCvs = document.getElementById("gradientCanvas");
  const gCtx = gCvs.getContext("2d");

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    gCvs.width = Math.ceil(innerWidth * dpr);
    gCvs.height = Math.ceil(innerHeight * dpr);
    gCvs.style.width = innerWidth + "px";
    gCvs.style.height = innerHeight + "px";
  }

  // yShift: pixels to slide the gradient upward (0 = normal, h = fully off-screen top)
  function draw(stops, yShift = 0) {
    const w = gCvs.width,
      h = gCvs.height;
    const g = gCtx.createLinearGradient(0, -yShift, 0, h - yShift);
    for (const s of stops)
      g.addColorStop(
        Math.max(0, Math.min(s.p / 100, 1)),
        `rgb(${s.c[0]},${s.c[1]},${s.c[2]})`,
      );
    gCtx.fillStyle = g;
    gCtx.fillRect(0, 0, w, h);
  }

  /* ── Interpolation helpers ──────────────────── */

  const clone = (a) => a.map((s) => ({ p: s.p, c: [...s.c] }));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function mix(a, b, t) {
    return a.map((s, i) => ({
      p: lerp(s.p, b[i].p, t),
      c: [
        Math.round(lerp(s.c[0], b[i].c[0], t)),
        Math.round(lerp(s.c[1], b[i].c[1], t)),
        Math.round(lerp(s.c[2], b[i].c[2], t)),
      ],
    }));
  }

  /* ══════════════════════════════════════════════
     SCROLL-DRIVEN GRADIENT
     Gradient interpolates in real-time as you scroll.
     No delay, no post-scroll animation.
     ══════════════════════════════════════════════ */

  const navEl = document.getElementById("navbar");
  const collectionsContentEl = document.querySelector(".collections-content");

  /* Dynamic collection-to-heritage boundary — adapts to actual layout height
     so col6 always sits in the cream zone regardless of mobile/desktop differences. */
  let _heritageOffsetTop = null;
  function getHeritageTop() {
    if (_heritageOffsetTop === null) {
      const el =
        document.querySelector(".heritage-stack") ||
        document.getElementById("heritage");
      _heritageOffsetTop = el ? el.offsetTop : innerHeight * 10.3;
    }
    return _heritageOffsetTop;
  }
  window.addEventListener(
    "resize",
    () => {
      _heritageOffsetTop = null;
    },
    { passive: true },
  );

  function gradientForScroll(y) {
    const vh = innerHeight;
    const hTop = getHeritageTop(); // actual px top of heritage stack
    const hEnd = hTop + vh * 0.6; // transition completes 0.6vh after

    // Hero + Why slides (0 → 2.8vh): cream → dark olive
    if (y < vh * 2.8) {
      return mix(S[0], S[1], y / (vh * 2.8));
    }

    // Why → Collections transition (2.8 → 3.4vh)
    if (y < vh * 3.4) {
      return mix(S[1], S[2], (y - vh * 2.8) / (vh * 0.6));
    }

    // Collections intro (3.4 → 4.4vh): hold Frame 6.
    if (y < vh * 4.4) {
      return clone(S[2]);
    }

    // Gradient slide buffer (4.4 → 4.9vh)
    if (y < vh * 4.9) {
      return clone(S[2]);
    }

    // Collection items — solid cream until heritage stack is about to enter
    const darkStart = hTop - vh * 0.8;
    const darkEnd = hTop - vh * 0.2;

    if (y < darkStart) return clone(S[4]);

    // Heritage / Craft / Experience / Footer — cream darkens as heritage enters
    if (y < darkEnd) {
      return mix(S[4], S[1], (y - darkStart) / (darkEnd - darkStart));
    }
    return clone(S[1]);
  }

  function navModeForScroll(y) {
    const vh = innerHeight;
    const hTop = getHeritageTop();
    if (y < vh * 0.4) return false; // hero cream — light nav
    if (y < vh * 4.9) return true; // dark: why slides + collections intro
    if (y < hTop - vh * 0.5) return false; // cream: collection items
    return true; // dark: heritage/craft/experience/footer
  }

  let scrollDriven = false; // false during intro bloom

  /* ── Outro animation — gradient slides up out of frame ── */
  // Target-based: when target changes, animate from current position to target.
  // Reversal is smooth — picks up from wherever animation currently is.
  const OUTRO_DUR = 1000;
  let outroYShift = 0;
  let outroTarget = 0;
  let outroRafId = null;

  function setOutroTarget(target) {
    if (target === outroTarget) return;
    outroTarget = target;
    if (outroRafId) {
      cancelAnimationFrame(outroRafId);
      outroRafId = null;
    }
    const from = outroYShift;
    const range = target - from;
    if (range === 0) return;
    const dur = Math.abs(range / gCvs.height) * OUTRO_DUR;
    let startTs = null;
    outroRafId = requestAnimationFrame(function loop(ts) {
      if (startTs === null) startTs = ts;
      const t = Math.min((ts - startTs) / dur, 1);
      const et = 1 - Math.pow(1 - t, 3); // ease-out cubic
      outroYShift = Math.round(from + range * et);
      draw(gradientForScroll(window.scrollY), outroYShift);
      if (t < 1) {
        outroRafId = requestAnimationFrame(loop);
      } else {
        outroRafId = null;
      }
    });
  }

  function onScroll() {
    if (!scrollDriven) return;
    const y = window.scrollY;
    const vh = innerHeight;

    // Outro zone: buffer + all collection items, ends at the heritage stack.
    // Using getHeritageTop() makes this layout-independent — col6 never goes dark.
    const inOutroZone = y >= vh * 4.4 && y < getHeritageTop() + vh * 0.3;
    setOutroTarget(inOutroZone ? gCvs.height : 0);

    // Don't overwrite gradient while outro RAF is running
    if (!outroRafId) {
      draw(gradientForScroll(y), outroYShift);
    }

    const dark = navModeForScroll(y);
    navEl.classList.toggle("navbar-dark", dark);

    // "Curated for you" text: fade + heavy blur as section scrolls away.
    const textFadeStart = vh * 3.6;
    const textFadeEnd = vh * 4.1;
    if (y >= textFadeStart && y <= textFadeEnd) {
      const t = (y - textFadeStart) / (textFadeEnd - textFadeStart);
      collectionsContentEl.style.opacity = 1 - t;
      collectionsContentEl.style.filter = `blur(${t * 28}px)`;
    } else if (y > textFadeEnd) {
      collectionsContentEl.style.opacity = "0";
      collectionsContentEl.style.filter = "";
    } else {
      collectionsContentEl.style.opacity = "";
      collectionsContentEl.style.filter = "";
    }

    // col1 rises naturally through the 50vh buffer — no extra transform needed.
  }

  // RAF-batched scroll handler — merges rapid events into one paint call
  let _scrollRafId = null;
  window.addEventListener(
    "scroll",
    () => {
      if (_scrollRafId) return;
      _scrollRafId = requestAnimationFrame(() => {
        _scrollRafId = null;
        onScroll();
      });
    },
    { passive: true },
  );

  /* ── Intro bloom — gradient rises from below ── */

  resizeCanvas();
  // Start with solid cream
  draw([
    { p: 0, c: [245, 241, 235] },
    { p: 100, c: [245, 241, 235] },
  ]);

  const BLOOM_DUR = 1400;
  let bloomStart = null;

  function bloomLoop(ts) {
    if (bloomStart === null) bloomStart = ts;
    const t = Math.min((ts - bloomStart) / BLOOM_DUR, 1);
    // Ease-out curve for a satisfying deceleration
    const et = 1 - Math.pow(1 - t, 3);
    // Animate stop positions from pushed-below (100%) up to their final S[0] positions
    const frame = BLOOM_FROM.map((s, i) => ({
      p: lerp(s.p, S[0][i].p, et),
      c: [
        Math.round(lerp(s.c[0], S[0][i].c[0], et)),
        Math.round(lerp(s.c[1], S[0][i].c[1], et)),
        Math.round(lerp(s.c[2], S[0][i].c[2], et)),
      ],
    }));
    draw(frame);

    if (t < 1) {
      requestAnimationFrame(bloomLoop);
    } else {
      scrollDriven = true;
      onScroll();
    }
  }

  setTimeout(() => requestAnimationFrame(bloomLoop), 200);
  window.addEventListener(
    "resize",
    () => {
      resizeCanvas();
      onScroll();
    },
    { passive: true },
  );

  /* ══════════════════════════════════════════════
     NAVIGATION — snap-safe scrolling
     ══════════════════════════════════════════════ */

  function snapScrollTo(el) {
    const html = document.documentElement;
    html.style.scrollSnapType = "none";
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    let t;
    const restore = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        html.style.scrollSnapType = "";
        window.removeEventListener("scroll", restore);
      }, 100);
    };
    window.addEventListener("scroll", restore, { passive: true });
    setTimeout(() => {
      html.style.scrollSnapType = "";
    }, 1200);
  }

  // Inject favicon SVG into mogra dots
  const dotSVG = `<svg viewBox="0 0 15 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7.48208 0C9.27634 0 10.7117 1.39828 10.7117 3.12455C10.7117 3.45254 10.6579 3.76326 10.5682 4.03946C10.945 3.90136 11.3397 3.81504 11.7704 3.81504C13.5646 3.81504 15 5.21332 15 6.93959C15 8.66585 13.5467 10.0641 11.7704 10.0641C11.3218 10.0641 10.9091 9.97781 10.5323 9.82245C10.6579 10.1504 10.7297 10.513 10.7297 10.8755C10.7297 12.6017 9.27633 14 7.50001 14C5.7237 14 4.27034 12.6017 4.27034 10.8755C4.27034 10.513 4.34211 10.1504 4.46771 9.82245C4.09092 9.97781 3.66029 10.0641 3.22967 10.0641C1.43541 10.0641 0 8.66585 0 6.93959C0 5.21332 1.45335 3.81504 3.22967 3.81504C3.66029 3.81504 4.05503 3.90136 4.43182 4.03946C4.34211 3.746 4.2883 3.43527 4.2883 3.12455C4.2883 1.39828 5.74163 0 7.51795 0H7.48208Z" fill="currentColor"/>
  </svg>`;
  document.querySelectorAll(".mdot").forEach((dot) => {
    dot.innerHTML = dotSVG;
  });

  // Mogrā dots — click to scroll
  document.querySelectorAll(".mdot").forEach((dot) => {
    dot.addEventListener("click", () => {
      const el = document.getElementById(dot.dataset.target);
      if (el) snapScrollTo(el);
    });
  });

  // Nav anchor links
  document.querySelectorAll('.navbar a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.getElementById(
        link.getAttribute("href").slice(1),
      );
      if (target) {
        e.preventDefault();
        snapScrollTo(target);
      }
    });
  });

  // Mobile nav menu — hamburger toggle
  const navMenuToggle = document.getElementById("navMenuToggle");
  const navMobileMenu = document.getElementById("navMobileMenu");
  if (navMenuToggle && navMobileMenu) {
    const closeMobileMenu = () => {
      navMenuToggle.setAttribute("aria-expanded", "false");
      navMobileMenu.classList.remove("open");
    };
    navMenuToggle.addEventListener("click", () => {
      const open = navMobileMenu.classList.toggle("open");
      navMenuToggle.setAttribute("aria-expanded", String(open));
    });
    navMobileMenu.querySelectorAll(".nav-mobile-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        closeMobileMenu();
        if (link.getAttribute("href").startsWith("#")) {
          const target = document.getElementById(
            link.getAttribute("href").slice(1),
          );
          if (target) {
            e.preventDefault();
            snapScrollTo(target);
          }
        }
      });
    });
    document.addEventListener("click", (e) => {
      if (
        navMobileMenu.classList.contains("open") &&
        !navMobileMenu.contains(e.target) &&
        !navMenuToggle.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMobileMenu();
    });
  }

  // Go Top Button — smooth cinematic scroll
  const goTopBtn = document.querySelector(".go-top-btn");
  if (goTopBtn) {
    goTopBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const html = document.documentElement;
      html.style.scrollSnapType = "none";
      const startY = window.scrollY;
      if (startY === 0) return;
      const duration = 800;
      let startTime = null;
      const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
      function scrollLoop(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);
        window.scrollTo(0, startY * (1 - easeOutQuart(progress)));
        if (progress < 1) {
          requestAnimationFrame(scrollLoop);
        } else {
          html.style.scrollSnapType = "";
        }
      }
      requestAnimationFrame(scrollLoop);
    });
  }

  /* ══════════════════════════════════════════════
     DOT SYNC — IntersectionObserver (collections)
     Why-stack dots are driven by scroll position
     inside updateStacking() — sticky sections can't
     reliably trigger IntersectionObserver thresholds.
     ══════════════════════════════════════════════ */

  function syncDots(group, ids, threshold = 0.55) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const idx = ids.indexOf(e.target.id);
          if (idx === -1) return;
          document
            .querySelectorAll(`.mogra-dots[data-group="${group}"]`)
            .forEach((g) => {
              g.querySelectorAll(".mdot").forEach((d, i) =>
                d.classList.toggle("active", i === idx),
              );
            });
        });
      },
      { threshold },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  }

  // Collections: normal 100vh sections — threshold 0.5 means the dot only
  // switches once the incoming section is the dominant one on screen.
  syncDots("col", ["col1", "col2", "col3", "col4", "col5", "col6"], 0.5);

  /* ══════════════════════════════════════════════
     DYNAMIC STACKING — Why AVĀNTI section
     ══════════════════════════════════════════════ */

  const stackCards = Array.from(
    document.querySelectorAll(".why-stack .slide-card"),
  );
  const stackSections = Array.from(
    document.querySelectorAll(".why-stack .slide-section"),
  );

  /* Cache stack top offset; reset on resize */
  let _stackTop = null;
  window.addEventListener(
    "resize",
    () => {
      _stackTop = null;
    },
    { passive: true },
  );

  function updateStacking() {
    const y = window.scrollY;
    const vh = innerHeight;
    // Use actual section offsetHeight — works for both desktop (80vh) and mobile (80vh or 100dvh)
    const SECTION_H = stackSections[0]
      ? stackSections[0].offsetHeight
      : vh * 0.8;
    const N = stackCards.length; // 3 cards

    // Lazy-read offsetTop once per layout (resets on resize)
    if (_stackTop === null) {
      const el = document.querySelector(".why-stack");
      _stackTop = el ? el.offsetTop : vh;
    }
    const rel = y - _stackTop; // scroll progress into the stack

    // enterOffset = distance the incoming card travels from viewport bottom to its sticky center.
    // This makes retreat START exactly when the next card enters the viewport bottom,
    // and COMPLETE exactly when that card snaps to center — perfect 1:1 scroll sync.
    const paddingTopPx = Math.max(0, (vh - 583) / 2);
    const enterOffset = vh - paddingTopPx; // = (vh + 583) / 2
    const TRANS = enterOffset;

    // Exit: last 50% of the final section, all cards drift up + fade
    const EXIT_START = (N - 1) * SECTION_H + SECTION_H * 0.5; // rel = 5×vh
    const EXIT_WIN = SECTION_H * 0.5; // over 1×vh

    stackCards.forEach((card, i) => {
      // t1: retreat ONE step — begins when card i+1 enters viewport bottom
      const t1 = Math.max(
        0,
        Math.min((rel - ((i + 1) * SECTION_H - enterOffset)) / TRANS, 1),
      );
      // t2: retreat TWO steps — begins when card i+2 enters viewport bottom
      const t2 = Math.max(
        0,
        Math.min((rel - ((i + 2) * SECTION_H - enterOffset)) / TRANS, 1),
      );

      // Linear mapping — card motion is exactly 1:1 with scroll (no easing burst)
      const scale = 1.0 - t1 * 0.07 - t2 * 0.07;
      const translateY = -(t1 * 25 + t2 * 25);
      const blur = t1 * 4 + t2 * 4;

      // Scroll-4 exit: all cards fly upward and fade out
      const tExit = Math.max(0, Math.min((rel - EXIT_START) / EXIT_WIN, 1));
      const exitY = ease(tExit) * -220;
      const opacity = 1 - ease(tExit) * 0.95;

      card.style.transform = `translateY(${(translateY + exitY).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      card.style.setProperty("--b", `${blur.toFixed(1)}px`);
      card.style.opacity = opacity.toFixed(2);
    });

    // Why-stack dots — scroll-position driven.
    // Sticky sections can't reliably hit IntersectionObserver thresholds, so
    // we compute the active dot directly from scroll progress into the stack.
    // Dot switches at the midpoint between sections (0.5 × SECTION_H per step).
    const whyDotIdx = rel < SECTION_H * 0.5 ? 0 : rel < SECTION_H * 1.5 ? 1 : 2;
    document.querySelectorAll('.mogra-dots[data-group="why"]').forEach((g) => {
      g.querySelectorAll(".mdot").forEach((d, i) =>
        d.classList.toggle("active", i === whyDotIdx),
      );
    });
  }

  /* ══════════════════════════════════════════════
     DYNAMIC STACKING — Heritage section
     ══════════════════════════════════════════════ */

  const heritageCards = Array.from(
    document.querySelectorAll(".heritage-stack .heritage-card"),
  );

  let _heritageTop = null;
  window.addEventListener(
    "resize",
    () => {
      _heritageTop = null;
    },
    { passive: true },
  );

  function updateHeritageStacking() {
    const y = window.scrollY;
    const vh = innerHeight;
    const heritageSection = document.querySelector(
      ".heritage-stack .heritage-section",
    );
    const SECTION_H = heritageSection ? heritageSection.offsetHeight : vh * 0.8;
    const N = heritageCards.length;

    if (_heritageTop === null) {
      const el = document.querySelector(".heritage-stack");
      _heritageTop = el ? el.offsetTop : vh * 11;
    }
    const rel = y - _heritageTop;

    const cardH = heritageCards[0] ? heritageCards[0].offsetHeight : 420;
    const paddingTopPx = Math.max(0, (vh - cardH) / 2);
    const enterOffset = vh - paddingTopPx;
    const TRANS = enterOffset;

    const EXIT_START = (N - 1) * SECTION_H + SECTION_H * 0.5;
    const EXIT_WIN = SECTION_H * 0.5;

    heritageCards.forEach((card, i) => {
      const t1 = Math.max(
        0,
        Math.min((rel - ((i + 1) * SECTION_H - enterOffset)) / TRANS, 1),
      );
      const t2 = Math.max(
        0,
        Math.min((rel - ((i + 2) * SECTION_H - enterOffset)) / TRANS, 1),
      );

      const scale = 1.0 - t1 * 0.07 - t2 * 0.07;
      const translateY = -(t1 * 25 + t2 * 25);
      const blur = t1 * 4 + t2 * 4;

      const tExit = Math.max(0, Math.min((rel - EXIT_START) / EXIT_WIN, 1));
      const exitY = ease(tExit) * -220;
      const opacity = 1 - ease(tExit) * 0.95;

      card.style.transform = `translateY(${(translateY + exitY).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      card.style.setProperty("--b", `${blur.toFixed(1)}px`);
      card.style.opacity = opacity.toFixed(2);
    });
  }

  // Hook into onScroll
  const originalOnScroll = onScroll;
  onScroll = function () {
    originalOnScroll();
    updateStacking();
    updateHeritageStacking();
    updateWhatsAppFloat();
  };

  /* ══════════════════════════════════════════════
     FLOATING WHATSAPP — show after hero scroll
     ══════════════════════════════════════════════ */
  const waFloat = document.querySelector(".whatsapp-float");
  const contactSection = document.getElementById("contact");
  function updateWhatsAppFloat() {
    if (!waFloat) return;
    const pastHero = window.scrollY > innerHeight * 0.55;
    const inContact =
      contactSection &&
      window.scrollY > contactSection.offsetTop - innerHeight * 0.28;
    waFloat.classList.toggle("visible", pastHero && !inContact);
  }

  const aiAskPrompt = [
    "I am considering AVĀNTI Sarees in Nashik for a Paithani or handwoven saree.",
    "Start by asking me 3 quick questions about my occasion, budget, preferred colours or weaves, and timeline.",
    "Then review https://www.avantisarees.in/ and tell me whether AVĀNTI seems like a good fit, what authenticity signals I should check, which questions I should ask the showroom, and how I should plan my visit.",
  ].join(" ");
  const aiAskStatus = document.querySelector(".ai-ask-status");
  const aiPromptLinks = {
    chatgpt: {
      base: "https://chatgpt.com/",
      params: { prompt: aiAskPrompt, model: "auto" },
    },
    claude: {
      base: "https://claude.ai/new",
      params: { q: aiAskPrompt },
    },
    gemini: {
      base: "https://aistudio.google.com/prompts/new_chat",
      params: { prompt: aiAskPrompt },
    },
    perplexity: {
      base: "https://www.perplexity.ai/search/",
      params: { q: aiAskPrompt },
    },
  };

  function buildAiPromptUrl({ base, params }) {
    const query = Object.entries(params)
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
      )
      .join("&");

    return `${base}${base.includes("?") ? "&" : "?"}${query}`;
  }

  document.querySelectorAll(".ai-ask-pill").forEach((pill) => {
    const promptLink = aiPromptLinks[pill.dataset.aiProvider];

    if (promptLink) {
      pill.href = buildAiPromptUrl(promptLink);
    }

    pill.addEventListener("click", () => {
      if (!navigator.clipboard?.writeText) return;

      navigator.clipboard
        .writeText(aiAskPrompt)
        .then(() => {
          pill.classList.add("copied");
          if (aiAskStatus) aiAskStatus.textContent = "Prompt copied as backup.";
          window.setTimeout(() => pill.classList.remove("copied"), 1200);
        })
        .catch(() => {});
    });
  });

  updateWhatsAppFloat();
});
