import { questions } from "./questions";

export type TierKey = "emerald" | "blue" | "amber" | "rose";

export type AssessmentResult = {
  /** Total score on the 15–60 scale (1–4 points per question × 15 questions) */
  score: number;
  /** Exact psychological profile tier label */
  label: string;
  /** Score range for the tier */
  range: string;
  /** Semantic accent key used for light-theme badge styling */
  tier: TierKey;
  /** Accent colour (hex) for rings / highlights */
  color: string;
  /** Exact motivation / feedback copy for the tier */
  motivation: string;
};

type RawAnswer = string | number | null | undefined;

/**
 * Normalize any stored answer value into a letter grade "A" | "B" | "C" | "D" | null.
 * Accepts: the option letter ("A"–"D"), the full option label text, or a numeric
 * option index (0–3). Returns null for missing or unrecognizable values.
 */
function normalizeAnswer(
  raw: RawAnswer,
  options: { value: "A" | "B" | "C" | "D"; label: string }[]
): "A" | "B" | "C" | "D" | null {
  if (raw == null) return null;

  if (typeof raw === "string") {
    const upper = raw.trim().toUpperCase();
    if (upper === "A" || upper === "B" || upper === "C" || upper === "D") {
      return upper as "A" | "B" | "C" | "D";
    }
    // Full option text match (case-insensitive, trimmed)
    const match = options.find((o) => o.label.trim().toLowerCase() === raw.trim().toLowerCase());
    if (match) return match.value;
    return null;
  }

  if (typeof raw === "number") {
    const idx = Math.round(raw);
    if (idx >= 0 && idx <= 3) {
      return ["A", "B", "C", "D"][idx] as "A" | "B" | "C" | "D";
    }
    return null;
  }

  return null;
}

/** Exact point weights per selected option. A = 4, B = 3, C = 2, D = 1. */
const WEIGHTS: Record<"A" | "B" | "C" | "D", number> = { A: 4, B: 3, C: 2, D: 1 };

const TIERS: Array<{
  min: number;
  result: Omit<AssessmentResult, "score">;
}> = [
  {
    min: 48,
    result: {
      label: "Strong Natural Aptitude",
      range: "48–60",
      tier: "emerald",
      color: "#059669",
      motivation:
        "You have a strong foundation in patience, discipline and emotional control. Keep learning, stay consistent and focus on developing your skills.",
    },
  },
  {
    min: 39,
    result: {
      label: "Good Potential",
      range: "39–47",
      tier: "blue",
      color: "#1d4ed8",
      motivation:
        "You are on the right track. With consistent practice, self-awareness and the right guidance, you can strengthen your trading mindset.",
    },
  },
  {
    min: 30,
    result: {
      label: "Average Profile",
      range: "30–38",
      tier: "amber",
      color: "#a16207",
      motivation:
        "Every successful learner starts somewhere. Work on patience, emotional control and disciplined decision-making. Improvement comes with practice.",
    },
  },
  {
    min: 15,
    result: {
      label: "Development Required",
      range: "15–29",
      tier: "rose",
      color: "#be123c",
      motivation:
        "Don't be discouraged by your score. Recognising your weaknesses is the first step towards growth. Focus on building discipline, patience and emotional stability before taking financial risks",
    },
  },
];

/**
 * Computes the assessment result from the user's answers.
 * Each question contributes 1–4 points (A=4, B=3, C=2, D=1), giving a
 * total on the 15–60 scale. Missing or unrecognizable answers contribute
 * 1 point (never 4), so the score always reflects the user's real selections.
 */
export function computeAssessmentResult(
  answers: Record<number, string | number | null | undefined>
): AssessmentResult {
  let total = 0;
  for (const question of questions) {
    const letter = normalizeAnswer(answers[question.id], question.options);
    // Never default missing/unrecognized values to 4 pts → they earn 1 pt (keeps minimum 15).
    total += letter ? WEIGHTS[letter] : 1;
  }
  const score = Math.min(60, Math.max(15, total));
  const tier = TIERS.find((t) => score >= t.min)!.result;
  return { score, ...tier };
}
