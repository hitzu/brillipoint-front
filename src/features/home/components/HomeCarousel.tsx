import Image from "next/image";
import { useEffect, useState } from "react";
import { HOME_CAROUSEL_PHOTOS } from "../constants";
import { useReducedMotion } from "../hooks/useReducedMotion";
import styles from "../home.module.css";

const INTERVAL_MS = 5000;

export const HomeCarousel = () => {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const total = HOME_CAROUSEL_PHOTOS.length;
  const playing = wantsPlay ?? !reducedMotion;
  const running = playing && !hovered && !focused && total > 1;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % total), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [running, index, total]);

  const move = (step: number) => setIndex((current) => (current + step + total) % total);

  return (
    <section
      className={styles.carousel}
      aria-roledescription="carrusel"
      aria-label="Fotos de Brillipoint"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div className={styles.slides}>
        {HOME_CAROUSEL_PHOTOS.map((photo, position) => (
          <Image
            key={photo.src}
            src={photo.src}
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
            aria-hidden={position !== index}
            loading={position === 0 ? "eager" : "lazy"}
            sizes="(min-width: 860px) 560px, 100vw"
            className={styles.slide}
          />
        ))}
      </div>
      <div className={styles.carouselBar}>
        <p className={styles.caption}>
          <span>{HOME_CAROUSEL_PHOTOS[index].caption}</span>
          <span className={styles.position}>{`${index + 1} de ${total}`}</span>
        </p>
        <div className={styles.controls}>
          <button type="button" className={styles.control} aria-label="Foto anterior" onClick={() => move(-1)}>
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className={styles.control}
            aria-label={playing ? "Pausar fotos" : "Reproducir fotos"}
            onClick={() => setWantsPlay(!playing)}
          >
            <span aria-hidden="true" className={playing ? styles.pauseIcon : styles.playIcon} />
          </button>
          <button type="button" className={styles.control} aria-label="Foto siguiente" onClick={() => move(1)}>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>
    </section>
  );
};
