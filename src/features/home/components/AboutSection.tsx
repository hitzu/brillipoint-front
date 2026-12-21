import { Carousel } from "../../story/components/Carousel";
import { HOME_SLIDES, HOME_SOCIALS } from "../constants";
import styles from "../home.module.css";

export const AboutSection = () => (
  <section className={styles.about} aria-labelledby="home-about-title">
    <h2 id="home-about-title" className={styles.aboutTitle}>
      Conócenos
    </h2>
    <Carousel
      label="Fotos de Brillipoint"
      ariaLabel="Fotos de Brillipoint"
      slides={HOME_SLIDES}
      zoomable={false}
    />
    <ul className={styles.socials}>
      {HOME_SOCIALS.map((social) => (
        <li key={social.label}>
          <a href={social.href} target="_blank" rel="noopener noreferrer">
            {social.label}
          </a>
        </li>
      ))}
    </ul>
  </section>
);
