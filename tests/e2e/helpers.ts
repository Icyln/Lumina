import { expect, type Browser, type Page } from "@playwright/test";

let sequence = 0;
export const password = "PortfolioTest123!";

export async function createUser(browser: Browser, prefix: string) {
  sequence += 1;

  const context = await browser.newContext({
    extraHTTPHeaders: {
      "x-forwarded-for": `10.20.${Math.floor(sequence / 250)}.${(sequence % 250) + 1}`,
    },
  });
  const page = await context.newPage();
  const email = `${prefix}-${Date.now()}-${sequence}@lumina.test`;

  const response = await page.request.post("/api/auth/register", {
    data: {
      name: `${prefix} User`,
      email,
      password,
      confirmPassword: password,
    },
  });

  const body = (await response.json().catch(() => ({}))) as {
    userId?: string;
    message?: string;
  };

  expect(
    response.status(),
    `createUser(${prefix}) failed: ${response.status()} ${body.message || JSON.stringify(body)}`,
  ).toBe(201);

  expect(
    body.userId,
    `createUser(${prefix}) registration succeeded but returned no userId`,
  ).toBeTruthy();

  // page.request shares this BrowserContext's cookies, so the registration
  // session is already available to both API calls and page navigations.
  // Avoid opening /profile just to scrape the ID; that made every E2E test pay
  // for an unnecessary Server Component render/compile.
  return {
    context,
    page,
    email,
    id: body.userId!,
  };
}

export async function acceptGuidelines(page: Page) {
  const response = await page.request.post("/api/community/guidelines");
  const body = await response.text();

  expect(
    response.ok(),
    `acceptGuidelines failed: ${response.status()} ${body}`,
  ).toBeTruthy();
}
