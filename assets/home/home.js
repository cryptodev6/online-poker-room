/* VOSS Poker · Home and /private-game/ behaviour: menu, header state,
   mobile bar visibility and click measurement (existing dataLayer only). */
(() => {
  "use strict";

  const track = (event, extras = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extras });
  };

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Mark the current route in the global menu.
  const here = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll(".nav-links a[href]").forEach((a) => {
    const target = a.getAttribute("href").replace(/\/+$/, "") || "/";
    if (target === here) a.setAttribute("aria-current", "page");
  });

  /* ---------- Menu (same behaviour as the original landing) ---------- */
  const menu = document.getElementById("navLinks");
  const toggle = document.getElementById("menuToggle");
  const bar = document.querySelector("[data-live-bar]");
  const closeMenu = () => {
    if (!menu || !toggle) return;
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menú");
    updateBar();
  };
  if (menu && toggle) {
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      updateBar();
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("open")) { closeMenu(); toggle.focus(); }
    });
  }

  /* ---------- Header state ---------- */
  const header = document.getElementById("header");
  let raf = 0;
  const onScroll = () => {
    raf = 0;
    if (header) header.classList.toggle("scrolled", window.scrollY > 30);
  };
  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  raf = requestAnimationFrame(onScroll);   // first read in a frame: no forced layout while the page boots

  /* ---------- 03 · Mobile bar visibility ----------
     Shown once the card's action has left the viewport (scrolled past it).
     Hidden over the footer, with the menu open, with a dialog open or when the
     on-screen keyboard shrinks the viewport. Hidden bars are inert. */
  const card = document.querySelector("[data-live-card]");
  const footer = document.querySelector("footer");
  let pastCard = false;
  let footerVisible = false;

  function keyboardOpen() {
    const vv = window.visualViewport;
    return !!vv && window.innerHeight - vv.height > 150;
  }

  function updateBar() {
    if (!bar) return;
    // On pages without a card (none today) the bar follows the scroll position.
    const show = pastCard && !footerVisible && !(menu && menu.classList.contains("open")) &&
      !document.querySelector("dialog[open]") && !keyboardOpen();
    bar.classList.toggle("is-visible", show);
    if (show) bar.removeAttribute("inert"); else bar.setAttribute("inert", "");
    bar.setAttribute("aria-hidden", String(!show));
  }

  if (bar && "IntersectionObserver" in window) {
    // voss-live.js (deferred, earlier) has already rendered the card.
    const action = card && (card.querySelector(".live-action") || card);
    if (action) {
      new IntersectionObserver(([entry]) => {
        pastCard = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        updateBar();
      }).observe(action);
    }
    if (footer) {
      new IntersectionObserver(([entry]) => { footerVisible = entry.isIntersecting; updateBar(); }).observe(footer);
    }
    window.visualViewport && window.visualViewport.addEventListener("resize", updateBar);
    requestAnimationFrame(updateBar);
  } else if (bar) {
    bar.classList.add("is-visible");
  }

  /* ---------- Measurement: clicks only, no personal data ---------- */
  document.querySelectorAll("[data-event]").forEach((el) => {
    el.addEventListener("click", () => track(el.dataset.event, { page: location.pathname }));
  });
})();
