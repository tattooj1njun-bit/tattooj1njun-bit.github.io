const simulatedDevice = window.frameElement?.hasAttribute("data-portfolio-device-preview");
export const compactDeviceQuery = matchMedia("(max-width: 600px), (max-width: 1366px) and (pointer: coarse)");
export const usesCompactDeviceLayout = () => simulatedDevice || compactDeviceQuery.matches;

function syncDeviceLayout() {
  document.documentElement.toggleAttribute("data-compact-locator", usesCompactDeviceLayout());
}

compactDeviceQuery.addEventListener("change", syncDeviceLayout);
syncDeviceLayout();
