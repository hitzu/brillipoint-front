import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { HomeVideo } from "../constants";
import { useReducedMotion } from "../hooks/useReducedMotion";
import styles from "../home.module.css";

/** Silent looping video that plays only on screen and can be paused. */
export const LoopVideo = ({ src, label, poster }: HomeVideo) => {
  const ref = useRef<HTMLVideoElement>(null);
  const reducedMotion = useReducedMotion();
  const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
  const [visible, setVisible] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  const playing = wantsPlay ?? !reducedMotion;

  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || visible === null) return;
    if (visible && playing) video.play()?.catch(() => setWantsPlay(false));
    else video.pause();
  }, [visible, playing]);

  if (failed) {
    return (
      <div className={styles.videoBlock}>
        <Image {...poster} alt={poster.alt} sizes="300px" className={styles.video} />
      </div>
    );
  }

  return (
    <div className={styles.videoBlock}>
      <video
        ref={ref}
        src={src}
        poster={poster.src}
        width={poster.width}
        height={poster.height}
        aria-label={label}
        className={styles.video}
        muted
        loop
        playsInline
        preload="none"
        onError={() => setFailed(true)}
      />
      <button type="button" className={styles.videoToggle} onClick={() => setWantsPlay(!playing)}>
        {playing ? "Pausar video" : "Reproducir video"}
      </button>
    </div>
  );
};
