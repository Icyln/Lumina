import { expect, test } from "@playwright/test";
import { createUser } from "./helpers";

test("a reader can load Psalm 23 and mark the chapter complete", async ({ browser }) => {
  const reader = await createUser(browser, "reading");

  try {
    await reader.page.goto("/bible?book=Psalms&chapter=23");
    await expect(
      reader.page.getByRole("heading", { name: "Psalms 23" }),
    ).toBeVisible({ timeout: 20_000 });

    const completeButton = reader.page.getByRole("button", {
      name: "Mark chapter complete",
    });

    // The application keeps this disabled until the chapter, saved reading
    // status, and reading-session initialization are ready.
    await expect(completeButton).toBeEnabled({ timeout: 30_000 });

    const [completeResponse] = await Promise.all([
      reader.page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().includes("/api/reading/complete"),
      ),
      completeButton.click(),
    ]);

    const completeBody = await completeResponse.text();
    expect(
      completeResponse.ok(),
      `reading completion failed: ${completeResponse.status()} ${completeBody}`,
    ).toBeTruthy();

    await expect(
      reader.page.getByRole("button", { name: "Chapter completed" }),
    ).toBeVisible({ timeout: 15_000 });

    await expect(
      reader.page.getByText(/Chapter marked complete|profile has opened/),
    ).toBeVisible({ timeout: 15_000 });
  } finally {
    await reader.context.close();
  }
});
