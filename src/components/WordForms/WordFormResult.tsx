
import { VerbForms } from "../../utils/lemmaResolver";

interface WordFormResultProps {
  baseWord: string;
  definition: string;
  partOfSpeech: string;
  searchedWord: string;
  isInflectedForm: boolean;
  forms: VerbForms;
}

export default function WordFormResult({
  baseWord,
  definition,
  partOfSpeech,
  searchedWord,
  isInflectedForm,
  forms
}: WordFormResultProps) {

  return (
    <div className="word-form-result">

      <div className="word-form-result-header">
        <div>
          <h2>{baseWord}</h2>
          <span>{partOfSpeech}</span>
        </div>

        {isInflectedForm && (
          <span className="word-form-badge">
            Resolved from {searchedWord}
          </span>
        )}
      </div>

      <div className="word-form-definition">
        <h3>Definition</h3>
        <p>{definition}</p>
      </div>

      <div className="word-form-details">
        <h3>Verb Forms</h3>

        <div className="word-form-grid">

          <div className="word-form-item">
            <span>Präteritum</span>
            <strong>{forms.past || "Not available"}</strong>
          </div>

          <div className="word-form-item">
            <span>Partizip II</span>
            <strong>
              {forms.pastParticiple || "Not available"}
            </strong>
          </div>

        </div>
      </div>

    </div>
  );
}
