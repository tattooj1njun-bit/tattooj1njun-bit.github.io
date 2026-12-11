import { activePreset, presets, usePreset } from "./catalog.mjs";

const comparisonKey = "portfolio.cursor.compare";
const starter = ["liquid-silver", "meteor", "small-drop"];
const known = new Set(presets.map(({ id }) => id));

function readComparison() {
  try {
    const saved = JSON.parse(localStorage.getItem(comparisonKey));
    if (Array.isArray(saved)) return saved.filter((id) => known.has(id));
  } catch {}
  return starter;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function createCursorPanel(section, announce) {
  const checked = new Set(readComparison());
  const choiceList = element("div", "", "cursor-choices");
  const previews = element("div", "", "cursor-comparison");
  const description = element("p", "勾选样式进行对比，可在预览格里移动鼠标，或点「同步播放」。", "hint");
  const play = element("button", "同步播放");
  play.type = "button";
  play.addEventListener("click", () => {
    for (const frame of previews.querySelectorAll("iframe")) {
      frame.contentWindow?.postMessage("portfolio:play-cursor", location.origin);
    }
  });
  section.append(description, choiceList, play, previews);

  let visible = false;
  function sync() {
    const active = activePreset();
    choiceList.replaceChildren();
    for (const { id, name, detail } of presets) {
      const row = element("div", "", "cursor-choice");
      const label = element("label");
      const input = element("input");
      input.type = "checkbox";
      input.checked = checked.has(id);
      input.addEventListener("change", () => {
        if (input.checked) checked.add(id);
        else checked.delete(id);
        try { localStorage.setItem(comparisonKey, JSON.stringify([...checked])); } catch {}
        syncPreviews();
      });
      const caption = element("span");
      caption.append(element("strong", name), element("small", detail));
      label.append(input, caption);
      const apply = element("button", active === id ? "使用中" : "应用");
      apply.type = "button";
      apply.disabled = active === id;
      apply.setAttribute("aria-label", active === id ? `正在使用 ${name}` : `应用 ${name}`);
      apply.addEventListener("click", () => {
        usePreset(id);
        sync();
        announce(`已应用「${name}」，关闭编辑器后生效`);
      });
      row.append(label, apply);
      choiceList.append(row);
    }
    syncPreviews();
  }

  function syncPreviews() {
    if (!visible) return;
    play.disabled = ![...checked].some((id) => id !== "native");
    for (const tile of [...previews.children]) {
      if (!checked.has(tile.dataset.preset)) tile.remove();
    }
    for (const { id, name } of presets) {
      if (!checked.has(id) || [...previews.children].some((tile) => tile.dataset.preset === id)) continue;
      const tile = element("div", "", "cursor-preview");
      tile.dataset.preset = id;
      if (id === "native") {
        tile.append(element("span", "↖", "cursor-native-preview"));
      } else {
        const frame = element("iframe");
        frame.title = name + "预览";
        frame.src = `/_assets/cursors/preview.html?cursor-preview=${id}`;
        tile.append(frame);
      }
      tile.append(element("p", name));
      previews.append(tile);
    }

  }

  return {
    show(open) {
      if (visible === open) return;
      visible = open;
      if (open) sync();
      else previews.replaceChildren();
    },
  };
}
