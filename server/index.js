
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({
  path: new URL("./.env", import.meta.url)
});

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));

console.log(
  "Gemini API key loaded:",
  Boolean(process.env.GEMINI_API_KEY)
);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.get("/", (req, res) => {
  res.send("Smart Study Backend is Running!");
});

app.post("/api/generate-answer", async (req, res) => {
  try {
    const { question, notes } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        error: "Question is required."
      });
    }

    const prompt = `
You are an expert university examination answer writer.

Write a well-structured answer in the exact style of a good university exam notebook.

QUESTION:
${question}

STUDY NOTES:
${notes || "No notes provided. Use accurate standard subject knowledge."}

ANSWER WRITING STYLE:

1. INTRODUCTION AND DEFINITION
- Start with a clear definition.
- Explain the basic concept in a short paragraph.
- Use approximately 2-3 sentences.

2. MAIN THEORY
- Explain the concept in proper written paragraphs.
- Cover all important parts of the question.
- Keep explanations meaningful but concise.
- Avoid unnecessary headings and lengthy descriptions.

3. EXAMPLE
- Give one simple and relevant practical example wherever useful.
- Explain the example clearly in 2-3 sentences.

4. FORMULA
- Include the relevant formula wherever required.
- Explain important symbols briefly.
- Use readable mathematical notation.

5. IMPORTANT POINTS
- Add 3-4 important bullet points wherever useful.
- Explain each point in one meaningful sentence.
- Do not repeat information already explained.

STRICT RULES:
- ABSOLUTE MAXIMUM: 200 words.
- Count headings, paragraphs and bullet points in the word limit.
- Never exceed 200 words.
- Prefer approximately 150-190 words when the topic allows.
- Use simple academic English.
- Write complete and meaningful sentences.
- Follow the exact requirements of the question.
- Do not add applications, advantages or limitations unless asked.
- Do not force every section into every answer.
- Do not add an unnecessary conclusion.
- Include a diagram or flowchart only if genuinely useful.
- Avoid repeated explanations and filler content.
- Prioritize information from the supplied study notes.
- Do not invent facts or claim unsupported information.
- Do not sacrifice essential concepts just to shorten the answer.

FINAL REQUIREMENT:
The answer must look like a concise, properly explained university examination answer, similar to a student's well-written exam notes.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    res.json({
      answer: response.text
    });

  } catch (error) {
    console.error("Gemini Error:", error.message);

    res.status(500).json({
      error: "Answer generation failed. Please try again."
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Smart Study backend running on port ${PORT}`);
});
