import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";


export async function currentActor() {
  const session = await readSession();

  if (!session) return null;

  return prisma.user.findUnique({
    where: {
      id: session.userId,
    },

    select: {
      id: true,
      name: true,
      email: true,
      bio: true,
      favoriteVerse: true,
      avatarUrl: true,

      role: true,

      isActive: true,
      isDemo: true,

      communityStatus: true,
      communitySuspendedUntil: true,
      communityGuidelinesAcceptedAt: true,

      contributorStatus: true,
      contributorRequestedAt: true,
      contributorReviewedAt: true,

      updatedAt: true,

      lastReadBook: true,
      lastReadChapter: true,
      lastReadVerse: true,

      createdAt: true,

      settings: true,
      streak: true,
    },
  });
}



export async function currentUser() {
  const user = await currentActor();

  return user?.isActive && user.role === "USER"
    ? user
    : null;
}



export async function requireUser() {
  const actor = await currentActor();

  if (!actor?.isActive) {
    redirect("/login?reason=inactive");
  }

  if (actor.role === "ADMIN") {
    redirect("/admin");
  }

  return actor;
}



export async function apiUser() {
  const session = await readSession();

  if (!session) return null;

  return prisma.user.findFirst({
    where: {
      id: session.userId,
      isActive: true,
      role: "USER",
    },

    select: {
      id: true,
      email: true,
      name: true,
      role: true,

      // Required by demoWriteGuard()
      isDemo: true,

      avatarUrl: true,

      communityStatus: true,
      communitySuspendedUntil: true,
      communityGuidelinesAcceptedAt: true,

      contributorStatus: true,
    },
  });
}



export async function requireAdmin() {
  const actor = await currentActor();

  if (!actor?.isActive) {
    redirect("/login?reason=inactive");
  }

  if (actor.role !== "ADMIN") {
    redirect("/today");
  }

  return actor;
}



export async function apiAdmin() {
  const session = await readSession();

  if (!session) return null;

  return prisma.user.findFirst({
    where: {
      id: session.userId,
      isActive: true,
      role: "ADMIN",
    },

    select: {
      id: true,
      email: true,
      name: true,
      role: true,

      // Required by demoWriteGuard()
      isDemo: true,
    },
  });
}