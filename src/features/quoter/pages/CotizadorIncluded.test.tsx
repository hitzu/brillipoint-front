// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as quoter from "../../../api/services/quoterService";
import {
  ComponentRow,
  ComponentsField,
} from "../../catalog/components/ComponentsField";
import type { CatalogService } from "../../catalog/types";
import { CotizadorPage } from "./CotizadorPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");

const tattoos = {
  id: 1,
  name: "Tatuajes temporales",
  description: "Tatuajes",
  suggestedPrice: 500,
  active: true,
};
const glitterBar: CatalogService = {
  id: 7,
  name: "Glitter Bar móvil",
  description: "Barra",
  suggestedPrice: 1500,
  active: true,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id: 1, productId: 1, quantity: 20, text: null, product: tattoos },
    {
      id: 2,
      productId: null,
      quantity: null,
      text: "1 persona atendiendo",
      product: null,
    },
  ],
};

const click = (name: string, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));
const find = (name: string) =>
  fireEvent.change(screen.getByLabelText("Buscar producto o servicio"), {
    target: { value: name },
  });
const line = () => screen.getByRole("region", { name: glitterBar.name });

const open = async () => {
  render(<CotizadorPage />);
  await screen.findByLabelText("Buscar producto o servicio");
  find(glitterBar.name);
  click(`Agregar ${glitterBar.name}`);
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(brands.getBrands).mockResolvedValue([]);
  vi.mocked(catalog.getCatalogProducts).mockResolvedValue([tattoos]);
  vi.mocked(catalog.getCatalogServices).mockResolvedValue([glitterBar]);
  vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
  vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
  vi.mocked(quoter.calculateQuote).mockResolvedValue({
    lines: [{ initial: 1500, gift: 0, discounts: [], total: 1500 }],
    discounts: [],
    initial: 1500,
    savings: 0,
    total: 1500,
    complete: true,
    warnings: [],
  });
});

afterEach(cleanup);

describe("what a service line includes", () => {
  it("lists it without opening anything", async () => {
    await open();

    const included = within(line()).getByRole("list", {
      name: "Incluido sin cargo",
    });
    expect(
      within(included)
        .getAllByRole("listitem")
        .map((entry) => entry.textContent)
    ).toEqual(["20 × Tatuajes temporales", "1 persona atendiendo"]);
  });

  it("keeps the controls closed until «Editar lo incluido» is pressed", async () => {
    await open();
    const edit = within(line()).getByRole("button", {
      name: "Editar lo incluido",
    });

    expect(edit.getAttribute("aria-expanded")).toBe("false");
    expect(within(line()).queryByLabelText("Producto a incluir")).toBeNull();

    fireEvent.click(edit);

    expect(edit.getAttribute("aria-expanded")).toBe("true");
    within(line()).getByLabelText("Producto a incluir");
  });

  it("puts each button under its field and says where to charge for it", async () => {
    await open();
    click("Editar lo incluido", line());

    const button = within(line()).getByRole("button", {
      name: "Agregar incluido",
    });
    expect(button.closest(".input-group")).toBeNull();
    within(line()).getByText("¿Se cobra? Agrégalo desde el buscador");
  });

  it("edits and removes the details it has, without offering new ones", async () => {
    await open();
    click("Editar lo incluido", line());

    expect(within(line()).queryByLabelText("Detalle descriptivo")).toBeNull();
    expect(
      within(line()).queryByRole("button", { name: "Agregar detalle" })
    ).toBeNull();
    within(line()).getByDisplayValue("1 persona atendiendo");
    click("Quitar detalle 2", line());
    expect(within(line()).queryByText("1 persona atendiendo")).toBeNull();
  });

  it("still edits what is included", async () => {
    await open();
    click("Editar lo incluido", line());

    fireEvent.change(
      within(line()).getByLabelText("Cantidad de Tatuajes temporales"),
      { target: { value: "30" } }
    );

    within(line()).getByText("30 × Tatuajes temporales");
  });
});

describe("the catalogue's «Qué incluye» field", () => {
  const Harness = ({ stacked }: { stacked?: boolean }) => {
    const [rows, setRows] = useState<ComponentRow[]>([]);
    const [detail, setDetail] = useState("");
    return (
      <ComponentsField
        rows={rows}
        products={[tattoos]}
        onChange={setRows}
        detail={detail}
        onDetailChange={setDetail}
        stacked={stacked}
      />
    );
  };

  it("keeps each button beside its field", () => {
    render(<Harness />);

    for (const name of ["Agregar producto", "Agregar detalle"]) {
      expect(
        screen.getByRole("button", { name }).closest(".input-group")
      ).not.toBeNull();
    }
  });

  it("stacks the buttons only when asked", () => {
    render(<Harness stacked />);

    for (const name of ["Agregar producto", "Agregar detalle"]) {
      expect(
        screen.getByRole("button", { name }).closest(".input-group")
      ).toBeNull();
    }
  });
});
