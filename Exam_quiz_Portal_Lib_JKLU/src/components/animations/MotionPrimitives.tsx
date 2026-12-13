'use client';

import React, { useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;
export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};
export const SPRING_FLUID = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.35,
};
export const SPRING_MOMENTUM = {
  type: 'spring' as const,
  bounce: 0.16,
  duration: 0.38,
};

/**
 * Apple WWDC exponential-decay momentum projection helper.
 * Estimates how far a swipe/flick will travel given release velocity (px/s).
 */
export function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.992): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export const ScrollProgressBar: React.FC<{ className?: string }> = ({ className }) => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: smoothProgress }}
      className={cn(
        'fixed top-0 left-0 right-0 h-[2px] origin-left z-50 bg-[#E04F33]',
        className
      )}
    />
  );
};

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const MotionReveal: React.FC<MotionRevealProps> = ({
  children,
  className,
  delay = 0,
  y = 12,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.26,
        ease: EASE_OUT,
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <motion.div
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.22, ease: EASE_OUT }}
    className={className}
  >
    {children}
  </motion.div>
);

export const MorphLabel: React.FC<{
  stateKey: string;
  children: React.ReactNode;
  className?: string;
}> = ({ stateKey, children, className }) => (
  <AnimatePresence mode="popLayout" initial={false}>
    <motion.span
      key={stateKey}
      initial={{ opacity: 0, y: 4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.97 }}
      transition={{ duration: 0.16, ease: EASE_OUT }}
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      {children}
    </motion.span>
  </AnimatePresence>
);
