import { expect, test } from "@playwright/test";
import { acceptGuidelines, createUser } from "./helpers";

test("followers can see follower posts but never private posts", async ({ browser }) => {
  const author = await createUser(browser, "visibility-author");
  const reader = await createUser(browser, "visibility-reader");
  await acceptGuidelines(author.page);
  await acceptGuidelines(reader.page);
  const stamp = Date.now();
  const publicText = `Public-to-everyone ${stamp}`;
  const followerText = `Followers-only ${stamp}`;
  const privateText = `Private-only ${stamp}`;

  expect(
    (
      await author.page.request.post("/api/community/posts", {
        data: { type: "REFLECTION", content: publicText, visibility: "PUBLIC", pollOptions: [], media: [] },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await author.page.request.post("/api/community/posts", {
        data: { type: "REFLECTION", content: followerText, visibility: "FOLLOWERS", pollOptions: [], media: [] },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await author.page.request.post("/api/community/posts", {
        data: { type: "REFLECTION", content: privateText, visibility: "PRIVATE", pollOptions: [], media: [] },
      })
    ).ok(),
  ).toBeTruthy();

  await reader.page.goto("/community");
  await expect(reader.page.getByText(publicText)).toBeVisible();
  await expect(reader.page.getByText(followerText)).toHaveCount(0);
  expect((await reader.page.request.post(`/api/community/follow/${author.id}`)).ok()).toBeTruthy();
  await reader.page.reload();
  await expect(reader.page.getByText(followerText)).toBeVisible();
  await expect(reader.page.getByText(privateText)).toHaveCount(0);

  await author.context.close();
  await reader.context.close();
});
