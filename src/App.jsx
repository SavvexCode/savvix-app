// App.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";

import Landing from "./pages/Landing";
import Home from "./pages/Home";
import InstallAppPrompt from "./components/InstallAppPrompt";

import CommunityLayout from "./pages/Community/CommunityLayout.jsx";
import CommunityHome from "./pages/Community/CommunityHome.jsx";
//import CommunityVerify from "./components/Community/CommunityVerify.jsx";

import AIMode from "./pages/AIMode/AIMode.jsx";
import Contact from "./pages/Contact/Contact.jsx";

import SettingsLayout from "./pages/Settings/SettingsLayout.jsx";
import Profile from "./pages/Settings/Profile/Profile.jsx";
import Security from "./pages/Settings/Security.jsx";
import AiSettings from "./pages/Settings/AiSettings/AiSettings.jsx";
import Privacy from "./pages/Settings/Privacy.jsx";
import DeleteAccount from "./pages/Settings/DeleteAccount.jsx";
import Chat from "./pages/Community/chat/Chat.jsx";
import CommunityPlaceholder from "./pages/Community/CommunityPlaceholder.jsx";
import MoltbookAdmin from "./pages/Admin/MoltbookAdmin.jsx";

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/home" element={<Home />} />

        {/* COMMUNITY ROUTES */}
        <Route path="/community/*" element={<CommunityLayout />}>
          <Route index element={<CommunityHome />} />
          <Route path="chat" element={<Chat />} />
          <Route path="chat/:id" element={<Chat />} />
          <Route path="groups" element={<CommunityPlaceholder section="Groups" />} />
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

      <InstallAppPrompt />
    </>
  );
}
