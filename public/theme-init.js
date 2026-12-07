/* 首屏主题与节日状态初始化。逻辑需与 src/App.vue、useThemePreset.ts、festival.ts 保持同步。 */
(function () {
  try {
    var savedTheme = localStorage.getItem("theme");
    var dark =
      savedTheme === "dark" ||
      (savedTheme !== "light" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  } catch (error) {}

  try {
    var savedPreset = localStorage.getItem("theme-preset");
    var apple =
      /iPad|iPhone|iPod|Macintosh|Mac OS X/.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var preset =
      savedPreset === "rice" ||
      savedPreset === "liquid-glass" ||
      savedPreset === "endfield" ||
      savedPreset === "void"
        ? savedPreset
        : apple
          ? "liquid-glass"
          : "rice";
    document.documentElement.classList.toggle(
      "theme-liquid-glass",
      preset === "liquid-glass",
    );
    document.documentElement.classList.toggle("theme-endfield", preset === "endfield");
    document.documentElement.classList.toggle("theme-void", preset === "void");
  } catch (error) {}

  try {
    var now = new Date();
    var laborDay =
      (now.getMonth() === 4 && now.getDate() >= 1 && now.getDate() <= 5) ||
      new URLSearchParams(window.location.search).get("egg") === "cn_labor_day";
    document.documentElement.classList.toggle("egg-labor-day", laborDay);
  } catch (error) {}

  try {
    if (new URLSearchParams(window.location.search).get("egg") === "cn_mid_autumn") {
      document.documentElement.classList.add("egg-mid-autumn");
    }
  } catch (error) {}

  try {
    var birthday =
      (now.getMonth() === 9 && now.getDate() >= 1 && now.getDate() <= 7) ||
      new URLSearchParams(window.location.search).get("egg") === "cn_birthday";
    document.documentElement.classList.toggle("egg-cn-birthday", birthday);
  } catch (error) {}
})();
