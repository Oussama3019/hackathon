import type { ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import Layout from "./components/Layout";
import { Loading, ToastProvider } from "./components/ui";
import { AuthProvider, useAuth } from "./lib/auth";
import Admin from "./pages/Admin";
import Community from "./pages/Community";
import Contribute from "./pages/Contribute";
import EditProfile from "./pages/EditProfile";
import Explore from "./pages/Explore";
import HandoverPage from "./pages/handover/HandoverPage";
import Handovers from "./pages/handover/Handovers";
import MyHandover from "./pages/handover/MyHandover";
import Inbox from "./pages/Inbox";
import Journey from "./pages/Journey";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import People from "./pages/People";
import ProfilePage from "./pages/ProfilePage";
import QuestionPage from "./pages/QuestionPage";
import Resources, { ResourcePage } from "./pages/Resources";
import SchoolPage from "./pages/SchoolPage";
import Support from "./pages/Support";
import Chains, { ChainPage } from "./pages/quests/Chains";
import Knowledge, { KnowledgePage } from "./pages/quests/Knowledge";
import NewQuest from "./pages/quests/NewQuest";
import QuestBoard from "./pages/quests/QuestBoard";
import QuestDetail from "./pages/quests/QuestDetail";
import Rewards from "./pages/quests/Rewards";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Remount the profile page when the id changes, so local state is reset. */
function ProfileRoute() {
  const { id } = useParams();
  return <ProfilePage key={id} />;
}

/** Remount the handover page when the id changes, so local state is reset. */
function HandoverRoute() {
  const { id } = useParams();
  return <HandoverPage key={id} />;
}

/** Remount the quest page when the id changes, so local state is reset. */
function QuestRoute() {
  const { id } = useParams();
  return <QuestDetail key={id} />;
}

function NotFound() {
  return (
    <div className="py-20 text-center">
      <div className="text-6xl">🧭</div>
      <h1 className="mt-4 text-4xl font-extrabold">Lost in Rennes?</h1>
      <p className="mt-2 text-ink-soft">This page doesn't exist.</p>
      <Link to="/home" className="btn btn-sun mt-6">Back home</Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/home" element={<Journey />} />
              {/* the roadmap is the home page now */}
              <Route path="/roadmap" element={<Navigate to="/home" replace />} />
              <Route path="/handovers" element={<Handovers />} />
              <Route path="/handovers/mine" element={<MyHandover />} />
              <Route path="/handovers/:id" element={<HandoverRoute />} />
              <Route path="/quests" element={<QuestBoard />} />
              <Route path="/quests/new" element={<NewQuest />} />
              <Route path="/quests/:id" element={<QuestRoute />} />
              <Route path="/chains" element={<Chains />} />
              <Route path="/chains/:id" element={<ChainPage />} />
              <Route path="/knowledge" element={<Knowledge />} />
              <Route path="/knowledge/:id" element={<KnowledgePage />} />
              <Route path="/rewards" element={<Rewards />} />
              <Route path="/people" element={<People />} />
              <Route path="/profile/edit" element={<EditProfile />} />
              <Route path="/profile/:id" element={<ProfileRoute />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/schools/:id" element={<SchoolPage />} />
              <Route path="/community" element={<Community />} />
              <Route path="/community/:id" element={<QuestionPage />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/resources/:slug" element={<ResourcePage />} />
              <Route path="/inbox" element={<Inbox />} />
              <Route path="/contribute" element={<Contribute />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/support" element={<Support />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
