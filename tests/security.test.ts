import { describe, it, expect } from "vitest";
import { checkRateLimit, safeCsvCell } from "@/lib/security";

describe("API Security Helpers", () => {
  it("enforces sliding-window rate limits and returns Retry-After", () => {
    const key = `test-login-${Date.now()}`;
    expect(checkRateLimit({ key, limit: 3, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 3, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 3, windowMs: 60_000 }).allowed).toBe(true);
    const blocked = checkRateLimit({ key, limit: 3, windowMs: 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it("neutralizes CSV formula injection payloads (CWE-1236)", () => {
    expect(safeCsvCell("=CMD|' /C calc'!A0")).toBe('"\'=CMD|\' /C calc\'!A0"');
    expect(safeCsvCell("+SUM(A1:A2)")).toBe('"\'+SUM(A1:A2)"');
    expect(safeCsvCell("@evil")).toBe('"\'@evil"');
    expect(safeCsvCell('Normal "Text"')).toBe('"Normal ""Text"""');
  });
});
