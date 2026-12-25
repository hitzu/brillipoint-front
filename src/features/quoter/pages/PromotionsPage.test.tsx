// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as quoter from "../../../api/services/quoterService";
import type { QuoterPromotion } from "../types";
import { PromotionsPage } from "./PromotionsPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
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
const open = async () => {
  render(<PromotionsPage />);
  await screen.findByText(saved.name);
};

describe("PromotionsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([saved]);
  });

  it("deactivates and reactivates", async () => {
    await open();
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
      { ...saved, active: false },
    ]);
    click("Desactivar Aniversario");
    await waitFor(() =>
      expect(quoter.updateQuotePromotion).toHaveBeenCalledWith(9, {
        active: false,
      })
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Reactivar Aniversario" })
    );
    await waitFor(() =>
      expect(quoter.updateQuotePromotion).toHaveBeenCalledWith(9, {
        active: true,
      })
    );
  });

  it("explains why a gift cannot be applied", async () => {
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
      {
        ...saved,
        type: "gift",
        value: null,
        giftProductId: 5,
        giftProduct: { ...album, active: false },
        unavailableReasons: ["PRODUCT_INACTIVE"],
      },
    ]);
    await open();
    const row = screen.getByRole("row", { name: /Aniversario/ });
    within(row).getByText("Regalo: Álbum");
    within(row).getByText("El producto está desactivado.");
  });

  it("links to the pages that create and edit a promotion", async () => {
    await open();
    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(screen.getByRole("link", { name: "Nueva promoción" }).getAttribute("href")).toBe(
      "/cotizador/promociones/nuevo"
    );
    expect(screen.getByRole("link", { name: "Editar Aniversario" }).getAttribute("href")).toBe(
      "/cotizador/promociones/9"
    );
  });

  it("searches by name and keeps the search when coming back", async () => {
    const { unmount } = render(<PromotionsPage />);
    await screen.findByText(saved.name);
    type("Buscar promoción", "ANIVERSÁRIO");
    expect(screen.getByText(saved.name)).toBeTruthy();
    type("Buscar promoción", "zzz");
    unmount();

    render(<PromotionsPage />);
    expect(await screen.findByText("Ningún resultado coincide con la búsqueda.")).toBeTruthy();
  });
});
