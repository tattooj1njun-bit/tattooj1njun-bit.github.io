let profile;
let resumeDrawer;

function buildResumeDrawer() {
  const drawer = document.createElement("div");
  drawer.className = "profile-resume-drawer";
  drawer.innerHTML = `
    <div class="profile-resume-fold">
      <a class="profile-resume-card" href="/resume">
        <span class="profile-resume-title">查看完整简历 <span aria-hidden="true">↗</span></span>
        <span class="profile-resume-footer" aria-hidden="true">RESUME</span>
      </a>
    </div>
  `;
  return drawer;
}

function buildProfile() {
  const card = document.createElement("section");
  card.className = "portfolio-profile";
  card.lang = "zh-CN";
  card.setAttribute("aria-labelledby", "portfolio-profile-name");
  card.innerHTML = `
    <div class="profile-binding" aria-hidden="true"></div>
    <div class="profile-index"><span class="profile-index-current">01</span><span>FRESH 2026</span></div>
    <header class="profile-label"><span aria-hidden="true">▪</span><span data-portfolio-text>ABOUT ME</span><span aria-hidden="true">▪</span></header>
    <div class="profile-photo">
      <img src="/_assets/profile/about-portrait.png" alt="金晓俊手持黑胶唱片">
    </div>
    <div class="profile-copy">
      <div class="profile-intro">
        <h2 id="portfolio-profile-name">金晓俊</h2>
        <p>累计参与 10+ 款产品设计，具备需求挖掘、业务分析、用户研究、设计落地及开发上线能力</p>
      </div>
      <div class="profile-disciplines">
        <p class="profile-discipline">意向岗位：AI产品设计 / AI交互设计 / UX设计 / UI设计 / AI产品经理</p>
      </div>
      <div class="profile-summary">
        <p class="profile-experience-title">5 段实习经历</p>
        <div class="profile-experience-row"><p>Muse AI | AI Native 交互设计师</p><p>2026.11-至今</p></div>
        <div class="profile-experience-row"><p>字节跳动 | 产品设计师</p><p>2026.06-2026.10</p></div>
        <div class="profile-experience-row"><p>京东 | UX设计师</p><p>2026.02-2026.05</p></div>
        <div class="profile-experience-row"><p>映宇宙集团 | UI设计师</p><p>2025.11-2026.02</p></div>
        <div class="profile-experience-row"><p>Funplus | UI设计师</p><p>2025.08-2025.11</p></div>
      </div>
    </div>
    <footer class="profile-index-footer"><span>01</span></footer>
    <footer class="profile-footer"><p>英国 BICC、新加坡 SGADC 设计奖项获得者</p><p>站酷榜单第七赞火600+</p></footer>
  `;
  const link = document.createElement("a");
  link.className = "profile-card-link";
  link.href = "/resume";
  link.setAttribute("aria-label", "查看完整简历");
  card.append(link);
  if ("IntersectionObserver" in window) {
    const experience = card.querySelector(".profile-summary");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .45) experience.classList.add("is-in-view");
      else if (!entry.isIntersecting) experience.classList.remove("is-in-view");
    }, { threshold: [0, .45] });
    observer.observe(experience);
  }
  return card;
}

function mountProfile() {
  const slot = document.querySelector("#main #about.framer-127qouy");
  if (!slot || profile?.parentElement === slot) return;
  profile ??= buildProfile();
  resumeDrawer ??= buildResumeDrawer();
  if (!document.getElementById("portfolio-profile-style")) {
    const style = document.createElement("link");
    style.id = "portfolio-profile-style";
    style.rel = "stylesheet";
    style.href = "/_assets/profile/profile.css";
    document.head.append(style);
  }
  slot.append(profile, resumeDrawer);
}

function startProfile() {
  mountProfile();
  const main = document.getElementById("main");
  if (main) new MutationObserver(mountProfile).observe(main, { childList: true, subtree: true });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startProfile, { once: true });
} else startProfile();
