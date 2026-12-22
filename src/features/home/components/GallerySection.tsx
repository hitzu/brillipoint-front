import styles from "../home.module.css";
import { GalleryVideo } from "./GalleryVideo";

const STEPS = [
  { title: "Escanean el código", text: "El QR está en la pantalla, junto al photobooth." },
  { title: "Encuentran su foto", text: "Con su número de sesión o viendo todas las del evento." },
  { title: "La guardan y la comparten", text: "Se queda en su celular, lista para enviar o publicar." },
];

export const GallerySection = () => (
  <section id="galeria" className={styles.section} aria-labelledby="home-gallery-title">
    <div className={`${styles.container} ${styles.columns}`}>
      <div className={styles.copy}>
        <h2 id="home-gallery-title">Tu evento, en una galería digital</h2>
        <p>
          Cada evento tiene su propia galería, personalizada con su nombre y su fecha. Tus invitados la abren desde
          el celular.
        </p>
        <ol className={styles.steps}>
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <GalleryVideo />
    </div>
  </section>
);
