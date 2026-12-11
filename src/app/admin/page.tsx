"use client";

import { useEffect, useState } from "react";
import { questions } from "@/lib/questions";

type Submission = {
  id: string;
  first_name: string;
  age: number;
  phone: string;
  answers: Record<string, string>;
  submitted_at: string;
};

export default function AdminPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const answerLabels: Record<string, Record<string, string>> = {};
  questions.forEach((q) => {
    answerLabels[q.id] = {};
    q.options.forEach((opt) => {
      answerLabels[q.id][opt.value] = opt.label;
    });
  });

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

      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-number">{submissions.length}</div>
          <div className="stat-label">Total Submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{new Set(submissions.map((s) => s.phone)).size}</div>
          <div className="stat-label">Unique Participants</div>
        </div>
      </div>

      {submissions.length === 0 && (
        <div className="admin-empty">
          <p>No submissions yet.</p>
          <p className="muted">Assessments will appear here once participants complete the form.</p>
        </div>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Age</th>
              <th>Phone</th>
              <th>Submitted At</th>
              <th>Answers</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((sub, idx) => {
              const answers = sub.answers || {};
              const answerList = questions.map((q) => {
                const val = answers[String(q.id)];
                const label = answerLabels[q.id]?.[val] || val || "—";
                return (
                  <div key={q.id} className="answer-item">
                    <span className="answer-letter">{q.id}. {val}</span>
                    <span className="answer-text">{label}</span>
                  </div>
                );
              });
              return (
                <tr key={sub.id} className="admin-row">
                  <td className="idx">{submissions.length - idx}</td>
                  <td className="name">{sub.first_name}</td>
                  <td className="age">{sub.age}</td>
                  <td className="phone">{sub.phone}</td>
                  <td className="date">
                    {new Date(sub.submitted_at).toLocaleString()}
                  </td>
                  <td className="answers-cell">
                    {answerList}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <footer className="admin-footer">
        <p>
          © {new Date().getFullYear()} FinRock Academy — Admin Dashboard
        </p>
      </footer>
    </main>
  );
}
