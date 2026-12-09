/* Home intro story. The page holds one sticky screen while you scroll:
   1. your name slides apart and the arch photo opens into the first project card (Sonorium)
   2. Sentient XR slides up over it, 3. Illumina VR slides up on top.
   pager.js rests on each of those steps (sec.storyStops). Touch scrolls through freely.
   Reduced motion: no story, the hero is followed by a plain list of the cards (CSS fallback). */
(() => {
  const sec = document.querySelector(".story");
  if (!sec) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stage = sec.querySelector(".story-stage");
  const home = sec.querySelector(".home");
  const fig = home.querySelector(".hero-photo");
  const names = [...home.querySelectorAll("h1 span")];
  const fades = [home.querySelector(".tagline"), home.querySelector(".actions")];
  const cards = [...sec.querySelectorAll(".scard")];
  const inner0 = cards[0].querySelector(".scard-in");
  const portal = sec.querySelector(".story-portal");
  const foot = sec.querySelector(".story-foot");
  const anchor = sec.querySelector(".story-anchor");
  const navLinks = [...document.querySelectorAll(".nav-links a[data-section]")];
  const workLink = navLinks.find((l) => l.dataset.section === "work");

  const P = [0, 0.36, 0.68, 1];          // resting points: hero, card 1, card 2, card 3
  const cl = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => t * t * (3 - 2 * t);   // soft start and soft finish
  const lerp = (a, b, t) => a + (b - a) * t;
  let live = false, D = 1, vh = 1, top = 0, fr, cr, rad0, raf = 0;

  const radius = (v, w, h) => {
    const [a, b = a] = v.split(" ");
    const px = (s, ref) => (s.endsWith("%") ? (parseFloat(s) / 100) * ref : parseFloat(s) || 0);
    return [px(a, w), px(b, h)];
  };

  function reset() {
    [...names, ...fades, portal, foot, ...cards, inner0].forEach((el) => el && el.removeAttribute("style"));
  }

  function measure() {
    const want = !reduce.matches;
    if (want !== live) { live = want; sec.classList.toggle("is-live", live); if (!live) reset(); }
    if (!live) return;
    vh = stage.offsetHeight;
    D = Math.max(sec.offsetHeight - vh, 1);
    top = sec.getBoundingClientRect().top + window.scrollY;
    fr = { x: fig.offsetLeft + home.offsetLeft, y: fig.offsetTop + home.offsetTop, w: fig.offsetWidth, h: fig.offsetHeight };
    const c = cards[0];
    cr = { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight };
    const cs = getComputedStyle(fig);
    rad0 = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((k) => radius(cs["border" + k + "Radius"], fr.w, fr.h));
    anchor.style.top = Math.round(P[1] * D) + "px";
    update();
  }

  function update() {
    raf = 0;
    if (!live) return;
    const p = cl((window.scrollY - top) / D);
    const a = cl(p / P[1]), f = ease(a);
    const b = ease(cl((p - P[1]) / (P[2] - P[1])));
    const c = ease(cl((p - P[2]) / (P[3] - P[2])));

    // 1. the name parts, the tagline and buttons fade
    names[0].style.transform = `translate3d(${(-f * 60).toFixed(2)}vw,0,0)`;
    names[1].style.transform = `translate3d(${(f * 60).toFixed(2)}vw,0,0)`;
    names.forEach((n) => (n.style.opacity = cl(1 - a * 2.2).toFixed(3)));
    fades.forEach((el) => {      // untouched at the very top, so the page-load reveal still plays
      el.style.opacity = a > 0 ? cl(1 - a * 2.5).toFixed(3) : "";
      el.style.visibility = a > 0.4 ? "hidden" : "";
      el.style.transition = a > 0 ? "none" : "";
    });

    // the photo grows from the arch into the card's frame
    const x = lerp(fr.x, cr.x, f), y = lerp(fr.y, cr.y, f), w = lerp(fr.w, cr.w, f), h = lerp(fr.h, cr.h, f);
    const rs = rad0.map((q) => lerp(q[0], 20, f).toFixed(1) + "px").join(" ") + " / " + rad0.map((q) => lerp(q[1], 20, f).toFixed(1) + "px").join(" ");
    const ps = portal.style;
    ps.left = x.toFixed(1) + "px"; ps.top = y.toFixed(1) + "px"; ps.width = w.toFixed(1) + "px"; ps.height = h.toFixed(1) + "px";
    ps.borderRadius = rs;
    ps.opacity = (1 - cl((a - 0.55) / 0.35)).toFixed(3);
    const it = Math.max(0, y - cr.y), ir = Math.max(0, cr.x + cr.w - x - w), ib = Math.max(0, cr.y + cr.h - y - h), il = Math.max(0, x - cr.x);
    cards[0].style.clipPath = a >= 1 ? "none" : `inset(${it.toFixed(1)}px ${ir.toFixed(1)}px ${ib.toFixed(1)}px ${il.toFixed(1)}px round ${rs})`;
    inner0.style.opacity = cl((a - 0.55) / 0.4).toFixed(3);
    cards[0].style.pointerEvents = a > 0.95 ? "" : "none";

    // 2 and 3. the next cards slide up and stack; the ones underneath tuck back and dim
    const off = vh - cr.y + 40;
    cards[0].style.transform = `scale(${(1 - 0.05 * b - 0.05 * c).toFixed(4)})`;
    cards[0].style.setProperty("--dim", (0.3 * b + 0.15 * c).toFixed(3));
    cards[1].style.transform = `translate3d(0,${((1 - b) * off + 14).toFixed(1)}px,0) scale(${(1 - 0.05 * c).toFixed(4)})`;
    cards[1].style.setProperty("--dim", (0.3 * c).toFixed(3));
    cards[2].style.transform = `translate3d(0,${((1 - c) * off + 28).toFixed(1)}px,0)`;
    cards[1].style.visibility = b > 0 ? "" : "hidden";
    cards[2].style.visibility = c > 0 ? "" : "hidden";

    foot.style.opacity = cl((a - 0.7) / 0.3).toFixed(3);
    foot.style.visibility = a > 0.7 ? "visible" : "hidden";

    if (workLink && window.scrollY < top + D + vh * 0.5) {        // nav: Work is current once the cards are showing
      navLinks.forEach((l) => {
        if (l === workLink && p >= 0.3) l.setAttribute("aria-current", "true");
        else l.removeAttribute("aria-current");
      });
    }
  }

  const stopsY = () => P.map((q) => Math.round(top + q * D));
  sec.storyStops = () => (live ? stopsY() : null);

  window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if (reduce.addEventListener) reduce.addEventListener("change", measure);

  // keyboard: tabbing to a card brings the story to that card
  cards.forEach((card, i) => card.addEventListener("focus", () => {
    if (!live) return;
    const y = stopsY()[i + 1];
    if (Math.abs(window.scrollY - y) > 4 && window.smoothScrollTo) window.smoothScrollTo(y, 1200);
  }));

  measure();
})();
