// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as users from "../../../api/services/usersService";
import * as quoter from "../../../api/services/quoterService";
import type {
  CalculatePayload,
  QuoteFollowUp,
  QuoteResult,
  SavedQuote,
} from "../types";
import { CotizadorPage } from "./CotizadorPage";
import { QuotesPage } from "./QuotesPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");
vi.mock("../../../api/services/contractService");
vi.mock("../../../api/services/usersService");

const album = {
  id: 2,
  name: "Álbum",
  description: "Álbum",
  suggestedPrice: 250,
  active: true,
};
const keychain = {
  id: 5,
  name: "Llavero",
  description: "Llavero",
  suggestedPrice: 20,
  active: true,
};

const answer = (payload: CalculatePayload): QuoteResult => {
  const lines = payload.lines.map((line) => {
    const initial = (line.unitPrice ?? 0) * line.quantity;
    return { initial, gift: 0, discounts: [], total: initial };
  });
  const total = lines.reduce((sum, line) => sum + line.initial, 0);
  return {
    lines,
    discounts: [],
    initial: total,
    savings: 0,
    total,
    complete: true,
    warnings: [],
  };
};

const item = (
  id: number,
  name: string,
  patch: Partial<SavedQuote["items"][number]> = {}
): SavedQuote["items"][number] => ({
  id,
  productId: 2,
  serviceId: null,
  name,
  quantity: 1,
  unitPrice: 200,
  giftUnits: 0,
  promotional: false,
  discounts: [],
  discountAmounts: [],
  initial: 200,
  gift: 0,
  total: 200,
  components: [],
  ...patch,
});

const saved = (patch: Partial<SavedQuote> = {}): SavedQuote => ({
  id: 9,
  contractId: null,
  token: "3f0c6f0e-token",
  brandId: 1,
  brand: { name: "Brillipoint", logoUrl: null },
  customerName: "Ana",
  customerPhone: "5512345678",
  customerEmail: null,
  eventDate: "2027-02-14",
  startTime: null,
  endTime: null,
  validUntil: "2027-01-15",
  status: "active",
  expired: false,
  total: 1700,
  leadSource: null,
  lastFollowUp: null,
  followUps: [],
  discounts: [],
  discountAmounts: [],
  initial: 1700,
  savings: 0,
  transportStatus: "pending_quote",
  transportAmount: null,
  items: [
    item(31, "Álbum"),
    item(32, "Photobooth", {
      productId: null,
      serviceId: 8,
      unitPrice: 1500,
      components: [
        { productId: 2, name: "Álbum", quantity: 1, text: null },
        { productId: null, name: null, quantity: null, text: "2 horas" },
      ],
    }),
  ],
  ...patch,
});

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));
/** The catalogue only shows what is searched. */
const addItem = (name: string, action = "Agregar") => {
  fireEvent.change(screen.getByLabelText("Buscar producto o servicio"), {
    target: { value: name },
  });
  click(`${action} ${name}`);
};
const region = (name: string) => screen.getByRole("region", { name });
const saveButton = (name = "Guardar cotización") =>
  screen.getByRole("button", { name }) as HTMLButtonElement;

const calculated = () =>
  waitFor(() =>
    expect(screen.getByTestId("quote-total").textContent).toBe("$250.00")
  );

const SOURCE = "¿De dónde llegó?";
const followUp = (patch: Partial<QuoteFollowUp> = {}): QuoteFollowUp => ({
  id: 1,
  reason: "price",
  comment: null,
  createdAt: "2026-12-26T18:30:00.000Z",
  author: "Laura Ruiz",
  ...patch,
});

const onCreated = vi.fn();
const writeText = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  vi.mocked(catalog.getCatalogProducts).mockResolvedValue([album, keychain]);
  vi.mocked(catalog.getCatalogServices).mockResolvedValue([]);
  vi.mocked(brands.getBrands).mockResolvedValue([
    { id: 1, name: "Brillipoint" },
    { id: 2, name: "Lusso" },
  ] as never);
  vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
  vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
  vi.mocked(quoter.calculateQuote).mockImplementation(async (payload) =>
    answer(payload)
  );
  vi.mocked(users.getUsers).mockResolvedValue([]);
});

