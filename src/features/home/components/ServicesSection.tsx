import Image from "next/image";
import { HOME_GLITTER_PHOTOS, HOME_PHOTOBOOTH_PHOTOS, HOME_WHATSAPP_LINKS, type HomePhoto } from "../constants";
import styles from "../home.module.css";
import { ExternalLink } from "./ExternalLink";

const ServicePhotos = ({ photos }: { photos: HomePhoto[] }) => (
  <div className={styles.servicePhotos}>
    {photos.map((photo) => (
      <Image
        key={photo.src}
        {...photo}
        alt={photo.alt}
        sizes="(min-width: 860px) 520px, 100vw"
        className={styles.photo}
      />
    ))}
  </div>
);

export const ServicesSection = () => (
  <section id="servicios" className={styles.services} aria-label="Servicios">
    <div className={`${styles.service} ${styles.warm}`}>
      <div className={styles.serviceBody}>
        <p className={styles.label}>PHOTOBOOTH</p>
        <h2>Momentos hoy, recuerdos siempre</h2>
        <p>
          Un set fotográfico estilo gala para que tus invitados posen, se diviertan y se lleven su recuerdo en la
          mano. Sus fotos también quedan en una galería digital con el nombre de tu evento.
        </p>
        <ServicePhotos photos={HOME_PHOTOBOOTH_PHOTOS} />
        <ExternalLink href={HOME_WHATSAPP_LINKS.photobooth} className={styles.button}>
          Pregunta por el Photobooth
        </ExternalLink>
      </div>
    </div>
    <div className={`${styles.service} ${styles.night}`}>
      <div className={styles.serviceBody}>
        <p className={styles.label}>GLITTER BAR</p>
        <h2>Brilla toda la noche</h2>
        <p>
          Una maquillista pone glitter, gemas y tatuajes temporales a tus invitados para que la fiesta se note en la
          pista.
        </p>
        <ServicePhotos photos={HOME_GLITTER_PHOTOS} />
        <ExternalLink href={HOME_WHATSAPP_LINKS.glitterBar} className={styles.button}>
          Pregunta por el Glitter Bar
        </ExternalLink>
      </div>
    </div>
  </section>
);
