import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "./prisma";

/**
 * Returns the local DB user for the currently authenticated Clerk user.
 * Creates the row on first call (covers the case where webhook hasn't fired yet).
 * Returns null if user is not signed in.
 */
export async function getOrCreateUser() {
  const { userId: clerkId } = auth();
  if (!clerkId) return null;

  let user = await prisma.user.findUnique({ where: { clerkId } });
  if (user) return user;

  // First-time sign-in - lazy provisioning in case the webhook hasn't run yet
  const cu = await currentUser();
  if (!cu) return null;

  const email = cu.emailAddresses[0]?.emailAddress;
  if (!email) return null;

  user = await prisma.user.create({
    data: {
      clerkId,
      email,
      name: cu.firstName ? `${cu.firstName} ${cu.lastName ?? ""}`.trim() : null,
      imageUrl: cu.imageUrl,
    },
  });
  return user;
}

/**
 * Throws a 401-style error if no user is signed in.
 * Returns the local DB user otherwise.
 */
export async function requireUser() {
  const user = await getOrCreateUser();
  if (!user) {
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }
  return user;
}
