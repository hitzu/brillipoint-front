// @vitest-environment jsdom
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/head", () => ({ default: () => null }));

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));

vi.mock("../../../api/services/partyPublicService", () => ({
  lookupEvent: vi.fn(),
}));

import { lookupEvent } from "../../../api/services/partyPublicService";
import { HomePage } from "./HomePage";
import Home from "../../../pages/index";

const mockedLookup = lookupEvent as unknown as ReturnType<typeof vi.fn>;

const NOT_FOUND_KEY =
  "No encontramos ese código. Revisa la foto que tomaste en el evento y escríbelo de nuevo.";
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

  it("puts the search before the Conócenos block", () => {
    render(<HomePage />);

    const form = keyField().closest("form") as HTMLElement;
    const about = screen.getByRole("heading", { level: 2, name: "Conócenos" });
    expect(
      form.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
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
      await screen.findByText(
        "No pudimos hacer la búsqueda. Revisa tu conexión e inténtalo de nuevo.",
      ),
    ).toBeTruthy();
    expect(keyField().value).toBe("local-event-1");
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
    expect(screen.getByText("Escribe el código del evento.")).toBeTruthy();

    search("local-event-1", "0");
    expect(
      screen.getByText("El número de sesión debe ser un número mayor que 0."),
    ).toBeTruthy();
    expect(mockedLookup).not.toHaveBeenCalled();
  });
});

describe("HomePage Conócenos", () => {
  it("has one Conócenos block with real photos and the three social links", () => {
    const { container } = render(<HomePage />);

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Conócenos",
    ]);
    const images = Array.from(container.querySelectorAll("img"));
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) {
      const src = img.getAttribute("src") ?? "";
      expect(src.startsWith("/story/")).toBe(true);
      expect(src).not.toContain("saas-");
      expect(existsSync(resolve(__dirname, "../../../../public", src.slice(1)))).toBe(true);
      expect(img.getAttribute("alt")).toBeTruthy();
    }

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([
      "https://www.instagram.com/brillipoint",
      "https://www.tiktok.com/@brillipoint.glitterbar",
      "https://www.facebook.com/profile.php?id=61579380963496",
    ]);
  });

  it("has no prices, quote or WhatsApp", () => {
    const { container } = render(<HomePage />);
    const text = container.textContent ?? "";

    expect(text).not.toMatch(/whatsapp|cotiza|\$\s?\d|precio|quiénes somos/i);
    expect(container.querySelector("a[href*='wa.me'], a[href*='whatsapp']")).toBeNull();
  });
});

describe("home route", () => {
  it("renders the page inside the layout-less shell", () => {
    expect(typeof Home).toBe("function");
    expect(typeof (Home as unknown as { getLayout: unknown }).getLayout).toBe("function");
  });
});
