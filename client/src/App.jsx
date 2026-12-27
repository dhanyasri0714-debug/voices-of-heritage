import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "/api";


const SAMPLE_LANGUAGES = [
  {
    id: "sample-irula",
    name: "Irula (Sample)",
    family: "Dravidian",
    region: "Nilgiris / Eastern Ghats (Approx.)",
    status: "active",
    speakersApprox: 0,
    coords: { x: 42, y: 74 },
    history: "Sample preview entry for interim submission.",
    culture: "Community-controlled heritage archive sample.",
  },
  {
    id: "sample-kurumba",
    name: "Kurumba (Sample)",
    family: "Dravidian",
    region: "Western Ghats Foothills (Approx.)",
    status: "active",
    speakersApprox: 0,
    coords: { x: 31, y: 68 },
    history: "Sample preview entry for interim submission.",
    culture: "Community-controlled heritage archive sample.",
  },
];

const SAMPLE_RECORDS = [
  {
    id: "REC-SAMPLE-1",
    language: "Irula (Sample)",
    dialect: "Nilgiri",
    place: "Eastern Ghats",
    word: "vanakkam",
    meaning: "Greeting / respect (sample)",
    exampleSentence: "Sample sentence for preview.",
    accessLevel: "public",
    status: "approved",
    transcript: null,
    auditLog: [],
  },
];
const TABS = [
  { id: "library", label: "Language Library" },
  { id: "map", label: "Approximate Map" },
  { id: "contribute", label: "Contribute (Consent)" },
  { id: "reviewer", label: "Reviewer Queue" },
];

const ACCESS_LABELS = {
  private: "Private",
  family: "Family",
  community: "Community",
  public: "Public",
};

const STATUS_LABELS = {
  approved: "Approved",
  pending_review: "Pending Review",
  rejected: "Needs Revision",
};

