import "./device-scrollbar.mjs";
import { bindHoverNavigation } from "./hero-hover-navigation.mjs";
import { renderFooterWordmark } from "./footer-wordmark.mjs";

const heroSelector = '[data-framer-name="Hero"]';
const welcome = document.createElement("img");
welcome.className = "keychain-welcome";
welcome.src = "/_assets/hero-welcome.png";
welcome.alt = "";
welcome.width = 1619;
welcome.height = 427;
welcome.draggable = false;

const assembly = document.createElement("div");
assembly.className = "keychain-motion";
assembly.innerHTML = `
  <div class="keychain-rig" aria-hidden="true">
    <div class="keychain-metal"></div>
    <div class="keychain-group keychain-group-left"><div class="keychain-swing"><i></i></div></div>
    <div class="keychain-group keychain-group-center"><div class="keychain-swing"><i></i><span class="keychain-photo"></span><span class="keychain-star keychain-star-badge"></span></div></div>
    <div class="keychain-group keychain-group-right"><div class="keychain-swing"><i></i><span class="keychain-jd">京东</span></div></div>
    <div class="keychain-stars"><span class="keychain-star keychain-star-buckle"></span></div>
  </div>
  <div class="keychain-hit keychain-hit-left" data-group="left"></div>
  <div class="keychain-hit keychain-hit-center" data-group="center"></div>
  <div class="keychain-hit keychain-hit-right" data-group="right"></div>
`;

const touchFeedback = new WeakMap();
function bindKeychainMotion(keychain) {
  for (const hit of keychain.querySelectorAll(".keychain-hit")) {
    const group = keychain.querySelector(`.keychain-group-${hit.dataset.group}`);
    hit.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") group.classList.add("is-engaged");
    });
    hit.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") group.classList.remove("is-engaged");
    });
    hit.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") return;
      group.classList.add("is-engaged");
      clearTimeout(touchFeedback.get(group));
      touchFeedback.set(group, setTimeout(() => group.classList.remove("is-engaged"), 440));
    });
  }
}

const footerAssembly = assembly.cloneNode(true);

const keychainDestinations = {
  left: ["#work-1", "是否查看 bytedance 产品设计作品？"],
  center: ["#about", "查看关于我"],
  right: ["#work-3", "是否查看京东交互作品？"],
};

const keychainLinks = Array.from(assembly.querySelectorAll(".keychain-hit"), (hit) => {
  const [href, label] = keychainDestinations[hit.dataset.group];
  const link = document.createElement("a");
  link.className = hit.className;
  link.dataset.group = hit.dataset.group;
  link.href = href;
  link.setAttribute("aria-label", label);
  hit.replaceWith(link);
  return link;
});
const stopKeychainCountdown = bindHoverNavigation(keychainLinks);
bindKeychainMotion(assembly);

const heroCopy = document.createElement("div");
heroCopy.className = "portfolio-hero-copy";
heroCopy.innerHTML = `
  <div class="portfolio-hero-caption">
    <p>AI产品设计 / UX设计 / UI设计 / 交互设计 / AI产品经理</p>
  </div>
  <div class="portfolio-hero-caption">
    <p>具备需求发掘、业务分析、用户研究、设计落地、开发上线全流程能力</p>
  </div>
`;

const captionMotion = matchMedia("(prefers-reduced-motion: reduce)");
const rollingCharacter = /[A-Za-z0-9\p{Script=Han}]/u;

function rollingText(source, pool, progress) {
  const settled = Math.floor(source.length * progress);
  return source.map((char, index) => {
    if (index < settled || !rollingCharacter.test(char)) return char;
    return pool[Math.floor(Math.random() * pool.length)];
  }).join("");
}

