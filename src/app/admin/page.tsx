"use client";

import { useEffect, useState, useMemo } from "react";
import { questions } from "@/lib/questions";

type Submission = {
  id: string;
  first_name: string;
  age: number;
  phone: string;
  answers: Record<string, string>;
  submitted_at: string;
};

type ProfileType = "strong" | "good" | "average" | "challenging";

type ScoreResult = {
  counts: Record<string, number>;
  profile: ProfileType;
  warnings: string[];
};

type ScoredSubmission = Submission & { score: ScoreResult };

const PROFILES: Record<
  ProfileType,
  { label: string; color: string; description: string; nextSteps: string }
> = {
  strong: {
    label: "Strong Natural Aptitude",
    color: "#10b981",
    description:
      "You already show many traits that successful traders need: emotional control, patience, discipline and honesty. Solid foundation.",
    nextSteps:
      "You're ready to start trading with proper risk management. Consider advanced strategy courses.",
  },
  good: {
    label: "Good Potential",
    color: "#3b82f6",
    description:
      "Workable foundation. With training and self-awareness you can develop the required mindset.",
    nextSteps:
      "Focus on emotional control and discipline. Consider the FINROCK Foundation Course.",
  },
  average: {
    label: "Average Profile",
    color: "#f59e0b",
    description:
      "Success is possible but will need significant work on patience, emotional control and rule-following.",
    nextSteps:
      "Work on patience and rule-following before increasing position sizes.",
  },
  challenging: {
    label: "Challenging Profile",
    color: "#ef4444",
    description:
      "Higher current risk of emotional decisions and difficulty handling losses. Develop these traits before risking real money.",
    nextSteps:
      "Develop patience and emotional control first. Avoid risking real money until these improve.",
  },
};

const WARNING_QUESTIONS = [
  { id: 2, label: "Need for constant excitement" },
  { id: 4, label: "Loss recovery difficulty" },
  { id: 5, label: "Emotional rule-breaking" },
  { id: 7, label: "Impatience" },
  { id: 9, label: "Taking mistakes personally" },
];

function scoreSubmission(answers: Record<string, string>): ScoreResult {
  const counts = { A: 0, B: 0, C: 0, D: 0 };
  questions.forEach((q) => {
    const val = answers[String(q.id)];
    if (val && Object.prototype.hasOwnProperty.call(counts, val)) {
      counts[val as keyof typeof counts] += 1;
    }
  });

  const { A, B, C, D } = counts;
  let profile: ProfileType = "challenging";

  if (A >= 9) {
    profile = "strong";
  } else if (A + B >= 9 && A < 9) {
    profile = "good";
  } else if (B + C >= 9 && C > A) {
    profile = "average";
  } else if (C + D >= 7 || D >= 4) {
    profile = "challenging";
  }

  const warnings: string[] = [];
  WARNING_QUESTIONS.forEach(({ id, label }) => {
    const val = answers[String(id)];
    if (val === "C" || val === "D") {
      warnings.push(label);
    }
  });

  return { counts, profile, warnings };
}

