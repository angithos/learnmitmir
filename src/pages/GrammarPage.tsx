import { useNavigate } from "react-router";
import { auth } from "../firebase/firebaseconfig";
import GrammarSandboxInput from "./GrammarInputField";
import { useEffect, useState } from "react";
import "../styles/GrammarPage.css";
import WordFormsSearch from "../components/WordForms/WordFormsSearch";
import {
  fetchQuizQuestions,
  fetchQuestionConcepts
} from "../utils/fetchQuestions";
// import { resolveGermanLemma, extractVerbForms } from "../utils/lemmaResolver";


export default function GrammarPage() {
  const [concepts, setConcepts] = useState<string[]>([]);
const [selectedConcept, setSelectedConcept] = useState("all");
const [loadingConcepts, setLoadingConcepts] = useState(true);
  const user = auth.currentUser;
  const navigate = useNavigate();

  useEffect(() => {
    async function loadConcepts() {
      const fetchedConcepts = await fetchQuestionConcepts();
  
      setConcepts(fetchedConcepts);
      setLoadingConcepts(false);
    }
  
    loadConcepts();
  }, []);

  // const testLemmaResolver = async () => {
  //   const words = ["sehen", "sah", "gesehen"];
  
  //   for (const word of words) {
  //     const result = await resolveGermanLemma(word);
  
  //     if (result) {
  //       const forms = extractVerbForms(
  //         result.dictionaryData.entries
  //       );
  
  //       console.log(word, {
  //         baseWord: result.baseWord,
  //         forms: forms
  //       });
  //     }
  //   }
  // };
  const handleAISandboxCall = async (selectedTopic: string) => {
    if (!user) {
      alert("Please log in to generate sandbox questions.");
      return;
    }

    try {
      const token = await user.getIdToken();

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ topic: selectedTopic }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status: ${res.status}`);
      }

      const result = await res.json();

      if (result.data.length > 0) {
        navigate("/question_renderer", {
          state: { customQuestions: result.data },
        });
      } else {
        alert(
          "The AI couldn't formulate questions for that topic. Try a different grammar keyword!"
        );
      }
    } catch (err) {
      console.error("Failed to generate sandbox questions:", err);
      alert("Something went wrong connecting to the generation server.");
    }
  };

  async function handleRandomQuiz() {
    try {
      const concept = selectedConcept === "all"
        ? undefined
        : selectedConcept;
  
      const questions = await fetchQuizQuestions(concept);
  
      if (questions === null) {
        console.log("No authenticated user");
        return;
      }
  
      if (questions.length === 0) {
        alert("No questions available for this concept.");
        return;
      }
  
      navigate("/question_renderer", {
        state: { customQuestions: questions },
      });
  
    } catch (error) {
      console.error("Failed to fetch quiz questions:", error);
    }
  }

  return (
    <main className="grammar-page">
      <div className="grammar-container">

        <button
          className="grammar-back-button"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>

        <header className="grammar-header">
          <h1>Grammar Practice</h1>
          <p>Practice German grammar your way.</p>
        </header>

        <section className="grammar-options">

          {/* Custom AI Practice */}

          <article className="grammar-card">
            <div className="grammar-card-header">
              <div className="grammar-card-icon">
                ✨
              </div>

              <div>
                <h2>Custom AI Practice</h2>

                <p>
                  Want to practice a specific grammar concept?
                  Enter a topic and let AI create a custom quiz for you.
                </p>
              </div>
            </div>



            <GrammarSandboxInput
              onGenerate={handleAISandboxCall}
            />
          </article>

          {/* Random Practice */}

          <article className="grammar-card">
            <div className="grammar-card-header">
              <div className="grammar-card-icon">
                🎲
              </div>

              <div>
                <h2>Random Grammar Practice</h2>

                <p>
                  Not sure what to practice? Get a random selection
                  of grammar questions from your existing collection.
                </p>
              </div>
            </div>
            <div className="concept-selector">
  <h3>Select a concept</h3>

  {loadingConcepts ? (
    <p>Loading concepts...</p>
  ) : (
    <div className="concept-slider">

      <button
        className={`concept-option ${
          selectedConcept === "all" ? "active" : ""
        }`}
        onClick={() => setSelectedConcept("all")}
      >
        All Concepts
      </button>

      {concepts.map((concept) => (
        <button
          key={concept}
          className={`concept-option ${
            selectedConcept === concept ? "active" : ""
          }`}
          onClick={() => setSelectedConcept(concept)}
        >
          {concept.replace(/_/g, " ")}
        </button>
      ))}

    </div>
  )}
</div>
            <button
              className="grammar-action-button"
              onClick={handleRandomQuiz}
            >
              Start Random Quiz →
            </button>
          </article>
          {/* Word Forms & Conjugation */}

<article className="grammar-card">
  <div className="grammar-card-header">
    <div className="grammar-card-icon">
      📖
    </div>

    <div>
      <h2>Word Forms & Conjugation</h2>

      <p>
        Explore German verb conjugations, past forms
        and grammatical transformations.
      </p>
    </div>
  </div>

  <WordFormsSearch />
</article>

 

        </section>

      </div>
    </main>
  );
}