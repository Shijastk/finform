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

type ProfileInfo = {
  label: string;
  color: string;
  description: string;
  nextSteps: string;
};

type ScoreResult = {
  counts: Record<string, number>;
  profile: ProfileType;
  warnings: string[];
};

type ScoredSubmission = Submission & { score: ScoreResult };

const PROFILES: Record<ProfileType, ProfileInfo> = {
  strong: {
    label: "Strong Natural Aptitude",
    color: "#10b981",
    description: "You already show many traits that successful traders need: emotional control, patience, discipline and honesty. Solid foundation.",
    nextSteps: "You're ready to start trading with proper risk management. Consider advanced strategy courses.",
  },
  good: {
    label: "Good Potential",
    color: "#3b82f6",
    description: "Workable foundation. With training and self-awareness you can develop the required mindset.",
    nextSteps: "Focus on emotional control and discipline. Consider the FINROCK Foundation Course.",
  },
  average: {
    label: "Average Profile",
    color: "#f59e0b",
    description: "Success is possible but will need significant work on patience, emotional control and rule-following.",
    nextSteps: "Work on patience and rule-following before increasing position sizes.",
  },
  challenging: {
    label: "Challenging Profile",
    color: "#ef4444",
    description: "Higher current risk of emotional decisions and difficulty handling losses. Develop these traits before risking real money.",
    nextSteps: "Develop patience and emotional control first. Avoid risking real money until these improve.",
  },
};

// Questions where C or D = warning sign
const WARNING_QUESTIONS = [
  { id: 2, label: "Need for constant excitement" },
  { id: 4, label: "Loss recovery difficulty" },
  { id: 5, label: "Emotional rule-breaking" },
  { id: 7, label: "Impatience" },
  { id: 9, label: "Taking mistakes personally" },
];

