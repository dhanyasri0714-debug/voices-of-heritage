import { getSupabaseAdmin } from "../../_supabase.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { id } = req.query || {};
    const { decision, note } = req.body || {};

    if (!id) {
      return res.status(400).json({ error: "Record id is required." });
    }
    if (!["approved", "rejected", "pending_review"].includes(decision)) {
      return res.status(400).json({ error: "Invalid review decision." });
    }

    const supabase = getSupabaseAdmin();

    const { data: updated, error } = await supabase
      .from("records")
      .update({ review_status: decision })
      .eq("id", id)
      .select("id, review_status")
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    await supabase.from("audit_logs").insert({
      record_id: updated.id,
      action: `review_${decision}`,
      actor: "reviewer",
      note: note || `Marked as ${decision}`,
    });

    return res.status(200).json({ record: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}