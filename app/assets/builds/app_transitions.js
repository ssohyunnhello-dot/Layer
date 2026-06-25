// app/javascript/app_transitions.ts
var initialized = false;
function initTransitions() {
  if (initialized) return;
  initialized = true;
  const style = document.createElement("style");
  style.textContent = `
    @keyframes appFadeIn {
      from { opacity: 0; transform: translateY(3px); }
      to { opacity: 1; transform: translateY(0); }
    }
    #app-content.app-entering {
      animation: appFadeIn 150ms ease-out forwards;
    }
  `;
  document.head.appendChild(style);
  document.addEventListener("turbo:load", () => {
    const content = document.getElementById("app-content");
    if (!content) return;
    content.classList.add("app-entering");
    setTimeout(() => content.classList.remove("app-entering"), 160);
    updateActiveTab();
  });
}
function updateActiveTab() {
  const tabs = document.querySelectorAll(".bottom-tab-item");
  if (!tabs.length) return;
  const currentPath = window.location.pathname;
  tabs.forEach((tab) => {
    const href = tab.getAttribute("href") || "";
    const isActive = currentPath === href || href !== "/main" && href !== "/" && currentPath.startsWith(href);
    tab.classList.toggle("active", isActive);
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTransitions);
} else {
  initTransitions();
}
export {
  initTransitions
};
//# sourceMappingURL=/assets/app_transitions.js.map
