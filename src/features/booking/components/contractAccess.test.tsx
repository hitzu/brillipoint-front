// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getPublicPrepProfile: vi.fn(),
  setPublicPrepProfileTattooDesigns: vi.fn(),
  createPublicPrepProfileUploadUrl: vi.fn(),
  patchPublicPrepProfileAnswer: vi.fn(),
  patchPublicPrepProfileAnswers: vi.fn(),
  uploadPrepProfileFileToSignedUrl: vi.fn(),
}));
vi.mock("../../../api/services/prepProfileService", () => service);
vi.mock("../../../api/services/tattooCatalogService", () => ({
  getTattooCatalog: vi.fn().mockResolvedValue([]),
}));
vi.mock("./TattooCropModal", () => ({ TattooCropModal: () => null }));

import { PreparationSection } from "./PreparationSection";
import { TattooDesignsSection } from "./TattooDesignsSection";

const PHONE = "2222232323";
const EMAIL = "ana@example.com";
const LABEL = "Celular o correo del contrato";

const field = () => screen.queryByLabelText(LABEL);
const button = () =>
  screen.getByRole("button", { name: "Continuar" }) as HTMLButtonElement;
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText(LABEL), { target: { value } });
const enter = async (value: string) => {
  type(value);
  fireEvent.click(button());
  await waitFor(() => expect(field()).toBeNull());
};

/** A contract that only opens with the contact it has registered. */
const registered = (contact: { phone?: string; email?: string }) =>
  service.getPublicPrepProfile.mockImplementation(
    async (given: { phone?: string; email?: string }) => {
      const matches =
        given.phone !== undefined
          ? given.phone === contact.phone
          : given.email !== undefined && given.email === contact.email;
      if (!matches) throw new Error("404");
      return { contractId: 7, answers: {}, locked: {} };
    },
  );

beforeEach(() => {
  window.localStorage.clear();
  Object.values(service).forEach((fn) => fn.mockReset());
});
afterEach(cleanup);

const sections = [
  ["Tatuajes", TattooDesignsSection],
  ["Preparación", PreparationSection],
] as const;

describe.each(sections)("contract access in %s", (_name, Section) => {
  it.each([
    ["phone", { phone: PHONE }, "222-223-2323", { phone: PHONE }],
    ["email", { email: EMAIL }, ` ${EMAIL} `, { email: EMAIL }],
    ["phone, having both", { phone: PHONE, email: EMAIL }, PHONE, { phone: PHONE }],
    ["email, having both", { phone: PHONE, email: EMAIL }, EMAIL, { email: EMAIL }],
  ])("opens with the %s", async (_case, contact, typed, sent) => {
    registered(contact);
    render(<Section contractToken="tok" />);

    await enter(typed);

    for (const [params] of service.getPublicPrepProfile.mock.calls) {
      expect(params).toEqual({ contractToken: "tok", ...sent });
    }
  });

  it.each(["0000000000", "otra@example.com"])(
    "rejects someone else's contact (%s) and remembers nothing",
    async (typed) => {
      registered({ phone: PHONE, email: EMAIL });
      render(<Section contractToken="tok" />);

      type(typed);
      fireEvent.click(button());

      expect((await screen.findByRole("alert")).textContent).toContain(
        "Celular o correo incorrecto",
      );
      expect(field()).toBeTruthy();
      expect(window.localStorage.length).toBe(0);
    },
  );

  it("waits for a complete phone or email", () => {
    render(<Section contractToken="tok" />);

    for (const partial of ["", "222223232", "ana@", "ana@example"]) {
      type(partial);
      expect(button().disabled).toBe(true);
    }
    for (const complete of [PHONE, EMAIL]) {
      type(complete);
      expect(button().disabled).toBe(false);
    }
  });

  it("hints only the contacts the contract has, as masked by the API", () => {
    const { rerender } = render(
      <Section contractToken="tok" phone="******2323" email="a**@example.com" />,
    );
    expect(screen.getByText(/Celular registrado en el contrato: \*+2323/)).toBeTruthy();
    expect(
      screen.getByText("Correo registrado en el contrato: a**@example.com"),
    ).toBeTruthy();

    rerender(<Section contractToken="tok" phone="" email="a**@example.com" />);
    expect(screen.queryByText(/Celular registrado/)).toBeNull();
    rerender(<Section contractToken="tok" phone="******2323" email="" />);
    expect(screen.queryByText(/Correo registrado/)).toBeNull();
  });

  it("does not ask again whoever entered with their phone before the change", async () => {
    window.localStorage.setItem("prep-profile:phone:tok", PHONE);
    registered({ phone: PHONE });

    render(<Section contractToken="tok" />);

    await waitFor(() =>
      expect(service.getPublicPrepProfile).toHaveBeenCalledWith({
        contractToken: "tok",
        phone: PHONE,
      }),
    );
    expect(field()).toBeNull();
  });

  it("asks again when the remembered contact stopped being valid", async () => {
    window.localStorage.setItem("prep-profile:phone:tok", "0000000000");
    registered({ phone: PHONE });

    render(<Section contractToken="tok" />);

    expect(await screen.findByLabelText(LABEL)).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
  });
});

describe.each([
  ["Tatuajes", "Preparación", TattooDesignsSection, PreparationSection],
  ["Preparación", "Tatuajes", PreparationSection, TattooDesignsSection],
] as const)("entering in %s", (_from, _to, From, To) => {
  it.each([
    ["phone", PHONE, { phone: PHONE }],
    ["email", EMAIL, { email: EMAIL }],
  ])(`also opens ${_to} with the same %s`, async (_case, typed, sent) => {
    registered({ phone: PHONE, email: EMAIL });
    const { unmount } = render(<From contractToken="tok" />);
    await enter(typed);
    unmount();
    service.getPublicPrepProfile.mockClear();

    render(<To contractToken="tok" />);

    await waitFor(() =>
      expect(service.getPublicPrepProfile).toHaveBeenCalledWith({
        contractToken: "tok",
        ...sent,
      }),
    );
    expect(field()).toBeNull();
  });
});
