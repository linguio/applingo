// Apply saved UI locale and theme before first paint. Overlay tone follows the target window.
(() => {
  const root = document.documentElement;
  let appearance = "system";
  let locale = "en";
  try {
    const savedTheme = localStorage.getItem("applingo.appearance");
    if (savedTheme === "dark" || savedTheme === "light" || savedTheme === "system") {
      appearance = savedTheme;
    }
    const savedLocale = localStorage.getItem("applingo.locale");
    if (savedLocale === "en" || savedLocale === "zh-CN") {
      locale = savedLocale;
    }
  } catch {
    // Keep defaults if localStorage is unavailable.
  }

  root.dataset.locale = locale;
  root.lang = locale;

  if (new URLSearchParams(location.search).get("window") === "overlay") {
    root.dataset.overlay = "";
    return;
  }

  root.dataset.appearance = appearance;
  root.dataset.theme =
    appearance === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : appearance;
})();
