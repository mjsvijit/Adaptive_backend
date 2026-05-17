import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function generateStudyPlan(payload: any) {
  console.log("payload", payload);

  const modelsToTry = [
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-2.5-flash-lite",
    "gemini-flash-lite-latest",
  ];

  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      console.log(`Attempting to use model: ${modelName}`);
      const model = genAI.getGenerativeModel({ model: modelName });

      const prompt = `
You are an expert study planner.
Create a detailed learning roadmap.
User Goal: ${payload.title}
Description: ${payload.description}
Topic: ${payload.topic}
Category: ${payload.category}
Skill Level: ${payload.skillLevel}
Target Date: ${payload.targetDate}
Estimated Hours: ${payload.estimatedHours}

Return ONLY valid JSON in this format:
{
  "milestones": [{ "week": 1, "goal": "" }],
  "studyPlan": "",
  "resources": [{ "title": "", "url": "" }]
}
`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();
      console.log(`Success with model: ${modelName}`);

      const jsonString = response.replace(/```json\n?|```/g, "").trim();
      return JSON.parse(jsonString);
    } catch (error) {
      console.warn(`Model ${modelName} failed:`, error.message);
      lastError = error;
      // If it's a 404, continue to next model
      if (
        error.message.includes("404") ||
        error.message.includes("not found")
      ) {
        continue;
      }
      // If it's a different error (like API key), throw immediately
      throw error;
    }
  }

  // If we reach here, all models failed
  throw new Error(`All models failed. Last error: ${lastError?.message}`);
}
