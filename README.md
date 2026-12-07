# Learnmitmir 🇩🇪

**An AI-assisted German language learning application built with React, TypeScript, Firebase and OpenAI.**

Learnmitmir is a full-stack language-learning application designed to support German vocabulary acquisition and grammar practice through interactive exercises, dictionary integration and spaced repetition.

Originally developed as a personal project to improve my German, the application combines AI-generated grammar exercises, dictionary-based vocabulary lookup and an SM-2-inspired review system to create a personalized learning experience.

## 🚀 Live Demo

**Live Application:** [Add your Vercel deployment URL]

**GitHub Repository:** [https://github.com/angithos/learnmitmir](https://github.com/angithos/learnmitmir)

## 📸 Screenshots

### Dashboard

The dashboard provides access to grammar practice, vocabulary learning and scheduled review sessions.

![Dashboard](screenshots/Dashboard.png)

### Grammar Practice

Generate German grammar exercises based on selected topics and practice through interactive multiple-choice and typing questions.

![Grammar Quiz](screenshots/GrammarPage.png)

![Vocabulary](screenshots/WordFormIdentifier.png)

### Vocabulary Management

Search for German words and save them to a personal vocabulary collection. Dictionary information, including grammatical gender, part of speech and definitions, is retrieved automatically.

![Vocabulary](screenshots/VocabularyPage.png)

### Spaced Repetition Review

Review questions using an SM-2-based scheduling system that adjusts future review intervals according to user performance.

![Review](screenshots/QuizRenderer.png)

## ✨ Features

- **AI-generated grammar exercises:** Generate topic-specific German grammar questions using OpenAI.
- **Interactive grammar quizzes:** Practice using multiple-choice and typing questions.
- **Vocabulary management:** Search, save and manage personal German vocabulary.
- **Dictionary integration:** Retrieve definitions, grammatical gender and parts of speech.
- **German lemma resolution:** Identify the base form of inflected German words.
- **Verb form extraction:** Retrieve relevant Präteritum and Partizip II forms.
- **Spaced repetition:** Schedule question reviews using an SM-2-based algorithm.
- **Personalized progress:** Store vocabulary, questions and review schedules separately for each user.
- **Authentication:** Secure user registration, login and protected application routes.

## 🧠 How It Works

### 1. AI Grammar Question Generation

The user selects a grammar topic, which is sent to a Vercel serverless API endpoint.

The backend:
1. Verifies the user's Firebase authentication token.
2. Sends a structured question-generation request to OpenAI.
3. Parses and validates the generated questions.
4. Stores the questions in the user's Firestore collection.
5. Returns the generated questions with their Firestore document IDs.

The questions are then displayed through a reusable question renderer.

### 2. Vocabulary and Dictionary Integration

Users can search for German words and retrieve dictionary information through the Free Dictionary API.

The application also supports identifying the lemma of inflected German words. For example, searching for *gesehen* resolves to *sehen*, allowing relevant verb forms to be associated with the base vocabulary entry.

Vocabulary information is stored in Firebase Firestore and can subsequently be used for learning exercises.

### 3. Spaced Repetition System

Learnmitmir implements an SM-2-based spaced repetition system to determine when questions should be reviewed again.

The system considers:
- User performance and selected rating.
- Current review interval.
- Ease factor.
- Number of successful repetitions.

Based on these values, the application calculates the next review interval and stores the updated schedule in Firestore.

### Grammar Question Flow

```text
User selects grammar topic
          ↓
Vercel Serverless API
          ↓
Firebase Authentication Verification
          ↓
OpenAI API
          ↓
Question Validation
          ↓
Firestore Question Storage
          ↓
Question Renderer
          ↓
User Answer
          ↓
SM-2 Calculation
          ↓
Firestore Review Progress
```

### Vocabulary Flow

```text
User searches for German word
          ↓
Free Dictionary API
          ↓
Dictionary Information
          ↓
Lemma Resolution / Verb Form Extraction
          ↓
Vocabulary Management
          ↓
Firestore Storage
          ↓
Vocabulary Practice
```

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Routing | React Router |
| Authentication | Firebase Authentication |
| Database | Firebase Firestore |
| Serverless Backend | Vercel API Routes |
| AI Integration | OpenAI API (GPT-4o-mini) |
| Dictionary | Free Dictionary API |
| Learning Algorithm | SM-2 Spaced Repetition |

## 🏗️ Architecture

The application uses a React frontend connected to Firebase services and a serverless backend hosted on Vercel.

- **React frontend:** Handles user interactions, vocabulary management and quiz rendering.
- **Firebase Authentication:** Manages user identity and authentication.
- **Firestore:** Stores user vocabulary, generated questions and review progress.
- **Vercel API:** Handles authenticated AI question generation.
- **OpenAI:** Generates structured German grammar exercises.
- **Dictionary API:** Supplies German vocabulary and grammatical information.

## ⚙️ Local Development

### Prerequisites

- Node.js and npm
- Firebase project
- OpenAI API key
- Vercel CLI

### Installation

Clone the repository:

```bash
git clone https://github.com/angithos/learnmitmir.git
cd learnmitmir
```

Install dependencies:

```bash
npm install
```

Configure the required environment variables in your local environment. These include your Firebase frontend configuration, Firebase Admin credentials and OpenAI API key.

Start the React development server:

```bash
npm start
```

For local testing of Vercel serverless functions:

```bash
vercel dev
```

**Note:** Never commit environment files, private keys or API credentials to the repository.

## 🔮 Future Improvements

- Expanded German grammar question coverage.
- Additional vocabulary-based exercise types.
- More detailed learning progress analytics.

## 👨‍💻 Author

Developed as a personal project to combine German language learning with practical full-stack software development and AI integration.
