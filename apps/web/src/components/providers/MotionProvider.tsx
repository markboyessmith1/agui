"use client";

import { MotionConfig } from "motion/react";
import { defaultTransition, reducedMotionTransition } from "@/lib/motion-config";
import { useEffect, useState } from "react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // Check for prefers-reduced-motion
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return (
    <MotionConfig
      transition={prefersReducedMotion ? reducedMotionTransition : defaultTransition}
      reducedMotion={prefersReducedMotion ? "always" : "never"}
    >
      {children}
    </MotionConfig>
  );
}
