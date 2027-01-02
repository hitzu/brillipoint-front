import { DEMO, expect, test } from "./fixtures";

test("staff sees the contract in the list", async ({ page }) => {
  await page.goto("/contracts");

  const row = page.getByRole("row").filter({ hasText: DEMO.contract.sku });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(DEMO.contract.clientName);
});
