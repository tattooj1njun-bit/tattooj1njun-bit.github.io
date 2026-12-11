export function renderFooterWordmark(node, text) {
  const parts = text.split(/(\p{Script=Han}+)/u);
  node.replaceChildren(...parts.map((part, index) => {
    if (index % 2 === 0) return part;
    const run = document.createElement("span");
    run.className = "portfolio-footer-wordmark-han";
    run.textContent = part;
    return run;
  }));
}
