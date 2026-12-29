// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as contracts from "../api/services/contractService";
import * as notes from "../api/services/notesService";
import * as payments from "../api/services/paymentService";
import * as prepProfile from "../api/services/prepProfileService";
import ContractRoute from "../pages/contracts/[id]";

const router = vi.hoisted(() => ({
  isReady: true,
  query: { id: "7" } as Record<string, string>,
  push: vi.fn(),
}));

const copyText = vi.hoisted(() => vi.fn());

vi.mock("next/router", () => ({ useRouter: () => router }));
vi.mock("../features/brand-manual/utils/clipboard", () => ({ copyText }));
vi.mock("../api/services/contractService");
vi.mock("../api/services/notesService");
vi.mock("../api/services/paymentService");
vi.mock("../api/services/prepProfileService");
vi.mock("@layout/index", () => ({ default: () => null }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../features/contracts/components/ScheduleBookingModal", () => ({
  ScheduleBookingModal: ({ show, contract, onCreated }: any) =>
    show ? (
      <button onClick={onCreated}>{`Schedule ${contract.sku}`}</button>
    ) : null,
}));

const detail = (contract: object = {}, over: object = {}) => ({
  contract: {
    id: 7,
    sku: "C-7",
    clientName: "Ana",
    clientPhone: "5512345678",
    clientEmail: "ana@example.test",
    token: "tok-7",
    status: "confirmed",
    origin: "quoter",
    total: 5000,
    transportStatus: "pending_quote",
    transportAmount: null,
    eventToken: null,
    ...contract,
  },
  items: [],
  extras: [],
  payments: [],
  paidAmount: 2000,
  balanceDue: 3000,
  bookings: [],
  ...over,
});

const payment = {
  id: 1,
  contractId: 7,
  method: "cash",
  amount: 100,
  receivedAt: "2030-01-01T10:00:00.000Z",
  note: null,
  reference: null,
  receiptUrl: "/receipt.pdf",
};

const note = (id: number, kind: string, content: string) => ({
  id,
  kind,
  content,
  scope: "contract",
});

const httpError = (status: number) =>
  new AxiosError("Request failed", String(status), undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: {},
  });

const loads = (...details: object[]) => {
  for (const value of details.slice(0, -1)) {
    vi.mocked(contracts.getContractById).mockResolvedValueOnce(value as never);
  }
  vi.mocked(contracts.getContractById).mockResolvedValue(
    details.at(-1) as never,
  );
};

const open = async () => {
  render(<ContractRoute />);
  await screen.findByRole("region", { name: "Resumen" });
};

const region = (name: string) => within(screen.getByRole("region", { name }));
const button = (name: string) => screen.queryByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name)!);
const dialog = () => within(screen.getByRole("dialog"));

beforeEach(() => {
  vi.resetAllMocks();
  copyText.mockResolvedValue(true);
  router.isReady = true;
  router.query = { id: "7" };
  vi.mocked(notes.getContractNotes).mockResolvedValue([]);
  vi.mocked(prepProfile.getStaffPrepProfile).mockResolvedValue({
    contractId: 7,
    answers: {},
    locked: {},
  } as never);
});
afterEach(cleanup);

