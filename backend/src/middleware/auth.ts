import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { User } from "@prisma/client";
import { ensureUserSynced } from "../lib/userSync";

export interface AuthenticatedRequest extends Request {
  auth?: ReturnType<typeof getAuth>;
  user?: User;
}

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const auth = getAuth(req);

  if (!auth || !auth.userId) {
    res
      .status(401)
      .json({ error: "Unauthorized access: Token missing or invalid" });
    return;
  }

  (req as AuthenticatedRequest).auth = auth;
  next();
};

export const attachUserProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authReq = req as AuthenticatedRequest;
    const clerkUserId = authReq.auth?.userId ?? getAuth(req).userId;

    if (!clerkUserId) {
      res.status(401).json({
        error: "Authentication failed. Missing identity token structure.",
      });
      return;
    }

    authReq.user = await ensureUserSynced(clerkUserId);
    next();
  } catch (error) {
    console.error("🔒 Auth Middleware Profile Sync Crash:", error);
    res.status(500).json({
      error: "Internal server error resolving student profile mapping.",
    });
  }
};
