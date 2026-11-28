import { useEffect } from "react";
import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { getActiveProfile } from "./services/storage.js";
import { PreferencesProvider } from "./context/LearningContext.jsx";
import AppLayout from "./components/AppLayout.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Lessons from "./pages/Lessons.jsx";
import LessonDetail from "./pages/LessonDetail.jsx";
import Quiz from "./pages/Quiz.jsx";
import Chat from "./pages/Chat.jsx";
import AIWriting from "./pages/AIWriting.jsx";
import Profile from "./pages/Profile.jsx";
import Flashcards from "./pages/Flashcards.jsx";
import Progress from "./pages/Progress.jsx";
import Speaking from "./pages/Speaking.jsx";
import { EmptyState } from "./components/UI.jsx";
import { Link } from "react-router-dom";
import ErrorBoundary from './components/ErrorBoundary.jsx';
function ProtectedRoute({ children }) {
  return getActiveProfile() ? children : <Navigate to="/login" replace />;
}
function RouteFocus() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const heading = document.querySelector("h1");
    heading?.focus({
      preventScroll: true,
    });
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    document.title = `${heading?.textContent || "Learn a little. Connect a lot."} | Mother Tongue`;
  }, [pathname, hash]);
  return null;
}
export default function App() {
  return (
    <ErrorBoundary><PreferencesProvider>
      <HashRouter>
        <RouteFocus />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/lessons" element={<Lessons />} />
            <Route
              path="/courses"
              element={<Navigate to="/lessons" replace />}
            />
            <Route path="/lessons/:id" element={<LessonDetail />} />
            <Route path="/quiz/:lessonId" element={<Quiz />} />
            <Route path="/chat" element={<Chat />} />
            <Route
              path="/translate"
              element={<AIWriting key="translate" mode="translate" />}
            />
            <Route
              path="/grammar"
              element={<AIWriting key="grammar" mode="grammar" />}
            />
            <Route path="/profile" element={<Profile />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/speaking" element={<Speaking />} />
            <Route
              path="/settings"
              element={<Navigate to="/profile#preferences" replace />}
            />
          </Route>
          <Route
            path="*"
            element={
              <main className="not-found">
                <h1 tabIndex="-1">Let’s find your way.</h1>
                <EmptyState
                  title="A little off the learning path"
                  description="This page doesn’t exist. Let’s get you somewhere useful."
                >
                  <Link
                    to={getActiveProfile() ? "/dashboard" : "/"}
                    className="button"
                  >
                    Back to your journey
                  </Link>
                </EmptyState>
              </main>
            }
          />
        </Routes>
      </HashRouter>
    </PreferencesProvider></ErrorBoundary>
  );
}
