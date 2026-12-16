/*
  Manual photo carousel built on native horizontal scroll-snap:
  touch swipe works natively and never captures vertical scrolling.
  No autoplay. Controls are hidden when there is a single photo.
*/
import { icon } from "./icons.js";
import { photo } from "./ui.js";
import { esc } from "../utilities/text.js";

export function carousel(photos, name, { variant = "hero", start = 0 } = {}) {
  const many = photos.length > 1;
  const lightbox = variant === "lightbox";
  return `<div class="carousel carousel--${variant}${many ? "" : " carousel--single"}" role="region" aria-roledescription="carrusel" aria-label="Fotografías de ${esc(name)}" data-carousel data-index="${start}">
    <div class="carousel__track" tabindex="0" aria-label="${many ? "Usa las flechas del teclado para cambiar de fotografía" : "Fotografía"}">
      ${photos
        .map(
          (p, i) => `<div class="carousel__slide${lightbox ? "" : " media-frame"}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${photos.length}">
            ${photo(p, { sizes: lightbox ? "100vw" : "(min-width: 1024px) 640px, 100vw", eager: i === 0 && !lightbox })}
          </div>`
        )
        .join("")}
    </div>
    ${
      many
        ? `<button type="button" class="carousel__btn carousel__btn--prev icon-btn icon-btn--glass" data-action="slide-prev" aria-label="Fotografía anterior">${icon("chevronLeft")}</button>
           <button type="button" class="carousel__btn carousel__btn--next icon-btn icon-btn--glass" data-action="slide-next" aria-label="Fotografía siguiente">${icon("chevronRight")}</button>
           <div class="carousel__dots" aria-hidden="true">${photos.map((_, i) => `<span class="${i === start ? "is-active" : ""}"></span>`).join("")}</div>`
        : ""
    }
    <div class="carousel__bar">
      ${many ? `<span class="carousel__count" aria-live="polite"><span data-count>${start + 1}</span> / ${photos.length}</span>` : ""}
      ${lightbox ? "" : `<button type="button" class="icon-btn icon-btn--glass" data-action="open-lightbox" aria-label="Ampliar fotografías">${icon("maximize", { size: 18 })}</button>`}
    </div>
  </div>`;
}

/** Wire behaviour for every carousel inside `root`. */
export function mountCarousels(root, { reducedMotion }) {
  root.querySelectorAll("[data-carousel]").forEach((el) => {
    if (el.dataset.mounted) return;
    el.dataset.mounted = "1";
    const track = el.querySelector(".carousel__track");
    const slides = [...track.children];
    const dots = el.querySelectorAll(".carousel__dots span");
    const count = el.querySelector("[data-count]");
    const prev = el.querySelector('[data-action="slide-prev"]');
    const next = el.querySelector('[data-action="slide-next"]');

    const current = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const update = () => {
      const i = Math.min(slides.length - 1, Math.max(0, current()));
      el.dataset.index = i;
      dots.forEach((d, j) => d.classList.toggle("is-active", j === i));
      if (count) count.textContent = i + 1;
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
    };
    const go = (i) => {
      const target = Math.min(slides.length - 1, Math.max(0, i));
      track.scrollTo({ left: target * track.clientWidth, behavior: reducedMotion() ? "auto" : "smooth" });
    };

    let raf = 0;
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }, { passive: true });
    prev && prev.addEventListener("click", () => go(current() - 1));
    next && next.addEventListener("click", () => go(current() + 1));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
    });
    el.goTo = (i) => {
      track.scrollTo({ left: i * track.clientWidth, behavior: "auto" });
      update();
    };
    const start = Number(el.dataset.index) || 0;
    if (start) requestAnimationFrame(() => el.goTo(start));
    update();
  });
}
