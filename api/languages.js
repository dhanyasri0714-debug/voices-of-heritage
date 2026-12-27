import { getSupabaseAdmin } from "./_supabase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("languages")
      .select("id, name, region, status, speakers_approx")
      .order("name", { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const languages = (data || []).map((row, idx) => ({
      id: row.id,
      name: row.name,
      family: "Dravidian",
      region: row.region || "",
      status: row.status,
      speakersApprox: row.speakers_approx ?? 0,
      coords: idx === 0 ? { x: 42, y: 74 } : { x: 31, y: 68 },
      history: "",
      culture: "",
    }));

    return res.status(200).json({ languages });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}