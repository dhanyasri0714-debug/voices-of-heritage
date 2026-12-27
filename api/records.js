const ACCESS_LEVELS = ["private", "family", "community", "public"];

const records = [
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

export default function handler(req, res) {
  if (req.method === "GET") {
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
    return res.status(200).json({ records: visible, allCount: records.length });
  }

  if (req.method === "POST") {
    const { language, word, meaning, accessLevel, consentConfirmed } = req.body || {};
    if (!consentConfirmed) {
      return res.status(400).json({ error: "Consent is required before submission." });
    }
    if (!ACCESS_LEVELS.includes(accessLevel)) {
      return res.status(400).json({ error: "Invalid access level." });
    }
    if (!language || !word || !meaning) {
      return res.status(400).json({ error: "Language, word, and meaning are required." });
    }
    return res.status(201).json({
      record: {
        id: `WORD-${String(records.length + 1).padStart(3, "0")}`,
        language,
        word,
        meaning,
        accessLevel,
        status: "pending_review"
      }
    });
  }

  return res.status(405).json({ error: "Method not allowed" });
}