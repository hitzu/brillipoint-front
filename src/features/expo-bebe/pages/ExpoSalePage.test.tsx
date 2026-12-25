// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as contracts from "../../../api/services/contractService";
import * as quoter from "../../../api/services/quoterService";
import * as users from "../../../api/services/usersService";
import { ExpoSalePage } from "./ExpoSalePage";

const { routerQuery } = vi.hoisted(() => ({
  routerQuery: {} as Record<string, string>,
}));

vi.mock("next/router", () => ({
  useRouter: () => ({ query: routerQuery }),
}));
vi.mock("../components/CalendarView", () => ({
  CalendarView: ({
    onReserve,
    errorActions,
  }: {
    onReserve?: (selection: { date: string; blockId: string }) => void;
    errorActions?: React.ReactNode;
  }) => (
    <>
      <button
        type="button"
        onClick={() =>
          onReserve?.({ date: "2027-02-14", blockId: "night_block" })
        }
      >
        Reservar bloque
      </button>
      {errorActions}
    </>
  ),
}));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/contractService");
vi.mock("../../../api/services/quoterService");
vi.mock("../../../api/services/usersService");

const booth = {
  id: 2,
  name: "Photobooth",
  description: "Cabina",
  suggestedPrice: 4150,
  active: true,
};

const glitter = {
  ...booth,
  id: 9,
  name: "Glitter Bar",
  suggestedPrice: 5000,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id: 1, productId: 2, product: booth, quantity: 2, text: null },
    { id: 2, productId: null, product: null, quantity: null, text: "Brillos" },
  ],
};

const region = () => screen.getByRole("region", { name: "Confirmar contrato" });
const type = (label: string, value: string) =>
  fireEvent.change(within(region()).getByLabelText(label), {
    target: { value },
  });
const confirmButton = () =>
  within(region()).getByRole("button", {
    name: "Confirmar y registrar anticipo",
  }) as HTMLButtonElement;

const reserve = () =>
  fireEvent.click(screen.getByRole("button", { name: "Reservar bloque" }));

const build = async () => {
  reserve();
  fireEvent.click(
    await screen.findByRole("button", { name: "Agregar Photobooth" })
  );
  await waitFor(() => expect(region().textContent).toContain("$4,150"));
};

const fill = async () => {
  await within(region()).findByRole("option", { name: "Sam" });
  type("Nombre", "Ana");
  type("Teléfono", "5512345678");
  type("Vendedor", "3");
  type("Anticipo", "1000");
  type("Forma de pago", "cash");
};

const sent = () => vi.mocked(contracts.confirmContract).mock.calls;

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
  Object.keys(routerQuery).forEach((key) => delete routerQuery[key]);
  routerQuery.brandId = "1";
  vi.mocked(catalog.getCatalogProducts).mockResolvedValue([booth] as never);
  vi.mocked(catalog.getCatalogServices).mockResolvedValue([]);
  vi.mocked(brands.getBrands).mockResolvedValue([
    { id: 1, name: "Brillipoint" },
  ] as never);
  vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
  vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
  vi.mocked(quoter.calculateQuote).mockImplementation(async (payload) => ({
    lines: payload.lines.map(() => ({
      initial: 4150,
      gift: 0,
      discounts: [],
      total: 4150,
    })),
    discounts: [],
    initial: 4150,
    savings: 0,
    total: 4150,
    complete: true,
    warnings: [],
  }));
  vi.mocked(users.getUsers).mockResolvedValue([
    { id: 3, name: "Sam" },
  ] as never);
});

afterEach(cleanup);

const summary = () =>
  screen.getByRole("region", { name: "Resumen antes de confirmar" });

