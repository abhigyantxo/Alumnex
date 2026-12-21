import React from "react";
import { cn } from "@/lib/utils";

export type LogoVariant = "horizontal" | "emblem" | "compact";
export type LogoTheme = "light" | "dark";

interface AlumnexEmblemProps {
  theme?: LogoTheme;
  size?: number;
  className?: string;
}

/**
 * Standalone ALUMNEX architectural crest.
 * Dark titanium outer ring, open ivory arch pillars, champagne vault ribs,
 * continuity pathway, and amethyst keystone diamond.
 */
export function AlumnexEmblem({
  theme = "dark",
  size = 36,
  className,
}: AlumnexEmblemProps) {
  const primary = theme === "dark" ? "#F1EEE6" : "#101114";
  const gold = theme === "dark" ? "#D9AD62" : "#9E6D2E";
  const titanium = theme === "dark" ? "#4B4F5C" : "#6A707E";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Precision titanium orbital ring with breaks */}
      <path
        d="M11 5.6A17 17 0 0 1 29 5.6M34.4 11A17 17 0 0 1 34.4 29M29 34.4A17 17 0 0 1 11 34.4M5.6 29A17 17 0 0 1 5.6 11"
        stroke={titanium}
        strokeWidth="1.2"
        strokeLinecap="square"
      />
      {/* Main architectural arch pillars */}
      <path
        d="M9 31C10.8 22 14.6 12 20 6.2C25.4 12 29.2 22 31 31"
        stroke={primary}
        strokeWidth="1.9"
        strokeLinecap="square"
      />
      {/* Inner champagne vault ribs */}
      <path
        d="M13.2 31C14.8 24.4 17.1 19 20 15C22.9 19 25.2 24.4 26.8 31"
        stroke={gold}
        strokeWidth="1.4"
        strokeLinecap="square"
      />
      {/* Continuity pathway bridge */}
      <path
        d="M6.2 25.2C11.4 21.6 15.4 20.4 20 20.4C24.6 20.4 28.6 21.6 33.8 25.2"
        stroke={gold}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Champagne gold keystone diamond */}
      <path
        d="M20 9.4L22.3 11.7L20 14L17.7 11.7L20 9.4Z"
        fill={gold}
      />
    </svg>
  );
}

interface AlumnexLogoProps {
  dark?: boolean;
  theme?: LogoTheme;
  variant?: LogoVariant;
  className?: string;
}

export function AlumnexLogo({
  dark = true,
  theme,
  variant = "horizontal",
  className,
}: AlumnexLogoProps) {
  const resolvedTheme: LogoTheme = theme ?? (dark ? "dark" : "light");

  if (variant === "emblem") {
    return (
      <span className={cn("inline-flex items-center select-none", className)} aria-label="ALUMNEX">
        <AlumnexEmblem theme={resolvedTheme} size={36} />
      </span>
    );
  }

  const isCompact = variant === "compact";

  return (
    <span
      className={cn(
        "inline-flex items-center select-none leading-none",
        isCompact ? "gap-2.5" : "gap-3.5",
        className
      )}
    >
      <AlumnexEmblem theme={resolvedTheme} size={isCompact ? 30 : 38} />
      <span
        className={cn(
          "font-serif font-semibold leading-none tracking-[0.07em]",
          isCompact ? "text-[22px]" : "text-[28px]",
          resolvedTheme === "dark" ? "text-ivory" : "text-obsidian"
        )}
      >
        ALUMNEX
      </span>
    </span>
  );
}
