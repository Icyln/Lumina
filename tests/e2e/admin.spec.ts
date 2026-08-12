import { expect, test } from "@playwright/test";
import { createUser } from "./helpers";

test("normal users cannot mutate admin accounts and seeded admin can enter admin area", async ({ browser, page }) => {
  const user = await createUser(browser, "non-admin");
  const forbidden = await user.page.request.patch(`/api/admin/users/${user.id}`, { data: { isActive: false } });
  expect(forbidden.status()).toBe(403);
  await user.context.close();

  const adminEmail = process.env.E2E_ADMIN_EMAIL;
  const adminPassword = process.env.E2E_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    test.info().annotations.push({
      type: "note",
      description: "Admin login portion skipped because E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD are not configured.",
    });
    return;
  }

  await page.goto("/login");
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByText("Lumina administration")).toBeVisible();
});
