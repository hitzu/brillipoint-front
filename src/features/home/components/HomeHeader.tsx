import Image from "next/image";
import Link from "next/link";
import { HOME_LOGOS, HOME_WHATSAPP_LINKS } from "../constants";
import styles from "../home.module.css";
import { ExternalLink } from "./ExternalLink";

const MENU = [
  { label: "Servicios", href: "#servicios" },
  { label: "Galería digital", href: "#galeria" },
  { label: "Quiénes somos", href: "#nosotros" },
  { label: "Preguntas", href: "#preguntas" },
];

export const HomeHeader = () => (
  <header className={styles.header}>
    <div className={`${styles.container} ${styles.headerRow}`}>
      <Image {...HOME_LOGOS.black} alt={HOME_LOGOS.black.alt} className={styles.logo} loading="eager" />
      <nav aria-label="Principal" className={styles.menu}>
        {MENU.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className={styles.headerActions}>
        {/* Most visitors are guests, so the app's code is not prefetched for them. */}
        <Link href="/agenda" prefetch={false} className={styles.staffLink}>
          Acceso equipo
        </Link>
        <ExternalLink href={HOME_WHATSAPP_LINKS.quote} className={`${styles.button} ${styles.headerCta}`}>
          Cotiza tu evento
        </ExternalLink>
      </div>
    </div>
  </header>
);
