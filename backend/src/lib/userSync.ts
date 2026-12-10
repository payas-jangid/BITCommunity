import { clerkClient } from "@clerk/express";
import { User } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Ensures an authenticated Clerk user exists in PostgreSQL.
 * Covers local development and edge cases where the Clerk webhook hasn't fired.
 */
export async function ensureUserSynced(clerkId: string): Promise<User> {
  const existing = await prisma.user.findUnique({
    where: { ClerkId: clerkId },
  });

  if (existing) {
    return existing;
  }

  let name = "Campus Student";
  let email = `${clerkId}@bitmesra.ac.in`;
  let avatarUrl: string | null = null;

  try {
    const clerkUser = await clerkClient.users.getUser(clerkId);
    const fullName = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim();
    const primaryEmailObj =
      clerkUser.emailAddresses.find(
        (addr) => addr.id === clerkUser.primaryEmailAddressId,
      ) ?? clerkUser.emailAddresses[0];

    if (fullName) {
      name = fullName;
    } else if (clerkUser.username) {
      name = clerkUser.username;
    } else if (primaryEmailObj?.emailAddress) {
      name = primaryEmailObj.emailAddress.split("@")[0] || name;
    }

    if (primaryEmailObj?.emailAddress) {
      email = primaryEmailObj.emailAddress;
    }

    if (clerkUser.imageUrl) {
      avatarUrl = clerkUser.imageUrl;
    }
  } catch (err) {
    console.warn("⚠️ Could not fetch user metadata from Clerk API, using fallback:", err);
  }

  return prisma.user.upsert({
    where: { ClerkId: clerkId },
    update: {},
    create: {
      ClerkId: clerkId,
      name,
      email,
      avatarUrl,
      branch: "Unassigned",
      role: "STUDENT",
    },
  });
}
