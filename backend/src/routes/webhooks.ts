import { Router, Request, Response } from "express";
import { Webhook } from "svix";
import bodyParser from "body-parser";
import { prisma } from "../lib/prisma";

const router = Router();

interface ClerkWebhookEvent {
  type: string;
  data: {
    id: string;
    email_addresses?: Array<{ id?: string; email_address?: string }>;
    primary_email_address_id?: string;
    first_name?: string | null;
    last_name?: string | null;
    image_url?: string | null;
  };
}

router.post(
  "/clerk",
  bodyParser.raw({ type: "application/json" }),
  async (req: Request, res: Response): Promise<void> => {
    const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
    if (!WEBHOOK_SECRET) {
      console.error("❌ CLERK_WEBHOOK_SECRET is missing from configuration.");
      res
        .status(500)
        .json({ error: "Server missing webhook verification keys." });
      return;
    }

    const svixId = req.headers["svix-id"] as string | undefined;
    const svixTimestamp = req.headers["svix-timestamp"] as string | undefined;
    const svixSignature = req.headers["svix-signature"] as string | undefined;

    if (!svixId || !svixTimestamp || !svixSignature) {
      res.status(400).json({ error: "Missing required verification headers." });
      return;
    }

    const payload = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : JSON.stringify(req.body);
    const wh = new Webhook(WEBHOOK_SECRET);

    let evt: ClerkWebhookEvent;

    try {
      evt = wh.verify(payload, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as ClerkWebhookEvent;
    } catch (err) {
      console.error("❌ Webhook verification failed signature matching:", err);
      res
        .status(400)
        .json({ error: "Invalid signature verification payload." });
      return;
    }

    const {
      id: clerkId,
      email_addresses,
      primary_email_address_id,
      first_name,
      last_name,
      image_url,
    } = evt.data;
    const eventType = evt.type;

    console.log(`📥 Received secure Clerk webhook event: ${eventType}`);

    const primaryEmail =
      email_addresses?.find((e) => e.id === primary_email_address_id)
        ?.email_address ??
      email_addresses?.[0]?.email_address ??
      `${clerkId}@bitmesra.ac.in`;
    const fullName =
      `${first_name ?? ""} ${last_name ?? ""}`.trim() || "Campus Student";

    try {
      if (eventType === "user.created" || eventType === "user.updated") {
        await prisma.user.upsert({
          where: { ClerkId: clerkId },
          update: {
            email: primaryEmail,
            ...(fullName !== "Campus Student" ? { name: fullName } : {}),
            ...(image_url ? { avatarUrl: image_url } : {}),
          },
          create: {
            ClerkId: clerkId,
            email: primaryEmail,
            name: fullName,
            avatarUrl: image_url ?? null,
            branch: "Unassigned",
            role: "STUDENT",
          },
        });
      }
    } catch (dbError) {
      console.error("❌ Prisma webhook sync failed:", dbError);
      res
        .status(500)
        .json({ error: "Failed to synchronize user row in PostgreSQL." });
      return;
    }

    res.status(200).json({ success: true });
  },
);

export default router;
