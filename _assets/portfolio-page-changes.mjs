import { renderFooterWordmark } from "./footer-wordmark.mjs";

const textSelector = "h1,h2,h3,h4,h5,h6,p,li,a,button,blockquote,[data-portfolio-text],[data-framer-component-type='RichTextContainer']";
const ignoredText = "script,style,noscript,template,[hidden],[aria-hidden='true']";

export function textNodes(node) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const result = [];
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (text.nodeValue?.trim() && !text.parentElement.closest(ignoredText)) {
      result.push(text);
    }
  }
  return result;
}

function style(node, name, value, undo) {
  const property = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const old = node.style.getPropertyValue(property);
  const priority = node.style.getPropertyPriority(property);
  const next = typeof value === "number" && name !== "fontWeight" ? `${value}px` : String(value);
  node.style.setProperty(property, next, "important");
  const appliedValue = node.style.getPropertyValue(property);
  undo.push(() => {
    if (node.style.getPropertyValue(property) === appliedValue) node.style.setProperty(property, old, priority);
  });
}

function setAttribute(node, key, value, undo) {
  const old = node.getAttribute(key);
  if (value === null) node.removeAttribute(key);
  else node.setAttribute(key, value);
  undo.push(() => {
    if (node.getAttribute(key) !== value) return;
    if (old === null) node.removeAttribute(key);
    else node.setAttribute(key, old);
  });
}

export function movementTarget(node) {
  if (node.matches("img")) {
    const wrapper = node.closest("[data-framer-background-image-wrapper]");
    if (wrapper) return wrapper.parentElement?.id !== "main" ? wrapper.parentElement : wrapper;
    return node.closest("picture") ?? node;
  }
  const richText = node.closest("[data-framer-component-type='RichTextContainer']");
  return richText ?? node;
}

function moveElement(node, change, undo) {
  if (change.moveX === undefined && change.moveY === undefined) return;
  const target = movementTarget(node);
  const original = getComputedStyle(target).translate;
  const [x = "0px", y = "0px", z] = original === "none" ? [] :
    (original.match(/calc\([^)]*\)|[^\s]+/g) ?? []);
  const offset = `calc(${x} + ${change.moveX ?? 0}px) calc(${y} + ${change.moveY ?? 0}px)`;
  style(target, "translate", z ? `${offset} ${z}` : offset, undo);
}

export function editElement(node, change) {
  const undo = [];
  moveElement(node, change, undo);
  if (change.hidden) setAttribute(node, "data-portfolio-hidden", "", undo);
  if (change.flipX || change.flipY) {
    const current = getComputedStyle(node).scale;
    const [x = "1", y = x, z = "1"] = current === "none" ? [] : current.split(/\s+/);
    const signed = (value, flip) => flip ? value.startsWith("-") ? value.slice(1) : `-${value}` : value;
    style(node, "scale", `${signed(x, change.flipX)} ${signed(y, change.flipY)} ${z}`, undo);
  }
  if ("text" in change) {
    // Edited text follows the actual casing typed in the field.
    style(node, "textTransform", "none", undo);
    for (const child of node.querySelectorAll("span,em,strong,a")) {
      style(child, "textTransform", "none", undo);
    }
    if (node.classList.contains("portfolio-footer-wordmark")) {
      const previous = [...node.childNodes];
      renderFooterWordmark(node, change.text);
      undo.push(() => node.replaceChildren(...previous));
    } else {
      const texts = textNodes(node);
      const direct = texts.filter((text) => text.parentElement === node);
      const editable = !node.matches(textSelector) && direct.length ? direct : texts;
      if (editable.length) {
        editable.forEach((text, index) => {
          const previous = text.nodeValue;
          const value = index === 0 ? change.text : "";
          text.nodeValue = value;
          undo.push(() => { if (text.nodeValue === value) text.nodeValue = previous; });
        });
        if (!node.matches(".portfolio-top-name, .portfolio-tab-full")) style(node, "whiteSpace", "pre-wrap", undo);
      } else {
        const replacement = document.createTextNode(change.text);
        node.append(replacement);
        undo.push(() => replacement.remove());
      }
    }
  }
  if (change.image) {
    const img = node.matches("img") ? node : node.querySelector("img");
    if (img) {
      for (const source of img.closest("picture")?.querySelectorAll("source") ?? []) {
        setAttribute(source, "srcset", change.image, undo);
      }
      setAttribute(img, "src", change.image, undo);
      setAttribute(img, "srcset", null, undo);
    } else {
      style(node, "backgroundImage", `url("${change.image}")`, undo);
      style(node, "backgroundSize", "contain", undo);
      style(node, "backgroundPosition", "center", undo);
      style(node, "backgroundRepeat", "no-repeat", undo);
      if (node.matches(".keychain-motion")) {
        for (const child of node.children) style(child, "visibility", "hidden", undo);
      }
    }
  }
  let spacingNode = node;
  while (spacingNode.parentElement && spacingNode.parentElement.id !== "main" &&
         ["absolute", "fixed"].includes(getComputedStyle(spacingNode).position)) {
    spacingNode = spacingNode.parentElement;
  }
  for (const [key, value] of Object.entries(change)) {
    if (key === "placeholder") {
      if (value > 0) {
        const spacer = document.createElement("span");
        spacer.setAttribute("aria-hidden", "true");
        spacer.dataset.portfolioSpacer = "";
        spacer.style.cssText = `display:block;flex:0 0 auto;width:1px;height:${value}px;pointer-events:none`;
        const direction = getComputedStyle(spacingNode.parentElement).flexDirection;
        if (direction.startsWith("row")) {
          spacer.style.width = `${value}px`;
          spacer.style.height = "1px";
        }
        spacingNode.after(spacer);
        undo.push(() => spacer.remove());
      }
    } else if (!["text", "image", "moveX", "moveY", "flipX", "flipY", "hidden"].includes(key)) {
      style(key.startsWith("margin") ? spacingNode : node, key, value, undo);
      if (key.startsWith("font") || key === "lineHeight") {
        for (const child of node.querySelectorAll("span,em,strong,a")) style(child, key, value, undo);
      }
    }
  }
  return () => undo.reverse().forEach((task) => task());
}

