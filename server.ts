import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY environment variable is not defined. AI helpers will be unavailable.");
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// Writing helper endpoint
app.post("/api/ai/generate", async (req, res) => {
  const { action, text, title } = req.body;

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ error: "AI writing assistant is currently unavailable. Please verify that GEMINI_API_KEY is configured in your secrets." });
    }

    let prompt = "";
    if (action === "outline") {
      prompt = `Generate a comprehensive and engaging outline for a blog post titled "${title}". Use clean markdown structure.`;
    } else if (action === "polish") {
      prompt = `Polish and improve the following blog post draft. Correct any grammatical errors, improve readability, and maintain an engaging, professional tone. Return ONLY the polished draft content: \n\n${text}`;
    } else if (action === "summary") {
      prompt = `Write a short, engaging 1-2 sentence summary/excerpt for the following blog post content (perfect for a card snippet): \n\n${text}`;
    } else if (action === "tags") {
      prompt = `Analyze the following text and suggest 3 to 5 appropriate tags/categories for a blog post (comma-separated list, single words or short phrases, lowercase): \n\n${text}`;
    } else {
      return res.status(400).json({ error: "Invalid action type. Supported actions are: outline, polish, summary, tags." });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const resultText = response.text || "";
    return res.json({ result: resultText.trim() });
  } catch (error: any) {
    console.error("Gemini API error:", error);
    return res.status(500).json({ error: error?.message || "Internal Server Error during content generation" });
  }
});

// Configure Vite integration or static serving
async function setupRouting() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Blogging server running on http://localhost:${PORT}`);
  });
}

setupRouting().catch((err) => {
  console.error("Error setting up server routing:", err);
});
