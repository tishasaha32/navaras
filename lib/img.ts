/**
 * Pictures through Next's image optimiser: the browser gets a WebP or AVIF at the width it needs
 * instead of the full upload. Only the site's own JPEG, PNG and WebP files; SVGs and anything else
 * are used as they are. Widths must be ones Next allows (its default deviceSizes and imageSizes).
 */
const RASTER = /^\/(images|uploads)\/[\w.-]+\.(jpe?g|png|webp)$/i;

export const WIDE = [384, 640, 828, 1080, 1200, 1920];
export const CARD = [384, 640, 828, 1080];
export const THUMB = [128, 256, 384];

export function img(src: string | undefined, sizes: string, widths: number[] = WIDE) {
  if (!src || !RASTER.test(src)) return { src };
  const url = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
  return { src: url(widths[widths.length - 1]), srcSet: widths.map((w) => `${url(w)} ${w}w`).join(", "), sizes };
}