const captionControls = Array.from(heroCopy.children, (caption) => {
  const label = caption.querySelector("p");
  const overlay = document.createElement("span");
  overlay.setAttribute("aria-hidden", "true");
  caption.append(overlay);
  let frame = 0;
  let visible = false;
  let pending = true;
  let lastText = label.textContent;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    caption.classList.remove("is-scrambling");
    overlay.textContent = "";
  }

  function update() {
    const currentText = label.textContent;
    if (lastText !== currentText) {
      lastText = currentText;
      pending = true;
      stop();
    }
    const editing = caption.closest("#main[data-portfolio-editing]");
    if (editing || !visible || label.hasAttribute("data-portfolio-hidden")) {
      if (frame) pending = true;
      stop();
      return;
    }
    if (!pending || !heroCopy.classList.contains("is-ready") || captionMotion.matches) return;
    pending = false;

    const source = Array.from(currentText);
    const han = source.filter((character) => /\p{Script=Han}/u.test(character));
    const alphabet = "abcdefghijklmnopqrstuvwxyz";
    const start = performance.now();
    let lastStep = -1;

    function animate(now) {
      const elapsed = now - start;
      if (!caption.isConnected || label.textContent !== currentText || captionMotion.matches) {
        stop();
        return;
      }
      const step = Math.floor(Math.max(0, elapsed - 100) / 50);
      const settled = Math.floor(step * 5 / 6);
      if (settled >= source.length) {
        stop();
        return;
      }
      if (step !== lastStep) {
        overlay.textContent = source.map((character, index) => {
          if (index < settled || !rollingCharacter.test(character)) return character;
          const pool = /\p{Script=Han}/u.test(character) ? han : alphabet;
          return pool[Math.floor(Math.random() * pool.length)];
        }).join("");
        lastStep = step;
        caption.classList.add("is-scrambling");
      }
      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
  }

  const textObserver = new MutationObserver(update);
  textObserver.observe(label, { childList: true, characterData: true, subtree: true,
    attributes: true, attributeFilter: ["data-portfolio-hidden"] });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && frame) pending = true;
      visible = entry.isIntersecting;
      update();
    }).observe(caption);
  } else {
    visible = true;
  }
  function replay() {
    stop();
    pending = true;
    update();
  }

  return { update, replay };
});

function prepareHeroCopy() {
  heroCopy.classList.remove("is-ready");
  if (!document.documentElement.hasAttribute("data-portfolio-editor-ready") &&
      (document.readyState === "loading" || document.getElementById("portfolio-editor"))) return;
  // Let the editor apply saved changes to replacements inserted by Framer.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!heroCopy.isConnected) return;
    heroCopy.classList.add("is-ready");
    captionControls.forEach(({ update }) => update());
  }));
}

new MutationObserver(prepareHeroCopy).observe(document.documentElement, {
  attributes: true, attributeFilter: ["data-portfolio-editor-ready"],
});

const footerContacts = [
  ["Email", "2490462135@qq.com", "邮箱已复制，快去联系吧～他会在看见的第一时间回复"],
  ["Tel", "18508331610", "电话已复制，快去联系吧～如果未拨通请多打几个试试～"],
  ["WeChat", "baichiart", "微信号已复制，快去微信添加吧～"],
];

let contactToast;
let contactToastTimer;
let latestContact = 0;

function showContactToast(message) {
  if (!contactToast) {
    contactToast = document.createElement("div");
    contactToast.className = "portfolio-contact-toast";
    contactToast.setAttribute("role", "status");
    document.body.append(contactToast);
  }
  clearTimeout(contactToastTimer);
  contactToast.textContent = message;
  contactToast.classList.add("is-visible");
  contactToastTimer = setTimeout(() => contactToast.classList.remove("is-visible"), 5500);
}

async function copyContact(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const active = document.activeElement;
    const input = document.createElement("textarea");
    input.value = value;
    input.readOnly = true;
    input.style.cssText = "position:fixed;left:0;top:0;opacity:0";
    document.body.append(input);
    try {
      input.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      input.remove();
      active?.focus({ preventScroll: true });
    }
  }
}

