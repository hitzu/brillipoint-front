import { describe, expect, it } from "vitest";

interface Redirect {
  source: string;
  destination: string;
  permanent: boolean;
}

const config = require("../../next.config.js") as {
  redirects: () => Promise<Redirect[]>;
};

describe("legacy redirects", () => {
  it("leaves the root public and keeps the legacy redirects", async () => {
    expect(await config.redirects()).toEqual([
      {
        source: "/pages/c/:token",
        destination: "/reserva/:token",
        permanent: true,
      },
      {
        source: "/pages/reserva/:token",
        destination: "/reserva/:token",
        permanent: true,
      },
      {
        source: "/contract-list",
        destination: "/contracts",
        permanent: true,
      },
    ]);
  });

  it("does not redirect the public root", async () => {
    const redirects = await config.redirects();

    expect(redirects.some((redirect) => redirect.source === "/")).toBe(false);
  });
});
