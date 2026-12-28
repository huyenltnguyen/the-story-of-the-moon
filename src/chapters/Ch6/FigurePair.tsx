import { CreditCaption } from '@/components/CreditCaption/CreditCaption';
import { OptimizedImage } from '@/components/OptimizedImage/OptimizedImage';
import { photoSrcSet } from '@/content/photoVariants';
import type { AssetCredit } from '@/types/content';

import styles from './FigurePair.module.css';

const figureSizes =
  '(min-width: 962px) 433px, (min-width: 600px) calc(50vw - 48px), calc(100vw - 81px)';

type FigurePairProps = {
  first: AssetCredit;
  second: AssetCredit;
  /** Short figure names. Without one, screen readers might name each group with the
      full img alt and read it twice. */
  firstLabel: string;
  secondLabel: string;
};

export function FigurePair({
  first,
  second,
  firstLabel,
  secondLabel,
}: FigurePairProps) {
  return (
    <div className={styles.figurePair}>
      <figure className={styles.figure} aria-label={firstLabel}>
        <div className={styles.figureFrame}>
          <OptimizedImage
            className={styles.figureImage}
            src={`/${first.file}`}
            avifSrcSet={photoSrcSet(`/${first.file}`)}
            sizes={figureSizes}
            alt={first.alt}
            loading="lazy"
          />
        </div>
        <figcaption>
          <CreditCaption credit={first} />
        </figcaption>
      </figure>

      <figure className={styles.figure} aria-label={secondLabel}>
        <div className={styles.figureFrame}>
          <OptimizedImage
            className={styles.figureImage}
            src={`/${second.file}`}
            avifSrcSet={photoSrcSet(`/${second.file}`)}
            sizes={figureSizes}
            alt={second.alt}
            loading="lazy"
          />
        </div>
        <figcaption>
          <CreditCaption credit={second} />
        </figcaption>
      </figure>
    </div>
  );
}