export default function App() {
  const [tab, setTab] = useState("library");
  const [role, setRole] = useState("reviewer");
  const [languages, setLanguages] = useState([]);
  const [selectedLang, setSelectedLang] = useState("all");
  const [records, setRecords] = useState([]);
  const [selectedPin, setSelectedPin] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    language: "Irula (Sample)",
    dialect: "",
    place: "",
    word: "",
    meaning: "",
    exampleSentence: "",
    accessLevel: "community",
    consentConfirmed: false,
  });

 async function loadLanguages() {
    try {
      const res = await fetch(`${API}/languages`);
      if (!res.ok) {
        throw new Error("Unable to load language profiles.");
      }
      const data = await res.json();
      const list = Array.isArray(data.languages) && data.languages.length > 0
        ? data.languages
        : SAMPLE_LANGUAGES;
      setLanguages(list);
      if (list.length > 0) {
        setSelectedPin((prev) => prev || list[0]);
      }
    } catch {
      setLanguages(SAMPLE_LANGUAGES);
      setSelectedPin((prev) => prev || SAMPLE_LANGUAGES[0]);
    }
  }

 async function loadRecords(activeRole = role) {
    try {
      const res = await fetch(`${API}/records?role=${encodeURIComponent(activeRole)}`);
      if (!res.ok) {
        throw new Error("Unable to load archive records right now. Please refresh and try again.");
      }
      const data = await res.json();
      const list = Array.isArray(data.records) && data.records.length > 0
        ? data.records
        : SAMPLE_RECORDS;
      setRecords(list);
    } catch {
      setRecords(SAMPLE_RECORDS);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg("");

    Promise.all([loadLanguages(), loadRecords(role)])
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err?.message || "Unable to load archive data right now. Please refresh and try again."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  const filteredRecords = useMemo(() => {
    if (selectedLang === "all") return records;
    return records.filter((item) => item.language === selectedLang);
  }, [records, selectedLang]);

  async function handleContributeSubmit(e) {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    if (!form.consentConfirmed) {
      setErrorMsg("Please confirm speaker/community consent before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/records`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Could not submit entry.");
      }

      setStatusMsg(`Submitted ${data.record?.id || "entry"} for community review.`);
      setForm((prev) => ({
        ...prev,
        dialect: "",
        place: "",
        word: "",
        meaning: "",
        exampleSentence: "",
        consentConfirmed: false,
      }));
      await loadRecords(role);
      setTab("reviewer");
    } catch (err) {
      setErrorMsg(err?.message || "Submission failed. Please check your fields and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReviewDecision(recordId, decision) {
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch(`${API}/records/${encodeURIComponent(recordId)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not update review status.");
      }
      setStatusMsg(`Record ${recordId} marked as ${decision}.`);
      await loadRecords(role);
    } catch (err) {
      setErrorMsg(err?.message || "Review update failed.");
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.headerTop}>
            <div>
              <p style={styles.eyebrow}>Consent-First Linguistic Archive</p>
              <h1 style={styles.title}>Voices of Heritage</h1>
              <p style={styles.subtitle}>
                Community-controlled endangered language archive, approximate map, and review workspace.
              </p>
            </div>

            <label style={styles.roleBox}>
              <span style={styles.roleLabel}>Viewer perspective</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={styles.select}
              >
                <option value="public">Public Visitor</option>
                <option value="community">Community Member</option>
                <option value="family">Family / Circle</option>
                <option value="reviewer">Authorized Reviewer</option>
              </select>
            </label>
          </div>

          <nav style={styles.nav} aria-label="Primary sections">
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  style={{
                    ...styles.navBtn,
                    ...(active ? styles.navBtnActive : null),
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {errorMsg && (
          <div role="alert" style={styles.errorBanner}>
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div role="status" style={styles.statusBanner}>
            {statusMsg}
          </div>
        )}

        {tab === "library" && (
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Dictionary &amp; Archive Records</h2>
                <p style={styles.sectionMeta}>
                  Showing {filteredRecords.length} {filteredRecords.length === 1 ? "record" : "records"}
                </p>
              </div>

              <select
                aria-label="Filter by language"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                style={styles.select}
              >
                <option value="all">All Languages</option>
                {languages.map((lang) => (
                  <option key={lang.id} value={lang.name}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <div style={styles.emptyCard}>Loading archive records…</div>
            ) : filteredRecords.length === 0 ? (
              <div style={styles.emptyCard}>
                No records are visible under the current perspective and filter.
              </div>
            ) : (
              <div style={styles.grid}>
                {filteredRecords.map((rec) => (
                  <article key={rec.id} style={styles.card}>
                    <div style={styles.cardTop}>
                      <span style={styles.pill}>{rec.language}</span>
                      <span style={styles.badge}>
                        {ACCESS_LABELS[rec.accessLevel] || rec.accessLevel} ·{" "}
                        {STATUS_LABELS[rec.status] || rec.status}
                      </span>
                    </div>

                    <h3 style={styles.word}>{rec.word}</h3>
                    <p style={styles.meaning}>{rec.meaning}</p>

                    {rec.exampleSentence && (
                      <p style={styles.quote}>“{rec.exampleSentence}”</p>
                    )}

                    <dl style={styles.metaList}>
                      {rec.dialect && (
                        <>
                          <dt style={styles.dt}>Dialect</dt>
                          <dd style={styles.dd}>{rec.dialect}</dd>
                        </>
                      )}
                      {rec.place && (
                        <>
                          <dt style={styles.dt}>Location</dt>
                          <dd style={styles.dd}>{rec.place}</dd>
                        </>
                      )}
                      {rec.transcript?.text && (
                        <>
                          <dt style={styles.dt}>Transcript</dt>
                          <dd style={styles.dd}>{rec.transcript.text}</dd>
                        </>
                      )}
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "map" && (
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Approximate Regional Context</h2>
                <p style={styles.sectionMeta}>
                  Pins are intentionally generalized to protect speaker privacy.
                </p>
              </div>
            </div>

            <div style={styles.mapLayout}>
              <div style={styles.mapCanvas}>
                {languages.map((lang) => {
                  const isSelected = selectedPin?.id === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setSelectedPin(lang)}
                      style={{
                        ...styles.pin,
                        left: `${lang.coords?.x ?? 50}%`,
                        top: `${lang.coords?.y ?? 50}%`,
                        ...(isSelected ? styles.pinActive : null),
                      }}
                    >
                      {lang.name}
                    </button>
                  );
                })}
              </div>

              <aside style={styles.card}>
                {selectedPin ? (
                  <>
                    <span style={styles.pill}>{selectedPin.family || "Language Profile"}</span>
                    <h3 style={styles.word}>{selectedPin.name}</h3>
                    <p style={styles.meaning}>{selectedPin.region}</p>
                    <p style={styles.bodyText}>{selectedPin.history}</p>
                    <p style={styles.bodyText}>{selectedPin.culture}</p>
                  </>
                ) : (
                  <p style={styles.bodyText}>Select a region pin to view cultural notes.</p>
                )}
              </aside>
            </div>
          </section>
        )}

        {tab === "contribute" && (
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Contribute an Entry</h2>
            <p style={styles.sectionMeta}>
              Every submission enters the review queue with explicit access-tier controls.
            </p>

            <form onSubmit={handleContributeSubmit} style={styles.form}>
              <div style={styles.formGrid}>
                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Language</span>
                  <input
                    required
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Access Tier</span>
                  <select
                    value={form.accessLevel}
                    onChange={(e) => setForm({ ...form, accessLevel: e.target.value })}
                    style={styles.input}
                  >
                    <option value="private">Private</option>
                    <option value="family">Family</option>
                    <option value="community">Community</option>
                    <option value="public">Public</option>
                  </select>
                </label>

                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Word or Phrase</span>
                  <input
                    required
                    value={form.word}
                    onChange={(e) => setForm({ ...form, word: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Meaning</span>
                  <input
                    required
                    value={form.meaning}
                    onChange={(e) => setForm({ ...form, meaning: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Dialect / Cluster</span>
                  <input
                    value={form.dialect}
                    onChange={(e) => setForm({ ...form, dialect: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.field}>
                  <span style={styles.fieldLabel}>Approximate Area</span>
                  <input
                    value={form.place}
                    onChange={(e) => setForm({ ...form, place: e.target.value })}
                    style={styles.input}
                  />
                </label>
              </div>

              <label style={styles.field}>
                <span style={styles.fieldLabel}>Example Sentence / Context</span>
                <textarea
                  rows={3}
                  value={form.exampleSentence}
                  onChange={(e) => setForm({ ...form, exampleSentence: e.target.value })}
                  style={styles.textarea}
                />
              </label>

              <label style={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={form.consentConfirmed}
                  onChange={(e) => setForm({ ...form, consentConfirmed: e.target.checked })}
                />
                <span>
                  I confirm informed consent from the speaker or community steward for this access level.
                </span>
              </label>

              <button type="submit" disabled={submitting} style={styles.primaryBtn}>
                {submitting ? "Submitting…" : "Submit for Review"}
              </button>
            </form>
          </section>
        )}

        {tab === "reviewer" && (
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Reviewer Queue</h2>
            <p style={styles.sectionMeta}>
              Verify transcripts, consent tags, and publication readiness.
            </p>

            <div style={styles.grid}>
              {records.map((rec) => (
                <article key={rec.id} style={styles.card}>
                  <div style={styles.cardTop}>
                    <span style={styles.pill}>{rec.id}</span>
                    <span style={styles.badge}>{STATUS_LABELS[rec.status] || rec.status}</span>
                  </div>
                  <h3 style={styles.word}>{rec.word}</h3>
                  <p style={styles.meaning}>
                    {rec.language} · {rec.meaning}
                  </p>
                  {Array.isArray(rec.auditLog) && rec.auditLog.length > 0 && (
                    <ul style={styles.auditList}>
                      {rec.auditLog.map((entry, i) => (
                        <li key={i}>{entry}</li>
                      ))}
                    </ul>
                  )}
                  {role === "reviewer" && (
                    <div style={styles.actionRow}>
                      <button
                        type="button"
                        onClick={() => handleReviewDecision(rec.id, "approved")}
                        style={styles.approveBtn}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewDecision(rec.id, "rejected")}
                        style={styles.secondaryBtn}
                      >
                        Request Revision
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f6f4ef",
    color: "#1c2421",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    padding: "32px 20px 64px",
  },
  container: {
    maxWidth: "1040px",
    margin: "0 auto",
  },
  header: {
    background: "#ffffff",
    border: "1px solid #e3dfd5",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 6px 24px rgba(28, 36, 33, 0.05)",
    marginBottom: "20px",
  },
  headerTop: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "16px",
    marginBottom: "20px",
  },
  eyebrow: {
    margin: "0 0 6px",
    fontSize: "12px",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#6b5b3e",
  },
  title: {
    margin: 0,
    fontSize: "32px",
    lineHeight: 1.15,
    fontWeight: 700,
    color: "#16201d",
  },
  subtitle: {
    margin: "8px 0 0",
    fontSize: "15px",
    color: "#52605b",
  },
  roleBox: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    minWidth: "210px",
  },
  roleLabel: {
    fontSize: "12px",
    fontWeight: 600,
    color: "#52605b",
  },
  select: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #cfc9bc",
    background: "#faf9f6",
    color: "#1c2421",
    fontSize: "14px",
  },
  nav: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    borderTop: "1px solid #ece8de",
    paddingTop: "16px",
  },
  navBtn: {
    padding: "10px 16px",
    borderRadius: "999px",
    border: "1px solid #d8d2c5",
    background: "#faf9f6",
    color: "#2a3531",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
  },
  navBtnActive: {
    background: "#1f4d3e",
    borderColor: "#1f4d3e",
    color: "#ffffff",
  },
  errorBanner: {
    background: "#fdf2f2",
    border: "1px solid #e7b8b8",
    color: "#8f1d1d",
    borderRadius: "12px",
    padding: "12px 16px",
    marginBottom: "16px",
    fontSize: "14px",
  },
  statusBanner: {
    background: "#eef7f2",
    border: "1px solid #b8dcc8",
    color: "#18533d",
    borderRadius: "12px",
    padding: "12px 16px",
    marginBottom: "16px",
    fontSize: "14px",
  },
  section: {
    background: "#ffffff",
    border: "1px solid #e3dfd5",
    borderRadius: "16px",
    padding: "24px",
    boxShadow: "0 6px 24px rgba(28, 36, 33, 0.04)",
  },
  sectionHeader: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "20px",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 650,
  },
  sectionMeta: {
    margin: "4px 0 0",
    fontSize: "14px",
    color: "#5f6d68",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
    gap: "16px",
  },
  card: {
    border: "1px solid #e6e1d7",
    borderRadius: "14px",
    padding: "18px",
    background: "#fcfbf9",
  },
  emptyCard: {
    border: "1px dashed #d5cfc2",
    borderRadius: "14px",
    padding: "28px",
    textAlign: "center",
    color: "#5f6d68",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    marginBottom: "12px",
  },
  pill: {
    fontSize: "12px",
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "#e7efe9",
    color: "#1f4d3e",
  },
  badge: {
    fontSize: "12px",
    color: "#5b6561",
  },
  word: {
    margin: "0 0 4px",
    fontSize: "20px",
    fontWeight: 700,
  },
  meaning: {
    margin: "0 0 10px",
    fontSize: "14px",
    color: "#47544f",
  },
  quote: {
    margin: "0 0 12px",
    paddingLeft: "12px",
    borderLeft: "2px solid #c5b48c",
    fontSize: "14px",
    color: "#333f3b",
  },
  metaList: {
    margin: 0,
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    gap: "6px 12px",
    fontSize: "13px",
  },
  dt: {
    color: "#6b7672",
    fontWeight: 600,
  },
  dd: {
    margin: 0,
    color: "#29332f",
  },
  mapLayout: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "16px",
  },
  mapCanvas: {
    position: "relative",
    minHeight: "280px",
    borderRadius: "14px",
    border: "1px solid #dcd6c9",
    background: "radial-gradient(circle at top left, #eef4ef, #e4e9e2 65%, #dcd8cc)",
  },
  pin: {
    position: "absolute",
    transform: "translate(-50%, -50%)",
    padding: "6px 12px",
    borderRadius: "999px",
    border: "1px solid #1f4d3e",
    background: "#ffffff",
    color: "#1f4d3e",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  pinActive: {
    background: "#1f4d3e",
    color: "#ffffff",
  },
  bodyText: {
    margin: "0 0 10px",
    fontSize: "14px",
    lineHeight: 1.55,
    color: "#37433f",
  },
  form: {
    marginTop: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "14px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  fieldLabel: {
    fontSize: "13px",
    fontWeight: 600,
    color: "#2c3733",
  },
  input: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #cfc9bc",
    fontSize: "14px",
  },
  textarea: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #cfc9bc",
    fontSize: "14px",
    resize: "vertical",
  },
  checkboxRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    fontSize: "14px",
    color: "#2e3935",
  },
  primaryBtn: {
    alignSelf: "flex-start",
    padding: "11px 20px",
    borderRadius: "10px",
    border: "none",
    background: "#1f4d3e",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  approveBtn: {
    padding: "8px 14px",
    borderRadius: "8px",
    border: "none",
    background: "#1f4d3e",
    color: "#ffffff",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryBtn: {
    padding: "8px 14px",
    borderRadius: "8px",
    border: "1px solid #cfc9bc",
    background: "#ffffff",
    color: "#2c3733",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
  },
  actionRow: {
    display: "flex",
    gap: "8px",
    marginTop: "14px",
  },
  auditList: {
    margin: "8px 0 0",
    paddingLeft: "18px",
    fontSize: "12px",
    color: "#57635f",
  },
};