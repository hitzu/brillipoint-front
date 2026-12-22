import Image from "next/image";
import { HOME_LOGOS, HOME_SOCIALS, HOME_WHATSAPP_LINKS } from "../constants";
import styles from "../home.module.css";
import { ExternalLink } from "./ExternalLink";

export const ContactSection = () => (
  <footer id="contacto" className={`${styles.section} ${styles.night} ${styles.contact}`}>
    <div className={styles.container}>
      <h2 className={styles.contactTitle}>Llevemos el brillo a tu evento</h2>
      <p>
        Mándanos la fecha, el lugar y qué celebras. Te respondemos con disponibilidad y una propuesta para ti.
      </p>
      <ExternalLink href={HOME_WHATSAPP_LINKS.quote} className={styles.button}>
        Escríbenos por WhatsApp
      </ExternalLink>
      <div className={styles.footer}>
        <Image {...HOME_LOGOS.white} alt={HOME_LOGOS.white.alt} className={styles.logo} />
        <ul className={styles.socials}>
          {HOME_SOCIALS.filter((social) => social.href).map((social) => (
            <li key={social.label}>
              <ExternalLink href={social.href}>{social.label}</ExternalLink>
            </li>
          ))}
        </ul>
        <p>Puebla, Cholula y Cuautlancingo</p>
      </div>
    </div>
  </footer>
);