describe("contract page", () => {
  it("shows the client, the event and the balance in the summary", async () => {
    loads(
      detail(
        { transportStatus: "quoted", transportAmount: 800 },
        {
          items: [
            { id: 1, nameSnapshot: "Glam", quantity: 2, finalPriceSnapshot: 4500 },
          ],
          extras: [
            {
              id: 1,
              nameSnapshot: "Llaveros",
              quantity: 10,
              finalPriceSnapshot: 0,
              isGift: true,
            },
          ],
          bookings: [
            { id: 1, purpose: "other", eventDate: "2027-01-05", venueName: "X" },
            {
              id: 2,
              purpose: "event",
              eventDate: "2027-03-01",
              venueName: "Salón Luz",
            },
          ],
        },
      ),
    );
    await open();
    expect(contracts.getContractById).toHaveBeenCalledWith(7);
    const summary = region("Resumen");
    for (const text of [
      "Ana",
      "5512345678",
      "ana@example.test",
      "01 de marzo de 2027",
      "Salón Luz",
      "Glam",
      "$4,500",
      "Llaveros",
      "Regalo",
      "$5,000",
      "$800",
      "$2,000",
      "$3,000",
    ]) {
      expect(summary.getByText(text)).toBeTruthy();
    }
    for (const name of [
      "Pagos y traslado",
      "Cuestionario",
      "Notas",
      "Evento",
    ]) {
      expect(screen.getByRole("region", { name })).toBeTruthy();
    }
  });

  it("shows what was sold in the quoter", async () => {
    loads(
      detail(
        {},
        {
          sale: {
            items: [
              {
                name: "Beauty Bar",
                quantity: 1,
                unitPrice: 5000,
                initial: 5000,
                total: 5000,
                giftUnits: 0,
                gift: 0,
                discounts: [],
                discountAmounts: [],
                components: [],
              },
            ],
            discounts: [],
            discountAmounts: [],
          },
        },
      ),
    );
    await open();
    expect(region("Resumen").getByText("Beauty Bar")).toBeTruthy();
  });

  it("tells a missing contract apart from a failed load", async () => {
    vi.mocked(contracts.getContractById).mockRejectedValueOnce(httpError(404));
    render(<ContractRoute />);
    expect(await screen.findByText("No encontramos este contrato.")).toBeTruthy();
    cleanup();

    vi.mocked(contracts.getContractById).mockRejectedValueOnce(httpError(500));
    loads(detail());
    render(<ContractRoute />);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se pudo cargar el contrato.",
    );
    click("Reintentar");
    expect(await screen.findByRole("region", { name: "Resumen" })).toBeTruthy();
  });

  it("does not request a contract with an invalid id", async () => {
    router.query = { id: "abc" };
    render(<ContractRoute />);
    expect(await screen.findByText("No encontramos este contrato.")).toBeTruthy();
    expect(contracts.getContractById).not.toHaveBeenCalled();
  });

  it("opens the reservation from the folio and copies its link", async () => {
    loads(detail());
    await open();
    expect(
      screen.getByRole("link", { name: "C-7" }).getAttribute("href"),
    ).toBe("/reserva/tok-7");
    click("Copiar enlace de la reserva C-7");
    expect(await screen.findByText("Enlace copiado.")).toBeTruthy();
    expect(copyText).toHaveBeenCalledWith(
      `${window.location.origin}/reserva/tok-7`,
    );
  });

  it("shows the reservation link when it cannot be copied", async () => {
    copyText.mockResolvedValue(false);
    loads(detail());
    await open();
    click("Copiar enlace de la reserva C-7");
    expect(
      await screen.findByText(
        `No se pudo copiar el enlace: ${window.location.origin}/reserva/tok-7`,
      ),
    ).toBeTruthy();
  });

  it("schedules on the contract", async () => {
    loads(detail());
    await open();
    click("Agendar");
    click("Schedule C-7");
    await waitFor(() =>
      expect(contracts.getContractById).toHaveBeenCalledTimes(2),
    );
  });
});

describe("contract page: event", () => {
  it.each([
    ["active", null, true],
    ["confirmed", null, true],
    ["confirmed", "tok-event", false],
    ["cancelled", null, false],
    ["finalized", null, false],
  ] as const)(
    "offers creating the event for a %s contract with event %s: %s",
    async (status, eventToken, offered) => {
      loads(detail({ status, eventToken }));
      await open();
      const href = (name: string) =>
        region("Evento").queryByRole("link", { name })?.getAttribute("href") ??
        null;
      expect(href("Crear evento")).toBe(
        offered ? "/event-add?contractId=7" : null,
      );
      expect(href("Abrir evento")).toBe(
        eventToken ? "/fiesta/tok-event?source=admin_page&cache=off" : null,
      );
    },
  );
});

