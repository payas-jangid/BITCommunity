import { Router, Request, Response } from "express";
import { Server as SocketIOServer } from "socket.io";
import { prisma } from "../lib/prisma";
import {
  attachUserProfile,
  AuthenticatedRequest,
  requireAuth,
} from "../middleware/auth";

const senderSelect = {
  id: true,
  name: true,
  role: true,
  branch: true,
  ClerkId: true,
  avatarUrl: true,
};

export function createChatroomsRouter(io: SocketIOServer): Router {
  const router = Router();

  router.get("/", requireAuth, async (_req: Request, res: Response) => {
    try {
      const rooms = await prisma.chatRoom.findMany({
        include: {
          _count: {
            select: { messages: true },
          },
          messages: {
            take: 1,
            orderBy: { createdAt: "desc" },
            include: {
              sender: {
                select: { id: true, name: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const formatted = rooms.map((room) => {
        const latest = room.messages[0] ?? null;
        return {
          id: room.id,
          name: room.name,
          description: room.description,
          createdAt: room.createdAt,
          messageCount: room._count.messages,
          lastMessage: latest
            ? {
                id: latest.id,
                content: latest.content,
                imageUrl: latest.imageUrl,
                createdAt: latest.createdAt,
                senderName: latest.sender.name,
              }
            : null,
        };
      });

      res.json(formatted);
    } catch (error) {
      console.error("Error fetching chatrooms:", error);
      res.status(500).json({ error: "Failed to fetch chatrooms" });
    }
  });

  router.post("/", requireAuth, async (req: Request, res: Response) => {
    try {
      const { roomName, name, roomType, description } = req.body as {
        roomName?: string;
        name?: string;
        roomType?: string;
        description?: string;
      };

      const rawName = (roomName ?? name ?? "").trim().replace(/^#+/, "");
      const rawDesc = (description ?? roomType ?? "").trim();

      if (!rawName) {
        res.status(400).json({ error: "Chatroom name cannot be empty" });
        return;
      }

      const newRoom = await prisma.chatRoom.create({
        data: {
          name: rawName,
          description: rawDesc || "Campus discussion channel",
        },
      });

      const payload = {
        ...newRoom,
        messageCount: 0,
        lastMessage: null,
      };

      io.emit("room_created", payload);
      res.status(201).json(payload);
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "P2002"
      ) {
        res
          .status(409)
          .json({ error: "A chatroom with this exact name already exists." });
        return;
      }

      console.error("Error creating chatroom:", error);
      res.status(500).json({ error: "Failed to create chatroom" });
    }
  });

  router.get("/:roomId", requireAuth, async (req: Request, res: Response) => {
    const roomId = Number(req.params.roomId);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      res.status(400).json({ error: "Invalid chatroom ID" });
      return;
    }

    try {
      const room = await prisma.chatRoom.findUnique({
        where: { id: roomId },
      });

      if (!room) {
        res.status(404).json({ error: "Chatroom not found" });
        return;
      }

      const messages = await prisma.message.findMany({
        where: { roomId },
        include: { sender: { select: senderSelect } },
        orderBy: { createdAt: "asc" },
      });

      res.json({ room, messages });
    } catch (error) {
      console.error("Error fetching chatroom details:", error);
      res.status(500).json({ error: "Failed to fetch chatroom details" });
    }
  });

  router.get(
    "/:roomId/messages",
    requireAuth,
    async (req: Request, res: Response) => {
      const roomId = Number(req.params.roomId);
      if (!Number.isInteger(roomId) || roomId <= 0) {
        res.status(400).json({ error: "Invalid chatroom ID" });
        return;
      }

      try {
        const messages = await prisma.message.findMany({
          where: { roomId },
          include: { sender: { select: senderSelect } },
          orderBy: { createdAt: "asc" },
        });

        res.json(messages);
      } catch (error) {
        console.error("Error fetching room messages:", error);
        res.status(500).json({ error: "Failed to fetch message history" });
      }
    },
  );

  router.post(
    "/:roomId/messages",
    requireAuth,
    attachUserProfile,
    async (req: Request, res: Response) => {
      const roomId = Number(req.params.roomId);
      if (!Number.isInteger(roomId) || roomId <= 0) {
        res.status(400).json({ error: "Invalid chatroom ID" });
        return;
      }

      try {
        const authReq = req as AuthenticatedRequest;
        const userProfile = authReq.user;
        if (!userProfile) {
          res.status(404).json({ error: "User profile sync mismatch" });
          return;
        }

        const { content, imageUrl } = req.body as {
          content?: string | null;
          imageUrl?: string | null;
        };

        const trimmedContent = content?.trim() || null;
        const trimmedImageUrl = imageUrl?.trim() || null;

        if (!trimmedContent && !trimmedImageUrl) {
          res.status(400).json({ error: "Message content cannot be empty" });
          return;
        }

        const room = await prisma.chatRoom.findUnique({
          where: { id: roomId },
          select: { id: true },
        });
        if (!room) {
          res.status(404).json({ error: "Chatroom not found" });
          return;
        }

        const newMessage = await prisma.message.create({
          data: {
            content: trimmedContent,
            roomId,
            senderId: userProfile.id,
            imageUrl: trimmedImageUrl,
          },
          include: {
            sender: { select: senderSelect },
          },
        });

        io.to(String(roomId)).emit("receive_message", newMessage);
        res.status(201).json(newMessage);
      } catch (error) {
        console.error("Error creating message:", error);
        res.status(500).json({ error: "Failed to send message" });
      }
    },
  );

  router.delete(
    "/:roomId/messages/:messageId",
    requireAuth,
    attachUserProfile,
    async (req: Request, res: Response) => {
      const roomId = Number(req.params.roomId);
      const messageId = Number(req.params.messageId);
      if (
        !Number.isInteger(roomId) ||
        roomId <= 0 ||
        !Number.isInteger(messageId) ||
        messageId <= 0
      ) {
        res.status(400).json({ error: "Invalid room or message ID" });
        return;
      }

      try {
        const authReq = req as AuthenticatedRequest;
        const existing = await prisma.message.findUnique({
          where: { id: messageId },
        });

        if (!existing || existing.roomId !== roomId) {
          res.status(404).json({ error: "Message not found in this channel" });
          return;
        }

        const isAdmin =
          authReq.user?.role?.toUpperCase() === "CLUB_ADMIN" ||
          authReq.user?.role?.toUpperCase() === "ADMIN";
        if (existing.senderId !== authReq.user?.id && !isAdmin) {
          res
            .status(403)
            .json({ error: "Cannot delete someone else's message" });
          return;
        }

        await prisma.message.delete({ where: { id: messageId } });
        io.to(String(roomId)).emit("message_deleted", { messageId, roomId });
        res.json({ deletedId: messageId });
      } catch (error) {
        console.error("Error deleting message:", error);
        res.status(500).json({ error: "Failed to delete message" });
      }
    },
  );

  return router;
}
