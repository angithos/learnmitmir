import { collection, getDocs, query, where, Timestamp } from "firebase/firestore";
import { db, auth } from "../firebase/firebaseconfig";
import { MOCK_QUESTIONS } from "../pages/mockdata";
import { Question } from "../types/Question";
import { SM2State } from "./sm2"; // Or wherever your SM2State interface lives
import { VocabularyWord } from "../pages/Vocabulary";

// We create a new type that holds the question data AND its current SM2 history
export interface ReviewQuestion extends Question {
  sm2State: SM2State;
}

/**
 * Fetches all items from Firestore that are due for review and matches them 
 * with their question text data.
 * 
 * @param isTestingMode - If true, fetches items due up to 48 hours from now so you can test instantly.
 */

export async function attachSM2State(
  questions: Question[]
): Promise<ReviewQuestion[]> {
  const user = auth.currentUser;

  if (!user) {
    console.error("No authenticated user found.");
    return [];
  }

  try {
    // 1. Fetch all saved review progress for the user
    const progressRef = collection(
      db,
      "users",
      user.uid,
      "progress"
    );

    const progressSnapshot = await getDocs(progressRef);

    // 2. Store progress in a Map for quick question ID lookup
    const progressMap = new Map<string, SM2State>();

    progressSnapshot.forEach((docSnap) => {
      const data = docSnap.data();

      progressMap.set(docSnap.id, {
        interval: data.interval ?? 0,
        easeFactor: data.easeFactor ?? 2.5,
        repetitions: data.repetitions ?? 0,
      });
    });

    // 3. Attach saved SM2 state to each question
    const questionsWithProgress: ReviewQuestion[] = questions.map(
      (question) => {
        const savedState = progressMap.get(question.id);

        return {
          ...question,
          sm2State: savedState ?? {
            interval: 0,
            easeFactor: 2.5,
            repetitions: 0,
          },
        };
      }
    );

    return questionsWithProgress;

  } catch (error) {
    console.error("Failed to fetch SM2 progress:", error);
    throw error;
  }
}


export async function fetchDueReviews(
  isTestingMode = false
): Promise<ReviewQuestion[]> {
  const user = auth.currentUser;

  if (!user) {
    console.error("No authenticated user found.");
    return [];
  }

  let cutoffTime = new Date();

  if (isTestingMode) {
    cutoffTime.setDate(cutoffTime.getDate() + 2);
  }

  try {
    // 1. Fetch due progress documents
    const progressRef = collection(
      db,
      "users",
      user.uid,
      "progress"
    );

    const q = query(
      progressRef,
      where("nextReview", "<=", Timestamp.fromDate(cutoffTime))
    );

    const querySnapshot = await getDocs(q);

    // 2. Get all mock questions
    const allMockQuestions = Object.values(MOCK_QUESTIONS).flat();

    // 3. Get dynamic vocabulary questions
    const vocabulary = await fetchVocabulary();
    const dynamicQuestions = vocabulary
      ? convertQuestions(vocabulary)
      : [];

    // 4. Combine both question sources
    const allQuestions: Question[] = [
      ...allMockQuestions,
      ...dynamicQuestions
    ];

    // 5. Match due progress with the corresponding question
    const dueQuestions: ReviewQuestion[] = [];

    querySnapshot.forEach((docSnap) => {
      const progressData = docSnap.data();

      const matchedQuestion = allQuestions.find(
        question => question.id === docSnap.id
      );

      if (matchedQuestion) {
        dueQuestions.push({
          ...matchedQuestion,
          sm2State: {
            interval: progressData.interval ?? 0,
            easeFactor: progressData.easeFactor ?? 2.5,
            repetitions: progressData.repetitions ?? 0,
          }
        });
      }
    });

    return dueQuestions;

  } catch (error) {
    console.error("Error fetching due reviews:", error);
    return [];
  }
}



export async function fetchQuizQuestions(
  conceptId?: string
): Promise<ReviewQuestion[] | null> {
  const user = auth.currentUser;

  if (!user) {
    console.log("No authenticated user");
    return null;
  }

  try {
    const questionsRef = collection(
      db,
      "users",
      user.uid,
      "questions"
    );

    let querySnapshot;

    if (conceptId) {
      const q = query(
        questionsRef,
        where("conceptId", "==", conceptId)
      );

      querySnapshot = await getDocs(q);
    } else {
      querySnapshot = await getDocs(questionsRef);
    }

    const questions: Question[] = [];

    querySnapshot.forEach((docSnap) => {
      const questionData = docSnap.data() as Question;

      questions.push({
        ...questionData,
        id: docSnap.id,
      });
    });

    // Limit the selected questions to 10
    return await attachSM2State(questions.slice(0, 10));

  } catch (error) {
    console.error("Failed to fetch quiz questions:", error);
    throw error;
  }
}

export async function fetchVocabulary(): Promise<VocabularyWord[] | null> {
  const user = auth.currentUser;

  if (user == null) {
      return null;
  }

  try {
      const vocabRef = collection(
          db,
          "users",
          user.uid,
          "vocabulary"
      );

      const querySnapshot = await getDocs(vocabRef);

      const vocabdata: VocabularyWord[] = [];

      querySnapshot.forEach((docSnap) => {
        const vocabularyData = {
          id: docSnap.id,
          ...docSnap.data()
      } as VocabularyWord;
          vocabdata.push(vocabularyData);
      });

      return vocabdata;

  } catch (error) {
      console.error("Failed to fetch vocabulary", error);
      return null;
  }
}

export function convertQuestions(
  questions: VocabularyWord[]
): Question[] {

  return questions
      .filter((vocabQuestion) => vocabQuestion.gender !== undefined)
      .map((vocabQuestion) => {

          const answer = vocabQuestion.gender!;
          const q_id = vocabQuestion.id!;
          const word = vocabQuestion.word;

          const prompt = `What's the article for ${word}`;

          let explanation: string;

          if (answer === "der") {
              explanation = `${word} is a masculine word`;
          } 
          else if (answer === "die") {
              explanation = `${word} is a feminine word`;
          } 
          else {
              explanation = `${word} is a neuter word`;
          }

          const question: Question = {
              id: q_id,
              topic: "vocabulary",
              subtopic: "article",
              conceptId: "vocabulary_article",
              type: "mcq",
              prompt: prompt,
              answer: answer,
              options: ["der", "die", "das"],
              explanation: explanation,
              createdAt: Timestamp.now()
          };

          return question;
      });
}


export async function fetchQuestionConcepts(): Promise<string[]> {
  const user = auth.currentUser;

  if (!user) {
    return [];
  }

  try {
    const questionsRef = collection(
      db,
      "users",
      user.uid,
      "questions"
    );

    const snapshot = await getDocs(questionsRef);

    const concepts = new Set<string>();

    snapshot.forEach((docSnap) => {
      const conceptId = docSnap.data().conceptId;

      if (conceptId) {
        concepts.add(conceptId);
      }
    });

    return Array.from(concepts).sort();

  } catch (error) {
    console.error("Failed to fetch concepts:", error);
    return [];
  }
}
