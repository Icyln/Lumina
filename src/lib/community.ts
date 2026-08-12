import { prisma } from "@/lib/prisma";

export const communityReactionLabels = {
  HELPFUL: "Helpful",
  AMEN: "Amen",
  THOUGHTFUL: "Thoughtful",
  HEART: "Love",
} as const;

export const communityReportLabels = {
  HARASSMENT: "Harassment",
  HATE_OR_ABUSE: "Hate or abuse",
  SPAM: "Spam",
  MISINFORMATION: "Misleading information",
  PERSONAL_INFORMATION: "Personal information",
  OFF_TOPIC: "Off topic",
  OTHER: "Other",
} as const;

export function communityWriteAccess(user: {
  communityStatus: string;
  communitySuspendedUntil: Date | null;
  communityGuidelinesAcceptedAt: Date | null;
}) {
  if (!user.communityGuidelinesAcceptedAt)
    return { allowed: false, status: 403, message: "Please accept the Community Guidelines before participating." };
  if (user.communityStatus === "BANNED")
    return {
      allowed: false,
      status: 403,
      message: "Your community access is currently banned. You may submit an appeal.",
    };
  if (user.communityStatus === "SUSPENDED") {
    if (!user.communitySuspendedUntil || user.communitySuspendedUntil > new Date()) {
      return {
        allowed: false,
        status: 403,
        message: `Your community access is suspended${user.communitySuspendedUntil ? ` until ${user.communitySuspendedUntil.toLocaleDateString()}` : ""}.`,
      };
    }
  }
  return { allowed: true, status: 200, message: "" };
}

export function screenCommunityText(value: string) {
  const linkCount = (value.match(/https?:\/\//gi) || []).length;
  const repeated = /(.)\1{14,}/.test(value);
  return linkCount > 2 || repeated ? ("UNDER_REVIEW" as const) : ("VISIBLE" as const);
}

export async function blockedUserIds(userId: string) {
  const rows = await prisma.communityBlock.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  return [...new Set(rows.map((row) => (row.blockerId === userId ? row.blockedId : row.blockerId)))];
}

export async function usersBlockEachOther(firstId: string, secondId: string) {
  if (firstId === secondId) return false;
  return Boolean(
    await prisma.communityBlock.findFirst({
      where: {
        OR: [
          { blockerId: firstId, blockedId: secondId },
          { blockerId: secondId, blockedId: firstId },
        ],
      },
      select: { id: true },
    }),
  );
}

export async function createGroupedCommunityNotification(input: {
  userId: string;
  type:
    | "COMMUNITY_COMMENT"
    | "COMMUNITY_REACTION"
    | "COMMUNITY_FOLLOW"
    | "COMMUNITY_MODERATION"
    | "COMMUNITY_MESSAGE"
    | "COMMUNITY_SHARE";
  title: string;
  message: string;
  href: string;
}) {
  const duplicate = await prisma.notification.findFirst({
    where: {
      userId: input.userId,
      type: input.type,
      href: input.href,
      createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) },
    },
    select: { id: true },
  });
  if (duplicate) return duplicate;
  return prisma.notification.create({ data: input });
}

export function orderedConversationUsers(firstId: string, secondId: string) {
  return firstId < secondId ? ([firstId, secondId] as const) : ([secondId, firstId] as const);
}

export async function areMutualConnections(firstId: string, secondId: string) {
  if (firstId === secondId) return false;
  const count = await prisma.communityFollow.count({
    where: {
      OR: [
        { followerId: firstId, followingId: secondId },
        { followerId: secondId, followingId: firstId },
      ],
    },
  });
  return count === 2;
}

export function publicCommunityStatus(status: string) {
  return status === "VISIBLE" || status === "UNDER_REVIEW";
}
