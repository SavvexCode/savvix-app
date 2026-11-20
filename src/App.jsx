import React, { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import InstallAppPrompt from "./components/InstallAppPrompt";
import "./App.css";

// Load each screen only when its route is visited. This keeps the initial
// landing-page download lighter, especially on mobile connections.
const Landing = lazy(() => import("./pages/Landing"));
const Home = lazy(() => import("./pages/Home"));
const CommunityLayout = lazy(() => import("./pages/Community/CommunityLayout.jsx"));
const CommunityHome = lazy(() => import("./pages/Community/CommunityHome.jsx"));
const AIMode = lazy(() => import("./pages/AIMode/AIMode.jsx"));
const Contact = lazy(() => import("./pages/Contact/Contact.jsx"));
const SettingsLayout = lazy(() => import("./pages/Settings/SettingsLayout.jsx"));
const Profile = lazy(() => import("./pages/Settings/Profile/Profile.jsx"));
const Security = lazy(() => import("./pages/Settings/Security.jsx"));
const AiSettings = lazy(() => import("./pages/Settings/AiSettings/AiSettings.jsx"));
const Privacy = lazy(() => import("./pages/Settings/Privacy.jsx"));
const DeleteAccount = lazy(() => import("./pages/Settings/DeleteAccount.jsx"));
const Chat = lazy(() => import("./pages/Community/chat/Chat.jsx"));
const CommunityPlaceholder = lazy(() => import("./pages/Community/CommunityPlaceholder.jsx"));
const GroupDetail = lazy(() => import("./pages/Community/GroupDetail.jsx"));
const MoltbookAdmin = lazy(() => import("./pages/Admin/MoltbookAdmin.jsx"));

export default function App() {
  return (
    <>
      <Suspense
        fallback={
          <main className="app-route-skeleton" role="status" aria-label="Loading page">
            <div className="app-skeleton-topbar"><span className="app-skeleton-brand" /><span className="app-skeleton-nav" /><span className="app-skeleton-nav short" /></div>
            <section className="app-skeleton-content">
              <span className="app-skeleton-kicker" />
              <span className="app-skeleton-heading" />
              <span className="app-skeleton-subheading" />
              <div className="app-skeleton-grid">{[0, 1, 2].map((item) => <article className="app-skeleton-card" key={item}><span /><span /><span className="short" /></article>)}</div>
            </section>
          </main>
        }
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<Home />} />

          {/* COMMUNITY ROUTES */}
          <Route path="/community/*" element={<CommunityLayout />}>
            <Route index element={<CommunityHome />} />
            <Route path="chat" element={<Chat />} />
            <Route path="chat/:id" element={<Chat />} />
            <Route path="groups" element={<CommunityPlaceholder section="Groups" />} />
            <Route path="groups/:id" element={<GroupDetail />} />
            <Route path="resources" element={<CommunityPlaceholder section="Resources" />} />
          </Route>

          {/* Private operations route; not linked from student navigation. */}
          <Route path="/admin/moltbook" element={<MoltbookAdmin />} />

          <Route path="/ai" element={<AIMode />} />
          <Route path="/contact" element={<Contact />} />

          {/* SETTINGS */}
          <Route path="/settings/*" element={<SettingsLayout />}>
            <Route index element={<Profile />} />
            <Route path="profile" element={<Profile />} />
            <Route path="security" element={<Security />} />
            <Route path="ai" element={<AiSettings />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="delete" element={<DeleteAccount />} />
          </Route>
        </Routes>
      </Suspense>

      <InstallAppPrompt />
    </>
  );
}