function createContactReveal(button, label, finalLabel) {
  const text = document.createElement("span");
  text.textContent = label;
  const overlay = document.createElement("span");
  overlay.className = "portfolio-contact-roll";
  overlay.setAttribute("aria-hidden", "true");
  button.append(text, overlay);
  let revealed = false;
  let frame = 0;

  return function reveal(replay = false) {
    if (revealed && !replay) return;
    cancelAnimationFrame(frame);
    button.classList.remove("is-rolling");
    revealed = true;
    text.textContent = finalLabel;
    if (captionMotion.matches) return;
    const source = Array.from(finalLabel);
    const pool = source.filter((char) => rollingCharacter.test(char));
    const start = performance.now();
    let lastTick = -Infinity;
    button.classList.add("is-rolling");
    overlay.textContent = rollingText(source, pool, 0);
    function tick(now) {
      const elapsed = now - start;
      if (elapsed >= 850 || captionMotion.matches || !button.isConnected) {
        button.classList.remove("is-rolling");
        overlay.textContent = "";
        return;
      }
      if (now - lastTick >= 36) {
        overlay.textContent = rollingText(source, pool, elapsed / 850);
        lastTick = now;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
}

function buildFooterContacts() {
  const nav = document.createElement("nav");
  nav.className = "portfolio-footer-contacts";
  nav.setAttribute("aria-label", "联系方式");
  const reveals = [];
  for (const [label, value, message] of footerContacts) {
    const button = document.createElement("button");
    button.type = "button";
    const reveal = createContactReveal(button, label, `${label}：${value}`);
    reveals.push(reveal);
    button.addEventListener("click", async () => {
      reveal();
      const request = ++latestContact;
      const copied = await copyContact(value);
      if (request === latestContact) showContactToast(copied ? message : `复制未成功，请手动复制：${value}`);
    });
    nav.append(button);
  }
  const social = document.createElement("div");
  social.className = "portfolio-social";
  const xiaohongshu = document.createElement("button");
  xiaohongshu.type = "button";
  reveals.push(createContactReveal(xiaohongshu, "访问小红书主页", "访问小红书主页"));
  xiaohongshu.setAttribute("aria-expanded", "false");

  const confirm = document.createElement("a");
  confirm.className = "portfolio-social-confirm";
  confirm.href = "https://xhslink.com/o/2W37yFRTD87";
  confirm.target = "_blank";
  confirm.rel = "noopener noreferrer";
  confirm.textContent = "是否跳转至小红书？";
  confirm.hidden = true;

  function dismiss() {
    confirm.hidden = true;
    xiaohongshu.setAttribute("aria-expanded", "false");
  }
  xiaohongshu.addEventListener("click", () => {
    if (!confirm.hidden) {
      confirm.click();
      return;
    }
    confirm.hidden = false;
    xiaohongshu.setAttribute("aria-expanded", "true");
  });
  confirm.addEventListener("click", () => {
    dismiss();
    xiaohongshu.focus({ preventScroll: true });
  });
  social.addEventListener("focusout", (event) => {
    if (!social.contains(event.relatedTarget)) dismiss();
  });
  social.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || confirm.hidden) return;
    event.preventDefault();
    xiaohongshu.focus({ preventScroll: true });
    dismiss();
  });
  social.append(xiaohongshu, confirm);
  nav.append(social);
  const revealAll = () => reveals.forEach((reveal) => reveal(true));
  if ("IntersectionObserver" in window) {
    let played = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) played = false;
        if (entry.intersectionRatio < 1 || played) continue;
        played = true;
        revealAll();
      }
    }, { threshold: [0, 1], rootMargin: "0px 0px -16px 0px" });
    observer.observe(nav);
  } else {
    requestAnimationFrame(revealAll);
  }
  return nav;
}

