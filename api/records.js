import { getSupabaseAdmin } from "./_supabase.js";

const ROLE_TIERS = {
  public: ["public"],
  community: ["public", "community"],
  family: ["public", "community", "family"],
  reviewer: ["public", "community", "family", "private"],
};

export default async function handler(req, res) {
  const supabase = getSupabaseAdmin();

  if (req.method === "GET") {
    try {
      const role = String(req.query?.role || "public");
      const allowedTiers = ROLE_TIERS[role] || ROLE_TIERS.public;

      const [{ data: langs, error: langErr }, { data: rows, error: recErr }] =
        await Promise.all([
          supabase.from("languages").select("id, name"),
          supabase
            .from("records")
            .select(
              "id, language_id, word, pronunciation, meaning, example_sentence, access_level, review_status"
            )
            .in("access_level", allowedTiers),
        ]);

      if (langErr) return res.status(500).json({ error: langErr.message });
      if (recErr) return res.status(500).json({ error: recErr.message });

      const langMap = new Map((langs || []).map((l) => [l.id, l.name]));

      const records = (rows || []).map((r) => ({
        id: r.id,
        language: langMap.get(r.language_id) || "Heritage Language",
        dialect: r.pronunciation || "",
        place: "",
        word: r.word,
        meaning: r.meaning,
        exampleSentence: r.example_sentence || "",
        accessLevel: r.access_level,
        status: r.review_status,
        transcript: null,
        auditLog: [],
      }));

      return res.status(200).json({ records, allCount: records.length });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (req.method === "POST") {
    try {
      const {
        language,
        dialect,
        word,
        meaning,
        exampleSentence,
        accessLevel = "community",
        consentConfirmed,
      } = req.body || {};

      if (!consentConfirmed) {
        return res.status(400).json({ error: "Consent confirmation is required." });
      }
      if (!word || !meaning) {
        return res.status(400).json({ error: "Word and meaning are required." });
      }

      let languageId = null;
      if (language) {
        const { data: langRow } = await supabase
          .from("languages")
          .select("id")
          .eq("name", language)
          .maybeSingle();
        languageId = langRow?.id || null;
      }

      const { data: inserted, error: insertErr } = await supabase
        .from("records")
        .insert({
          language_id: languageId,
          word: String(word).trim(),
          pronunciation: dialect ? String(dialect).trim() : null,
          meaning: String(meaning).trim(),
          example_sentence: exampleSentence ? String(exampleSentence).trim() : null,
          access_level: accessLevel,
          review_status: "pending_review",
        })
        .select(
          "id, language_id, word, pronunciation, meaning, example_sentence, access_level, review_status"
        )
        .single();

      if (insertErr) {
        return res.status(500).json({ error: insertErr.message });
      }

      await supabase.from("audit_logs").insert({
        record_id: inserted.id,
        action: "submitted",
        actor: "contributor",
        note: `Submitted with access_level=${accessLevel}`,
      });

      return res.status(201).json({
        record: {
          id: inserted.id,
          language: language || "Heritage Language",
          word: inserted.word,
          meaning: inserted.meaning,
          accessLevel: inserted.access_level,
          status: inserted.review_status,
        },
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}