import { buildWhatsAppLink } from "../party/theme/buildWhatsAppLink";
import { DEFAULT_LOCALE } from "../party/theme/resolveThemeText";

export const HOME_SITE_URL = "https://brillipoint.com";
export const HOME_SHARE_IMAGE = "/story/booth-result.jpg";

export const HOME_TITLE = "Busca las fotos de tu evento — Brillipoint";
export const HOME_DESCRIPTION =
  "Escribe el código de tu evento y encuentra tus fotos del photobooth de Brillipoint.";

/**
 * Editable home page config. An empty social href hides that network.
 * Socials and phone mirror BRILLIPOINT_DEFAULT_OVERRIDES.socialCta in bookandsign-api.
 */
export const HOME_SOCIALS = [
  { label: "Instagram", href: "https://www.instagram.com/brillipoint" },
  { label: "TikTok", href: "https://www.tiktok.com/@brillipoint" },
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61579380963496",
  },
];

export type HomePhoto = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
};

export const HOME_LOGOS = {
  black: { src: "/home/logo-black.png", width: 134, height: 192, alt: "Brillipoint" },
  white: { src: "/home/logo-white.png", width: 134, height: 192, alt: "Brillipoint" },
};

export const HOME_CAROUSEL_PHOTOS: HomePhoto[] = [
  {
    src: "/story/v1-enclosure-backdrop.jpg",
    width: 1000,
    height: 1000,
    caption: "Set estilo gala",
    alt: "Photobooth de madera de Brillipoint frente a un telón rojo con un letrero de neón y accesorios",
  },
  {
    src: "/story/booth-countdown.jpg",
    width: 1000,
    height: 1000,
    caption: "Photobooth en uso",
    alt: "Pantalla del photobooth mostrando a una pareja que posa en un baby shower",
  },
  {
    src: "/story/keepsakes-polaroid.jpg",
    width: 1000,
    height: 1000,
    caption: "Foto llavero y polaroid",
    alt: "Foto llavero, polaroid de una pareja de novios y separador impreso con código QR",
  },
  {
    src: "/story/keepsakes-minibook.jpg",
    width: 1000,
    height: 1000,
    caption: "Minilibro de fotos",
    alt: "Una mano sostiene un minilibro con fotos de un cumpleaños",
  },
];

/** First frame of the setup video. */
const SETUP_PHOTO: HomePhoto = {
  src: "/home/montaje-jardin.jpg",
  width: 478,
  height: 850,
  alt: "Telón rojo drapeado y alfombra roja montados de noche en un jardín",
};

/** Placeholder until there is an authorized photo of guests posing. */
export const HOME_PHOTOBOOTH_PHOTOS: HomePhoto[] = [
  {
    src: "/story/v1-enclosure-backdrop.jpg",
    width: 900,
    height: 1200,
    alt: "Photobooth de madera de Brillipoint frente a un telón rojo con un letrero de neón y accesorios",
  },
];

export const HOME_GLITTER_PHOTOS: HomePhoto[] = [
  {
    src: "/home/glitter-bar-mesa.jpg",
    width: 1500,
    height: 2000,
    alt: "Mesa del Glitter Bar con frascos de glitter y plantillas de tatuajes, bajo el neón de Brillipoint",
  },
];

export type HomeVideo = { src: string; label: string; poster: HomePhoto };

export const HOME_ABOUT_VIDEO: HomeVideo = {
  src: "/home/montaje-jardin.mp4",
  label: "Recorrido por un montaje de Brillipoint: telón, alfombra roja, photobooth y accesorios",
  poster: SETUP_PHOTO,
};

/** Placeholders, visible only with ?testimonios=true. Replace with real, authorized ones. */
export const HOME_TESTIMONIALS = [
  {
    occasion: "Boda",
    text: "Aquí irá lo que cuente una pareja sobre el photobooth en su boda.",
    name: "Nombre de ejemplo",
    date: "Mes y año",
  },
  {
    occasion: "XV años",
    text: "Aquí irá lo que cuente una familia sobre los XV años.",
    name: "Nombre de ejemplo",
    date: "Mes y año",
  },
  {
    occasion: "Baby shower",
    text: "Aquí irá lo que cuente quien organizó un baby shower.",
    name: "Nombre de ejemplo",
    date: "Mes y año",
  },
];

/** Mirrors BRILLIPOINT_DEFAULT_OVERRIDES.socialCta.primaryAction.phone in bookandsign-api. */
export const HOME_WHATSAPP_PHONE = "5212215775211";

const whatsApp = (message: string) =>
  buildWhatsAppLink(
    {
      channel: "whatsapp",
      label: { text: { es: "WhatsApp" } },
      phone: HOME_WHATSAPP_PHONE,
      message: { text: { es: message } },
    },
    DEFAULT_LOCALE,
  );

export const HOME_WHATSAPP_LINKS = {
  quote: whatsApp("Hola, Brillipoint. Quiero cotizar para mi evento. Fecha: , lugar: "),
  photobooth: whatsApp("Hola, Brillipoint. Me interesa el Photobooth. Fecha: , lugar: "),
  glitterBar: whatsApp("Hola, Brillipoint. Me interesa el Glitter Bar. Fecha: , lugar: "),
  missingPhotos: whatsApp(
    "Hola, Brillipoint. No encuentro las fotos de mi evento. Nombre del evento: , fecha: ",
  ),
};
