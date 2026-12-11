export function bindHoverNavigation(links, destinationWindow = window) {
  const prompt = document.createElement("div");
  prompt.className = "keychain-countdown";
  prompt.hidden = true;
  prompt.setAttribute("aria-hidden", "true");

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const delay = 3000;
  let frame = 0;
  let hoveredLink;
  let pointerX;
  let pointerY;

  function stop() {
    cancelAnimationFrame(frame);
    hoveredLink = null;
    prompt.hidden = true;
  }

  function trackPointer(event) {
    pointerX = event.clientX;
    pointerY = event.clientY;
  }

  for (const link of links) {
    const isEditing = () => link.closest("[data-portfolio-editing]");
    link.addEventListener("pointermove", trackPointer);
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || isEditing()) return;
      stop();
      trackPointer(event);
      hoveredLink = link;
      document.body.append(prompt);
      prompt.hidden = false;
      const start = performance.now();

      function update(now) {
        if (hoveredLink !== link || document.hidden || !link.matches(":hover") ||
            !link.contains(document.elementFromPoint(pointerX, pointerY)) || isEditing()) {
          stop();
          return;
        }
        const elapsed = now - start;
        prompt.style.translate = `${pointerX}px ${pointerY}px`;
        prompt.style.setProperty("--countdown-progress", `${Math.min(1, elapsed / delay)}turn`);
        if (elapsed < delay) frame = requestAnimationFrame(update);
        else link.click();
      }

      update(start);
    });
    link.addEventListener("pointerleave", stop);
    link.addEventListener("click", (event) => {
      stop();
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const { hash } = link;
      const destination = hash && destinationWindow.document.getElementById(hash.slice(1));
      if (!destination) return;
      event.preventDefault();
      if (destinationWindow.location.hash !== hash) destinationWindow.history.pushState(null, "", hash);
      destination.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    });
  }

  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", stop);
  return stop;
}
