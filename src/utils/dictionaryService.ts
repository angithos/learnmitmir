
export interface WordForm {
    word: string;
    tags: string[];
  }
  
  export interface DictionarySense {
    definition: string;
    tags?: string[];
  }
  
  export interface DictionaryEntry {
    partOfSpeech: string;
    senses: DictionarySense[];
    forms?: WordForm[];
  }
  
  export interface DictionaryData {
    word: string;
    entries: DictionaryEntry[];
  }
  
  export async function lookupGermanWord(
    word: string
  ): Promise<DictionaryData | null> {
  
    const searchWord = word.trim();
  
    if (!searchWord) {
      return null;
    }
  
    const url = `https://freedictionaryapi.com/api/v1/entries/de/${encodeURIComponent(searchWord)}`;
  
    const response = await fetch(url);
  
    // Word doesn't exist in the dictionary
    if (response.status === 404) {
      return null;
    }
  
    // Other API errors
    if (!response.ok) {
      throw new Error(
        `Dictionary API error: ${response.status}`
      );
    }
  
    const data: DictionaryData = await response.json();
  
    // Check whether the response contains dictionary entries
    if (!data.entries || data.entries.length === 0) {
      return null;
    }
  
    return data;
  }
  

