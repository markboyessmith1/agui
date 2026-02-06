/**
 * Motion.dev Animation Variants
 * 
 * Reusable animation variants for consistent motion throughout the app.
 */

import type { Variants } from "motion/react";
import { springPresets, staggerTiming } from "./motion-config";

/**
 * Fade variants - Simple opacity transitions
 */
export const fadeVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: springPresets.smooth,
  },
  exit: {
    opacity: 0,
    transition: springPresets.snappy,
  },
};

/**
 * Scale variants - Scale with fade
 */
export const scaleVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: springPresets.smooth,
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: springPresets.snappy,
  },
};

/**
 * Slide variants - Slide from different directions
 */
export const slideVariants = {
  fromLeft: {
    hidden: {
      opacity: 0,
      x: -20,
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: springPresets.smooth,
    },
    exit: {
      opacity: 0,
      x: -20,
      transition: springPresets.snappy,
    },
  } satisfies Variants,

  fromRight: {
    hidden: {
      opacity: 0,
      x: 20,
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: springPresets.smooth,
    },
    exit: {
      opacity: 0,
      x: 20,
      transition: springPresets.snappy,
    },
  } satisfies Variants,

  fromTop: {
    hidden: {
      opacity: 0,
      y: -20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: springPresets.smooth,
    },
    exit: {
      opacity: 0,
      y: -20,
      transition: springPresets.snappy,
    },
  } satisfies Variants,

  fromBottom: {
    hidden: {
      opacity: 0,
      y: 20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: springPresets.smooth,
    },
    exit: {
      opacity: 0,
      y: 20,
      transition: springPresets.snappy,
    },
  } satisfies Variants,
};

/**
 * Modal/Dialog variants - Scale up from center
 */
export const modalVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.9,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: springPresets.smooth,
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: springPresets.snappy,
  },
};

/**
 * Backdrop variants - For modal/dialog backdrops
 */
export const backdropVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.2,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.2,
      ease: "easeIn",
    },
  },
};

/**
 * List container variants - For staggered list animations
 */
export const listContainerVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      when: "beforeChildren",
      staggerChildren: staggerTiming.standard,
    },
  },
};

/**
 * List item variants - For items in staggered lists
 */
export const listItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: springPresets.smooth,
  },
};

/**
 * Tab variants - For tab switching animations
 */
export const tabVariants: Variants = {
  enter: {
    opacity: 0,
    x: -10,
  },
  center: {
    opacity: 1,
    x: 0,
    transition: springPresets.smooth,
  },
  exit: {
    opacity: 0,
    x: 10,
    transition: springPresets.snappy,
  },
};

/**
 * Popover variants - Slide and fade from origin
 */
export const popoverVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: -10,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: springPresets.snappy,
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -10,
    transition: {
      duration: 0.15,
      ease: "easeIn",
    },
  },
};

/**
 * Button press variants - For tap feedback
 */
export const buttonPressVariants = {
  initial: {
    scale: 1,
  },
  hover: {
    scale: 1.02,
    transition: springPresets.snappy,
  },
  tap: {
    scale: 0.98,
    transition: springPresets.snappy,
  },
};

/**
 * Collapse/Expand variants - For panels and sidebars
 */
export const collapseVariants = {
  expanded: {
    width: "auto",
    opacity: 1,
    transition: springPresets.smooth,
  },
  collapsed: {
    width: 0,
    opacity: 0,
    transition: springPresets.smooth,
  },
};

/**
 * Drag variants - For draggable elements
 */
export const dragVariants = {
  initial: {
    scale: 1,
    opacity: 1,
  },
  dragging: {
    scale: 1.05,
    opacity: 0.8,
    transition: springPresets.snappy,
  },
};