describe("saving a new quote", () => {
  const open = async () => {
    render(<CotizadorPage onCreated={onCreated} />);
    await screen.findByRole("option", { name: "Lusso" });
    addItem("Álbum");
  };

  it("needs only a brand, the customer name and the source", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved({ id: 9 }));
    await open();
    const brand = screen.getByLabelText("Marca") as HTMLSelectElement;
    expect(brand.value).toBe("");
    type("Nombre del cliente", "  Ana  ");
    await waitFor(() =>
      expect(screen.getByTestId("quote-total").textContent).toBe("$250.00")
    );
    type("Marca", "2");
    type(SOURCE, "instagram");
    click("Guardar cotización");

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(9));
    expect(quoter.createQuote).toHaveBeenCalledWith({
      brandId: 2,
      leadSource: "instagram",
      customerName: "Ana",
      customerPhone: null,
      customerEmail: null,
      eventDate: null,
      startTime: null,
      endTime: null,
      transportStatus: "pending_quote",
      transportAmount: null,
      discounts: [],
      days: 5,
      items: [
        {
          productId: 2,
          quantity: 1,
          unitPrice: 250,
          giftUnits: 0,
          promotional: false,
          discounts: [],
        },
      ],
    });
  });

  it("does not save without the source and takes the seller to it", async () => {
    await open();
    await calculated();
    type("Marca", "1");
    type("Nombre del cliente", "Ana");
    click("Guardar cotización");

    screen.getByText("Elige de dónde llegó el cliente.");
    expect(document.activeElement).toBe(screen.getByLabelText(SOURCE));
    expect(quoter.createQuote).not.toHaveBeenCalled();
  });

  it("offers every source", async () => {
    await open();
    const options = within(screen.getByLabelText(SOURCE)).getAllByRole(
      "option"
    );
    expect(options.map((option) => option.textContent)).toEqual([
      "Elige el origen",
      "Facebook",
      "Instagram",
      "Bodas.com",
      "Recomendación",
      "Evento pasado",
      "Expo",
      "Otro",
    ]);
  });

  it("asks for a date and both times when there is a schedule", async () => {
    await open();
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    type("Hora de inicio", "16:00");

    screen.getByText("El horario necesita fecha, inicio y fin.");
    await calculated();
    click("Guardar cotización");
    expect(quoter.createQuote).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(
      screen.getByLabelText("Fecha del evento (opcional)")
    );
  });

  it("marks what is missing only after trying to save", async () => {
    await open();
    await calculated();
    expect(screen.queryByText("Elige la marca.")).toBeNull();
    expect(screen.queryByText("Escribe el nombre del cliente.")).toBeNull();

    click("Guardar cotización");

    const brand = screen.getByLabelText("Marca");
    const name = screen.getByLabelText("Nombre del cliente");
    const source = screen.getByLabelText(SOURCE);
    for (const [field, text] of [
      [brand, "Elige la marca."],
      [name, "Escribe el nombre del cliente."],
      [source, "Elige de dónde llegó el cliente."],
    ] as const) {
      expect(field.getAttribute("aria-invalid")).toBe("true");
      expect(screen.getByText(text).id).toBe(
        field.getAttribute("aria-describedby")
      );
    }
    expect(document.activeElement).toBe(brand);
    expect(quoter.createQuote).not.toHaveBeenCalled();

    type("Marca", "1");
    expect(screen.queryByText("Elige la marca.")).toBeNull();
  });

  it("says that a product or service is missing", async () => {
    render(<CotizadorPage onCreated={onCreated} />);
    await screen.findByRole("option", { name: "Lusso" });
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    click("Guardar cotización");

    screen.getByText("Agrega al menos un producto o servicio.");
    expect(quoter.createQuote).not.toHaveBeenCalled();

    addItem("Álbum");
    expect(
      screen.queryByText("Agrega al menos un producto o servicio.")
    ).toBeNull();
  });

  it("says that a price is missing", async () => {
    vi.mocked(quoter.calculateQuote).mockImplementation(async (payload) => ({
      ...answer(payload),
      complete: false,
    }));
    await open();
    await calculated();
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    click("Guardar cotización");

    screen.getByText("Captura los precios que faltan.");
    expect(quoter.createQuote).not.toHaveBeenCalled();
  });

  it("does not save with days out of range", async () => {
    await open();
    await calculated();
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    type("Días de vigencia", "366");
    click("Guardar cotización");

    screen.getByText("Escribe de 0 a 365 días.");
    expect(quoter.createQuote).not.toHaveBeenCalled();
  });

  it("shows the day the quote expires, in Mexico City", async () => {
    await open();
    // Already the 25th in UTC.
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-25T02:00:00Z"));
    type("Días de vigencia", "0");
    screen.getByText("Vence el 24 de diciembre de 2026.");
    type("Días de vigencia", "8");
    screen.getByText("Vence el 1 de enero de 2027.");
    vi.mocked(Date.now).mockRestore();
  });

  it("says why the quote was not saved", async () => {
    vi.mocked(quoter.createQuote).mockRejectedValue(new Error("boom"));
    await open();
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    await calculated();
    click("Guardar cotización");

    await screen.findByText("No se pudo guardar la cotización.");
    expect(onCreated).not.toHaveBeenCalled();
  });
});

