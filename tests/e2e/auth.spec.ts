import { expect, test } from "@playwright/test";
import { password } from "./helpers";

test("register, sign out, and sign back in", async ({ page }) => {
  const email = `auth-${Date.now()}@lumina.test`;

  // Register through the actual UI.
  await page.goto("/register");

  await page.getByLabel("Name").fill("E2E Reader");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);

  const createAccount = page.getByRole("button", {
    name: "Create account",
  });
  await expect(createAccount).toBeEnabled();

  const registerResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().includes("/api/auth/register"),
  );

  await createAccount.click();

  const registerResponse = await registerResponsePromise;

  // Do not call registerResponse.text() here.
  // Successful registration performs window.location.assign("/today"), which
  // replaces the current document. Chromium can discard the intercepted
  // response body during that navigation even though status/url remain valid.
  expect(registerResponse.status()).toBe(201);

  await expect(page).toHaveURL(/\/today(?:\?.*)?$/, {
    timeout: 20_000,
  });

  // Sign out through the authenticated browser context.
  const logoutResponse = await page.request.post("/api/auth/logout");
  expect(logoutResponse.ok()).toBeTruthy();

  // Make a fresh document request after logout so the page definitely observes
  // the cleared session cookie.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/login(?:\?.*)?$/);

  // Sign back in through the actual UI.
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  const signIn = page.getByRole("button", {
    name: "Sign in",
  });
  await expect(signIn).toBeEnabled();

  const loginResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().includes("/api/auth/login"),
  );

  await signIn.click();

  const loginResponse = await loginResponsePromise;

  // Same rule as registration: assert stable response metadata, not the body,
  // because successful login immediately replaces the document.
  expect(loginResponse.ok()).toBeTruthy();
  expect(loginResponse.status()).toBe(200);

  await expect(page).toHaveURL(/\/today(?:\?.*)?$/, {
    timeout: 20_000,
  });
});