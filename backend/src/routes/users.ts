import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { ensureUserSynced } from "../lib/userSync";
import {
  attachUserProfile,
  AuthenticatedRequest,
  requireAuth,
} from "../middleware/auth";

const router = Router();

const ALLOWED_SELF_ROLES = new Set([
  "STUDENT",
  "CR",
  "CLUB_LEAD",
  "ALUMNI",
  "Club_admin",
]);

function normalizeRole(role?: string): string | undefined {
  if (!role) return undefined;
  const trimmed = role.trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  if (upper === "CLUB_ADMIN") return "Club_admin";
  if (ALLOWED_SELF_ROLES.has(upper)) return upper;
  return trimmed;
}

router.get(
  "/me",
  requireAuth,
  attachUserProfile,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const userId = authReq.user?.id;
      if (!userId) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      const fullProfile = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          _count: {
            select: { messages: true, announcements: true },
          },
        },
      });

      res.json(fullProfile);
    } catch (error) {
      console.error("Error fetching current user profile:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  },
);

router.post("/sync", requireAuth, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const clerkId = authReq.auth?.userId;
    if (!clerkId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const synced = await ensureUserSynced(clerkId);
    const { name, branch, role, avatarUrl } = req.body as {
      name?: string;
      branch?: string;
      role?: string;
      avatarUrl?: string | null;
    };

    const cleanName = name?.trim();
    const cleanBranch = branch?.trim();
    const cleanRole = normalizeRole(role);

    const updated = await prisma.user.update({
      where: { id: synced.id },
      data: {
        ...(cleanName ? { name: cleanName } : {}),
        ...(cleanBranch ? { branch: cleanBranch } : {}),
        ...(cleanRole ? { role: cleanRole } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      },
      include: {
        _count: {
          select: { messages: true, announcements: true },
        },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error syncing user profile:", error);
    res.status(500).json({ error: "Failed to synchronize profile" });
  }
});

router.get("/:clerkId", requireAuth, async (req: Request, res: Response) => {
  const clerkId = String(req.params.clerkId || "").trim();
  if (!clerkId) {
    res.status(400).json({ error: "Missing user identifier" });
    return;
  }

  try {
    const authReq = req as AuthenticatedRequest;
    const isSelf = authReq.auth?.userId === clerkId;

    if (isSelf) {
      await ensureUserSynced(clerkId);
    }

    const userRecord = await prisma.user.findUnique({
      where: { ClerkId: clerkId },
      include: {
        _count: {
          select: { messages: true, announcements: true },
        },
      },
    });

    if (!userRecord) {
      res.status(404).json({ error: "User profile not found" });
      return;
    }

    res.json(userRecord);
  } catch (error) {
    console.error("Unable to fetch profile:", error);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

router.post(
  "/:clerkId/update",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const clerkId = String(req.params.clerkId || "").trim();
      const authReq = req as AuthenticatedRequest;
      const tokenUserId = authReq.auth?.userId;

      if (!clerkId || clerkId !== tokenUserId) {
        res.status(403).json({ error: "Cannot edit someone else's profile" });
        return;
      }

      await ensureUserSynced(clerkId);

      const {
        IncomingName,
        branchName,
        roleName,
        name,
        branch,
        role,
        avatarUrl,
      } = req.body as {
        IncomingName?: string;
        branchName?: string;
        roleName?: string;
        name?: string;
        branch?: string;
        role?: string;
        avatarUrl?: string | null;
      };

      const nextName = (IncomingName ?? name)?.trim();
      const nextBranch = (branchName ?? branch)?.trim();
      const nextRole = normalizeRole(roleName ?? role);

      const updatedUser = await prisma.user.update({
        where: { ClerkId: clerkId },
        data: {
          ...(nextName ? { name: nextName } : {}),
          ...(nextBranch ? { branch: nextBranch } : {}),
          ...(nextRole ? { role: nextRole } : {}),
          ...(avatarUrl !== undefined ? { avatarUrl } : {}),
        },
        include: {
          _count: {
            select: { messages: true, announcements: true },
          },
        },
      });

      res.json(updatedUser);
    } catch (error) {
      console.error("Failure updating user profile:", error);
      res.status(500).json({ error: "Failed to update profile in database" });
    }
  },
);

export default router;
