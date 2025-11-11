import React from "react";
import "./firebase.js";
import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Home from "./pages/Home";
import CommunityLayout from "./pages/Community/CommunityLayout.jsx";
import AIMode from "./pages/AIMode/AIMode.jsx";
import Contact from "./pages/Contact/Contact.jsx"


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/home" element={<Home />} />
      <Route path="/Community/*" element={<CommunityLayout />} />
      <Route path="/ai" element={<AIMode />} />
      <Route path="/Contact" element={<Contact />} />
    </Routes>
  );
}