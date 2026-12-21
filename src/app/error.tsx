"use client";

import Link from "next/link";
import { AlumnexEmblem } from "@/components/brand/AlumnexLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 text-center text-ivory">
      <AlumnexEmblem theme="dark" size={44} />
      <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-champagne">
        Runtime Exception
      </p>
      <h1 className="mt-2 font-serif text-4xl font-medium">Something went wrong</h1>
      <p className="mt-3 max-w-md text-sm text-silver">
        {error.message || "An unexpected error occurred while rendering this workspace."}
      </p>
      <div className="mt-8 flex items-center gap-3">
        <button onClick={reset} className="btn-primary">
          Try Again
        </button>
        <Link href="/" className="btn-secondary">
          Return Home
        </Link>
      </div>
    </div>
  );
}
