import { describe, expect, it } from "vitest";
import { isKeyTaken, slugifyKey, suggestKey } from "../eventKey";

const events = [
  { id: 1, key: "mariana-y-luis" },
  { id: 2, key: " Boda-Demo " },
];

describe("slugifyKey", () => {
  it.each([
    ["Mariana y Luis", "mariana-y-luis"],
    ["  José & Ñandú  ", "jose-nandu"],
    ["¡XV de Sofía!", "xv-de-sofia"],
    ["···", ""],
  ])("turns %j into %j", (name, key) => {
    expect(slugifyKey(name)).toBe(key);
  });
});

describe("isKeyTaken", () => {
  it("ignores case and outer spaces on both sides", () => {
    expect(isKeyTaken(events, " BODA-demo")).toBe(true);
    expect(isKeyTaken(events, "boda-demo-2")).toBe(false);
  });

  it("does not count the event being edited", () => {
    expect(isKeyTaken(events, "Mariana-y-Luis", 1)).toBe(false);
    expect(isKeyTaken(events, "mariana-y-luis", 2)).toBe(true);
  });

  it("does not treat a blank key as taken", () => {
    expect(isKeyTaken([{ id: 3, key: "" }], "  ")).toBe(false);
  });
});

describe("suggestKey", () => {
  it("keeps a free key as is", () => {
    expect(suggestKey(events, "ana-y-leo")).toBe("ana-y-leo");
  });

  it("adds the first free number to a taken key", () => {
    expect(suggestKey(events, "mariana-y-luis")).toBe("mariana-y-luis-2");
    expect(
      suggestKey([...events, { id: 4, key: "mariana-y-luis-2" }], "mariana-y-luis"),
    ).toBe("mariana-y-luis-3");
  });

  it("suggests nothing without a base", () => {
    expect(suggestKey(events, "")).toBe("");
  });
});
