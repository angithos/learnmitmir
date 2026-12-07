
import { useState, useEffect} from "react";
import { useNavigate } from "react-router";
import { db, auth } from "../firebase/firebaseconfig";
import { addDoc, collection ,getDocs, query, orderBy,deleteDoc,doc} from "firebase/firestore";
import { convertQuestions, fetchVocabulary } from "../utils/fetchQuestions";

type Gender = "der" | "die" | "das";

interface DictionaryData {
    entries: Entry[];
}

interface Entry {
    partOfSpeech: string;
    senses: Sense[];
}

interface Sense {
    definition: string;
    tags?: string[];
}

export interface VocabularyWord {
    id?: string;
    word: string;
    gender?: Gender;
    partofspeech?: string;
    definition?: string;
    past?: string;
    pastParticiple?: string;
}

export default function Vocabulary() {
    const [word, setWord] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [selectedVocabulary, setSelectedVocabulary] =
        useState<VocabularyWord | null>(null);

    const [searching, setSearching] = useState(false);
    const [saving, setSaving] = useState(false);
    const [vocabulary, setVocabulary] = useState<VocabularyWord[]>([]);
    const [loadingVocabulary, setLoadingVocabulary] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const navigate = useNavigate();
    async function handleDeleteVocabulary(id?: string) {
        if (!id) return;
    
        const user = auth.currentUser;
    
        if (!user) {
            setError("Please log in to delete vocabulary.");
            return;
        }
    
        const confirmed = window.confirm(
            "Are you sure you want to delete this vocabulary word?"
        );
    
        if (!confirmed) return;
    
        setDeletingId(id);
        setError(null);
    
        try {
            const wordRef = doc(
                db,
                "users",
                user.uid,
                "vocabulary",
                id
            );
    
            await deleteDoc(wordRef);
    
            await loadVocabulary();
    
        } catch (error) {
            console.error("Failed to delete vocabulary:", error);
            setError("Failed to delete vocabulary. Please try again.");
        } finally {
            setDeletingId(null);
        }
    }

    async function loadVocabulary() {
        const user = auth.currentUser;
    
        if (!user) {
            setVocabulary([]);
            setLoadingVocabulary(false);
            return;
        }
    
        try {
            const vocabRef = collection(
                db,
                "users",
                user.uid,
                "vocabulary"
            );
    
            const snapshot = await getDocs(
                query(vocabRef, orderBy("word"))
            );
    
            const savedWords: VocabularyWord[] = snapshot.docs.map((docSnap) => ({
                id: docSnap.id,
                ...docSnap.data()
            } as VocabularyWord));
    
            setVocabulary(savedWords);
    
        } catch (error) {
            console.error("Failed to load vocabulary:", error);
            setError("Could not load your saved vocabulary.");
        } finally {
            setLoadingVocabulary(false);
        }
    }
    useEffect(() => {
        loadVocabulary();
    }, []);

    // Search dictionary API
    async function handleSearch(search: string) {
        const trimmedWord = search.trim();

        if (!trimmedWord) {
            setError("Please enter a German word.");
            return;
        }

        setError(null);
        setSelectedVocabulary(null);
        setSearching(true);

        try {
            const fetchData = async (searchWord: string): Promise<DictionaryData | null> => {
                try {
                    const res = await fetch(
                        `https://freedictionaryapi.com/api/v1/entries/de/${encodeURIComponent(searchWord)}`
                    );

                    if (!res.ok) return null;

                    return await res.json();
                } catch (error) {
                    console.error("Dictionary API error:", error);
                    return null;
                }
            }

            let finalWord = trimmedWord;
            let data = await fetchData(finalWord);

            // Try capitalized version if the lookup fails
            if (!data || !data.entries?.length) {
                const capitalizedWord =
                    trimmedWord.charAt(0).toUpperCase() +
                    trimmedWord.slice(1).toLowerCase();

                if (capitalizedWord !== trimmedWord) {
                    data = await fetchData(capitalizedWord);
                    finalWord = capitalizedWord;
                }
            }

            if (!data || !data.entries?.length) {
                setError("Word not found. Please try another word.");
                return;
            }

            const entry = data.entries.find(
                (item) => item.senses?.length > 0
            );

            if (!entry) {
                setError("No definition available for this word.");
                return;
            }

            const tags = entry.senses[0].tags || [];

            let article: Gender | undefined;

            if (tags.includes("plural")) {
                article = "die";
            } else if (tags.includes("masculine")) {
                article = "der";
            } else if (tags.includes("feminine")) {
                article = "die";
            } else if (tags.includes("neuter")) {
                article = "das";
            }

            const vocabularyWord: VocabularyWord = {
                word: finalWord,
                gender: article,
                partofspeech: entry.partOfSpeech,
                definition: entry.senses[0].definition,
            };

            setSelectedVocabulary(vocabularyWord);

        } catch (error) {
            console.error("Search failed:", error);
            setError("Something went wrong while searching.");
        } finally {
            setSearching(false);
        }
    }

    // Save selected vocabulary to Firestore
    async function handleAddVocabulary() {
        if (!selectedVocabulary) return;

        const user = auth.currentUser;

        if (!user) {
            setError("Please log in to save vocabulary.");
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const vocabRef = collection(
                db,
                "users",
                user.uid,
                "vocabulary"
            );


 // Get the user's existing vocabulary
const existingVocab = await getDocs(vocabRef);

// Compare words without considering capitalization
const normalizedWord = selectedVocabulary.word.trim().toLowerCase();

const isDuplicate = existingVocab.docs.some((docSnap) => {
    const existingWord = docSnap.data().word;

    return (
        typeof existingWord === "string" &&
        existingWord.trim().toLowerCase() === normalizedWord
    );
});

// Stop if the word already exists
if (isDuplicate) {
    setError(`"${selectedVocabulary.word}" is already in your vocabulary.`);
    return;
}

// Save if it is not a duplicate
await addDoc(vocabRef, {
    word: selectedVocabulary.word,
    ...(selectedVocabulary.gender && {
        gender: selectedVocabulary.gender
    }),
    partofspeech: selectedVocabulary.partofspeech,
    definition: selectedVocabulary.definition
});
await loadVocabulary();
alert(`${selectedVocabulary.word} added to your vocabulary!`);

setSelectedVocabulary(null);
setWord("");


        } catch (error) {
            console.error("Failed to save vocabulary:", error);
            setError("Failed to save vocabulary.");
        } finally {
            setSaving(false);
        }
    }

    // Fetch existing vocabulary and start quiz
    async function callFetchVocabFunction(): Promise<void> {
        try {
            const vocabdata = await fetchVocabulary();

            if (vocabdata === null) {
                console.log("Could not fetch vocabulary.");
                return;
            }

            const convertedQuestions = convertQuestions(vocabdata);

            if (convertedQuestions.length === 0) {
                alert("No vocabulary words available for this quiz.");
                return;
            }

            navigate("/question_renderer", {
                state: { customQuestions: convertedQuestions },
            });

        } catch (error) {
            console.error("Failed to fetch Vocab Questions", error);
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
                    <h1>Practice German Vocabulary</h1>
                    <p>Add new words or practice existing vocabulary</p>
                </header>

                <section className="grammar-options">

                    {/* Dictionary Search */}

                    <article className="grammar-card">
                        <div className="grammar-card-header">
                            <div className="grammar-card-icon">
                                ✨
                            </div>

                            <div className="grammar-sandbox">

                                <h2>Search German Vocabulary</h2>

                                <div className="grammar-input-wrapper">
                                    <input
                                        type="text"
                                        placeholder="Search for a German word..."
                                        className="grammar-topic-input"
                                        value={word}
                                        onChange={(e) => {
                                            setWord(e.target.value);
                                            setSelectedVocabulary(null);
                                            setError(null);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                handleSearch(word);
                                            }
                                        }}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => handleSearch(word)}
                                        className="grammar-generate-button"
                                        disabled={searching || !word.trim()}
                                    >
                                        {searching ? "Searching..." : "Search →"}
                                    </button>
                                </div>

                                {error && (
                                    <p className="error-message">
                                        {error}
                                    </p>
                                )}

                                {selectedVocabulary && (
                                    <div className="grammar-suggestions">

                                        <h2>
                                            {selectedVocabulary.word}
                                        </h2>

                                        <p>
                                            <strong>Article:</strong>{" "}
                                            {selectedVocabulary.gender || "Not available"}
                                        </p>

                                        <p>
                                            <strong>Part of Speech:</strong>{" "}
                                            {selectedVocabulary.partofspeech || "Not available"}
                                        </p>

                                        <p>
                                            <strong>Definition:</strong>{" "}
                                            {selectedVocabulary.definition || "Not available"}
                                        </p>

                                        <button
                                            type="button"
                                            className="grammar-action-button"
                                            onClick={handleAddVocabulary}
                                            disabled={saving}
                                        >
                                            {saving
                                                ? "Adding..."
                                                : "Add to Vocabulary +"}
                                        </button>

                                    </div>
                                )}

                            </div>
                        </div>
                    </article>

                    {/* Random Vocabulary Practice */}

                    <article className="grammar-card">
                        <div className="grammar-card-header">
                            <div className="grammar-card-icon">
                                🎲
                            </div>

                            <div>
                                <h2>Random Vocabulary Practice</h2>

                                <p>
                                    Not sure what to practice? Get a random
                                    selection of vocabulary questions from
                                    your existing collection.
                                </p>
                            </div>
                        </div>

                        <button
                            className="grammar-action-button"
                            onClick={callFetchVocabFunction}
                        >
                            Start Random Quiz →
                        </button>
                    </article>

                </section>
                <section className="saved-vocabulary">
    <h2>My Vocabulary</h2>

    {loadingVocabulary ? (
        <p>Loading vocabulary...</p>
    ) : vocabulary.length === 0 ? (
        <p>You haven't saved any vocabulary yet.</p>
    ) : (
        <div className="vocabulary-list">
            {vocabulary.map((item) => (
                <div className="vocabulary-item" key={item.id}>
    <div className="vocabulary-word">
        <h3>
            {item.gender && `${item.gender} `}
            {item.word}
        </h3>

        <span>{item.partofspeech}</span>
    </div>

    <p>{item.definition}</p>

    <button
        className="delete-vocabulary-button"
        onClick={() => handleDeleteVocabulary(item.id)}
        disabled={deletingId === item.id}
    >
        {deletingId === item.id ? "Deleting..." : "Delete"}
    </button>
</div>
            ))}
        </div>
    )}
</section>
            </div>
        </main>
    );
}
