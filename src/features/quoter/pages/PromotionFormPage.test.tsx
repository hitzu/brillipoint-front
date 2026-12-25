// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as catalog from "../../../api/services/catalogService";
import * as quoter from "../../../api/services/quoterService";
import type { QuoterPromotion } from "../types";
import { PromotionFormPage } from "./PromotionFormPage";

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");

const album = {
  id: 5,
  name: "Álbum",
  description: "Álbum",
  suggestedPrice: 250,
  active: true,
};
const saved: QuoterPromotion = {
  id: 9,
  name: "Aniversario",
  type: "percent",
  value: 10,
  giftProductId: null,
  giftServiceId: null,
  active: true,
  giftProduct: null,
  giftService: null,
  unavailableReasons: [],
};

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const open = async (id: number | null) => {
  render(<PromotionFormPage id={id} />);
  await screen.findByLabelText("Nombre");
};

describe("PromotionFormPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([album]);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([]);
    vi.mocked(quoter.getQuotePromotion).mockResolvedValue(saved);
  });

  it("creates a discount promotion", async () => {
    await open(null);
    type("Nombre", "  Expo  ");
    type("Beneficio", "amount");
    type("Valor", "200");
    click("Crear promoción");

    await waitFor(() =>
      expect(quoter.createQuotePromotion).toHaveBeenCalledWith({
        name: "Expo",
        type: "amount",
        value: 200,
      })
    );
    await waitFor(() => expect(push).toHaveBeenCalledWith("/cotizador/promociones"));
  });

  it("does not accept a percentage above 100", async () => {
    await open(null);
    type("Nombre", "Expo");
    type("Valor", "101");
    click("Crear promoción");

    await screen.findByText("El porcentaje no puede pasar de 100.");
    expect(quoter.createQuotePromotion).not.toHaveBeenCalled();
  });

  it("changes a promotion into a gift", async () => {
    await open(9);
    type("Beneficio", "gift");
    await screen.findByRole("option", { name: "Álbum" });
    type("Regalo", "product-5");
    click("Guardar cambios");

    await waitFor(() =>
      expect(quoter.updateQuotePromotion).toHaveBeenCalledWith(9, {
        name: "Aniversario",
        type: "gift",
        giftProductId: 5,
      })
    );
  });

  it("shows the current gift once the catalog loads", async () => {
    vi.mocked(quoter.getQuotePromotion).mockResolvedValue({
      ...saved,
      type: "gift",
      value: null,
      giftProductId: 5,
    });
    await open(9);
    await screen.findByRole("option", { name: "Álbum" });
    expect((screen.getByLabelText("Regalo") as HTMLSelectElement).value).toBe("product-5");
  });

  it("keeps the typed data when saving fails", async () => {
    vi.mocked(quoter.createQuotePromotion).mockRejectedValue(new Error("boom"));
    await open(null);
    type("Nombre", "Expo");
    type("Valor", "10");
    click("Crear promoción");

    await screen.findByText("No se pudo guardar la promoción.");
    expect((screen.getByLabelText("Nombre") as HTMLInputElement).value).toBe("Expo");
    expect(push).not.toHaveBeenCalled();
  });
});
