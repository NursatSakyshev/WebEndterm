import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ModeratorRoute from "./components/ModeratorRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminCategoriesPage from "./pages/AdminCategoriesPage";
import AdminPage from "./pages/AdminPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AttemptPage from "./pages/AttemptPage";
import AttemptsPage from "./pages/AttemptsPage";
import CollectionDetailPage from "./pages/CollectionDetailPage";
import CollectionsPage from "./pages/CollectionsPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MistakesPage from "./pages/MistakesPage";
import NewTestPage from "./pages/NewTestPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import QuestionFormPage from "./pages/QuestionFormPage";
import QuestionsPage from "./pages/QuestionsPage";
import RegisterPage from "./pages/RegisterPage";
import SavedPage from "./pages/SavedPage";
import StatsPage from "./pages/StatsPage";
import TrialPage from "./pages/TrialPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* public */}
        <Route index element={<HomePage />} />
        <Route path="questions" element={<QuestionsPage />} />
        <Route path="trial" element={<TrialPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* logged-in users */}
        <Route element={<ProtectedRoute />}>
          <Route path="test/new" element={<NewTestPage />} />
          <Route path="attempts" element={<AttemptsPage />} />
          <Route path="attempts/:id" element={<AttemptPage />} />
          <Route path="mistakes" element={<MistakesPage />} />
          <Route path="saved" element={<SavedPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:id" element={<CollectionDetailPage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* moderators */}
        <Route element={<ModeratorRoute />}>
          <Route path="questions/new" element={<QuestionFormPage />} />
          <Route path="questions/:id/edit" element={<QuestionFormPage />} />
          <Route path="admin" element={<AdminPage />}>
            <Route index element={<Navigate to="categories" replace />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
