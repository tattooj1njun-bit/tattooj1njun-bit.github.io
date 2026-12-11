export const presets = [
  { id: "liquid-silver", name: "液态银", detail: "随速度拉伸，轻微拖尾", engine: "metaballs" },
  { id: "large-idle", name: "大号流光", detail: "静止时也有银滴流动", engine: "metaballs" },
  { id: "diagonal", name: "斜向镂空", detail: "斜向银体与分离的小银滴", engine: "metaballs" },
  { id: "diagonal-long-drops", name: "斜向镂空 · 长水珠", detail: "水珠范围约为主体长度的 1.5～2 倍", engine: "metaballs" },
  { id: "diagonal-falling-drops", name: "斜向镂空 · 下坠水珠", detail: "银滴抛落，逐步缩小、变稀并消退", engine: "metaballs" },
  { id: "diagonal-joined-drops", name: "斜向镂空 · 连流落珠", detail: "本体延伸成细颈，末端聚成银滴后下坠", engine: "metaballs" },
  { id: "diagonal-long", name: "斜向镂空 · 长尾尝试", detail: "主体更小，尾流连续渐细", engine: "metaballs" },
  { id: "diagonal-smooth", name: "斜向镂空 · 连续渐缩", detail: "主体到尾端一起形变，逐段收细", engine: "metaballs" },
  { id: "diagonal-film", name: "银膜拖痕", detail: "移动时摊开成薄银膜，弧形边缘逐渐淡出", engine: "metaballs" },
  { id: "round-film", name: "圆润银膜", detail: "圆钝主体，短而宽的湿润拖痕", engine: "metaballs" },
  { id: "meteor", name: "原图轮廓 · 流星", detail: "固定轮廓，散落银色流星", engine: "meteor" },
  { id: "reverse-flow", name: "反向金属流", detail: "轻变形，尾流随方向与速度变化", engine: "flow" },
  { id: "whole-body", name: "全体形变 · 连续银流", detail: "大幅弯折，连成一股尾流", engine: "flow" },
  { id: "small-drop", name: "小号银流 · 水珠", detail: "更小、更强形变，末端凝成水珠", engine: "flow" },
  { id: "fluid-metal", name: "流体银 · GlowCursor", detail: "连续流场、银色反光和自然回卷", engine: "fluid-metal" },
  { id: "compact-fluid-ripple", name: "小号流体银 · 点击电纹", detail: "细银流，点击时扩散银白电纹", engine: "fluid-metal" },
  { id: "gold-coin", name: "金币 · 清亮尾光", detail: "更亮的光芯和柔和淡出的边缘", engine: "fluid-metal" },
  { id: "gold-coin-white-edge", name: "金币 · 白边黄芯", detail: "亮黄光芯向两侧过渡为白色", engine: "fluid-metal" },
  { id: "gold-coin-glow", name: "金币 · 柔光尾迹", detail: "暖黄边缘和柔白亮芯", engine: "fluid-metal" },
  { id: "gold-coin-lemon", name: "金币 · 柠檬黄尾光", detail: "金币与黑夜版共用流体拖尾", engine: "fluid-metal" },
  { id: "gold-coin-warm", name: "金币 · 金色尾光", detail: "网页亮黄色的流体拖尾", engine: "fluid-metal" },
  { id: "gold-coin-path", name: "金币 · 轨迹光尾", detail: "沿指针轨迹渐细、淡出", engine: "meteor" },
  { id: "gold-coin-liquid", name: "金币 · 液态金属", detail: "静止为金币，移动时呈液态金属", engine: "metaballs" },
  { id: "native", name: "系统指针", detail: "使用系统默认光标", engine: null },
];
export const defaultPreset = "compact-fluid-ripple";
export const preferenceKey = "portfolio.cursor.preset";
export const dayPreferenceKey = "portfolio.cursor.preset.day";
export const changeEvent = "portfolio:cursor";

export function getPreset(id) {
  return presets.find((item) => item.id === id) ?? presets.find((item) => item.id === defaultPreset);
}

function isDayVersion() {
  return location.pathname.replace(/\/$/, "") === "/creative-home" ||
    Boolean(document.querySelector("#main .has-alternate-hero"));
}

const inMemory = new Map();
export function activePreset() {
  const day = isDayVersion();
  const key = day ? dayPreferenceKey : preferenceKey;
  const fallback = day ? "gold-coin" : defaultPreset;
  try { return getPreset(inMemory.get(key) ?? localStorage.getItem(key) ?? fallback).id; }
  catch { return inMemory.get(key) ?? fallback; }
}

export function usePreset(id) {
  const key = isDayVersion() ? dayPreferenceKey : preferenceKey;
  const selected = getPreset(id).id;
  inMemory.set(key, selected);
  try { localStorage.setItem(key, selected); } catch {}
  window.dispatchEvent(new CustomEvent(changeEvent, { detail: selected }));
  return selected;
}
