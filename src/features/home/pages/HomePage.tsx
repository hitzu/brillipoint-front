import Head from "next/head";
import storyStyles from "../../story/story.module.css";
import { AboutSection } from "../components/AboutSection";
import { ContactSection } from "../components/ContactSection";
import { EventSearchForm } from "../components/EventSearchForm";
import { ExternalLink } from "../components/ExternalLink";
import { FaqSection } from "../components/FaqSection";
import { HomeCarousel } from "../components/HomeCarousel";
import { HomeHeader } from "../components/HomeHeader";
import { ServicesSection } from "../components/ServicesSection";
import { TestimonialsSection } from "../components/TestimonialsSection";
import {
  HOME_DESCRIPTION,
  HOME_SHARE_IMAGE,
  HOME_SITE_URL,
  HOME_TITLE,
  HOME_WHATSAPP_LINKS,
} from "../constants";
import styles from "../home.module.css";

const shareImage = new URL(HOME_SHARE_IMAGE, HOME_SITE_URL).toString();

export const HomePage = () => (
  // storyStyles.page carries the Photobooth light theme tokens and fonts.
  <div className={`${storyStyles.page} ${styles.page}`}>
    <Head>
      <title>{HOME_TITLE}</title>
      <meta name="description" content={HOME_DESCRIPTION} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={HOME_TITLE} />
      <meta property="og:description" content={HOME_DESCRIPTION} />
      <meta property="og:url" content={HOME_SITE_URL} />
      <meta property="og:image" content={shareImage} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={HOME_TITLE} />
      <meta name="twitter:description" content={HOME_DESCRIPTION} />
      <meta name="twitter:image" content={shareImage} />
    </Head>

    <HomeHeader />
    <main>
      <section id="buscar" className={`${styles.container} ${styles.hero}`} aria-labelledby="home-title">
        <div className={styles.search}>
          <h1 id="home-title" className={styles.title}>
            Busca las fotos de tu evento
          </h1>
          <p className={styles.lede}>Escribe el código que aparece en la pantalla del photobooth.</p>
          <EventSearchForm />
        </div>
        <HomeCarousel />
        <div className={styles.invite}>
          <p>¿Te gustó? Llévalo a tu evento</p>
          <ExternalLink href={HOME_WHATSAPP_LINKS.quote} className={styles.secondary}>
            Cotiza tu evento
          </ExternalLink>
        </div>
      </section>
      <ServicesSection />
      <AboutSection />
      <TestimonialsSection />
      <FaqSection />
    </main>
    <ContactSection />
  </div>
);
