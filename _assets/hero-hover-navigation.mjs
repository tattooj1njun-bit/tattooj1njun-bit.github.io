export function bindHoverNavigation(links, destinationWindow = window) {
  const prompt = document.createElement("div");
  prompt.className = "keychain-hover-tip";
  prompt.hidden = true;
  prompt.setAttribute("aria-hidden", "true");

  const tip = document.createElement("span");
  tip.className = "keychain-tip";
  prompt.append(tip);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function stop() {
    prompt.hidden = true;
  }

  function trackPointer(event) {
    prompt.style.translate = event.clientX + "px " + event.clientY + "px";
  }

  for (const link of links) {
    const isEditing = () => link.closest("[data-portfolio-editing]");
    link.addEventListener("pointermove", trackPointer);
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || isEditing()) return;
      stop();
      trackPointer(event);
      document.body.append(prompt);
      tip.textContent = link.getAttribute("aria-label") || "";
      prompt.hidden = !tip.textContent;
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
  window.addEventListener("scroll", stop, true);
  document.addEventListener("visibilitychange", stop);
  return stop;
}
