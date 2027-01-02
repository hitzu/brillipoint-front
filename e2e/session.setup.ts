import { DEMO, expect, test } from "./fixtures";

test("staff signs in", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email Address").fill(DEMO.staff.email);
  await page.getByPlaceholder("Password").fill(DEMO.staff.password);
  await page.getByRole("button", { name: "Login" }).click();

  await expect(page).toHaveURL(/\/agenda$/);
  await page.context().storageState({ path: "e2e/.auth/staff.json" });
});
