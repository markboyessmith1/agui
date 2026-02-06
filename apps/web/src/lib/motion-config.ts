/**
 * Motion.dev Spring Presets and Configuration
 * 
 * Defines reusable spring configurations that align with the design language.
 */

import type { Transition } from "motion/react";

/**
 * Spring presets for different interaction types
 */
export const springPresets = {
  /**
   * Snappy - For UI interactions, buttons, quick feedback
   * Fast response with minimal bounce
   */
  snappy: {
    type: "spring" as const,
    stiffness: 400,
    damping: 30,
  },

  /**
   * Smooth - For panels, modals, larger UI elements
   * Balanced motion with natural feel
   */
  smooth: {
    type: "spring" as const,
    stiffness: 200,
    damping: 25,
  },

  /**
   * Bouncy - For playful interactions, emphasis
   * More pronounced spring effect
   */
  bouncy: {
    type: "spring" as const,
    stiffness: 300,
    damping: 20,
  },

  /**
   * Gentle - For subtle transitions, background elements
   * Soft, slow motion
   */
  gentle: {
    type: "spring" as const,
    stiffness: 100,
    damping: 20,
  },
} satisfies Record<string, Transition>;

/**
 * Duration-based transitions for non-spring animations
 */
export const durationPresets = {
  /**
   * Fast - Hover states, button presses
   */
  fast: {
    duration: 0.2,
    ease: "easeOut" as const,
  },

  /**
   * Standard - Modals, popovers, most UI transitions
   */
  standard: {
    duration: 0.3,
    ease: "easeInOut" as const,
  },

  /**
   * Slow - Page transitions, large movements
   */
  slow: {
    duration: 0.5,
    ease: "easeInOut" as const,
  },
} satisfies Record<string, Transition>;

/**
 * Stagger timing for list animations
 */
export const staggerTiming = {
  /**
   * Quick stagger for small lists
   */
  quick: 0.05,

  /**
   * Standard stagger for most lists
   */
  standard: 0.1,

  /**
   * Slow stagger for emphasis
   */
  slow: 0.15,
};

/**
 * Default transition configuration for MotionConfig
 */
export const defaultTransition: Transition = springPresets.smooth;

/**
 * Reduced motion configuration
 * Respects user's prefers-reduced-motion setting
 */
export const reducedMotionTransition: Transition = {
  duration: 0.01,
  ease: "linear",
};

/**
 * Snap-specific animation configurations
 */
export const snapAnimations = {
  /**
   * Drop zone appearance - Quick fade and scale
   */
  dropZone: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
    transition: durationPresets.fast,
  },

  /**
   * Layout transformation - Smooth bounds transition
   */
  layoutTransform: {
    transition: springPresets.smooth,
  },

  /**
   * Artifact snap - Ease-out curve for final positioning
   */
  artifactSnap: {
    transition: {
      duration: 0.3,
      ease: "easeOut" as const,
    },
  },
};
