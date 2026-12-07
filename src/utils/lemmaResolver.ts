
import {
    lookupGermanWord,
    DictionaryData,
    DictionaryEntry
  } from "./dictionaryService";
  
  export interface VerbForms {
    past?: string;
    pastParticiple?: string;
  }


  interface LemmaResolution {
    searchedWord: string;
    baseWord: string;
    dictionaryData: DictionaryData;
    isInflectedForm: boolean;
    lemmaResolved: boolean;
  }
  
  // Extract the base word from definitions such as:
  // "past participle of sehen"
  // "simple past of sehen"
  function extractLemmaFromDefinition(
    definition: string
  ): string | null {
  
    const match = definition.match(/\bof\s+(.+?)\s*$/i);
  
    if (!match) {
      return null;
    }
  
    return match[1]
      .trim()
      .replace(/[.,;:]+$/, "");
  }
  
  export async function resolveGermanLemma(
    searchWord: string
  ): Promise<LemmaResolution | null> {
  
    // First, look up the word entered by the user
    const searchedData = await lookupGermanWord(searchWord);
  
    if (!searchedData) {
      return null;
    }
  
    let lemma: string | null = null;
  
    // Check all entries and senses for a "form of" tag
    for (const entry of searchedData.entries) {
  
      for (const sense of entry.senses) {
  
        const tags = sense.tags ?? [];
  
        if (tags.includes("form of")) {
  
          lemma = extractLemmaFromDefinition(
            sense.definition
          );
  
          if (lemma) {
            break;
          }
        }
      }
  
      if (lemma) {
        break;
      }
    }
  
    // The searched word is already its own base word
    if (!lemma) {
      return {
        searchedWord:searchWord,
        baseWord: searchedData.word,
        dictionaryData: searchedData,
        isInflectedForm: false,
        lemmaResolved: true
      };
    }
  
    // Look up the identified base word
    const baseData = await lookupGermanWord(lemma);
  
    // If the base word cannot be found, retain the original result
    if (!baseData) {
      return {
        searchedWord:searchWord,
        baseWord: searchedData.word,
        dictionaryData: searchedData,
        isInflectedForm: true,
        lemmaResolved: false
      };
    }
  
    return {
      searchedWord:searchWord,
      baseWord: baseData.word,
      dictionaryData: baseData,
      isInflectedForm: true,
      lemmaResolved: true
    };
  }


  
  export interface VerbForms {
    past?: string;
    pastParticiple?: string;
  }
  
  export function extractVerbForms(
    entries: DictionaryEntry[]
  ): VerbForms {
  
    const result: VerbForms = {};
  
    for (const entry of entries) {
  
      // Only process verbs
      if (entry.partOfSpeech !== "verb") {
        continue;
      }
  
      const forms = entry.forms ?? [];
  
      for (const form of forms) {
  
        const tags = form.tags ?? [];
  
        // Ignore multi-word forms
        if (form.word.trim().split(/\s+/).length > 1) {
          continue;
        }
  
        // Extract Präteritum
        if (
          tags.includes("past") &&
          !tags.includes("subjunctive") &&
          !tags.includes("participle")
        ) {
          result.past = form.word;
        }
  
        // Extract Partizip II
        if (
          tags.includes("past") &&
          tags.includes("participle")
        ) {
          result.pastParticiple = form.word;
        }
      }
    }
  
    return result;
  }
  
  