import Link from "next/link";
import { AlumnexLogo } from "@/components/brand/AlumnexLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 text-center text-ivory">
      <AlumnexLogo theme="dark" variant="horizontal" />
      <p className="mt-8 font-mono text-xs uppercase tracking-[0.18em] text-silver">
        Error 404
      </p>
      <h1 className="mt-2 font-serif text-4xl font-medium">Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-silver">
        The workspace or route you requested does not exist or may have moved.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link href="/" className="btn-primary">
          Back to ALUMNEX
        </Link>
        <Link href="/login" className="btn-secondary">
          Sign In
        </Link>
      </div>
    </div>
  );
}