describe("contact data when saving", () => {
  const open = async () => {
    render(<CotizadorPage onCreated={onCreated} />);
    await screen.findByRole("option", { name: "Lusso" });
    addItem("Álbum");
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    await calculated();
  };
  const describedBy = (label: string) => {
    const field = screen.getByLabelText(label);
    const id = field.getAttribute("aria-describedby");
    return { field, text: id ? document.getElementById(id)?.textContent : "" };
  };

  it("shows a phone without 10 digits beside its field and does not save", async () => {
    await open();
    type("Teléfono (opcional)", "55123");
    click("Guardar cotización");

    const { field, text } = describedBy("Teléfono (opcional)");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(text).toBe("El teléfono debe tener 10 dígitos.");
    expect(quoter.createQuote).not.toHaveBeenCalled();
    expect(
      (screen.getByLabelText("Nombre del cliente") as HTMLInputElement).value
    ).toBe("Ana");
    expect((field as HTMLInputElement).value).toBe("55123");
  });

  it("shows an invalid email beside its field and does not save", async () => {
    await open();
    type("Correo (opcional)", "ana@");
    click("Guardar cotización");

    const { field, text } = describedBy("Correo (opcional)");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(text).toBe(
      "Escribe un correo válido, por ejemplo nombre@correo.com."
    );
    expect(quoter.createQuote).not.toHaveBeenCalled();
  });

  it("clears the error once the field is corrected", async () => {
    await open();
    type("Teléfono (opcional)", "55123");
    click("Guardar cotización");

    type("Teléfono (opcional)", "5512345678");

    expect(
      screen.getByLabelText("Teléfono (opcional)").getAttribute("aria-invalid")
    ).not.toBe("true");
    expect(screen.queryByText("El teléfono debe tener 10 dígitos.")).toBeNull();
  });

  it("stops taking digits once the phone has 10", async () => {
    await open();
    const phone = () =>
      (screen.getByLabelText("Teléfono (opcional)") as HTMLInputElement).value;
    type("Teléfono (opcional)", "5512345678");
    type("Teléfono (opcional)", "55123456789");
    expect(phone()).toBe("5512345678");

    // A digit typed in the middle must not push the last one out.
    type("Teléfono (opcional)", "55912345678");
    expect(phone()).toBe("5512345678");

    type("Teléfono (opcional)", "551234567");
    expect(phone()).toBe("551234567");
  });

  it("drops the country code of a pasted phone instead of cutting its end", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved());
    await open();
    type("Teléfono (opcional)", "+52 55 1234 5678");
    click("Guardar cotización");

    await waitFor(() => expect(quoter.createQuote).toHaveBeenCalled());
    expect(vi.mocked(quoter.createQuote).mock.calls[0][0]).toMatchObject({
      customerPhone: "5512345678",
    });
  });

  it("saves with only a phone, sent as 10 digits", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved());
    await open();
    type("Teléfono (opcional)", "55 1234 5678");
    click("Guardar cotización");

    await waitFor(() => expect(quoter.createQuote).toHaveBeenCalled());
    expect(vi.mocked(quoter.createQuote).mock.calls[0][0]).toMatchObject({
      customerPhone: "5512345678",
      customerEmail: null,
    });
  });

  it("saves with only an email", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved());
    await open();
    type("Correo (opcional)", "ana@example.com");
    click("Guardar cotización");

    await waitFor(() => expect(quoter.createQuote).toHaveBeenCalled());
    expect(vi.mocked(quoter.createQuote).mock.calls[0][0]).toMatchObject({
      customerPhone: null,
      customerEmail: "ana@example.com",
    });
  });

  it("flags a stored phone that is not 10 digits when saving, without crashing", async () => {
    vi.mocked(quoter.getQuote).mockResolvedValue(
      saved({ customerPhone: "+52 1234" })
    );
    render(<CotizadorPage quoteId={9} />);
    await screen.findByRole("option", { name: "Lusso" });
    await waitFor(() =>
      expect(saveButton("Guardar cambios").disabled).toBe(false)
    );

    click("Guardar cambios");

    expect(describedBy("Teléfono (opcional)").text).toBe(
      "El teléfono debe tener 10 dígitos."
    );
    expect(quoter.updateQuote).not.toHaveBeenCalled();
  });
});

