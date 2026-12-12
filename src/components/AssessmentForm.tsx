"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { questions } from "@/lib/questions";
import { computeAssessmentResult } from "@/lib/scoring";
import OnboardCard from "@/components/ui/onboard-card";

type Details = { firstName: string; age: string; phone: string };
type Answers = Record<number, "A" | "B" | "C" | "D">;
type FormStep = "details" | "questions" | "onboarding" | "result";


const sections = [...new Set(questions.map((q) => q.section))];
const STORAGE_KEY = "finrock_edfest_assessment";

function fieldErrorMessage(input: HTMLInputElement): string | undefined {
  const { validity } = input;
  if (validity.valueMissing) return "This field is required.";
  if (validity.typeMismatch) return "Please enter a valid value.";
  if (validity.badInput) return "Please enter a valid number.";
  if (validity.tooShort) return `Please enter at least ${input.minLength} characters.`;
  if (validity.tooLong) return `Please enter at most ${input.maxLength} characters.`;
  if (validity.rangeUnderflow) return `Please enter a value of ${input.min} or higher.`;
  if (validity.rangeOverflow) return `Please enter a value of ${input.max} or lower.`;
  if (validity.patternMismatch) return "Please match the requested format.";
  if (validity.customError) return input.validationMessage;
  return undefined;
}

