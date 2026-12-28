/**
 * Canonical origin of the share images. The bare domain redirects to `www`,
 * and some link crawlers do not follow redirects when fetching images.
 */
const SHARE_SITE_URL = "https://www.brillipoint.com";

export const SHARE_IMAGE_WIDTH = 1200;
export const SHARE_IMAGE_HEIGHT = 630;

export interface SharePreview {
  title: string;
  description: string;
  imageUrl: string;
}

const shareImage = (name: string) => `${SHARE_SITE_URL}/share/${name}.jpg`;

/** Fixed copy per page: a preview never carries client data or link tokens. */
export const SHARE_PREVIEWS = {
  reservation: {
    title: "Tu evento con Brillipoint",
    description: "Aquí puedes ver el estado y los detalles de tu evento.",
    imageUrl: shareImage("reserva"),
  },
  gallery: {
    title: "La galería de tu evento",
    description: "¿Listo para la magia? Entra y revive la fiesta.",
    imageUrl: shareImage("fiesta"),
  },
  photos: {
    title: "Tus fotos están aquí",
    description: "Míralas, descárgalas y compártelas.",
    imageUrl: shareImage("mis-fotos"),
  },
  inspiration: {
    title: "Ideas para tu foto",
    description: "Elige una pose antes de pasar al photobooth.",
    imageUrl: shareImage("inspiracion"),
  },
  story: {
    title: "Brillipoint — Story",
    description: "How a photobooth became a product: the build log behind Brillipoint.",
    imageUrl: shareImage("story"),
  },
} satisfies Record<string, SharePreview>;
