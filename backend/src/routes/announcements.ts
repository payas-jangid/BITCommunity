import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import {
  attachUserProfile,
  AuthenticatedRequest,
  requireAuth,
} from "../middleware/auth";

const router = Router();

const VALID_TAGS = new Set([
  "WORKSHOP",
  "HACKATHON",
  "EVENT",
  "ACADEMIC",
  "PLACEMENT",
  "GENERAL",
]);

router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const tagParam =
      typeof req.query.tag === "string" ? req.query.tag.trim().toUpperCase() : "";
    const searchParam =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const announcements = await prisma.announcements.findMany({
      where: {
        ...(tagParam && tagParam !== "ALL" ? { tag: tagParam } : {}),
        ...(searchParam
          ? {
              OR: [
                { title: { contains: searchParam, mode: "insensitive" } },
                { description: { contains: searchParam, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            role: true,
            branch: true,
            avatarUrl: true,
            ClerkId: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(announcements);
  } catch (error) {
    console.error("Error fetching announcements:", error);
    res.status(500).json({ error: "Failed to fetch announcements" });
  }
});

router.post(
  "/",
  requireAuth,
  attachUserProfile,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const user = authReq.user;
      if (!user) {
        res.status(401).json({ error: "User context missing" });
        return;
      }

      const { title, description, tag, eventDate, eventTime } = req.body as {
        title?: string;
        description?: string;
        tag?: string;
        eventDate?: string;
        eventTime?: string;
      };

      const cleanTitle = title?.trim();
      const cleanDescription = description?.trim();
      const cleanTag = (tag?.trim().toUpperCase() || "GENERAL").replace(
        /\s+/g,
        "_",
      );

      if (!cleanTitle || !cleanDescription) {
        res
          .status(400)
          .json({ error: "Title and description are required." });
        return;
      }

      const normalizedTag = VALID_TAGS.has(cleanTag) ? cleanTag : "GENERAL";

      const created = await prisma.announcements.create({
        data: {
          title: cleanTitle,
          description: cleanDescription,
          tag: normalizedTag,
          eventDate: eventDate?.trim() || null,
          eventTime: eventTime?.trim() || null,
          authorId: user.id,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              role: true,
              branch: true,
              avatarUrl: true,
              ClerkId: true,
            },
          },
        },
      });

      res.status(201).json(created);
    } catch (error) {
      console.error("Error creating announcement:", error);
      res.status(500).json({ error: "Failed to create announcement" });
    }
  },
);

router.delete(
  "/:id",
  requireAuth,
  attachUserProfile,
  async (req: Request, res: Response) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Invalid announcement ID" });
        return;
      }

      const existing = await prisma.announcements.findUnique({
        where: { id },
      });

      if (!existing) {
        res.status(404).json({ error: "Announcement not found" });
        return;
      }

      const userRole = authReq.user?.role?.toUpperCase();
      const isAdmin = userRole === "CLUB_ADMIN" || userRole === "ADMIN";
      if (existing.authorId !== authReq.user?.id && !isAdmin) {
        res.status(403).json({ error: "Not authorized to delete this post" });
        return;
      }

      await prisma.announcements.delete({ where: { id } });
      res.json({ deletedId: id });
    } catch (error) {
      console.error("Error deleting announcement:", error);
      res.status(500).json({ error: "Failed to delete announcement" });
    }
  },
);

export default router;
