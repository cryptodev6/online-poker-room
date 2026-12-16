/*
  Bottom sheet / modal controller on top of native <dialog>:
  - showModal() gives focus containment, Esc and an inert background.
  - Animated open/close, backdrop tap, drag-down to close from the handle.
  - Focus returns to the control that opened it.
*/
export function createSheet(dialog, { onClose, reducedMotion } = {}) {
  const panel = dialog.querySelector("[data-sheet-panel]") || dialog;
  let opener = null;
  let closing = false;

  function open(trigger) {
    if (dialog.open) return;
    opener = trigger || document.activeElement;
    closing = false;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    document.documentElement.classList.add("is-locked");
    requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add("is-open")));
    const focusTarget = dialog.querySelector("[data-autofocus]") || dialog.querySelector("button, [href], input");
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function finish() {
    dialog.classList.remove("is-open");
    panel.style.transform = "";
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
    document.documentElement.classList.remove("is-locked");
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    closing = false;
    if (onClose) onClose();
  }

  function close() {
    if (!dialog.open || closing) return;
    closing = true;
    dialog.classList.remove("is-open");
    panel.style.transform = "";
    const ms = reducedMotion && reducedMotion() ? 0 : 260;
    if (!ms) return finish();
    setTimeout(finish, ms);
  }

  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close(); // tap on the dimmed backdrop
    if (e.target.closest("[data-sheet-close]")) close();
  });

  // Drag-down to close (handle + header only, so inner scrolling is untouched).
  const grip = dialog.querySelector("[data-sheet-grip]");
  if (grip) {
    let startY = 0;
    let dy = 0;
    let startT = 0;
    let dragging = false;
    grip.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      dragging = true;
      startY = e.clientY;
      startT = performance.now();
      dy = 0;
      grip.setPointerCapture(e.pointerId);
      panel.style.transition = "none";
    });
    grip.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.clientY - startY);
      panel.style.transform = `translateY(${dy}px)`;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      panel.style.transition = "";
      const velocity = dy / Math.max(1, performance.now() - startT);
      if (dy > 110 || velocity > 0.6) close();
      else panel.style.transform = "";
    };
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
  }

  return { open, close, get isOpen() { return dialog.open; } };
}
