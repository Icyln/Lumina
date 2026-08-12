import { ShieldCheck } from "lucide-react";
import { AppealForm, GuidelinesAcceptButton } from "@/features/community/community-actions";
import { CommunityNav } from "@/features/community/community-nav";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Community Guidelines" };
export default async function CommunityGuidelinesPage() {
  const user = await requireUser();
  const [latestAction, openAppeal, unreadMessages] = await Promise.all([
    prisma.communityModerationAction.findFirst({
      where: { targetUserId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, action: true, reason: true, createdAt: true },
    }),
    prisma.communityAppeal.findFirst({
      where: { userId: user.id, status: "OPEN" },
      select: { id: true, createdAt: true },
    }),
    prisma.communityMessage.count({
      where: {
        senderId: { not: user.id },
        readAt: null,
        conversation: { OR: [{ userOneId: user.id }, { userTwoId: user.id }] },
      },
    }),
  ]);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <CommunityNav unreadMessages={unreadMessages} />
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="card p-7">
          <span className="grid size-12 place-items-center rounded-xl bg-brandSoft text-brand">
            <ShieldCheck size={23} />
          </span>
          <p className="eyebrow mt-5">Safety before participation</p>
          <h1 className="page-title mt-3">Community Guidelines</h1>
          <p className="mt-4 text-base leading-7 text-muted">
            Lumina Community is a calm place to learn, encourage, discuss Scripture, and pray together. It is not a
            substitute for a church, pastor, qualified counselor, or emergency support.
          </p>
        </header>
        <section className="card p-7">
          <h2 className="text-xl font-semibold">Participate with care</h2>
          <ol className="mt-5 space-y-4 text-sm leading-6 text-muted">
            <li>
              <strong className="text-ink">1. Be kind and curious.</strong> Disagree with ideas without attacking
              people, denominations, cultures, or identities.
            </li>
            <li>
              <strong className="text-ink">2. Keep Scripture distinct from interpretation.</strong> Never invent
              quotations or present personal opinion as God’s direct command to another user.
            </li>
            <li>
              <strong className="text-ink">3. Protect privacy.</strong> Do not publish addresses, phone numbers, medical
              records, private messages, or another person’s prayer story without permission.
            </li>
            <li>
              <strong className="text-ink">4. Share safe media.</strong> Images and videos must be appropriate, owned or
              permitted, and free from unintended personal information.
            </li>
            <li>
              <strong className="text-ink">5. Keep forums and messages appropriate.</strong> Longer discussions and
              direct messages follow the same rules as feed posts.
            </li>
            <li>
              <strong className="text-ink">6. Repost thoughtfully.</strong> Reposting keeps the original author and
              content visible; do not use it to encourage harassment.
            </li>
            <li>
              <strong className="text-ink">7. Report quietly.</strong> Use reporting and blocking tools instead of
              public retaliation or pile-ons.
            </li>
          </ol>
        </section>
        <section className="rounded-xl2 border border-gold bg-goldSoft p-6">
          <h2 className="font-semibold">Privacy and moderation</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Posts, discussions, comments, replies, polls, and media may enter review. Admin can pin or unpublish
            content, close replies, pause forum categories, and act on reports.
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Official announcements, notices, insights, and polls are labeled Lumina Admin. Direct messages remain
            visible only to participants unless one exact message is reported.
          </p>
        </section>
        {user.communityGuidelinesAcceptedAt ? (
          <section className="card p-6">
            <p className="font-semibold text-brand">One-time agreement saved</p>
            <p className="mt-2 text-sm text-muted">
              Accepted {user.communityGuidelinesAcceptedAt.toLocaleDateString()}. This account will not be asked again
              before normal Community actions.
            </p>
          </section>
        ) : (
          <section className="card p-6">
            <h2 className="text-xl font-semibold">Ready to join thoughtfully?</h2>
            <p className="mb-5 mt-2 text-sm leading-6 text-muted">
              Agree once to post, heart, comment, reply, repost, vote, follow, join forums, and message.
            </p>
            <GuidelinesAcceptButton />
          </section>
        )}
        {latestAction ? (
          <section className="card p-6">
            <p className="eyebrow">Moderation and appeals</p>
            <h2 className="mt-2 text-xl font-semibold">Latest decision</h2>
            <p className="mt-2 text-sm text-muted">
              {latestAction.action.replaceAll("_", " ")} on {latestAction.createdAt.toLocaleDateString()}:{" "}
              {latestAction.reason}
            </p>
            {openAppeal ? (
              <p className="mt-4 rounded-xl bg-brandSoft p-4 text-sm text-brandDark">
                Your appeal from {openAppeal.createdAt.toLocaleDateString()} is awaiting review.
              </p>
            ) : (
              <AppealForm actionId={latestAction.id} />
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
