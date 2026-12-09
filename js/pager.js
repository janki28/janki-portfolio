/* One gesture, one step (Home and About pages, mouse wheel / trackpad / keyboard).
   - Each scroll gesture glides to the next section (or back to the previous one).
   - A section taller than the screen is stepped through in screen-sized chunks first.
   - Inside the Experience section, each gesture moves the bee/firefly to the next role only,
     then on to the point where it flies away, then to the photos.
   Touch screens keep their normal swipe scrolling. Dragging the rose/owl still works freely. */
(() => {
  if (!window.smoothScrollTo) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const main = document.querySelector("main");
  if (!main) return;

  const NEAR = 6;           // px: "already here"
  const maxScroll = () => Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
  const absTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  // every place the page can rest, top to bottom
  function stops() {
    const vh = window.innerHeight, max = maxScroll(), out = [0];
    const sections = [...main.children].filter((el) => el.tagName === "SECTION");
    for (const sec of sections) {
      const top = absTop(sec), h = sec.offsetHeight;
      const xp = sec.querySelector("[data-xp]");
      const xs = xp && xp.xpStops ? xp.xpStops() : null;
      out.push(top);
      const ss = sec.storyStops ? sec.storyStops() : null;   // the Home intro: hero, then each project card
      if (ss) { ss.forEach((y) => out.push(y)); continue; }
      if (xs) {
        xs.roles.forEach((y) => { if (y > top + 40) out.push(y); });   // roles already in place at the section top need no extra stop
        out.push(xs.end);
      } else if (h > vh * 1.1) {
        const step = vh * 0.82;
        for (let y = top + step; y < top + h - vh - 40; y += step) out.push(y);
        out.push(top + h - vh);
      }
    }
    out.push(max);
    const clean = out.map((y) => Math.round(Math.min(Math.max(y, 0), max))).sort((a, b) => a - b);
    return clean.filter((y, i) => i === 0 || y - clean[i - 1] > 40);
  }

  // gesture tracking: one gesture = one step. A gesture ends after a short pause, or when a fresh swipe
  // starts (the wheel deltas jump up again instead of dying away like trackpad momentum does)
  const GAP = 120;
  let lastWheel = 0, lastAbs = 0, stepAt = 0, used = false;
  const busy = () => window.isSmoothScrolling();

  function go(dir) {
    const from = busy() ? window.smoothScrollTarget() : window.scrollY;   // already gliding: chain from where it is heading
    const list = stops();
    let to;
    if (dir > 0) to = list.find((s) => s > from + NEAR);
    else for (let i = list.length - 1; i >= 0; i--) if (list[i] < from - NEAR) { to = list[i]; break; }
    if (to === undefined) return;
    stepAt = performance.now();
    const d = Math.abs(to - window.scrollY);
    // inside the Home intro story: a slower, gentle in-and-out glide so each card change can be watched
    const story = main.querySelector(".story.is-live");
    const ss = story && story.storyStops ? story.storyStops() : null;
    if (ss && to <= ss[ss.length - 1] + NEAR && from >= ss[0] - NEAR) {
      window.smoothScrollTo(to, reduce.matches ? 0 : 1500, null, (t) => 0.5 - Math.cos(Math.PI * t) / 2);
      return;
    }
    window.smoothScrollTo(to, reduce.matches ? 0 : Math.min(950, Math.max(560, 420 + d * 0.28)));
  }

  // is the wheel inside something that scrolls on its own (a gallery strip, a dialog)?
  function ownScroller(el, dy) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) {
        if ((dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || (dy < 0 && el.scrollTop > 0)) return true;
      }
    }
    return false;
  }

  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.defaultPrevented) return;                          // pinch-zoom
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;                  // sideways swipes
    if (document.querySelector("dialog[open], .lightbox.is-open")) return;
    if (ownScroller(e.target, e.deltaY)) return;
    e.preventDefault();
    const now = performance.now(), abs = Math.abs(e.deltaY);
    const fresh = now - lastWheel > GAP || (abs > lastAbs * 1.8 && abs > 14 && now - stepAt > 320);
    lastWheel = now; lastAbs = abs;
    if (fresh) used = false;
    if (used || abs < 1) return;
    used = true;                        // the rest of this gesture (and its momentum) is spent on this one step
    go(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    let dir = 0;
    if (e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey)) dir = 1;
    else if (e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey)) dir = -1;
    else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      window.smoothScrollTo(e.key === "Home" ? 0 : maxScroll());
      return;
    }
    if (!dir) return;
    if (e.key === " " && t && t.closest && t.closest("a, button")) return;  // space presses a focused button
    e.preventDefault();
    if (!e.repeat || !busy()) go(dir);
  });

  // after dragging the rose/owl, the next wheel turn starts a fresh step
  window.addEventListener("scrollbar-release", () => { used = false; });
})();
