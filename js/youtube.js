/* YouTube videos: show the video's own thumbnail with a play button (a "preview"), and only load
   YouTube's player when someone clicks it. This keeps pages fast and avoids YouTube's
   "Error 153" screen, which appears when the player can't see which site it is on
   (always the case when a page is opened straight from your computer as file://).
   Opened from a file, the button opens the video on YouTube instead. */
(() => {
  document.querySelectorAll(".yt[data-yt]").forEach((box) => {
    const id = box.dataset.yt;
    const btn = box.querySelector(".yt-play");
    if (!btn) return;
    // not every video has a full-size thumbnail; YouTube then sends a tiny 120px stand-in, so swap to the standard one
    const img = btn.querySelector("img");
    const check = () => { if (img.naturalWidth && img.naturalWidth <= 120 && img.dataset.fallback) img.src = img.dataset.fallback; };
    if (img) { img.complete ? check() : img.addEventListener("load", check, { once: true }); }
    btn.addEventListener("click", () => {
      if (location.protocol === "file:") {
        window.open("https://www.youtube.com/watch?v=" + id, "_blank", "noopener");
        return;
      }
      const f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&autoplay=1&playsinline=1";
      f.title = box.dataset.title || "Video";
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      box.replaceChildren(f);
      box.classList.add("is-playing");
    });
  });
})();
