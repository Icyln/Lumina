import { cleanupE2EUsers } from "./test-db";

export default async function globalTeardown() {
  const removed = await cleanupE2EUsers();
  if (removed) console.log(`[e2e] Removed ${removed} @lumina.test account(s) after the suite.`);
}
