import Head from "next/head";
import storyStyles from "../../story/story.module.css";
import { AboutSection } from "../components/AboutSection";
import { EventSearchForm } from "../components/EventSearchForm";
import {
  HOME_DESCRIPTION,
  HOME_SHARE_IMAGE,
  HOME_SITE_URL,
  HOME_TITLE,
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

    <main className={styles.main}>
      <header className={styles.hero}>
        <span className={styles.brand}>Brillipoint</span>
        <h1 className={styles.title}>Busca las fotos de tu evento</h1>
        <p className={styles.lede}>
          Escribe el código que aparece en la pantalla del photobooth.
        </p>
      </header>
      <EventSearchForm />
      <AboutSection />
    </main>
  </div>
);