export default function AdminPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"summary" | "question" | "individual">("summary");
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState(0);
  const [selectedRespondentIndex, setSelectedRespondentIndex] = useState(0);
  const [filterProfile, setFilterProfile] = useState<ProfileType | "all">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    fetch("/api/admin/submissions")
      .then((res) => res.json())
      .then((data: { error?: string; submissions?: Submission[] }) => {
        if (data.error) {
          setError(data.error);
        } else {
          setSubmissions(data.submissions || []);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load submissions.");
        setLoading(false);
      });
  }, []);

  const scored: ScoredSubmission[] = useMemo(
    () => submissions.map((sub) => ({ ...sub, score: scoreSubmission(sub.answers) })),
    [submissions]
  );

  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return scored.filter((sub) => {
      const matchProfile = filterProfile === "all" || sub.score.profile === filterProfile;
      const matchSearch =
        sub.first_name.toLowerCase().includes(term) || sub.phone.includes(term);
      return matchProfile && matchSearch;
    });
  }, [scored, filterProfile, searchTerm]);

  // ---- Analytics ----
  const profileCounts = useMemo(() => {
    const counts: Record<ProfileType, number> = {
      strong: 0,
      good: 0,
      average: 0,
      challenging: 0,
    };
    scored.forEach((s) => {
      counts[s.score.profile] += 1;
    });
    return counts;
  }, [scored]);

  const totalProfile = Object.values(profileCounts).reduce((a, b) => a + b, 0);

  const letterTotals = useMemo(() => {
    const totals = { A: 0, B: 0, C: 0, D: 0 };
    scored.forEach((s) => {
      Object.entries(s.score.counts).forEach(([k, v]) => {
        totals[k as keyof typeof totals] += v as number;
      });
    });
    return totals;
  }, [scored]);

  const perQuestion = useMemo(() => {
    return questions.map((q) => {
      const counts = { A: 0, B: 0, C: 0, D: 0 };
      scored.forEach((s) => {
        const val = s.answers[String(q.id)];
        if (val && Object.prototype.hasOwnProperty.call(counts, val)) {
          counts[val as keyof typeof counts] += 1;
        }
      });
      return { ...q, counts };
    });
  }, [scored]);

  const totalResponses = scored.length;
  const totalLetters = Object.values(letterTotals).reduce((a, b) => a + b, 0);

  // ---- CSV export ----
  const exportCSV = () => {
    const header =
      "ID,Name,Age,Phone,Submitted At,Profile,A,B,C,D,Warnings\n";
    const rows = scored.map((s) => {
      return `${s.id},"${s.first_name}",${s.age},"${s.phone}","${s.submitted_at}","${s.score.profile}",${s.score.counts.A},${s.score.counts.B},${s.score.counts.C},${s.score.counts.D},"${s.score.warnings.join("; ")}"`;
    });
    const csv = header + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "finrock-edfest-responses.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- Helpers ----
  const pct = (part: number, whole: number) =>
    whole ? Math.round((part / whole) * 100) : 0;

  const goPrevQuestion = () =>
    setSelectedQuestionIndex((i) => (i === 0 ? questions.length - 1 : i - 1));
  const goNextQuestion = () =>
    setSelectedQuestionIndex((i) => (i === questions.length - 1 ? 0 : i + 1));

  const goPrevRespondent = () =>
    setSelectedRespondentIndex((i) => (i === 0 ? filtered.length - 1 : i - 1));
  const goNextRespondent = () =>
    setSelectedRespondentIndex((i) => (i === filtered.length - 1 ? 0 : i + 1));

  if (loading) {
    return (
      <main className="page-shell gf-shell">
        <div className="gf-loading">Loading responses…</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-shell gf-shell">
        <div className="gf-card">
          <h1>Admin Dashboard</h1>
          <p className="gf-error">{error}</p>
          <p>Configure Supabase credentials in <code>.env.local</code> and run the schema in SQL Editor.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell gf-shell">
      {/* ---- Top Response Header ---- */}
      <header className="gf-header">
        <div className="gf-header-left">
          <h1 className="gf-title">Responses</h1>
          <p className="gf-subtitle">{totalResponses} {totalResponses === 1 ? "response" : "responses"}</p>
        </div>
        <div className="gf-header-right">
          <button className="gf-btn gf-btn-export" onClick={exportCSV}>
            📥 Export CSV
          </button>
        </div>
      </header>

      {/* ---- Search / Filter Bar ---- */}
      <div className="gf-filter-bar">
        <select
          className="gf-select"
          value={filterProfile}
          onChange={(e) => setFilterProfile(e.target.value as ProfileType | "all")}
        >
          <option value="all">All profiles</option>
          <option value="strong">Strong Natural Aptitude</option>
          <option value="good">Good Potential</option>
          <option value="average">Average Profile</option>
          <option value="challenging">Challenging Profile</option>
        </select>
        <input
          className="gf-search"
          type="text"
          placeholder="Search by name or phone…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <span className="gf-filter-count">
          {filtered.length} of {totalResponses} {totalResponses === 1 ? "response" : "responses"}
        </span>
      </div>

      {/* ---- Tabs ---- */}
      <div className="gf-tabs">
        <button
          className={`gf-tab ${activeTab === "summary" ? "gf-tab-active" : ""}`}
          onClick={() => setActiveTab("summary")}
        >
          Summary
        </button>
        <button
          className={`gf-tab ${activeTab === "question" ? "gf-tab-active" : ""}`}
          onClick={() => setActiveTab("question")}
        >
          Question
        </button>
        <button
          className={`gf-tab ${activeTab === "individual" ? "gf-tab-active" : ""}`}
          onClick={() => setActiveTab("individual")}
        >
          Individual
        </button>
      </div>

      {/* ================= SUMMARY TAB ================= */}
      {activeTab === "summary" && (
        <section className="gf-summary">
          {/* Profile Distribution */}
          <div className="gf-card gf-summary-section">
            <h2 className="gf-section-title">Result Profile Breakdown</h2>
            <div className="gf-profile-charts">
              {Object.entries(profileCounts).map(([key, count]) => {
                const p = key as ProfileType;
                const percentage = totalProfile ? pct(count, totalProfile) : 0;
                const info = PROFILES[p];
                return (
                  <div key={p} className="gf-profile-card">
                    <div className="gf-profile-header">
                      <span className="gf-profile-badge" style={{ color: info.color }}>
                        {info.label}
                      </span>
                    </div>
                    <div className="gf-donut-wrap">
                      <svg className="gf-donut" viewBox="0 0 80 80">
                        <circle
                          className="gf-donut-bg"
                          cx="40"
                          cy="40"
                          r="34"
                          stroke="#eef2f5"
                          strokeWidth="8"
                          fill="none"
                        />
                        <circle
                          className="gf-donut-fg"
                          cx="40"
                          cy="40"
                          r="34"
                          stroke={info.color}
                          strokeWidth="8"
                          fill="none"
                          strokeDasharray="213.6"
                          strokeDashoffset={213.6 - (213.6 * percentage) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="gf-donut-center">{percentage}%</div>
                    </div>
                    <span className="gf-profile-count">{count} ({percentage}%)</span>
                    <p className="gf-profile-desc">{info.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Overall A/B/C/D */}
          <div className="gf-card gf-summary-section">
            <h2 className="gf-section-title">Overall A / B / C / D Selection Share</h2>
            <div className="gf-letter-share">
              {["A", "B", "C", "D"].map((letter) => {
                const count = letterTotals[letter as keyof typeof letterTotals];
                const percentage = totalLetters ? pct(count, totalLetters) : 0;
                const colors: Record<string, string> = {
                  A: "#10b981",
                  B: "#3b82f6",
                  C: "#f59e0b",
                  D: "#ef4444",
                };
                return (
                  <div key={letter} className="gf-letter-item">
                    <div className="gf-letter-header">
                      <span className="gf-letter-badge">{letter}</span>
                      <span className="gf-letter-count">{count} ({percentage}%)</span>
                    </div>
                    <div className="gf-letter-bar">
                      <div
                        className="gf-letter-fill"
                        style={{ width: `${percentage}%`, backgroundColor: colors[letter] }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-question breakdown cards */}
          <div className="gf-card gf-summary-section">
            <h2 className="gf-section-title">Per-Question Breakdown</h2>
            <div className="gf-question-grid">
              {perQuestion.map((q) => {
                const counts = q.counts;
                const total = totalResponses || 1;
                const sorted = ["A", "B", "C", "D"] as const;
                const topLetter = sorted.reduce(
                  (a, b) => (counts[b] > counts[a] ? b : a),
                  "A"
                );
                return (
                  <div key={q.id} className="gf-q-card">
                    <div className="gf-q-header">
                      <span className="gf-q-number">Q{q.id}</span>
                      <span className="gf-q-total">{totalResponses} {totalResponses === 1 ? "response" : "responses"}</span>
                    </div>
                    <div className="gf-q-title">{q.question}</div>
                    <div className="gf-q-options">
                      {sorted.map((letter) => {
                        const c = counts[letter];
                        const percentage = total ? pct(c, total) : 0;
                        const isTop = letter === topLetter;
                        return (
                          <div key={letter} className="gf-q-option">
                            <div className="gf-q-option-row">
                              <span className={`gf-q-letter ${isTop ? "gf-q-letter-top" : ""}`}>
                                {letter}
                              </span>
                              <span className="gf-q-option-text">{q.options.find((o) => o.value === letter)?.label}</span>
                              <span className="gf-q-count">{c} ({percentage}%)</span>
                            </div>
                            <div className="gf-q-bar">
                              <div
                                className="gf-q-fill"
                                style={{
                                  width: `${percentage}%`,
                                  backgroundColor: isTop ? "#c2410c" : "#eef2f5",
                                }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================= QUESTION TAB ================= */}
      {activeTab === "question" && (
        <section className="gf-question-tab">
          <div className="gf-card">
            <div className="gf-question-nav">
              <button
                className="gf-nav-btn"
                onClick={goPrevQuestion}
                disabled={false}
              >
                ‹
              </button>
              <select
                className="gf-question-select"
                value={selectedQuestionIndex}
                onChange={(e) => setSelectedQuestionIndex(parseInt(e.target.value, 10))}
              >
                {questions.map((q, i) => (
                  <option key={q.id} value={i}>
                    Q{q.id}
                  </option>
                ))}
              </select>
              <button
                className="gf-nav-btn"
                onClick={goNextQuestion}
                disabled={false}
              >
                ›
              </button>
              <span className="gf-question-counter">
                {selectedQuestionIndex + 1} of {questions.length}
              </span>
            </div>

            <div className="gf-question-detail">
              <h2 className="gf-question-text">Q{questions[selectedQuestionIndex].id}. {questions[selectedQuestionIndex].question}</h2>
              <p className="gf-question-total">{totalResponses} response{totalResponses === 1 ? "" : "s"}</p>
            </div>

            <div className="gf-question-groups">
              {["A", "B", "C", "D"].map((letter) => {
                const respondents = filtered.filter(
                  (s) => s.answers[String(questions[selectedQuestionIndex].id)] === letter
                );
                const count = respondents.length;
                const percentage = totalResponses ? pct(count, totalResponses) : 0;
                return (
                  <div key={letter} className="gf-option-group">
                    <div className="gf-option-group-header">
                      <span className="gf-option-letter">{letter}</span>
                      <span className="gf-option-count">{count} ({percentage}%)</span>
                    </div>
                    <div className="gf-respondent-list">
                      {respondents.length > 0 ? (
                        respondents.map((r) => (
                          <span key={r.id} className="gf-respondent-chip">
                            {r.first_name}
                          </span>
                        ))
                      ) : (
                        <span className="gf-respondent-none">No respondents</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================= INDIVIDUAL TAB ================= */}
      {activeTab === "individual" && (
        <section className="gf-individual-tab">
          <div className="gf-individual-header">
            <div className="gf-individual-nav">
              <button className="gf-nav-btn" onClick={goPrevRespondent}>
                ‹
              </button>
              <select
                className="gf-respondent-select"
                value={selectedRespondentIndex}
                onChange={(e) => setSelectedRespondentIndex(parseInt(e.target.value, 10))}
              >
                {filtered.map((r, i) => (
                  <option key={r.id} value={i}>
                    {r.first_name} ({r.phone})
                  </option>
                ))}
              </select>
              <button className="gf-nav-btn" onClick={goNextRespondent}>
                ›
              </button>
              <span className="gf-respondent-counter">
                {selectedRespondentIndex + 1} of {filtered.length}
              </span>
            </div>
            <button
              className="gf-btn gf-btn-toggle"
              onClick={() => setShowTable(!showTable)}
            >
              {showTable ? "View Individual Sheet" : "View All Submissions Table"}
            </button>
          </div>

          {showTable ? (
            <div className="gf-card gf-responsive-table">
              <table className="gf-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Phone</th>
                    <th>Score</th>
                    <th>Profile</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sub, idx) => {
                    const { counts, profile } = sub.score;
                    const info = PROFILES[profile];
                    return (
                      <tr key={sub.id}>
                        <td>{filtered.length - idx}</td>
                        <td>{sub.first_name}</td>
                        <td>{sub.age}</td>
                        <td>{sub.phone}</td>
                        <td>{counts.A}A · {counts.B}B · {counts.C}C · {counts.D}D</td>
                        <td>
                          <span className="gf-profile-badge" style={{ color: info.color }}>
                            {info.label}
                          </span>
                        </td>
                        <td>{new Date(sub.submitted_at).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            filtered.length === 0 ? (
              <div className="gf-card gf-empty">
                <p>No respondents match your filters.</p>
              </div>
            ) : (
              <div className="gf-card gf-individual-card">
                <div className="gf-individual-respondent">
                  <span className="gf-respondent-counter">
                    {selectedRespondentIndex + 1} of {filtered.length}
                  </span>
                </div>

                {/* Candidate Scorecard Banner */}
                <div className="gf-scorecard">
                  <div className="gf-scorecard-info">
                    <h2 className="gf-candidate-name">{filtered[selectedRespondentIndex].first_name}</h2>
                    <div className="gf-candidate-meta">
                      <span>Age {filtered[selectedRespondentIndex].age}</span>
                      <span>•</span>
                      <span>{filtered[selectedRespondentIndex].phone}</span>
                      <span>•</span>
                      <span>{new Date(filtered[selectedRespondentIndex].submitted_at).toLocaleString()}</span>
                    </div>
                    <div className="gf-candidate-score">
                      {`${filtered[selectedRespondentIndex].score.counts.A}A · ${filtered[selectedRespondentIndex].score.counts.B}B · ${filtered[selectedRespondentIndex].score.counts.C}C · ${filtered[selectedRespondentIndex].score.counts.D}D`}
                    </div>
                  </div>
                  <div className="gf-scorecard-profile">
                    <span
                      className="gf-profile-badge"
                      style={{
                        color: PROFILES[filtered[selectedRespondentIndex].score.profile].color,
                        borderColor: PROFILES[filtered[selectedRespondentIndex].score.profile].color,
                      }}
                    >
                      {PROFILES[filtered[selectedRespondentIndex].score.profile].label}
                    </span>
                  </div>
                </div>

                <div className="gf-scorecard-body">
                  <div className="gf-scorecard-col">
                    <h3 className="gf-scorecard-subtitle">Interpretation</h3>
                    <p>{PROFILES[filtered[selectedRespondentIndex].score.profile].description}</p>
                    <h3 className="gf-scorecard-subtitle">Recommended Next Step</h3>
                    <p>{PROFILES[filtered[selectedRespondentIndex].score.profile].nextSteps}</p>
                  </div>
                  <div className="gf-scorecard-col">
                    {filtered[selectedRespondentIndex].score.warnings.length > 0 ? (
                      <>
                        <h3 className="gf-scorecard-subtitle" style={{ color: "#c2410c" }}>
                          ⚠ Warning Signs
                        </h3>
                        <ul className="gf-warnings">
                          {filtered[selectedRespondentIndex].score.warnings.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <>
                        <h3 className="gf-scorecard-subtitle" style={{ color: "#10b981" }}>
                          ✓ No Warning Signs
                        </h3>
                        <p className="gf-no-warnings">No high-risk responses detected.</p>
                      </>
                    )}
                  </div>
                </div>

                {/* Read-only 15-question form */}
                <div className="gf-response-form">
                  <h3 className="gf-response-form-title">Submitted Answers</h3>
                  <div className="gf-response-questions">
                    {questions.map((q) => {
                      const val = filtered[selectedRespondentIndex].answers[String(q.id)];
                      return (
                        <div key={q.id} className="gf-response-question">
                          <div className="gf-response-q-header">
                            <span className="gf-response-q-number">Q{q.id}</span>
                            <span className="gf-response-q-text">{q.question}</span>
                          </div>
                          <div className="gf-response-options">
                            {q.options.map((option) => {
                              const isSelected = option.value === val;
                              return (
                                <div
                                  key={option.value}
                                  className={`gf-response-option ${isSelected ? "gf-response-selected" : ""}`}
                                >
                                  <span className="gf-response-option-letter">{option.value}</span>
                                  <span className="gf-response-option-text">{option.label}</span>
                                  {isSelected && <span className="gf-response-option-check">✓</span>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )
          )}
        </section>
      )}
    </main>
  );
}
