"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiCheckCircle } from "react-icons/fi";
import { cn } from "@/lib/utils";

export interface OnboardCardProps {
  /** Label for step 1 (e.g. "Answers Recorded") */
  step1: string;
  /** Label for step 2 (e.g. "Analyzing Trading Psychology") */
  step2: string;
  /** Label for step 3 (e.g. "Generating Your Profile") */
  step3: string;
  /** Total sequence duration in milliseconds (default 2500) */
  duration?: number;
  /** Callback fired when the full sequence finishes */
  onFinish?: () => void;
}

const STEP_VARIANTS = {
  hidden: { opacity: 0, y: 10, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: "easeOut" } },
  exit: { opacity: 0, y: -10, scale: 0.96, transition: { duration: 0.3, ease: "easeIn" } },
} as const;

const ROW_VARIANTS = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" } },
} as const;

export default function OnboardCard({
  step1,
  step2,
  step3,
  duration = 2500,
  onFinish,
}: OnboardCardProps) {
  const [active, setActive] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const third = Math.max(Math.round(duration / 3), 1);
    const timers: NodeJS.Timeout[] = [];

    timers.push(setTimeout(() => setActive(1), 0));
    timers.push(setTimeout(() => setActive(2), third));
    timers.push(setTimeout(() => setActive(3), third * 2));
    timers.push(
      setTimeout(() => {
        setDone(true);
        onFinish?.();
      }, duration)
    );

    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [duration, onFinish]);

  const steps = [
    { id: 1, label: step1 },
    { id: 2, label: step2 },
    { id: 3, label: step3 },
  ];

  return (
    <div className="onboard-page" aria-live="polite" aria-label="Submitting assessment">
      {/* Top/bottom fades that merge cleanly into the light page background (#f8fafc) */}
      <div className="onboard-overlay onboard-overlay-top" aria-hidden="true" />
      <div className="onboard-overlay onboard-overlay-bottom" aria-hidden="true" />

      <div className="onboard-wrap">
        <div className="onboard-spacer" aria-hidden="true" />
        <AnimatePresence mode="wait">
          {!done && (
            <motion.div
              key={active || "idle"}
              className="onboard-card"
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={STEP_VARIANTS}
            >
              <div className="onboard-head">
                <h2 className="onboard-title">Submitting your assessment</h2>
                <p className="onboard-copy">
                  Your responses are being recorded and analysed. Please wait.
                </p>
              </div>

              <div className="onboard-steps">
                {steps.map((step) => (
                  <motion.div
                    key={step.id}
                    className={cn("onboard-step", {
                      "onboard-step-active": active === step.id,
                      "onboard-step-done": active! > step.id,
                    })}
                    initial="hidden"
                    animate="visible"
                    variants={ROW_VARIANTS}
                    transition={{ delay: step.id * 0.08 }}
                  >
                    <div className="onboard-step-number">{step.id}</div>
                    <div className="onboard-step-label">{step.label}</div>
                    <div className="onboard-step-status">
                      {active === step.id ? (
                        <span className="onboard-step-pulse" aria-hidden="true" />
                      ) : active! > step.id ? (
                        <FiCheckCircle className="onboard-step-check" size={16} strokeWidth={2.5} />
                      ) : null}
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="onboard-footer">
                {active === 2 ? (
                  <div className="onboard-spinner" aria-label="Analyzing" />
                ) : (
                  <p className="onboard-footer-text">Almost there…</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="onboard-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
