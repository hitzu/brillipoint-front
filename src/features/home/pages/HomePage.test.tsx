// @vitest-environment jsdom
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/head", () => ({ default: () => null }));

const push = vi.fn();
let query: Record<string, string> = {};
vi.mock("next/router", () => ({ useRouter: () => ({ push, query }) }));

vi.mock("../../../api/services/partyPublicService", () => ({
  lookupEvent: vi.fn(),
}));

import { lookupEvent } from "../../../api/services/partyPublicService";
import { HomePage } from "./HomePage";
import Home from "../../../pages/index";

const mockedLookup = lookupEvent as unknown as ReturnType<typeof vi.fn>;

const NOT_FOUND_KEY =
  "No encontramos ese código. Revisa que esté igual que en la pantalla del photobooth o en la foto que le tomaste.";
const FAILED = "No pudimos buscar tus fotos. Revisa tu conexión e intenta de nuevo.";
const TOO_MANY = "Hiciste muchas búsquedas seguidas. Espera un minuto e intenta de nuevo.";
const KEY_REQUIRED = "Escribe el código del evento para ver tus fotos.";
const HELP_HREF = `https://wa.me/5212215775211?text=${encodeURIComponent(
  "Hola, Brillipoint. No encuentro las fotos de mi evento. Nombre del evento: , fecha: ",
)}`;
const HELP_NAME = "¿No encuentras tus fotos? Escríbenos por WhatsApp";
const SECTION_IDS = ["buscar", "servicios", "galeria", "nosotros", "testimonios", "preguntas", "contacto"];
const reducedMotion = (query: string) => ({
  matches: query.includes("prefers-reduced-motion"),
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
});
const NOT_FOUND_SESSION =
  "No encontramos esa sesión en este evento. Puedes buscar tu foto en la galería.";

const keyField = () => screen.getByLabelText("Código del evento") as HTMLInputElement;
const sessionField = () =>
  screen.getByLabelText("Número de sesión (opcional)") as HTMLInputElement;

const search = (key: string, session = "") => {
  fireEvent.change(keyField(), { target: { value: key } });
  if (session) fireEvent.change(sessionField(), { target: { value: session } });
  fireEvent.click(screen.getByRole("button", { name: "Ver mis fotos" }));
};

beforeEach(() => {
  push.mockReset();
  mockedLookup.mockReset();
  query = {};
});

