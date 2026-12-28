// The smaller AVIF files made for large photos. The app builds its srcSets from
// this list, and scripts/optimize-images.mjs imports it with Node to create the
// files, so keep it free of imports and non-erasable TypeScript.

type PhotoVariants = {
  /** A `name-<width>.avif` file exists for each, smallest first. */
  widths: number[];
  /** Pixel width of `name.avif`, the largest choice. Absent if there is none. */
  fullWidth?: number;
};

const comparison: PhotoVariants = { widths: [800, 1024, 1600] };

function largePhoto(fullWidth: number): PhotoVariants {
  return { widths: [1024, 1280], fullWidth };
}

export const photoVariants: Record<string, PhotoVariants> = {
  'ch2/aristarchus.jpg': largePhoto(2204),
  'ch2/hertzsprung.jpg': comparison,
  'ch2/hertzsprung-topographic.jpg': comparison,
  'ch2/orientale-lro.png': comparison,
  'ch2/orientale-topographic.jpg': comparison,
  'ch4/apollo-8.jpg': largePhoto(2236),
  'ch4/apollo-9.jpg': largePhoto(1890),
  'ch4/apollo-10.jpg': largePhoto(1920),
  'ch4/apollo-11.jpg': largePhoto(1920),
  'ch4/apollo-12.jpg': largePhoto(1920),
  'ch4/apollo-13.jpg': largePhoto(2946),
  'ch4/apollo-14.jpg': largePhoto(1848),
  'ch4/apollo-15.jpg': largePhoto(1920),
  'ch4/apollo-16.jpg': largePhoto(1920),
  'ch4/apollo-17.jpg': largePhoto(1920),
  'ch4/artemis-ii-earthset.jpg': largePhoto(2560),
  'ch4/artemis-ii-eclipse.jpg': largePhoto(2400),
  'ch6/reiner-gamma.jpg': largePhoto(1728),
  'moon/lunar-far-side.jpg': { widths: [1024], fullWidth: 1280 },
  'moon/lunar-near-side.jpg': { widths: [1024], fullWidth: 1280 },
  'postcards/earthrise.jpg': largePhoto(1920),
};

/**
 * The AVIF srcSet for a photo, given as a path from public/ with a leading
 * slash. Returns undefined for a photo that has only its full-size AVIF.
 */
export function photoSrcSet(src: string) {
  const variants = photoVariants[src.slice(1)];

  if (!variants) {
    return undefined;
  }

  const base = src.replace(/\.(jpe?g|png)$/i, '');
  const candidates = variants.widths.map(
    (width) => `${base}-${width}.avif ${width}w`
  );

  if (variants.fullWidth) {
    candidates.push(`${base}.avif ${variants.fullWidth}w`);
  }

  return candidates.join(', ');
}