describe("the transport of a quote", () => {
  const STATUS = "Estado del traslado";
  const AMOUNT = "Monto aproximado (MXN)";
  const PROBLEM = "Escribe un monto mayor que cero, con máximo dos decimales.";
  const openNew = async () => {
    render(<CotizadorPage onCreated={onCreated} />);
    await screen.findByRole("option", { name: "Lusso" });
    addItem("Álbum");
    type("Marca", "1");
    type(SOURCE, "instagram");
    type("Nombre del cliente", "Ana");
    await calculated();
  };
  const openSaved = async (quote: SavedQuote) => {
    vi.mocked(quoter.getQuote).mockResolvedValue(quote);
    vi.mocked(quoter.updateQuote).mockResolvedValue(quote);
    render(<CotizadorPage quoteId={quote.id} />);
    await screen.findByRole("option", { name: "Lusso" });
  };
  const saveChanges = () =>
    waitFor(() => {
      fireEvent.click(saveButton("Guardar cambios"));
      expect(quoter.updateQuote).toHaveBeenCalledTimes(1);
    });

  it("starts pending, offers the three options and asks no amount", async () => {
    await openNew();
    const status = screen.getByLabelText(STATUS) as HTMLSelectElement;
    expect(status.value).toBe("pending_quote");
    expect(
      within(status)
        .getAllByRole("option")
        .map((option) => option.textContent)
        .sort()
    ).toEqual(["Cotizado", "Incluido sin costo", "Por cotizar"]);
    expect(screen.queryByLabelText(AMOUNT)).toBeNull();
  });

  it("saves the quoted amount", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved());
    await openNew();
    type(STATUS, "quoted");
    type(AMOUNT, "850.50");
    click("Guardar cotización");

    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(quoter.createQuote).toHaveBeenCalledWith(
      expect.objectContaining({
        transportStatus: "quoted",
        transportAmount: 850.5,
      })
    );
  });

  it.each(["", "0", "-5", "10.555"])(
    "does not save as quoted with the amount %j and takes the seller to it",
    async (amount) => {
      await openNew();
      type(STATUS, "quoted");
      type(AMOUNT, amount);
      expect(screen.queryByText(PROBLEM)).toBeNull();
      click("Guardar cotización");

      const field = screen.getByLabelText(AMOUNT);
      expect(screen.getByText(PROBLEM).id).toBe(
        field.getAttribute("aria-describedby")
      );
      expect(field.getAttribute("aria-invalid")).toBe("true");
      expect(document.activeElement).toBe(field);
      expect(quoter.createQuote).not.toHaveBeenCalled();

      type(AMOUNT, "300");
      expect(screen.queryByText(PROBLEM)).toBeNull();
    }
  );

  it("opens with what was saved and keeps it", async () => {
    await openSaved(saved({ transportStatus: "quoted", transportAmount: 850 }));
    expect((screen.getByLabelText(AMOUNT) as HTMLInputElement).value).toBe(
      "850"
    );
    await saveChanges();
    expect(quoter.updateQuote).toHaveBeenCalledWith(
      9,
      expect.objectContaining({
        transportStatus: "quoted",
        transportAmount: 850,
      })
    );
  });

  it.each(["pending_quote", "included"])(
    "drops the amount when it goes to %s",
    async (status) => {
      await openSaved(
        saved({ transportStatus: "quoted", transportAmount: 850 })
      );
      type(STATUS, status);
      expect(screen.queryByLabelText(AMOUNT)).toBeNull();
      await saveChanges();
      expect(quoter.updateQuote).toHaveBeenCalledWith(
        9,
        expect.objectContaining({
          transportStatus: status,
          transportAmount: null,
        })
      );
    }
  );
});

