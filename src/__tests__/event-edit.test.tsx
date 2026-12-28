// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as contracts from "../api/services/contractService";
import * as events from "../api/services/eventsService";
import * as eventThemes from "../api/services/eventThemesService";
import * as eventTypes from "../api/services/eventTypesService";
import { menuItems } from "../Layouts/MenuData";
import EventEditIndex from "../pages/event-edit";
import EventEdit from "../pages/event-edit/[id]";
import EventList from "../pages/event-list";

const replace = vi.hoisted(() => vi.fn());

vi.mock("../api/services/contractService");
vi.mock("../api/services/eventsService");
vi.mock("../api/services/eventThemesService");
vi.mock("../api/services/eventTypesService");
vi.mock("next/router", () => ({
  useRouter: () => ({ query: { id: "42" }, isReady: true, replace }),
}));
vi.mock("@layout/index", () => ({ default: () => null }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../features/events/theme/EventThemeSection", () => ({
  default: () => null,
}));

const WARNING =
  "Si el evento ya está cargado en el iPad, vuelve a cargarlo con la clave nueva. Mientras tanto, los invitados verán el código anterior, que ya no funcionará";

const event = {
  id: 42,
  key: "ana-y-luis",
  token: "tok",
  contractId: 7,
  eventTypeId: 1,
  eventThemeId: 3,
  honoreesNames: "Ana y Luis",
  albumPhrase: "",
  delegateName: "Eva",
  photoCount: 2,
  galleryStatus: "auto",
  galleryVisibility: "private",
  activePhotoCount: 1,
};

const keyField = () =>
  screen.getByLabelText<HTMLInputElement>("Clave del evento");
const type = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

const open = async () => {
  render(<EventEdit />);
  await waitFor(() => expect(keyField().value).toBe("ana-y-luis"));
  await screen.findByRole("option", { name: "Azul" });
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(events.getEventById).mockResolvedValue(event as never);
  vi.mocked(events.getEvents).mockResolvedValue([
    event,
    { ...event, id: 43, key: "Otra", token: "tok-2" },
  ] as never);
  vi.mocked(contracts.getContractById).mockResolvedValue({
    contract: { sku: "C-7", clientName: "Ana" },
  } as never);
  vi.mocked(eventTypes.getEventTypes).mockResolvedValue([
    { id: 1, name: "Boda" },
  ] as never);
  vi.mocked(eventThemes.getEventThemes).mockResolvedValue([
    { id: 3, name: "Azul" },
  ] as never);
});
afterEach(cleanup);

