// 在样式表解析前应用已保存的外观。覆盖层始终由被识别窗口决定明暗。
(() => {
  const root = document.documentElement;
  if (new URLSearchParams(location.search).get("window") === "overlay") {
    root.dataset.overlay = "";
    return;
  }
  let mode = "system";
  try {
    const saved = localStorage.getItem("applingo.appearance");
    if (saved === "dark" || saved === "light") mode = saved;
  } catch {
    // 禁用本地存储时仍可跟随系统。
  }
  root.dataset.appearance = mode;
  root.dataset.theme = mode === "system"
    ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : mode;
})();
