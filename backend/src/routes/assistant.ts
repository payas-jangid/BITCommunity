import { GoogleGenAI, Content } from "@google/genai";
import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

const SYSTEM_INSTRUCTION = `You are BIT AI, the friendly and knowledgeable campus assistant inside the BIT Community app for students of Birla Institute of Technology (BIT) Mesra, Ranchi.
Help students with:
- Coding, DSA, competitive programming, and technical project debugging
- Study roadmaps, exam prep, semester coursework, and internship/placement preparation
- Drafting professional emails to professors, club leads, or recruiters
- Campus club ideas, hackathon brainstorming, and student community topics

Be concise, well-structured, practical, and encouraging. Avoid fabricating real-time campus notices or official grades/policies you don't know; advise checking official BIT Mesra ERP/notices when unsure.`;

interface HistoryMessage {
  role: "user" | "model";
  text: string;
}

router.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: "AI Assistant is not configured on the server yet.",
      });
      return;
    }

    const { prompt, history } = req.body as {
      prompt?: string;
      history?: HistoryMessage[];
    };

    const cleanPrompt = prompt?.trim();
    if (!cleanPrompt) {
      res.status(400).json({ error: "Prompt cannot be empty" });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";

    const contents: Content[] = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-12)) {
        if (
          (item.role === "user" || item.role === "model") &&
          typeof item.text === "string" &&
          item.text.trim()
        ) {
          contents.push({
            role: item.role,
            parts: [{ text: item.text.trim() }],
          });
        }
      }
    }

    contents.push({
      role: "user",
      parts: [{ text: cleanPrompt }],
    });

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    res.json({
      reply:
        response.text?.trim() ||
        "I couldn't generate a response right now. Please try rephrasing.",
    });
  } catch (error) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: "Failed to generate AI response" });
  }
});

export default router;
