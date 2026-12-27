import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "/api";

export default function App() {
  const [tab, setTab] = useState("library");
  const [role, setRole] = useState("reviewer");
  const [languages, setLanguages] = useState([]);
  const [selectedLang, setSelectedLang] = useState("all");
  const [records, setRecords] = useState([]);
  const [selectedPin, setSelectedPin] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  const [form, setForm] = useState({
    language: "Irula (Sample)",
    dialect: "",
    place: "",
    word: "",
    meaning: "",
    exampleSentence: "",
    assistedTranscript: "",
    accessLevel: "community",
    consentConfirmed: false
  });

  async function loadData(currentRole = role) {
    const [langRes, recRes] = await Promise.all([
      fetch(`${API}/languages`),
      fetch(`${API}/records?role=${encodeURIComponent(currentRole)}`)
    ]);
    const langData = await langRes.json();
    const recData = await recRes.json();
    setLanguages(langData.languages || []);
    setRecords(recData.records || []);
    if (!selectedPin && langData.languages?.length) {
      setSelectedPin(langData.languages[0]);
    }
  }

  useEffect(() => {
    loadData(role).catch(() => setStatusMsg("Start the backend server on port 4000 first."));
  }, [role]);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatusMsg("");
    const res = await fetch(`${API}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Submission failed");
      return;
    }
    setStatusMsg(`Submitted ${data.record.id} for review.`);
    setForm({ ...form, word: "", meaning: "", exampleSentence: "", assistedTranscript: "" });
    await loadData(role);
    setTab("review");
  }

  async function handleReview(id, action, accessLevel) {
    await fetch(`${API}/records/${id}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, accessLevel })
    });
    await loadData(role);
  }

  const filteredRecords =
    selectedLang === "all" ? records : records.filter((r) => r.language === selectedLang);

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 980, margin: "0 auto", padding: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>Voices of Heritage</h1>
          <p style={{ margin: "4px 0 0", color: "#555" }}>
            Community-controlled endangered language archive, map &amp; learning starter
          </p>
        </div>

        <label>
          Viewer perspective:{" "}
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="public">Public Visitor</option>
            <option value="community">Community Member</option>
            <option value="family">Family Access</option>
            <option value="reviewer">Authorized Reviewer</option>
          </select>
        </label>
      </header>

      <nav style={{ display: "flex", gap: 8, margin: "18px 0" }}>
        {["library", "map", "contribute", "review"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "8px 14px",
              cursor: "pointer",
              fontWeight: tab === t ? 700 : 400
            }}
          >
            {t === "library" && "Language Library"}
            {t === "map" && "Approximate Map"}
            {t === "contribute" && "Contribute (Consent)"}
            {t === "review" && "Reviewer Queue"}
          </button>
        ))}
      </nav>

      {statusMsg && (
        <div style={{ padding: 10, background: "#eef6ff", border: "1px solid #9ec5fe", marginBottom: 16 }}>
          {statusMsg}
        </div>
      )}

      {tab === "library" && (
        <section>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
            {languages.map((lang) => (
              <div key={lang.id} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
                <h3 style={{ marginTop: 0 }}>{lang.name}</h3>
                <p><strong>Family:</strong> {lang.family}</p>
                <p><strong>Region:</strong> {lang.region}</p>
                <p>{lang.history}</p>
                <p style={{ color: "#444" }}>{lang.culture}</p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0 }}>Dictionary &amp; Archive Records</h2>
            <select value={selectedLang} onChange={(e) => setSelectedLang(e.target.value)}>
              <option value="all">All Languages</option>
              {languages.map((l) => (
                <option key={l.id} value={l.name}>{l.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
            {filteredRecords.map((r) => (
              <article key={r.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>{r.id}: {r.word}</strong>
                  <span>Access: <strong>{r.accessLevel}</strong> | Status: <strong>{r.status}</strong></span>
                </div>
                <p style={{ margin: "6px 0" }}>Meaning: {r.meaning} — <em>{r.language} ({r.dialect})</em></p>
                <p style={{ margin: "4px 0", fontSize: 14 }}>Original audio key: <code>{r.audioOriginalKey}</code></p>
                <p style={{ margin: "4px 0", fontSize: 14 }}>
                  Transcript ({r.transcript.source}, verified={String(r.transcript.verified)}): {r.transcript.text}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "map" && (
        <section>
          <p style={{ color: "#555" }}>
            Boundaries are approximate because dialect regions overlap. Select a marker to compare.
          </p>
          <div style={{ position: "relative", height: 320, border: "1px solid #888", borderRadius: 8, background: "#f4f7f2" }}>
            {languages.map((lang) => (
              <button
                key={lang.id}
                onClick={() => setSelectedPin(lang)}
                style={{
                  position: "absolute",
                  left: `${lang.coords.x}%`,
                  top: `${lang.coords.y}%`,
                  transform: "translate(-50%, -50%)",
                  padding: "6px 10px",
                  borderRadius: 999,
                  cursor: "pointer"
                }}
              >
                {lang.name}
              </button>
            ))}
          </div>
          {selectedPin && (
            <div style={{ marginTop: 16, border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
              <h3 style={{ marginTop: 0 }}>{selectedPin.name}</h3>
              <p>{selectedPin.region}</p>
              <p>{selectedPin.culture}</p>
            </div>
          )}
        </section>
      )}

      {tab === "contribute" && (
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10, maxWidth: 540 }}>
          <label>
            Language
            <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option value="Irula (Sample)">Irula (Sample)</option>
              <option value="Kurumba (Sample)">Kurumba (Sample)</option>
            </select>
          </label>
          <input placeholder="Dialect (e.g., Village Cluster A)" value={form.dialect} onChange={(e) => setForm({ ...form, dialect: e.target.value })} />
          <input placeholder="Approximate place" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
          <input required placeholder="Word or phrase" value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} />
          <input required placeholder="Meaning" value={form.meaning} onChange={(e) => setForm({ ...form, meaning: e.target.value })} />
          <input placeholder="Example sentence" value={form.exampleSentence} onChange={(e) => setForm({ ...form, exampleSentence: e.target.value })} />
          <input placeholder="Optional assisted transcript (kept separate)" value={form.assistedTranscript} onChange={(e) => setForm({ ...form, assistedTranscript: e.target.value })} />
          <label>
            Access level
            <select value={form.accessLevel} onChange={(e) => setForm({ ...form, accessLevel: e.target.value })}>
              <option value="private">private</option>
              <option value="family">family</option>
              <option value="community">community</option>
              <option value="public">public</option>
            </select>
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.consentConfirmed}
              onChange={(e) => setForm({ ...form, consentConfirmed: e.target.checked })}
            />
            I confirm contributor consent and attribution rules before submission.
          </label>
          <button type="submit" style={{ padding: "10px 16px", cursor: "pointer" }}>
            Submit for Review
          </button>
        </form>
      )}

      {tab === "review" && (
        <section style={{ display: "grid", gap: 12 }}>
          {records.map((r) => (
            <div key={r.id} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
              <strong>{r.id} — {r.word}</strong> ({r.language}) | Status: {r.status} | Access: {r.accessLevel}
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button onClick={() => handleReview(r.id, "approve")}>Approve</button>
                <button onClick={() => handleReview(r.id, "reject")}>Send Back</button>
                <button onClick={() => handleReview(r.id, "restrict", "private")}>Restrict to Private</button>
              </div>
              <ul style={{ marginBottom: 0, fontSize: 13 }}>
                {(r.auditLog || []).map((entry, idx) => <li key={idx}>{entry}</li>)}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}