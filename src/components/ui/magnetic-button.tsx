"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { LoaderCircle } from "lucide-react";
import type { PointerEvent, ReactNode } from "react";

interface MagneticButtonProps {
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function MagneticButton({
  children,
  loading = false,
  disabled = false,
  type = "button",
  onClick,
  className = "",
  ariaLabel,
}: MagneticButtonProps) {
  const reducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20 });
  const springY = useSpring(y, { stiffness: 260, damping: 20 });

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || disabled) {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - bounds.left - bounds.width / 2) * 0.16);
    y.set((event.clientY - bounds.top - bounds.height / 2) * 0.22);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled || loading}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      style={reducedMotion ? undefined : { x: springX, y: springY }}
      className={className}
    >
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
      {children}
    </motion.button>
  );
}
