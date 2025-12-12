// main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

import { auth } from "./firebase";
import { supabase } from "./lib/supabaseClient";

supabase.auth.getSession().then(({ data}) => {
  console.log("SESSION:", data.session);
});

// Sync logout only
auth.onAuthStateChanged(async (user) => {
  if (!user) {
    await supabase.auth.signOut();
    console.log("Supabase signed out (Firebase logged out)");
  }
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
