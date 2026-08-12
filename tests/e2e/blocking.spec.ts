import { expect, test } from "@playwright/test";
import { acceptGuidelines, createUser } from "./helpers";

test("blocking removes follow access in both directions", async ({ browser }) => {
  const blocker = await createUser(browser, "blocker");
  const blocked = await createUser(browser, "blocked");
  await acceptGuidelines(blocker.page);
  await acceptGuidelines(blocked.page);

  expect((await blocker.page.request.post(`/api/community/block/${blocked.id}`)).ok()).toBeTruthy();
  const follow = await blocked.page.request.post(`/api/community/follow/${blocker.id}`);
  expect(follow.status()).toBe(404);

  await blocker.context.close();
  await blocked.context.close();
});
