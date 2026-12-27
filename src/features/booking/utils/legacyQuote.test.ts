import { describe, expect, it } from "vitest";
import { getLegacyQuoteValidity } from "./legacyQuote";

const createdAt = "2026-11-01T12:00:00";

describe("getLegacyQuoteValidity", () => {
  it("stays valid through the fifth calendar day after creation", () => {
    expect(
      getLegacyQuoteValidity(createdAt, new Date(2026, 10, 6, 23, 59)),
    ).toEqual({ validUntil: "2026-11-06", expired: false });
  });

  it("expires after that day", () => {
    expect(
      getLegacyQuoteValidity(createdAt, new Date(2026, 10, 7, 0, 0)),
    ).toEqual({ validUntil: "2026-11-06", expired: true });
  });

  it("promises no date when the creation date is unreadable", () => {
    expect(getLegacyQuoteValidity("nope")).toEqual({
      validUntil: null,
      expired: false,
    });
  });
});