describe("HomePage search", () => {
  it("shows the title, the two fields and the button", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Busca las fotos de tu evento" }),
    ).toBeTruthy();
    expect(keyField().required).toBe(true);
    expect(keyField().getAttribute("autocapitalize")).toBe("none");
    expect(keyField().getAttribute("autocorrect")).toBe("off");
    expect(sessionField().required).toBe(false);
    expect(sessionField().getAttribute("inputmode")).toBe("numeric");
    expect(screen.getByRole("button", { name: "Ver mis fotos" })).toBeTruthy();
  });

  it("offers help on WhatsApp before searching, after the button", () => {
    render(<HomePage />);

    const help = screen.getByRole("link", { name: HELP_NAME });
    expect(help.getAttribute("href")).toBe(HELP_HREF);
    expect(help.getAttribute("target")).toBe("_blank");
    expect(help.getAttribute("rel")).toContain("noopener");
    const submit = screen.getByRole("button", { name: "Ver mis fotos" });
    expect(submit.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("opens the session when the number matches one session", async () => {
    mockedLookup.mockResolvedValueOnce({
      eventToken: "ET",
      sessionToken: "ST",
      session: "found",
    });
    render(<HomePage />);

    search("  Local-Event-1 ", "12");

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/mis-fotos/ST?source=home_search"),
    );
    expect(mockedLookup).toHaveBeenCalledWith("Local-Event-1", 12);
  });

  it("opens the event gallery when no number was typed", async () => {
    mockedLookup.mockResolvedValueOnce({
      eventToken: "ET",
      sessionToken: null,
      session: "not_requested",
    });
    render(<HomePage />);

    search("local-event-1");

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/fiesta/ET?source=home_search"),
    );
    expect(mockedLookup).toHaveBeenCalledWith("local-event-1", undefined);
  });

  it("opens the event gallery when the number matches two sessions", async () => {
    mockedLookup.mockResolvedValueOnce({
      eventToken: "ET",
      sessionToken: null,
      session: "ambiguous",
    });
    render(<HomePage />);

    search("local-event-1", "3");

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/fiesta/ET?source=home_search"),
    );
  });

  it("explains a missing session, keeps what was typed and offers the gallery", async () => {
    mockedLookup.mockResolvedValueOnce({
      eventToken: "ET",
      sessionToken: null,
      session: "not_found",
    });
    render(<HomePage />);

    search("local-event-1", "99");

    expect(await screen.findByText(NOT_FOUND_SESSION)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    expect(keyField().value).toBe("local-event-1");
    expect(sessionField().value).toBe("99");

    fireEvent.click(screen.getByRole("button", { name: "Ver la galería del evento" }));
    expect(push).toHaveBeenCalledWith("/fiesta/ET?source=home_search");
  });

  it("explains an unknown code, keeps what was typed and lets the person fix it", async () => {
    mockedLookup.mockRejectedValueOnce({ response: { status: 404 } });
    render(<HomePage />);

    search("nope", "5");

    const message = await screen.findByText(NOT_FOUND_KEY);
    expect(message.closest("[role='alert']")).toBeTruthy();
    expect(document.querySelectorAll(`a[href="${HELP_HREF}"]`)).toHaveLength(1);
    const submit = screen.getByRole("button", { name: "Ver mis fotos" });
    expect(
      submit.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    expect(keyField().value).toBe("nope");
    expect(sessionField().value).toBe("5");
    expect(
      (screen.getByRole("button", { name: "Ver mis fotos" }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("clears the previous message when the person searches again", async () => {
    mockedLookup.mockRejectedValueOnce({ response: { status: 404 } });
    render(<HomePage />);
    search("nope");
    await screen.findByText(NOT_FOUND_KEY);

    mockedLookup.mockResolvedValueOnce({
      eventToken: "ET",
      sessionToken: null,
      session: "not_requested",
    });
    search("good");

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(screen.queryByText(NOT_FOUND_KEY)).toBeNull();
  });

  it("tells the person when the search itself failed", async () => {
    mockedLookup.mockRejectedValueOnce(new Error("Network Error"));
    render(<HomePage />);

    search("local-event-1");

    expect(
      await screen.findByText(FAILED),
    ).toBeTruthy();
    expect(document.querySelectorAll(`a[href="${HELP_HREF}"]`)).toHaveLength(1);
    expect(keyField().getAttribute("aria-invalid")).toBe("false");
    expect(keyField().value).toBe("local-event-1");
  });

  it("asks to wait after too many searches and keeps what was typed", async () => {
    mockedLookup.mockRejectedValueOnce({ response: { status: 429 } });
    render(<HomePage />);

    search("boda-ana", "5");

    const message = await screen.findByText(TOO_MANY);
    expect(message.closest("[role='alert']")).toBeTruthy();
    expect(screen.queryByText(FAILED)).toBeNull();
    expect(keyField().getAttribute("aria-invalid")).toBe("false");
    expect(keyField().value).toBe("boda-ana");
    expect(sessionField().value).toBe("5");
    expect(push).not.toHaveBeenCalled();
    expect(
      (screen.getByRole("button", { name: "Ver mis fotos" }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("shows activity while searching and blocks a second submit", async () => {
    let resolveLookup: (value: unknown) => void = () => undefined;
    mockedLookup.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLookup = resolve;
      }),
    );
    render(<HomePage />);

    search("local-event-1");

    const button = (await screen.findByRole("button", {
      name: "Buscando…",
    })) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Buscando el evento local-event-1…");
    fireEvent.submit(keyField().closest("form") as HTMLFormElement);
    expect(mockedLookup).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveLookup({ eventToken: "ET", sessionToken: null, session: "not_requested" });
    });
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  });

  it("does not search with an empty code or an invalid number", () => {
    render(<HomePage />);

    search("   ");
    expect(screen.getByText(KEY_REQUIRED)).toBeTruthy();

    search("local-event-1", "0");
    expect(
      screen.getByText("El número de sesión debe ser un número mayor que 0."),
    ).toBeTruthy();
    expect(mockedLookup).not.toHaveBeenCalled();
  });
});

const wa = (message: string) =>
  `https://wa.me/5212215775211?text=${encodeURIComponent(message)}`;
const QUOTE = wa("Hola, Brillipoint. Quiero cotizar para mi evento. Fecha: , lugar: ");

const publicFile = (path: string) => resolve(__dirname, "../../../../public", path.slice(1));
const imagePath = (img: Element) => {
  const src = img.getAttribute("src") ?? "";
  return new URL(src, "http://local").searchParams.get("url") ?? src;
};

describe("HomePage sections", () => {
  it("shows the sections in order, without testimonials", () => {
    const { container } = render(<HomePage />);

    expect(Array.from(container.querySelectorAll("[id]"))
      .map((node) => node.id)
      .filter((id) => SECTION_IDS.includes(id))).toEqual([
      "buscar", "servicios", "nosotros", "preguntas", "contacto",
    ]);
    expect(screen.queryByText("Lo cuentan quienes ya lo vivieron")).toBeNull();
    const menu = screen.getByRole("navigation", { name: "Principal" });
    expect(Array.from(menu.querySelectorAll("a")).map((a) => [a.textContent, a.getAttribute("href")]))
      .toEqual([
        ["Servicios", "#servicios"],
        ["Quiénes somos", "#nosotros"],
        ["Preguntas", "#preguntas"],
      ]);
  });

  it("opens each WhatsApp button with its message in a new tab", () => {
    render(<HomePage />);

    const links: [string, string][] = [
      ["Escríbenos por WhatsApp", QUOTE],
      ["Pregunta por el Photobooth", wa("Hola, Brillipoint. Me interesa el Photobooth. Fecha: , lugar: ")],
      ["Pregunta por el Glitter Bar", wa("Hola, Brillipoint. Me interesa el Glitter Bar. Fecha: , lugar: ")],
    ];
    for (const [name, href] of links) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("invites to quote in the header and again after the carousel", () => {
    render(<HomePage />);

    const [header, invite, ...rest] = screen.getAllByRole("link", { name: "Cotiza tu evento" });
    expect(rest).toHaveLength(0);
    expect(screen.getByRole("banner").contains(header)).toBe(true);
    expect(invite.getAttribute("href")).toBe(QUOTE);
    expect(header.getAttribute("href")).toBe(QUOTE);
    expect(invite.getAttribute("target")).toBe("_blank");
    expect(invite.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("¿Te gustó? Llévalo a tu evento")).toBeTruthy();
    const carousel = screen.getByRole("region", { name: "Fotos de Brillipoint" });
    const services = screen.getByRole("region", { name: "Servicios" });
    expect(carousel.compareDocumentPosition(invite) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(invite.compareDocumentPosition(services) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("describes each service with a photo and no packages", () => {
    const { container } = render(<HomePage />);
    const services = screen.getByRole("region", { name: "Servicios" });

    expect(Array.from(services.querySelectorAll("img")).map(imagePath)).toEqual([
      "/story/v1-enclosure-backdrop.jpg",
      "/home/glitter-bar-mesa.jpg",
    ]);
    expect(services.textContent).toContain(
      "Sus fotos también quedan en una galería digital con el nombre de tu evento.",
    );
    expect(container.textContent).not.toMatch(/Little Moments|Instants|Extras|Tattoo Station|Gems Station/);
    expect(container.querySelector('a[href="#galeria"]')).toBeNull();
  });

  it("gives the team a header link to the app in the same tab", () => {
    render(<HomePage />);

    const link = within(screen.getByRole("banner")).getByRole("link", { name: "Acceso equipo" });
    expect(link.getAttribute("href")).toBe("/agenda");
    expect(link.getAttribute("target")).toBeNull();
    expect(link.closest("nav")).toBeNull();
  });

  it("links the three social networks", () => {
    render(<HomePage />);

    for (const [name, href] of [
      ["Instagram", "https://www.instagram.com/brillipoint"],
      ["TikTok", "https://www.tiktok.com/@brillipoint"],
      ["Facebook", "https://www.facebook.com/profile.php?id=61579380963496"],
    ]) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("uses existing images with Spanish alt text and reserved size", () => {
    const { container } = render(<HomePage />);
    const images = Array.from(container.querySelectorAll("img"));

    expect(images.length).toBeGreaterThan(6);
    for (const img of images) {
      expect(existsSync(publicFile(imagePath(img)))).toBe(true);
      expect(img.getAttribute("alt")).toBeTruthy();
      expect(img.getAttribute("width")).toBeTruthy();
      expect(img.getAttribute("height")).toBeTruthy();
    }
  });

  it("answers three questions with the first one open", () => {
    const { container } = render(<HomePage />);
    const details = Array.from(container.querySelectorAll("details"));

    expect(details.map((d) => d.querySelector("summary")?.textContent)).toEqual([
      "No encuentro mis fotos, ¿qué hago?",
      "¿Cuánto tiempo están disponibles las fotos?",
      "¿Puedo contratar Photobooth y Glitter Bar juntos?",
    ]);
    expect(details.map((d) => d.open)).toEqual([true, false, false]);
    expect(container.textContent).toContain("La galería queda en línea 30 días después del evento.");
  });

  it("has no prices, bracketed text or design blobs", () => {
    const { container } = render(<HomePage />);

    expect(container.textContent).not.toMatch(/\$\s?\d|precio|\[|\]|anticipación/i);
    expect(container.innerHTML).not.toContain("/_blob/");
  });

  it("shows example testimonials only with ?testimonios=true", () => {
    query = { testimonios: "true" };
    const { container } = render(<HomePage />);

    expect(screen.getByRole("heading", { name: "Lo cuentan quienes ya lo vivieron" })).toBeTruthy();
    const cards = Array.from(container.querySelectorAll("#testimonios li"));
    expect(cards).toHaveLength(3);
    ["Boda", "XV años", "Baby shower"].forEach((occasion, index) => {
      expect(cards[index].textContent).toContain(occasion);
      expect(cards[index].textContent).toContain("Ejemplo");
    });
  });
});

describe("HomePage carousel", () => {
  const position = () => screen.getByText(/^\d de 4$/).textContent;
  const tick = () => act(() => { vi.advanceTimersByTime(5000); });

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("advances every 5 seconds and loads only the first photo eagerly", () => {
    const { container } = render(<HomePage />);
    const carousel = screen.getByRole("region", { name: "Fotos de Brillipoint" });
    const images = Array.from(carousel.querySelectorAll("img"));

    expect(images.map(imagePath)).toEqual([
      "/story/v1-enclosure-backdrop.jpg",
      "/story/booth-countdown.jpg",
      "/story/keepsakes-polaroid.jpg",
      "/story/keepsakes-minibook.jpg",
    ]);
    expect(images.map((img) => img.getAttribute("loading"))).toEqual(["eager", "lazy", "lazy", "lazy"]);
    expect(position()).toBe("1 de 4");
    tick();
    expect(position()).toBe("2 de 4");
  });

  it("moves with the arrows and wraps around", () => {
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Foto anterior" }));
    expect(position()).toBe("4 de 4");
    fireEvent.click(screen.getByRole("button", { name: "Foto siguiente" }));
    expect(position()).toBe("1 de 4");
  });

  it("can be paused and resumed", () => {
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Pausar fotos" }));
    tick();
    expect(position()).toBe("1 de 4");
    fireEvent.click(screen.getByRole("button", { name: "Reproducir fotos" }));
    tick();
    expect(position()).toBe("2 de 4");
  });

  it("stops while it has the focus", () => {
    render(<HomePage />);
    const next = screen.getByRole("button", { name: "Foto siguiente" });

    fireEvent.focus(next);
    tick();
    expect(position()).toBe("1 de 4");
    fireEvent.blur(next);
    tick();
    expect(position()).toBe("2 de 4");
  });

  it("does not advance on its own with reduced motion, but the arrows work", () => {
    vi.stubGlobal("matchMedia", reducedMotion);
    render(<HomePage />);

    tick();
    expect(position()).toBe("1 de 4");
    fireEvent.click(screen.getByRole("button", { name: "Foto siguiente" }));
    expect(position()).toBe("2 de 4");
  });
});

describe("HomePage setup video", () => {
  let show: (visible: boolean) => void;
  const play = vi.fn(() => Promise.resolve());
  const pause = vi.fn();

  beforeEach(() => {
    play.mockClear();
    pause.mockClear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          show = (visible) => act(() => callback([{ isIntersecting: visible }]));
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const video = () => document.querySelector("video") as HTMLVideoElement;

  it("is silent, deferred and plays only while on screen", () => {
    render(<HomePage />);

    expect(screen.getByRole("region", { name: /Más que una foto/ }).contains(video())).toBe(true);
    expect(video().getAttribute("src")).toBe("/home/montaje-jardin.mp4");
    expect(video().muted).toBe(true);
    expect(video().loop).toBe(true);
    expect(video().getAttribute("preload")).toBe("none");
    expect(existsSync(publicFile(video().getAttribute("src") as string))).toBe(true);
    expect(existsSync(publicFile(video().getAttribute("poster") as string))).toBe(true);
    expect(play).not.toHaveBeenCalled();
    show(true);
    expect(play).toHaveBeenCalledTimes(1);
    show(false);
    expect(pause).toHaveBeenCalled();
  });

  it("stays paused after the person pauses it", () => {
    render(<HomePage />);
    show(true);

    fireEvent.click(screen.getByRole("button", { name: "Pausar video" }));
    play.mockClear();
    show(false);
    show(true);
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Reproducir video" })).toBeTruthy();
  });

  it("shows the poster and a play button with reduced motion", () => {
    vi.stubGlobal("matchMedia", reducedMotion);
    render(<HomePage />);
    show(true);

    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reproducir video" }));
    expect(play).toHaveBeenCalled();
  });

  it("falls back to a still photo when the video cannot load", () => {
    render(<HomePage />);

    fireEvent.error(video());
    expect(document.querySelector("video")).toBeNull();
    expect(screen.queryByRole("button", { name: /video/ })).toBeNull();
    const about = screen.getByRole("region", { name: /Más que una foto/ });
    const photo = about.querySelector("img") as HTMLImageElement;
    expect(imagePath(photo)).toBe("/home/montaje-jardin.jpg");
  });
});

describe("home route", () => {
  it("renders the page inside the layout-less shell", () => {
    expect(typeof Home).toBe("function");
    expect(typeof (Home as unknown as { getLayout: unknown }).getLayout).toBe("function");
  });
});
