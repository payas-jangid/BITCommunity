import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import { clerkMiddleware } from "@clerk/express";
import { prisma } from "./lib/prisma";
import webhookRouter from "./routes/webhooks";
import announcementsRouter from "./routes/announcements";
import { createChatroomsRouter } from "./routes/chatrooms";
import usersRouter from "./routes/users";
import assistantRouter from "./routes/assistant";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "DELETE"],
  },
});

io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  socket.on("join_room", (roomId: string | number) => {
    const roomKey = String(roomId);
    socket.join(roomKey);
    console.log(`👤 Socket ${socket.id} joined chatroom: ${roomKey}`);
  });

  socket.on("leave_room", (roomId: string | number) => {
    const roomKey = String(roomId);
    socket.leave(roomKey);
  });

  socket.on("disconnect", () => {
    console.log(`🛑 Socket disconnected: ${socket.id}`);
  });
});

app.use(cors());

// Mount Clerk webhook before express.json() so Svix verifies raw payload bytes
app.use("/api/webhooks", webhookRouter);

app.use(express.json());

app.use(
  clerkMiddleware({
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY || "",
    secretKey: process.env.CLERK_SECRET_KEY || "",
    debug: process.env.CLERK_DEBUG === "true",
  }),
);

app.get("/", (_req: Request, res: Response) => {
  res.send("🚀 BIT Community Server is running smoothly!");
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "bit-community-backend",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/announcements", announcementsRouter);
app.use("/api/chatrooms", createChatroomsRouter(io));
app.use("/api/users", usersRouter);
app.use("/api/chat/assistant", assistantRouter);

async function ensureStarterData() {
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      await prisma.user.create({
        data: {
          name: "Payas Jangid",
          email: "payas@bitmesra.ac.in",
          ClerkId: "user_3G7SWPcm1FOzOlyJuCcUMJPpHLi",
          branch: "CSE",
          role: "STUDENT",
        },
      });
      console.log("🌱 Created starter user in empty database.");
    }

    const roomCount = await prisma.chatRoom.count();
    if (roomCount === 0) {
      await prisma.chatRoom.createMany({
        data: [
          {
            name: "global",
            description: "Main BIT Mesra campus hangout & general discussions",
          },
          {
            name: "k24",
            description: "K24 batch updates, notes, and campus life",
          },
          {
            name: "branch-cse",
            description: "Computer Science & Engineering coursework, labs & coding",
          },
          {
            name: "placements-prep",
            description: "Internships, DSA practice, resumes & interview prep",
          },
        ],
        skipDuplicates: true,
      });
      console.log("🌱 Created starter campus chatrooms.");
    }
  } catch (err) {
    console.error("⚠️ Starter data check skipped (DB unreachable?):", err);
  }
}

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`📡 Server listening on 0.0.0.0:${PORT}`);
  console.log("⚡ Socket.IO real-time messaging ready!");
  void ensureStarterData();
});
