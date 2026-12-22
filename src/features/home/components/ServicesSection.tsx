import Image from "next/image";
import { HOME_GLITTER_PHOTOS, HOME_WHATSAPP_LINKS } from "../constants";
import styles from "../home.module.css";
import { ExternalLink } from "./ExternalLink";

type Package = { name: string; description: string };

const PHOTOBOOTH: Package[] = [
  {
    name: "Little Moments",
    description:
      "Set estilo gala durante la recepción, galería digital personalizada, foto llaveros con estación de entrega y staff de apoyo.",
  },
  {
    name: "Instants",
    description: "1.5 horas de set estilo gala, fotos impresas personalizadas, galería digital y staff de apoyo.",
  },
  { name: "Extras", description: "Llaveros especiales, cambio de fondo, libro de firmas y accesorios." },
];

const GLITTER_BAR: Package[] = [
  {
    name: "Glitter Bar",
    description: "Glitter cosmético, glitter tattoo, cristalería facial, pintura cosmética y tatuajes temporales.",
  },
  { name: "Tattoo Station", description: "Glitter tattoo y hasta 70 tatuajes temporales personalizados." },
  { name: "Gems Station", description: "Diseños corporales con gemas, tatuajes temporales y glitter cosmético." },
];

const Packages = ({ items }: { items: Package[] }) => (
  <ul className={styles.packages}>
    {items.map((item) => (
      <li key={item.name}>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
      </li>
    ))}
  </ul>
);

export const ServicesSection = () => (
  <section id="servicios" className={styles.services} aria-label="Servicios">
    <div className={`${styles.service} ${styles.warm}`}>
      <div className={styles.serviceBody}>
        <p className={styles.label}>PHOTOBOOTH</p>
        <h2>Momentos hoy, recuerdos siempre</h2>
        <p>
          Un set fotográfico estilo gala para que tus invitados posen, se diviertan y se lleven su recuerdo en la
          mano.
        </p>
        <Packages items={PHOTOBOOTH} />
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
        <Packages items={GLITTER_BAR} />
        <div className={styles.glitterPhotos}>
          {HOME_GLITTER_PHOTOS.map((photo) => (
            <Image
              key={photo.src}
              {...photo}
              alt={photo.alt}
              sizes="(min-width: 860px) 520px, 100vw"
              className={styles.photo}
            />
          ))}
        </div>
        <ExternalLink href={HOME_WHATSAPP_LINKS.glitterBar} className={styles.button}>
          Pregunta por el Glitter Bar
        </ExternalLink>
      </div>
    </div>
  </section>
);
