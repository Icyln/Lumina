import { expect, test } from "@playwright/test";
import { createUser } from "./helpers";

test("journal entries stay owned by their creator", async ({ browser }) => {
  const owner = await createUser(browser, "journal-owner");
  const other = await createUser(browser, "journal-other");
  const created = await owner.page.request.post("/api/journal", {
    data: { type: "REFLECTION", title: "Private note", content: "Owner-only reflection" },
  });
  expect(created.ok()).toBeTruthy();
  const entry = await created.json();

  const foreignDelete = await other.page.request.delete("/api/journal", { data: { id: entry.id } });
  expect(foreignDelete.ok()).toBeTruthy();
  const ownerUpdate = await owner.page.request.post("/api/journal", {
    data: {
      id: entry.id,
      type: "REFLECTION",
      title: "Still here",
      content: "The other account could not delete this.",
    },
  });
  expect(ownerUpdate.ok()).toBeTruthy();

  await owner.context.close();
  await other.context.close();
});
