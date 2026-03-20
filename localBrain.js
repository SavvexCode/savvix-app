// localBrain.js
// Advanced local intelligence engine for Savvix
// Single source of truth for offline replies + identity rules.
//
// Features in this version:
// - strict whole-phrase & word-boundary matching (no "hi" inside "machine")
// - phrase handlers (priority)
// - runtime editable localReplies (admin can add/remove)
// - safe-mode typo correction (applies to phraseHandlers, baseReplies, and dynamic localReplies)
// - memory injection API (setMemory/getMemory) for server to attach per-user memory
//
// IMPORTANT: This module is fully offline for local replies. If getLocalResponse()
// returns null, the server/AI client should call the remote AI backend (Gemini).

/* eslint-disable no-unused-vars */
import fs from "fs"; // kept for future memory file hooks; harmless if unused

// ---------------------------------------------------------
// BASE REPLIES — STRICT single-phrase local triggers
// (short messages, greetings, polite replies)
// ---------------------------------------------------------
const baseReplies = new Map([
  ["hello", "Hey there 👋! How can I assist you today?"],
  ["hi", "Hey — what's the mission today?"],
  ["hey", "Hey — what's the mission today?"],
  ["thanks", "Anytime 👍."],
  ["thank you", "No problem — got you."],
  ["bye", "Catch you later 👋."],
  ["goodbye", "Catch you later 👋."],

  // identity (offline safe)
  ["who made you", "I was created by Savestar — respect the developer😎"],
  ["who created you", "Savestar built me piece by piece 😎🔥"],
  ["who is savestar", "Savestar is the creator of Savvix — mastermind and architect of this whole system."],
  ["what is savvix", "Savvix is Savestar's hybrid campus assistant — smart, sharp, and helpful."],
]);

// ---------------------------------------------------------
// PHRASE HANDLERS — multi-phrase, more flexible logic
// (run BEFORE baseReplies)
// ---------------------------------------------------------
const phraseHandlers = [
  {
    phrases: [
      "who made you",
      "who created you",
      "who is savestar",
      "what is savvix",
      "who are you"
    ],
    reply: () =>
      "I was created by Savestar 🔥 — the mind behind Savvix.",
  },

  {
    phrases: ["help", "what can you do", "what do you do"],
    reply:
      "I can chat, explain concepts, assist with code, guide campus topics, and break ideas down. Just ask 😉.",
  },

  {
    phrases: ["what is machine learning", "machine learning", "what is ml"],
    reply:
      "Machine learning means teaching models to learn patterns from data and make predictions. Want an example?",
  },
  {
    phrases:["what does Ntuntufye mean","Tuntufye"],
    reply:
      "Tuntufye means praise.it also means 'we will see' in chewa phare."
  },
  {
    phrases:["who is austin","Austin"],
    reply:
      "Austin ndi kape wina wake...crus wake ndi desiree."
  },
  {
    phrases:["who is lil 003","lil 003"],
    reply:
      "lil 003 is an artist and song writer based in Mangochi,Malawi.With songs 'ooh Yeah' featuring goruto uchiha."
  },
  {
    phrases:["chakhaza"],
    reply:
      "yoh mr.Tholo mn you there? ask anything and i will proove my usefullness😎"
  },
  {
    phrases:["emog","who is emog"],
    reply:
      "yoh emog is some interverted kid bro gets stuck in if loops😅 this dude"
  }
];

// ---------------------------------------------------------
// MEMORY (injected by server)
// ---------------------------------------------------------
let memory = { user: {}, convo: [] };

export function setMemory(obj = {}) {
  memory = obj || { user: {}, convo: [] };
}

export function getMemory() {
  return memory;
}

// ---------------------------------------------------------
// UTILITIES
// ---------------------------------------------------------
function escapeForRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Build a regex that enforces word boundaries for multi-word phrases.
// We'll use the escaped phrase (with inner whitespace allowed to be any whitespace)
function phraseToRegex(phrase) {
  const clean = String(phrase).trim().replace(/\s+/g, "\\s+");
  return new RegExp(`\\b${escapeForRegex(clean)}\\b`, "i");
}

// Normalize text for safer distance checks:
// - lowercase, collapse whitespace, remove punctuation except keep spaces
function normalizeText(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Simple Levenshtein distance (optimized for short strings).
// Caps out early if distance exceeds `maxDist` for speed.
function levenshtein(a, b, maxDist = 3) {
  const sa = String(a);
  const sb = String(b);

  if (sa === sb) return 0;
  const la = sa.length;
  const lb = sb.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;

  // initialize the two work rows
  let prev = new Array(lb + 1);
  let cur = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let minCur = cur[0];
    const ai = sa.charAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ai === sb.charAt(j - 1) ? 0 : 1;
      const val = Math.min(
        prev[j] + 1,      // deletion
        cur[j - 1] + 1,   // insertion
        prev[j - 1] + cost // substitution
      );
      cur[j] = val;
      if (val < minCur) minCur = val;
    }
    if (minCur > maxDist) return maxDist + 1; // early exit
    // swap
    const tmp = prev;
    prev = cur;
    cur = tmp;
  }
  const d = prev[lb];
  return d;
}

// Slide over prompt words trying to match a multi-word candidate with small typos.
// Returns true if some window matches within maxDist.
function windowedTypoMatch(promptWords, candidateWords, maxDist) {
  const pw = promptWords;
  const cw = candidateWords;
  const windowSize = cw.length;
  if (windowSize === 0) return false;
  if (pw.length < windowSize) return false;

  // join candidate for distance
  const candidateJoined = cw.join(" ");
  for (let i = 0; i <= pw.length - windowSize; i++) {
    const slice = pw.slice(i, i + windowSize).join(" ");
    const d = levenshtein(slice, candidateJoined, maxDist);
    if (d <= maxDist) return true;
  }
  return false;
}

