"use client";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ShimmerButton = ({
  shimmerColor = "rgba(255,255,255,0.4)",
  shimmerSize = "0.1em",
  shimmerDuration = "1.5s",
  borderRadius = "0.375rem",
  background = "var(--primary)",
  className,
  children,
  ...props
}: ShimmerButtonProps) => {
  return (
    <button
      style={
        {
          "--shimmer-color": shimmerColor,
          "--shimmer-size": shimmerSize,
          "--shimmer-duration": shimmerDuration,
          "--border-radius": borderRadius,
          "--cut": "0.1em",
          "--bg": background,
        } as React.CSSProperties
      }
      className={cn(
        "group relative z-0 flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap px-6 py-3 text-primary-foreground rounded-none",
        "transform-gpu transition-transform duration-300 ease-in-out active:translate-y-px",
        "before:absolute before:inset-0 before:rounded-[inherit] before:[background:var(--bg)]",
        "after:absolute after:inset-0 after:rounded-[inherit]",
        "[background:var(--bg)]",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "absolute inset-0 overflow-hidden rounded-[inherit]",
          "[container-type:size]",
        )}
      >
        <div
          className="absolute inset-0 h-full w-full animate-shimmer [background:conic-gradient(from_calc(270deg-(var(--shimmer-size)*0.5)),transparent_0,var(--shimmer-color)_var(--shimmer-size),transparent_var(--shimmer-size))] [translate:-50%_-50%] [aspect-ratio:1] [inset:0_auto_auto_50%] absolute top-0"
          style={{
            animationDuration: shimmerDuration,
          }}
        />
      </div>
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
};