function mountFooter() {
  for (const footer of document.querySelectorAll("#footer ~ * .framer-egxgh1")) {
    const top = footer.querySelector(":scope > .framer-13vtovk");
    const bottom = footer.querySelector(":scope > .framer-rg16bn");
    const wordmark = bottom?.querySelector(":scope > .framer-84a665");
    if (!top || !bottom || !wordmark) continue;
    if (footer.querySelector(":scope > .keychain-motion-white") &&
        top.querySelector(":scope > .portfolio-footer-copy") &&
        bottom.querySelector(":scope > .portfolio-footer-contacts") &&
        bottom.querySelector(":scope > .portfolio-footer-wordmark")) continue;

    // Framer can reuse the same footer DOM while swapping breakpoint classes.
    footer.querySelector(":scope > .keychain-motion-white")?.remove();
    top.querySelector(":scope > .portfolio-footer-copy")?.remove();
    bottom.querySelector(":scope > .portfolio-footer-contacts")?.remove();
    bottom.querySelector(":scope > .portfolio-footer-wordmark")?.remove();

    const copy = document.createElement("div");
    copy.className = "portfolio-footer-copy";
    const roles = document.createElement("p");
    roles.textContent = "AI产品设计 / UX设计 / UI设计 / 交互设计 / AI产品经理";
    const skills = document.createElement("p");
    skills.textContent = "具备需求发掘、业务分析、用户研究、设计落地、开发上线全流程能力";
    copy.append(roles, skills);
    top.append(copy);

    const keychain = footerAssembly.cloneNode(true);
    keychain.classList.add("keychain-motion-white");
    keychain.removeAttribute("aria-hidden");
    keychain.setAttribute("role", "img");
    keychain.setAttribute("aria-label", "白模钥匙扣");
    bindKeychainMotion(keychain);
    footer.insertBefore(keychain, bottom);

    const title = document.createElement("p");
    title.className = "portfolio-footer-wordmark";
    renderFooterWordmark(title, "全栈设计师 金晓俊 WORKS");
    wordmark.before(buildFooterContacts());
    wordmark.after(title);
    const credits = bottom.querySelector(".framer-9o4ahr");
    for (const label of credits?.querySelectorAll("p") ?? []) {
      const original = label.textContent.trim();
      if (original.startsWith("© 2025 WILDY RIFTIAN")) label.textContent = "© 2026 JINXIAOJUN FRESH";
      if (original === "SURD.STUDIO") label.textContent = "金晓俊";
    }
    const oldCreditLink = credits?.querySelector('a[href="https://surd.studio"]');
    oldCreditLink?.removeAttribute("href");
    oldCreditLink?.removeAttribute("tabindex");
    footer.setAttribute("data-portfolio-footer", "");
  }
}

const siteNav = document.createElement("nav");
siteNav.className = "portfolio-top-nav";
siteNav.setAttribute("aria-label", "主导航");
siteNav.innerHTML = `
  <p class="portfolio-top-name">© Xiaojun Jin — Design Portfolio</p>
  <a href="#home">HOME</a>
  <a href="/resume">ABOUT ME</a>
  <a href="#work-1">WORKS</a>
  <a href="#footer">CONTACT ME</a>
`;

for (const link of siteNav.querySelectorAll("a")) {
  const label = link.textContent;
  const face = document.createElement("span");
  face.className = "portfolio-nav-label";
  const front = document.createElement("span");
  const hover = document.createElement("span");
  for (const layer of [front, hover]) {
    if (label.endsWith(" ME")) {
      const suffix = document.createElement("span");
      suffix.className = "portfolio-nav-desktop-suffix";
      suffix.textContent = " ME";
      layer.append(label.slice(0, -3), suffix);
    } else {
      layer.textContent = label;
    }
  }
  hover.setAttribute("aria-hidden", "true");
  face.append(front, hover);
  link.replaceChildren(face);
}

