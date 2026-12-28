// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { router, copyText } = vi.hoisted(() => ({
  router: { isReady: true, query: {} as Record<string, string> },
  copyText: vi.fn(),
}));

vi.mock("next/router", () => ({ useRouter: () => router }));
vi.mock("@layout/index", () => ({ default: ({ children }: any) => children }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../features/brand-manual/utils/clipboard", () => ({ copyText }));
vi.mock("../api/services/eventsService", () => ({
  createEvent: vi.fn(),
  getEvents: vi.fn(),
}));
vi.mock("../api/services/contractService", () => ({ getContracts: vi.fn() }));
vi.mock("../api/services/eventTypesService", () => ({ getEventTypes: vi.fn() }));
vi.mock("../api/services/eventThemesService", () => ({ getEventThemes: vi.fn() }));

import { createEvent, getEvents } from "../api/services/eventsService";
import { getContracts } from "../api/services/contractService";
import { getEventTypes } from "../api/services/eventTypesService";
import { getEventThemes } from "../api/services/eventThemesService";
import EventAdd from "../pages/event-add";

const contracts = [
  {
    id: 12,
    sku: "C-12",
    clientName: "Mariana Ejemplo",
    status: "active",
    eventToken: null,
    bookings: [
      {
        id: 1,
        purpose: "event",
        eventDate: "2099-01-16",
        serviceStartsAt: "2099-01-17T00:00:00.000Z",
        serviceEndsAt: "2099-01-17T05:00:00.000Z",
        venueName: "Jardín Demo",
      },
    ],
  },
  { id: 13, sku: "C-13", clientName: "Carlos Demo", status: "confirmed", eventToken: null, bookings: [] },
  { id: 14, sku: "C-14", clientName: "Cancelado Demo", status: "cancelled", eventToken: null, bookings: [] },
];

const input = (name: RegExp | string) => screen.getByLabelText(name) as HTMLInputElement;
const type = (name: RegExp | string, value: string) =>
  fireEvent.change(input(name), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Crear evento" }));
const chooseContract = async (name = /Mariana Ejemplo/) =>
  fireEvent.click(await screen.findByRole("button", { name }));
const fillParty = (names = "Mariana y Luis") => {
  fireEvent.click(screen.getByRole("radio", { name: "Boda" }));
  type("Festejados", names);
};

beforeEach(() => {
  router.query = {};
  copyText.mockReset().mockResolvedValue(true);
  vi.mocked(createEvent).mockReset();
  vi.mocked(getEvents).mockReset().mockResolvedValue([{ id: 1, key: "Mariana-y-Luis" }] as any);
  vi.mocked(getContracts).mockReset().mockResolvedValue(contracts as any);
  vi.mocked(getEventTypes).mockResolvedValue([
    { id: 3, name: "Boda" },
    { id: 4, name: "Evento Empresarial" },
  ] as any);
  vi.mocked(getEventThemes).mockResolvedValue([
    { id: 7, key: "azul", name: "Azul", tokens: { background: "#001122", text: "#ffffff" } },
  ] as any);
});

describe("EventAdd contract", () => {
  it("lists only contracts that can get an event, with date, schedule and venue", async () => {
    render(<EventAdd />);
    const option = await screen.findByRole("button", { name: /Mariana Ejemplo/ });
    expect(option.textContent).toContain("16");
    expect(option.textContent).toContain("ene 2099");
    expect(option.textContent).toContain("C-12 · 18:00 a 23:00 · Jardín Demo");
    expect(screen.getByRole("button", { name: /Carlos Demo/ }).textContent).toContain("Sin fecha");
    expect(screen.queryByText(/Cancelado Demo/)).toBeNull();
    expect(screen.getByText("2 contratos")).toBeTruthy();
  });

  it("searches contracts and explains an empty result", async () => {
    render(<EventAdd />);
    await screen.findByRole("button", { name: /Mariana Ejemplo/ });
    type(/Buscar por cliente/, "16 ene");
    expect(screen.queryByRole("button", { name: /Carlos Demo/ })).toBeNull();
    expect(screen.getByText("1 contrato")).toBeTruthy();
    type(/Buscar por cliente/, "nadie");
    expect(screen.getByText(/Ningún contrato coincide/)).toBeTruthy();
  });

  it("unlocks the rest and moves the focus when a contract is chosen", async () => {
    render(<EventAdd />);
    await screen.findByRole("button", { name: /Mariana Ejemplo/ });
    expect(input("Festejados").matches(":disabled")).toBe(true);
    await chooseContract();
    expect(input("Festejados").matches(":disabled")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Boda" }));
    fireEvent.click(screen.getByRole("button", { name: "Cambiar contrato" }));
    expect(document.activeElement).toBe(input(/Buscar por cliente/));
  });

  it("warns about a contract without an event date", async () => {
    render(<EventAdd />);
    await chooseContract(/Carlos Demo/);
    expect(screen.getByText(/su galería aparecerá como finalizada/)).toBeTruthy();
  });

  it("starts with the contract of the link", async () => {
    router.query = { contractId: "13" };
    render(<EventAdd />);
    expect(await screen.findByRole("button", { name: "Cambiar contrato" })).toBeTruthy();
    expect(screen.getAllByText("Carlos Demo").length).toBeGreaterThan(0);
  });

  it("explains when the contract of the link cannot get an event", async () => {
    router.query = { contractId: "14" };
    render(<EventAdd />);
    expect(await screen.findByText(/ya tiene evento o no está vigente/)).toBeTruthy();
    expect(input(/Buscar por cliente/)).toBeTruthy();
  });
});

describe("EventAdd key", () => {
  it("suggests a free key from the names until the person edits it", async () => {
    render(<EventAdd />);
    await chooseContract();
    type("Festejados", "Ana y José");
    expect(input("Clave del evento").value).toBe("ana-y-jose");
    type("Festejados", "Mariana y Luis");
    expect(input("Clave del evento").value).toBe("mariana-y-luis-2");
    expect(screen.getByText("Clave disponible")).toBeTruthy();

    type("Clave del evento", "mi-clave");
    type("Festejados", "Otra Persona");
    expect(input("Clave del evento").value).toBe("mi-clave");

    type("Clave del evento", "");
    fireEvent.blur(input("Clave del evento"));
    expect(input("Clave del evento").value).toBe("otra-persona");
  });

  it("flags a taken key next to the field and does not send it", async () => {
    render(<EventAdd />);
    await chooseContract();
    fillParty();
    type("Clave del evento", " MARIANA-y-luis ");
    expect(
      screen.getByText("La clave «MARIANA-y-luis» ya la usa otro evento. Prueba con «mariana-y-luis-2»."),
    ).toBeTruthy();
    expect(input("Clave del evento").getAttribute("aria-invalid")).toBe("true");
    submit();
    expect(createEvent).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input("Clave del evento"));
  });

  it("does not claim a key is free when the events could not be loaded", async () => {
    vi.mocked(getEvents).mockRejectedValue(new Error("network"));
    render(<EventAdd />);
    await chooseContract();
    type("Festejados", "Ana");
    expect(input("Clave del evento").value).toBe("ana");
    expect(screen.queryByText("Clave disponible")).toBeNull();
  });
});

describe("EventAdd party and photobooth", () => {
  it("uses the client name only on request", async () => {
    render(<EventAdd />);
    await chooseContract();
    expect(input("Festejados").value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Usar el nombre del cliente: Mariana Ejemplo" }));
    expect(input("Festejados").value).toBe("Mariana Ejemplo");
  });

  it("asks for the company name in business events", async () => {
    render(<EventAdd />);
    await chooseContract();
    fireEvent.click(screen.getByRole("radio", { name: "Evento Empresarial" }));
    submit();
    expect(input("Nombre de la empresa o del evento")).toBeTruthy();
    expect(screen.getByText("Escribe el nombre de la empresa o del evento.")).toBeTruthy();
  });

  it("shows each theme with its colors", async () => {
    render(<EventAdd />);
    await chooseContract();
    const sample = screen.getByRole("radio", { name: "Azul" }).parentElement!;
    const swatch = within(sample).getByText("Aa");
    expect(swatch.style.background).toBe("rgb(0, 17, 34)");
    expect(swatch.style.color).toBe("rgb(255, 255, 255)");
  });
});

describe("EventAdd submit", () => {
  it("marks what is missing and focuses the first problem", async () => {
    render(<EventAdd />);
    await screen.findByRole("button", { name: /Mariana Ejemplo/ });
    submit();
    expect(screen.getByText("Elige un contrato para continuar.")).toBeTruthy();
    expect(document.activeElement).toBe(input(/Buscar por cliente/));

    await chooseContract();
    submit();
    expect(screen.getByText("Elige el tipo de evento.")).toBeTruthy();
    expect(screen.getByText("Escribe el nombre de los festejados.")).toBeTruthy();
    expect(screen.getByText("Escribe una clave para el evento.")).toBeTruthy();
    expect(screen.getByText("Falta completar o corregir los datos marcados.")).toBeTruthy();
    expect(createEvent).not.toHaveBeenCalled();
  });

  it("sends once, then confirms with the key and the next steps", async () => {
    let resolve!: (value: any) => void;
    vi.mocked(createEvent).mockReturnValue(new Promise((done) => (resolve = done)));
    render(<EventAdd />);
    await chooseContract();
    fillParty("Ana y Leo");
    fireEvent.click(screen.getByRole("radio", { name: "Azul" }));
    fireEvent.click(screen.getByRole("radio", { name: "Pública" }));
    fireEvent.click(screen.getByRole("radio", { name: "3" }));
    const form = document.querySelector("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(createEvent).toHaveBeenCalledTimes(1);
    expect(createEvent).toHaveBeenCalledWith({
      contractId: 12,
      key: "ana-y-leo",
      eventTypeId: 3,
      eventThemeId: 7,
      honoreesNames: "Ana y Leo",
      albumPhrase: "",
      photoCount: 3,
      galleryVisibility: "public",
    });
    expect((screen.getByRole("button", { name: "Creando evento…" }) as HTMLButtonElement).disabled).toBe(true);

    resolve({ id: 42, key: "ana-y-leo", token: "tok" });
    const title = await screen.findByRole("heading", { name: "Evento creado" });
    expect(document.activeElement).toBe(title);
    expect(screen.getByText("16 ene 2099 · Jardín Demo · 3 fotos por sesión · Galería pública")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Personalizar tema" }).getAttribute("href")).toBe("/event-edit/42");
    expect(screen.getByRole("link", { name: /Ver galería/ }).getAttribute("href")).toBe(
      "/fiesta/tok?source=admin_page&cache=off",
    );
    fireEvent.click(screen.getByRole("button", { name: "Copiar clave" }));
    expect(await screen.findByText("Clave copiada")).toBeTruthy();
    expect(copyText).toHaveBeenCalledWith("ana-y-leo");

    fireEvent.click(screen.getByRole("button", { name: "Crear otro evento" }));
    expect(screen.queryByRole("button", { name: /Mariana Ejemplo/ })).toBeNull();
    await chooseContract(/Carlos Demo/);
    type("Festejados", "Ana y Leo");
    expect(input("Clave del evento").value).toBe("ana-y-leo-2");
  });

  it("tells the person to copy by hand when the clipboard is blocked", async () => {
    copyText.mockResolvedValue(false);
    vi.mocked(createEvent).mockResolvedValue({ id: 42, key: "ana", token: "tok" } as any);
    render(<EventAdd />);
    await chooseContract();
    fillParty("Ana");
    submit();
    fireEvent.click(await screen.findByRole("button", { name: "Copiar clave" }));
    expect(await screen.findByText("Copia la clave a mano")).toBeTruthy();
  });

  it("shows a key taken in the meantime next to the field and keeps the form", async () => {
    vi.mocked(createEvent).mockRejectedValue({
      response: { status: 409, data: { code: 32, message: "event key already exists" } },
    });
    render(<EventAdd />);
    await chooseContract();
    fillParty("Ana");
    type(/Frase del álbum/, "Gracias");
    submit();
    expect(
      await screen.findByText("La clave «ana» ya la usa otro evento. Prueba con «ana-2»."),
    ).toBeTruthy();
    // The rejected key stays visible instead of being replaced silently.
    expect(input("Clave del evento").value).toBe("ana");
    expect(input(/Frase del álbum/).value).toBe("Gracias");
    await waitFor(() => expect(document.activeElement).toBe(input("Clave del evento")));
  });

  it("explains that the contract already got an event", async () => {
    vi.mocked(createEvent).mockRejectedValue({
      response: { status: 409, data: { code: 34, message: "this contract already has an event" } },
    });
    render(<EventAdd />);
    await chooseContract();
    fillParty("Ana");
    submit();
    expect(await screen.findByText("Este contrato ya tiene un evento. Elige otro.")).toBeTruthy();
    expect(input("Festejados").value).toBe("Ana");
  });

  it("never shows a raw API message", async () => {
    vi.mocked(createEvent).mockRejectedValue({
      response: { status: 500, data: { message: "Internal server error" } },
    });
    render(<EventAdd />);
    await chooseContract();
    fillParty("Ana");
    submit();
    expect(await screen.findByText(/No pudimos crear el evento/)).toBeTruthy();
    expect(screen.queryByText(/Internal server error/)).toBeNull();
    expect((screen.getByRole("button", { name: "Crear evento" }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("EventAdd loading", () => {
  it("offers a retry when the form data fails to load", async () => {
    vi.mocked(getContracts).mockRejectedValueOnce(new Error("network"));
    render(<EventAdd />);
    expect(await screen.findByText(/No pudimos cargar los datos/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Crear evento" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("button", { name: /Mariana Ejemplo/ })).toBeTruthy();
  });
});
