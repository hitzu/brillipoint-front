import { LoopVideo } from "./LoopVideo";
import { ZoomableImage } from "./ZoomableImage";
import styles from "../story.module.css";

export type Slide = {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
  /** When set, the slide plays a muted loop and `src` is its poster image. */
  video?: string;
};

type CarouselProps = {
  label: string;
  slides: Slide[];
  wide?: boolean;
  /** Full accessible name; defaults to "<label> carousel" (the English /story copy). */
  ariaLabel?: string;
  /** Set false to show plain photos without the click-to-zoom lightbox. */
  zoomable?: boolean;
};

/** Native horizontal scroll with snap: swipe on phones, scroll or tab on desktop. */
export const Carousel = ({
  label,
  slides,
  wide = false,
  ariaLabel,
  zoomable = true,
}: CarouselProps) => (
  <ul
    className={`${styles.carousel} ${wide ? styles.carouselWide : ""}`}
    aria-label={ariaLabel ?? `${label} carousel`}
    tabIndex={0}
  >
    {slides.map((slide) => (
      <li key={slide.video ?? slide.src} className={styles.slide}>
        {slide.video ? (
          <LoopVideo src={slide.video} poster={slide.src} label={slide.alt} />
        ) : (
          <figure>
            {zoomable ? (
              <ZoomableImage className={styles.photo} src={slide.src} alt={slide.alt} />
            ) : (
              <img className={styles.photo} src={slide.src} alt={slide.alt} loading="lazy" />
            )}
            {slide.title || slide.caption ? (
              <figcaption className={styles.slideText}>
                {slide.title ? <h3>{slide.title}</h3> : null}
                {slide.caption ? <p>{slide.caption}</p> : null}
              </figcaption>
            ) : null}
          </figure>
        )}
      </li>
    ))}
  </ul>
);