const navRoot = document.documentElement;
let lastScroll = Math.max(0, window.scrollY);
let direction = 0;
let distance = 0;
function updateTopNav() {
  const top = Math.max(0, window.scrollY);
  const delta = top - lastScroll;
  lastScroll = top;
  const works = document.querySelector(".portfolio-works");
  const bounds = works?.getBoundingClientRect();
  const headerHeight = siteNav.offsetHeight;
  const tabsReachedTop = bounds && bounds.top <= headerHeight && bounds.bottom > headerHeight;
  if (!tabsReachedTop || siteNav.querySelector(":focus-visible")) {
    navRoot.classList.remove("portfolio-top-nav-hidden");
    distance = 0;
    return;
  }
  if (!delta) return;
  const nextDirection = Math.sign(delta);
  if (direction !== nextDirection) distance = 0;
  direction = nextDirection;
  distance += Math.abs(delta);
  if (distance >= 12) navRoot.classList.toggle("portfolio-top-nav-hidden", direction > 0);
}
window.addEventListener("scroll", updateTopNav, { passive: true });
siteNav.addEventListener("focusin", (event) => {
  if (!event.target.matches(":focus-visible")) return;
  navRoot.classList.remove("portfolio-top-nav-hidden");
  distance = 0;
});

siteNav.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const hash = link.hash;
  const destination = hash === "#footer"
    ? Array.from(document.querySelectorAll("#main .portfolio-footer-contacts")).find((nav) => {
      const { width, height } = nav.getBoundingClientRect();
      return width > 0 && height > 0 && getComputedStyle(nav).visibility !== "hidden";
    }) ?? document.getElementById("footer")
    : document.getElementById(hash.slice(1));
  if (!destination && hash !== "#home") return;
  event.preventDefault();
  if (location.hash !== hash) history.pushState(null, "", hash);
  const behavior = captionMotion.matches ? "instant" : "smooth";
  if (hash === "#home") window.scrollTo({ top: 0, behavior });
  else if (hash === "#footer") {
    const { top, height } = destination.getBoundingClientRect();
    const offset = Math.max(siteNav.offsetHeight, (window.innerHeight - height) / 2);
    window.scrollTo({ top: window.scrollY + top - offset, behavior });
  } else destination.scrollIntoView({ behavior, block: "start" });
});

let alternateHero;
let alternateHeroActive = false;

window.addEventListener("portfolio:alternate-hero", (event) => {
  const hero = document.querySelector(heroSelector);
  if (!hero) return;
  event.preventDefault();
  alternateHeroActive = event.detail;
  if (alternateHeroActive && !alternateHero) {
    alternateHero = document.createElement("iframe");
    alternateHero.className = "portfolio-alternate-hero";
    alternateHero.title = "文件夹版创意首页";
    alternateHero.setAttribute("scrolling", "no");
    alternateHero.src = "/creative-home";
  }
  stopKeychainCountdown();
  mountAlternateHero(hero);
  captionControls.forEach(({ replay }) => replay());
  if (location.hash && location.hash !== "#home") history.replaceState(null, "", "#home");
  window.scrollTo({ top: 0, behavior: captionMotion.matches ? "instant" : "smooth" });
});

function mountAlternateHero(hero) {
  hero.classList.toggle("has-alternate-hero", alternateHeroActive);
  if (!alternateHero) return;
  alternateHero.hidden = !alternateHeroActive;
  if (alternateHero.parentElement !== hero) hero.append(alternateHero);
}

function mount() {
  const hero = document.querySelector(heroSelector);
  if (hero && assembly.parentElement !== hero) {
    hero.id ||= "home";
    const stylesheet = "/_assets/hero-keychain.css";
    if (!document.querySelector(`link[href="${stylesheet}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = stylesheet;
      document.head.append(link);
    }
    hero.append(welcome, assembly, heroCopy);
    prepareHeroCopy();
  }
  if (hero) {
    document.title = "© Xiaojun Jin — Career Portfolio";
    mountAlternateHero(hero);
  }
  const home = hero?.closest(".framer-GMPNX");
  if (home && siteNav.parentElement !== home) home.prepend(siteNav);
  mountFooter();
}

mount();
const main = document.querySelector("#main");
if (main) {
  new MutationObserver(mount).observe(main, { childList: true, subtree: true });
  new MutationObserver(() => captionControls.forEach(({ update }) => update())).observe(main, {
    attributes: true, attributeFilter: ["data-portfolio-editing"],
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", prepareHeroCopy, { once: true });
}