function scoreSubmission(answers: Record<string, string>) {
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
  const [selectedSubmission, setSelectedSubmission] = useState<ScoredSubmission | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [filterProfile, setFilterProfile] = useState<ProfileType | "all">("all");
  const [searchTerm, setSearchTerm] = useState("");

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

  // ---- Scored submissions ----
  const scored = useMemo(
    () =>
      submissions.map((sub) => ({
        ...sub,
        score: scoreSubmission(sub.answers),
      })),
    [submissions]
  );

  // ---- Filtered submissions ----
  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return scored.filter((sub) => {
      const matchProfile =
        filterProfile === "all" || sub.score.profile === filterProfile;
      const matchSearch =
        sub.first_name.toLowerCase().includes(term) ||
        sub.phone.includes(term);
      return matchProfile && matchSearch;
    });
  }, [scored, filterProfile, searchTerm]);

  // ---- Aggregate analytics ----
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

  const totalAnswered = scored.reduce((acc) => acc + 15, 0);

  const letterTotals = useMemo(() => {
    const totals = { A: 0, B: 0, C: 0, D: 0 };
    scored.forEach((s) => {
      Object.entries(s.score.counts).forEach(([k, v]) => {
        totals[k as keyof typeof totals] += v;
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
      const maxKey = Object.keys(counts).reduce(
        (a, b) => (counts[a as keyof typeof counts] > counts[b as keyof typeof counts] ? a : b),
        "A"
      );
      return { ...q, counts, maxKey };
    });
  }, [scored]);

  const openModal = (sub: ScoredSubmission) => {
    setSelectedSubmission(sub);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedSubmission(null);
  };

  if (loading) {
    return (
      <main className="page-shell">
        <div className="admin-card">
          <h1>Admin Dashboard</h1>
          <p>Loading submissions...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-shell">
        <div className="admin-card">
          <h1>Admin Dashboard</h1>
          <p className="error-message">{error}</p>
          <p>Make sure Supabase environment variables are configured in <code>.env.local</code>.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <header className="admin-header">
        <h1>Admin Dashboard</h1>
        <p className="admin-subtitle">FINROCK ACADEMY · EDFEST · Assessment Submissions</p>
      </header>

      {/* Stats */}
      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-number">{submissions.length}</div>
          <div className="stat-label">Total Submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{new Set(submissions.map((s) => s.phone)).size}</div>
          <div className="stat-label">Unique Participants</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{filtered.length}</div>
          <div className="stat-label">Filtered Results</div>
        </div>
      </div>

      {/* Analytics */}
      <section className="admin-section">
        <h2 className="section-title">Profile Distribution</h2>
        <div className="profile-distribution">
          {Object.entries(profileCounts).map(([key, count]) => {
            const p = key as ProfileType;
            const pct = submissions.length ? Math.round((count / submissions.length) * 100) : 0;
            const info = PROFILES[p];
            return (
              <div key={key} className="profile-dist-item">
                <div className="profile-dist-header">
                  <span className="profile-badge" style={{ color: info.color }}>
                    {info.label}
                  </span>
                  <span className="profile-dist-count">{count} ({pct}%)</span>
                </div>
                <div className="profile-dist-bar">
                  <div
                    className="profile-dist-fill"
                    style={{ width: `${pct}%`, backgroundColor: info.color }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="admin-section">
        <h2 className="section-title">Overall Answer Distribution</h2>
        <div className="letter-distribution">
          {Object.entries(letterTotals).map(([letter, count]) => {
            const pct = totalAnswered ? Math.round((count / totalAnswered) * 100) : 0;
            return (
              <div key={letter} className="letter-dist-item">
                <span className="letter-badge">{letter}</span>
                <span className="letter-count">{count} ({pct}%)</span>
                <div className="letter-bar">
                  <div className="letter-fill" style={{ width: `${pct}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="admin-section">
        <h2 className="section-title">Per-Question Most Selected Answers</h2>
        <div className="question-breakdown">
          {perQuestion.map((q) => {
            const pct = submissions.length
              ? Math.round((q.counts[q.maxKey as keyof typeof q.counts] / submissions.length) * 100)
              : 0;
            return (
              <div key={q.id} className="question-item">
                <div className="question-label">Q{q.id}</div>
                <div className="question-result">
                  <span className="most-letter">{q.maxKey}</span>
                  <span className="most-pct">{pct}%</span>
                </div>
                <div className="question-bar">
                  <div className="question-fill" style={{ width: `${pct}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="admin-filters">
        <select
          className="filter-select"
          value={filterProfile}
          onChange={(e) => setFilterProfile(e.target.value as ProfileType | "all")}
        >
          <option value="all">All Profiles</option>
          <option value="strong">Strong Natural Aptitude</option>
          <option value="good">Good Potential</option>
          <option value="average">Average Profile</option>
          <option value="challenging">Challenging Profile</option>
        </select>
        <input
          className="filter-search"
          type="text"
          placeholder="Search by name or phone…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Age</th>
              <th>Phone</th>
              <th>Score Summary</th>
              <th>Profile</th>
              <th>Warnings</th>
              <th>Submitted</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((sub, idx) => {
              const { counts, profile, warnings } = sub.score;
              const info = PROFILES[profile];
              const scoreStr = `${counts.A}A · ${counts.B}B · ${counts.C}C · ${counts.D}D`;
              return (
                <tr key={sub.id} className="admin-row">
                  <td className="idx">{submissions.length - idx}</td>
                  <td className="name">{sub.first_name}</td>
                  <td className="age">{sub.age}</td>
                  <td className="phone">{sub.phone}</td>
                  <td className="score-cell">{scoreStr}</td>
                  <td className="profile-cell">
                    <span className="profile-badge" style={{ color: info.color, borderColor: info.color }}>
                      {info.label}
                    </span>
                  </td>
                  <td className="warnings-cell">
                    {warnings.length > 0 ? (
                      warnings.map((w, i) => (
                        <span key={i} className="warning-tag">⚠ {w}</span>
                      ))
                    ) : (
                      <span className="warning-none">—</span>
                    )}
                  </td>
                  <td className="date">
                    {new Date(sub.submitted_at).toLocaleString()}
                  </td>
                  <td className="action-cell">
                    <button
                      className="view-btn"
                      onClick={() => openModal(sub)}
                    >
                      View Report
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && submissions.length > 0 && (
        <div className="admin-empty">
          <p>No submissions match your filters.</p>
        </div>
      )}

      <footer className="admin-footer">
        <p>© {new Date().getFullYear()} FinRock Academy — Admin Dashboard</p>
      </footer>

      {/* Modal */}
      {modalOpen && selectedSubmission && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>✕</button>
            <h2>Full Assessment Report</h2>
            <p className="meta">
              {selectedSubmission.first_name} • Age {selectedSubmission.age} • {selectedSubmission.phone}
            </p>
            <p className="meta">Submitted: {new Date(selectedSubmission.submitted_at).toLocaleString()}</p>

            <div className="report-score">
              <h3>Answer Breakdown</h3>
              <div className="breakdown-grid">
                {Object.entries(selectedSubmission.score.counts).map(([letter, count]) => (
                  <div key={letter} className="breakdown-item">
                    <span className="breakdown-letter">{letter}</span>
                    <span className="breakdown-count">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="report-profile">
              <h3>Result Profile</h3>
              <span className="profile-badge" style={{ color: PROFILES[selectedSubmission.score.profile].color, background: `${PROFILES[selectedSubmission.score.profile].color}15` }}>
                {PROFILES[selectedSubmission.score.profile].label}
              </span>
              <p>{PROFILES[selectedSubmission.score.profile].description}</p>
              <p><strong>Recommended next step:</strong> {PROFILES[selectedSubmission.score.profile].nextSteps}</p>
            </div>

            {selectedSubmission.score.warnings.length > 0 && (
              <div className="report-warnings">
                <h3>⚠ Warning Signs</h3>
                <ul>
                  {selectedSubmission.score.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="report-answers">
              <h3>All 15 Answers</h3>
              <div className="answers-grid">
                {questions.map((q) => {
                  const val = selectedSubmission.answers[String(q.id)];
                  return (
                    <div key={q.id} className="answer-detail">
                      <div className="answer-q">Q{q.id}</div>
                      <div className="answer-a">{val || "—"}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
