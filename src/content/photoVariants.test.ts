import sharp from 'sharp';
import { describe, it, should } from 'vitest';

import { photoSrcSet, photoVariants } from './photoVariants';

const chaiShould = should();

describe('photoSrcSet', () => {
  it('should list the variants and then the full-size AVIF', () => {
    chaiShould.equal(
      photoSrcSet('/ch4/apollo-8.jpg'),
      '/ch4/apollo-8-1024.avif 1024w, /ch4/apollo-8-1280.avif 1280w, /ch4/apollo-8.avif 2236w'
    );
  });

  it('should list only the variants of a photo without a full-size AVIF', () => {
    chaiShould.equal(
      photoSrcSet('/ch2/orientale-lro.png'),
      '/ch2/orientale-lro-800.avif 800w, /ch2/orientale-lro-1024.avif 1024w, /ch2/orientale-lro-1600.avif 1600w'
    );
  });
});

// A browser does not fall back to the JPEG when an AVIF in a srcSet is missing.
describe('photoVariants', () => {
  it.each(Object.keys(photoVariants))(
    'should name files that exist at the stated widths for %s',
    async (photo) => {
      const candidates = photoSrcSet(`/${photo}`)!.split(', ');

      for (const candidate of candidates) {
        const [url, descriptor] = candidate.split(' ');
        const { width } = await sharp(`public${url}`).metadata();
        chaiShould.equal(`${width}w`, descriptor, url);
      }
    }
  );
});
