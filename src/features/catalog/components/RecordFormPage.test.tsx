// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecordFormPage } from "./RecordFormPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));

const load = vi.fn();
const open = (id: number | null) =>
  render(
    <RecordFormPage<{ name: string }>
      id={id}
      load={load}
      section="Catálogo"
      title="Editar producto"
      listHref="/catalog-products"
      listLabel="Productos"
      notFound="Este producto no existe."
      loadError="No se pudo cargar el producto."
    >
      {(record) => <p>{record ? record.name : "Vacío"}</p>}
    </RecordFormPage>
  );

describe("RecordFormPage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("opens an empty form without loading anything when there is no id", () => {
    open(null);
    expect(screen.getByText("Vacío")).toBeTruthy();
    expect(load).not.toHaveBeenCalled();
  });

  it("shows the record of the address once it loads", async () => {
    load.mockResolvedValue({ name: "Álbum" });
    open(7);
    expect(screen.getByText("Cargando…")).toBeTruthy();
    expect(await screen.findByText("Álbum")).toBeTruthy();
    expect(load).toHaveBeenCalledWith(7);
  });

  it("says when the record does not exist and offers the way back", async () => {
    load.mockRejectedValue({ response: { status: 404 } });
    open(7);
    expect(await screen.findByText("Este producto no existe.")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Productos/ }).getAttribute("href")).toBe(
      "/catalog-products"
    );
  });

  it("treats an address without a valid id as missing", async () => {
    open(Number("abc"));
    expect(await screen.findByText("Este producto no existe.")).toBeTruthy();
    expect(load).not.toHaveBeenCalled();
  });

  it("does not confuse a failed load with a missing record", async () => {
    load.mockRejectedValue(new Error("down"));
    open(7);
    expect(await screen.findByText("No se pudo cargar el producto.")).toBeTruthy();
    expect(screen.queryByText("Este producto no existe.")).toBeNull();
  });
});
