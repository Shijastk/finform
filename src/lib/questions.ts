export type Question = {
  id: number;
  section: string;
  question: string;
  options: { value: "A" | "B" | "C" | "D"; label: string }[];
};

const opts = (A: string, B: string, C: string, D: string) => [
  { value: "A" as const, label: A },
  { value: "B" as const, label: B },
  { value: "C" as const, label: C },
  { value: "D" as const, label: D },
];

export const questions: Question[] = [
  {
    id: 1, section: "Emotional Reactions & Impulse Control",
    question: "When something important goes wrong (exam, project, game, or personal plan), my first reaction is usually:",
    options: opts("I feel upset but try to stay calm and think what to do next", "I get angry or frustrated and need time to cool down", "I immediately want to fix it or try again right away", "I feel discouraged and lose motivation for a while"),
  },
  {
    id: 2, section: "Emotional Reactions & Impulse Control",
    question: "After achieving something big (good grade, winning a game, completing a hard task), I usually:",
    options: opts("Feel happy but stay grounded", "Feel very excited and want to do something even bigger immediately", "Feel a bit worried that I might not do well next time", "Feel proud and want others to notice"),
  },
  {
    id: 3, section: "Attitude Toward Risk & Loss",
    question: "When I have to risk something valuable (money, time, reputation, points), I usually:",
    options: opts("Feel okay if the risk is limited and clear", "Feel quite uncomfortable and prefer to avoid it", "Sometimes take bigger risks when I feel confident", "Dislike strict limits — I prefer to decide freely in the moment"),
  },
  {
    id: 4, section: "Attitude Toward Risk & Loss",
    question: "The idea of losing a meaningful amount of money or progress feels:",
    options: opts("Unpleasant but acceptable if I followed a sensible plan", "Very hard to accept — I try to avoid it as much as possible", "Something that would strongly affect my mood for days", "Normal — losses are part of trying anything worthwhile"),
  },
  {
    id: 5, section: "Discipline & Following Rules",
    question: "How often do I break my own rules or plans when I feel emotional or excited?",
    options: opts("Almost never", "Occasionally", "Quite often", "I don’t like strict personal rules — I prefer flexibility"),
  },
  {
    id: 6, section: "Discipline & Following Rules",
    question: "If a method or routine is not giving good results for some time, but I know it is still correct, I usually:",
    options: opts("Continue following it consistently", "Start making small changes based on my feelings", "Look for a completely new method", "Reduce my effort until results improve"),
  },
  {
    id: 7, section: "Patience & Ability to Wait",
    question: "Waiting a long time for the right opportunity (in studies, career, sports, or life) makes me feel:",
    options: opts("Comfortable — good things are worth waiting for", "Restless and tempted to take lower-quality options", "Bored and less motivated", "Anxious that I am falling behind"),
  },
  {
    id: 8, section: "Patience & Ability to Wait",
    question: "When nothing interesting is happening and progress is slow, I tend to:",
    options: opts("Stay patient and wait", "Look for small actions to stay busy", "Feel the need to force something to happen", "Get distracted or lose focus"),
  },
  {
    id: 9, section: "Ego, Honesty & Self-Awareness",
    question: "When I fail at something, I usually:",
    options: opts("Look first at my own mistakes", "Focus on external reasons (bad luck, other people, situation)", "Feel defensive or make excuses", "Prefer not to think deeply about it"),
  },
  {
    id: 10, section: "Ego, Honesty & Self-Awareness",
    question: "How honest am I with myself about my true feelings and weaknesses?",
    options: opts("Quite honest — I can usually admit them", "Somewhat honest, but not always", "I often realize only later", "I prefer not to focus on weaknesses"),
  },
  {
    id: 11, section: "Long-Term Mindset & Resilience",
    question: "My main motivation for learning difficult skills is usually:",
    options: opts("Mastery, growth, and long-term freedom", "Achieving results and rewards relatively soon", "Improving my income or status", "Enjoying the challenge and excitement"),
  },
  {
    id: 12, section: "Long-Term Mindset & Resilience",
    question: "I am prepared for the reality that becoming good at something hard usually takes:",
    options: opts("Many months to several years of consistent effort", "A few months if I work intensely", "Less time if I find the right method or shortcut", "I’m not sure, but I hope it doesn’t take too long"),
  },
  {
    id: 13, section: "Decision Quality Under Uncertainty",
    question: "When I have a strong opinion about something, I usually:",
    options: opts("Still check facts and stay open to being wrong", "Become more confident and act on it", "Look mainly for information that supports my view", "Feel sure enough to take bigger actions"),
  },
  {
    id: 14, section: "Decision Quality Under Uncertainty",
    question: "I make better decisions when I am:",
    options: opts("Calm and following a clear process", "Feeling pressure or excitement", "Strongly convinced about something", "Able to act quickly on instinct"),
  },
  {
    id: 15, section: "Final Indicators",
    question: "If success required me to be patient, disciplined, and emotionally calm most of the time (instead of excited and active), I would:",
    options: opts("Accept it as necessary", "Find it difficult but try", "Struggle because I need more stimulation and action", "Prefer a more exciting and flexible style"),
  },
];
