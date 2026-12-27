import { pdf } from "@react-pdf/renderer";
import { ReservationSheetDocument } from "./ReservationSheetDocument";
import type { ReservationSheet } from "./reservationSheet";

const LOGO_HEIGHT = 160;
const LOGO_TIMEOUT_MS = 5000;

/** Any logo the browser can show, as a small PNG; null when unreadable. */
const readLogo = async (url: string | null): Promise<string | null> => {
  if (!url) return null;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), LOGO_TIMEOUT_MS);
  let objectUrl: string | null = null;
  try {
    // The page already cached the logo from a request without CORS headers.
    const response = await fetch(url, {
      cache: "reload",
      signal: abort.signal,
    });
    if (!response.ok) return null;
    objectUrl = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.height = LOGO_HEIGHT;
    canvas.width = Math.round(
      (image.naturalWidth / image.naturalHeight) * LOGO_HEIGHT,
    );
    canvas
      .getContext("2d")
      ?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = canvas.toDataURL("image/png");
    return png.startsWith("data:image/png") ? png : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
};

/** Loaded on demand: the PDF library must stay out of the page bundle. */
export const downloadReservationSheet = async (sheet: ReservationSheet) => {
  const logo = await readLogo(sheet.brand.logoUrl);
  const blob = await pdf(
    <ReservationSheetDocument sheet={sheet} logo={logo} />,
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${
    sheet.title === "Contrato" ? "contrato" : "cotizacion"
  }-${sheet.folio}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari reads the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
