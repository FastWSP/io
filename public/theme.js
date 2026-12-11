// Light or dark before the first paint: the visitor's stored choice (the same as the lab's), else the system's.
(function () {
  var s = null;
  try { s = localStorage.getItem("styk-theme"); } catch (e) {}
  document.documentElement.dataset.theme = s === "dark" || s === "light" ? s : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})();