describe("contract page: payments", () => {
  it.each([
    ["quoter", "cancelled", true],
    ["legacy", "cancelled", false],
    ["quoter", "confirmed", false],
  ] as const)(
    "shows payments for a %s %s contract",
    async (origin, status, readOnly) => {
      loads(
        detail({ origin, status }, { balanceDue: 2999.5, payments: [payment] }),
      );
      await open();
      const section = region("Pagos y traslado");
      expect(section.getByText("Ver comprobante")).toBeTruthy();
      expect(!!section.queryByText("Pago cancelado")).toBe(readOnly);
      expect(!!section.queryByText("Agregar pago")).toBe(!readOnly);
      const balance = origin === "quoter" ? "$2,999.50" : "$3,000";
      expect(!!section.queryByText(balance)).toBe(!readOnly);
      expect(!!region("Resumen").queryByText(balance)).toBe(!readOnly);
      for (const name of ["Editar", "Eliminar"]) {
        expect(section.getByRole("button", { name }).matches(":disabled")).toBe(
          readOnly,
        );
      }
    },
  );

  it("updates the summary after deleting a payment", async () => {
    loads(detail({}, { payments: [payment] }), detail({}, { balanceDue: 3100 }));
    await open();
    fireEvent.click(
      region("Pagos y traslado").getByRole("button", { name: "Eliminar" }),
    );
    expect(payments.deletePayment).not.toHaveBeenCalled();
    fireEvent.click(dialog().getByRole("button", { name: "Eliminar" }));
    expect(await region("Resumen").findByText("$3,100")).toBeTruthy();
    expect(payments.deletePayment).toHaveBeenCalledWith(7, 1);
  });

  it("updates the summary after quoting the transport", async () => {
    loads(
      detail(),
      detail(
        { transportStatus: "quoted", transportAmount: 800 },
        { balanceDue: 3800 },
      ),
    );
    await open();
    const section = region("Pagos y traslado");
    fireEvent.change(section.getByDisplayValue("Por cotizar"), {
      target: { value: "quoted" },
    });
    fireEvent.change(section.getAllByRole("spinbutton")[0], {
      target: { value: "800" },
    });
    click("Guardar traslado");
    expect(await region("Resumen").findByText("$3,800")).toBeTruthy();
    expect(contracts.updateContractTransport).toHaveBeenCalledWith(7, {
      status: "quoted",
      amount: 800,
    });
  });

  it("keeps the data on screen when it cannot be refreshed", async () => {
    loads(detail({}, { payments: [payment] }));
    await open();
    vi.mocked(contracts.getContractById).mockRejectedValue(httpError(500));
    fireEvent.click(
      region("Pagos y traslado").getByRole("button", { name: "Eliminar" }),
    );
    fireEvent.click(dialog().getByRole("button", { name: "Eliminar" }));
    expect(
      await screen.findByText(/No se pudieron actualizar los datos/),
    ).toBeTruthy();
    expect(region("Resumen").getByText("$3,000")).toBeTruthy();
  });
});

describe("contract page: notes", () => {
  const content = () =>
    region("Notas").getByLabelText("Nueva nota") as HTMLTextAreaElement;
  const visible = () =>
    region("Notas").getByLabelText("Mostrar al cliente") as HTMLInputElement;

  it("tells for each note whether the client sees it", async () => {
    vi.mocked(notes.getContractNotes).mockResolvedValue([
      note(1, "internal", "Asked for a discount"),
      note(2, "public", "Arrive early"),
    ]);
    loads(detail());
    await open();
    const [internal, shared] = await region("Notas").findAllByRole("listitem");
    expect(internal.textContent).toContain("Asked for a discount");
    expect(internal.textContent).toContain("Solo interna");
    expect(shared.textContent).toContain("Arrive early");
    expect(shared.textContent).toContain("La ve el cliente");
  });

  it("saves an internal note unless showing it is chosen", async () => {
    loads(detail());
    await open();
    vi.mocked(notes.createNote)
      .mockResolvedValueOnce(note(1, "internal", "Private") as never)
      .mockResolvedValueOnce(note(2, "public", "Shared") as never);

    expect(visible().checked).toBe(false);
    expect(
      region("Notas").getByText("Solo la verá el equipo."),
    ).toBeTruthy();
    fireEvent.change(content(), { target: { value: " Private " } });
    click("Guardar nota interna");
    expect(await screen.findByText("Private", { selector: "p" })).toBeTruthy();
    expect(notes.createNote).toHaveBeenLastCalledWith({
      scope: "contract",
      targetId: 7,
      kind: "internal",
      content: "Private",
    });

    fireEvent.click(visible());
    expect(
      region("Notas").getByText(
        "El cliente la verá en su página y en su contrato.",
      ),
    ).toBeTruthy();
    fireEvent.change(content(), { target: { value: "Shared" } });
    click("Guardar nota para el cliente");
    expect(await screen.findByText("Shared", { selector: "p" })).toBeTruthy();
    expect(notes.createNote).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "public" }),
    );
    expect(visible().checked).toBe(false);
    expect(content().value).toBe("");
  });

  it("keeps the text when the note is not saved", async () => {
    loads(detail());
    await open();
    vi.mocked(notes.createNote).mockRejectedValue(new Error("500"));
    fireEvent.change(content(), { target: { value: "Private" } });
    click("Guardar nota interna");
    expect(await screen.findByText("Error al crear la nota")).toBeTruthy();
    expect(content().value).toBe("Private");
  });

  it("does not present a failed load as a contract without notes", async () => {
    vi.mocked(notes.getContractNotes).mockRejectedValue(new Error("500"));
    loads(detail());
    await open();
    expect(
      await screen.findByText("No se pudieron cargar las notas."),
    ).toBeTruthy();
    expect(screen.queryByText("Sin notas todavía.")).toBeNull();
  });
});