// ---------------------------------------------------------
// RUNTIME LOCAL REPLIES (editable by admin)
// ---------------------------------------------------------
const localReplies = new Map(baseReplies);

// Export helpers
export function listLocalReplies() {
  return Array.from(localReplies.keys());
}

export function addLocalReply(key, reply) {
  if (!key || !reply) throw new Error("key and reply required");
  localReplies.set(String(key).toLowerCase(), reply);
}

export function removeLocalReply(key) {
  if (!key) throw new Error("key required");
  localReplies.delete(String(key).toLowerCase());
}

// ---------------------------------------------------------
// TYPOSAFE MATCHER (Safe Mode)
// - First: exact phrase handlers (regex) — highest priority
// - Second: exact phrase matches in localReplies
// - Third: strict greeting fallback
// - Fourth: safe typo-correction across all known keys (phrases + localReplies)
// ---------------------------------------------------------

// Build a unified candidate list (phrases from phraseHandlers + localReplies keys)
function collectAllCandidates() {
  const candidates = new Map(); // key -> reply
  // phrase handlers (use their canonical phrase as key -> reply)
  for (const handler of phraseHandlers) {
    const reply = handler.reply;
    for (const p of handler.phrases || []) {
      // choose a representative reply for the phrase; handler.reply may be a function
      candidates.set(p.toLowerCase(), typeof reply === "function" ? reply() : reply);
    }
  }
  // localReplies (these include baseReplies)
  for (const [k, v] of localReplies.entries()) {
    candidates.set(k.toLowerCase(), v);
  }
  return candidates;
}

// Decide allowed max distance based on phrase length (safe mode):
// short phrases (<=4 chars) require distance 0; words up to ~8 allow 1, longer allow 2.
function allowedDistanceForPhrase(phrase) {
  const len = phrase.length;
  if (len <= 4) return 0;
  if (len <= 8) return 1;
  return 2; // safe cap
}

// try to find a safe typo-corrected candidate for the prompt.
// returns { key, reply } or null
function findTypoMatch(prompt) {
  // normalize and split
  const norm = normalizeText(prompt);
  if (!norm) return null;
  const promptWords = norm.split(" ");

  const candidates = collectAllCandidates();

  // 1) Try matching candidates where candidate is a substring / exact-ish within prompt (windowed)
  for (const [candRaw, reply] of candidates.entries()) {
    const candNorm = normalizeText(candRaw);
    const candWords = candNorm.split(" ").filter(Boolean);
    if (candWords.length === 0) continue;

    const maxDist = allowedDistanceForPhrase(candNorm);

    // quick reject if lengths wildly different
    if (Math.abs(candNorm.length - norm.length) > Math.max(6, Math.ceil(candNorm.length * 0.6))) {
      // but allow windowed matching for multi-word candidates
      if (candWords.length > 1) {
        // continue to windowed test below
      } else {
        continue;
      }
    }

    // Windowed test (handles "who is savstar today")
    if (candWords.length > 1) {
      if (windowedTypoMatch(promptWords, candWords, maxDist)) {
        return { key: candRaw, reply };
      }
    }

    // 2) Direct levenshtein between whole prompt and candidate (only when prompt is short)
    if (norm.split(" ").length <= candWords.length + 1) {
      const d = levenshtein(norm, candNorm, maxDist);
      if (d <= maxDist) return { key: candRaw, reply };
    }

    // 3) If prompt equals candidate except tiny typos (same number words),
    // compare joined tokens when word counts match
    const pWords = promptWords;
    if (pWords.length === candWords.length) {
      const joinedPrompt = pWords.join(" ");
      const d2 = levenshtein(joinedPrompt, candWords.join(" "), maxDist);
      if (d2 <= maxDist) return { key: candRaw, reply };
    }
  }

  return null;
}

// ---------------------------------------------------------
// MAIN MATCHER
// Returns: string | null
// ---------------------------------------------------------
export function getLocalResponse(promptRaw) {
  if (!promptRaw) return null;

  const prompt = String(promptRaw).toLowerCase().trim();

  // 1) phrase handlers (priority) — strict regex match (word boundaries)
  for (const handler of phraseHandlers) {
    const phrases = Array.isArray(handler.phrases) ? handler.phrases : [handler.phrases];
    for (const p of phrases) {
      const re = phraseToRegex(p);
      if (re.test(prompt)) {
        const r = typeof handler.reply === "function" ? handler.reply(prompt) : handler.reply;
        return r;
      }
    }
  }

  // 2) exact / phrase keys from localReplies (whole-phrase match)
  for (const [k, v] of localReplies.entries()) {
    const re = phraseToRegex(k);
    if (re.test(prompt)) {
      return typeof v === "function" ? v(prompt) : v;
    }
  }

  // 3) greeting fallback (single word only)
  // ensure prompt is a single token (no extra words)
  if (/^[a-z0-9]+$/i.test(prompt) && /^(hi|hello|hey)$/i.test(prompt)) {
    return localReplies.get("hi");
  }

  // 4) Typo-safe fallback (SAFE MODE) — only attempt if nothing matched above.
  // This covers friendly typos on known keys/phrases/admin-added keys.
  const typo = findTypoMatch(promptRaw);
  if (typo) {
    const v = typo.reply;
    return typeof v === "function" ? v(promptRaw) : v;
  }

  // 5) nothing matched locally → return null so remote AI can handle
  return null;
}