describe("event edit", () => {
  it("warns about the iPad before saving a new key, and saves it", async () => {
    await open();
    expect(screen.queryByText(new RegExp(WARNING))).toBeNull();

    type(keyField(), "ana-luis");
    expect(screen.getByText(new RegExp(WARNING))).toBeTruthy();
    expect(events.updateEventById).not.toHaveBeenCalled();

    save();
    expect(await screen.findByText("Cambios guardados")).toBeTruthy();
    expect(events.updateEventById).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ key: "ana-luis" }),
    );
    expect(screen.queryByText(new RegExp(WARNING))).toBeNull();
  });

  it("marks a taken key next to the field and does not send it", async () => {
    await open();
    type(keyField(), " OTRA ");
    expect(
      screen.getByText(/La clave «OTRA» ya la usa otro evento.*«otra-2»/),
    ).toBeTruthy();
    save();
    await waitFor(() => expect(document.activeElement).toBe(keyField()));
    expect(events.updateEventById).not.toHaveBeenCalled();
  });

  it("does not count the event's own key as taken", async () => {
    await open();
    type(keyField(), "Ana-Y-Luis");
    expect(screen.queryByText(/ya la usa otro evento/)).toBeNull();
  });

  it("explains a key rejected by the API next to the field", async () => {
    vi.mocked(events.updateEventById).mockRejectedValue({
      response: { data: { code: 32, message: "event key already exists" } },
    });
    await open();
    type(keyField(), "nueva");
    save();
    expect(
      await screen.findByText(/La clave «nueva» ya la usa otro evento/),
    ).toBeTruthy();
    expect(keyField().value).toBe("nueva");
    expect(screen.queryByText(/already exists/)).toBeNull();
  });

  it("explains another failure in Spanish and keeps what was written", async () => {
    vi.mocked(events.updateEventById).mockRejectedValue({
      response: { data: { message: "Internal server error" } },
    });
    await open();
    type(screen.getByLabelText("Nombres de festejados"), "Ana y Leo");
    save();
    expect(
      await screen.findByText(/No pudimos guardar los cambios/),
    ).toBeTruthy();
    expect(screen.queryByText(/Internal server error/)).toBeNull();
    expect(screen.getByDisplayValue("Ana y Leo")).toBeTruthy();
  });

  it("removes the theme and the contact", async () => {
    await open();
    type(screen.getByLabelText("Tema del evento"), "");
    type(screen.getByLabelText("Nombre del contacto/delegado"), "");
    save();
    await waitFor(() =>
      expect(events.updateEventById).toHaveBeenCalledWith(
        42,
        expect.objectContaining({ eventThemeId: null, delegateName: null }),
      ),
    );
  });

  it("sends one request for a double click and shows the progress", async () => {
    let finish = () => {};
    vi.mocked(events.updateEventById).mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    await open();
    const button = screen.getByRole("button", { name: "Guardar cambios" });
    fireEvent.click(button);
    fireEvent.click(button);
    const busy = await screen.findByRole("button", { name: "Guardando…" });
    expect(busy.matches(":disabled")).toBe(true);
    await waitFor(() =>
      expect(events.updateEventById).toHaveBeenCalledTimes(1),
    );
    finish();
    await screen.findByRole("button", { name: "Guardar cambios" });
    expect(events.updateEventById).toHaveBeenCalledTimes(1);
  });
});

describe("event edit loading", () => {
  it("offers a retry when types and themes fail, without losing the event", async () => {
    vi.mocked(eventThemes.getEventThemes).mockRejectedValueOnce(new Error("x"));
    render(<EventEdit />);
    const retry = await screen.findByRole("button", { name: "Reintentar" });
    fireEvent.click(retry);
    await screen.findByRole("option", { name: "Azul" });
    expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
    expect(keyField().value).toBe("ana-y-luis");
  });

  it("still edits when the list of events fails", async () => {
    vi.mocked(events.getEvents).mockRejectedValue(new Error("x"));
    await open();
    save();
    await screen.findByText("Cambios guardados");
  });

  it("links back to the list", async () => {
    await open();
    expect(
      screen
        .getByRole("link", { name: /Volver al listado/ })
        .getAttribute("href"),
    ).toBe("/event-list");
  });
});

describe("one place to find events", () => {
  it("drops the edit entry from the menu and keeps the others", () => {
    const menu = menuItems.find(({ label }) => label === "Eventos") as {
      submenu: { link: string }[];
    };
    expect(menu.submenu.map(({ link }) => link)).toEqual([
      "/event-list",
      "/event-add",
    ]);
  });

  it("sends the old search page to the list", () => {
    render(<EventEditIndex />);
    expect(replace).toHaveBeenCalledWith("/event-list");
  });

  it("names the list actions in Spanish", async () => {
    render(<EventList />);
    await screen.findByText("Otra");
    expect(screen.getAllByText("Clave").length).toBeGreaterThan(0);
    expect(
      screen
        .getByRole("link", { name: "Editar evento Otra" })
        .getAttribute("href"),
    ).toBe("/event-edit/43");
    expect(screen.getByRole("link", { name: "Eliminar evento Otra" })).toBeTruthy();
    expect(screen.queryByTitle("Edit")).toBeNull();
    expect(screen.queryByTitle("Delete")).toBeNull();
  });
});
