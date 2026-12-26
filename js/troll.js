/* One-time prank message. To remove: delete this file and its <script> line in index.html. */
(function () {
  "use strict";
  const TEXT = "نيوف حكم غبي", WAIT = 20000, LENGTH = 9000, KEY = "khomiegeem.troll1";
  setTimeout(() => {
    try {
      if (!window.Game || !Game.state || localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, "1");
      const d = document.createElement("div");
      d.id = "troll";
      d.lang = "ar"; d.dir = "rtl"; d.textContent = TEXT;
      d.style.cssText = "position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;" +
        "text-align:center;pointer-events:none;opacity:0;color:#fff3e2;font:400 min(17vw,34vh)/1.2 Lalezar,sans-serif;" +
        "text-shadow:0 0 30px #000,0 0 12px #000,0 4px 0 #000";
      document.body.appendChild(d);
      d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }],
        { duration: LENGTH, easing: "ease-in-out" }).onfinish = () => d.remove();
    } catch (e) { /* never interrupt the game */ }
  }, WAIT);
})();
