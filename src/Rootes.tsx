
import { Routes, Route } from "react-router";
import SignUp from "./auth/Signup";
import SignIn from "./auth/Signin";
import ProtectedRoute from "./auth/ProtectedRoute";

import Dashboard from "./pages/Dashboard";
import QuestionRenderer from "./pages/QuestionRenderer";
import Vocabulary from "./pages/Vocabulary";
import GrammarPage from "./pages/GrammarPage";

export default function Rootes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/signin" element={<SignIn />} />

      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/vocabulary"
        element={
          <ProtectedRoute>
            <Vocabulary />
          </ProtectedRoute>
        }
      />

      <Route
        path="/grammarPage"
        element={
          <ProtectedRoute>
            <GrammarPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/question_renderer"
        element={
          <ProtectedRoute>
            <QuestionRenderer />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
