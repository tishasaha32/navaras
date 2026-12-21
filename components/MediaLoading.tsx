/**
 * Gives pictures a placeholder while they load: a blurred preview of the picture, in its own shape,
 * under a soft sweeping light (--shimmer and --skel in app/globals.css).
 *
 * It runs as a plain script at the top of <body>, before the page's HTML has finished arriving and
 * long before React starts, so pictures have their placeholder from the very first paint. It never
 * touches the <img> tags themselves (React would see that as a mismatch): each waiting picture gets a
 * small style rule matched by its address, removed again once the picture arrives.
 */
function watch() {
  /** Decoration (patterns, dividers, the logo) loads on its own without a placeholder. */
  const SKIP = ".mandala, .divider, header img, footer img, [aria-hidden='true']";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pending = new Map<string, HTMLStyleElement>();

  const forget = (src: string) => {
    pending.get(src)?.remove();
    pending.delete(src);
  };

  const rule = (src: string, body: string) => {
    let el = pending.get(src);
    if (!el) {
      el = document.createElement("style");
      pending.set(src, el);
      document.head.append(el);
    }
    el.textContent = `img[src="${CSS.escape(src)}"]{${body}}`;
  };

  /** The 32px copy, blurred inside an SVG (as next/image does), so it reads as soft rather than blocky. */
  const blurred = async (tiny: string) => {
    const blob = await (await fetch(tiny)).blob();
    const data = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsDataURL(blob);
    });
    const bitmap = await createImageBitmap(blob);
    const { width: w, height: h } = bitmap;
    bitmap.close();
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>` +
      `<filter id='b' color-interpolation-filters='sRGB'><feGaussianBlur stdDeviation='0.9'/>` +
      `<feComponentTransfer><feFuncA type='discrete' tableValues='1 1'/></feComponentTransfer></filter>` +
      `<image width='100%' height='100%' preserveAspectRatio='none' filter='url(%23b)' href='${data}'/></svg>`;
    return { url: `url("data:image/svg+xml;charset=utf-8,${svg.replace(/"/g, "'").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/#/g, "%23")}")`, w, h };
  };

  // Important, so a picture's own background can't hide it; the rule only lasts until the picture arrives.
  const base = `color:transparent;${calm ? "" : "animation:shimmer 1.6s linear infinite !important;"}`;
  const layers = (ph: string) => `background:var(--shimmer) 0 0/220% 100% no-repeat,${ph} center/cover no-repeat,var(--skel) !important;`;

  const mark = (img: HTMLImageElement) => {
    const src = img.getAttribute("src");
    if (!src || img.complete || pending.has(src) || img.matches(SKIP)) return;
    // At first: the plain frame with its light, and room for a lesson picture that has no size yet.
    rule(src, base + layers("none") + (img.closest(".rich") ? "width:100%;min-height:220px;" : ""));
    if (!src.includes("/_next/image?")) return;
    blurred(src.replace(/([?&])w=\d+/, "$1w=32"))
      .then(({ url, w, h }) => {
        if (!pending.has(src)) return;
        // Lesson pictures take the picture's own shape; the others already have theirs.
        const shape = img.closest(".rich") && !img.getAttribute("width") ? `width:100%;aspect-ratio:${w}/${h};` : "";
        rule(src, base + layers(url) + shape);
      })
      .catch(() => {});
  };

  const scan = (root: ParentNode) => root.querySelectorAll("img").forEach(mark);
  scan(document);
  new MutationObserver((records) => {
    for (const { target, addedNodes } of records) {
      if (target instanceof HTMLImageElement) mark(target);
      addedNodes.forEach((node) => {
        if (node instanceof HTMLImageElement) mark(node);
        else if (node instanceof Element) scan(node);
      });
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src"] });

  // Load and error don't bubble, so they're caught on the way down.
  const clear = (e: Event) => {
    if (e.target instanceof HTMLImageElement) forget(e.target.getAttribute("src") ?? "");
  };
  document.addEventListener("load", clear, true);
  document.addEventListener("error", clear, true);
}

export default function MediaLoading() {
  return <script dangerouslySetInnerHTML={{ __html: `(${watch.toString()})()` }} />;
}
