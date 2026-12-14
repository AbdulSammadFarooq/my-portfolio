/**
 * Abdul Sammad — Portfolio interactions.
 * Dependency-free: preloader, particle network, custom cursor, split-text,
 * scroll reveals, count-ups, magnetic buttons, tilt + spotlight cards,
 * timeline progress, case-study filter, certificate lightbox.
 */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ------------------------------------------------------------------
     Split text (hero chars + section heading words)
  ------------------------------------------------------------------ */
  $$("[data-chars]").forEach((el) => {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    [...text].forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "char";
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--c", String(i));
      span.textContent = ch;
      el.appendChild(span);
    });
  });

  function splitWords(el) {
    let w = 0;
    // background-clip:text doesn't reach transformed children, so a
    // .gradient-text wrapper hands its gradient down to each word.
    const walk = (node, grad) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "word";
            const inner = document.createElement("span");
            inner.className = grad ? "word-inner gradient-text" : "word-inner";
            inner.style.setProperty("--w", String(w++));
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          const isGrad = child.classList.contains("gradient-text");
          if (isGrad) child.classList.remove("gradient-text");
          walk(child, grad || isGrad);
        }
      });
    };
    walk(el, false);
  }

  $$("[data-split]").forEach(splitWords);

  /* ------------------------------------------------------------------
     Preloader → hero intro
  ------------------------------------------------------------------ */
  const preloader = $(".preloader");
  const countEl = $("[data-preloader-count]");
  const barEl = $(".preloader-bar span");

  function finishLoading() {
    body.classList.remove("is-loading");
    body.classList.add("is-loaded");
    startCounters($(".hero-stats"));
  }

  if (!preloader || reduceMotion) {
    finishLoading();
  } else {
    body.classList.add("is-loading");
    const duration = 1100;
    const start = performance.now();
    let pageReady = document.readyState === "complete";
    window.addEventListener("load", () => (pageReady = true), { once: true });
    // Never block for more than 3s even if images are slow.
    setTimeout(() => (pageReady = true), 3000);

    const tick = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const p = pageReady ? eased : Math.min(eased, 0.9);
      countEl.textContent = String(Math.round(p * 100));
      barEl.style.setProperty("--p", p.toFixed(3));
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(finishLoading, 150);
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------
     Count-up numbers
  ------------------------------------------------------------------ */
  function startCounters(scope) {
    if (!scope) return;
    $$("[data-count]", scope).forEach((el, i) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      if (reduceMotion) {
        el.textContent = String(target);
        return;
      }
      const dur = 1600;
      const delay = 700 + i * 120;
      setTimeout(() => {
        const t0 = performance.now();
        const step = (now) => {
          const t = clamp((now - t0) / dur, 0, 1);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, delay);
    });
  }

  /* ------------------------------------------------------------------
     Typing effect
  ------------------------------------------------------------------ */
  const typedEl = $(".typed");
  if (typedEl && !reduceMotion) {
    const words = typedEl.dataset.typedItems.split("|").map((s) => s.trim());
    let wi = 0;
    let ci = words[0].length;
    let deleting = true;
    const loop = () => {
      const word = words[wi];
      if (deleting) {
        ci--;
        if (ci <= 0) {
          deleting = false;
          wi = (wi + 1) % words.length;
        }
      } else {
        ci++;
      }
      typedEl.textContent = words[wi].slice(0, Math.max(ci, 0));
      let delay = deleting ? 40 : 85;
      if (!deleting && ci === words[wi].length) {
        deleting = true;
        delay = 1900;
      }
      if (word !== words[wi] && ci === 0) delay = 300;
      setTimeout(loop, delay);
    };
    setTimeout(loop, 3200);
  }

  /* ------------------------------------------------------------------
     Scroll reveals
  ------------------------------------------------------------------ */
  const revealTargets = $$("[data-reveal], [data-split]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  }

  /* ------------------------------------------------------------------
     Theme toggle (light / dark)
     The initial theme is set by an inline script in <head> before paint.
  ------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeToggle = $("[data-theme-toggle]");
  const themeMeta = $('meta[name="theme-color"]');
  const systemLight = window.matchMedia("(prefers-color-scheme: light)");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#f8fafc" : "#0a1020");
    if (themeToggle) {
      const label = theme === "light" ? "Switch to dark theme" : "Switch to light theme";
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);
    }
  }

  function savedTheme() {
    try {
      const t = localStorage.getItem("theme");
      return t === "light" || t === "dark" ? t : null;
    } catch (e) {
      return null;
    }
  }

  applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}

      if (!document.startViewTransition || reduceMotion) {
        applyTheme(next);
        return;
      }

      // Reveal the new theme as a circle growing out of the toggle button.
      const r = themeToggle.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const transition = document.startViewTransition(() => applyTheme(next));
      transition.ready
        .then(() => {
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 650, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
          );
        })
        .catch(() => {});
    });
  }

  // Follow the OS setting live, unless the visitor picked a theme themselves.
  const onSystemChange = (e) => {
    if (!savedTheme()) applyTheme(e.matches ? "light" : "dark");
  };
  if (systemLight.addEventListener) systemLight.addEventListener("change", onSystemChange);
  else if (systemLight.addListener) systemLight.addListener(onSystemChange);

  /* ------------------------------------------------------------------
     Header: scrolled state, hide on scroll down, nav indicator
  ------------------------------------------------------------------ */
  const header = $("#header");
  const navLinks = $$(".navmenu a");
  const indicator = $(".nav-indicator");
  const menuToggle = $(".menu-toggle");

  function moveIndicator(link) {
    if (!indicator || !link || window.innerWidth <= 900) return;
    const navRect = link.closest(".navmenu").getBoundingClientRect();
    const r = link.getBoundingClientRect();
    indicator.style.width = r.width + "px";
    indicator.style.transform = `translateX(${r.left - navRect.left}px)`;
    indicator.style.opacity = "1";
  }

  function setActive(id) {
    navLinks.forEach((a) => {
      const on = a.hash === "#" + id;
      a.classList.toggle("active", on);
      if (on) moveIndicator(a);
    });
  }

  const sections = navLinks.map((a) => $(a.hash)).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  window.addEventListener("resize", () => moveIndicator($(".navmenu a.active")));
  requestAnimationFrame(() => moveIndicator($(".navmenu a.active")));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => moveIndicator($(".navmenu a.active")));
  }

  function setNavOpen(open) {
    body.classList.toggle("nav-open", open);
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", () => setNavOpen(!body.classList.contains("nav-open")));
  }
  navLinks.forEach((a) => a.addEventListener("click", () => setNavOpen(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setNavOpen(false);
  });

  /* ------------------------------------------------------------------
     Scroll-driven bits: progress bar, header, back-to-top, timeline,
     marquee skew
  ------------------------------------------------------------------ */
  const progressBar = $(".scroll-progress");
  const toTop = $(".to-top");
  const timeline = $(".timeline");
  const timelineFill = $(".timeline-fill");
  const tItems = $$(".t-item");
  const marquee = $(".marquee-band");

  let lastY = window.scrollY;
  let skew = 0;
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? y / max : 0;

    if (progressBar) progressBar.style.transform = `scaleX(${p})`;
    if (toTop) {
      toTop.classList.toggle("is-visible", y > 600);
      toTop.style.setProperty("--p", p.toFixed(4));
    }

    if (header) {
      header.classList.toggle("is-scrolled", y > 20);
      const goingDown = y > lastY && y > 400 && !body.classList.contains("nav-open");
      header.classList.toggle("is-hidden", goingDown);
    }

    if (timeline && timelineFill) {
      const r = timeline.getBoundingClientRect();
      const anchor = window.innerHeight * 0.55;
      const tp = clamp((anchor - r.top) / r.height, 0, 1);
      timelineFill.style.setProperty("--progress", tp.toFixed(4));
      tItems.forEach((item) => {
        const node = $(".t-node", item);
        item.classList.toggle("is-active", node.getBoundingClientRect().top < anchor);
      });
    }

    if (marquee && !reduceMotion) {
      const v = y - lastY;
      skew = clamp(v * 0.08, -4, 4);
      marquee.style.setProperty("--skew", skew.toFixed(2) + "deg");
      clearTimeout(onScroll._t);
      onScroll._t = setTimeout(() => marquee.style.setProperty("--skew", "0deg"), 120);
    }

    lastY = y;
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", onScroll);
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------------
     Marquee: duplicate tracks so the loop is seamless
  ------------------------------------------------------------------ */
  $$(".marquee-row").forEach((row) => {
    const track = $(".marquee-track", row);
    if (track) row.appendChild(track.cloneNode(true));
  });

  /* ------------------------------------------------------------------
     Pointer-driven effects (desktop only)
  ------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    // Custom cursor
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    let mx = -100, my = -100, rx = -100, ry = -100;

    window.addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        body.classList.add("has-cursor");
        dot.style.transform = `translate(${mx}px, ${my}px)`;
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => body.classList.remove("has-cursor"));

    const followRing = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(followRing);
    };
    requestAnimationFrame(followRing);

    const hoverSel = "a, button, [data-tilt], .chips li";
    document.addEventListener("pointerover", (e) => {
      if (e.target.closest(hoverSel)) body.classList.add("cursor-hover");
    });
    document.addEventListener("pointerout", (e) => {
      if (e.target.closest(hoverSel)) body.classList.remove("cursor-hover");
    });

    // Magnetic buttons
    $$("[data-magnetic]").forEach((el) => {
      const strength = el.classList.contains("btn") ? 0.28 : 0.4;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });

    // Spotlight cards
    $$("[data-spotlight]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });

    // 3D tilt cards
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointerenter", () => el.classList.add("is-tilting"));
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", `${(px - 0.5) * 12}deg`);
        el.style.setProperty("--rx", `${(0.5 - py) * 10}deg`);
        el.style.setProperty("--mx", `${px * 100}%`);
        el.style.setProperty("--my", `${py * 100}%`);
      });
      el.addEventListener("pointerleave", () => {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });

    // Hero portrait parallax
    const hero = $("#hero");
    const portrait = $("[data-parallax]");
    if (hero && portrait) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        portrait.style.transform = `translate(${x * -24}px, ${y * -18}px) rotate(${x * -3}deg)`;
      });
      hero.addEventListener("pointerleave", () => (portrait.style.transform = ""));
    }
  }

  /* ------------------------------------------------------------------
     Hero particle network
  ------------------------------------------------------------------ */
  const canvas = $(".hero-canvas");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const heroEl = $("#hero");
    // Particle colours follow the theme's accent tokens (blue, soft blue, gold).
    let colors = [];
    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = ["--accent-rgb", "--accent2-rgb", "--gold-rgb"].map((v) => cs.getPropertyValue(v).trim().replace(/\s+/g, ""));
      particles.forEach((p) => (p.c = colors[p.k]));
    };
    let w = 0, h = 0, dpr = 1, particles = [], running = false, rafId = 0;
    const mouse = { x: -9999, y: -9999 };
    const LINK = 130;
    readColors();
    // Re-read accent colours when the light/dark theme switches.
    new MutationObserver(() => {
      readColors();
      if (!running) draw(false);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = heroEl.clientWidth;
      h = heroEl.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(clamp((w * h) / 16000, 24, 90));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.6,
        k: Math.random() < 0.06 ? 2 : Math.random() < 0.55 ? 0 : 1,
      }));
      particles.forEach((p) => (p.c = colors[p.k]));
      if (!running) draw(false);
    }

    function draw(move) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (move) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;

          const dxm = mouse.x - p.x;
          const dym = mouse.y - p.y;
          const dm = Math.hypot(dxm, dym);
          if (dm < 180) {
            p.x -= (dxm / dm) * 0.6;
            p.y -= (dym / dm) * 0.6;
          }
        }

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            const a = (1 - Math.sqrt(d) / LINK) * 0.22;
            ctx.strokeStyle = `rgba(${p.c},${a})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const dmx = p.x - mouse.x;
        const dmy = p.y - mouse.y;
        const dmouse = Math.hypot(dmx, dmy);
        if (dmouse < 200) {
          ctx.strokeStyle = `rgba(${colors[1]},${(1 - dmouse / 200) * 0.45})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${p.c},0.85)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function frame() {
      draw(true);
      rafId = requestAnimationFrame(frame);
    }

    function setRunning(on) {
      if (reduceMotion) return;
      if (on && !running) {
        running = true;
        rafId = requestAnimationFrame(frame);
      } else if (!on && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    }

    heroEl.addEventListener("pointermove", (e) => {
      const r = heroEl.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    heroEl.addEventListener("pointerleave", () => {
      mouse.x = mouse.y = -9999;
    });

    let resizeT;
    window.addEventListener("resize", () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(resize, 150);
    });

    resize();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        setRunning(entries[0].isIntersecting && !document.hidden);
      }).observe(heroEl);
    } else {
      setRunning(true);
    }
    document.addEventListener("visibilitychange", () => {
      const r = heroEl.getBoundingClientRect();
      setRunning(!document.hidden && r.bottom > 0);
    });
  }

  /* ------------------------------------------------------------------
     Case-study filter
  ------------------------------------------------------------------ */
  const filters = $$(".filter");
  const cases = $$(".case");
  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      let shown = 0;
      cases.forEach((card) => {
        const match = f === "all" || card.dataset.tags.split(" ").includes(f);
        card.classList.remove("is-filtering-in");
        card.classList.toggle("is-hidden", !match);
        if (match) {
          card.classList.add("is-in");
          card.style.setProperty("--fi", String(shown++));
          void card.offsetWidth; // restart animation
          if (!reduceMotion) card.classList.add("is-filtering-in");
        }
      });
    });
  });
  filters.forEach((b) => b.setAttribute("aria-pressed", String(b.classList.contains("is-active"))));

  /* ------------------------------------------------------------------
     Certificate lightbox
  ------------------------------------------------------------------ */
  const dialog = $(".lightbox");
  if (dialog && typeof dialog.showModal === "function") {
    const img = $("img", dialog);
    const cap = $("figcaption", dialog);
    $$("[data-lightbox]").forEach((btn) => {
      btn.addEventListener("click", () => {
        img.src = btn.dataset.lightbox;
        img.alt = btn.dataset.caption || "";
        cap.textContent = btn.dataset.caption || "";
        dialog.showModal();
      });
    });
    $(".lightbox-close", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  } else {
    // Fallback: open the image directly.
    $$("[data-lightbox]").forEach((btn) =>
      btn.addEventListener("click", () => window.open(btn.dataset.lightbox, "_blank", "noopener"))
    );
  }

  /* ------------------------------------------------------------------
     YouTube: lightweight click-to-play
     The thumbnail is a plain link to YouTube (works without JS). On click
     we swap in the privacy-enhanced embed, so no YouTube scripts load
     until the visitor actually asks to watch.
  ------------------------------------------------------------------ */
  $$(".yt-player[data-yt-id]").forEach((player) => {
    const id = player.dataset.ytId;
    const thumb = $("img", player);

    // Not every upload has a max-resolution thumbnail; fall back gracefully.
    if (thumb) {
      thumb.addEventListener(
        "error",
        () => {
          thumb.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        },
        { once: true }
      );
    }

    player.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" work
      e.preventDefault();
      if (player.classList.contains("is-playing")) return;

      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`;
      iframe.title = player.dataset.ytTitle || "YouTube video player";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;

      player.classList.add("is-playing");
      player.removeAttribute("href");
      player.setAttribute("role", "presentation");
      player.removeAttribute("aria-label");
      player.replaceChildren(iframe);
      iframe.focus();
    });
  });

  /* ------------------------------------------------------------------
     Footer year
  ------------------------------------------------------------------ */
  const yearEl = $("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
