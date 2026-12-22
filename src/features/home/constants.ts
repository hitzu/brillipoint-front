import type { Slide } from "../story/components/Carousel";

export const HOME_SITE_URL = "https://brillipoint.com";
export const HOME_SHARE_IMAGE = "/story/booth-result.jpg";

export const HOME_TITLE = "Busca las fotos de tu evento — Brillipoint";
export const HOME_DESCRIPTION =
  "Escribe el código de tu evento y encuentra tus fotos del photobooth de Brillipoint.";

/** Mirrors BRILLIPOINT_DEFAULT_OVERRIDES.socialCta.socials in bookandsign-api. */
export const HOME_SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/brillipoint" },
  { label: "TikTok", href: "https://www.tiktok.com/@brillipoint.glitterbar" },
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61579380963496",
  },
] as const;

/** Real Brillipoint photos shipped in public/story (never the saas-* screenshots). */
export const HOME_SLIDES: Slide[] = [
  {
    src: "/story/booth-countdown.jpg",
    video: "/story/booth-in-use.mp4",
    alt: "Invitados usan el photobooth de madera en un baby shower: cuenta regresiva, foto y resultado con el tema del evento",
  },
  {
    src: "/story/keepsakes-polaroid.jpg",
    alt: "Fotos instantáneas tipo polaroid impresas en el evento",
  },
  {
    src: "/story/keepsakes-minibook.jpg",
    alt: "Minilibro de fotos impreso como recuerdo del evento",
  },
];
