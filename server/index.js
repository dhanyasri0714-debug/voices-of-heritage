import express from "express";
import cors from "cors";
import { supabase } from "./supabase.js";

const app = express();
app.use(cors());
app.use(express.json());

const ACCESS_LEVELS = ["private", "family", "community", "public"];

const languages = [
  {
    id: "lang-1",
    name: "Irula (Sample)",
    family: "Dravidian",
    region: "Nilgiris / Eastern Ghats (Approx.)",
    coords: { x: 42, y: 74 },
    history: "Oral traditions and folk songs passed across village elders.",
    culture: "Harvest songs, forest knowledge, and seasonal gatherings."
  },
  {
    id: "lang-2",
    name: "Kurumba (Sample)",
    family: "Dravidian",
    region: "Western Ghats Foothills (Approx.)",
    coords: { x: 31, y: 68 },
    history: "Regional dialects with distinct kinship terms and proverbs.",
    culture: "Craft traditions, beadwork stories, and community chants."
  }
];

let records = [
  {
    id: "WORD-001",
    language: "Irula (Sample)",
    dialect: "Village Cluster A",
    place: "Approx. Foothills",
    word: "Thanni-kural",
    meaning: "Water / Spring",
    exampleSentence: "Speaker-verified greeting near the stream.",
    audioOriginalKey: "originals/irula-word-001.wav",
    transcript: {
      text: "Assisted draft — needs native speaker check",
      source: "assisted",
      verified: false
    },
    accessLevel: "public",
    consentConfirmed: true,
    status: "approved",
    auditLog: ["Uploaded with consent", "Approved by reviewer"]
  },
  {
    id: "WORD-002",
    language: "Kurumba (Sample)",
    dialect: "Hill Settlement B",
    place: "Approx. Ridge",
    word: "Malai-paattu",
    meaning: "Rain Song",
    exampleSentence: "Restricted family ritual chant.",
    audioOriginalKey: "originals/kurumba-word-002.wav",
    transcript: {
      text: "Restricted — not shown in public discovery",
      source: "human_reviewed",
      verified: true
    },
    accessLevel: "family",
    consentConfirmed: true,
    status: "pending_review",
    auditLog: ["Uploaded with consent", "Held from public discovery"]
  }
];

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "voices-of-heritage-api",
    database: supabase ? "supabase" : "in-memory"
  });
});

app.get("/api/languages", (_req, res) => {
  res.json({ languages });
});

app.get("/api/records", (req, res) => {
  const viewerRole = req.query.role || "public";
  const visible = records.filter((item) => {
    if (viewerRole === "reviewer") return true;
    if (viewerRole === "public") {
      return item.accessLevel === "public" && item.status === "approved";
    }
    if (viewerRole === "family") {
      return ["public", "community", "family"].includes(item.accessLevel);
    }
    return ["public", "community"].includes(item.accessLevel) && item.status === "approved";
  });
  res.json({ records: visible, allCount: records.length });
});

app.post("/api/records", (req, res) => {
  const {
    language,
    dialect,
    place,
    word,
    meaning,
    exampleSentence,
    accessLevel,
    consentConfirmed,
    assistedTranscript
  } = req.body;

  if (!consentConfirmed) {
    return res.status(400).json({ error: "Consent is required before submission." });
  }
  if (!ACCESS_LEVELS.includes(accessLevel)) {
    return res.status(400).json({ error: "Invalid access level." });
  }
  if (!language || !word || !meaning) {
    return res.status(400).json({ error: "Language, word, and meaning are required." });
  }

  const nextId = `WORD-${String(records.length + 1).padStart(3, "0")}`;
  const newRecord = {
    id: nextId,
    language,
    dialect: dialect || "Unspecified Dialect",
    place: place || "Approximate Region",
    word,
    meaning,
    exampleSentence: exampleSentence || "",
    audioOriginalKey: `originals/${nextId.toLowerCase()}.wav`,
    transcript: {
      text: assistedTranscript || "Pending speaker transcript",
      source: "assisted",
      verified: false
    },
    accessLevel,
    consentConfirmed: true,
    status: "pending_review",
    auditLog: ["Submitted with consent", "Queued for reviewer check"]
  };

  records.unshift(newRecord);
  res.status(201).json({ record: newRecord });
});

app.patch("/api/records/:id/review", (req, res) => {
  const { action, accessLevel } = req.body;
  const record = records.find((r) => r.id === req.params.id);
  if (!record) return res.status(404).json({ error: "Record not found" });

  if (action === "approve") {
    record.status = "approved";
    record.auditLog.push("Approved by reviewer (original audio untouched)");
  } else if (action === "reject") {
    record.status = "sent_back";
    record.auditLog.push("Sent back for speaker/metadata check");
  } else if (action === "restrict" && ACCESS_LEVELS.includes(accessLevel)) {
    record.accessLevel = accessLevel;
    record.status = accessLevel === "public" ? record.status : "restricted";
    record.auditLog.push(`Access updated to ${accessLevel}`);
  }

  res.json({ record });
});

const PORT = process.env.PORT || 4000;

if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Voices of Heritage API running on http://localhost:${PORT}`);
  });
}

export default app;