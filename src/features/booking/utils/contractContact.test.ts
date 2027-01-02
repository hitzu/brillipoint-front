import { describe, expect, it } from "vitest";
import { emailHint, phoneHint } from "./contractContact";

describe("contact hints", () => {
  it("shows the masked values the API sends", () => {
    expect(phoneHint("***2323")).toBe("***2323");
    expect(emailHint("an****@example.com")).toBe("an****@example.com");
    expect(emailHint("****@example.com")).toBe("****@example.com");
  });

  it("shows nothing when the contract has no phone or email (mask only)", () => {
    expect(phoneHint("***")).toBeNull();
    expect(emailHint("****")).toBeNull();
  });
});
