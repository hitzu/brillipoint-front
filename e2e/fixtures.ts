import { test as base } from "@playwright/test";
import { isLocalUrl } from "../scripts/localStack.mjs";

export { expect } from "@playwright/test";

/** Import `test` from here: nothing leaves the machine during a scenario. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(
      (url) => !isLocalUrl(url.href),
      (route) => route.abort()
    );
    await use(context);
  },
});

/** Same values as DEMO in bookandsign-api, src/database/seeds/demo-seed.ts. */
export const DEMO = {
  staff: { email: "staff@demo.example.com", password: "demo-staff-password" },
  contract: { sku: "DEMO-0001", clientName: "Cliente Demo" },
};