describe("selling at the expo", () => {
  it("sums up date, hours, total, deposit and balance before confirming", async () => {
    render(<ExpoSalePage />);
    await build();
    await fill();

    expect(region().textContent).toContain("Total de la venta: $4,150.00");
    const text = summary().textContent;
    expect(text).toContain("14/02/2027");
    expect(text).toContain("20:00");
    expect(text).toContain("Total$4,150.00");
    expect(text).toContain("Anticipo$1,000.00");
    expect(text).toContain("Saldo$3,150.00");
  });

  it("says that a phone or an email is enough", async () => {
    render(<ExpoSalePage />);
    await build();

    expect(region().textContent).toContain("Basta con teléfono o correo.");
  });

  it("talks about a sale and its packages, not about quotes or templates", async () => {
    vi.mocked(quoter.getQuoteTemplates).mockRejectedValue(new Error("down"));
    render(<ExpoSalePage />);
    await build();

    await screen.findByText("No pudimos cargar los paquetes.");
    expect(document.body.textContent).not.toMatch(/cotiza|plantilla/i);
  });

  it("creates nothing while looking at a date and building a sale", async () => {
    render(<ExpoSalePage />);
    await build();

    expect(contracts.confirmContract).not.toHaveBeenCalled();
    expect(quoter.createQuote).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    expect(screen.queryByLabelText("Nombre del cliente")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Armar plantilla" })
    ).toBeNull();
  });

  it("sells the chosen block with its hours and without a quote", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({
      id: 40,
      token: "tok-40",
    } as never);
    render(<ExpoSalePage />);
    await build();
    await fill();

    expect(within(region()).queryByLabelText("Fecha del evento")).toBeNull();
    expect(within(region()).queryByLabelText("Hora de inicio")).toBeNull();
    fireEvent.click(confirmButton());

    const link = await screen.findByRole("link", {
      name: "Ver reserva del cliente",
    });
    expect(link.getAttribute("href")).toBe("/reserva/tok-40");
    expect(sent()[0][0]).toEqual({
      confirmationKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
      userId: 3,
      clientName: "Ana",
      clientPhone: "5512345678",
      eventDate: "2027-02-14",
      startTime: "20:00",
      endTime: "04:00",
      offer: {
        brandId: 1,
        discounts: [],
        items: [expect.objectContaining({ productId: 2, quantity: 1 })],
      },
      deposit: { amount: 1000, method: "cash" },
    });
    expect(quoter.createQuote).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
  });

  it("keeps the sale and the customer data while picking another date", async () => {
    render(<ExpoSalePage />);
    await build();
    await fill();

    fireEvent.click(screen.getByRole("button", { name: "Cambiar fecha" }));
    reserve();

    expect(
      (within(region()).getByLabelText("Nombre") as HTMLInputElement).value
    ).toBe("Ana");
    expect(region().textContent).toContain("$4,150");
  });

  it("needs a brand before confirming", async () => {
    delete routerQuery.brandId;
    render(<ExpoSalePage />);
    await build();
    await fill();

    expect(confirmButton().disabled).toBe(true);
    await screen.findByRole("option", { name: "Brillipoint" });
    fireEvent.change(screen.getByLabelText("Marca"), {
      target: { value: "1" },
    });
    await waitFor(() => expect(confirmButton().disabled).toBe(false));
  });

  it("returns to an attempt with unknown result after a reload", async () => {
    vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
      new AxiosError("Network Error")
    );
    const first = render(<ExpoSalePage />);
    await build();
    await fill();
    fireEvent.click(confirmButton());
    await screen.findByText(/No sabemos si la venta quedó registrada/);
    first.unmount();

    vi.mocked(contracts.confirmContract).mockResolvedValue({
      id: 40,
      token: "tok-40",
    } as never);
    render(<ExpoSalePage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Comprobar y reintentar" })
    );

    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[1][0]).toEqual(sent()[0][0]);

    fireEvent.click(screen.getByRole("button", { name: "Nueva venta" }));
    reserve();
    await screen.findByRole("button", { name: "Agregar Photobooth" });
    expect(screen.queryByRole("region", { name: "Photobooth" })).toBeNull();
    expect(
      (within(region()).getByLabelText("Nombre") as HTMLInputElement).value
    ).toBe("");
    expect(
      screen.getByLabelText("Descuento al total").getAttribute("value")
    ).toBe("");
    expect(window.localStorage.length).toBe(0);
    expect(confirmButton().disabled).toBe(true);
  });

  it.each([true, false])(
    "restores the whole rejected sale after a reload (catalog available: %s)",
    async (catalogAvailable) => {
      vi.mocked(catalog.getCatalogServices).mockResolvedValue([
        glitter,
      ] as never);
      vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
        {
          id: 1,
          name: "Expo",
          type: "percent",
          value: 10,
          active: true,
          unavailableReasons: [],
        },
        {
          id: 2,
          name: "Photobooth de regalo",
          type: "gift",
          giftProductId: 2,
          giftServiceId: null,
          giftProduct: booth,
          giftService: null,
          active: true,
          unavailableReasons: [],
        },
      ] as never);
      vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
        new AxiosError("Network Error")
      );
      const first = render(<ExpoSalePage />);
      await build();
      screen.getAllByRole("option", { name: "Aplicar a toda la venta" });
      const boothLine = screen.getByRole("region", { name: "Photobooth" });
      for (const [label, value] of [
        ["Cantidad", "3"],
        ["Precio de venta", "4000"],
        ["Unidades de regalo", "3"],
        ["Tipo de descuento al concepto", "percent"],
        ["Descuento al concepto", "5"],
      ]) {
        fireEvent.change(within(boothLine).getByLabelText(label), {
          target: { value },
        });
      }
      fireEvent.click(
        within(boothLine).getByRole("button", { name: "Descontar" })
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Agregar Glitter Bar" })
      );
      const service = screen.getByRole("region", { name: "Glitter Bar" });
      fireEvent.change(within(service).getByLabelText("Cantidad"), {
        target: { value: "2" },
      });
      fireEvent.change(
        within(service).getByLabelText("Cantidad de Photobooth"),
        { target: { value: "4" } }
      );
      fireEvent.change(within(service).getByLabelText("Detalle descriptivo"), {
        target: { value: "Dos artistas" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Aplicar Photobooth de regalo" })
      );
      fireEvent.click(screen.getByRole("button", { name: "Aplicar Expo" }));
      await fill();
      await waitFor(() => expect(confirmButton().disabled).toBe(false));
      fireEvent.click(confirmButton());
      await screen.findByText(/No sabemos si la venta quedó registrada/);
      const original = structuredClone(sent()[0][0]);
      expect(original.offer).toEqual({
        brandId: 1,
        discounts: [{ type: "percent", value: 10, label: "Expo" }],
        items: [
          {
            productId: 2,
            quantity: 3,
            unitPrice: 4000,
            giftUnits: 3,
            promotional: false,
            discounts: [{ type: "percent", value: 5 }],
          },
          {
            serviceId: 9,
            quantity: 2,
            unitPrice: 5000,
            giftUnits: 0,
            promotional: false,
            discounts: [],
            components: [
              { productId: 2, quantity: 4 },
              { text: "Brillos" },
              { text: "Dos artistas" },
            ],
          },
          {
            productId: 2,
            quantity: 1,
            unitPrice: 4150,
            giftUnits: 1,
            promotional: true,
            discounts: [],
          },
        ],
      });
      first.unmount();

      // A retry must not reconstruct the negotiated prices or inclusions from today's catalog.
      vi.mocked(catalog.getCatalogProducts).mockResolvedValue(
        catalogAvailable ? ([{ ...booth, suggestedPrice: 9000 }] as never) : []
      );
      vi.mocked(catalog.getCatalogServices).mockResolvedValue(
        catalogAvailable
          ? ([{ ...glitter, suggestedPrice: 12000, components: [] }] as never)
          : []
      );
      vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
        new AxiosError("Conflict", "409", undefined, undefined, {
          status: 409,
          data: { code: 1 },
        } as never)
      );
      render(<ExpoSalePage />);
      fireEvent.click(
        await screen.findByRole("button", { name: "Comprobar y reintentar" })
      );
      await screen.findByText(/La venta no quedó registrada/);
      expect(sent()[1][0]).toEqual(original);
      expect(window.localStorage.length).toBe(0);
      expect(
        (within(region()).getByLabelText("Nombre") as HTMLInputElement).value
      ).toBe("Ana");
      expect(
        (within(region()).getByLabelText("Anticipo") as HTMLInputElement).value
      ).toBe("1000");
      expect(
        (screen.getByLabelText("descuento al total 1") as HTMLInputElement)
          .value
      ).toBe("10");
      expect(
        screen.getAllByRole("button", { name: /^Quitar renglón / })
      ).toHaveLength(3);
      const restoredService = screen.getByRole("region", {
        name: catalogAvailable ? "Glitter Bar" : "Servicio #9",
      });
      expect(
        (
          within(restoredService).getByLabelText(
            "Detalle 2"
          ) as HTMLInputElement
        ).value
      ).toBe("Brillos");
      expect(
        (
          within(restoredService).getByLabelText(
            "Detalle 3"
          ) as HTMLInputElement
        ).value
      ).toBe("Dos artistas");

      fireEvent.click(screen.getByRole("button", { name: "Cambiar fecha" }));
      fireEvent.change(screen.getByLabelText("Fecha del evento"), {
        target: { value: "2027-03-20" },
      });
      fireEvent.change(screen.getByLabelText("Horario"), {
        target: { value: "am_block" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Continuar sin ver la agenda" })
      );
      vi.mocked(contracts.confirmContract).mockResolvedValue({
        id: 40,
        token: "tok-40",
      } as never);
      await waitFor(() => expect(confirmButton().disabled).toBe(false));
      fireEvent.click(confirmButton());
      await screen.findByRole("link", { name: "Ver reserva del cliente" });
      expect(sent()[2][0]).toEqual({
        ...original,
        confirmationKey: expect.any(String),
        eventDate: "2027-03-20",
        startTime: "04:00",
        endTime: "12:00",
      });
      expect(sent()[2][0].confirmationKey).not.toBe(original.confirmationKey);
      expect(window.localStorage.length).toBe(0);
      expect(quoter.createQuote).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: "Nueva venta" }));
      reserve();
      await within(region()).findByLabelText("Nombre");
      expect(
        screen.queryByRole("button", { name: /^Quitar renglón / })
      ).toBeNull();
      expect(screen.queryByLabelText("descuento al total 1")).toBeNull();
      expect(confirmButton().disabled).toBe(true);
    }
  );

  it("lets the sale go on when the agenda cannot be read", async () => {
    render(<ExpoSalePage />);
    fireEvent.change(screen.getByLabelText("Fecha del evento"), {
      target: { value: "2027-03-20" },
    });
    fireEvent.change(screen.getByLabelText("Horario"), {
      target: { value: "am_block" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Continuar sin ver la agenda" })
    );

    await screen.findByRole("button", {
      name: "Agregar Photobooth",
    });
    expect(screen.getByText(/20\/03\/2027/).textContent).toContain(
      "04:00–12:00"
    );
  });
});