describe("the customer link", () => {
  const link = `${window.location.origin}/reserva/3f0c6f0e-token`;

  it("stays in view right after the first save", async () => {
    vi.mocked(quoter.createQuote).mockResolvedValue(saved());
    render(<CotizadorPage onCreated={onCreated} />);
    await screen.findByRole("option", { name: "Lusso" });
    addItem("Álbum");
    type("Marca", "1");
    type(SOURCE, "facebook");
    type("Nombre del cliente", "Ana");
    await calculated();
    click("Guardar cotización");

    await screen.findByText(link);
    click("Copiar enlace");
    await screen.findByText("Enlace copiado.");
    expect(writeText).toHaveBeenCalledWith(link);
  });

  it("is in view when the saved quote opens", async () => {
    vi.mocked(quoter.getQuote).mockResolvedValue(saved());
    render(<CotizadorPage quoteId={9} />);

    await screen.findByText(link);
    screen.getByRole("button", { name: "Copiar enlace" });
  });
});

describe("a saved quote", () => {
  const open = async (quote = saved()) => {
    vi.mocked(quoter.getQuote).mockResolvedValue(quote);
    render(<CotizadorPage quoteId={quote.id} />);
    await screen.findByRole("region", { name: "Vigencia y enlace" });
    await screen.findByRole("option", { name: "Lusso" });
  };

  it("updates the same quote, keeping what was already offered", async () => {
    vi.mocked(quoter.updateQuote).mockResolvedValue(saved());
    await open();
    click("Quitar renglón Álbum");
    fireEvent.change(screen.getByLabelText("Buscar producto o servicio"), {
      target: { value: "Llavero" },
    });
    fireEvent.change(
      screen.getByLabelText("Cantidad de Llavero para agregar"),
      {
        target: { value: "50" },
      }
    );
    addItem("Llavero");
    // Nothing is saved until the new total arrives.
    await waitFor(() => {
      fireEvent.click(saveButton("Guardar cambios"));
      expect(quoter.updateQuote).toHaveBeenCalledTimes(1);
    });

    await screen.findByText("Cambios guardados.");
    expect(quoter.createQuote).not.toHaveBeenCalled();
    expect(quoter.updateQuote).toHaveBeenCalledWith(9, {
      brandId: 1,
      customerName: "Ana",
      customerPhone: "5512345678",
      customerEmail: null,
      eventDate: "2027-02-14",
      startTime: null,
      endTime: null,
      transportStatus: "pending_quote",
      transportAmount: null,
      discounts: [],
      items: [
        {
          id: 32,
          serviceId: 8,
          quantity: 1,
          unitPrice: 1500,
          giftUnits: 0,
          promotional: false,
          discounts: [],
        },
        {
          productId: 5,
          quantity: 50,
          unitPrice: 20,
          giftUnits: 0,
          promotional: false,
          discounts: [],
        },
      ],
    });
  });

  it("copies its public link", async () => {
    await open();
    click("Copiar enlace");

    await screen.findByText("Enlace copiado.");
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/reserva/3f0c6f0e-token`
    );
  });

  it("renews from today with the chosen days", async () => {
    vi.mocked(quoter.renewQuote).mockResolvedValue(
      saved({ validUntil: "2027-01-18" })
    );
    await open(saved({ expired: true }));
    const card = region("Vigencia y enlace");
    within(card).getByText("Vencida");
    type("Días de vigencia", "1");
    click("Renovar", card);

    await within(card).findByText("Vigente");
    within(card).getByText(/18 de enero de 2027/);
    expect(quoter.renewQuote).toHaveBeenCalledWith(9, 1);
  });

  it("shows the day the quote would expire if renewed", async () => {
    await open(saved({ expired: true }));
    const card = region("Vigencia y enlace");
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-25T02:00:00Z"));
    type("Días de vigencia", "8");
    within(card).getByText("Días desde hoy: vencerá el 1 de enero de 2027.");
    type("Días de vigencia", "366");
    within(card).getByText("Escribe de 0 a 365 días.");
    vi.mocked(Date.now).mockRestore();
  });

  it("cancels with a reason after confirming and reactivates", async () => {
    vi.mocked(quoter.cancelQuote).mockResolvedValue(
      saved({
        status: "cancelled",
        followUps: [followUp({ reason: "other_service" })],
      })
    );
    vi.mocked(quoter.reactivateQuote).mockResolvedValue(saved());
    await open();
    const card = region("Vigencia y enlace");
    click("Cancelar cotización", card);
    type("Motivo de la cancelación", "other_service");
    fireEvent.change(
      within(screen.getByRole("dialog")).getByLabelText(
        "Comentario (opcional)"
      ),
      { target: { value: "  Quiere cabina 360  " } }
    );
    click("Sí, cancelar");

    await within(card).findByText("Cancelada");
    expect(quoter.cancelQuote).toHaveBeenCalledWith(9, {
      reason: "other_service",
      comment: "Quiere cabina 360",
    });
    within(region("Seguimiento")).getByRole("listitem");
    click("Reactivar", card);
    await within(card).findByText("Vigente");
    expect(quoter.reactivateQuote).toHaveBeenCalledWith(9, 5);
  });

  it("does not cancel without a reason", async () => {
    await open();
    click("Cancelar cotización", region("Vigencia y enlace"));
    click("Sí, cancelar");

    const reason = screen.getByLabelText("Motivo de la cancelación");
    expect(screen.getByText("Elige el motivo.").id).toBe(
      reason.getAttribute("aria-describedby")
    );
    expect(document.activeElement).toBe(reason);
    expect(quoter.cancelQuote).not.toHaveBeenCalled();
  });

  it("keeps the reason and comment when cancelling fails", async () => {
    vi.mocked(quoter.cancelQuote).mockRejectedValue(new Error("boom"));
    await open();
    const card = region("Vigencia y enlace");
    click("Cancelar cotización", card);
    type("Motivo de la cancelación", "date");
    click("Sí, cancelar");
    await within(card).findByText("No se pudo actualizar la cotización.");

    click("Cancelar cotización", card);
    expect(
      (screen.getByLabelText("Motivo de la cancelación") as HTMLSelectElement)
        .value
    ).toBe("date");
  });

  it("corrects the source", async () => {
    vi.mocked(quoter.updateQuote).mockResolvedValue(saved());
    await open(saved({ leadSource: "facebook" }));
    const source = screen.getByLabelText(SOURCE) as HTMLSelectElement;
    expect(source.value).toBe("facebook");
    type(SOURCE, "referral");
    await waitFor(() => {
      fireEvent.click(saveButton("Guardar cambios"));
      expect(quoter.updateQuote).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(quoter.updateQuote).mock.calls[0][1]).toMatchObject({
      leadSource: "referral",
    });
  });

  it("saves an older quote without asking for its source", async () => {
    vi.mocked(quoter.updateQuote).mockResolvedValue(saved());
    await open();
    within(screen.getByLabelText(SOURCE)).getByText("Sin registrar");
    await waitFor(() => {
      fireEvent.click(saveButton("Guardar cambios"));
      expect(quoter.updateQuote).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(quoter.updateQuote).mock.calls[0][1]).not.toHaveProperty(
      "leadSource"
    );
  });
});

describe("the follow-up of a quote", () => {
  const open = async (quote = saved()) => {
    vi.mocked(quoter.getQuote).mockResolvedValue(quote);
    render(<CotizadorPage quoteId={quote.id} />);
    return screen.findByRole("region", { name: "Seguimiento" });
  };
  const REASON = "¿Qué contestó el cliente?";

  it("keeps the first answer when a second one is recorded", async () => {
    const first = followUp();
    vi.mocked(quoter.addQuoteFollowUp).mockResolvedValue(
      saved({
        followUps: [
          followUp({
            id: 2,
            reason: "no_answer",
            comment: "Le marqué dos veces",
            createdAt: "2026-12-28T18:30:00.000Z",
            author: "Beto Díaz",
          }),
          first,
        ],
      })
    );
    const card = await open(saved({ followUps: [first] }));
    type(REASON, "no_answer");
    type("Comentario (opcional)", "Le marqué dos veces");
    click("Registrar seguimiento", card);

    await within(card).findByText("Seguimiento registrado.");
    expect(quoter.addQuoteFollowUp).toHaveBeenCalledWith(9, {
      reason: "no_answer",
      comment: "Le marqué dos veces",
    });
    const [second, previous] = within(card)
      .getAllByRole("listitem")
      .map((entry) => entry.textContent);
    expect(second).toContain("No contesta");
    expect(second).toContain("Le marqué dos veces");
    expect(second).toContain("28 de diciembre de 2026");
    expect(second).toContain("Beto Díaz");
    expect(previous).toContain("Precio");
    expect(previous).toContain("26 de diciembre de 2026");
    expect(previous).toContain("Laura Ruiz");
    expect((screen.getByLabelText(REASON) as HTMLSelectElement).value).toBe("");
  });

  it("asks for the reason", async () => {
    const card = await open();
    click("Registrar seguimiento", card);

    within(card).getByText("Elige el motivo.");
    expect(document.activeElement).toBe(screen.getByLabelText(REASON));
    expect(quoter.addQuoteFollowUp).not.toHaveBeenCalled();
  });

  it("keeps what was written when it could not be recorded", async () => {
    vi.mocked(quoter.addQuoteFollowUp).mockRejectedValue(new Error("boom"));
    const card = await open();
    type(REASON, "price");
    type("Comentario (opcional)", "Pide descuento");
    click("Registrar seguimiento", card);

    await within(card).findByText("No se pudo registrar el seguimiento.");
    expect(
      (screen.getByLabelText("Comentario (opcional)") as HTMLTextAreaElement)
        .value
    ).toBe("Pide descuento");
  });

  it.each([
    ["expired", saved({ expired: true })],
    ["cancelled", saved({ status: "cancelled" })],
  ])("can be recorded on a quote that is %s", async (_, quote) => {
    const card = await open(quote);
    within(card).getByRole("button", { name: "Registrar seguimiento" });
  });

  it("only shows the history once the quote is a contract", async () => {
    const card = await open(saved({ contractId: 44, followUps: [followUp()] }));
    within(card).getByRole("listitem");
    expect(within(card).queryByRole("button")).toBeNull();
  });
});

describe("QuotesPage", () => {
  it("lists every quote and searches by customer name", async () => {
    vi.mocked(quoter.getQuotes).mockImplementation(async (search) =>
      search ? [] : [saved({ expired: true })]
    );
    render(<QuotesPage />);

    await screen.findByText("No hay cotizaciones vigentes.", { exact: false });
    fireEvent.click(screen.getByLabelText("Mostrar vencidas"));
    const row = screen.getByText("Ana").closest("tr") as HTMLElement;
    within(row).getByText("Vencida");
    within(row).getByText("$1,700.00");
    expect(
      within(row).getByRole("link", { name: "Editar" }).getAttribute("href")
    ).toBe("/cotizador/9");

    type("Buscar por nombre del cliente", "beto");
    await screen.findByText("No hay cotizaciones.");
    expect(quoter.getQuotes).toHaveBeenLastCalledWith("beto");
  });
});

describe("QuotesPage source and follow-up", () => {
  const row = async (quote: SavedQuote) => {
    vi.mocked(quoter.getQuotes).mockResolvedValue([quote]);
    render(<QuotesPage />);
    return (await screen.findByText("Ana")).closest("tr") as HTMLElement;
  };

  it("shows the source and the last follow-up", async () => {
    const found = await row(
      saved({ leadSource: "bodas_com", lastFollowUp: followUp() })
    );
    within(found).getByText("Bodas.com");
    within(found).getByText("Precio");
    within(found).getByText(/26 de diciembre de 2026/);
  });

  it("says when an older quote has neither", async () => {
    const found = await row(saved());
    within(found).getByText("Sin registrar");
    within(found).getByText("Sin seguimiento");
  });
});

describe("QuotesPage links", () => {
  const link = `${window.location.origin}/reserva/3f0c6f0e-token`;
  const open = async () => {
    vi.mocked(quoter.getQuotes).mockResolvedValue([saved()]);
    render(<QuotesPage />);
    return (await screen.findByText("Ana")).closest("tr") as HTMLElement;
  };

  it("opens the public page from the customer name in a new tab", async () => {
    const row = await open();

    const anchor = within(row).getByRole("link", { name: "Ana" });
    expect(anchor.getAttribute("href")).toBe("/reserva/3f0c6f0e-token");
    expect(anchor.getAttribute("target")).toBe("_blank");
    expect(anchor.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("copies the link beside «Editar» and announces it", async () => {
    const row = await open();

    click("Copiar enlace", row);

    expect((await screen.findByRole("status")).textContent).toBe(
      "Enlace copiado."
    );
    expect(writeText).toHaveBeenCalledWith(link);
  });

  it("announces when the link could not be copied", async () => {
    writeText.mockRejectedValue(new Error("blocked"));
    const row = await open();

    click("Copiar enlace", row);

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain(
        "No se pudo copiar el enlace"
      )
    );
  });
});

describe("QuotesPage expired quotes", () => {
  const current = saved({ id: 1, customerName: "Vigente Ana", expired: false });
  const expired = saved({ id: 2, customerName: "Vencida Beto", expired: true });
  const converted = saved({
    id: 3,
    customerName: "Convertida Carla",
    expired: true,
    contractId: 44,
  });
  const check = () =>
    screen.getByLabelText("Mostrar vencidas") as HTMLInputElement;

  beforeEach(() => {
    vi.mocked(quoter.getQuotes).mockResolvedValue([
      current,
      expired,
      converted,
    ]);
  });

  it("hides them by default but never hides one already turned into a contract", async () => {
    render(<QuotesPage />);

    await screen.findByText("Vigente Ana");
    screen.getByText("Convertida Carla");
    expect(screen.queryByText("Vencida Beto")).toBeNull();
    expect(check().checked).toBe(false);
  });

  it("shows them with «Mostrar vencidas»", async () => {
    render(<QuotesPage />);
    await screen.findByText("Vigente Ana");

    fireEvent.click(check());

    screen.getByText("Vencida Beto");
    fireEvent.click(check());
    expect(screen.queryByText("Vencida Beto")).toBeNull();
  });

  it("always shows them while searching by customer", async () => {
    vi.mocked(quoter.getQuotes).mockImplementation(async (search) =>
      search ? [expired] : [current]
    );
    render(<QuotesPage />);
    await screen.findByText("Vigente Ana");

    type("Buscar por nombre del cliente", "beto");

    await screen.findByText("Vencida Beto");
    expect(check().checked).toBe(false);
  });

  it("says that expired quotes are hidden when nothing else is left", async () => {
    vi.mocked(quoter.getQuotes).mockResolvedValue([expired]);
    render(<QuotesPage />);

    expect((await screen.findByText(/vencida oculta/)).textContent).toContain(
      "1 cotización vencida oculta"
    );
    expect(screen.queryByText("No hay cotizaciones.")).toBeNull();
  });
});
