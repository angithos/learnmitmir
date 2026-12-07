
import type { VercelRequest, VercelResponse } from "@vercel/node";
import OpenAI from "openai";
import admin from "firebase-admin";

// Initialize Firebase Admin once
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = admin.firestore();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    // Only allow POST requests
    if (req.method !== "POST") {
      return res.status(405).json({
        error: "Method not allowed",
      });
    }

    // Verify Firebase authentication
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Unauthorized",
      });
    }

    const token = authHeader.slice(7);
    const decoded = await admin.auth().verifyIdToken(token);
    const userId = decoded.uid;

    // Validate topic
    const { topic } = req.body ?? {};

    if (
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.trim().length > 100
    ) {
      return res.status(400).json({
        error: "Please provide a valid topic (maximum 100 characters).",
      });
    }

    const cleanTopic = topic.trim();

    // Generate questions
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",

      messages: [
        {
          role: "system",
          content: `
You are an expert German language teacher.

Generate exactly 5 distinct quiz questions focusing exclusively
on this German grammar concept: "${cleanTopic}".

Use a mixture of these two question types:

1. "mcq": A multiple-choice question.
   Must include an options array.

2. "typing": An English-to-German translation question.
   Must not include options.

Return a JSON object with this exact structure:

{
  "questions": [
    {
      "type": "mcq",
      "prompt": "Ich sehe ___ Hund.",
      "answer": "den",
      "options": ["der", "die", "den"],
      "subtopic": "masculine_definite_article",
      "explanation": "Hund is masculine and acts as a direct object."
    },
    {
      "type": "typing",
      "prompt": "Translate: I love you (informal)",
      "answer": "Ich liebe dich",
      "subtopic": "pronouns",
      "explanation": "The direct object pronoun is dich."
    }
  ]
}

Ensure there are exactly 5 questions.
          `,
        },
      ],

      response_format: {
        type: "json_object",
      },
    });

    const rawContent = completion.choices[0].message.content;

    if (!rawContent) {
      throw new Error("OpenAI returned an empty response.");
    }

    const parsedJson = JSON.parse(rawContent);
    const questions = parsedJson.questions;

    // Validate generated questions
    if (!Array.isArray(questions) || questions.length !== 5) {
      throw new Error("Invalid question format returned by OpenAI.");
    }

    for (const q of questions) {
      if (
        !["mcq", "typing"].includes(q.type) ||
        typeof q.prompt !== "string" ||
        typeof q.answer !== "string" ||
        typeof q.explanation !== "string"
      ) {
        throw new Error("Generated question has an invalid structure.");
      }

      if (
        q.type === "mcq" &&
        (!Array.isArray(q.options) ||
          q.options.length < 2 ||
          !q.options.every((option: unknown) => typeof option === "string"))
      ) {
        throw new Error("Generated MCQ has invalid options.");
      }
    }

    // Save questions to Firestore
    const batch = db.batch();

    const savedQuestions = questions.map((q: any) => {
      const ref = db
        .collection("users")
        .doc(userId)
        .collection("questions")
        .doc();

      const savedQuestion = {
        id: ref.id,
        topic: cleanTopic.toLowerCase(),
        subtopic: q.subtopic || "grammar_practice",
        conceptId: `${cleanTopic.toLowerCase()}_sandbox`,
        type: q.type,
        prompt: q.prompt,
        answer: q.answer,
        options: q.type === "mcq" ? q.options : null,
        explanation: q.explanation,
        interval: 1,
        easeFactor: 2.5,
        repetitions: 0,
        nextReview: admin.firestore.Timestamp.now(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      batch.set(ref, savedQuestion);

      return savedQuestion;
    });

    await batch.commit();

    return res.status(200).json({
      success: true,
      data: savedQuestions,
    });

  } catch (error) {
    console.error("Vercel Function Error:", error);

    if (
      error instanceof Error &&
      error.message.includes("Firebase ID token")
    ) {
      return res.status(401).json({
        error: "Invalid or expired authentication token.",
      });
    }

    return res.status(500).json({
      error: "Failed to generate sandbox questions.",
    });
  }
}
