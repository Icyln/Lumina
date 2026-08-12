import { cleanupE2EUsers } from "./test-db";

export default async function globalSetup() {
  const removed = await cleanupE2EUsers();
  if (removed) console.log(`[e2e] Removed ${removed} stale @lumina.test account(s) before the suite.`);
}
