import Image from "next/image";
import { HOME_ABOUT_PHOTOS } from "../constants";
import styles from "../home.module.css";

export const AboutSection = () => (
  <section id="nosotros" className={`${styles.section} ${styles.warm}`} aria-labelledby="home-about-title">
    <div className={`${styles.container} ${styles.columns}`}>
      <div className={styles.copy}>
        <h2 id="home-about-title">
          Más que una foto, <span className={styles.script}>un recuerdo que sí se queda</span>
        </h2>
        <p>
          Somos Brillipoint, un equipo de Puebla dedicado a bodas, XV años, baby showers y celebraciones sociales.
          Tomamos pocas fechas para cuidar cada montaje y adaptarlo a la temática de tu evento.
        </p>
        <p>
          Trabajamos en Puebla, Cholula y Cuautlancingo. También viajamos a otros lugares, con un costo adicional de
          traslado.
        </p>
      </div>
      <div className={styles.aboutPhotos}>
        {HOME_ABOUT_PHOTOS.map((photo) => (
          <Image
            key={photo.src}
            {...photo}
            alt={photo.alt}
            sizes="(min-width: 860px) 280px, 50vw"
            className={styles.photo}
          />
        ))}
      </div>
    </div>
  </section>
);