export default function AssessmentForm() {
  const [step, setStep] = useState<FormStep>("details");
  const [details, setDetails] = useState<Details>({ firstName: "", age: "", phone: "" });
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof Details, string>>>({});
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof computeAssessmentResult> | null>(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.details && typeof saved.details === "object") {
        setDetails(saved.details);
      }
      if (saved?.answers && typeof saved.answers === "object") {
        setAnswers(saved.answers);
      }
      if (saved?.step && ["details", "questions", "onboarding", "result"].includes(saved.step)) {
        setStep(saved.step);
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  const answeredCount = Object.keys(answers).length;
  const progress = useMemo(() => Math.round((answeredCount / questions.length) * 100), [answeredCount]);

  const displayResult =
    result ?? (Object.keys(answers).length === questions.length ? computeAssessmentResult(answers) : null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ details, answers, step }));
    } catch {
      // ignore storage errors
    }
  }, [details, answers, step]);

  useEffect(() => {
    const target = displayResult?.score ?? 0;
    let frame: number;
    const start = performance.now();
    const duration = 900;
    function tick(now: number) {
      const p = Math.min((now - start) / duration, 1);
      setAnimatedScore(Math.floor(p * target));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [displayResult?.score]);

  function updateDetails(field: keyof Details, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError("");
  }

  function continueToQuestions(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;

    if (!form.checkValidity()) {
      const fields: (keyof Details)[] = ["firstName", "age", "phone"];
      const nextErrors: Partial<Record<keyof Details, string>> = {};
      for (const field of fields) {
        const input = form.elements.namedItem(field) as HTMLInputElement | null;
        if (input && !input.validity.valid) {
          nextErrors[field] = fieldErrorMessage(input) ?? "Please fix this field.";
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setError("");
    setStep("questions");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitAssessment() {
    if (answeredCount !== questions.length) {
      setError(`Please answer all ${questions.length} questions. ${questions.length - answeredCount} remaining.`);
      const firstUnanswered = questions.find((q) => !answers[q.id]);
      document.getElementById(`question-${firstUnanswered?.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: details.firstName.trim(),
          age: Number(details.age),
          phone: details.phone.trim(),
          answers,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to submit your response.");
      setResult(computeAssessmentResult(answers));
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setStep("onboarding");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleRetake() {
    setResult(null);
    setAnswers({});
    setDetails({ firstName: "", age: "", phone: "" });
    setError("");
    setStep("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (step === "onboarding") {
    return (
      <main className="page-shell">
        <OnboardCard
          step1="Answers Recorded"
          step2="Analyzing Trading Psychology"
          step3="Generating Your Profile"
          duration={2500}
          onFinish={() => setStep("result")}
        />
        <footer className="site-footer">
          <span>© {new Date().getFullYear()} FinRock Academy</span>
          <span>Built for learning. Driven by mindset.</span>
        </footer>
      </main>
    );
  }

  if (step === "result" && displayResult) {
    const { score: resultScore, label, color, motivation } = displayResult;
    const pct = Math.round((resultScore / 60) * 100);

    return (
      <main className="result-page">
        <AnimatePresence mode="wait">
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="result-card"
          >
            {/* Animated Checkmark: crisp emerald badge with SVG tick stroke draw */}
            <div className="result-confirm">
              <div className="result-check-badge">
                <svg className="result-check-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
                  <motion.circle
                    cx="12"
                    cy="12"
                    r="10"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="3"
                  />
                  <motion.path
                    d="M5 13l4 4L19 7"
                    strokeDasharray={36}
                    strokeDashoffset={36}
                    initial={{ strokeDashoffset: 36 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h1 className="result-greeting">Thank you, {details.firstName}.</h1>
            </div>

            {/* Animated Radial Score Gauge */}
            <div className="result-gauge-wrap">
              <svg className="result-gauge" viewBox="0 0 148 148">
                <circle className="result-gauge-bg" cx="74" cy="74" r="69" />
                <motion.circle
                  className="result-gauge-ring"
                  cx="74"
                  cy="74"
                  r="69"
                  stroke={color}
                  strokeDasharray={427}
                  strokeDashoffset={427 - (427 * pct) / 100}
                  initial={{ strokeDashoffset: 427 }}
                  animate={{ strokeDashoffset: 427 - (427 * pct) / 100 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                />
              </svg>
              <div className="result-gauge-center">
                <span className="result-gauge-value">{animatedScore}</span>
                <span className="result-gauge-caption">/ 60</span>
              </div>
            </div>

            {/* Profile Title */}
            <h2 className="result-profile">{label}</h2>

            {/* Feedback Block */}
            <div className="result-feedback">
              <p>{motivation}</p>
            </div>

            {/* Educational Disclaimer */}
            <p className="result-disclaimer">Educational self-assessment only.</p>

            {/* Action: single ghost retake link */}
            <button className="result-button" onClick={handleRetake} type="button">
              Retake assessment <span>→</span>
            </button>
          </motion.div>
        </AnimatePresence>
        <footer className="site-footer">
          <span>© {new Date().getFullYear()} FinRock Academy</span>
          <span>Built for learning. Driven by mindset.</span>
        </footer>
      </main>
    );
  }

  return (
    <>
      <header className="topbar">
    <div className="topbar-inner">
      <a className="brand" href="https://finrockedu.com" aria-label="Finrock Academy home">
        <img src="https://finrockedu.com/brand/finrock-wordmark-v3-white.png" alt="Finrock" />
      </a>
      <div className="topbar-contact">
        <a href="tel:+919995360900" className="contact-item" aria-label="Call">
          <FiPhone className="contact-icon" />
          <span className="contact-text">+91 99953 60900</span>
        </a>
        <a href="https://wa.me/919995360900" className="contact-item" aria-label="WhatsApp">
          <FaWhatsapp className="contact-icon" />
          <span className="contact-text">WhatsApp</span>
        </a>
      </div>
    </div>
  </header>
  <main className="page-shell">
    <section className="form-card">
        {step === "details" ? (
          <>
            <section className="hero">
              <div className="hero-copy">
                <p className="eyebrow">FOREX TRADER · PSYCHOLOGICAL & APTITUDE TEST</p>
                <h1>Understand the way<br />you think about <span>trading.</span></h1>
                <p className="hero-description">A 15-question self-assessment covering emotional control, discipline, patience and decision-making. Answer honestly; there are no right or wrong answers.</p>
                <div className="hero-meta">
                  <span><i className="meta-icon">◷</i> 8–12 min</span>
                  <span><i className="meta-icon">▤</i> 15 questions</span>
                  <span><i className="meta-icon">◎</i> Beginner friendly</span>
                </div>
              </div>
              <div className="hero-side-note" aria-hidden="true">
                <span className="side-note-rule" />
                <span>THOUGHTFUL DECISIONS<br />START WITH SELF-AWARENESS.</span>
              </div>
            </section>
            <div className="card-heading">
              <div>
                <p className="step-label">STEP 01 / 02</p>
                <h2>Let’s get to know you.</h2>
                <p className="muted">Enter your details to begin the assessment.</p>
              </div>
              <div className="step-number">01<span>/02</span></div>
            </div>
            <div className="step-track"><span style={{ width: "50%" }} /></div>
            <form ref={formRef} onSubmit={continueToQuestions} className="details-form" noValidate>
              <div className="field">
                <label htmlFor="firstName">First name <b>*</b></label>
                <input
                  id="firstName"
                  name="firstName"
                  autoComplete="given-name"
                  placeholder="Enter your first name"
                  value={details.firstName}
                  onChange={(e) => updateDetails("firstName", e.target.value)}
                  required
                  maxLength={80}
                />
                {fieldErrors.firstName && <span className="field-error" role="alert">* {fieldErrors.firstName}</span>}
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="age">Age <b>*</b></label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    inputMode="numeric"
                    placeholder="Your age"
                    value={details.age}
                    onChange={(e) => updateDetails("age", e.target.value)}
                    required
                    min={10}
                    max={100}
                  />
                  {fieldErrors.age && <span className="field-error" role="alert">* {fieldErrors.age}</span>}
                </div>
                <div className="field">
                  <label htmlFor="phone">Phone number <b>*</b></label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="+91 98765 43210"
                    value={details.phone}
                    onChange={(e) => updateDetails("phone", e.target.value)}
                    required
                    maxLength={20}
                    pattern="[\d\s\+\-]{10,}"
                  />
                  {fieldErrors.phone && <span className="field-error" role="alert">* {fieldErrors.phone}</span>}
                </div>
              </div>
              {/* <p className="required-note"><b>*</b> All fields are required.</p> */}
              {error && <p className="field-error" role="alert">* {error}</p>}
              <button className="primary-button" type="submit">Continue to assessment <span>→</span></button>
            </form>
            <p className="privacy-note"><span>◈</span> Your information is used only for this FinRock Academy assessment.</p>
          </>
        ) : (
          <>
            <div className="card-heading question-heading">
              <div>
                <p className="step-label">STEP 02 / 02</p>
                <h2>Your trading mindset.</h2>
                <p className="muted">Choose the answer that feels most natural to you. There are no right or wrong answers.</p>
              </div>
              <div className="step-number">02<span>/02</span></div>
            </div>
            <div className="progress-copy"><span>{answeredCount} of 15 answered</span><strong>{progress}%</strong></div>
            <div className="step-track"><span style={{ width: `${progress}%` }} /></div>
            <button className="back-button" type="button" onClick={() => { setStep("details"); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>← Back</button>

            <div className="question-list">
              {sections.map((section, sectionIndex) => {
                const sectionQuestions = questions.filter((q) => q.section === section);
                return (
                  <section className="question-section" key={section}>
                    <div className="section-heading">
                      <span className="section-index">0{sectionIndex + 1}</span>
                      <h3>{section}</h3>
                    </div>
                    {sectionQuestions.map((q) => (
                      <article className="question-block" id={`question-${q.id}`} key={q.id}>
                        <div className="question-title"><span>Q{q.id}</span><h4>{q.question}</h4></div>
                        <div className="options-grid">
                          {q.options.map((option) => (
                            <label className={`option ${answers[q.id] === option.value ? "selected" : ""}`} key={option.value}>
                              <input
                                type="radio"
                                name={`question-${q.id}`}
                                value={option.value}
                                checked={answers[q.id] === option.value}
                                onChange={() => setAnswers((current) => ({ ...current, [q.id]: option.value }))}
                              />
                              <span className="option-letter">{option.value}</span>
                              <span className="option-text">{option.label}</span>
                              <span className="option-check">✓</span>
                            </label>
                          ))}
                        </div>
                      </article>
                    ))}
                  </section>
                );
              })}
            </div>
            {error && <p className="field-error" role="alert">* {error}</p>}
            <div className="submit-area">
              <button className="back-button" type="button" onClick={() => { setStep("details"); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>← Back</button>
              <button className="primary-button submit-button" type="button" onClick={submitAssessment} disabled={saving}>
                {saving ? "Submitting..." : "Submit assessment"} <span>→</span>
              </button>
            </div>
            <p className="privacy-note"><span>◈</span> Your answers are saved securely and used for this assessment only.</p>
          </>
        )}
      </section>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} FinRock Academy</span>
        <span>Built for learning. Driven by mindset.</span>
      </footer>
    </main>
  </>
  );
}
