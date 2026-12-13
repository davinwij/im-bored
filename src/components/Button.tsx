"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

const VARIANTS = {
  primary: "border-transparent bg-accent text-accent-ink shadow-soft",
  secondary: "border-line bg-surface-2 text-ink hover:border-accent",
};

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: keyof typeof VARIANTS;
  /** A round button that holds only an icon. Give it an aria-label. */
  iconOnly?: boolean;
}

export function Button({
  variant = "secondary",
  iconOnly = false,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { y: 1, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border text-sm font-semibold whitespace-nowrap transition-[border-color,filter] hover:brightness-110 disabled:pointer-events-none disabled:opacity-40 ${iconOnly ? "w-10" : "px-4"} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
