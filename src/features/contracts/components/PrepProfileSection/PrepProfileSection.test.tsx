// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ getStaffPrepProfile: vi.fn() }));
vi.mock("../../../../api/services/prepProfileService", () => service);

import { PrepProfileSection } from "./PrepProfileSection";

const NOT_CHOSEN = "El cliente todavía no elige sus tatuajes.";

const asset = (n: number) => ({
  path: `7/tattoo_designs/${n}.png`,
  mime: "image/png",
  url: `https://cdn.example/${n}.png`,
});

const butterfly = {
  carouselId: 3,
  title: "Mariposa",
  imageUrl: "https://cdn.example/mariposa.png",
};

const loads = (includesTattooDesigns: boolean, answers: object = {}) =>
  service.getStaffPrepProfile.mockResolvedValue({
    contractId: 7,
    answers,
    locked: {},
    includesTattooDesigns,
  });

const open = async () => {
  render(<PrepProfileSection contractId={7} />);
  await screen.findByText(/Sin respuestas todavía|Look natural/);
};
const card = (name: string) => within(screen.getByRole("region", { name }));

beforeEach(() => {
  service.getStaffPrepProfile.mockReset();
});
afterEach(cleanup);

describe("PrepProfileSection", () => {
  it("loads the profile once for the answers and the tattoos", async () => {
    loads(true, { makeup_idea: "Look natural", tattoo_designs: [asset(1)] });

    await open();

    expect(card("Cuestionario").getByText("Look natural")).toBeTruthy();
    expect(card("Tatuajes").getAllByRole("img")).toHaveLength(1);
    expect(service.getStaffPrepProfile).toHaveBeenCalledTimes(1);
    expect(service.getStaffPrepProfile).toHaveBeenCalledWith(7);
  });

  it("shows what the client uploaded and chose, counted apart, and each opens its image", async () => {
    loads(true, {
      tattoo_designs: [asset(1), asset(2)],
      tattoo_catalog_designs: [butterfly],
    });

    await open();

    const uploads = card("Diseños de tatuajes");
    expect(uploads.getByText("2 de 10 fotos y diseños")).toBeTruthy();
    expect(
      uploads.getAllByRole("img").map((i) => i.closest("a")?.getAttribute("href")),
    ).toEqual(["https://cdn.example/1.png", "https://cdn.example/2.png"]);
    const catalog = card("Diseños elegidos del catálogo");
    expect(catalog.getByText("1 de 10 elegidos")).toBeTruthy();
    expect(catalog.getByText("Mariposa")).toBeTruthy();
    expect(catalog.getByRole("img").closest("a")?.getAttribute("href")).toBe(
      "https://cdn.example/mariposa.png",
    );
    expect(card("Cuestionario").queryByRole("img")).toBeNull();
    expect(screen.queryByText(NOT_CHOSEN)).toBeNull();
  });

  it.each([
    ["nothing saved", {}],
    ["emptied lists", { tattoo_designs: [], tattoo_catalog_designs: [] }],
  ])(
    "says the client has not chosen when tattoos are included (%s)",
    async (_case, answers) => {
      loads(true, answers);

      await open();

      expect(card("Tatuajes").getByText(NOT_CHOSEN)).toBeTruthy();
    },
  );

  it("still shows saved tattoos when the contract does not include them", async () => {
    loads(false, { tattoo_catalog_designs: [butterfly] });

    await open();

    expect(card("Tatuajes").getByText("Mariposa")).toBeTruthy();
  });

  it("has no tattoos card when they are neither included nor saved", async () => {
    loads(false);

    await open();

    expect(screen.queryByRole("region", { name: "Tatuajes" })).toBeNull();
  });

  it("shows an error, never 'not chosen', when the profile cannot be loaded", async () => {
    service.getStaffPrepProfile.mockRejectedValue(new Error("500"));

    render(<PrepProfileSection contractId={7} />);

    await screen.findAllByRole("alert");
    expect(card("Tatuajes").getByRole("alert").textContent).toContain(
      "No se pudieron cargar los tatuajes.",
    );
    expect(card("Cuestionario").getByRole("alert").textContent).toContain(
      "No se pudieron cargar las respuestas.",
    );
    expect(screen.queryByText(NOT_CHOSEN)).toBeNull();
  });
});
