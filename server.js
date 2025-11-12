// --- server.js ---
import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
app.use(cors({
  origin:"*",
  methods: ["GET","POST"],
  allowedHeaders: ["Content-Type"],
}));
app.use(bodyParser.json());


// 1️⃣ LOCAL SMART RESPONSE SECTION

// --- Base local reples (simple keywors) ---
const localResponses = {
  "hello": "Hey there! How can I assist you today?",
  "hi": "Hi 👋, how’s your day going?",
  "thanks": "Anytime 👍.",
  "what is savvix": "Savvix is your all-in-one smart campus assistant 🤖.",
  "bye": "Catch you later 👋.",
};

// --- SMART LOCAL HANDLER ---
// yes it also hundles your foolish typos
function getLocalResponse(prompt) {
  if (!prompt) return null;
  prompt = prompt.toLowerCase().trim();

  // Small helper to catch typos (checks if any keyword is *roughly* inside text)
  const typoMatch = (keywords = []) =>
    keywords.some(word => prompt.includes(word) || prompt.replace(/[^a-z]/g, "").includes(word.replace(/[^a-z]/g, "")));

  // 🔹 1) CREATOR / SAVESTAR RELATED
  if (typoMatch(["who made you", "creator", "created you", "made you", "savestar", "your owner", "built you", "invented"])) {
    return "I was created by Savestar 💪 —one of the minds behind me.";
  }

  // 🔹 2) GREETINGS
  if (typoMatch(["hi", "hello", "hey", "yo", "heyy", "goodmorning", "goodafternoon", "goodevening"])) {
    return "Hey there 👋! Savvix here — how can I help today?";
  }

  // 🔹 3) FAREWELLS
  if (typoMatch(["bye", "goodbye", "see you", "later", "cya", "peace"])) {
    return "Catch you later 👋 — don’t forget to come back soon!";
  }

  // 🔹 4) THANKS
  if (typoMatch(["thanks", "thankyou", "thx", "appreciate", "cheers"])) {
    return "Anytime 👍 — I got you!";
  }

  // 🔹 5) FEELINGS / STATUS
  if (typoMatch(["how are you", "how r u", "you good", "you okay", "whatsup", "sup", "what’s up"])) {
    return "I’m great 😎, always ready to assist you!";
  }

  // 🔹 6) IDENTITY
  if (typoMatch(["who are you", "what are you", "your name", "who is savvix", "what is savvix"])) {
    return "I’m Savvix 🤖 — your campus AI assistant built by Savestar.";
  }

  // 🔹 7) PURPOSE / ABILITIES
  if (typoMatch(["what can you do", "your purpose", "how can you help", "what do you know"])) {
    return "I can chat, assist with campus info, tech help and more 💡. Try asking me anything!";
  }

  // 🔹 8) FUN / JOKES
  if (typoMatch(["joke", "make me laugh", "funny", "tell me a joke"])) {
    const jokes = [
      "Why did the computer catch a cold? Because it had too many windows 🤧💻",
      "Why do programmers prefer dark mode? Because light attracts bugs 🪲",
      "My code once worked on the first try. Just kidding 😅",
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  // 🔹 9) ABOUT SAVESTAR
  if (typoMatch(["who is savestar", "tell me about savestar","who created you"])) {
    return "Savestar my core creator 🔥 — One of the minds behind me.";
  }

  if(typoMatch(["Tuntufye"])) {
    return "The name Tuntufye means 'Praise' its a Chewa phrase that might also mean 'we will see'.That said theres also an artist 'Lil 003' his name's Tuntufye, you might wanna check his music.. songs like 'ooh yeah' with goruto uchiha (a pretty dark tall artis lil 003😅)"
  }
  if(typoMatch(["Lil 003"])) {
    return "lil 003 is an artist with several hits like 'ooh-Yeah'xGoruto Uchika,won an oscah at MH Eyes awards(you might not know these awards😏 its legendary stuff🤞) a pretty talented artist "
  }

  // 🔹 10) STATIC FALLBACK (uses old map)
  const staticKey = Object.keys(localResponses).find(k => prompt.includes(k));
  if (staticKey) return localResponses[staticKey];

  // 🔹 Nothing matched
  return null;
}

/*
HOW TO ADD OTHER RESPONSES, YES SOME FOOLS DONT KNOW HOW
---------------------------------------
→ Add new blocks above “STATIC FALLBACK” like this:
if (typoMatch(["keyword1", "keyword2"])) {
  return "Your custom reply text here.";
}

→ You can list as many variations as you want inside the array.
→ Example:
if (typoMatch(["what is ai", "define ai", "artificial intelligence"])) {
  return "AI is the simulation of human intelligence by computers 🤖.";
}
*/

// 2️⃣ GEMINI API HANDLER
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error("❌ No Gemini API key found in .env");
  process.exit(1);
}

// Optional: List models
app.get("/api/models", async (req, res) => {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("❌ Model check failed:", err);
    res.status(500).json({ error: "Failed to fetch models" });
  }
});

// 3️⃣ MAIN AI ENDPOINT
//Dont touch it if it works leave it.had me debugging for a whol week
app.post("/api/ask", async (req, res) => {
  const prompt = req.body.prompt?.trim();
  if (!prompt) return res.status(400).json({ error: "No prompt provided" });

  // --- SMART LOCAL MATCH FIRST ---
  const localText = getLocalResponse(prompt);
  if (localText) {
    console.log("✅ Local match found:", localText);
    return res.json({ text: localText });
  }

  // --- FALLBACK TO GEMINI ---
  try {
    console.log("🌐 No local match → sending to Gemini...");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    console.log("🔹 Gemini raw response:", JSON.stringify(data, null, 2));

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      data?.candidates?.[0]?.output_text ||
      "Sorry, I couldn’t understand that.";

    res.json({ text });
  } catch (err) {
    console.error("❌ Gemini API error:", err);
    res.status(500).json({ error: "Gemini request failed" });
  }
});
// ====================== STATIC FRONTEND SERVE ======================
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Serve built frontend
app.use(express.static(path.join(__dirname, "dist")));

// ✅ Fix for Node 22 + path-to-regexp by using regex instead of '*'
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

// ========================================================
// 4️⃣ START SERVER
// ========================================================
console.log("Loaded key:", GEMINI_API_KEY ? "✅ key found" : "❌ no key found");
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));