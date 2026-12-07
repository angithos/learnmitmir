
import { useState } from "react";
import {
  resolveGermanLemma,
  extractVerbForms
} from "../../utils/lemmaResolver";
import WordFormResult from "./WordFormResult";

import type { DictionaryEntry } from "../../utils/dictionaryService";
import type { VerbForms } from "../../utils/lemmaResolver";
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    doc
  } from "firebase/firestore";
  
  import { db, auth } from "../../firebase/firebaseconfig";

interface SearchResult {
  baseWord: string;
  definition: string;
  partOfSpeech: string;
  searchedWord: string;
  isInflectedForm: boolean;
  forms: VerbForms;
}

export default function WordFormsSearch() {
  const [word, setWord] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
const [saveMessage, setSaveMessage] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!word.trim() || loading) return;

    setLoading(true);
    setError("");
    setSaveMessage("")
    setResult(null);

    try {
      // Resolve the searched word to its base word
      const resolved = await resolveGermanLemma(word.trim());

      if (!resolved) {
        setError("Word not found. Please check your spelling.");
        return;
      }

      // Find the verb entry
      const verbEntry = resolved.dictionaryData.entries.find(
        (entry: DictionaryEntry) =>
          entry.partOfSpeech.toLowerCase() === "verb"
      );

      if (!verbEntry) {
        setError("This feature currently supports verbs only.");
        return;
      }

      // Extract the definition
      const definition =
        verbEntry.senses.find(
          (sense) => sense.definition
        )?.definition ?? "No definition available.";

      // Extract useful verb forms
      const forms = extractVerbForms(
        [verbEntry]
      );

      setResult({
        baseWord: resolved.baseWord,
        definition,
        partOfSpeech: verbEntry.partOfSpeech,
        searchedWord: word.trim(),
        isInflectedForm: resolved.isInflectedForm,
        forms
      });

    } catch (error) {
      console.error("Dictionary search failed:", error);
      setError("Something went wrong while searching. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  async function saveWordFormsToVocabulary() {
    if (!result || saving) return;

    const user = auth.currentUser;

    if (!user) {
        setSaveMessage("Please log in to save vocabulary.");
        return;
    }

    setSaving(true);
    setSaveMessage("");

    try {
        const vocabRef = collection(
            db,
            "users",
            user.uid,
            "vocabulary"
        );

        // Get the user's existing vocabulary
        const existingVocab = await getDocs(vocabRef);

        // Find the base word, ignoring capitalization
        const normalizedWord = result.baseWord.trim().toLowerCase();

        const existingDocument = existingVocab.docs.find((docSnap) => {
            const existingWord = docSnap.data().word;

            return (
                typeof existingWord === "string" &&
                existingWord.trim().toLowerCase() === normalizedWord
            );
        });

        if (existingDocument) {
            // Prepare only fields that are currently missing
            const existingData = existingDocument.data();
            const updates: Record<string, string> = {};

            if (!existingData.partofspeech) {
                updates.partofspeech = "verb";
            }

            if (
                !existingData.definition &&
                result.definition
            ) {
                updates.definition = result.definition;
            }

            if (!existingData.past && result.forms.past) {
                updates.past = result.forms.past;
            }

            if (
                !existingData.pastParticiple &&
                result.forms.pastParticiple
            ) {
                updates.pastParticiple = result.forms.pastParticiple;
            }

            // Update only if something is missing
            if (Object.keys(updates).length > 0) {
                const documentRef = doc(
                    db,
                    "users",
                    user.uid,
                    "vocabulary",
                    existingDocument.id
                );

                await updateDoc(documentRef, updates);

                setSaveMessage(
                    `${result.baseWord} was updated with missing information!`
                );
            } else {
                setSaveMessage(
                    `${result.baseWord} is already up to date in your vocabulary.`
                );
            }

        } else {
            // Create a new vocabulary document
            await addDoc(vocabRef, {
                word: result.baseWord,
                partofspeech: "verb",
                definition: result.definition,
                ...(result.forms.past && {
                    past: result.forms.past
                }),
                ...(result.forms.pastParticiple && {
                    pastParticiple: result.forms.pastParticiple
                })
            });

            setSaveMessage(
                `${result.baseWord} was added to your vocabulary!`
            );
        }

    } catch (error) {
        console.error("Failed to save word forms:", error);
        setSaveMessage("Failed to save vocabulary. Please try again.");
    } finally {
        setSaving(false);
    }
}

  return (
    <div className="word-forms-search">

      <form onSubmit={handleSearch}>
        <div className="grammar-input-wrapper">

          <input
            type="text"
            placeholder="e.g. sehen, sah, gesehen..."
            value={word}
            onChange={(e) => setWord(e.target.value)}
            disabled={loading}
            className="grammar-topic-input"
          />

          <button
            type="submit"
            disabled={loading || !word.trim()}
            className="grammar-generate-button"
          >
            {loading ? "Searching..." : "Search →"}
          </button>

        </div>
      </form>

      {error && (
        <p className="error-message">{error}</p>
      )}

      {result && (
        <WordFormResult
          baseWord={result.baseWord}
          definition={result.definition}
          partOfSpeech={result.partOfSpeech}
          searchedWord={result.searchedWord}
          isInflectedForm={result.isInflectedForm}
          forms={result.forms}
        />
      )}
      {result && (
    <div className="word-form-save">
        <button
            className="grammar-action-button"
            type="button"
            onClick={saveWordFormsToVocabulary}
            disabled={saving}
        >
            {saving ? "Saving..." : "Save / Update Vocabulary"}
        </button>

        {saveMessage && (
            <p>{saveMessage}</p>
        )}
    </div>
)}

    </div>
  );
}