describe("contract page: contract status", () => {
  it.each([
    ["legacy", "confirmed", ["Finalizar contrato", "Eliminar contrato"]],
    ["legacy", "finalized", ["Eliminar contrato"]],
    ["quoter", "confirmed", ["Finalizar contrato", "Cancelar contrato"]],
    ["quoter", "finalized", ["Cancelar contrato"]],
    ["quoter", "cancelled", ["Reabrir contrato"]],
  ])("offers for a %s %s contract: %s", async (origin, status, names) => {
    loads(detail({ origin, status }));
    await open();
    expect(
      region("Estado del contrato")
        .getAllByRole("button")
        .map(({ textContent }) => textContent),
    ).toEqual(names);
  });

  it.each([
    ["Cancelar contrato", "Sí, cancelar contrato", "cancelContract", "quoter"],
    ["Finalizar contrato", "Sí, finalizar", "finalizeContract", "quoter"],
    [
      "Eliminar contrato",
      "Sí, eliminar contrato",
      "deleteContractById",
      "legacy",
    ],
  ] as const)(
    "%s only after confirming on the named contract",
    async (action, confirm, service, origin) => {
      loads(detail({ origin }));
      await open();
      click(action);
      const text = screen.getByRole("dialog").textContent;
      expect(text).toContain("Ana");
      expect(text).toContain("C-7");
      if (service === "cancelContract") {
        expect(text).toContain("La fecha quedará libre");
        expect(text).toContain("los pagos quedarán cancelados");
      }
      fireEvent.click(dialog().getByRole("button", { name: "Volver" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(contracts[service]).not.toHaveBeenCalled();

      click(action);
      fireEvent.click(dialog().getByRole("button", { name: confirm }));
      await waitFor(() => expect(contracts[service]).toHaveBeenCalledWith(7));
      if (service === "deleteContractById") {
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith("/contracts"),
        );
      } else {
        await waitFor(() =>
          expect(contracts.getContractById).toHaveBeenCalledTimes(2),
        );
      }
    },
  );

  it("reopens a cancelled contract", async () => {
    loads(detail({ status: "cancelled" }), detail());
    await open();
    expect(screen.getByText("Cancelado")).toBeTruthy();
    click("Reabrir contrato");
    expect(
      await screen.findByRole("button", { name: "Cancelar contrato" }),
    ).toBeTruthy();
    expect(contracts.reopenContract).toHaveBeenCalledWith(7);
    expect(screen.queryByText("Cancelado")).toBeNull();
  });

  it("says why a contract could not be reopened", async () => {
    loads(detail({ status: "cancelled" }));
    vi.mocked(contracts.reopenContract).mockRejectedValue(httpError(409));
    await open();
    click("Reabrir contrato");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Ya existe una reserva que se cruza con este horario.",
    );
  });

  it("does not blame the schedule when finalizing is rejected", async () => {
    loads(detail());
    vi.mocked(contracts.finalizeContract).mockRejectedValue(httpError(409));
    await open();
    click("Finalizar contrato");
    fireEvent.click(dialog().getByRole("button", { name: "Sí, finalizar" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudo finalizar el contrato. Intenta de nuevo.",
    );
  });
});
